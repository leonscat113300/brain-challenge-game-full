package com.brainchallenge.PKG;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Window;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * Offline WebView host for the Brain Challenge game.
 * The static export ships in assets/www and is served over a synthetic
 * https origin (https://appassets.local/) through shouldInterceptRequest()
 * so that absolute /_next/ asset paths, localStorage, WebAudio and fetch()
 * behave exactly like on a real website — fully offline.
 */
public class MainActivity extends Activity {

  private static final String HOST = "appassets.local";
  private static final String START_URL = "https://" + HOST + "/index.html";
  private WebView web;

  private static final Map<String, String> MIME;
  static {
    MIME = new HashMap<>();
    MIME.put("html", "text/html");
    MIME.put("js", "application/javascript");
    MIME.put("mjs", "application/javascript");
    MIME.put("css", "text/css");
    MIME.put("json", "application/json");
    MIME.put("map", "application/json");
    MIME.put("webmanifest", "application/manifest+json");
    MIME.put("png", "image/png");
    MIME.put("jpg", "image/jpeg");
    MIME.put("jpeg", "image/jpeg");
    MIME.put("gif", "image/gif");
    MIME.put("webp", "image/webp");
    MIME.put("svg", "image/svg+xml");
    MIME.put("ico", "image/x-icon");
    MIME.put("txt", "text/plain");
    MIME.put("woff", "font/woff");
    MIME.put("woff2", "font/woff2");
    MIME.put("ttf", "font/ttf");
    MIME.put("otf", "font/otf");
    MIME.put("mp3", "audio/mpeg");
    MIME.put("ogg", "audio/ogg");
    MIME.put("wav", "audio/wav");
    MIME.put("mp4", "video/mp4");
  }

  @SuppressLint("SetJavaScriptEnabled")
  @Override
  protected void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    Window w = getWindow();
    w.setStatusBarColor(Color.parseColor("#2A1D33"));
    w.setNavigationBarColor(Color.parseColor("#2A1D33"));

    web = new WebView(this);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setDatabaseEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setLoadWithOverviewMode(true);
    s.setUseWideViewPort(true);
    s.setTextZoom(100);
    s.setSupportZoom(false);
    s.setBuiltInZoomControls(false);
    s.setDisplayZoomControls(false);
    web.setBackgroundColor(Color.parseColor("#FFF8E1"));

    web.setWebViewClient(new WebViewClient() {
      @Override
      public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        Uri url = request.getUrl();
        if (HOST.equals(url.getHost())) {
          return serveAsset(url.getPath());
        }
        return super.shouldInterceptRequest(view, request);
      }

      @Override
      public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        /* never navigate away from the bundled game */
        return !HOST.equals(request.getUrl().getHost());
      }

      @Override
      public void onPageFinished(WebView v, String url) {
        String seed =
          "(function(){try{" +
          "var K='brain-challenge-save-r2';" +
          "var raw=localStorage.getItem(K);" +
          "if(!raw){localStorage.setItem(K,JSON.stringify({state:{lang:'LANG'},version:7}));location.reload();return;}" +
          "var d=JSON.parse(raw);" +
          "if(d&&d.state&&!d.state.lang){d.state.lang='LANG';localStorage.setItem(K,JSON.stringify(d));location.reload();}" +
          "}catch(e){}})();";
        v.evaluateJavascript(seed, null);
      }
    });

    setContentView(web);
    web.loadUrl(START_URL);
  }

  private WebResourceResponse serveAsset(String rawPath) {
    String path = (rawPath == null || rawPath.isEmpty()) ? "/index.html" : rawPath;
    if (path.equals("/")) {
      path = "/index.html";
    }
    /* assets live under assets/www inside the APK */
    String assetPath = "www" + path;

    String ext = "";
    int dot = assetPath.lastIndexOf('.');
    if (dot >= 0) {
      ext = assetPath.substring(dot + 1).toLowerCase();
    }
    String mime = MIME.get(ext);
    if (mime == null) {
      mime = "application/octet-stream";
    }
    String encoding = (mime.startsWith("text/") || mime.contains("javascript")
            || mime.contains("json") || mime.contains("svg+xml")) ? "utf-8" : null;

    try {
      InputStream in = getAssets().open(assetPath);
      return new WebResourceResponse(mime, encoding, in);
    } catch (IOException e) {
      /* asset not found — serve an empty 404 */
      try {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                new HashMap<>(), new ByteArrayInputStream(new byte[0]));
      } catch (Throwable t) {
        return null;
      }
    }
  }

  @Override
  public void onBackPressed() {
    if (web != null && web.canGoBack()) {
      web.goBack();
    } else {
      super.onBackPressed();
    }
  }

  @Override
  protected void onDestroy() {
    if (web != null) {
      web.destroy();
    }
    super.onDestroy();
  }
}
