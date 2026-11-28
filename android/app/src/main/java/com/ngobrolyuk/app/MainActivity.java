package com.ngobrolyuk.app;

import android.Manifest;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;
import java.util.ArrayList;
import java.util.List;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        mintaSemuaIzinOtomatis();
        daftarkanBridgeVersiApk();
    }

    @Override
    public void onStart() {
        super.onStart();
        daftarkanBridgeVersiApk();
        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            WebSettings settings = webView.getSettings();
            settings.setMediaPlaybackRequiresUserGesture(false);
            settings.setAllowFileAccess(true);
            settings.setAllowContentAccess(true);

            webView.setWebChromeClient(new BridgeWebChromeClient(this.bridge) {
                @Override
                public void onPermissionRequest(final PermissionRequest request) {
                    runOnUiThread(() -> request.grant(request.getResources()));
                }
            });
        }
    }

    private void daftarkanBridgeVersiApk() {
        try {
            PackageInfo pInfo = getPackageManager().getPackageInfo(getPackageName(), 0);
            final String appVersionName = pInfo.versionName != null ? pInfo.versionName : "";
            final int appVersionCode = pInfo.versionCode;

            if (this.bridge != null && this.bridge.getWebView() != null) {
                this.bridge.getWebView().addJavascriptInterface(new Object() {
                    @JavascriptInterface
                    public String getVersionName() {
                        return appVersionName;
                    }

                    @JavascriptInterface
                    public int getVersionCode() {
                        return appVersionCode;
                    }
                }, "NgobrolYukNative");
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private void mintaSemuaIzinOtomatis() {
        List<String> daftarIzin = new ArrayList<>();
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            daftarIzin.add(Manifest.permission.CAMERA);
        }
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            daftarIzin.add(Manifest.permission.RECORD_AUDIO);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                daftarIzin.add(Manifest.permission.POST_NOTIFICATIONS);
            }
        }
        if (!daftarIzin.isEmpty()) {
            ActivityCompat.requestPermissions(this, daftarIzin.toArray(new String[0]), 101);
        }
    }
}