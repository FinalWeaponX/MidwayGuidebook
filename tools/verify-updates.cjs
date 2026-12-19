const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const path=require("path"), fs=require("fs"), assert=require("assert/strict");
const root=path.resolve("app/src/main/assets");
const config={version:"1.17.0",github:"https://github.com/FinalWeaponX/MidwayGuidebook/releases/latest",
    gitee:"https://gitee.com/lichenyang96/MidwayGuidebook/releases/latest",pan:"https://pan.baidu.com/",notifications:false};
function entry(id,version) {
    return {version,url:config[id].replace("latest","download/v"+version+"/MidwayGuidebook-"+version+".apk")};
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});
 try {
 for (const lang of ["zh","en"]) {
    const page=await b.newPage({locale:lang,viewport:{width:320,height:640},isMobile:true});
    const errors=[];page.on("pageerror",e=>errors.push(String(e)));
    let version="1.17.1", calls=0, data={version,newer:true,gitee:entry("gitee",version),github:entry("github",version)};
    await page.route("https://appassets.androidplatform.net/**",async route=>{
        const p=new URL(route.request().url()).pathname.slice(1);
        if (p==="_updates/config-"+lang) return route.fulfill({json:config});
        if (p==="_updates/check") {calls++; return route.fulfill({json:data});}
        return route.fulfill({path:path.join(root,p)});
    });
    await page.goto("https://appassets.androidplatform.net/index.html#"+lang);
    const el=s=>page.locator(s);
    page.setDefaultTimeout(5000);
    await el("#update-more").waitFor();
    assert.match(await el("#dialog-title").innerText(), lang==="zh"?/检测到新版本，是否更新/ : /New version/);
    assert.equal(await el(".update-choice").getAttribute("href"),"/_updates/install-gitee-"+lang);
    if(process.env.UPDATE_SCREENSHOTS)await page.screenshot({path:path.join(process.env.UPDATE_SCREENSHOTS,"prompt-"+lang+".png")});
    await el("#update-more").click();
    assert(await el("#app-updates").isVisible());
    assert(await page.evaluate(()=>document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth+1));
    await page.reload();
    await el("#about.has-update").waitFor();
    assert.equal(await el("dialog[open]").count(),0);
    version="1.17.2"; data={version,newer:true,gitee:entry("gitee",version),partial:true};
    await page.reload();
    await el("#update-more").waitFor();
    assert.equal(await el(".update-choice").getAttribute("href"),"/_updates/install-gitee-"+lang);
    await el("#update-more").click();
    data={version,newer:true,gitee:entry("gitee","1.17.1"),github:entry("github",version)};
    await el("#check-update").click();await el(".update-line.off").waitFor();
    assert.equal(await el(".update-choice").getAttribute("href"),"/_updates/install-github-"+lang);
    data={};await el("#check-update").click();
    await el("#check-update:enabled").waitFor();
    assert.match(await el(".update-status").innerText(),/无法检查|Couldn't check/);
    assert.equal(await el("#app-updates a[href^='https:']").count(),3);
    data={conflict:true};await el("#check-update").click();
    await el("#check-update:enabled").waitFor();
    assert.match(await el(".update-status").innerText(),/不一致|disagree/);
    await el("#auto-update").click();
    const before=calls;
    await page.reload();
    await el("#about").click();
    await el('[aria-controls="app-updates"]').click();
    await el("#auto-update").waitFor();
    assert.equal(calls,before);
    data={version:"1.17.0",newer:false};await el("#check-update").click();
    await el("#check-update:enabled").waitFor();
    assert.equal(calls,before+1);
    assert.match(await el(".update-status").innerText(),/最新版本|up to date/);
    assert.deepEqual(errors,[]);
    console.log("PASS",lang,"prompt, snooze, new release, fallback, mismatch, offline, manual check, persistence");
    await page.close();
 }
 } finally {await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
