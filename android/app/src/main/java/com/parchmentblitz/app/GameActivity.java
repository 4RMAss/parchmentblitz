package com.parchmentblitz.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.DisplayCutout;
import android.view.View;
import android.view.ViewGroup.LayoutParams;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import java.net.URISyntaxException;

/**
 * La ventana del juego: muestra parchmentblitz.com a pantalla completa y en horizontal, sin navegador.
 * Los dibujos, la música y el código vienen dentro de la app (Pack); de internet baja lo que cambie.
 * Google no deja iniciar sesión dentro de una app, así que ese paso se hace en una pestaña del
 * navegador, que al terminar vuelve aquí con parchmentblitz://entrar?code=(…)
 */
public class GameActivity extends Activity {
    private static final String SITE = "parchmentblitz.com", HOME = "https://" + SITE + "/";
    private static final int WOOD = 0xFF2C1E16, WOOD_DARK = 0xFF1B110C;
    private static final String OFFLINE = "<!DOCTYPE html><meta charset=utf-8><meta name=viewport content='width=device-width'>"
        + "<body style='margin:0;min-height:100vh;display:grid;place-items:center;text-align:center;background:#2c1e16;color:#f4e4bc;font:1.15rem Georgia,serif'>"
        + "<main style='padding:24px'><h1 style='color:#d4af37'>ParchmentBlitz</h1><p>Conéctate a internet para abrir el juego por primera vez.<p lang=en>Connect to the internet to open the game for the first time.</p>"
        + "<button onclick=\"location.replace('" + HOME + "')\" style='margin-top:12px;padding:14px 28px;border:2px solid #d4af37;border-radius:8px;background:#5d4037;color:#fbeecb;font:inherit'>Reintentar / Retry</button></main>";

    private WebView web;
    static volatile boolean isVisible; // con el juego delante no se avisa de nada
    private Near near;
    private Alerts alerts;
    private Pack pack;
    private ImageView cover;
    private boolean isFresh; // página pedida por la app: Atrás no debe volver a la anterior

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(WOOD_DARK);
        web = new WebView(this);
        cover = new ImageView(this); // sello del juego hasta que aparece la página
        cover.setImageResource(R.drawable.splash);
        cover.setScaleType(ImageView.ScaleType.CENTER_INSIDE);
        cover.setBackgroundColor(WOOD);
        root.addView(web, LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT);
        root.addView(cover, LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT);
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            fit(view, insets);
            return insets;
        });
        setContentView(root);
        hideBars();
        pack = new Pack(getAssets(), SITE);
        pack.serveWorker();
        setUp(web);
        near = new Near(this, web);
        web.addJavascriptInterface(near, "ParchmentNear"); // en esta ventana solo se abren páginas del juego
        alerts = new Alerts(this, web);
        web.addJavascriptInterface(alerts, "ParchmentAlerts");

        // Si Android vuelve a crear la ventana, el enlace con el que se abrió ya se atendió
        boolean isOld = saved != null || (getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0;
        String page = isOld ? null : pageOf(getIntent());
        load(page == null ? HOME : page);
    }

    @SuppressLint("SetJavaScriptEnabled") // solo se cargan páginas del propio juego
    private void setUp(WebView view) {
        view.setBackgroundColor(WOOD);
        view.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setTextZoom(100);
        settings.setUserAgentString(settings.getUserAgentString() + " ParchmentBlitzApp"); // el juego lo usa para saber dónde está
        view.setWebChromeClient(new WebChromeClient());
        view.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return request.isForMainFrame() && opensOutside(request.getUrl());
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return pack.open(request);
            }

            @Override
            public void onPageCommitVisible(WebView view, String url) {
                if (isFresh) view.clearHistory();
                isFresh = false;
                cover.setVisibility(View.GONE);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) view.loadDataWithBaseURL(HOME, OFFLINE, "text/html", "utf-8", null);
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                recreate(); // Android cerró la página por falta de memoria: se abre otra vez
                return true;
            }
        });
    }

    private void load(String page) {
        isFresh = true;
        web.loadUrl(page);
    }

    /** Página que pide el enlace con el que se abre la app, o null si no pide ninguna. */
    private static String pageOf(Intent intent) {
        String place = placeOf(intent);
        if (place != null) return HOME + "?ir=" + place;
        Uri link = intent.getData();
        if (link == null) return null;
        if ("https".equals(link.getScheme()) && SITE.equals(link.getHost())) return link.toString();
        if ("parchmentblitz".equals(link.getScheme()) && "entrar".equals(link.getHost())) {
            Uri.Builder page = Uri.parse(HOME).buildUpon();
            for (String key : new String[] { "code", "error" }) {
                String value = link.getQueryParameter(key);
                if (value != null) page.appendQueryParameter(key, value);
            }
            return page.toString();
        }
        return null;
    }

    /** A dónde lleva el aviso que se tocó, o null si no se abrió con uno. */
    private static String placeOf(Intent intent) {
        String place = intent.getStringExtra("go");
        return place != null && place.matches("[a-z]{1,20}") ? place : null;
    }

    /** Lo que no es del juego se abre fuera: el inicio de sesión, WhatsApp, la compra de diamantes… */
    private boolean opensOutside(Uri link) {
        String host = link.getHost() == null ? "" : link.getHost();
        boolean isWeb = "https".equals(link.getScheme());
        if (isWeb && host.equals(SITE)) return false;
        try {
            if ("intent".equals(link.getScheme())) {
                Intent intent = Intent.parseUri(link.toString(), Intent.URI_INTENT_SCHEME);
                intent.addCategory(Intent.CATEGORY_BROWSABLE);
                intent.setComponent(null);
                intent.setSelector(null);
                startActivity(intent);
            } else {
                Intent intent = new Intent(Intent.ACTION_VIEW, link);
                if (isWeb && host.endsWith(".supabase.co")) asTab(intent);
                startActivity(intent);
            }
        } catch (ActivityNotFoundException | URISyntaxException | SecurityException e) {
            // no hay ninguna app que lo abra
        }
        return true;
    }

    /** Pestaña del navegador sobre el juego, con sus colores. */
    private static void asTab(Intent intent) {
        Bundle tab = new Bundle();
        tab.putBinder("android.support.customtabs.extra.SESSION", null);
        tab.putInt("android.support.customtabs.extra.TOOLBAR_COLOR", WOOD_DARK);
        intent.putExtras(tab);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        String place = placeOf(intent), page = pageOf(intent);
        if (place != null && cover.getVisibility() == View.GONE) alerts.go(place); // ya está abierto: no se recarga
        else if (page != null) load(page);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else moveTaskToBack(true);
    }

    @Override
    protected void onStart() {
        super.onStart();
        isVisible = true;
        Notifier.clear(this);
        web.onResume();
        alerts.tell();
    }

    @Override
    protected void onStop() {
        web.onPause(); // el juego se entera de que está oculto y calla la música
        isVisible = false;
        super.onStop();
    }

    @Override
    public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(request, permissions, results);
        if (request == Near.PERMISSIONS) near.onPermissions();
        if (request == Alerts.PERMISSION) alerts.onPermission(results);
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == Near.BLUETOOTH) near.onBluetooth(result == RESULT_OK);
    }

    @Override
    protected void onDestroy() {
        near.destroy();
        alerts.destroy();
        web.destroy();
        super.onDestroy();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideBars();
    }

    /** Deja libre el hueco de la cámara y el del teclado. */
    private static void fit(View view, WindowInsets insets) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            Insets used = insets.getInsets(WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            view.setPadding(used.left, used.top, used.right, used.bottom);
            return;
        }
        int left = 0, right = 0;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && insets.getDisplayCutout() != null) {
            DisplayCutout cutout = insets.getDisplayCutout();
            left = cutout.getSafeInsetLeft();
            right = cutout.getSafeInsetRight();
        }
        view.setPadding(left, 0, right, insets.getSystemWindowInsetBottom());
    }

    private void hideBars() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams window = getWindow().getAttributes();
            window.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(window);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars == null) return;
            bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            bars.hide(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }
}
