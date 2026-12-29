package com.latexstudio.app

import android.annotation.SuppressLint
import android.app.Activity
import android.content.ClipData
import android.content.ContentValues
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.FileProvider
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import kotlin.math.ceil

class MainActivity : AppCompatActivity() {

    private lateinit var serverManager: ServerManager
    private lateinit var rootView: FrameLayout
    private lateinit var webView: WebView
    private lateinit var errorOverlay: FrameLayout
    private lateinit var errorStatus: TextView
    private lateinit var splashErrorBox: ScrollView
    private lateinit var splashErrorText: TextView
    private lateinit var retryBtn: Button
    private val splashBgColor = Color.parseColor("#F8F7FC")
    private var preDrawSafetyRunnable: Runnable? = null
    private var appLaunchElapsedMs: Long = 0L

    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var loadedOnce = false
    private var lastHomeBackPressMs = 0L
    private var wasImeVisible = false
    private var pageLoaded = false
    @Volatile private var webSplashCommitted = false
    @Volatile private var startupFailed = false
    private var lastSafeAreaDp = intArrayOf(0, 0, 0, 0)

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val cb = filePathCallback
        filePathCallback = null
        if (cb == null) return@registerForActivityResult

        val uris = mutableListOf<Uri>()
        if (result.resultCode == Activity.RESULT_OK) {
            val data = result.data
            val clip = data?.clipData
            if (clip != null) {
                for (i in 0 until clip.itemCount) {
                    clip.getItemAt(i)?.uri?.let { uris.add(it) }
                }
            } else {
                data?.data?.let { uris.add(it) }
            }
        }
        cb.onReceiveValue(if (uris.isNotEmpty()) uris.toTypedArray() else null)
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        appLaunchElapsedMs = android.os.SystemClock.elapsedRealtime()
        WindowCompat.setDecorFitsSystemWindows(window, false)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.attributes = window.attributes.apply {
                layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
        }
        window.setBackgroundDrawableResource(R.drawable.splash_window_bg)
        serverManager = ServerManager(applicationContext)

        rootView = FrameLayout(this).apply {
            setBackgroundResource(R.drawable.splash_window_bg)
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            splashScreen.setOnExitAnimationListener { splashView ->
                splashView.remove()
            }
        }

        webView = WebView(this).apply {
            setBackgroundColor(splashBgColor)
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = true
            settings.mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            settings.setSupportZoom(true)
            settings.builtInZoomControls = false
            settings.displayZoomControls = false
            settings.useWideViewPort = true
            settings.loadWithOverviewMode = true
            addJavascriptInterface(AndroidDownloadBridge(), "AndroidBridge")
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val uri = request?.url ?: return false
                val host = uri.host ?: ""
                if (host == "127.0.0.1" || host == "localhost") return false
                return try {
                    startActivity(Intent(Intent.ACTION_VIEW, uri))
                    true
                } catch (_: Exception) {
                    false
                }
            }

            override fun onPageCommitVisible(view: WebView?, url: String?) {
                super.onPageCommitVisible(view, url)
                val host = try { Uri.parse(url ?: "").host ?: "" } catch (_: Exception) { "" }
                if (host == "127.0.0.1" || host == "localhost") {
                    markWebSplashCommitted()
                }
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                pageLoaded = true
                injectBlobDownloadHook()
                injectSafeAreaInsetsToWeb()
                markWebSplashCommitted()
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                callback: ValueCallback<Array<Uri>>?,
                params: FileChooserParams?
            ): Boolean {
                filePathCallback?.onReceiveValue(null)
                filePathCallback = callback
                val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "*/*"
                    putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params?.mode == FileChooserParams.MODE_OPEN_MULTIPLE)
                }
                return try {
                    fileChooserLauncher.launch(Intent.createChooser(intent, "Select files"))
                    true
                } catch (_: Exception) {
                    filePathCallback = null
                    false
                }
            }
        }

        webView.setDownloadListener { url, _, contentDisposition, mimeType, _ ->
            if (url.startsWith("blob:")) {
                val safeName = URLUtil.guessFileName(url, contentDisposition, mimeType)
                val js = """
                    (async () => {
                      try {
                        const r = await fetch(${org.json.JSONObject.quote(url)});
                        const b = await r.blob();
                        const rd = new FileReader();
                        rd.onloadend = () => {
                          const b64 = String(rd.result || '').split(',')[1] || '';
                          AndroidBridge.saveBase64File(${org.json.JSONObject.quote(safeName)}, b.type || ${org.json.JSONObject.quote(mimeType ?: "application/octet-stream")}, b64);
                        };
                        rd.readAsDataURL(b);
                      } catch (e) {}
                    })();
                """.trimIndent()
                webView.evaluateJavascript(js, null)
            } else {
                downloadUrlToPublicDownloads(url, contentDisposition, mimeType)
            }
        }

        errorOverlay = buildErrorOverlay()
        errorOverlay.visibility = View.GONE
        rootView.addView(webView, FrameLayout.LayoutParams(-1, -1))
        rootView.addView(errorOverlay, FrameLayout.LayoutParams(-1, -1))
        setContentView(rootView)

        rootView.viewTreeObserver.addOnPreDrawListener(object : ViewTreeObserver.OnPreDrawListener {
            override fun onPreDraw(): Boolean {
                return if (webSplashCommitted || startupFailed) {
                    rootView.viewTreeObserver.removeOnPreDrawListener(this)
                    true
                } else {
                    false
                }
            }
        })
        val safetyRun = Runnable {
            if (!isFinishing && !isDestroyed) {
                markWebSplashCommitted()
            }
        }
        preDrawSafetyRunnable = safetyRun
        rootView.postDelayed(safetyRun, 10_000L)

        ViewCompat.setOnApplyWindowInsetsListener(rootView) { view, windowInsets ->
            val ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime())
            val cutout = windowInsets.getInsets(WindowInsetsCompat.Type.displayCutout())
            val imeVisible = windowInsets.isVisible(WindowInsetsCompat.Type.ime()) || ime.bottom > 0

            val padLeft = ime.left
            val padTop = 0
            val padRight = ime.right
            val padBottom = ime.bottom

            if (view.paddingLeft != padLeft || view.paddingTop != padTop ||
                view.paddingRight != padRight || view.paddingBottom != padBottom
            ) {
                view.setPadding(padLeft, padTop, padRight, padBottom)
            }

            val density = resources.displayMetrics.density.takeIf { it > 0f } ?: 1f
            val safeTop = ceil(cutout.top / density).toInt()
            val safeRight = ceil(cutout.right / density).toInt()
            val safeBottom = if (!imeVisible) ceil(cutout.bottom / density).toInt() else 0
            val safeLeft = ceil(cutout.left / density).toInt()
            updateSafeAreaInsets(safeTop, safeRight, safeBottom, safeLeft)

            if (wasImeVisible && !imeVisible) {
                window.decorView.post { applyImmersiveFullscreen() }
            }
            wasImeVisible = imeVisible

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                WindowInsetsCompat.Builder(windowInsets)
                    .setInsets(WindowInsetsCompat.Type.ime(), Insets.NONE)
                    .setInsets(WindowInsetsCompat.Type.systemBars(), Insets.NONE)
                    .build()
            } else {
                WindowInsetsCompat.CONSUMED
            }
        }
        applyImmersiveFullscreen()
        ViewCompat.requestApplyInsets(rootView)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (errorOverlay.visibility == View.VISIBLE) {
                    moveTaskToBack(true)
                    return
                }
                webView.evaluateJavascript(
                    "(function(){try{return typeof window.__lsHandleAndroidBack==='function'?Boolean(window.__lsHandleAndroidBack()):false;}catch(e){return false;}})()"
                ) { result ->
                    if (isFinishing || isDestroyed) return@evaluateJavascript
                    val handled = result?.trim() == "true"
                    if (handled) {
                        lastHomeBackPressMs = 0L
                        return@evaluateJavascript
                    }
                    val now = System.currentTimeMillis()
                    if (now - lastHomeBackPressMs <= 2_000L) {
                        lastHomeBackPressMs = 0L
                        moveTaskToBack(true)
                    } else {
                        lastHomeBackPressMs = now
                        Toast.makeText(
                            this@MainActivity,
                            "Press Back again to exit LoTusX Studio",
                            Toast.LENGTH_SHORT
                        ).show()
                    }
                }
            }
        })

        bootStudio()
    }

    override fun onStart() {
        super.onStart()
        serverManager.cancelIdleShutdown()
        if (loadedOnce && !serverManager.isRunning()) {
            bootStudio()
        }
    }

    override fun onResume() {
        super.onResume()
        applyImmersiveFullscreen()
        if (::rootView.isInitialized) {
            ViewCompat.requestApplyInsets(rootView)
        }
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            applyImmersiveFullscreen()
        }
    }

    override fun onStop() {
        super.onStop()
        // Keep the local Node engine alive while the user is browsing the Android file picker
        if (filePathCallback == null) {
            serverManager.scheduleIdleShutdown()
        }
    }

    override fun onDestroy() {
        preDrawSafetyRunnable?.let { rootView.removeCallbacks(it) }
        preDrawSafetyRunnable = null
        filePathCallback?.onReceiveValue(null)
        filePathCallback = null
        try {
            (webView.parent as? ViewGroup)?.removeView(webView)
            webView.stopLoading()
            webView.removeJavascriptInterface("AndroidBridge")
            webView.destroy()
        } catch (_: Exception) {}
        serverManager.stopNow()
        super.onDestroy()
    }

    private fun applyImmersiveFullscreen() {
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        controller.systemBarsBehavior =
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        controller.isAppearanceLightStatusBars = false
        controller.isAppearanceLightNavigationBars = false
        controller.hide(WindowInsetsCompat.Type.systemBars())
    }

    private fun updateSafeAreaInsets(top: Int, right: Int, bottom: Int, left: Int) {
        if (lastSafeAreaDp[0] == top && lastSafeAreaDp[1] == right &&
            lastSafeAreaDp[2] == bottom && lastSafeAreaDp[3] == left
        ) {
            return
        }
        lastSafeAreaDp = intArrayOf(top, right, bottom, left)
        if (pageLoaded) {
            injectSafeAreaInsetsToWeb()
        }
    }

    private fun injectSafeAreaInsetsToWeb() {
        if (!::webView.isInitialized) return
        val top = lastSafeAreaDp[0]
        val right = lastSafeAreaDp[1]
        val bottom = lastSafeAreaDp[2]
        val left = lastSafeAreaDp[3]
        val js = """
            (function(){
              var s = document.documentElement && document.documentElement.style;
              if (!s) return;
              s.setProperty('--ls-native-safe-top', '${top}px');
              s.setProperty('--ls-native-safe-right', '${right}px');
              s.setProperty('--ls-native-safe-bottom', '${bottom}px');
              s.setProperty('--ls-native-safe-left', '${left}px');
            })();
        """.trimIndent()
        webView.evaluateJavascript(js, null)
    }

    private fun markWebSplashCommitted() {
        runOnUiThread {
            if (webSplashCommitted) return@runOnUiThread
            webSplashCommitted = true
            preDrawSafetyRunnable?.let { rootView.removeCallbacks(it) }
            preDrawSafetyRunnable = null
            applyImmersiveFullscreen()
            if (::rootView.isInitialized) {
                rootView.invalidate()
            }
        }
    }

    private fun buildErrorOverlay(): FrameLayout {
        val overlay = FrameLayout(this).apply {
            setBackgroundColor(splashBgColor)
            visibility = View.GONE
            isClickable = true
            isFocusable = true
        }

        val content = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(dp(28), dp(28), dp(28), dp(28))
        }

        errorStatus = TextView(this).apply {
            text = "Could not start engine"
            gravity = Gravity.CENTER
            setTextColor(Color.parseColor("#15122B"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
            typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
        }
        content.addView(errorStatus, LinearLayout.LayoutParams(-2, -2).apply {
            gravity = Gravity.CENTER_HORIZONTAL
        })

        splashErrorText = TextView(this).apply {
            setTextColor(Color.parseColor("#991B1B"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 11.5f)
            typeface = Typeface.MONOSPACE
            setPadding(dp(12), dp(12), dp(12), dp(12))
        }
        splashErrorBox = ScrollView(this).apply {
            visibility = View.GONE
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#FEF2F2"))
                cornerRadius = dp(12).toFloat()
                setStroke(dp(1), Color.parseColor("#FECACA"))
            }
            addView(splashErrorText)
        }
        content.addView(
            splashErrorBox,
            LinearLayout.LayoutParams(dp(420).coerceAtMost(resources.displayMetrics.widthPixels - dp(48)), dp(190)).apply {
                gravity = Gravity.CENTER_HORIZONTAL
                topMargin = dp(14)
            }
        )

        retryBtn = Button(this).apply {
            text = "Retry Launch"
            visibility = View.GONE
            setTextColor(Color.WHITE)
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#6366F1"))
                cornerRadius = dp(10).toFloat()
            }
            setPadding(dp(20), dp(8), dp(20), dp(8))
            setOnClickListener { bootStudio() }
        }
        content.addView(retryBtn, LinearLayout.LayoutParams(-2, -2).apply {
            gravity = Gravity.CENTER_HORIZONTAL
            topMargin = dp(14)
        })

        overlay.addView(content, FrameLayout.LayoutParams(-1, -1))
        return overlay
    }

    private fun bootStudio() {
        startupFailed = false
        errorOverlay.visibility = View.GONE
        splashErrorBox.visibility = View.GONE
        retryBtn.visibility = View.GONE

        serverManager.ensureStarted(
            onStatus = { _ -> },
            onReady = {
                val elapsed = (android.os.SystemClock.elapsedRealtime() - appLaunchElapsedMs).coerceAtLeast(0L)
                if (!loadedOnce) {
                    loadedOnce = true
                    webView.loadUrl(ServerManager.BASE_URL + "/?fresh=1&launchElapsed=$elapsed")
                } else {
                    webView.reload()
                }
            },
            onError = { err ->
                startupFailed = true
                markWebSplashCommitted()
                errorOverlay.visibility = View.VISIBLE
                errorStatus.text = "Could not start engine"
                splashErrorText.text = err
                splashErrorBox.visibility = View.VISIBLE
                retryBtn.visibility = View.VISIBLE
            }
        )
    }

    private fun injectBlobDownloadHook() {
        val hookJs = """
            (() => {
              if (window.__lsAndroidDlHook) return;
              window.__lsAndroidDlHook = true;
              document.addEventListener('click', (e) => {
                const a = e.target.closest?.('a[download]');
                if (!a || !a.href || !a.href.startsWith('blob:')) return;
                e.preventDefault();
                const fname = a.getAttribute('download') || 'export.bin';
                fetch(a.href).then(r => r.blob()).then(b => {
                  const rd = new FileReader();
                  rd.onloadend = () => {
                    const b64 = String(rd.result || '').split(',')[1] || '';
                    AndroidBridge.saveBase64File(fname, b.type || 'application/octet-stream', b64);
                  };
                  rd.readAsDataURL(b);
                }).catch(() => {});
              }, true);
            })();
        """.trimIndent()
        webView.evaluateJavascript(hookJs, null)
    }

    private fun downloadUrlToPublicDownloads(urlStr: String, contentDisposition: String?, mimeType: String?) {
        Thread {
            var conn: HttpURLConnection? = null
            try {
                conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 15_000
                    readTimeout = 180_000
                }
                val code = conn.responseCode
                if (code !in 200..299) {
                    throw IllegalStateException("HTTP $code")
                }
                val cd = conn.getHeaderField("Content-Disposition") ?: contentDisposition
                val mime = conn.contentType?.substringBefore(';') ?: mimeType ?: "application/octet-stream"
                val fileName = URLUtil.guessFileName(urlStr, cd, mime)
                conn.inputStream.use { inp ->
                    saveStreamToDownloads(fileName, mime, inp)
                }
            } catch (e: Exception) {
                runOnUiThread {
                    Toast.makeText(this, "Download failed: ${e.message}", Toast.LENGTH_LONG).show()
                }
            } finally {
                try { conn?.disconnect() } catch (_: Exception) {}
            }
        }.start()
    }

    private fun saveStreamToDownloads(fileName: String, mimeType: String, input: java.io.InputStream) {
        val cleanName = fileName.replace(Regex("[\\\\/:*?\"<>|]+"), "_").ifBlank { "latex_export.pdf" }
        val buf = ByteArray(32 * 1024)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val values = ContentValues().apply {
                put(MediaStore.Downloads.DISPLAY_NAME, cleanName)
                put(MediaStore.Downloads.MIME_TYPE, mimeType)
                put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
            }
            val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                ?: throw IllegalStateException("Could not create file in Downloads")
            try {
                contentResolver.openOutputStream(uri)?.use { out ->
                    var n: Int
                    while (input.read(buf).also { n = it } != -1) {
                        out.write(buf, 0, n)
                    }
                    out.flush()
                } ?: throw IllegalStateException("Could not open Downloads stream")
            } catch (e: Exception) {
                try { contentResolver.delete(uri, null, null) } catch (_: Exception) {}
                throw e
            }
        } else {
            @Suppress("DEPRECATION")
            val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
            dir.mkdirs()
            val outFile = File(dir, cleanName)
            FileOutputStream(outFile).use { out ->
                var n: Int
                while (input.read(buf).also { n = it } != -1) {
                    out.write(buf, 0, n)
                }
                out.flush()
            }
        }
        runOnUiThread {
            Toast.makeText(this, "Saved to Downloads: $cleanName", Toast.LENGTH_LONG).show()
        }
    }

    private fun saveBytesToDownloads(fileName: String, mimeType: String, bytes: ByteArray) {
        saveStreamToDownloads(fileName, mimeType, bytes.inputStream())
    }

    private fun shareStreamViaSheet(fileName: String, mimeType: String, input: java.io.InputStream) {
        val baseOnly = File(fileName).name
        val cleanName = baseOnly.replace(Regex("[\\\\/:*?\"<>|]+"), "_").ifBlank { "latex_export.pdf" }
        val safeMime = mimeType.substringBefore(';').trim().ifBlank { "application/octet-stream" }
        val shareDir = File(cacheDir, "shared_exports").apply { mkdirs() }

        // Prune stale cached exports older than 1 hour so app cache stays tidy
        val cutoff = System.currentTimeMillis() - 60L * 60L * 1000L
        shareDir.listFiles()?.forEach { old ->
            if (old.isFile && old.lastModified() < cutoff) {
                try { old.delete() } catch (_: Exception) {}
            }
        }

        val outFile = File(shareDir, cleanName)
        val canonicalRoot = shareDir.canonicalPath + File.separator
        if (!outFile.canonicalPath.startsWith(canonicalRoot)) {
            throw IllegalArgumentException("Invalid export file name")
        }

        val buf = ByteArray(32 * 1024)
        FileOutputStream(outFile).use { out ->
            var n: Int
            while (input.read(buf).also { n = it } != -1) {
                out.write(buf, 0, n)
            }
            out.flush()
        }

        val authority = "${BuildConfig.APPLICATION_ID}.fileprovider"
        val contentUri = FileProvider.getUriForFile(this, authority, outFile)

        runOnUiThread {
            if (isFinishing || isDestroyed) return@runOnUiThread
            try {
                val sendIntent = Intent(Intent.ACTION_SEND).apply {
                    type = safeMime
                    putExtra(Intent.EXTRA_STREAM, contentUri)
                    putExtra(Intent.EXTRA_SUBJECT, cleanName)
                    putExtra(Intent.EXTRA_TITLE, cleanName)
                    clipData = ClipData.newRawUri(cleanName, contentUri)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                val chooser = Intent.createChooser(sendIntent, "Share $cleanName").apply {
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                startActivity(chooser)
            } catch (e: Exception) {
                Toast.makeText(this, "Could not open Share Sheet: ${e.message}", Toast.LENGTH_LONG).show()
            }
        }
    }

    inner class AndroidDownloadBridge {
        @JavascriptInterface
        fun getLaunchElapsedMs(): Long =
            (android.os.SystemClock.elapsedRealtime() - appLaunchElapsedMs).coerceAtLeast(0L)

        @JavascriptInterface
        fun onWebSplashPainted() {
            markWebSplashCommitted()
        }

        @JavascriptInterface
        fun onWebAppReady() {
            markWebSplashCommitted()
        }

        @JavascriptInterface
        fun onHomeReady() {
            runOnUiThread {
                if (isFinishing || isDestroyed) return@runOnUiThread
                markWebSplashCommitted()
                if (::rootView.isInitialized) {
                    rootView.setBackgroundColor(splashBgColor)
                }
            }
        }

        @JavascriptInterface
        fun restartEngine() {
            runOnUiThread {
                if (isFinishing || isDestroyed) return@runOnUiThread
                Toast.makeText(this@MainActivity, "Applying update & restarting studio...", Toast.LENGTH_SHORT).show()
                serverManager.stopNow()
                loadedOnce = false
                bootStudio()
            }
        }

        @JavascriptInterface
        fun saveBase64File(fileName: String, mimeType: String, base64Data: String) {
            Thread {
                try {
                    val bytes = Base64.decode(base64Data, Base64.DEFAULT)
                    saveBytesToDownloads(fileName, mimeType, bytes)
                } catch (e: Exception) {
                    runOnUiThread {
                        Toast.makeText(this@MainActivity, "Save failed: ${e.message}", Toast.LENGTH_LONG).show()
                    }
                }
            }.start()
        }

        @JavascriptInterface
        fun shareBase64File(fileName: String, mimeType: String, base64Data: String) {
            Thread {
                try {
                    val bytes = Base64.decode(base64Data, Base64.DEFAULT)
                    shareStreamViaSheet(fileName, mimeType, bytes.inputStream())
                } catch (e: Exception) {
                    runOnUiThread {
                        Toast.makeText(this@MainActivity, "Share failed: ${e.message}", Toast.LENGTH_LONG).show()
                    }
                }
            }.start()
        }

        @JavascriptInterface
        fun shareUrlFile(urlStr: String, suggestedName: String?, mimeType: String?) {
            Thread {
                var conn: HttpURLConnection? = null
                try {
                    val trimmed = urlStr.trim()
                    val fullUrl = if (trimmed.startsWith("/")) ServerManager.BASE_URL + trimmed else trimmed
                    val parsed = URL(fullUrl)
                    val host = parsed.host ?: ""
                    if (host != "127.0.0.1" && host != "localhost") {
                        throw IllegalArgumentException("Only local studio exports can be shared")
                    }
                    conn = (parsed.openConnection() as HttpURLConnection).apply {
                        connectTimeout = 15_000
                        readTimeout = 180_000
                    }
                    val code = conn.responseCode
                    if (code !in 200..299) {
                        throw IllegalStateException("HTTP $code")
                    }
                    val cd = conn.getHeaderField("Content-Disposition")
                    val resolvedMime = conn.contentType?.substringBefore(';')?.trim()
                        ?.takeIf { it.isNotEmpty() }
                        ?: mimeType?.takeIf { it.isNotBlank() }
                        ?: "application/octet-stream"
                    val resolvedName = suggestedName?.takeIf { it.isNotBlank() }
                        ?: URLUtil.guessFileName(fullUrl, cd, resolvedMime)
                    conn.inputStream.use { inp ->
                        shareStreamViaSheet(resolvedName, resolvedMime, inp)
                    }
                } catch (e: Exception) {
                    runOnUiThread {
                        Toast.makeText(this@MainActivity, "Share failed: ${e.message}", Toast.LENGTH_LONG).show()
                    }
                } finally {
                    try { conn?.disconnect() } catch (_: Exception) {}
                }
            }.start()
        }
    }

    private fun dp(v: Int): Int =
        TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v.toFloat(), resources.displayMetrics).toInt()
}
