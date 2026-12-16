package cn.midway.pocket;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private WebView web;
    private ApkUpdate installer;
    private boolean notifyEnglish;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        installer=new ApkUpdate(this);
        int background = Color.rgb(8, 19, 15);
        getWindow().setStatusBarColor(background);
        getWindow().setNavigationBarColor(background);
        web = new WebView(this);
        web.setBackgroundColor(background);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(background);
        frame.addView(web);
        frame.setOnApplyWindowInsetsListener((view, insets) -> {
            if (Build.VERSION.SDK_INT >= 35) {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            }
            return insets;
        });
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setBuiltInZoomControls(true);
        web.getSettings().setDisplayZoomControls(false);
        web.getSettings().setTextZoom(Math.round(getResources().getConfiguration().fontScale * 100));
        WebView.setWebContentsDebuggingEnabled(
            (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        Matcher chrome = Pattern.compile("Chrome/([0-9]+)").matcher(web.getSettings().getUserAgentString());
        final boolean legacy = !chrome.find() || Integer.parseInt(chrome.group(1)) < 86;
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView view, String url) {
                if (url.startsWith("https://" + HOST + "/index.html")) openNotification();
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return navigate(request.getUrl(), request.isForMainFrame(), request.hasGesture());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                // Android 5 and 6 provide no gesture metadata. Allow only the local page.
                return navigate(Uri.parse(url), true, view.getHitTestResult().getType()
                        == WebView.HitTestResult.SRC_ANCHOR_TYPE);
            }
            private boolean navigate(Uri uri, boolean mainFrame, boolean gesture) {
                String host = uri.getHost();
                String path = uri.getPath();
                if (mainFrame && gesture && "https".equals(uri.getScheme()) && HOST.equals(uri.getAuthority())
                        && path != null && path.matches("/_updates/install-(github|gitee)-(zh|en)")) {
                    installer.start(Updates.candidate,path.contains("-gitee-"),path.endsWith("-en"));
                    return true;
                }
                if (mainFrame && gesture && "https".equals(uri.getScheme()) && HOST.equals(uri.getAuthority())
                        && path != null && path.matches("/_updates/alerts-(on|off)-(zh|en)")) {
                    notifyEnglish=path.endsWith("-en");
                    boolean enable=path.contains("-on-");
                    if (enable && Build.VERSION.SDK_INT>=33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS")
                            != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                        requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 704);
                    } else configureAlerts(enable);
                    return true;
                }
                // Language changes reload only the packaged entry page.
                if (mainFrame && "https".equals(uri.getScheme())
                        && HOST.equals(uri.getAuthority()) && "/index.html".equals(path)) {
                    return false;
                }
                boolean source = "github.com".equals(host) && path != null
                        && (path.startsWith("/SteamTracking/GameTracking-Dota2/commit/")
                            || path.startsWith("/madonchik123/dc-build-brain/")
                            || path.equals("/ValveSoftware/Dota2-Gameplay/issues/38282"));
                boolean report = "finargot.ru".equals(host)
                        && "/blog/valve-pofiksili-abuzy-s-dagonami-i-invokerom-v-balagane-bezumiya-11308".equals(path);
                if (mainFrame && gesture && "https".equals(uri.getScheme())
                        && ("midwaymadness.org".equals(host) || "statsdota.com".equals(host)
                            || "www.reddit.com".equals(host) || "www.dota2.com".equals(host) || source || report
                            || Updates.isDownload(uri.toString()))) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (ActivityNotFoundException ignored) {
                        Toast.makeText(MainActivity.this, R.string.browser_needed, Toast.LENGTH_SHORT).show();
                    }
                }
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String path = uri.getPath();
                if ("https".equals(uri.getScheme()) && HOST.equals(uri.getAuthority()) && path != null
                    && path.startsWith("/") && !path.contains("..")) {
                    if (path.startsWith("/_updates/") && "GET".equals(request.getMethod())) {
                        return Updates.respond(getApplicationContext(), path);
                    }
                    try {
                        if (legacy && "/index.html".equals(path)) path = "/compat.html";
                        String type = mimeType(path);
                        return new WebResourceResponse(type, type.startsWith("image/") ? null : "UTF-8",
                                getAssets().open(path.substring(1)));
                    } catch (IOException ignored) { }
                }
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                    null, new ByteArrayInputStream(new byte[0]));
            }
        });
        setContentView(frame);
        web.loadUrl("https://" + HOST + "/index.html");
    }

    private void configureAlerts(boolean enable) {
        boolean on=UpdateJob.configure(this,enable,notifyEnglish);
        if (enable && !on) Toast.makeText(this,notifyEnglish ? "Allow notifications in Android settings."
                : "请在安卓系统设置中允许迷乱宝典发送通知。",Toast.LENGTH_LONG).show();
        web.evaluateJavascript("window.updateAlerts && window.updateAlerts("+on+")",null);
    }

    @Override public void onRequestPermissionsResult(int code,String[] names,int[] results) {
        super.onRequestPermissionsResult(code,names,results);
        if (code==704) configureAlerts(true);
    }

    private void openNotification() {
        if ("cn.midway.pocket.UPDATE".equals(getIntent().getAction())) {
            getIntent().setAction(null);
            web.evaluateJavascript("window.showUpdatePage && window.showUpdatePage()",null);
        }
    }
    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        openNotification();
    }
    @Override protected void onResume() {
        super.onResume();
        UpdateJob.foreground=true;
        installer.resume();
        UpdateJob.clear(this);
        web.evaluateJavascript("window.checkOnReturn && window.checkOnReturn()",null);
    }
    @Override protected void onPause() {
        installer.pause();
        UpdateJob.foreground=false;
        super.onPause();
    }
    @Override protected void onDestroy() {
        installer.stop();
        super.onDestroy();
    }

    private static String mimeType(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".js")) return "application/javascript";
        if (path.endsWith(".json")) return "application/json";
        if (path.endsWith(".webp")) return "image/webp";
        if (path.endsWith(".png")) return "image/png";
        return "text/plain";
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("window.appBack ? window.appBack() : false", handled -> {
            if (!"true".equals(handled)) super.onBackPressed();
        });
    }
}
