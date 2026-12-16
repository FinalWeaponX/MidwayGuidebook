package cn.midway.pocket;

import android.content.Context;
import android.os.Build;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import java.security.cert.CertificateFactory;
import java.util.Collections;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLHandshakeException;
import javax.net.ssl.TrustManagerFactory;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** A small, read-only release feed. Only fixed publisher endpoints are contacted. */
final class Updates {
    private static final String GH = "FinalWeaponX/MidwayGuidebook";
    private static final String GE = "lichenyang96/MidwayGuidebook";
    private static final String GITHUB = "https://github.com/" + GH + "/releases/";
    private static final String GITEE = "https://gitee.com/" + GE + "/releases/";
    private static final String PAN = "https://pan.baidu.com/s/1am9BkJ8iWfw4M_oH9ZwltA?pwd=7qbb";
    private static final Pattern TAG = Pattern.compile("v?([0-9]{1,6}\\.[0-9]{1,6}\\.[0-9]{1,6})");
    private static final Pattern FILE = Pattern.compile("download/v?([0-9]{1,6}\\.[0-9]{1,6}\\.[0-9]{1,6})/MidwayGuidebook-\\1\\.apk");
    private static final Pattern CODE = Pattern.compile("(?im)^versionCode[ :=]+([0-9]{1,9})\\s*$");
    private static final Pattern HASH = Pattern.compile("(?im)^SHA-256[ :=]+([a-f0-9]{64})\\s*$");
    private static final ExecutorService POOL = Executors.newFixedThreadPool(2);
    static volatile JSONObject candidate;

    static boolean isDownload(String url) {
        if (PAN.equals(url)) return true;
        for (String base : new String[]{GITHUB, GITEE}) {
            if (url.startsWith(base)) {
                String tail = url.substring(base.length());
                return tail.equals("latest") || FILE.matcher(tail).matches();
            }
        }
        return false;
    }

    static WebResourceResponse respond(Context context, String path) {
        JSONObject data = new JSONObject();
        try {
            if ("/_updates/check".equals(path)) {
                data = check();
                candidate = data.optBoolean("newer") ? data : null;
            } else if ("/_updates/config-zh".equals(path) || "/_updates/config-en".equals(path)) {
                UpdateJob.prefs(context).edit().putBoolean("en",path.endsWith("-en")).apply();
                data.put("version", BuildConfig.VERSION_NAME).put("github", GITHUB + "latest")
                    .put("gitee", GITEE + "latest").put("pan", PAN)
                    .put("notifications", UpdateJob.enabled(context));
            }
        } catch (JSONException ignored) { }
        return new WebResourceResponse("application/json", "UTF-8", 200, "OK",
                Collections.singletonMap("Cache-Control", "no-store"),
                new ByteArrayInputStream(data.toString().getBytes(StandardCharsets.UTF_8)));
    }

    static JSONObject check() {
        Future<JSONObject> a = POOL.submit(() -> parse(get("https://gitee.com/api/v5/repos/" + GE + "/releases/latest"), GITEE));
        Future<JSONObject> b = POOL.submit(() -> parse(get("https://api.github.com/repos/" + GH + "/releases/latest"), GITHUB));
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(7);
        JSONObject gitee = await(a, deadline), github = await(b, deadline);
        try { return combine(gitee, github); }
        catch (JSONException e) { return new JSONObject(); }
    }

    private static JSONObject await(Future<JSONObject> result, long deadline) {
        try { return result.get(Math.max(0, deadline - System.nanoTime()), TimeUnit.NANOSECONDS); }
        catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        catch (Exception ignored) { }
        result.cancel(true);
        return null;
    }

    static JSONObject parse(JSONObject raw, String base) throws JSONException {
        String tag = raw.optString("tag_name");
        Matcher m = TAG.matcher(tag);
        if (!m.matches() || raw.optBoolean("draft") || raw.optBoolean("prerelease")) return null;
        String version = m.group(1), file = "MidwayGuidebook-" + version + ".apk";
        JSONArray assets = raw.getJSONArray("assets");
        for (int i=0; i<assets.length(); ++i) {
            JSONObject asset = assets.getJSONObject(i);
            if (!file.equals(asset.optString("name")) || asset.optLong("size", 1) <= 0
                    || !"uploaded".equals(asset.optString("state","uploaded"))) continue;
            String body = raw.optString("body");
            Matcher code = CODE.matcher(body), sha = HASH.matcher(body);
            String digest = asset.optString("digest");
            String hash = sha.find() ? sha.group(1) : "";
            if (digest.matches("sha256:[a-fA-F0-9]{64}")) {
                if (!hash.isEmpty() && !digest.substring(7).equalsIgnoreCase(hash)) return null;
                hash = digest.substring(7);
            }
            return new JSONObject().put("version",version).put("code",code.find() ? Integer.parseInt(code.group(1)) : 0)
                    .put("hash",hash).put("url",base+"download/"+tag+"/"+file);
        }
        return null;
    }

    static int compare(String x, String y) {
        String[] a=x.split("\\."), b=y.split("\\.");
        for (int i=0;i<3;i++) {
            int d=Integer.parseInt(a[i])-Integer.parseInt(b[i]);
            if (d!=0) return d;
        }
        return 0;
    }

    static JSONObject combine(JSONObject ge, JSONObject gh) throws JSONException {
        JSONObject result=new JSONObject();
        if (ge==null && gh==null) return result;
        JSONObject top = ge==null ? gh : ge;
        if (ge!=null && gh!=null) {
            int delta=compare(ge.getString("version"),gh.getString("version"));
            int ac=ge.optInt("code"), bc=gh.optInt("code");
            String ah=ge.optString("hash"), bh=gh.optString("hash");
            if ((ac>0 && bc>0 && Integer.signum(ac-bc)!=Integer.signum(delta)) ||
                    (delta==0 && !ah.isEmpty() && !bh.isEmpty() && !ah.equalsIgnoreCase(bh))) {
                return result.put("conflict",true);
            }
            if (delta<0 || (delta==0 && ac==0)) top=gh;
        }
        String version=top.getString("version");
        int code=top.optInt("code");
        boolean newer=compare(version,BuildConfig.VERSION_NAME)>0;
        if (code>0 && newer!=(code>BuildConfig.VERSION_CODE)) return result.put("conflict",true);
        result.put("version",version).put("newer",newer).put("partial",ge==null || gh==null);
        if (ge!=null) result.put("gitee",ge);
        if (gh!=null) result.put("github",gh);
        return result;
    }

    private static JSONObject get(String url) throws IOException, JSONException, GeneralSecurityException {
        try { return request(url,false); }
        catch (SSLHandshakeException error) {
            if (Build.VERSION.SDK_INT>25 || !"api.github.com".equals(new URL(url).getHost())) throw error;
            return request(url,true);
        }
    }

    private static JSONObject request(String url, boolean legacy) throws IOException, JSONException, GeneralSecurityException {
        HttpsURLConnection con = connection(new URL(url), legacy);
        try {
            con.setConnectTimeout(3500);
            con.setReadTimeout(3500);
            con.setRequestProperty("Accept", "application/json");
            if (con.getResponseCode() != 200) throw new IOException();
            try (InputStream in = con.getInputStream()) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] bytes = new byte[4096];
                for (int n; (n = in.read(bytes)) != -1;) {
                    if (out.size() + n > 262144 || Thread.currentThread().isInterrupted()) throw new IOException();
                    out.write(bytes, 0, n);
                }
                return new JSONObject(out.toString("UTF-8"));
            }
        } finally { con.disconnect(); }
    }

    static HttpsURLConnection connection(URL url, boolean legacy) throws IOException, GeneralSecurityException {
        HttpsURLConnection con = (HttpsURLConnection) url.openConnection();
        // Old Android may lack the API or asset server's root. Keep each fallback host-specific.
        // Use the platform validator and hostname checks for this one connection.
        if (legacy) {
            KeyStore store=KeyStore.getInstance(KeyStore.getDefaultType());
            store.load(null,null);
            String root=url.getHost().endsWith(".githubusercontent.com") ? "isrg-x1" : "usertrust-ecc";
            try (InputStream cert=Updates.class.getResourceAsStream("/"+root+".crt")) {
                if (cert==null) throw new IOException("Missing root: "+root);
                store.setCertificateEntry(root,CertificateFactory.getInstance("X.509").generateCertificate(cert));
            }
            TrustManagerFactory tm=TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
            tm.init(store);
            SSLContext ssl=SSLContext.getInstance("TLS");
            ssl.init(null,tm.getTrustManagers(),null);
            con.setSSLSocketFactory(ssl.getSocketFactory());
        }
        con.setInstanceFollowRedirects(false);
        con.setUseCaches(false);
        con.setRequestProperty("User-Agent", "MidwayGuidebook/" + BuildConfig.VERSION_NAME);
        return con;
    }
}
