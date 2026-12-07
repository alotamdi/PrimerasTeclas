package app.primerasteclas;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.graphics.Color;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * Muestra la app web empaquetada en assets/www. Los archivos se sirven desde un
 * origen https ficticio para que el navegador integrado los trate como contexto seguro;
 * nada sale a la red.
 */
public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final String START = "https://" + HOST + "/index.html";

    private static final int PICK_FILE = 1;
    private static final int SAVE_FILE = 2;

    private WebView web;
    private MidiBridge midi;
    private ValueCallback<Uri[]> fileCallback;
    private String pendingSave;   // texto de la copia de seguridad mientras se elige dónde guardarla

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#1a1350"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        web.setWebViewClient(new AssetClient());
        web.setWebChromeClient(new Chrome());

        midi = new MidiBridge(this, web);
        web.addJavascriptInterface(midi, "NativeMidi");
        web.addJavascriptInterface(new Files(), "NativeFiles");

        setContentView(web);
        if (state == null) web.loadUrl(START); else web.restoreState(state);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        midi.close();
        web.destroy();
        super.onDestroy();
    }

    /** Diálogos de confirmación y selector de archivos (para importar canciones MIDI). */
    private final class Chrome extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (fileCallback != null) fileCallback.onReceiveValue(null);
            fileCallback = callback;
            Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType("*/*");   // muchos gestores no reconocen el tipo audio/midi
            try {
                startActivityForResult(Intent.createChooser(intent, "Elegir archivo"), PICK_FILE);
            } catch (ActivityNotFoundException e) {
                fileCallback = null;
                callback.onReceiveValue(null);
            }
            return true;
        }
    }

    /** Guarda un archivo de texto donde elija la persona (copia de seguridad del progreso). */
    private final class Files {
        @JavascriptInterface
        public void save(final String name, final String content) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    pendingSave = content;
                    Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("application/json");
                    intent.putExtra(Intent.EXTRA_TITLE, name);
                    try {
                        startActivityForResult(intent, SAVE_FILE);
                    } catch (ActivityNotFoundException e) {
                        pendingSave = null;
                        notifySaved(false);
                    }
                }
            });
        }
    }

    private void notifySaved(boolean ok) {
        web.evaluateJavascript("window.__nativeFileSaved && window.__nativeFileSaved(" + ok + ")", null);
    }

    private boolean writePending(Uri uri) {
        if (uri == null || pendingSave == null) return false;
        try (OutputStream out = getContentResolver().openOutputStream(uri)) {
            if (out == null) return false;
            out.write(pendingSave.getBytes(StandardCharsets.UTF_8));
            return true;
        } catch (IOException | SecurityException e) {
            return false;
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == SAVE_FILE) {
            boolean ok = result == RESULT_OK && data != null && writePending(data.getData());
            pendingSave = null;
            notifySaved(ok);
            return;
        }
        if (request != PICK_FILE || fileCallback == null) return;
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        fileCallback.onReceiveValue(uri != null ? new Uri[] { uri } : null);
        fileCallback = null;
    }

    private final class AssetClient extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            if (!HOST.equals(request.getUrl().getHost())) return blocked();
            String path = request.getUrl().getPath();
            if (path == null || path.equals("/")) path = "/index.html";
            if (path.contains("..")) return blocked();
            try {
                InputStream in = getAssets().open("www" + path);
                WebResourceResponse res = new WebResourceResponse(mime(path), "utf-8", in);
                Map<String, String> headers = new HashMap<>();
                headers.put("Cache-Control", "no-cache");
                res.setResponseHeaders(headers);
                return res;
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                        new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
            }
        }

        // La app no necesita internet: cualquier otra dirección se rechaza.
        private WebResourceResponse blocked() {
            return new WebResourceResponse("text/plain", "utf-8", 403, "Forbidden",
                    new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return !HOST.equals(request.getUrl().getHost());
        }

        private String mime(String path) {
            if (path.endsWith(".js") || path.endsWith(".mjs")) return "text/javascript";
            if (path.endsWith(".html")) return "text/html";
            if (path.endsWith(".css")) return "text/css";
            if (path.endsWith(".svg")) return "image/svg+xml";
            if (path.endsWith(".webmanifest") || path.endsWith(".json")) return "application/json";
            String ext = MimeTypeMap.getFileExtensionFromUrl(path);
            String type = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
            return type != null ? type : "application/octet-stream";
        }
    }
}
