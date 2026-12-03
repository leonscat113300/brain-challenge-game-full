package com.brainchallenge.PKG;

import android.app.Activity;
import android.os.Bundle;
import android.view.Window;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.graphics.Color;

public class MainActivity extends Activity {
  private WebView web;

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
    s.setAllowFileAccess(true);
    s.setAllowContentAccess(true);
    s.setLoadWithOverviewMode(true);
    s.setUseWideViewPort(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    web.setBackgroundColor(Color.parseColor("#FFF8E1"));

    web.setWebViewClient(new WebViewClient() {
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
    web.loadUrl("file:///android_asset/www/index.html");
  }

  @Override
  public void onBackPressed() {
    if (web != null && web.canGoBack()) {
      web.goBack();
    } else {
      super.onBackPressed();
    }
  }
}
