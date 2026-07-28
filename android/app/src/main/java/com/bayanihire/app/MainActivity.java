package com.bayanihire.app;

import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.os.Build;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

/**
 * Clears Capacitor WebView cache when the APK versionCode changes so sideloaded
 * updates show the new web assets without a manual “Clear cache”.
 */
public class MainActivity extends BridgeActivity {
  private static final String PREFS = "hirehero_native";
  private static final String KEY_LAST_VERSION = "last_version_code";

  @Override
  public void onStart() {
    super.onStart();
    maybeClearStaleWebCache();
  }

  private void maybeClearStaleWebCache() {
    if (getBridge() == null) {
      return;
    }
    WebView webView = getBridge().getWebView();
    if (webView == null) {
      return;
    }

    WebSettings settings = webView.getSettings();
    settings.setCacheMode(WebSettings.LOAD_NO_CACHE);

    long current = readVersionCode();
    SharedPreferences prefs = getSharedPreferences(PREFS, MODE_PRIVATE);
    long last = prefs.getLong(KEY_LAST_VERSION, -1L);

    if (last != current) {
      webView.clearCache(true);
      webView.clearHistory();
      prefs.edit().putLong(KEY_LAST_VERSION, current).apply();
      getBridge().reload();
    }
  }

  private long readVersionCode() {
    try {
      PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        return info.getLongVersionCode();
      }
      return info.versionCode;
    } catch (Exception e) {
      return 0L;
    }
  }
}
