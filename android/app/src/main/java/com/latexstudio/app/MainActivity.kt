package com.latexstudio.app

import android.annotation.SuppressLint
import android.app.Activity
import android.content.ContentValues
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.util.TypedValue
import android.view.Gravity
import android.view.View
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
import android.widget.ProgressBar
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL

class MainActivity : AppCompatActivity() {

    private lateinit var serverManager: ServerManager
    private lateinit var webView: WebView
    private lateinit var splashOverlay: LinearLayout
    private lateinit var splashStatus: TextView
    private lateinit var splashErrorBox: ScrollView
    private lateinit var splashErrorText: TextView
    private lateinit var retryBtn: Button
    private lateinit var spinner: ProgressBar

    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var loadedOnce = false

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
        serverManager = ServerManager(applicationContext)

        val root = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#0D0F15"))
        }

        webView = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#0D0F15"))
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
                // Open external links (GitHub, DOI, etc.) in default browser
                return try {
                    startActivity(Intent(Intent.ACTION_VIEW, uri))
                    true
                } catch (_: Exception) {
                    false
                }
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                injectBlobDownloadHook()
                splashOverlay.animate().alpha(0f).setDuration(220).withEndAction {
                    splashOverlay.visibility = View.GONE
                }.start()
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

        splashOverlay = buildSplashOverlay()
        root.addView(webView, FrameLayout.LayoutParams(-1, -1))
        root.addView(splashOverlay, FrameLayout.LayoutParams(-1, -1))
        setContentView(root)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) webView.goBack()
                else moveTaskToBack(true)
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

    override fun onStop() {
        super.onStop()
        serverManager.scheduleIdleShutdown()
    }

    override fun onDestroy() {
        serverManager.stopNow()
        super.onDestroy()
    }

    private fun buildSplashOverlay(): LinearLayout {
        val pad = dp(28)
        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#0D0F15"))
            setPadding(pad, pad, pad, pad)

            val badge = TextView(context).apply {
                text = "TeX"
                setTextColor(Color.WHITE)
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 22f)
                typeface = Typeface.DEFAULT_BOLD
                setPadding(dp(18), dp(10), dp(18), dp(10))
                setBackgroundColor(Color.parseColor("#6366F1"))
            }
            addView(badge)

            val title = TextView(context).apply {
                text = "LaTeX Studio"
                setTextColor(Color.parseColor("#F8FAFC"))
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 20f)
                typeface = Typeface.DEFAULT_BOLD
                setPadding(0, dp(14), 0, dp(6))
            }
            addView(title)

            spinner = ProgressBar(context).apply {
                setPadding(0, dp(8), 0, dp(10))
            }
            addView(spinner)

            splashStatus = TextView(context).apply {
                text = "Starting local engine..."
                setTextColor(Color.parseColor("#94A3B8"))
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 13.5f)
                gravity = Gravity.CENTER
            }
            addView(splashStatus)

            splashErrorText = TextView(context).apply {
                setTextColor(Color.parseColor("#FCA5A5"))
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 11.5f)
                typeface = Typeface.MONOSPACE
                setPadding(dp(12), dp(12), dp(12), dp(12))
            }
            splashErrorBox = ScrollView(context).apply {
                visibility = View.GONE
                setBackgroundColor(Color.parseColor("#181C28"))
                addView(splashErrorText)
            }
            addView(splashErrorBox, LinearLayout.LayoutParams(-1, dp(220)).apply {
                topMargin = dp(16)
            })

            retryBtn = Button(context).apply {
                text = "Retry Launch"
                visibility = View.GONE
                setOnClickListener { bootStudio() }
            }
            addView(retryBtn, LinearLayout.LayoutParams(-2, -2).apply {
                topMargin = dp(14)
            })
        }
    }

    private fun bootStudio() {
        splashOverlay.visibility = View.VISIBLE
        splashOverlay.alpha = 1f
        spinner.visibility = View.VISIBLE
        splashErrorBox.visibility = View.GONE
        retryBtn.visibility = View.GONE
        splashStatus.text = "Starting local engine..."

        serverManager.ensureStarted(
            onStatus = { msg -> splashStatus.text = msg },
            onReady = {
                if (!loadedOnce) {
                    loadedOnce = true
                    webView.loadUrl(ServerManager.BASE_URL)
                } else {
                    webView.reload()
                }
            },
            onError = { err ->
                spinner.visibility = View.GONE
                splashStatus.text = "Could not start engine"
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
            try {
                val conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 15_000
                    readTimeout = 60_000
                }
                val cd = conn.getHeaderField("Content-Disposition") ?: contentDisposition
                val mime = conn.contentType?.substringBefore(';') ?: mimeType ?: "application/octet-stream"
                val fileName = URLUtil.guessFileName(urlStr, cd, mime)
                val bytes = conn.inputStream.use { it.readBytes() }
                conn.disconnect()
                saveBytesToDownloads(fileName, mime, bytes)
            } catch (e: Exception) {
                runOnUiThread {
                    Toast.makeText(this, "Download failed: ${e.message}", Toast.LENGTH_LONG).show()
                }
            }
        }.start()
    }

    private fun saveBytesToDownloads(fileName: String, mimeType: String, bytes: ByteArray) {
        val cleanName = fileName.replace(Regex("[\\\\/:*?\"<>|]+"), "_").ifBlank { "latex_export.pdf" }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val values = ContentValues().apply {
                put(MediaStore.Downloads.DISPLAY_NAME, cleanName)
                put(MediaStore.Downloads.MIME_TYPE, mimeType)
                put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
            }
            val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                ?: throw IllegalStateException("Could not create file in Downloads")
            contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
        } else {
            @Suppress("DEPRECATION")
            val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
            dir.mkdirs()
            FileOutputStream(File(dir, cleanName)).use { it.write(bytes) }
        }
        runOnUiThread {
            Toast.makeText(this, "Saved to Downloads: $cleanName", Toast.LENGTH_LONG).show()
        }
    }

    inner class AndroidDownloadBridge {
        @JavascriptInterface
        fun restartEngine() {
            runOnUiThread {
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
    }

    private fun dp(v: Int): Int =
        TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v.toFloat(), resources.displayMetrics).toInt()
}
