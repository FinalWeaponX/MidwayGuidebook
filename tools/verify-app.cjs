const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const fs=require("fs"), path=require("path"), http=require("http"), assert=require("assert/strict");
(async()=>{
 const root=path.resolve("app/src/main/assets");
 const server=http.createServer((req,res)=>{const f=path.join(root,decodeURI(req.url).split("?")[0]);if(!fs.existsSync(f)){res.writeHead(404);res.end();return}
 res.setHeader("Content-Type",({".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".json":"application/json",".png":"image/png",".webp":"image/webp"})[path.extname(f)]||"text/plain");fs.createReadStream(f).pipe(res)});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});
 try{
 const page=await b.newPage({locale:"zh-CN",viewport:{width:390,height:844},isMobile:true});const errors=[];page.on("pageerror",e=>errors.push(String(e)));
 await page.goto("http://127.0.0.1:"+server.address().port+"/index.html");const el=s=>page.locator(s);
 const read=n=>JSON.parse(fs.readFileSync(path.join(root,n)));const cat=read('catalog.json'),r=read('replays.json'),atlas=read('atlas.json'),plans=read('relic-playstyles.json');let cards=0,links=0;
 for(const [search,hero] of [['马尔斯','mars'],['飞机','gyrocopter'],['船轮','kunkka'],['龙翼','lina']]){await el('#hero-search').fill(search);assert.equal(await el('#roster [data-hero="'+hero+'"]').count(),1)}
 await el('#hero-search').fill('');
 await el('#about').click();
 const dlg=el('dialog'), search=el('#history-search');
 assert.equal(await el('#event-list .event').count(),33);
 assert.equal(await el('.event article').count(),264);
 assert.equal(await el('.event[open]').count(),1);
 assert.match(await el('.event[open]').innerText(),/7052/);
 await el("#history-kind").selectOption("维护");assert.equal(await el(".event article").count(),8);
 assert.match(await el(".event[open]").first().innerText(),/7052/);
 await el("#history-kind").selectOption("");
 for(const [build,pattern] of [['7052',/186 件纪念品/],['7049',/31 位英雄/],['7048',/粒子清理/],['7047',/服务器程序/]]){
   await search.fill(build);assert.equal(await el('.event article').count(),1);
   assert.match(await el('#event-list').innerText(),pattern);
 }
 await search.fill('7046');assert.equal(await el('.event article').count(),4);
 await search.fill('巢居之瓮 7041');assert.match(await el('#event-list').innerText(),/85%/);
 await search.fill('剧毒 7041');assert.match(await el('#event-list').innerText(),/110% 回调至 85%/);
 const urn=await page.evaluate(()=>relicDetail(catalog.souvenirs.find(s=>s.id.endsWith('_nesting_urn'))));
 assert.match(urn,/游戏内名称 · 巢居之瓮/);assert.match(urn,/85%/);assert.match(urn,/7041 更新后/);assert.doesNotMatch(urn,/7038 更新后|总计的110%/);
 await search.fill('7038');assert.match(await dlg.innerText(),/隐藏关/);
 await search.fill('7035');assert.match(await dlg.innerText(),/冷却从 4 秒缩短到 2 秒/);
 await search.fill('7038');assert.equal(await el('.event article').count(),151);
 await search.fill('熊战士 怒意狂击 7038');assert.match(await dlg.innerText(),/6\/7\/8\/9/);
 await search.fill('7037');assert.match(await dlg.innerText(),/护甲模型/);
 await search.fill('凤凰余烬 7035');assert.match(await dlg.innerText(),/物品被禁用/);
 await search.fill('沉默 7035');assert.match(await dlg.innerText(),/500/);
 await search.fill('神射手燧发枪 7035');assert.match(await dlg.innerText(),/2 秒/);
 await search.fill('7033');
 assert.match(await dlg.innerText(),/60%／70%/);
 assert.match(await dlg.innerText(),/3500/);
 await search.fill('共鸣打刀 7033');assert.match(await dlg.innerText(),/停止掉落/);
 await search.fill('巨魔 0CD');assert.match(await dlg.innerText(),/固定减 5 秒/);assert.match(await dlg.innerText(),/4.5 秒/);assert.match(await dlg.innerText(),/社区玩家反馈/);
 assert.equal(await el('.event a[href*="1yl4ar6"]').count(),1);
 await search.fill('7034');assert.match(await dlg.innerText(),/开局等待/);
 await search.fill('7031');assert.match(await dlg.innerText(),/25%.*50%/);
 assert.match(await dlg.innerText(),/社区反馈已修复/);
 await search.fill('卡尔');assert.match(await dlg.innerText(),/祈求者/);
 await search.fill('大根');assert.match(await dlg.innerText(),/达贡之神力/);
 await search.fill('奶绿 7031');assert.equal(await el('.event article').count(),1);
 await search.fill('7030');assert.match(await dlg.innerText(),/激怒/);
 assert.match(await dlg.innerText(),/尖牙怪/);await search.fill('');
 assert.equal(await el('.event a[href^="https://github.com/SteamTracking/"]').count(),33);
 const screenshot=async name=>page.screenshot({path:path.join(require('os').tmpdir(),'midway-'+name+'.png')});
 await search.fill('');await screenshot('1130-history');
 for(const [s,pattern] of [['马尔斯',/55\/50\/45/],['龙翼',/250／500/],['船轮',/单条 3 级共 4 秒/],['飞机 僚机',/最多生成 4 架/],['7001',/20 位英雄/],['尖牙怪',/35%/],['12月8日',/窥命石/],['琼英碧灵',/神枪手燧发枪/]]){
   await search.fill(s);assert.match(await el('#event-list').innerText(),pattern);
 }
 await search.fill('7028');assert.equal(await el('.event').count(),1);
 await search.fill('马尔斯');await screenshot('1100-mars');
 await search.fill('');await el('#history-kind').selectOption("修复");
 assert.ok(await el('.event article').count()>4);
 await search.fill('不存在的词条');await el('#reset-history').click();
 assert.equal(await el('.event article').count(),264);
 await el('[aria-controls="record-info"]').click();
 for(const n of [r.windowMatches,r.validMatches,r.tierCounts[5],r.refresh.postGames,r.refresh.postHigh]){
   assert.ok((await dlg.innerText()).includes(n.toLocaleString('en-US')));
 }
 const delta=r.releaseChange;
 const latestTime=new Date(r.lastStart*1000).toLocaleString("zh-CN",{timeZone:"Asia/Kuala_Lumpur",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false});
 assert.ok((await el("#record-info").innerText()).includes("最新一局开局于 "+latestTime+"（UTC+8）"));
 assert.ok((await el('#record-info').innerText()).includes(`相比 v${delta.version} 新增 ${delta.games.toLocaleString('en-US')} 局有效录像，其中难度 5 及以上 ${delta.high.toLocaleString('en-US')} 局`));
 const mu=r.heroUpdates.muerta;
 assert.ok((await dlg.innerText()).includes(`纳入 ${mu.games} 局，其中难度 5 及以上 ${mu.high} 局`));
 assert.match(await dlg.innerText(),/其他 30 位英雄与共享纪念品 · 7030/);
 assert.match(await el('#record-info').textContent(),/100,000.+10,000/);
 await screenshot('1130-data');assert.match(await dlg.innerText(),/琼英碧灵 · 7031/);
 await page.setViewportSize({width:320,height:640});await page.evaluate(()=>document.documentElement.style.fontSize='20px');
 for(const id of ['record-info','events']){
   await el('[aria-controls="'+id+'"]').click();
   assert.ok(await dlg.evaluate(s=>s.scrollWidth<=s.clientWidth+1));
 }
 await search.fill("7020");await screenshot('1100-tiny');
 await page.evaluate(()=>document.documentElement.style.fontSize='');await page.setViewportSize({width:390,height:844});
 await page.evaluate(()=>appBack());assert.ok(!await dlg.isVisible());
 for(const h of cat.heroes){
 await el('[data-hero="'+h.id+'"]').first().click(); const ids=cat.souvenirs.filter(s=>s.hero===h.id||plans[s.id]?.heroes?.includes(h.id)).map(s=>s.id);const profile=read("profiles/"+h.id+".json");
 for(const [ix,v] of ['clown','jester','fool','buffoon','puppet_king'].entries()){
 await el('#guide-tier').selectOption(v);assert.equal(await el('.mechanism-card').count(),ids.length);
 if(ix===4){
 const patch=await el('.patch-note').count();
 assert.ok((await el('.guide-hero').innerText()).includes(h.id==='muerta'?'7031':'7030'));
 const freshCount=r.latest.byHero[h.id]?.[ix+1]||0;
 assert.ok((await el('.guide-hero').innerText()).includes(freshCount?'7041 起 '+freshCount+' 局':'7041 后暂无录像'));
 if (h.id==='muerta') {
   assert.match(await el('.patch-note').innerText(),/亡魂护符/);
   const sheet=await page.evaluate(()=>relicDetail(catalog.souvenirs.find(s=>s.id.endsWith('_deadeye_flintlocks'))));
   assert.match(sheet,/触发后冷却 2 秒/);assert.match(sheet,/7035 更新后/);
   assert.doesNotMatch(sheet,/冷却仍为 4 秒|冷却时间 · 4 秒/);
   assert.ok((await el('.guide-hero').innerText()).includes('本档 '+r.heroUpdates.muerta.high+' 局'));
   await screenshot('1120-muerta');
 }
 assert.equal(patch,Number(!['legion_commander','dazzle','keeper_of_the_light'].includes(h.id)));
 if (h.id==='mars'){await el('.patch-note summary').click();assert.match(await el('.patch-note').innerText(),/1\/2\/3\/4 点护甲/);await el('.patch-note summary').click();}
 }


 const rules=[...read('community-builds.json').filter(p=>p.hero===h.id),...profile.builds.all.replayPlans];
 const dom=await el('.player-card').evaluateAll(ns=>ns.map(n=>({id:n.id.slice(6),text:n.textContent,detail:[...n.querySelectorAll('[data-detail]')].map(b=>b.dataset.detail),source:[...n.querySelectorAll('a')].map(a=>a.getAttribute('href')),warn:n.querySelectorAll('.low-sample').length,shown:!n.closest('.other-builds')})));
 assert.equal(rules.length,dom.length);
 const jump=await el('.route-jumps [data-route]').evaluateAll(ns=>ns.map(n=>n.dataset.route));
 for(const rule of rules) {
 const c=dom.find(d=>d.id===rule.id);assert.ok(c,h.id+':'+rule.id);
 const data=profile.builds[ix+1]?.community?.[rule.id],body=c.text;
 assert.ok(!body.includes('undefined')&&!body.includes('NaN'));
 for(const id of rule.terms)assert.ok(c.detail.includes('augment:'+id));
 for(const id of rule.gear)assert.ok(c.detail.includes('gear:'+id));
 for(const id of rule.relics)assert.ok(c.detail.includes('relic:'+id));
 if(data?.n){assert.ok(body.includes(data.n+' 局成型 · '+data.wins+' 局通关'));assert.equal(c.warn,Number(data.n<30));assert.ok(body.includes('#'+data.sample.match));assert.ok(body.includes('先叠这条'));assert.ok(c.detail.some(x=>x.startsWith('relic:')),h.id+rule.id+ix);if(data.order)assert.ok(body.includes('再补'+atlas.gear[data.order.second].name));}
 else assert.ok(body.includes('本难度暂无完整搭配录像'));
 for(const [name,url] of rule.sources)assert.ok(c.source.includes(url));
 assert.equal(jump.filter(id=>id===rule.id).length,Number(!!data?.n));assert.equal(c.shown,!!data?.n || !!(data?.sinceBuild && !profile.builds.all.community[rule.id]?.n))
 }
 const actual=await page.locator('.mechanism-card').evaluateAll(nodes=>nodes.map(n=>({id:n.id.slice(6),terms:[...n.querySelectorAll('.core-terms [data-detail]')].map(b=>b.dataset.detail.slice(8)),text:n.innerText,broken:[...n.querySelectorAll('img')].filter(x=>x.complete&&!x.naturalWidth).length})));
 for(const a of actual){
 assert.ok(ids.includes(a.id));assert.deepEqual([...a.terms].sort(),[...atlas.souvenirs[a.id].augmentIds].sort());assert.ok(a.text.includes(plans[a.id].play));assert.equal(a.broken,0);assert.ok(!a.text.includes('undefined')&&!a.text.includes('NaN'));
 const st=profile.builds[ix+1]?.mechanisms?.[r.souvenirIds.indexOf(a.id)];if(st?.n)assert.ok(a.text.includes(st.n+' 局成型 · '+st.wins+' 局通关'));else assert.match(a.text,/暂无/);cards++;links+=a.terms.length;
 }
 }
 await page.evaluate(()=>appBack());
 }
 for(const [hero,slug,pattern] of [['kunkka','captains_wheel',/5秒（\+2秒）/],['gyrocopter','wingmans_badge',/4架（\+2架）/],['lina','dancing_dragon',/70%（\+20 个百分点）/]]){
 await el('[data-hero="'+hero+'"]').first().click();await el('#guide-tier').selectOption('puppet_king');const id='item_dark_carnival_relic_'+slug,card=el('#route-'+id); await el('[data-route="'+id+'"]').click(); assert.match(await card.innerText(),pattern);assert.ok((await card.innerText()).includes('核心装备'));await card.locator('.core-term .entry-chip').first().click();await el('.level-list li').first().waitFor();assert.equal(await el('.level-list li').count(),4);await page.evaluate(()=>appBack());
 await card.locator('header .entry-chip').click();assert.match(await el('dialog').innerText(),/纪念品效果/);await page.evaluate(()=>appBack());await page.evaluate(()=>appBack())}
 for(const [h,id] of Object.entries(r.patch7033.removed)){
   await el('[data-hero='+h+']').first().click();await el('.guide-extra').click();assert.equal(await el('[data-souvenir="'+id+'"]').count(),0);
   await page.evaluate(()=>appBack());await page.evaluate(()=>appBack());
 }
 await el('[data-hero=troll_warlord]').first().click();
 const axes=el('#route-player-6d61ce4');assert.match(await axes.innerText(),/7033/);assert.match(await axes.innerText(),/4.5 秒/);assert.match(await axes.innerText(),/冷却/);
 await el('.patch-note summary').click();await screenshot('1130-troll');await page.evaluate(()=>appBack());
 await el('[data-hero=largo]').first().click(); await el('#guide-tier').selectOption('puppet_king');
 const newer=el('.player-card[id^="route-replay-"]').first(), sid=(await newer.getAttribute("id")).slice(6);
 await el('.route-jumps [data-route="'+sid+'"]').first().click();await page.waitForTimeout(350);
 await page.screenshot({path:require('os').tmpdir()+'/midway-largo-1100.png'});
 for (const what of ['gear','relic','augment']){await newer.locator('[data-detail^="'+what+':"]').first().click();assert.ok(await el('dialog').isVisible());await page.evaluate(()=>appBack());}
 await newer.locator('summary').click();assert.match(await newer.locator('details').innerText(),/实战一例/);await page.evaluate(()=>appBack());
 await el('[data-hero=mars]').first().click();await el('#guide-tier').selectOption('puppet_king');
 const c=el('#route-player-7270027');await el('[data-route="player-7270027"]').first().click();
 assert.match(await c.innerText(),/局成型 · [0-9]+ 局通关/);await c.locator('.entry-chip').first().click();assert.ok(await el('dialog').isVisible());await page.evaluate(()=>appBack());
 await c.locator('summary').click();
 const mars=read("profiles/mars.json").builds["5"].community["player-7270027"];
 const periods=await c.locator('.periods').innerText();
 for(const sample of [mars.prior,mars.interim,mars.previous,mars]){
    assert.ok(periods.includes(`${sample.wins}/${sample.n} 通关 · ${(100*sample.wins/sample.n).toFixed(1)}%`));
 }
 assert.doesNotMatch(await c.innerText(),/加盾墙|盾墙数量/);assert.ok(await c.locator('a:visible').count()>=1);await page.screenshot({path:require('os').tmpdir()+'/midway-builds-1100-mars.png'});
 await page.evaluate(()=>appBack());
 await el('[data-hero=lina]').first().click();await el('.guide-extra').click();await el('[data-souvenir="item_dark_carnival_relic_dancing_dragon"]').click();await el('#item-search').fill('龙翼');assert.match(await el('#options').innerText(),/光击阵/);
 await el('#atlas-open').click();await el('[data-book=augment]').click();assert.equal(await el('#book-grid button').count(),846);await el('#book-group').selectOption('纪念品强化');assert.equal(await el('#book-grid button').count(),238);while(await page.evaluate(()=>appBack())){}
 await page.setViewportSize({width:320,height:640});await page.evaluate(()=>document.documentElement.style.fontSize='20px');await el('[data-hero=kunkka]').first().click();await el('.mechanism-card').first().waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);console.log('PASS 31 heroes × 5 difficulties:',cards,'mechanism cards;',links,'linked core terms. Three focal routes, nested details, cohort counts, small screen and catalogue verified.');
 }finally{await b.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)});
