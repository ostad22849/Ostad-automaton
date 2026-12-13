package com.ostad.igtools

import android.annotation.SuppressLint
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.TextUtils
import android.util.Base64
import android.view.Gravity
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebStorage
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var urlLabel: TextView
    private val mainHandler = Handler(Looper.getMainLooper())
    private val httpExecutor = Executors.newCachedThreadPool()
    private val prefsName = "ostad_ig_tools_prefs_v19"
    private val ledgerKey = "ostad_persistent_ledger"

    private var cachedEngineScript: String = ""
    private var uaIndex = 0

    private val userAgents = listOf(
        "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
        "Mozilla/5.0 (Linux; Android 13; Pixel 7 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Mobile Safari/537.36",
        "Mozilla/5.0 (Linux; Android 14; CPH2581) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36",
        "Mozilla/5.0 (Linux; Android 13; 2210132G) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36",
        "Mozilla/5.0 (Linux; Android 14; V2307) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36"
    )

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        cachedEngineScript = loadEngineAsset()

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#0F172A"))
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }

        // Top compact navigation bar
        val topBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(Color.parseColor("#0F172A"))
            setPadding(dp(8), dp(6), dp(8), dp(6))
        }

        val btnBack = makeChipButton("◀", "#1E293B", "#E2E8F0") {
            if (webView.canGoBack()) webView.goBack()
        }
        urlLabel = TextView(this).apply {
            text = "instagram.com"
            setTextColor(Color.parseColor("#CBD5E1"))
            textSize = 12f
            maxLines = 1
            ellipsize = TextUtils.TruncateAt.END
            setPadding(dp(8), 0, dp(8), 0)
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        }
        val btnAc = makeChipButton("AC", "#1E3A8A", "#DBEAFE") {
            webView.loadUrl("https://accountscenter.instagram.com/personal_info/contact_points/")
        }
        val btnReload = makeChipButton("↻", "#1E293B", "#E2E8F0") {
            webView.reload()
        }

        topBar.addView(btnBack)
        topBar.addView(urlLabel)
        topBar.addView(btnAc)
        topBar.addView(btnReload)
        root.addView(topBar)

        // Fullscreen WebView
        webView = WebView(this).apply {
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                0,
                1f
            )
        }

        val cm = CookieManager.getInstance()
        cm.setAcceptCookie(true)
        cm.setAcceptThirdPartyCookies(webView, true)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            javaScriptCanOpenWindowsAutomatically = true
            useWideViewPort = true
            loadWithOverviewMode = true
            mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            userAgentString = userAgents[uaIndex]
        }

        webView.addJavascriptInterface(OstadNativeBridge(), "OstadNative")

        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                return false
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                if (url != null) {
                    urlLabel.text = url.removePrefix("https://").removePrefix("http://")
                }
                injectEngineScript()
            }

            override fun doUpdateVisitedHistory(view: WebView?, url: String?, isReload: Boolean) {
                super.doUpdateVisitedHistory(view, url, isReload)
                if (url != null) {
                    urlLabel.text = url.removePrefix("https://").removePrefix("http://")
                }
                injectEngineScript()
            }
        }

        root.addView(webView)

        // Bottom native action bar: Green "Copy Cookies" + Blue "Login"
        val bottomBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(Color.parseColor("#0F172A"))
            setPadding(dp(10), dp(6), dp(10), dp(8))
        }

        val btnCopyCookies = makeActionButton("🍪 Copy Cookies", "#16A34A", "#FFFFFF") {
            handleNativeCopyCookies()
        }.apply {
            layoutParams = LinearLayout.LayoutParams(0, dp(42), 1f).apply {
                marginEnd = dp(8)
            }
        }

        val btnLoginFresh = makeActionButton("🔄 Login (FP + Clear)", "#2563EB", "#FFFFFF") {
            rotateAndClearToLoginInternal()
        }.apply {
            layoutParams = LinearLayout.LayoutParams(0, dp(42), 1f)
        }

        bottomBar.addView(btnCopyCookies)
        bottomBar.addView(btnLoginFresh)
        root.addView(bottomBar)

        setContentView(root)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    finish()
                }
            }
        })

        webView.loadUrl("https://www.instagram.com/accounts/login/")
    }

    private fun loadEngineAsset(): String {
        return try {
            assets.open("ostad_engine.js").bufferedReader().use { it.readText() }
        } catch (e: Exception) {
            ""
        }
    }

    private fun injectEngineScript() {
        val code = cachedEngineScript.ifEmpty { loadEngineAsset() }
        if (code.isBlank()) return
        val wrapped = "try { " + code + " } catch (err) { console.error('OstadEngineErr', err); }"
        webView.evaluateJavascript(wrapped, null)
    }

    private fun collectAllIgCookies(): String {
        val cm = CookieManager.getInstance()
        val domains = listOf(
            "https://www.instagram.com/",
            "https://instagram.com/",
            "https://i.instagram.com/",
            "https://accountscenter.instagram.com/",
            "https://accountscenter.meta.com/"
        )
        val merged = LinkedHashMap<String, String>()
        for (url in domains) {
            val raw = cm.getCookie(url) ?: continue
            for (part in raw.split(";")) {
                val idx = part.indexOf('=')
                if (idx > 0) {
                    val k = part.substring(0, idx).trim()
                    val v = part.substring(idx + 1).trim()
                    if (k.isNotEmpty() && !merged.containsKey(k)) {
                        merged[k] = v
                    }
                }
            }
        }
        return merged.entries.joinToString("; ") { "${it.key}=${it.value}" }
    }

    private fun handleNativeCopyCookies() {
        val cookies = collectAllIgCookies()
        if (cookies.isBlank()) {
            Toast.makeText(this, "No Instagram cookies found yet", Toast.LENGTH_SHORT).show()
            return
        }
        copyToClipboard(cookies)
        val hasSession = cookies.contains("sessionid=")
        Toast.makeText(
            this,
            if (hasSession) "✓ Full Cookies (sessionid) copied & added to Sheet!" else "Partial cookies copied",
            Toast.LENGTH_SHORT
        ).show()

        val b64 = Base64.encodeToString(cookies.toByteArray(Charsets.UTF_8), Base64.NO_WRAP)
        val js = """
            (function() {
                try {
                    var bin = atob('$b64');
                    var bytes = new Uint8Array(bin.length);
                    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
                    var ck = new TextDecoder('utf-8').decode(bytes);
                    if (window.__ostadOnNativeCookieCaptured) window.__ostadOnNativeCookieCaptured(ck, '');
                } catch (e) {}
            })();
        """.trimIndent()
        webView.evaluateJavascript(js, null)
    }

    private fun rotateAndClearToLoginInternal() {
        mainHandler.post {
            try {
                val cm = CookieManager.getInstance()
                cm.removeAllCookies(null)
                cm.flush()
                WebStorage.getInstance().deleteAllData()
                webView.clearCache(true)
                webView.clearHistory()
                uaIndex = (uaIndex + 1) % userAgents.size
                webView.settings.userAgentString = userAgents[uaIndex]
                Toast.makeText(this, "🔄 Data Cleared + Fingerprint Changed (#${uaIndex + 1})", Toast.LENGTH_SHORT).show()
                webView.loadUrl("https://www.instagram.com/accounts/login/")
            } catch (e: Exception) {
                Toast.makeText(this, "Reset failed: ${e.message}", Toast.LENGTH_SHORT).show()
            }
        }
    }

    private fun copyToClipboard(text: String) {
        val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        clipboard.setPrimaryClip(ClipData.newPlainText("ostad_copy", text))
    }

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()

    private fun makeChipButton(label: String, bgHex: String, fgHex: String, onClick: () -> Unit): Button {
        return Button(this).apply {
            text = label
            setTextColor(Color.parseColor(fgHex))
            textSize = 12f
            typeface = Typeface.DEFAULT_BOLD
            isAllCaps = false
            setPadding(dp(10), 0, dp(10), 0)
            minimumWidth = 0
            minWidth = dp(34)
            minimumHeight = 0
            minHeight = dp(30)
            background = GradientDrawable().apply {
                setColor(Color.parseColor(bgHex))
                cornerRadius = dp(8).toFloat()
            }
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT,
                dp(30)
            ).apply { marginStart = dp(4) }
            setOnClickListener { onClick() }
        }
    }

    private fun makeActionButton(label: String, bgHex: String, fgHex: String, onClick: () -> Unit): Button {
        return Button(this).apply {
            text = label
            setTextColor(Color.parseColor(fgHex))
            textSize = 13f
            typeface = Typeface.DEFAULT_BOLD
            isAllCaps = false
            background = GradientDrawable().apply {
                setColor(Color.parseColor(bgHex))
                cornerRadius = dp(10).toFloat()
            }
            setOnClickListener { onClick() }
        }
    }

    inner class OstadNativeBridge {
        @JavascriptInterface
        fun loadLedger(): String {
            return getSharedPreferences(prefsName, Context.MODE_PRIVATE)
                .getString(ledgerKey, "") ?: ""
        }

        @JavascriptInterface
        fun saveLedger(json: String) {
            getSharedPreferences(prefsName, Context.MODE_PRIVATE)
                .edit()
                .putString(ledgerKey, json)
                .apply()
        }

        @JavascriptInterface
        fun getFullCookies(): String {
            return collectAllIgCookies()
        }

        @JavascriptInterface
        fun copyText(text: String) {
            mainHandler.post {
                copyToClipboard(text)
                Toast.makeText(this@MainActivity, "Copied to clipboard", Toast.LENGTH_SHORT).show()
            }
        }

        @JavascriptInterface
        fun rotateAndClearToLogin() {
            rotateAndClearToLoginInternal()
        }

        @JavascriptInterface
        fun httpRequestAsync(
            reqId: String,
            urlStr: String,
            method: String,
            headersJson: String,
            bodyStr: String
        ) {
            httpExecutor.execute {
                val resultObj = JSONObject()
                var conn: HttpURLConnection? = null
                try {
                    val url = URL(urlStr)
                    conn = (url.openConnection() as HttpURLConnection).apply {
                        requestMethod = method.uppercase()
                        connectTimeout = 15000
                        readTimeout = 15000
                        useCaches = false
                        setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/124.0.0.0 Mobile Safari/537.36")
                    }

                    if (headersJson.isNotBlank()) {
                        try {
                            val hdr = JSONObject(headersJson)
                            val keys = hdr.keys()
                            while (keys.hasNext()) {
                                val k = keys.next()
                                if (!k.equals("Origin", ignoreCase = true)) {
                                    conn.setRequestProperty(k, hdr.optString(k))
                                }
                            }
                        } catch (_: Exception) {}
                    }

                    if (method.equals("POST", ignoreCase = true) || method.equals("PUT", ignoreCase = true)) {
                        conn.doOutput = true
                        val bytes = bodyStr.toByteArray(Charsets.UTF_8)
                        conn.outputStream.use { it.write(bytes) }
                    }

                    val code = conn.responseCode
                    val stream = if (code in 200..299) conn.inputStream else (conn.errorStream ?: conn.inputStream)
                    val bodyText = if (stream != null) {
                        BufferedReader(InputStreamReader(stream, Charsets.UTF_8)).use { it.readText() }
                    } else ""

                    resultObj.put("ok", code in 200..299 || code == 204)
                    resultObj.put("status", code)
                    resultObj.put("body", bodyText)
                } catch (e: Exception) {
                    resultObj.put("ok", false)
                    resultObj.put("status", 0)
                    resultObj.put("error", e.message ?: "Network error")
                } finally {
                    conn?.disconnect()
                }

                val b64 = Base64.encodeToString(resultObj.toString().toByteArray(Charsets.UTF_8), Base64.NO_WRAP)
                val safeId = reqId.replace("'", "")
                mainHandler.post {
                    webView.evaluateJavascript("window.__ostadNativeHttpCb && window.__ostadNativeHttpCb('$safeId', '$b64');", null)
                }
            }
        }
    }
}
