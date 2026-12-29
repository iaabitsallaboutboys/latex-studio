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
import java.util.concurrent.TimeUnit
import java.util.zip.ZipInputStream

class ServerManager(private val context: Context) {
    companion object {
        const val PORT = 3000
        const val BASE_URL = "http://127.0.0.1:$PORT"
        private const val IDLE_SHUTDOWN_MS = 60_000L
        private val PRESERVE_TOP_NAMES = setOf(
            "projects", "history", "collab-history", "templates",
            "config.json", "shares.json", "custom-snippets.json",
            "project-activity.json", "studio-kits-ready.json",
            ".apk_bundle_id", ".bundle_id"
        )
    }

    private val mainHandler = Handler(Looper.getMainLooper())
    private val logBuffer = ArrayDeque<String>(120)
    @Volatile
    private var nodeProcess: Process? = null
    private var idleStopRunnable: Runnable? = null

    @Volatile
    private var starting = false

    @Volatile
    private var warmupStarted = false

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
            if (logBuffer.size >= 120) logBuffer.removeFirst()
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
            // Give server.js up to 1.5s to flush atomic writes and clean temp dirs before SIGKILL
            val deadline = System.currentTimeMillis() + 1_500L
            while (System.currentTimeMillis() < deadline) {
                try {
                    p.exitValue()
                    return
                } catch (_: IllegalThreadStateException) {
                    try { Thread.sleep(60) } catch (_: InterruptedException) { break }
                }
            }
            try { p.destroyForcibly() } catch (_: Exception) {}
        }
    }

    private fun buildBaseEnv(sslCertFile: File, fontConfigFile: File): Map<String, String> {
        val nativeDir = context.applicationInfo.nativeLibraryDir
        val tectonicBin = File(nativeDir, "libtectonic_bin.so")
        val homeDir = File(context.filesDir, "home").apply { mkdirs() }
        val cacheDir = File(homeDir, ".cache").apply { mkdirs() }
        val fcCacheDir = File(cacheDir, "fontconfig").apply { mkdirs() }
        val tmpDir = File(context.cacheDir, "tmp").apply { mkdirs() }

        val env = HashMap<String, String>()
        env["PORT"] = PORT.toString()
        env["STUDIO_APP_MODE"] = "android"
        env["STUDIO_VERSION_NAME"] = BuildConfig.VERSION_NAME
        env["STUDIO_VERSION_CODE"] = BuildConfig.VERSION_CODE.toString()
        env["STUDIO_BUNDLE_ID"] = BuildConfig.BUNDLE_ID
        env["HOME"] = homeDir.absolutePath
        env["XDG_CACHE_HOME"] = cacheDir.absolutePath
        env["FONTCONFIG_CACHE"] = fcCacheDir.absolutePath
        env["TMPDIR"] = tmpDir.absolutePath
        env["TEMP"] = tmpDir.absolutePath
        env["TECTONIC_BIN"] = tectonicBin.absolutePath
        env["LD_LIBRARY_PATH"] = nativeDir
        env["FONTCONFIG_FILE"] = fontConfigFile.absolutePath
        env["FONTCONFIG_PATH"] = fontConfigFile.parentFile?.absolutePath ?: ""
        if (sslCertFile.exists()) {
            env["SSL_CERT_FILE"] = sslCertFile.absolutePath
            env["CURL_CA_BUNDLE"] = sslCertFile.absolutePath
            env["REQUESTS_CA_BUNDLE"] = sslCertFile.absolutePath
            env["NODE_EXTRA_CA_CERTS"] = sslCertFile.absolutePath
        }
        env["PATH"] = "$nativeDir:/system/bin:/system/xbin"
        return env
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
                    mainHandler.post { onStatus("Preparing LoTusX Studio workspace...") }
                    extractAppBundle(appDir)
                    stampFile.writeText(currentBundleId)
                }

                val sslCertFile = extractSslCert()
                val fontConfigFile = ensureFontConfig()
                val baseEnv = buildBaseEnv(sslCertFile, fontConfigFile)

                val cacheStamp = File(context.filesDir, ".tectonic_cache_seed_id")
                if (!cacheStamp.exists() || cacheStamp.readText().trim() != currentBundleId) {
                    mainHandler.post { onStatus("Installing offline LaTeX & Beamer packages...") }
                    val seedOk = extractTectonicCacheSeed(baseEnv)
                    if (seedOk) {
                        cacheStamp.writeText(currentBundleId)
                    }
                }

                if (!isRunning()) {
                    mainHandler.post { onStatus("Starting local LaTeX engine...") }
                    launchNodeProcess(appDir, baseEnv)
                }

                val deadline = System.currentTimeMillis() + 25_000L
                while (System.currentTimeMillis() < deadline) {
                    if (isServerResponding()) {
                        starting = false
                        mainHandler.post { onReady() }
                        startBackgroundTectonicWarmup(baseEnv)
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

    private fun resolveTectonicCacheDir(baseEnv: Map<String, String>): File {
        val tectonicBin = baseEnv["TECTONIC_BIN"] ?: ""
        if (tectonicBin.isNotEmpty() && File(tectonicBin).exists()) {
            try {
                val pb = ProcessBuilder(tectonicBin, "-X", "show", "user-cache-dir")
                pb.environment().putAll(baseEnv)
                pb.redirectError(File("/dev/null"))
                val p = pb.start()
                val out = p.inputStream.bufferedReader().readText().trim()
                if (!p.waitFor(5, TimeUnit.SECONDS)) {
                    try { p.destroyForcibly() } catch (_: Exception) {}
                }
                if (out.isNotEmpty()) return File(out)
            } catch (_: Exception) {}
        }
        val xdg = baseEnv["XDG_CACHE_HOME"] ?: File(context.filesDir, "home/.cache").absolutePath
        return File(xdg, "Tectonic")
    }

    private fun extractTectonicCacheSeed(baseEnv: Map<String, String>): Boolean {
        val cacheDir = resolveTectonicCacheDir(baseEnv).apply { mkdirs() }
        return try {
            context.assets.open("tectonic_cache.zip").use { raw ->
                ZipInputStream(BufferedInputStream(raw)).use { zis ->
                    val buf = ByteArray(32 * 1024)
                    val canonicalRoot = cacheDir.canonicalPath + File.separator
                    var entry = zis.nextEntry
                    while (entry != null) {
                        val name = entry.name.replace('\\', '/').trimStart('/')
                        if (name.isNotEmpty() && !name.startsWith("formats/")) {
                            val outFile = File(cacheDir, name)
                            if (outFile.canonicalPath.startsWith(canonicalRoot)) {
                                if (entry.isDirectory) {
                                    outFile.mkdirs()
                                } else if (!outFile.exists()) {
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
            true
        } catch (_: java.io.FileNotFoundException) {
            // Optional asset when building locally without prewarm
            true
        } catch (_: Exception) {
            false
        }
    }

    private fun startBackgroundTectonicWarmup(baseEnv: Map<String, String>) {
        if (warmupStarted) return
        warmupStarted = true
        val cacheDir = resolveTectonicCacheDir(baseEnv)
        val formatsDir = File(cacheDir, "formats")
        if (formatsDir.exists() && (formatsDir.listFiles()?.isNotEmpty() == true)) return

        Thread {
            try {
                Thread.currentThread().priority = Thread.MIN_PRIORITY
                Thread.sleep(3_500L)
                val tectonicBin = baseEnv["TECTONIC_BIN"] ?: return@Thread
                if (!File(tectonicBin).exists()) return@Thread
                val warmDir = File(context.cacheDir, "tectonic_warmup").apply { mkdirs() }
                val tex = File(warmDir, "warm.tex")
                tex.writeText("\\documentclass{article}\\begin{document}ok\\end{document}\n")
                val pb = ProcessBuilder(tectonicBin, "--only-cached", "--reruns", "0", tex.name)
                pb.directory(warmDir)
                pb.environment().putAll(baseEnv)
                pb.redirectErrorStream(true)
                val p = pb.start()
                p.inputStream.bufferedReader().readText()
                p.waitFor()
                warmDir.deleteRecursively()
            } catch (_: Exception) {}
        }.start()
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
        val fcCache = File(context.filesDir, "home/.cache/fontconfig").apply { mkdirs() }
        val conf = File(etcFonts, "fonts.conf")
        val extraDirs = StringBuilder()
        if (File("/system/fonts").isDirectory) extraDirs.append("  <dir>/system/fonts</dir>\n")
        extraDirs.append("  <dir>${userFonts.absolutePath}</dir>\n")
        val xml = """
            <?xml version="1.0"?>
            <fontconfig>
            $extraDirs  <cachedir>${fcCache.absolutePath}</cachedir>
            </fontconfig>
        """.trimIndent()
        // Only write when missing or changed so fonts.conf mtime stays intact and fontconfig never re-scans
        if (!conf.exists() || try { conf.readText() != xml } catch (_: Exception) { true }) {
            conf.writeText(xml)
        }
        return conf
    }

    private fun launchNodeProcess(appDir: File, baseEnv: Map<String, String>) {
        val nativeDir = context.applicationInfo.nativeLibraryDir
        val nodeBin = File(nativeDir, "libnode_bin.so")
        if (!nodeBin.exists()) {
            throw IllegalStateException("Bundled Node runtime missing at ${nodeBin.absolutePath}")
        }

        val pb = ProcessBuilder(nodeBin.absolutePath, File(appDir, "server.js").absolutePath)
        pb.directory(appDir)
        pb.redirectErrorStream(true)
        pb.environment().putAll(baseEnv)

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
