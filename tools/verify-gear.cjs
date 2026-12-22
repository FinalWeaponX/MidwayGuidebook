const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const fs=require("fs"), path=require("path"), http=require("http"), assert=require("assert/strict");
(async()=>{
 const root=path.resolve("app/src/main/assets");
 const server=http.createServer((req,res)=>{const f=path.join(root,decodeURI(req.url).split("?")[0]);if(!fs.existsSync(f)){res.writeHead(404);res.end();return}
 res.setHeader("Content-Type",({".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".json":"application/json",".png":"image/png",".webp":"image/webp"})[path.extname(f)]||"text/plain");fs.createReadStream(f).pipe(res)});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});
 try{
 const pools=JSON.parse(fs.readFileSync(path.join(root,'gear-pools.json')));
 const atlas=JSON.parse(fs.readFileSync(path.join(root,'atlas.json')));
 const roster=Object.keys(pools.heroes);
 const error=[];
 for (const lang of ['zh','en']) {
    const page=await b.newPage({locale:lang==='zh'?'zh-CN':'en-US',viewport:{width:360,height:760},isMobile:true});
    page.on("pageerror",e=>error.push(String(e)));
    await page.goto("http://127.0.0.1:"+server.address().port+"/index.html");
    await page.locator("#roster button").first().waitFor();
    const issues=await page.evaluate(({pools,roster,ids})=>{
        const bad=[];
        function compare(place,actual,expected) {
            if (actual.slice().sort().join()!==expected.slice().sort().join()) bad.push(place);
        }
        const refs=(selector,attr='detail')=>Array.from(modal.querySelectorAll(selector),b=>b.dataset[attr].split(':')[1]);
        for (const hero of roster) {
            for (const kind of ['items','antiques','limited']) {
                detailTrail=[];openDetail("pool:"+hero,kind);
                compare(hero+":"+kind,refs(".pool-items button"),kind==='limited'?pools.limited:pools.heroes[hero][kind]);
                const links=kind==="limited" ? Object.entries(pools.upgrades).filter(([,byHero])=>byHero[hero]).flatMap(([base,byHero])=>[base,byHero[hero]]) : [];
                compare(hero+":upgrade",refs(".pool-upgrade button"),links);
                if (modal.scrollWidth>modal.clientWidth+1) bad.push("pool overflow "+hero+kind);
            }
        }
        for(const id of ids) {
            detailTrail=[];openDetail("gear:"+id);
            const eligibility=modal.querySelector(".pool-portraits")?.closest("section");
            for (const kind of ['items','antiques','limited']) {
                const actual=eligibility ? Array.from(eligibility.querySelectorAll('button[data-origin="'+kind+'"]'),b=>b.dataset.detail.split(':')[1]) : [];
                const expected=roster.filter(h=>(kind==="limited"?pools.limited:pools.heroes[h][kind]).includes(id));
                compare(id+":"+kind,actual,expected);
            }
            const expected=[];
            for (const [base,byHero] of Object.entries(pools.upgrades)) {
                for (const [hero,to] of Object.entries(byHero)) if (base===id || to===id) expected.push(hero);
            }
            const links=Array.from(modal.querySelectorAll(".entry-section")).find(section=>section.querySelector("h3").textContent===tr("特价升级对应英雄","Hero-specific offer upgrades"));
            compare(id+":upgrade",links ? Array.from(links.querySelectorAll("button[data-origin]"),b=>b.dataset.detail.split(":")[1]) : [],expected);
            if (modal.scrollWidth>modal.clientWidth+1) bad.push("item overflow "+id);
        }
        modal.close();return bad;
    },{pools,roster,ids:Object.keys(atlas.gear)});
    assert.deepEqual(issues,[]);
    const el=s=>page.locator(s);
    await el('#roster [data-hero=axe]').click();
    await el('.pool-link').click();
    await el('[data-poolkind=limited]').click();
    assert.equal(await el('.pool-upgrade').count(),2);
    await el('.pool-items [data-detail="gear:item_force_staff"]').click();
    await el('[data-expand=limited] summary').click();
    await el('[data-expand=limited] [data-detail="pool:axe"]').click();
    assert.equal(await el('[data-poolkind=limited]').getAttribute('aria-pressed'),'true');
    await el('[data-action=detail-back]').click();
    assert.equal(await el('[data-expand=limited][open]').count(),1);
    await page.evaluate(()=>appBack());
    assert.equal(await el('[data-poolkind=limited]').getAttribute('aria-pressed'),'true');
    await el('[data-action=close]').click();
    await el('#atlas-open').click();
    await el('[data-book=relic]').click();
    await el('#book-search').fill('巢居之瓮');
    const urn=el('#book-grid [data-detail="relic:item_dark_carnival_relic_nesting_urn"]');
    assert.equal(await urn.count(),1);
    await urn.click();
    const detail=await el('dialog').innerText();
    assert.match(detail,/85%/);
    if(lang==='zh') assert.match(detail,/游戏内名称 · 巢居之瓮/);
    else assert.doesNotMatch(detail,/巢居之瓮/);
    await el('[data-action=close]').click();
    await el('[data-book=gear]').click();
    await el('#book-search').fill(lang==='zh'?'长盾':'Pavise');
    await el('#book-grid [data-detail="gear:item_pavise"]').click();
    assert.match(await el('dialog').innerText(),lang==='zh'?/可以叠加/:/can stack/);
    await el('[data-action=close]').click();
    await el('#book-search').fill(lang==='zh'?'特价':'special offer');
    assert.equal(await el('#book-grid button').count(),pools.limited.length);
    await el('#book-search').fill(lang==='zh'?'莉娜':'Lina');
    assert.ok(await el('#book-grid [data-detail="gear:item_butterfly"]').count());
    await page.setViewportSize({width:320,height:640});
    await page.evaluate(()=>document.documentElement.style.fontSize="20px");
    await el('#book-grid [data-detail="gear:item_butterfly"]').click();
    assert.ok(await page.evaluate(()=>modal.scrollWidth<=modal.clientWidth+1));
    await page.close();
 }
 assert.deepEqual(error,[]);
 console.log("PASS both languages, 31 heroes, all 219 items, special upgrades, nested navigation, filters and small screens");
 }finally{await b.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)});
