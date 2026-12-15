"use strict";

const atlasTabs = {gear:tr("装备","Items"), augment:tr("强化","Augments"), relic:tr("纪念品","Souvenirs"), exchange:tr("局外强化","Upgrades")};
const poolNames = {hero_exclusive:tr("英雄专属","Hero exclusive"), shared_main:tr("共享主池","Shared pool"), universal_flex:tr("备选纪念品","Flex pool")};
const groupOrder = {
    gear:[tr("古董","Antiques"),tr("攻击装备","Attack"),tr("法术装备","Magic"),tr("防护装备","Defense"),tr("辅助装备","Support"),tr("移动装备","Movement"),tr("属性配件","Attributes"),tr("消耗与工具","Consumables & tools")],
    augment:[tr("英雄技能","Hero abilities"),tr("纪念品强化","Souvenir augments"),tr("物品镶孔","Item sockets"),tr("镶孔工具","Socket tools"),tr("邪异","Eldritch"),tr("奇遇强化","Encounters"),tr("塔罗配置","Tarot")],
    relic:Object.values(poolNames),exchange:[tr("交易所分支","Upgrade paths")]
};
const rarityNames = {common:tr("普通","Common"),uncommon:tr("罕见","Uncommon"),rare:tr("稀有","Rare"),epic:tr("史诗","Epic"),legendary:tr("传说","Legendary"),special:tr("特殊","Special"),eldritch:tr("邪异","Eldritch")};
const channelNames = {shop:tr("商店","Shop"),limited:tr("限时特惠","Limited offers"),book:tr("死灵书升级","Necronomicon upgrade"),event:tr("奇遇","Encounter")};
let atlas, bookOrigin, atlasTab="gear", atlasGroup="", atlasQuery="";
let detailTrail = [];

// Pool membership comes exclusively from Valve's packaged tables.
const gearTabs = {items:tr("常规","Regular"),antiques:tr("古董","Antiques"),limited:tr("特价","Specials")};
const gearLabels = {items:tr("常规池","Regular pool"),antiques:tr("古董池","Antique pool"),limited:tr("共享特价池","Shared specials")};
let gearPools;
const gearIndex = new Map();
function indexGearPools() {
    gearIndex.clear();
    for (const item of Object.values(atlas.gear)) {
        const row={items:[],antiques:[],limited:gearPools.limited.includes(item.id)};
        for (const hero of catalog.heroes) {
            for (const kind of ["items","antiques"]) {
                if (gearPools.heroes[hero.id][kind].includes(item.id)) row[kind].push(hero);
            }
        }
        const names=[...row.items,...row.antiques].map(h=>[h.name,h.en,h.zh,heroAliases[h.id]].join(" "));
        row.search=[...names,row.limited?"特价 特惠 限时 special limited offer":"",row.items.length?"常规 regular":""].join(" ");
        gearIndex.set(item.id,row);
    }
}
function gearPrice(item) {
    if (item.channel==="drop") return tr("活动特殊物品","Event only");
    const price=tr(`${item.cost} 金`,`${item.cost} gold`);
    const row=gearIndex.get(item.id);
    if (!row.limited) return price;
    return price+(row.items.length ? tr(" · 常规 / 特价"," · Regular / special") : tr(" · 特价池"," · Special offer"));
}
function guideGear(id,hint) {
    const row=gearIndex.get(id);
    const special=row.limited && !gearPools.heroes[currentHero.id].items.includes(id);
    return entryChip("gear",atlas.gear[id],special ? tr("特价池 · ","Special offer · ")+hint : hint);
}
function poolLink(hero) {
    const {items,antiques}=gearPools.heroes[hero.id];
    const totals=tr(`常规 ${items.length} · 古董 ${antiques.length} · 特价 ${gearPools.limited.length}`,
        `${items.length} regular · ${antiques.length} antiques · ${gearPools.limited.length} specials`);
    return `<button class="pool-link" data-detail="pool:${esc(hero.id)}"><b>${tr("装备池","Item pools")}</b><span>${totals}</span><i aria-hidden="true">›</i></button>`;
}
function poolDetail(hero,kind) {
    const pools={...gearPools.heroes[hero.id],limited:gearPools.limited};
    const tabs=Object.keys(gearTabs).map(k=>filterButton("poolkind",k,gearTabs[k]+" "+pools[k].length,k===kind)).join("");
    const special=kind==="limited";
    const note=special ? tr("全英雄共享的限时特价候选。下方单列该英雄的特价升级。","Shared limited-time offers for all heroes. Hero-specific upgrades are listed separately.") :
        kind==="items" ? tr("该英雄的常规装备。合成配件不单独计入。","This hero’s regular items. Recipe components are not counted separately.") :
        tr("该英雄的古董候选，独立于常规装备。","Antiques available to this hero, listed separately from regular items.");
    const cards=pools[kind].map(id=>atlas.gear[id]).sort((a,b)=>a.cost-b.cost).map(item=>
        entryChip("gear",item,tr(`${item.cost} 金`,`${item.cost} gold`))).join("");
    const upgrades=special ? Object.entries(gearPools.upgrades).filter(([,map])=>map[hero.id]).map(([id,map])=>
        `<div class="pool-upgrade">${entryChip("gear",atlas.gear[id])}<span>→</span>${entryChip("gear",atlas.gear[map[hero.id]])}</div>`).join("") : "";
    return `<div class="pool-tabs" role="group" aria-label="${tr("装备来源","Item sources")}">${tabs}</div>
        <p class="pool-note">${special&&!upgrades?tr("全英雄共享的限时特价候选。本英雄没有单独配置的特价升级。","All heroes share these offers. No special upgrade is listed for this hero."):note}</p>
        ${detailSection(tr("本英雄的特价升级","Special upgrades for this hero"),upgrades)}
        ${detailSection(gearLabels[kind],`<div class="recipe-grid pool-items">${cards}</div>`)}
        <p class="pool-note">${tr("来源 · Dota 2 客户端","Source · Dota 2 client")} ${gearPools.build}</p>`;
}
function poolPortraits(list,kind) {
    return `<div class="pool-portraits" data-origin="${kind}">${list.map(h=>
        `<button data-detail="pool:${esc(h.id)}" data-origin="${kind}"><img alt="" src="art/${esc(h.id)}.webp"><span>${esc(h.name)}</span></button>`).join("")}</div>`;
}
function gearHeroes(item) {
    const row=gearIndex.get(item.id);
    let html="";
    for (const kind of ["items","antiques","limited"]) {
        const list=kind==="limited" ? (row.limited ? catalog.heroes : []) : row[kind];
        if (!list.length) continue;
        const label=gearLabels[kind]+" · "+(kind==="limited"?tr("全英雄","All heroes")+" ":"")+list.length;
        const count=isEnglish ? 4 : 5;
        html+=`<h4 class="pool-caption">${esc(label)}</h4>`;
        if (list.length<=count*2) html+=poolPortraits(list,kind);
        else {
            html+=poolPortraits(list.slice(0,count),kind);
            const more=list.length-count;
            html+=`<details class="pool-more pool-fold" data-expand="${kind}"><summary>${tr(`其余 ${more} 位英雄`,`${more} more heroes`)}</summary>
                ${poolPortraits(list.slice(count),kind)}</details>`;
        }
    }
    if (!html) html=`<p class="entry-note">${tr("官方装备池未列出可直接刷到这件装备的英雄。","The client lists no heroes with this item as a direct roll.")}</p>`;
    const links=[];
    for (const [base,byHero] of Object.entries(gearPools.upgrades)) {
        for (const result of new Set(Object.values(byHero))) {
            if (item.id!==base && item.id!==result) continue;
            const list=catalog.heroes.filter(h=>byHero[h.id]===result);
            const other=item.id===base ? result : base;
            const hint=item.id===base ? tr("特价升级为","Upgrades to") : tr("特价升级自","Upgrades from");
            links.push(entryChip("gear",atlas.gear[other],hint)+poolPortraits(list,"limited"));
        }
    }
    return detailSection(tr("可刷到的英雄","Eligible heroes"),html)+detailSection(tr("特价升级对应英雄","Hero-specific offer upgrades"),links.join(""));
}

function atlasEntries(type) {
    if (type==="gear") return Object.values(atlas.gear);
    if (type==="augment") return catalog.items;
    if (type==="relic") return catalog.souvenirs;
    return atlas.exchange.map(b=>({...b,group:tr("交易所分支","Upgrade paths"),effect:b.summary}));
}
function lookup(type,id) {
    if (type==="pool") return heroes.get(id);
    if (type==="gear") return atlas.gear[id];
    if (type==="augment") return itemsById.get(id)?.item;
    if (type==="relic") return souvenirsById.get(id)?.item;
    return atlas.exchange.find(b=>b.id===id);
}
function entryGroup(type,item) {
    if (type==="relic") return poolNames[atlas.souvenirs[item.id].pool];
    return item.group;
}
function entryChip(type,item,hint="") {
    const group = item.group || tr("交易所","Exchange");
    return `<button type="button" class="entry-chip" data-detail="${esc(type+":"+item.id)}">
      ${icon({...item,group})}<span class="chip-copy"><b>${esc(item.name)}</b>${hint ? `<small>${esc(hint)}</small>` : ""}</span></button>`;
}
function showBook() {
    if (state.page!=="atlas") {
        loadToken++;
        bookOrigin={page:state.page,scroll:window.scrollY};
    }
    state.page="atlas";
    const originLabel={home:tr("英雄图鉴","Heroes"),guide:tr("出装指南","Build guide"),opening:tr("首件纪念品","First souvenir"),pick:tr("强化候选","Augment picks"),result:tr("本轮推荐","Round picks")};
    setPage(`${backButton(originLabel[bookOrigin?.page] || tr("返回","Back"),"leave-atlas")}${title(atlasTabs[atlasTab]+tr("图鉴"," guide"))}
        <div class="atlas-tabs" role="group" aria-label="${(isEnglish ? `Reference sections` : `图鉴分册`)}">
        ${Object.entries(atlasTabs).map(([id,label])=>filterButton("book",id,label,id===atlasTab)).join("")}</div>
        ${findInput("book-search",tr("搜索名称、效果或英雄","Search names, effects or heroes"),atlasQuery)}
        <div class="atlas-tools"><label for="book-group">${(isEnglish ? `Category` : `类别`)}</label><select id="book-group"></select><span id="book-count" class="count" aria-live="polite"></span></div>
        <div id="book-grid" class="book-grid"></div>`);
    const groupsInTab = groupOrder[atlasTab];
    if (!groupsInTab.includes(atlasGroup)) atlasGroup="";
    $("#book-group").innerHTML = `<option value="">${tr("全部类别","All categories")}</option>` + groupsInTab.map(g=>
        `<option value="${esc(g)}" ${g===atlasGroup?"selected":""}>${esc(g)}</option>`).join("");
    paintBook();
}
function paintBook() {
    const type=atlasTab;
    const list=atlasEntries(type).filter(item=>(!atlasGroup || entryGroup(type,item)===atlasGroup) &&
        matches(atlasQuery,item.name,item.en,item.search,item.effect,item.summary,item.ability,
            heroes.get(item.hero)?.name,heroes.get(item.hero)?.zh,type==="relic" ? relicSearchText(item) : type==="gear" ? gearIndex.get(item.id).search : "",item.group,(item.effects||[]).join(" "),(item.stats||[]).join(" "),(item.aliases||[]).join(" ")));
    $("#book-count").textContent=`${(isEnglish ? `${quantity(list.length,"entries")}` : `${list.length} 项`)}`;
    const sections = groupOrder[type].map(g=>{
        const entries=list.filter(item=>entryGroup(type,item)===g);
        if (!entries.length) return "";
        if (type==="gear") entries.sort((a,b)=>a.cost-b.cost || a.name.localeCompare(b.name,"zh-CN"));
        const heading=(!atlasGroup && type!=="exchange") ? `<h2 class="book-heading">${esc(g)} <small>${entries.length}</small></h2>` : "";
        return heading+entries.map(item=>entryChip(type,item,type==="gear" ? gearPrice(item) :
            type==="exchange" ? tr("8 步强化","8 upgrades") : heroHint(item,g))).join("");
    });
    $("#book-grid").innerHTML=sections.join("") || tr("<p class=\"empty\">没有匹配的条目。<button class=\"text-action\" data-action=\"clear-book\">清除筛选</button></p>","<p class=\"empty\">No results.<button class=\"text-action\" data-action=\"clear-book\">Clear filters</button></p>");
}
function heroHint(item,fallback) { return heroes.get(item.hero)?.name || fallback; }
function inRelicPool(item,hero) {
    const data=atlas.souvenirs[item.id];
    if (item.hero) return hero===item.hero;
    return data.mainHeroes.includes(hero) || data.flexHeroes.includes(hero);
}
function relicSearchText(item) {
    const data=atlas.souvenirs[item.id];
    const holders=Object.keys(replays.relicHeroes[item.id] || {});
    const names=catalog.heroes.filter(h=>inRelicPool(item,h.id) || holders.includes(h.id)).map(h=>h.name+" "+h.en);
    const terms=data.augmentIds.map(id=>itemsById.get(id)?.item.name);
    return [poolNames[data.pool],...names,...terms].join(" ");
}
function leaveBook() {
    const previous=bookOrigin || {page:"home",scroll:0};
    if (previous.page==="home" || !currentHero) home();
    else if (previous.page==="opening") opening();
    else if (previous.page==="pick") pick();
    else if (previous.page==="result") results();
    else guide();
    window.scrollTo(0,previous.scroll);
}
function detailSection(label,html) {
    return html ? `<section class="entry-section"><h3>${esc(label)}</h3>${html}</section>` : "";
}
function paragraphs(lines) { return lines.filter(Boolean).map(s=>`<p>${esc(s)}</p>`).join(""); }
function recipeBody(item) {
    if (item.channel==="drop") return tr("<p>活动特殊物品，无法在商店购买，没有合成配方。</p>","<p>Event only. This item cannot be bought or assembled.</p>");
    if (!item.recipes.length && gearIndex.get(item.id).limited) return paragraphs([tr("限时特价池可直接刷到，无需合成。","Available directly as a special offer. No recipe required.")]);
    if (!item.recipes.length && !gearIndex.get(item.id).items.length && !gearIndex.get(item.id).antiques.length) {
        return paragraphs([tr("物品表未列出合成配方。","No recipe is listed for this item.")]);
    }
    if (!item.recipes.length) return `<p>${(isEnglish ? `${esc(channelNames[item.channel] || tr("商店","Shop"))} · Obtain directly without a recipe.` : `${esc(channelNames[item.channel] || tr("商店","Shop"))}直接获取，无需合成。`)}</p>`;
    return item.recipes.map((r,i)=>{
        const parts=new Map();
        r.parts.forEach(k=>parts.set(k,(parts.get(k)||0)+1));
        const chips=[...parts].map(([k,n])=>{
            const cost=r.unitCosts?.[k] ?? atlas.gear[k].cost;
            return entryChip("gear",atlas.gear[k],n>1?`${(isEnglish ? `×${n} · ${cost} gold each` : `×${n} · 每件 ${cost} 金`)}`:`${(isEnglish ? `${cost} gold` : `${cost} 金`)}`);
        }).join("");
        const fee = r.fee==null ? tr("卷轴费用未收录","Recipe cost unknown") : r.fee ? `${(isEnglish ? `Recipe · ${r.fee} gold` : `卷轴 ${r.fee} 金`)}` : tr("无需卷轴费","No recipe fee");
        const sum = r.fee==null ? null : r.parts.reduce((n,k)=>n+(r.unitCosts?.[k] ?? atlas.gear[k].cost),r.fee);
        const total = sum!=null && r.total!=null && sum!==r.total ? `${(isEnglish ? `Components and recipe · ${sum} gold. Listed price · ${r.total} gold` : `材料与卷轴合计 ${sum} 金 · 物品表标价 ${r.total} 金`)}` :
            r.total!=null ? `${(isEnglish ? `Total · ${r.total} gold` : `总价 ${r.total} 金`)}` : "";
        return `<div class="recipe"><div class="recipe-head"><b>${item.recipes.length>1?tr("路线 ","Recipe ")+(i+1):tr("所需材料","Components")}</b>
          <span>${esc(r.source)}</span></div><div class="recipe-grid">${chips}</div>
          <p class="recipe-price">${esc(fee)}${total?` · ${esc(total)}`:""}</p></div>`;
    }).join("");
}
function gearDetail(item) {
    const stats=item.stats.map(s=>`<li>${esc(s)}</li>`).join("");
    const next=Object.values(atlas.gear).filter(e=>e.recipes.some(r=>r.parts.includes(item.id)));
    const change = shopChange[item.id] || next.map(v=>shopChange[v.id]).find(Boolean);
    return patchDetail(item.id)+(change ? detailSection(tr("12 月 12 日物品池调整","Dec 12 item pool changes"),paragraphs([change])) : "")+
        detailSection(tr("装备效果","Item effects"),paragraphs(item.effects.length||stats?item.effects:[tr("现有资料未列出这件物品在迷乱奇境中的具体效果。","The available data does not specify this item’s effect in Midway of Madness.")])+(stats?`<ul class="gear-stats">${stats}</ul>`:""))+
        gearHeroes(item)+
        detailSection(tr("合成方法","How to build"),recipeBody(item))+
        detailSection(tr("可合成为","Builds into"),next.length?`<div class="recipe-grid">${next.map(v=>entryChip("gear",v)).join("")}</div>`:"");
}
function augmentDetail(item) {
    const extra=atlas.augments[item.id] || {};
    const target=item.target && souvenirsById.get(item.target)?.item;
    const context=[heroes.get(item.hero)?.name,item.ability,extra.source,rarityNames[extra.rarity]].filter(Boolean).join(" · ");
    const levels=(extra.levels||[]).map((v,i)=>`<li><span>${(isEnglish ? `Level ${i+1}` : `${i+1} 级`)}</span><b>${esc(v)}</b></li>`).join("");
    return paragraphs([context])+detailSection(tr("强化效果","Augment effects"),paragraphs([item.effect]))+
        patchDetail(item.target || item.id)+
        (item.target?.endsWith("_colosseum") ? detailSection(tr("12 月 12 日更新","Dec 12 update"),paragraphs([heroChanges.mars[2]])) : "")+
        (item.target?.endsWith("_aggrons_lucky_tibia") ? detailSection(tr("12 月 12 日更新","Dec 12 update"),paragraphs([refreshChange])) : "")+
        detailSection(tr("各级数值","Values by level"),levels?`<ol class="level-list">${levels}</ol>`:"")+
        detailSection(tr("适用纪念品","Applies to"),target?entryChip("relic",target):"");
}
function relicDetail(item) {
    const build = replays.latest.relics.includes(item.id) ? replays.latest.build : replays.heroUpdates?.[item.hero]?.build ?? 7030;
    const extra=atlas.souvenirs[item.id];
    const terms=extra.augmentIds.map(id=>itemsById.get(id).item);
    const named=ids=>ids.map(id=>heroes.get(id).name).join(tr("、",", "));
    const groups=item.hero ? paragraphs([`${(isEnglish ? `Exclusive to ${named([item.hero])}` : `专属英雄 · ${named([item.hero])}`)}`]) :
        paragraphs([!extra.mainHeroes.length && !extra.flexHeroes.length ? tr("当前配置未列出固定英雄池，实拿情况见下方录像记录。","No fixed hero pool is listed. See observed holders below.") : "",
            extra.mainHeroes.length ? tr("主池英雄 · ","Main pool · ")+named(extra.mainHeroes) : ""])+
        (extra.flexHeroes.length ? `<details class="pool-more"><summary>${(isEnglish ? `Flex pool · ${quantity(extra.flexHeroes.length,"heroes")}` : `备选池收录的 ${extra.flexHeroes.length} 位英雄`)}</summary>${paragraphs([named(extra.flexHeroes)])}</details>` : "");
    const holders=Object.entries(replays.relicHeroes[item.id] || {});
    const counts=rows=>rows.map(([hero,n])=>`${(isEnglish ? `${heroes.get(hero).name} · ${quantity(n,"runs")}${n<lowSample?tr("（低样本）"," (small sample)"):""}` : `${heroes.get(hero).name} ${n} 局${n<lowSample?tr("（低样本）"," (small sample)"):""}`)}`).join(tr("、",", "));
    const observed=holders.length ? paragraphs([counts(holders.slice(0,3))])+
        (holders.length>3 ? `<details class="pool-more"><summary>${(isEnglish ? `${holders.length-3} more heroes` : `其余 ${holders.length-3} 位英雄`)}</summary>${paragraphs([counts(holders.slice(3))])}</details>` : "") :
        paragraphs([tr("当前录像还没有这件纪念品的实拿记录。","No recorded holders yet.")]);
    const purchases=replays.relicPurchases[item.id];
    const bought=purchases?.terms.map(([i,n])=>{
        const a=itemsById.get(replays.augmentIds[i]).item;
        const prefix=a.hero ? heroes.get(a.hero).name+" · " : "";
        return entryChip("augment",a,`${(isEnglish ? `${prefix}Bought in ${n}/${quantity(purchases.openings,"runs")}${n<lowSample?tr(" · 低样本"," · Small sample"):""}` : `${prefix}${n}/${purchases.openings} 局买入${n<lowSample?tr(" · 低样本"," · Small sample"):""}`)}`);
    }).join("");
    return detailSection(tr("纪念品效果","Souvenir effects"),paragraphs([extra.description || item.effect,extra.cooldown!=null?`${(isEnglish ? `Cooldown · ${extra.cooldown} s` : `冷却时间 · ${extra.cooldown} 秒`)}`:""]))+
      patchDetail(item.id)+
      (item.id.endsWith("_colosseum") ? detailSection(tr("12 月 12 日更新","Dec 12 update"),paragraphs(heroChanges.mars.slice(1))) : "")+
      (item.id.endsWith("_aggrons_lucky_tibia") ? detailSection(tr("12 月 12 日更新","Dec 12 update"),paragraphs([refreshChange])) : "")+
      (item.id.endsWith("_deadeye_flintlocks") ? detailSection(tr("12 月 14 日更新 · 7031","Dec 14 update · 7031"),paragraphs([recentChanges.muerta[1]])) : "")+
      detailSection(tr("哪些英雄能拿","Eligible heroes"),groups)+
      detailSection(tr("专属强化词条","Exclusive augments"),terms.length?`<div class="related-items">${terms.map(a=>entryChip("augment",a,a.effect)).join("")}</div>`:paragraphs([tr("当前图鉴未收录这件纪念品的专属强化。","No exclusive augments listed for this souvenir.")]))+
      detailSection(tr("实战中拿过的英雄","Observed holders"),`<p class="entry-note">${tr(`${build} 更新后，全部难度。按首件实拿或结算持有计数，同一英雄每局只计一次。`,`All difficulties since ${build}. Counts an opening pick or a copy held at the end, once per hero per run.`)}</p>`+observed)+
      detailSection(tr("拿作首件后常买的强化","Common augments after this opener"),bought ? `<p class="entry-note">${(isEnglish ? `Ranked by purchases after this opening pick in ${quantity(purchases.openings,"runs")}.` : `按拿到首件后买入该词条的局数排列，合计 ${purchases.openings} 局首件样本。`)}</p>${bought}` :
        paragraphs([tr("当前录像还没有可核实的后续买入记录。","No verified purchases after this pick yet.")]));
}
function renderDetail() {
    const {type,id,kind}=detailTrail[detailTrail.length-1];
    const item=lookup(type,id);
    let body;
    if (type==="pool") body=poolDetail(item,kind);
    else if (type==="gear") body=gearDetail(item);
    else if (type==="augment") body=augmentDetail(item);
    else if (type==="relic") body=relicDetail(item);
    else body=paragraphs([item.summary]) + detailSection(tr("分支加点","Upgrade order"),`<ol class="exchange-steps">${item.stepSummary.map(s=>
        `<li><b>${esc(s.gain)}</b><small>${(isEnglish ? `${quantity(s.cost,"pts")}` : `${s.cost} 点`)}</small></li>`).join("")}</ol>`);
    const sub=type==="pool" ? tr("英雄装备池","Hero item pools") :
        type==="gear" ? (item.channel==="drop" ? gearPrice(item) : item.group+" · "+gearPrice(item)) :
        type==="exchange" ? tr("奇异交易所","Curio Exchange") : heroHint(item,entryGroup(type,item));
    modal.classList.add("entry-dialog");
    modal.innerHTML=`<div class="entry-head">${type==="pool"?`<img class="pool-head" alt="" src="art/${esc(id)}.webp">`:icon({...item,group:item.group||tr("交易所","Exchange")})}
        <div><span>${esc(sub)}</span><h2 id="dialog-title" tabindex="-1">${esc(item.name)}</h2></div>
        <button data-action="close" class="close" aria-label="${(isEnglish ? `Close details` : `关闭详情`)}">×</button></div>
        ${detailTrail.length>1?backButton(tr("上一级","Back"),"detail-back"):""}${body}`;
    for (const selector of detailTrail[detailTrail.length-1].expanded || []) {
        const fold=modal.querySelector('[data-expand="'+selector+'"]');
        if (fold) fold.open=true;
    }
    if (!modal.open) modal.showModal();
    modal.scrollTop=0;
    $("#dialog-title").focus({preventScroll:true});
}
function openDetail(ref,kind="items") {
    const [type,id]=ref.split(":");
    if (!lookup(type,id)) return;
    const parent=detailTrail[detailTrail.length-1];
    if (parent && modal.open) {
        parent.expanded=Array.from(modal.querySelectorAll("[data-expand][open]")).map(el=>el.dataset.expand);
        parent.scroll=modal.scrollTop;parent.child=ref;parent.origin=type==="pool"?kind:"";
        parent.focusIndex=Array.from(modal.querySelectorAll("button")).indexOf(document.activeElement);
    } else detailTrail=[];
    detailTrail.push({type,id,kind});
    renderDetail();
}
function detailBack() {
    if (detailTrail.length<=1) { modal.close(); return; }
    detailTrail.pop();renderDetail();
    const parent=detailTrail[detailTrail.length-1];
    const previous=modal.querySelectorAll("button")[parent.focusIndex];
    const child=previous?.dataset.detail===parent.child ? previous :
        Array.from(modal.querySelectorAll("[data-detail]")).find(el=>el.dataset.detail===parent.child && (!parent.origin || el.dataset.origin===parent.origin));
    child?.focus({preventScroll:true});
    modal.scrollTop=parent.scroll || 0;
}
modal.addEventListener("close",()=>{detailTrail=[];modal.classList.remove("entry-dialog");});
modal.addEventListener("cancel",event=>{
    if (detailTrail.length>1) {event.preventDefault();detailBack();}
});
document.addEventListener("input",e=>{if(e.target.id==="book-search"){atlasQuery=e.target.value;paintBook();}});
document.addEventListener("change",e=>{if(e.target.id==="book-group"){atlasGroup=e.target.value;paintBook();}});
