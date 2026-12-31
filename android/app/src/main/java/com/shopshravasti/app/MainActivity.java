package com.shopshravasti.app;

import android.os.Bundle;
import android.webkit.WebSettings;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        // Expose installed app version to the web UI so it can show/hide update prompts.
        try {
            String versionName = BuildConfig.VERSION_NAME;
            int versionCode = BuildConfig.VERSION_CODE;
            WebSettings settings = getBridge().getWebView().getSettings();
            String ua = settings.getUserAgentString();
            if (ua == null) ua = "";
            String marker = " ShopShravastiApp/" + versionName + "/" + versionCode;
            if (!ua.contains("ShopShravastiApp/")) {
                settings.setUserAgentString(ua + marker);
            }
        } catch (Exception ignored) {
            // Never block app startup for a UA annotation.
        }

        // Native Android speech recognition + settings launcher for the WebView UI.
        try {
            getBridge().getWebView().addJavascriptInterface(
                    new ShopShravastiNative(this, getBridge().getWebView()),
                    "ShopShravastiNative"
            );
        } catch (Exception ignored) {
            // Voice search falls back to the Web Speech API when unavailable.
        }
    }
}
