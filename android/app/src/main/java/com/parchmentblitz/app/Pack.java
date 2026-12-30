package com.parchmentblitz.app;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

/**
 * Los dibujos, la música y el código que vienen dentro de la app (los prepara android/empaquetar.js).
 * Se entregan solo si la página pide justo esa versión, «arena/lion.webp?v=1»; lo que haya cambiado
 * desde que se hizo la app baja de internet, como siempre.
 */
final class Pack {
    private static final String FOLDER = "juego/";
    private static final Map<String, String> TYPES = Map.of("webp", "image/webp", "mp3", "audio/mpeg",
        "json", "application/json", "js", "text/javascript", "css", "text/css");

    private final AssetManager assets;
    private final String site;
    private final Set<String> files = new HashSet<>();

    Pack(AssetManager assets, String site) {
        this.assets = assets;
        this.site = site;
        try (BufferedReader list = new BufferedReader(new InputStreamReader(assets.open(FOLDER + "lista.txt"), StandardCharsets.UTF_8))) {
            for (String line; (line = list.readLine()) != null; ) files.add(line);
        } catch (IOException e) {
            files.clear(); // todo bajará de internet
        }
    }

    /** Lo que pide la página lo atiende GameActivity; esto es para lo que pide sw.js. */
    void serveWorker() {
        ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebResourceRequest request) {
                return open(request);
            }
        });
    }

    /** El archivo pedido, o null si hay que bajarlo. */
    WebResourceResponse open(WebResourceRequest request) {
        Uri link = request.getUrl();
        String path = link.getPath(), version = link.getEncodedQuery();
        if (!"GET".equals(request.getMethod()) || !site.equals(link.getHost()) || path == null || version == null) return null;
        String file = path.substring(Math.min(1, path.length()));
        String type = TYPES.get(file.substring(file.lastIndexOf('.') + 1));
        if (type == null || !files.contains(file + "?" + version)) return null;
        try {
            // Con X-Pack, sw.js no guarda otra copia en el teléfono
            return new WebResourceResponse(type, type.startsWith("text/") || type.endsWith("json") ? "utf-8" : null, 200, "OK",
                Map.of("X-Pack", "1", "Cache-Control", "max-age=31536000"), assets.open(FOLDER + file));
        } catch (IOException e) {
            return null;
        }
    }
}
