package com.latexstudio.app

import android.content.Context
import android.os.Handler
import android.os.Looper
import java.io.BufferedInputStream
import java.io.BufferedReader
import java.io.File
import java.io.FileOutputStream
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.util.ArrayDeque
import java.util.zip.ZipInputStream

class ServerManager(private val context: Context) {
    companion object {
        const val PORT = 3000
        const val BASE_URL = "http://127.0.0.1:$PORT"
        private const val IDLE_SHUTDOWN_MS = 60_000L
        private val PRESERVE_TOP_NAMES = setOf(
            "projects", "history", "collab-history",
            "config.json", "shares.json", "custom-snippets.json", "project-activity.json"
        )
    }

    private val mainHandler = Handler(Looper.getMainLooper())
    private val logBuffer = ArrayDeque<String>(100)
    private var nodeProcess: Process? = null
    private var idleStopRunnable: Runnable? = null

    @Volatile
    private var starting = false

    fun isRunning(): Boolean {
        val p = nodeProcess ?: return false
        return try {
            p.exitValue()
            false
        } catch (_: IllegalThreadStateException) {
            true
        }
    }

    fun recentLogs(): String = synchronized(logBuffer) { logBuffer.joinToString("\n") }

    private fun appendLog(line: String) {
        synchronized(logBuffer) {
            if (logBuffer.size >= 100) logBuffer.removeFirst()
            logBuffer.addLast(line)
        }
    }

    fun cancelIdleShutdown() {
        idleStopRunnable?.let { mainHandler.removeCallbacks(it) }
        idleStopRunnable = null
    }

    fun scheduleIdleShutdown() {
        cancelIdleShutdown()
        val r = Runnable { stopNow() }
        idleStopRunnable = r
        mainHandler.postDelayed(r, IDLE_SHUTDOWN_MS)
    }

    fun stopNow() {
        cancelIdleShutdown()
        val p = nodeProcess
        nodeProcess = null
        if (p != null) {
            try { p.destroy() } catch (_: Exception) {}
            try { p.destroyForcibly() } catch (_: Exception) {}
        }
    }

    fun ensureStarted(
        onStatus: (String) -> Unit,
        onReady: () -> Unit,
        onError: (String) -> Unit
    ) {
        cancelIdleShutdown()
        if (isRunning() && isServerResponding()) {
            mainHandler.post { onReady() }
            return
        }
        if (starting) return
        starting = true

        Thread {
            try {
                val appDir = File(context.filesDir, "app")
                val stampFile = File(appDir, ".apk_bundle_id")
                val currentBundleId = BuildConfig.BUNDLE_ID

                if (!stampFile.exists() || stampFile.readText().trim() != currentBundleId) {
                    mainHandler.post { onStatus("Preparing LaTeX Studio workspace (first launch)...") }
                    extractAppBundle(appDir)
                    stampFile.writeText(currentBundleId)
                }

                val sslCertFile = extractSslCert()
                val fontConfigFile = ensureFontConfig()

                if (!isRunning()) {
                    mainHandler.post { onStatus("Starting local Node & Tectonic engine...") }
                    launchNodeProcess(appDir, sslCertFile, fontConfigFile)
                }

                mainHandler.post { onStatus("Waiting for studio server...") }
                val deadline = System.currentTimeMillis() + 25_000L
                while (System.currentTimeMillis() < deadline) {
                    if (isServerResponding()) {
                        starting = false
                        mainHandler.post { onReady() }
                        return@Thread
                    }
                    if (!isRunning()) {
                        break
                    }
                    Thread.sleep(150)
                }

                starting = false
                val logs = recentLogs().ifBlank { "(no output captured)" }
                mainHandler.post {
                    onError("Studio engine exited before becoming ready.\n\nLogs:\n$logs")
                }
            } catch (e: Exception) {
                starting = false
                val logs = recentLogs()
                mainHandler.post {
                    onError("Startup error: ${e.message}\n\nLogs:\n$logs")
                }
            }
        }.start()
    }

    private fun extractAppBundle(appDir: File) {
        appDir.mkdirs()
        // Remove old code directories before extracting fresh bundle, preserving user data
        listOf("public", "lib", "node_modules").forEach { sub ->
            val f = File(appDir, sub)
            if (f.exists()) f.deleteRecursively()
        }
        appDir.listFiles()?.forEach { f ->
            if (f.isFile && f.name.endsWith(".js") && !PRESERVE_TOP_NAMES.contains(f.name)) {
                f.delete()
            }
        }

        context.assets.open("app_bundle.zip").use { raw ->
            ZipInputStream(BufferedInputStream(raw)).use { zis ->
                val buf = ByteArray(16 * 1024)
                val canonicalRoot = appDir.canonicalPath + File.separator
                var entry = zis.nextEntry
                while (entry != null) {
                    val name = entry.name.replace('\\', '/').trimStart('/')
                    val topName = name.substringBefore('/')
                    if (name.isNotEmpty() && !PRESERVE_TOP_NAMES.contains(topName)) {
                        val outFile = File(appDir, name)
                        if (outFile.canonicalPath.startsWith(canonicalRoot)) {
                            if (entry.isDirectory) {
                                outFile.mkdirs()
                            } else {
                                outFile.parentFile?.mkdirs()
                                FileOutputStream(outFile).use { fos ->
                                    var n: Int
                                    while (zis.read(buf).also { n = it } != -1) {
                                        fos.write(buf, 0, n)
                                    }
                                }
                            }
                        }
                    }
                    zis.closeEntry()
                    entry = zis.nextEntry
                }
            }
        }
    }

    private fun extractSslCert(): File {
        val sslDir = File(context.filesDir, "ssl").apply { mkdirs() }
        val certFile = File(sslDir, "cert.pem")
        try {
            context.assets.open("ssl/cert.pem").use { inp ->
                FileOutputStream(certFile).use { out -> inp.copyTo(out) }
            }
        } catch (_: Exception) {}
        return certFile
    }

    private fun ensureFontConfig(): File {
        val etcFonts = File(context.filesDir, "etc/fonts").apply { mkdirs() }
        val userFonts = File(context.filesDir, "fonts").apply { mkdirs() }
        val fcCache = File(context.cacheDir, "fontconfig").apply { mkdirs() }
        val conf = File(etcFonts, "fonts.conf")
        conf.writeText(
            """
            <?xml version="1.0"?>
            <!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">
            <fontconfig>
              <dir>/system/fonts</dir>
              <dir>/product/fonts</dir>
              <dir>${userFonts.absolutePath}</dir>
              <cachedir>${fcCache.absolutePath}</cachedir>
            </fontconfig>
            """.trimIndent()
        )
        return conf
    }

    private fun launchNodeProcess(appDir: File, sslCertFile: File, fontConfigFile: File) {
        val nativeDir = context.applicationInfo.nativeLibraryDir
        val nodeBin = File(nativeDir, "libnode_bin.so")
        val tectonicBin = File(nativeDir, "libtectonic_bin.so")
        if (!nodeBin.exists()) {
            throw IllegalStateException("Bundled Node runtime missing at ${nodeBin.absolutePath}")
        }

        val homeDir = File(context.filesDir, "home").apply { mkdirs() }
        val cacheDir = File(homeDir, ".cache").apply { mkdirs() }
        val tmpDir = File(context.cacheDir, "tmp").apply { mkdirs() }

        val pb = ProcessBuilder(nodeBin.absolutePath, File(appDir, "server.js").absolutePath)
        pb.directory(appDir)
        pb.redirectErrorStream(true)

        val env = pb.environment()
        env["PORT"] = PORT.toString()
        env["STUDIO_APP_MODE"] = "android"
        env["STUDIO_VERSION_NAME"] = BuildConfig.VERSION_NAME
        env["STUDIO_VERSION_CODE"] = BuildConfig.VERSION_CODE.toString()
        env["STUDIO_BUNDLE_ID"] = BuildConfig.BUNDLE_ID
        env["HOME"] = homeDir.absolutePath
        env["XDG_CACHE_HOME"] = cacheDir.absolutePath
        env["TMPDIR"] = tmpDir.absolutePath
        env["TEMP"] = tmpDir.absolutePath
        env["TECTONIC_BIN"] = tectonicBin.absolutePath
        env["LD_LIBRARY_PATH"] = nativeDir
        env["FONTCONFIG_FILE"] = fontConfigFile.absolutePath
        if (sslCertFile.exists()) {
            env["SSL_CERT_FILE"] = sslCertFile.absolutePath
            env["CURL_CA_BUNDLE"] = sslCertFile.absolutePath
            env["NODE_EXTRA_CA_CERTS"] = sslCertFile.absolutePath
        }
        env["PATH"] = "$nativeDir:/system/bin:/system/xbin"

        synchronized(logBuffer) { logBuffer.clear() }
        val proc = pb.start()
        nodeProcess = proc

        Thread {
            try {
                BufferedReader(InputStreamReader(proc.inputStream)).use { br ->
                    var line: String?
                    while (br.readLine().also { line = it } != null) {
                        appendLog(line!!)
                    }
                }
            } catch (_: Exception) {}
        }.start()
    }

    private fun isServerResponding(): Boolean {
        return try {
            val conn = (URL("$BASE_URL/api/projects").openConnection() as HttpURLConnection).apply {
                connectTimeout = 450
                readTimeout = 450
                requestMethod = "GET"
            }
            val code = conn.responseCode
            conn.disconnect()
            code in 200..499
        } catch (_: Exception) {
            false
        }
    }
}
