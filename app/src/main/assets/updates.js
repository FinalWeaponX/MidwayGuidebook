"use strict";

// Only the Android shell serves these same-origin endpoints. The guide loads first.
const AppUpdates = (() => {
    let config, result, busy=false, last=0, pending=false, started=false, auto=true;
    let later="", until=0;
    const key="midway-updates-v1";
    const sources=()=>["gitee","github"];
    const name=id=>id==="gitee" ? "Gitee" : "GitHub";
    function save() {
        try { localStorage.setItem(key,JSON.stringify({auto,later,until})); } catch {}
    }
    function best() {
        return sources().find(id=>result?.[id]?.version===result?.version && result?.[id]?.url);
    }
    function install(id) { return "/_updates/install-"+id+"-"+tr("zh","en"); }
    function download(id) {
        return `<a class="primary update-choice" href="${install(id)}">${tr("立即更新","Update now")} · ${name(id)}</a>`;
    }
    function paint() {
        const found=!!result?.newer && !!best();
        $("#about").classList.toggle("has-update",found);
        const panel=$("#app-updates");
        if (!panel) return;
        $('[aria-controls="app-updates"]').classList.toggle("has-update",found);
        if (!config) {
            panel.textContent=tr("请在安卓应用中检查更新。","Check for updates in the Android app.");
            return;
        }
        let status=tr("可随时手动检查新版。","Check for a new release at any time.");
        if (busy) status=tr("正在检查新版本…","Checking for updates…");
        else if (result?.conflict) status=tr("版本或校验信息不一致，已暂停推荐。","Release details disagree. Update paused.");
        else if (found) status=tr(`检测到新版本 v${result.version}，是否更新？`,`Version ${result.version} is available. Update now?`);
        else if (result?.version) status=result.partial ?
            tr("可用线路暂未发现新版。","No update found on the available source.") :
            tr("当前已是最新版本。","You're up to date.");
        else if (result) status=tr("暂时无法检查更新。请检查网络，或通过下方入口查看。","Couldn't check for updates. Try again or open a release page below.");
        const line=(url,title,note)=>`<a class="update-line" href="${esc(url)}"><span>${title}</span><small>${esc(note)} ↗</small></a>`;
        const links=sources().map(id=>{
            const entry=result?.[id];
            if (found && entry && entry.version!==result.version)
                return `<div class="update-line off"><span>${name(id)} · v${esc(entry.version)}</span><small>${tr("待同步","Sync pending")}</small></div>`;
            const direct=found && entry && !busy;
            const note=direct ? tr("应用内更新","Update in app") : tr("发行页","Releases");
            return line(direct ? install(id) : config[id], name(id)+(entry ? " · v"+esc(entry.version) : ""),note);
        }).join("");
        const pref=(value,label)=>`<span>${label}</span><small>${value ? tr("已开启","On") : tr("已关闭","Off")}</small>`;
        panel.innerHTML=`<div class="update-version">${tr("迷乱宝典","MidwayGuidebook")} v${esc(config.version)}</div>
          <p class="update-status" role="status">${esc(status)}</p>
          ${found && !busy ? download(best()) : ""}
          <button id="check-update" class="${found ? "update-line":"primary update-choice"}" ${busy ? "disabled":""}>${tr("检查更新","Check for updates")}</button>
          <p>${tr("点更新后，宝典会自动下载并校验安装包，再由你确认安装。","Tap Update to download and verify the APK in the app. Android will ask you to confirm installation.")}</p>
          ${links}${line(config.pan,tr("百度网盘","Baidu Netdisk"),tr("提取码 7qbb","Code 7qbb"))}
          <p>${tr("网盘为备用目录，请核对版本号。","Check the version number in the backup folder.")}</p>
          <button id="auto-update" class="update-line" role="switch" aria-checked="${auto}">${pref(auto,tr("打开应用时检查","Check when opening the app"))}</button>
          <a role="switch" aria-checked="${!!config.notifications}" class="update-line" id="alert-update" href="/_updates/alerts-${config.notifications?"off":"on"}-${tr("zh","en")}">${pref(config.notifications,tr("后台新版通知","Background notifications"))}</a>
          <p>${tr("检查版本不会下载文件。后台通知时间由安卓系统安排，离线查攻略不受影响。","Checking for updates does not download files. Android schedules background checks. The guide works offline.")}</p>`;
        $("#check-update").onclick=()=>check(true);
        $("#auto-update").onclick=()=>{
            auto=!auto; save(); pending=false; paint();
            $("#auto-update").focus();
            if (auto) check(true);
        };
    }
    function openPage() {
        if (!window.appBack || !replays || !config) return;
        if (!$("#app-updates") || !modal.open) about();
        $('[aria-controls="app-updates"]').click();
    }
    function promptIfReady() {
        if (!pending || !result?.newer || !best() || document.hidden || modal.open) return;
        pending=false;
        later=result.version; until=Date.now()+24*3600000; save();
        showDialog(tr("检测到新版本，是否更新？","New version available"),`
          <div class="update-version">v${esc(config.version)} → v${esc(result.version)}</div>
          <p>${tr("宝典会自动下载并校验完整安装包，完成后请确认安装。","Update now? The guide will download and verify the full APK. Android will ask you to confirm installation.")}</p>
          ${download(best())}
          <div class="update-other"><button id="update-more">${tr("其他下载方式","Other sources")}</button>
          <button data-action="close">${tr("稍后提醒","Remind me later")}</button></div>`);
        $("#update-more").onclick=openPage;
        modal.querySelector(".update-choice").onclick=()=>setTimeout(()=>modal.close(),150);
    }
    async function check(manual=false) {
        if (!config || busy || (!manual && (!auto || document.hidden || Date.now()-last<120000))) return;
        busy=true; last=Date.now(); pending=false; paint();
        try { result=await read("_updates/check"); }
        catch { result={}; }
        busy=false; paint();
        if (result.newer && !manual && auto && (later!==result.version || Date.now()>=until)) {
            pending=!(modal.open && $("#app-updates") && !$("#app-updates").hidden);
            promptIfReady();
        }
    }
    async function start() {
        if (started || location.hostname!=="appassets.androidplatform.net") return;
        started=true;
        try {
            const saved=JSON.parse(localStorage.getItem(key)||"{}");
            auto=saved.auto!==false; later=saved.later||""; until=Number(saved.until)||0;
        } catch {}
        try { config=await read("_updates/config-"+tr("zh","en")); } catch { return; }
        window.updateAlerts=value=>{ config.notifications=value; paint(); };
        window.checkOnReturn=()=>{ promptIfReady(); check(); };
        modal.addEventListener("close",promptIfReady);
        document.addEventListener("visibilitychange",window.checkOnReturn);
        setInterval(()=>check(),15*60*1000);
        paint();
        if (window.updateFromNotification) window.showUpdatePage();
        else check();
    }
    window.showUpdatePage=()=>{
        window.updateFromNotification=true;
        if (config) { pending=false;openPage();check(true); }
    };
    return {start,paint};
})();
