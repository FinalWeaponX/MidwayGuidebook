package cn.midway.pocket;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.PendingIntent;
import android.app.ProgressDialog;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.widget.Toast;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.Locale;
import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLHandshakeException;
import org.json.JSONObject;

/** Only a tap in the packaged UI can start a verified, user-confirmed self-update. */
final class ApkUpdate {
    private static final int LIMIT=64*1024*1024;
    private final Activity activity;
    private ProgressDialog progress;
    private boolean en, visible, inSettings;
    private volatile Thread worker;
    private volatile HttpsURLConnection active;
    private File ready;
    private JSONObject release;
    private boolean preferGitee;

    ApkUpdate(Activity activity) { this.activity=activity; }
    private String tr(String zh,String english) { return en ? english : zh; }

    void start(JSONObject source, boolean gitee, boolean english) {
        if (worker!=null || ready!=null) return;
        en=english;
        if (source==null || !source.optBoolean("newer")) {
            toast(tr("请重新检查更新。","Check for updates again.")); return;
        }
        release=source;
        preferGitee=gitee;
        progress=new ProgressDialog(activity);
        progress.setProgressStyle(ProgressDialog.STYLE_HORIZONTAL);
        progress.setTitle(tr("下载迷乱宝典 ","Downloading MidwayGuidebook ")+"v"+release.optString("version"));
        progress.setMessage(tr("正在连接…","Connecting…"));
        progress.setMax(100);
        progress.setProgressNumberFormat(null);
        progress.setCanceledOnTouchOutside(false);
        progress.setButton(ProgressDialog.BUTTON_NEGATIVE,tr("取消","Cancel"),(d,w)->cancel());
        progress.setOnCancelListener(d->cancel());
        progress.show();
        worker=new Thread(this::download,"guide-update");
        worker.start();
    }

    void pause() { visible=false; }
    void resume() {
        visible=true;
        if (ready!=null && worker==null) installWhenReady();
    }
    void stop() {
        cancel();
        if (progress!=null) progress.dismiss();
        discard();
    }

    private void cancel() {
        Thread current=worker;
        worker=null;
        if (current!=null) current.interrupt();
        HttpsURLConnection con=active;
        if (con!=null) new Thread(con::disconnect).start();
    }
    private void discard() {
        if (ready!=null) ready.delete();
        ready=null;
    }
    private void toast(String msg) { Toast.makeText(activity,msg,Toast.LENGTH_LONG).show(); }
    private void update(Thread owner, String msg, int percent) {
        activity.runOnUiThread(()->{
            if (worker!=owner) return;
            progress.setMessage(msg);
            progress.setIndeterminate(percent<0);
            if (percent>=0) progress.setProgress(percent);
        });
    }
    private void download() {
        Thread self=Thread.currentThread();
        JSONObject source=release;
        String version=source.optString("version");
        boolean invalid=false;
        String[] order=preferGitee ? new String[]{"gitee","github"} : new String[]{"github","gitee"};
        for (int attempt=0;attempt<order.length;attempt++) {
            if (self!=worker) return;
            String id=order[attempt];
            JSONObject info=source.optJSONObject(id);
            if (info==null || !version.equals(info.optString("version"))) continue;
            String label="gitee".equals(id) ? "Gitee" : "GitHub";
            update(self,(attempt==0 ? "" : tr("切换到 ","Switching to "))+label+" · "+tr("连接中","Connecting"),0);
            File tmp=null;
            try {
                tmp=File.createTempFile("guide-", ".apk",activity.getCacheDir());
                String hash=fetch(info.getString("url"),tmp,label);
                if (self!=worker) { tmp.delete(); return; }
                update(self,tr("正在验证文件和应用签名…","Verifying file and app signature…"),100);
                if (!hash.equalsIgnoreCase(info.optString("hash")) || !verified(tmp,info)) {
                    invalid=true;
                    throw new IOException("APK validation failed");
                }
                File verified=tmp;
                activity.runOnUiThread(()->{
                    if (self!=worker) { verified.delete(); return; }
                    worker=null;
                    progress.dismiss();
                    ready=verified;
                    if (visible) installWhenReady();
                });
                return;
            } catch (Exception e) { if (tmp!=null) tmp.delete(); }
        }
        String problem=invalid ? tr("安装包校验失败，已丢弃文件。请稍后再试。",
                "The APK failed verification and was discarded. Try again later.")
                : tr("下载失败，请检查网络和剩余空间。","Download failed. Check your connection and storage.");
        activity.runOnUiThread(()->{
            if (self!=worker) return;
            worker=null;
            progress.dismiss();
            if (!visible) return;
            new AlertDialog.Builder(activity).setTitle(tr("更新未完成","Update incomplete")).setMessage(problem)
                .setPositiveButton(tr("重试","Retry"),(d,w)->start(release,preferGitee,en))
                .setNegativeButton(tr("取消","Cancel"),null).show();
        });
    }

    private String fetch(String address,File file,String label) throws Exception {
        if (!Updates.isDownload(address) || !address.endsWith(".apk")) throw new IOException();
        URL url=new URL(address);
        boolean legacy=false;
        for (int step=0; step<8 && worker==Thread.currentThread(); step++) {
            String host=url.getHost();
            if (!"https".equals(url.getProtocol()) || url.getUserInfo()!=null ||
                    (url.getPort()!=-1 && url.getPort()!=443) ||
                    !("gitee.com".equals(host) || "foruda.gitee.com".equals(host) ||
                    "github.com".equals(host) || "release-assets.githubusercontent.com".equals(host) ||
                    "objects.githubusercontent.com".equals(host))) throw new IOException("Unexpected download host");
            HttpsURLConnection con=Updates.connection(url,legacy);
            active=con;
            try {
                con.setConnectTimeout(9000);
                con.setReadTimeout(25000);
                con.setRequestProperty("Accept-Encoding","identity");
                int status=con.getResponseCode();
                if (status==301 || status==302 || status==303 || status==307 || status==308) {
                    String next=con.getHeaderField("Location");
                    if (next==null) throw new IOException();
                    url=new URL(url,next);
                    legacy=false;
                    continue;
                }
                int total=con.getContentLength();
                if (status!=200 || total>LIMIT || total==0) throw new IOException();
                MessageDigest digest=MessageDigest.getInstance("SHA-256");
                try (InputStream in=con.getInputStream(); FileOutputStream out=new FileOutputStream(file)) {
                    byte[] buf=new byte[65536];
                    int received=0,previous=-2;
                    for (int n;(n=in.read(buf))!=-1;) {
                        received+=n;
                        if (worker!=Thread.currentThread() || received>LIMIT) throw new IOException();
                        digest.update(buf,0,n);
                        out.write(buf,0,n);
                        int percent=total>0 ? (int)(received*100L/total) : -1;
                        if (percent!=previous) {
                            previous=percent;
                            update(Thread.currentThread(),label+" · "+tr("正在下载完整安装包","Downloading full APK"),percent);
                        }
                    }
                    if (total>0 && received!=total) throw new IOException();
                }
                StringBuilder hex=new StringBuilder();
                for (byte v:digest.digest()) hex.append(String.format(Locale.US,"%02x",v & 255));
                return hex.toString();
            } catch (SSLHandshakeException e) {
                if (legacy || Build.VERSION.SDK_INT>25 || !(host.equals("github.com") ||
                        host.endsWith(".githubusercontent.com"))) throw e;
                legacy=true;
            } finally { active=null;con.disconnect(); }
        }
        throw new IOException("Incomplete download");
    }

    @SuppressWarnings("deprecation")
    private boolean verified(File apk,JSONObject info) throws Exception {
        PackageManager pm=activity.getPackageManager();
        PackageInfo local=pm.getPackageInfo(activity.getPackageName(),PackageManager.GET_SIGNATURES);
        PackageInfo remote=pm.getPackageArchiveInfo(apk.getAbsolutePath(),PackageManager.GET_SIGNATURES);
        return remote!=null && local.packageName.equals(remote.packageName)
                && info.getString("version").equals(remote.versionName) && remote.versionCode>local.versionCode
                && (info.optInt("code")==0 || info.getInt("code")==remote.versionCode)
                && local.signatures!=null && local.signatures.length==1 && Arrays.equals(local.signatures,remote.signatures);
    }

    private void installWhenReady() {
        if (Build.VERSION.SDK_INT>=26 && !activity.getPackageManager().canRequestPackageInstalls()) {
            if (inSettings) {
                inSettings=false; discard();
                toast(tr("未允许安装，已取消更新。","Installation was not allowed. Update cancelled."));
                return;
            }
            new AlertDialog.Builder(activity).setTitle(tr("允许安装更新","Allow app updates"))
                .setMessage(tr("安装包已通过校验。请在系统设置中允许迷乱宝典安装应用，返回后继续安装。",
                        "APK verified. Allow installs from MidwayGuidebook in Android settings, then return to continue."))
                .setPositiveButton(tr("去设置","Open settings"),(d,w)->{
                    try {
                        inSettings=true;
                        activity.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                                Uri.parse("package:"+activity.getPackageName())));
                    } catch (RuntimeException e) {
                        inSettings=false; discard();
                        toast(tr("请在系统设置中允许安装未知应用。","Allow app installs in Android settings."));
                    }
                }).setNegativeButton(tr("取消","Cancel"),(d,w)->discard())
                .setOnCancelListener(d->discard()).show();
            return;
        }
        inSettings=false;
        File apk=ready;
        ready=null;
        worker=new Thread(()->{
            Thread self=Thread.currentThread();
            try { install(apk); }
            catch (Exception e) {
                activity.runOnUiThread(()->{
                    if (worker==self) toast(tr("无法启动安装，请检查系统权限和存储空间。",
                            "Can't start installation. Check permissions and available storage."));
                });
            } finally {
                apk.delete();
                activity.runOnUiThread(()->{ if (worker==self) worker=null; });
            }
        },"guide-install");
        worker.start();
    }

    private void install(File apk) throws Exception {
        PackageInstaller installer=activity.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams params=new PackageInstaller.SessionParams(
                PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(activity.getPackageName());
        params.setSize(apk.length());
        if (Build.VERSION.SDK_INT>=31) params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_REQUIRED);
        int id=installer.createSession(params);
        boolean committed=false;
        try (PackageInstaller.Session s=installer.openSession(id)) {
            try (InputStream in=new FileInputStream(apk); OutputStream out=s.openWrite("base.apk",0,apk.length())) {
                byte[] buf=new byte[65536];
                for (int n;(n=in.read(buf))!=-1;) out.write(buf,0,n);
                s.fsync(out);
            }
            if (worker!=Thread.currentThread()) return;
            Intent result=new Intent(activity,Result.class).putExtra("english",en);
            int flags=PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT>=31 ? PendingIntent.FLAG_MUTABLE : 0);
            s.commit(PendingIntent.getBroadcast(activity,id,result,flags).getIntentSender());
            committed=true;
        } finally {
            if (!committed) installer.abandonSession(id);
        }
    }

    /** Non-exported, explicit callback. The Android installer supplies its confirmation intent. */
    public static final class Result extends BroadcastReceiver {
        @Override public void onReceive(Context c,Intent intent) {
            int status=intent.getIntExtra(PackageInstaller.EXTRA_STATUS,PackageInstaller.STATUS_FAILURE);
            if (status==PackageInstaller.STATUS_SUCCESS || status==PackageInstaller.STATUS_FAILURE_ABORTED) return;
            if (status==PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent confirm=intent.getParcelableExtra(Intent.EXTRA_INTENT);
                if (confirm!=null) {
                    try { c.startActivity(confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return; }
                    catch (RuntimeException ignored) { }
                }
            }
            boolean english=intent.getBooleanExtra("english",false);
            Toast.makeText(c,english ? "Installation failed. Check install permissions and free space."
                    : "安装未完成，请检查安装权限和可用空间。",Toast.LENGTH_LONG).show();
        }
    }
}
