const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const fs=require("fs"), path=require("path"), http=require("http"), assert=require("assert/strict");
const root=path.resolve("app/src/main/assets");
const server=http.createServer((req,res)=>{
  const f=path.resolve(root,"."+new URL(req.url,"http://localhost").pathname);
  if(!f.startsWith(root+path.sep)||!fs.statSync(f,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);res.end();return}
  res.setHeader("Content-Type",({".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".json":"application/json",".png":"image/png",".webp":"image/webp"})[path.extname(f)]||"text/plain");
  fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});
 try {
 const page=await b.newPage({locale:"en-US",viewport:{width:390,height:844},isMobile:true});
 const errors=[];
 page.on("pageerror",e=>{errors.push(String(e));console.error(String(e))});
 page.on("console",msg=>{if(msg.type()==="error")errors.push(msg.text())});
 page.on("response",r=>{if(r.status()===404)console.log(r.url())});page.setDefaultTimeout(5500);
 await page.goto("http://127.0.0.1:"+server.address().port+"/index.html");
 const el=s=>page.locator(s);
 const capture=async name=>page.screenshot({path:path.join(require("os").tmpdir(),"midway-"+name+".png")});
 const ready=()=>el("#language:enabled").waitFor();
 const read=n=>JSON.parse(fs.readFileSync(path.join(root,n+".json")));
 const en=read("en"), catalog=read("catalog"), data=read("atlas");
 const numbers=s=>(String(s).match(/\d+(?:\.\d+)?/g)||[]).map(Number).sort((x,y)=>x-y);
 const compare=(id,zh,english)=>assert.deepEqual(numbers(english),numbers(zh),id);
 for (const item of catalog.items) {
    const [name,effect,levels]=en.augments[item.id];
    assert.ok(name && effect,item.id);
    compare(item.id,item.effect,effect);
    compare(item.id,data.augments[item.id].levels,levels);
 }
 for(const item of catalog.souvenirs) compare(item.id,item.effect,en.relics[item.id][1]);
 for(const [id,item] of Object.entries(data.gear)) compare(id,item.stats,en.gear[id][2]);
 const plans=[...Object.values(read("relic-playstyles")),...read("community-builds")];
 for(const hero of catalog.heroes) plans.push(...read("profiles/"+hero.id).builds.all.replayPlans);
 for(const plan of plans) compare(plan.title,plan.play,en.plans[plan.title][1]);
 await ready();
 await page.waitForTimeout(250);await capture("en-home");
 const findings=await page.evaluate(async ()=>{
   const issues=[];
   const check=(id,text)=>{
     const m=text.match(/.{0,22}(?:[\u3400-\u9fff]|undefined|NaN|\bnull\b|%[a-zA-Z_]+%|\[object Object\]).{0,40}/);
     if(m) issues.push([id,m[0]]);
   };
   check("home",main.textContent);
   for(const hero of catalog.heroes){
      await openHero(hero.id);
      for(const diff of difficultyOptions){
        draft().difficulty=diff.id;
        normalizeDraft();guide();
        check(hero.id,main.textContent);
        if (!main.querySelector(".mechanism-card")) issues.push([hero.id,"missing card"]);
        if(document.documentElement.scrollWidth>innerWidth)issues.push([hero.id,"overflow"]);
        opening();check(hero.id,main.textContent);
      }
   }
   for(const type of Object.keys(atlasTabs)){
      for(const item of atlasEntries(type)){
        detailTrail=[{type,id:item.id}];renderDetail();check(item.id,modal.textContent);
      }
   }
   modal.close();detailTrail=[];home();
   return {count:issues.length,issues:issues.slice(0,6)};
 });
 console.log(findings);
 await el("#about").click();
 await capture("en-history");
 const notesText=await el("dialog").textContent();
 assert.deepEqual(notesText.match(/.{0,38}(?:[\u3400-\u9fff]|undefined).{0,45}/g),null);
 assert.equal(await el(".event article").count(),264);
 assert.match(await el(".event[open]").innerText(),/7052/);
 await el("#history-kind").selectOption("Maintenance");assert.equal(await el(".event article").count(),8);
 assert.match(await el(".event[open]").first().innerText(),/7052/);
 await el("#history-kind").selectOption("");
 for(const [build,pattern] of [["7052",/186 souvenirs/],["7049",/31 heroes/],["7048",/particle cleanup/],["7047",/server binaries/]]){
   await el("#history-search").fill(build);assert.equal(await el(".event article").count(),1);
   assert.match(await el("#event-list").innerText(),pattern);
 }
 await el("#history-search").fill("7046");assert.equal(await el(".event article").count(),4);
 await el("#history-search").fill("Nesting Urn 7041");
 assert.match(await el("#event-list").innerText(),/85% of combined max health/);
 const urn=await page.evaluate(()=>relicDetail(catalog.souvenirs.find(s=>s.id.endsWith("_nesting_urn"))));
 assert.match(urn,/85%/);assert.match(urn,/since 7041/);assert.doesNotMatch(urn,/since 7038|110% of their/);
 await el("#history-search").fill("7038");assert.equal(await el(".event article").count(),151);
 await el("#history-search").fill("7038 Raptor Dance");assert.match(await el("#event-list").innerText(),/60\/80\/100\/120/);
 await el("#history-search").fill("7037");assert.match(await el("#event-list").innerText(),/Ringmaster/);
 await el("#history-search").fill("7035");assert.match(await el("#event-list").innerText(),/4 seconds to 2/);
 assert.match(await el("#event-list").innerText(),/items are muted/);
 assert.match(await el("#event-list").innerText(),/while silenced/);
 const sheet=await page.evaluate(()=>relicDetail(catalog.souvenirs.find(s=>s.id.endsWith("_deadeye_flintlocks"))));
 assert.match(sheet,/cooldown for 2 seconds/);assert.match(sheet,/since 7035/);
 assert.doesNotMatch(sheet,/Cooldown · 4 s|still 4 seconds/);
 await el("#history-search").fill("Troll 7033");assert.match(await el("#event-list").innerText(),/4.5 seconds/);assert.match(await el("#event-list").innerText(),/nonstop axes/);
 await el("#history-search").fill("7033 Dragon Wings");
 assert.match(await el("#event-list").innerText(),/60%\/70%/);
 await el("#history-search").fill("7031");
 assert.match(await el("#event-list").innerText(),/25%.*50%/);
 await el("#history-kind").selectOption({label:"Souvenirs & augments"});
 assert.equal(await el(".event article").count(),1);
 await el("#history-kind").selectOption({label:"Fixes"});
 assert.equal(await el(".event article").count(),2);
 await el("#history-kind").selectOption("");
 await el('[aria-controls="record-info"]').click();
 const mu=read("replays").heroUpdates.muerta;
 const panel=el("#record-info");
 const delta=read("replays").releaseChange;
 const latestTime=new Date(read("replays").lastStart*1000).toLocaleString("en-GB",{timeZone:"Asia/Kuala_Lumpur",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false});
 assert.ok((await el("#record-info").innerText()).includes("The latest run started at "+latestTime+" (UTC+8)"));
 assert.ok((await panel.innerText()).includes(`${delta.games.toLocaleString("en-US")} qualifying runs added since v${delta.version}, including ${delta.high.toLocaleString("en-US")} at difficulty 5+`));
 assert.match(await panel.innerText(),/Muerta · 7031/);
 assert.ok((await panel.innerText()).includes(`We kept ${mu.games}, including ${mu.high} at difficulty 5+`));
 assert.match(await panel.innerText(),/Other 30 heroes and shared souvenirs · 7030/);
 assert.match(await panel.textContent(),/10,000 max health or mana/);
 assert.match(await panel.textContent(),/100,000 gold or net worth/);
 assert.doesNotMatch(await panel.textContent(),/Invalid Date|undefined|NaN/);
 await el('[aria-controls="events"]').click();
 await el("#history-search").fill("Dragon Wings");
 assert.match(await el("#event-list").innerText(),/250/);
 await page.evaluate(()=>appBack());
 await el("#hero-search").fill("火女");
 await el("#roster [data-hero=lina]").click();
 await el("#guide-tier").selectOption("puppet_king");
 await capture("en-lina");
 await el(".guide-extra").click();
 await el('[data-souvenir="item_dark_carnival_relic_dancing_dragon"]').click();
 await el("#item-search").fill("Dragon Wings");
 assert.match(await el("#options").innerText(),/Light Strike Array/);
 await el("#options [data-item]").first().click();
 const draftBefore=await page.evaluate(()=>draft());
 await el("#atlas-open").click();await el("[data-book=augment]").click();
 await el("#book-group").selectOption("Souvenir augments");
 assert.equal(await el("#book-grid button").count(),238);
 const toggle=async lang=>{
   await el("#language").click();
   await el("html[lang='"+lang+"'] #language:enabled").waitFor();
 };
 await toggle("zh-CN");
 assert.equal(await el("#book-group").inputValue(),"纪念品强化");
 await page.evaluate(()=>appBack());
 assert.equal(await el("#item-search").inputValue(),"Dragon Wings");
 assert.deepEqual(await page.evaluate(()=>draft()),draftBefore);
 await toggle("en");
 assert.equal(await el("#item-search").inputValue(),"Dragon Wings");
 assert.deepEqual(await page.evaluate(()=>draft()),draftBefore);
 await page.reload();await ready();
 assert.equal(await page.evaluate(()=>document.documentElement.lang),"en");
 assert.deepEqual(await page.evaluate(()=>draft()),draftBefore);
 await page.setViewportSize({width:320,height:640});
 await capture("en-tiny");
 await page.evaluate(()=>document.documentElement.style.fontSize="20px");
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.deepEqual(errors,[]);assert.equal(findings.count,0);
 console.log("PASS English guides, opening rankings, details, patch notes, bilingual navigation, filters and draft persistence");
 }finally{await b.close()}
})().catch(e=>{console.error(String(e).slice(0,400),e.stack?.slice(-300));process.exitCode=1}).finally(()=>server.close());
