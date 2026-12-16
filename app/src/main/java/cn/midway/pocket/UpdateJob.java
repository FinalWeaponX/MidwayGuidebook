package cn.midway.pocket;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import org.json.JSONObject;

/** Optional system-scheduled checks, independent of whether the guide is open. */
public final class UpdateJob extends JobService {
    private static final int ID = 734;
    private static final String CHANNEL = "guide-updates";
    private Thread task;
    static volatile boolean foreground;

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(CHANNEL, MODE_PRIVATE); }
    static NotificationManager manager(Context c) {
        return (NotificationManager)c.getSystemService(NOTIFICATION_SERVICE);
    }

    static boolean allowed(Context c) {
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission("android.permission.POST_NOTIFICATIONS")
                != PackageManager.PERMISSION_GRANTED) return false;
        if (Build.VERSION.SDK_INT >= 24 && !manager(c).areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch=manager(c).getNotificationChannel(CHANNEL);
            if (ch!=null && ch.getImportance()==NotificationManager.IMPORTANCE_NONE) return false;
        }
        return true;
    }

    static boolean enabled(Context c) {
        return prefs(c).getBoolean("on",false) && allowed(c);
    }

    static boolean configure(Context c, boolean enable, boolean en) {
        JobScheduler scheduler=(JobScheduler)c.getSystemService(JOB_SCHEDULER_SERVICE);
        boolean on=false;
        if (enable && allowed(c)) {
            if (Build.VERSION.SDK_INT>=26) manager(c).createNotificationChannel(
                new NotificationChannel(CHANNEL,en ? "App updates" : "应用更新",NotificationManager.IMPORTANCE_DEFAULT));
            JobInfo job=new JobInfo.Builder(ID,new ComponentName(c,UpdateJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true)
                .setPeriodic(6*60*60*1000L).build();
            try { on=scheduler.schedule(job)==JobScheduler.RESULT_SUCCESS; }
            catch (RuntimeException ignored) { }
        }
        if (!on) { scheduler.cancel(ID); manager(c).cancel(ID); }
        prefs(c).edit().putBoolean("on",on).putBoolean("en",en).apply();
        return on;
    }

    @Override public boolean onStartJob(JobParameters params) {
        if (!enabled(this) || foreground) return false;
        Handler handler = new Handler(Looper.getMainLooper());
        task=new Thread(() -> {
            Thread self=Thread.currentThread();
            JSONObject result=Updates.check();
            handler.post(() -> {
                if (task!=self) return;
                task=null;
                String version=result.optString("version");
                if (!foreground && enabled(this) && result.optBoolean("newer")
                        && !version.equals(prefs(this).getString("notified",""))) post(version);
                jobFinished(params,false);
            });
        });
        task.start();
        return true;
    }

    @Override public boolean onStopJob(JobParameters params) {
        if (task!=null) task.interrupt();
        task=null;
        return false;
    }

    private void post(String version) {
        boolean en=prefs(this).getBoolean("en",false);
        Intent open=new Intent(this,MainActivity.class).setAction("cn.midway.pocket.UPDATE")
            .setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent tap=PendingIntent.getActivity(this,ID,open,PendingIntent.FLAG_UPDATE_CURRENT
                | (Build.VERSION.SDK_INT>=23 ? PendingIntent.FLAG_IMMUTABLE : 0));
        Notification.Builder builder=Build.VERSION.SDK_INT>=26 ? new Notification.Builder(this,CHANNEL)
                : new Notification.Builder(this);
        Notification n=builder.setSmallIcon(android.R.drawable.stat_sys_download_done)
            .setContentTitle((en ? "MidwayGuidebook " : "迷乱宝典 ")+"v"+version)
            .setContentText(en ? "A new version is available. Update now?" : "检测到新版本，是否更新？")
            .setContentIntent(tap).setAutoCancel(true).build();
        try {
            manager(this).notify(ID,n);
            prefs(this).edit().putString("notified",version).apply();
        } catch (SecurityException ignored) { }
    }

    static void clear(Context c) { manager(c).cancel(ID); }
}
