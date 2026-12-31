package com.shopshravasti.app;

import android.Manifest;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.content.ContextCompat;
import java.util.ArrayList;

/**
 * Native helpers exposed to the Shop Shravasti WebView:
 *  - Android SpeechRecognizer for voice search (Android WebView has no Web Speech API)
 *  - Opening Android app settings so users can grant blocked mic/camera/location permissions
 *
 * Every method checks that the current WebView origin is our store before acting.
 */
public class ShopShravastiNative {
    private static final String TAG = "ShopShravastiNative";

    private final MainActivity activity;
    private final WebView webView;
    private final ActivityResultLauncher<String> audioPermissionLauncher;
    private SpeechRecognizer recognizer;
    private String pendingLocale = "en-IN";

    public ShopShravastiNative(MainActivity activity, WebView webView) {
        this.activity = activity;
        this.webView = webView;
        this.audioPermissionLauncher = activity.registerForActivityResult(
                new ActivityResultContracts.RequestPermission(),
                granted -> {
                    if (Boolean.TRUE.equals(granted)) {
                        startRecognitionInternal(pendingLocale);
                    } else {
                        callbackError("RECORD_AUDIO_DENIED");
                    }
                }
        );
    }

    private boolean trustedOrigin() {
        String url = webView.getUrl();
        if (url == null) return false;
        return url.startsWith("https://shop-shravasti.web.app")
                || url.startsWith("https://shopshravasti.ikauna.in")
                || url.startsWith("http://localhost")
                || url.startsWith("http://127.0.0.1");
    }

    private void evaluateCallback(String method, String value) {
        activity.runOnUiThread(() -> {
            try {
                String quoted = JSONObjectQuote(value);
                webView.evaluateJavascript(
                        "(function(){var c=window.ShopShravastiVoiceCallback; if(c && typeof c." + method + "==='function') c." + method + "(" + quoted + ");})()",
                        null
                );
            } catch (Exception e) {
                Log.w(TAG, "voice callback failed", e);
            }
        });
    }

    private static String JSONObjectQuote(String value) {
        try {
            return new org.json.JSONObject().put("v", String.valueOf(value == null ? "" : value)).getString("v")
                    .replace("\\", "\\\\")
                    .replace("\"", "\\\"");
        } catch (Exception e) {
            return "\"\"";
        }
    }

    private void callbackPartial(String text) {
        evaluateCallback("onPartial", text);
    }

    private void callbackResult(String text) {
        evaluateCallback("onResult", text);
    }

    private void callbackError(String message) {
        evaluateCallback("onError", message);
    }

    @JavascriptInterface
    public boolean isVoiceAvailable() {
        if (!trustedOrigin()) return false;
        try {
            return SpeechRecognizer.isRecognitionAvailable(activity);
        } catch (Exception e) {
            return false;
        }
    }

    @JavascriptInterface
    public void startVoiceRecognition(final String locale) {
        if (!trustedOrigin()) {
            callbackError("PERMISSION_DENIED");
            return;
        }
        final String target = (locale == null || locale.trim().isEmpty()) ? "en-IN" : locale.trim();
        activity.runOnUiThread(() -> {
            if (ContextCompat.checkSelfPermission(activity, Manifest.permission.RECORD_AUDIO)
                    != PackageManager.PERMISSION_GRANTED) {
                pendingLocale = target;
                try {
                    audioPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO);
                } catch (Exception e) {
                    callbackError("RECORD_AUDIO_DENIED");
                }
                return;
            }
            startRecognitionInternal(target);
        });
    }

    private void startRecognitionInternal(String locale) {
        activity.runOnUiThread(() -> {
            try {
                destroyRecognizer();
                recognizer = SpeechRecognizer.createSpeechRecognizer(activity);
                recognizer.setRecognitionListener(new RecognitionListener() {
                    @Override
                    public void onReadyForSpeech(Bundle params) {
                        callbackPartial("");
                    }

                    @Override
                    public void onBeginningOfSpeech() { /* no-op */ }

                    @Override
                    public void onRmsChanged(float rmsdB) { /* no-op */ }

                    @Override
                    public void onBufferReceived(byte[] buffer) { /* no-op */ }

                    @Override
                    public void onEndOfSpeech() { /* no-op */ }

                    @Override
                    public void onError(int error) {
                        String message;
                        switch (error) {
                            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                                message = "RECORD_AUDIO_DENIED";
                                break;
                            case SpeechRecognizer.ERROR_NO_MATCH:
                            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                                message = "NO_MATCH";
                                break;
                            case SpeechRecognizer.ERROR_NETWORK:
                            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                                message = "NETWORK";
                                break;
                            case SpeechRecognizer.ERROR_AUDIO:
                                message = "audio-capture";
                                break;
                            default:
                                message = "SPEECH_ERROR";
                        }
                        callbackError(message);
                        destroyRecognizer();
                    }

                    @Override
                    public void onResults(Bundle results) {
                        ArrayList<String> matches = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                        String text = (matches != null && !matches.isEmpty()) ? matches.get(0) : "";
                        callbackResult(text);
                        destroyRecognizer();
                    }

                    @Override
                    public void onPartialResults(Bundle partialResults) {
                        ArrayList<String> matches = partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                        if (matches != null && !matches.isEmpty()) {
                            callbackPartial(matches.get(0));
                        }
                    }

                    @Override
                    public void onEvent(int eventType, Bundle params) { /* no-op */ }
                });

                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, locale);
                intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3);
                recognizer.startListening(intent);
            } catch (Exception e) {
                Log.w(TAG, "startVoiceRecognition failed", e);
                callbackError("audio-capture");
                destroyRecognizer();
            }
        });
    }

    @JavascriptInterface
    public void stopVoiceRecognition() {
        if (!trustedOrigin()) return;
        activity.runOnUiThread(this::destroyRecognizer);
    }

    private void destroyRecognizer() {
        if (recognizer != null) {
            try {
                recognizer.stopListening();
            } catch (Exception ignored) { /* no-op */ }
            try {
                recognizer.destroy();
            } catch (Exception ignored) { /* no-op */ }
            recognizer = null;
        }
    }

    @JavascriptInterface
    public void openAppSettings() {
        if (!trustedOrigin()) return;
        activity.runOnUiThread(() -> {
            try {
                Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                intent.setData(Uri.parse("package:" + activity.getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                activity.startActivity(intent);
            } catch (ActivityNotFoundException e) {
                Log.w(TAG, "Could not open app settings", e);
            }
        });
    }
}
