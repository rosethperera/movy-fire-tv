package com.movy.firetv;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.pm.ApplicationInfo;
import android.net.http.SslError;
import android.graphics.Color;
import android.graphics.Bitmap;
import android.graphics.PorterDuff;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.SslErrorHandler;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

public class MainActivity extends Activity {
    private static final String HOME_URL = "https://www.movy.sx/";
    private static final long DIRECTION_REPEAT_INTERVAL_MS = 90;
    private static final String TV_USER_AGENT =
            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 " +
                    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 MovyFireTV/" +
                    BuildConfig.VERSION_NAME;

    private final Set<String> blockedHosts = new HashSet<>();
    private FrameLayout root;
    private WebView webView;
    private LinearLayout statusView;
    private TextView statusMessage;
    private ProgressBar loadingSpinner;
    private Button retryButton;
    private View customView;
    private WebChromeClient.CustomViewCallback customViewCallback;
    private String tvScript = "";
    private boolean mainFrameFailed;
    private int rendererRecoveryAttempts;
    private int lastDirectionalKeyCode = KeyEvent.KEYCODE_UNKNOWN;
    private long lastDirectionalDispatchTime;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        enterImmersiveMode();
        loadBlockedHosts();
        loadTvScript();
        createInterface();
        if (savedInstanceState == null || webView.restoreState(savedInstanceState) == null) {
            webView.loadUrl(HOME_URL);
        }
        statusView.postDelayed(() -> {
            if (statusView.getVisibility() == View.VISIBLE
                    && retryButton.getVisibility() == View.GONE) {
                showLoadError();
            }
        }, 15000);
    }

    private void createInterface() {
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);

        createWebView();

        statusView = new LinearLayout(this);
        statusView.setOrientation(LinearLayout.VERTICAL);
        statusView.setGravity(Gravity.CENTER);
        statusView.setPadding(dp(48), dp(40), dp(48), dp(40));
        statusView.setBackgroundResource(R.drawable.status_background);

        TextView brandMark = new TextView(this);
        brandMark.setText(R.string.brand_mark);
        brandMark.setTextColor(Color.rgb(229, 9, 20));
        brandMark.setTextSize(72);
        brandMark.setGravity(Gravity.CENTER);
        brandMark.setIncludeFontPadding(false);
        LinearLayout.LayoutParams brandParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.WRAP_CONTENT);
        brandParams.bottomMargin = dp(24);
        statusView.addView(brandMark, brandParams);

        loadingSpinner = new ProgressBar(this, null, android.R.attr.progressBarStyleLarge);
        loadingSpinner.getIndeterminateDrawable().setColorFilter(Color.WHITE, PorterDuff.Mode.SRC_IN);
        LinearLayout.LayoutParams spinnerParams = new LinearLayout.LayoutParams(dp(48), dp(48));
        spinnerParams.bottomMargin = dp(20);
        statusView.addView(loadingSpinner, spinnerParams);

        statusMessage = new TextView(this);
        statusMessage.setText(R.string.loading);
        statusMessage.setTextColor(Color.WHITE);
        statusMessage.setTextSize(24);
        statusMessage.setGravity(Gravity.CENTER);
        statusMessage.setMaxWidth(dp(680));
        statusMessage.setLineSpacing(0, 1.15f);
        statusView.addView(statusMessage, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.WRAP_CONTENT));

        retryButton = new Button(this);
        retryButton.setText(R.string.retry);
        retryButton.setTextColor(Color.WHITE);
        retryButton.setTextSize(20);
        retryButton.setAllCaps(false);
        retryButton.setFocusable(true);
        retryButton.setMinWidth(dp(190));
        retryButton.setMinHeight(dp(56));
        retryButton.setPadding(dp(28), dp(10), dp(28), dp(10));
        retryButton.setBackgroundResource(R.drawable.retry_button_background);
        retryButton.setVisibility(View.GONE);
        retryButton.setOnClickListener(view -> retryLoading());
        LinearLayout.LayoutParams retryParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.WRAP_CONTENT);
        retryParams.topMargin = dp(28);
        statusView.addView(retryButton, retryParams);

        root.addView(statusView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));

        setContentView(root);
    }

    private void createWebView() {
        webView = new WebView(this);
        webView.setBackgroundColor(Color.BLACK);
        webView.setFocusable(true);
        webView.setFocusableInTouchMode(true);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        root.addView(webView, 0, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        configureWebView();
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void configureWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setLoadsImagesAutomatically(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setUserAgentString(TV_USER_AGENT);
        webView.setInitialScale(100);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            settings.setSafeBrowsingEnabled(true);
        }

        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(webView, true);

        WebView.setWebContentsDebuggingEnabled(
                (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                return request.isForMainFrame()
                        && (!isAllowedMainFrame(uri) || isBlocked(uri.getHost()));
            }

            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                Uri uri = Uri.parse(url);
                if (!isAllowedMainFrame(uri)) {
                    view.stopLoading();
                    if (view.canGoBack()) {
                        view.goBack();
                    } else {
                        view.loadUrl(HOME_URL);
                    }
                    return;
                }
                mainFrameFailed = false;
                showLoading();
                super.onPageStarted(view, url, favicon);
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(
                    WebView view, WebResourceRequest request) {
                String host = request.getUrl().getHost();
                if (!request.isForMainFrame() && isBlocked(host)) {
                    return emptyResponse();
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (!mainFrameFailed) {
                    rendererRecoveryAttempts = 0;
                    hideStatus();
                    injectTvExperience();
                }
            }

            @Override
            public void onPageCommitVisible(WebView view, String url) {
                if (!mainFrameFailed) {
                    rendererRecoveryAttempts = 0;
                    hideStatus();
                    injectTvExperience();
                }
            }

            @Override
            public void onReceivedError(
                    WebView view, WebResourceRequest request,
                    android.webkit.WebResourceError error) {
                if (request.isForMainFrame()) {
                    mainFrameFailed = true;
                    showLoadError();
                }
            }

            @Override
            public void onReceivedHttpError(
                    WebView view, WebResourceRequest request,
                    WebResourceResponse errorResponse) {
                if (request.isForMainFrame() && errorResponse.getStatusCode() >= 400) {
                    mainFrameFailed = true;
                    showLoadError();
                }
            }

            @Override
            public void onReceivedSslError(
                    WebView view, SslErrorHandler handler, SslError error) {
                handler.cancel();
                mainFrameFailed = true;
                showLoadError();
            }

            @Override
            public boolean onRenderProcessGone(
                    WebView view, RenderProcessGoneDetail detail) {
                recoverWebView(view);
                return true;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onCreateWindow(
                    WebView view, boolean isDialog, boolean isUserGesture,
                    android.os.Message resultMsg) {
                return false;
            }

            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                if (customView != null) {
                    callback.onCustomViewHidden();
                    return;
                }
                customView = view;
                customViewCallback = callback;
                webView.setVisibility(View.GONE);
                view.setFocusable(true);
                view.setFocusableInTouchMode(true);
                root.addView(view, new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT));
                view.requestFocus();
                enterImmersiveMode();
            }

            @Override
            public void onHideCustomView() {
                hideCustomView();
            }
        });
    }

    private void showLoading() {
        statusMessage.setText(R.string.loading);
        loadingSpinner.setVisibility(View.VISIBLE);
        retryButton.setVisibility(View.GONE);
        revealStatus();
    }

    private void showLoadError() {
        showError(R.string.load_error);
    }

    private void showError(int messageResId) {
        statusMessage.setText(messageResId);
        loadingSpinner.setVisibility(View.GONE);
        retryButton.setVisibility(View.VISIBLE);
        revealStatus();
        retryButton.requestFocus();
    }

    private void revealStatus() {
        statusView.animate().cancel();
        if (statusView.getVisibility() != View.VISIBLE) {
            statusView.setAlpha(0f);
            statusView.setVisibility(View.VISIBLE);
        }
        statusView.animate().alpha(1f).setDuration(160).start();
    }

    private void hideStatus() {
        webView.requestFocus();
        if (statusView.getVisibility() != View.VISIBLE) {
            return;
        }
        statusView.animate().cancel();
        statusView.animate().alpha(0f).setDuration(180).withEndAction(() -> {
            if (!mainFrameFailed) {
                statusView.setVisibility(View.GONE);
            }
        }).start();
    }

    private void recoverWebView(WebView crashedView) {
        String lastUrl = crashedView.getUrl();
        if (customView != null) {
            hideCustomView();
        }
        root.removeView(crashedView);
        crashedView.setWebChromeClient(null);
        crashedView.setWebViewClient(null);
        crashedView.destroy();
        createWebView();

        rendererRecoveryAttempts++;
        if (rendererRecoveryAttempts > 1) {
            mainFrameFailed = true;
            showError(R.string.renderer_error);
            return;
        }

        mainFrameFailed = false;
        showLoading();
        Uri previous = Uri.parse(lastUrl == null ? "" : lastUrl);
        webView.loadUrl(isAllowedMainFrame(previous) ? lastUrl : HOME_URL);
    }

    private void retryLoading() {
        mainFrameFailed = false;
        showLoading();
        Uri current = Uri.parse(webView.getUrl() == null ? "" : webView.getUrl());
        if (isAllowedMainFrame(current)) {
            webView.reload();
        } else {
            webView.loadUrl(HOME_URL);
        }
    }

    private void loadBlockedHosts() {
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(
                getAssets().open("blocked_hosts.txt"), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                String host = line.trim().toLowerCase(Locale.US);
                if (!host.isEmpty() && !host.startsWith("#")) {
                    blockedHosts.add(host);
                }
            }
        } catch (Exception ignored) {
            Toast.makeText(this, R.string.blocker_error, Toast.LENGTH_LONG).show();
        }
    }

    private void loadTvScript() {
        StringBuilder script = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(
                getAssets().open("tv.js"), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                script.append(line).append('\n');
            }
            tvScript = script.toString();
        } catch (Exception ignored) {
            tvScript = "";
        }
    }

    private void injectTvExperience() {
        if (!tvScript.isEmpty()) {
            webView.evaluateJavascript(tvScript, null);
        }
    }

    private void moveFocus(String direction) {
        webView.evaluateJavascript(
                "window.__movyTvMove&&window.__movyTvMove('" + direction + "')",
                null);
    }

    private void activateFocus() {
        webView.evaluateJavascript(
                "window.__movyTvActivate&&window.__movyTvActivate()",
                null);
    }

    private boolean isBlocked(String host) {
        return HostPolicy.isBlocked(host, blockedHosts);
    }

    private boolean isAllowedMainFrame(Uri uri) {
        if (uri == null) {
            return false;
        }
        return HostPolicy.isAllowedMainFrame(uri.getScheme(), uri.getHost(), uri.toString());
    }

    private WebResourceResponse emptyResponse() {
        return new WebResourceResponse(
                "text/plain",
                "UTF-8",
                200,
                "OK",
                Collections.emptyMap(),
                new ByteArrayInputStream(new byte[0]));
    }

    private void hideCustomView() {
        if (customView == null) {
            return;
        }
        root.removeView(customView);
        customView = null;
        webView.setVisibility(View.VISIBLE);
        webView.requestFocus();
        if (customViewCallback != null) {
            customViewCallback.onCustomViewHidden();
            customViewCallback = null;
        }
        enterImmersiveMode();
    }

    private void togglePlayback() {
        webView.evaluateJavascript(
                "window.__movyTvTogglePlayback&&window.__movyTvTogglePlayback()",
                null);
    }

    private void playMedia() {
        webView.evaluateJavascript(
                "window.__movyTvPlay&&window.__movyTvPlay()",
                null);
    }

    private void pauseMedia() {
        webView.evaluateJavascript(
                "window.__movyTvPause&&window.__movyTvPause()",
                null);
    }

    private void seekBy(int seconds) {
        webView.evaluateJavascript(
                "window.__movyTvSeek&&window.__movyTvSeek(" + seconds + ")",
                null);
    }

    private void showPlayerControls() {
        webView.evaluateJavascript(
                "window.__movyTvShowPlayerControls&&window.__movyTvShowPlayerControls()",
                null);
    }

    private void toggleRemoteHelp() {
        webView.evaluateJavascript(
                "window.__movyTvToggleHelp&&window.__movyTvToggleHelp()",
                null);
    }

    private void handleBackAction() {
        if (customView != null) {
            hideCustomView();
            return;
        }
        webView.evaluateJavascript(
                "(function(){try{return Boolean(window.__movyTvBack&&window.__movyTvBack());}" +
                        "catch(e){return false;}})()",
                handled -> {
                    if ("true".equals(handled) || isFinishing()) {
                        return;
                    }
                    if (webView.canGoBack()) {
                        webView.goBack();
                    } else {
                        finish();
                    }
                });
    }

    private boolean isPlayerMode() {
        String url = webView.getUrl();
        return customView != null || (url != null && url.contains("play=true"));
    }

    private boolean isManagedRemoteKey(int keyCode) {
        return keyCode == KeyEvent.KEYCODE_BACK
                || keyCode == KeyEvent.KEYCODE_ESCAPE
                || keyCode == KeyEvent.KEYCODE_BUTTON_B
                || keyCode == KeyEvent.KEYCODE_DPAD_UP
                || keyCode == KeyEvent.KEYCODE_DPAD_DOWN
                || keyCode == KeyEvent.KEYCODE_DPAD_LEFT
                || keyCode == KeyEvent.KEYCODE_DPAD_RIGHT
                || keyCode == KeyEvent.KEYCODE_DPAD_CENTER
                || keyCode == KeyEvent.KEYCODE_ENTER
                || keyCode == KeyEvent.KEYCODE_NUMPAD_ENTER
                || keyCode == KeyEvent.KEYCODE_SPACE
                || keyCode == KeyEvent.KEYCODE_BUTTON_A
                || keyCode == KeyEvent.KEYCODE_MENU
                || keyCode == KeyEvent.KEYCODE_INFO
                || keyCode == KeyEvent.KEYCODE_GUIDE
                || keyCode == KeyEvent.KEYCODE_BUTTON_START
                || keyCode == KeyEvent.KEYCODE_BUTTON_SELECT
                || keyCode == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE
                || keyCode == KeyEvent.KEYCODE_MEDIA_PLAY
                || keyCode == KeyEvent.KEYCODE_MEDIA_PAUSE
                || keyCode == KeyEvent.KEYCODE_MEDIA_STOP
                || keyCode == KeyEvent.KEYCODE_MEDIA_FAST_FORWARD
                || keyCode == KeyEvent.KEYCODE_MEDIA_REWIND
                || keyCode == KeyEvent.KEYCODE_MEDIA_NEXT
                || keyCode == KeyEvent.KEYCODE_MEDIA_PREVIOUS;
    }

    private boolean isDirectionalKey(int keyCode) {
        return keyCode == KeyEvent.KEYCODE_DPAD_UP
                || keyCode == KeyEvent.KEYCODE_DPAD_DOWN
                || keyCode == KeyEvent.KEYCODE_DPAD_LEFT
                || keyCode == KeyEvent.KEYCODE_DPAD_RIGHT;
    }

    private boolean shouldDispatchDirection(int keyCode, KeyEvent event) {
        long eventTime = event.getEventTime();
        if (event.getRepeatCount() == 0
                || keyCode != lastDirectionalKeyCode
                || eventTime - lastDirectionalDispatchTime >= DIRECTION_REPEAT_INTERVAL_MS) {
            lastDirectionalKeyCode = keyCode;
            lastDirectionalDispatchTime = eventTime;
            return true;
        }
        return false;
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (isManagedRemoteKey(event.getKeyCode())) {
            if (event.getAction() == KeyEvent.ACTION_DOWN) {
                return onKeyDown(event.getKeyCode(), event);
            }
            if (event.getAction() == KeyEvent.ACTION_UP) {
                if (isDirectionalKey(event.getKeyCode())) {
                    lastDirectionalKeyCode = KeyEvent.KEYCODE_UNKNOWN;
                }
                return true;
            }
        }
        return super.dispatchKeyEvent(event);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK
                || keyCode == KeyEvent.KEYCODE_ESCAPE
                || keyCode == KeyEvent.KEYCODE_BUTTON_B) {
            if (event.getRepeatCount() == 0) {
                handleBackAction();
            }
            return true;
        }
        if (keyCode == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE) {
            if (event.getRepeatCount() == 0) {
                togglePlayback();
            }
            return true;
        }
        if (keyCode == KeyEvent.KEYCODE_MEDIA_PLAY) {
            if (event.getRepeatCount() == 0) {
                playMedia();
            }
            return true;
        }
        if (keyCode == KeyEvent.KEYCODE_MEDIA_PAUSE
                || keyCode == KeyEvent.KEYCODE_MEDIA_STOP) {
            if (event.getRepeatCount() == 0) {
                pauseMedia();
            }
            return true;
        }
        if (keyCode == KeyEvent.KEYCODE_MEDIA_FAST_FORWARD
                || keyCode == KeyEvent.KEYCODE_MEDIA_NEXT) {
            seekBy(30);
            return true;
        }
        if (keyCode == KeyEvent.KEYCODE_MEDIA_REWIND
                || keyCode == KeyEvent.KEYCODE_MEDIA_PREVIOUS) {
            seekBy(-10);
            return true;
        }
        if (keyCode == KeyEvent.KEYCODE_DPAD_UP) {
            if (shouldDispatchDirection(keyCode, event)) moveFocus("up");
            return true;
        }
        if (keyCode == KeyEvent.KEYCODE_DPAD_DOWN) {
            if (shouldDispatchDirection(keyCode, event)) moveFocus("down");
            return true;
        }
        if (keyCode == KeyEvent.KEYCODE_DPAD_LEFT) {
            if (shouldDispatchDirection(keyCode, event)) moveFocus("left");
            return true;
        }
        if (keyCode == KeyEvent.KEYCODE_DPAD_RIGHT) {
            if (shouldDispatchDirection(keyCode, event)) moveFocus("right");
            return true;
        }
        if (keyCode == KeyEvent.KEYCODE_DPAD_CENTER
                || keyCode == KeyEvent.KEYCODE_ENTER
                || keyCode == KeyEvent.KEYCODE_NUMPAD_ENTER
                || keyCode == KeyEvent.KEYCODE_SPACE
                || keyCode == KeyEvent.KEYCODE_BUTTON_A) {
            if (event.getRepeatCount() == 0) {
                activateFocus();
            }
            return true;
        }
        if (keyCode == KeyEvent.KEYCODE_MENU
                || keyCode == KeyEvent.KEYCODE_INFO
                || keyCode == KeyEvent.KEYCODE_GUIDE
                || keyCode == KeyEvent.KEYCODE_BUTTON_START
                || keyCode == KeyEvent.KEYCODE_BUTTON_SELECT) {
            if (event.getRepeatCount() == 0) {
                toggleRemoteHelp();
            }
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    private void enterImmersiveMode() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enterImmersiveMode();
        }
    }

    @Override
    protected void onPause() {
        if (webView != null) {
            webView.onPause();
            webView.pauseTimers();
        }
        CookieManager.getInstance().flush();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
            webView.resumeTimers();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        if (webView != null) {
            webView.saveState(outState);
        }
        super.onSaveInstanceState(outState);
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.loadUrl("about:blank");
            webView.stopLoading();
            webView.setWebChromeClient(null);
            webView.setWebViewClient(null);
            webView.destroy();
        }
        super.onDestroy();
    }
}
