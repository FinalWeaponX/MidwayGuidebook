"use strict";
const $ = selector => document.querySelector(selector);
const main = $("#main"), dock = $("#dock"), modal = $("#dialog");
const key = "midway-pocket-v1";
const attributes = {str:tr("力量","Strength"), agi:tr("敏捷","Agility"), int:tr("智力","Intelligence"), universal:tr("全才","Universal")};
const heroAliases = {muerta:"奶绿 神枪手燧发枪 神射手燧发枪", mars:"马尔斯 战神 斗兽场 热血竞技场", kunkka:"船长 船轮", gyrocopter:"飞机 僚机", lina:"火女 龙翼"};
const groups = {all:tr("全部","All"), relic:tr("纪念品强化","Souvenir augments"), skill:tr("英雄技能","Hero abilities"), general:tr("通用强化","General augments")};
const defaultDraft = () => ({difficulty:"puppet_king", stage:"early", souvenir:"", ids:[]});
const stages = {early:tr("第 1–5 轮买入","Bought in rounds 1–5"), mid:tr("第 6–10 轮买入","Bought in rounds 6–10"), late:tr("第 11 轮起买入","Bought in round 11 or later"), bought:tr("整局买入","All purchases"), final:tr("终局装备","Final inventory")};
const lowSample = 30;
let catalog, replays, buildNames, playstyles, heroes, itemsById, souvenirsById, ratings, activeProfile, currentHero;
let communityBuilds, communityGear;
let difficultyOptions, souvenirKeys, augmentKeys;
let openingRows = [], augmentRows = [];
let homeFilter = "", homeQuery = "", group = "all", itemQuery = "", souvenirQuery = "";
let state = {page:"home", last:"", drafts:{}};
let loadToken = 0;
try {
    const stored = JSON.parse(localStorage.getItem(key));
    if (stored && typeof stored.drafts === "object" && stored.drafts) state = stored;
} catch { /* Start a fresh draft if storage is unavailable. */ }

function save() {
    try { localStorage.setItem(key, JSON.stringify(state)); } catch { /* Keep the current session usable. */ }
}
function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, x => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
}
async function read(path) {
    const response = await fetch(path);
    if (!response.ok) throw new Error(path);
    return response.json();
}
function title(text) { return `<h1 tabindex="-1">${esc(text)}</h1>`; }
function setPage(content, footer = "", focus = true) {
    main.innerHTML = content;
    dock.innerHTML = footer ? `<div class="dock-inner">${footer}</div>` : "";
    main.classList.toggle("with-dock", !!footer);
    window.scrollTo(0,0);
    if (focus) main.querySelector("h1")?.focus({preventScroll:true});
}
function say(text) { $("#announce").textContent = text; }
function findInput(id, label, value) {
    return `<label class="finder"><span class="glass" aria-hidden="true"></span><input id="${id}" type="search" autocomplete="off" aria-label="${label}" placeholder="${label}" value="${esc(value)}"></label>`;
}
function filterButton(action, value, label, selected) {
    return `<button class="filter" data-${action}="${esc(value)}" aria-pressed="${selected}"><span>${esc(label)}</span></button>`;
}
function backButton(label, action) {
    return `<button class="back" data-action="${action}"><span aria-hidden="true">←</span>${label}</button>`;
}
function icon(item) {
    return item.icon ? `<img class="item-icon" src="${esc(item.icon)}" alt="" loading="lazy">` :
        `<span class="item-icon" aria-hidden="true">${esc((item.channel==="drop"?item.name:item.group).slice(0,1))}</span>`;
}
function matches(query, ...fields) {
    const words = query.trim().toLocaleLowerCase().split(/\s+/);
    const haystack = fields.filter(Boolean).join(" ").toLocaleLowerCase();
    return words.every(word => haystack.includes(word));
}
function home(focus = true) {
    loadToken++;
    state.page = "home";
    save();
    const featured = heroes.get(state.last) || heroes.get("lina");
    setPage(`${title(tr("选择英雄","Choose a hero"))}
      <button class="feature" data-hero="${esc(featured.id)}" aria-label="${(isEnglish ? `Choose ${esc(featured.name)}` : `选择${esc(featured.name)}`)}">
        <img class="feature-art" src="art/${esc(featured.id)}.webp" alt="">
        <span class="feature-copy"><small>${state.last ? tr("最近使用","Last played") : tr("初始英雄","Starter hero")}</small>
        <strong>${esc(featured.name)}</strong><span class="role">${esc(featured.role)}</span>
        <span class="feature-action">${(isEnglish ? `View builds` : `看出装`)} <span aria-hidden="true">→</span></span></span>
      </button>
      <div class="section-title"><div><h2>${(isEnglish ? `Heroes` : `英雄图鉴`)}</h2><span class="count" id="hero-count" aria-live="polite"></span></div>
        <nav class="book-shortcuts" aria-label="${(isEnglish ? `Other guides` : `其他图鉴`)}"><button data-book="gear">${(isEnglish ? `Items` : `装备图鉴`)}</button><button data-book="relic">${(isEnglish ? `Souvenirs` : `纪念品图鉴`)}</button></nav></div>
      ${findInput("hero-search",tr("搜索英雄中文名或英文名","Search heroes in English or Chinese"),homeQuery)}
      <div class="filters" id="attrs" role="group" aria-label="${(isEnglish ? `Hero attribute` : `英雄属性`)}"></div>
      <div id="roster" class="roster"></div>`, "", focus);
    paintRoster();
}
function paintRoster() {
    $("#attrs").innerHTML = [["",tr("全部","All")],...Object.entries(attributes)]
        .map(([value,label]) => filterButton("attr",value,label,homeFilter === value)).join("");
    const roster = catalog.heroes.filter(h => (!homeFilter || h.attr === homeFilter)
        && matches(homeQuery,h.name,h.en,h.zh,h.id,heroAliases[h.id] || "")).sort((a,b) => Number(b.starter)-Number(a.starter));
    $("#hero-count").textContent = `${(isEnglish ? `${quantity(roster.length,"heroes")}` : `${roster.length} 位英雄`)}`;
    const grid = $("#roster");
    grid.classList.toggle("roster", !!roster.length);
    grid.innerHTML = roster.map(h => `<button class="hero-tile" data-hero="${esc(h.id)}">
        <img src="art/${esc(h.id)}.webp" loading="lazy" alt=""><strong>${esc(h.name)}</strong></button>`).join("")
        || `<div class="empty">${tr("没有匹配的英雄","No heroes found")}<button class="text-action" data-action="clear-home">${tr("清除筛选","Clear filters")}</button></div>`;
}
function draft() { return state.drafts[currentHero.id]; }
// Rank by the lower limit of a two-sided 95% Wilson interval within each sample-size group.
function measured(item, counts = [0,0]) {
    const [wins, n] = counts;
    const rate = n ? wins/n : 0;
    const z = 1.959963984540054, z2 = z*z;
    const lower = wins ? (wins + z2/2 - z*Math.sqrt(wins*(1-rate) + z2/4))/(n+z2) : 0;
    return {item,wins,n,rate,lower};
}
function compareRows(a,b) {
    return Number(b.n>=lowSample)-Number(a.n>=lowSample) || b.lower-a.lower || b.n-a.n;
}
function ranked(rows) {
    rows.sort(compareRows);
    rows.forEach((row,i)=>{
        row.rank = i && !compareRows(rows[i-1],row) ? rows[i-1].rank : i+1;
        row.tied = row.n && ((i>0 && !compareRows(rows[i-1],row)) ||
            (i+1<rows.length && !compareRows(rows[i+1],row)));
    });
    return rows;
}
function normalizeDraft() {
    const d = draft();
    const legacyHigh = catalog.difficulties.slice(5).some(x=>x.id===d.difficulty) ||
        (/^tier-\d+$/.test(d.difficulty) && Number(d.difficulty.slice(5))>=5);
    const diff = difficultyOptions.find(x=>legacyHigh ? x.tier===5 : x.id===d.difficulty) || difficultyOptions[0];
    d.difficulty = diff.id;
    if (!Object.prototype.hasOwnProperty.call(stages,d.stage)) d.stage = "early";
    const cohorts = ratings[diff.tier] || {};
    const eligible = item => !item.hero || item.hero === currentHero.id;
    openingRows = ranked(catalog.souvenirs.filter(item=>replays.patch7033.removed[currentHero.id]!==item.id &&
        (inRelicPool(item,currentHero.id) || cohorts[souvenirKeys.get(item.id)]))
        .map(item=>measured(item,cohorts[souvenirKeys.get(item.id)]?.opening)));
    if (!openingRows.some(row=>row.item.id===d.souvenir)) d.souvenir="";
    activeProfile = d.souvenir ? cohorts[souvenirKeys.get(d.souvenir)] || {} : null;
    const stats = activeProfile?.[d.stage] || {};
    augmentRows = activeProfile ? ranked(catalog.items.filter(item=>
        (!item.target || item.target === d.souvenir) && (stats[augmentKeys.get(item.id)] ||
        (eligible(item) && (diff.tier>=3 || !item.eldritch))))
        .map(item=>measured(item,stats[augmentKeys.get(item.id)]))) : [];
    const available = new Set(augmentRows.map(row=>row.item.id));
    d.ids = [...new Set(Array.isArray(d.ids) ? d.ids : [])].filter(id=>available.has(id)).slice(0,3);
}
async function openHero(id) {
    const token = ++loadToken;
    const hero = heroes.get(id);
    if (!hero) return home();
    try {
        const next = await read(`profiles/${hero.id}.json`);
        if (token !== loadToken) return;
        currentHero = hero;
        if (isEnglish) translateProfile(id,next);
        ratings = next;
        state.last = id;
        if (!state.drafts[id] || typeof state.drafts[id] !== "object") state.drafts[id] = defaultDraft();
        normalizeDraft();
        group = "all"; itemQuery = ""; souvenirQuery = "";
        guide();
    } catch {
        if (token === loadToken) setPage(`${title(tr("图鉴未能打开","Couldn’t open this hero"))}<p class="prompt">${(isEnglish ? `Reload this hero’s offline guide.` : `请重新载入这位英雄的本地图鉴。`)}</p><button class="primary" data-hero="${esc(id)}">${(isEnglish ? `Retry` : `重新载入`)}</button> ${backButton(tr("选择其他英雄","Choose another hero"),"home")}`);
    }
}
function heroBuild() {
    return replays.heroUpdates?.[currentHero.id]?.build ?? 7030;
}
function replayPeriod(tier) {
    const n=replays.latest.byHero[currentHero.id]?.[tier] || 0;
    return n ? tr(`含 ${replays.latest.build} 起 ${n} 局${n<lowSample?"（低样本）":""}`,`Includes ${quantity(n,"runs")} since ${replays.latest.build}${n<lowSample?" (small sample)":""}`)
        : tr(`${replays.latest.build} 后暂无录像`,`No runs since ${replays.latest.build}`);
}
function souvenirWindow(relic, term) {
    return [replays.latest, replays.patch7038, replays.patch7035, replays.patch7033].find(p=>p.relics.includes(relic) || p.terms.includes(term));
}
function scopeForPick(item) {
    const relic=item.target || (item.kind ? draft().souvenir : item.id);
    return souvenirWindow(relic,augmentKeys.get(item.id))?.build ?? heroBuild();
}
function sampleScope(row) {
    const since=scopeForPick(row.item);
    return since>heroBuild() ? tr(`${since} 起 · `,`Since ${since} · `) : "";
}
function heroStrip() {
    const d = draft();
    const diff = difficultyOptions.find(x=>x.id===d.difficulty);
    const selected = state.page !== "opening" && souvenirsById.get(d.souvenir)?.item;
    return `<div class="hero-strip"><img src="art/${esc(currentHero.id)}.webp" alt="">
        <div class="identity"><strong>${esc(currentHero.name)}</strong><span class="quiet">${esc(diff.label)} · ${selected ? tr(`${scopeForPick(selected)} 起`,`Since ${scopeForPick(selected)}`) : tr("按纪念品分期","By souvenir")}</span>
        ${selected ? `<span class="held">${(isEnglish ? `First pick · ${esc(selected.name)}` : `首件 · ${esc(selected.name)}`)}</span>` : ""}</div>
        <button class="settings" data-action="settings">${(isEnglish ? `Difficulty` : `切换难度`)}</button></div>`;
}
function rankText(row) {
    if (!row.n) return tr("暂无样本","No data");
    return `${(isEnglish ? `${row.tied ? tr("并列","Tied ") : ""}#${row.rank}` : `${row.tied ? tr("并列","Tied ") : ""}第 ${row.rank} 位`)}`;
}
function sampleLabel(row) {
    return row.n && row.n<lowSample ? tr(" <span class=\"low-sample\">低样本</span>"," <span class=\"low-sample\">Small sample</span>") : '';
}
function percentage(row) { return row.n ? (100*row.rate).toFixed(1) + "%" : "—"; }
function sampleText(row) { return row.n ? `${(isEnglish ? `${quantity(row.n,"runs")} · ${quantity(row.wins,"wins")}` : `${row.n} 局 · ${row.wins} 局通关`)}` : tr("0 局","0 runs"); }
function statsLine(row) { return `<span class="why">${sampleScope(row)}${sampleText(row)}${sampleLabel(row)}</span>`; }
function buildCard(route, position) {
    const core = route.equipment.map((id,i)=>guideGear(id,route.ordered ? (i?tr("再补","Then build"):tr("先出","Build first")) : buildNames.notes[id] || tr("核心搭配","Core pairing"))).join("");
    const optional = route.optional.map(([id,n])=>guideGear(id,`${(isEnglish ? `${n}/${quantity(route.n,"runs")}${n<lowSample?tr(" · 低样本"," · Small sample"):""}` : `${n}/${route.n} 局搭配${n<lowSample?tr(" · 低样本"," · Small sample"):""}`)}`)).join("");
    const relic = route.relic && souvenirsById.get(replays.souvenirIds[route.relic[0]])?.item;
    const souvenirs = [[route.relic,tr("首件优先","First choice")],[route.reserve,tr("首件备选","Alternative opener")],[route.follow,tr("后续搭配","Follow-up")]].filter(([v])=>v)
      .map(([[index,n],label])=>entryChip("relic",souvenirsById.get(replays.souvenirIds[index]).item,`${(isEnglish ? `${label} · ${quantity(n,"runs")}${n<lowSample?tr(" · 低样本"," · Small sample"):""}` : `${label} · ${n} 局${n<lowSample?tr(" · 低样本"," · Small sample"):""}`)}`)).join("");
    const skill = buildNames.skills[currentHero.id]?.[route.focus];
    const relicEffect = relic?.effect.split(tr("。","."))[0];
    const tip = relicEffect?.includes(route.focus) && relicEffect.length<=72 ?
        `${(isEnglish ? `With ${relic.name}, ${relicEffect}` : `带「${relic.name}」时，${relicEffect}`)}` : skill;
    const summary = tip ? `<p class="build-intro">${(isEnglish ? `${esc(tip)}.` : `${esc(tip)}。`)}</p>` : "";
    const terms = route.terms.map((t,i)=>{
        const item = itemsById.get(replays.augmentIds[t.i]).item;
        const label = i ? tr("次选","Secondary") : t.level>=2 ? tr("主叠","Stack first") : tr("先拿","Take first");
        return entryChip("augment",item,t.level>=2 ? `${(isEnglish ? `${label} · Usually level ${t.level}` : `${label} · 常见 ${t.level} 级`)}` : label);
    }).join("");
    const linked=[route.relic,route.reserve,route.follow].filter(Boolean).map(([i])=>{
        const item=souvenirsById.get(replays.souvenirIds[i]).item;
        const linkedTerms=atlas.souvenirs[item.id].augmentIds.map(id=>{
            const a=itemsById.get(id).item;
            return entryChip("augment",a,a.effect);
        }).join("");
        return linkedTerms?`<div><dt>${(isEnglish ? `With ${esc(item.name)}, look for` : `拿到${esc(item.name)}后优先看`)}</dt><dd>${linkedTerms}</dd></div>`:"";
    }).join("");
    return `<article class="build-card"><header><h2>${(isEnglish ? `${esc(route.focus)} · ${esc(route.family)}` : `${esc(route.focus)}${esc(route.family)}流`)}</h2>
      ${position === 0 && route.n>=lowSample ? tr("<span class=\"build-most\">最常见</span>","<span class=\"build-most\">Most common</span>") : ""}</header>
      ${summary}<dl class="loadout">
      <div><dt>${(isEnglish ? `Core items` : `核心装备`)}</dt><dd>${core}</dd></div>
      <div><dt>${(isEnglish ? `Optional items` : `可选装备`)}</dt><dd>${optional || tr("<small>当前样本没有记录其他成装。</small>","<small>No other completed items recorded.</small>")}</dd></div>
      <div><dt>${(isEnglish ? `Souvenirs` : `纪念品`)}</dt><dd>${souvenirs || tr("<small>缺少首件记录。</small>","<small>No first pick recorded.</small>")}</dd></div>
      ${linked}<div><dt>${(isEnglish ? `Main ability augments` : `主修技能词条`)}</dt><dd>${terms}</dd></div></dl>
      <p class="build-stats">${(isEnglish ? `${quantity(route.n,"builds")} · ${quantity(route.wins,"wins")} (${(100*route.wins/route.n).toFixed(1)}%)${sampleLabel(route)}` : `${route.n} 局成型 · ${route.wins} 局通关（${(100*route.wins/route.n).toFixed(1)}%）${sampleLabel(route)}`)}</p></article>`;
}
function termRank(data, rank) {
    if (!data?.fields?.length || rank<1 || rank>4) return "";
    const values=data.fields.filter(f=>Number(f.values[rank-1])!==0).map(f=>{
        const value=f.values[rank-1];
        const sign=f.reduction?"−":Number(value)>0?"+":"";
        if (f.base!=null) {
            const deltaUnit=f.unit==="%" ? tr(" 个百分点"," percentage points") : f.unit;
            return `${(isEnglish ? `${f.name} ${f.base+Number(value)}${f.unit} (+${value}${deltaUnit})` : `${f.name} ${f.base+Number(value)}${f.unit}（+${value}${deltaUnit}）`)}`;
        }
        return f.name+" "+sign+value+f.unit;
    });
    return values.length ? `<div class="term-rank"><b>${(isEnglish ? `Level ${rank}` : `${rank} 级`)}</b><span>${esc(values.join(tr("、",", ")))}</span></div>` : "";
}
function coreTerm(affix, observation) {
    const data=atlas.augments[affix.id];
    const ranks=[...new Set([data.firstLevel,4])];
    const effects=ranks.map(rank=>termRank(data,rank)).join("");
    const observed=observation?.n===1 && currentHero.id==="muerta"
        ? tr(`仅 1 局镶入 · 本局 ${observation.copies} 条，最高 ${observation.level} 级 · 低样本`,`Used in one run · ${quantity(observation.copies,"copies")}, up to level ${observation.level} · Small sample`)
        : observation ? `${(isEnglish ? `Used in ${quantity(observation.n,"runs")} · Typically ${quantity(observation.copies,"copies")}, highest level ${observation.level}${observation.n<lowSample?tr(" · 低样本"," · Small sample"):""}` : `${observation.n} 局镶入 · 常见 ${observation.copies} 条，最高一条通常 ${observation.level} 级${observation.n<lowSample?tr(" · 低样本"," · Small sample"):""}`)}` : tr("本难度暂无生效镶孔记录","No active sockets at this difficulty");
    return `<div class="core-term">${entryChip("augment",affix)}${effects}<small>${esc(observed)}</small></div>`;
}
function mechanismCard({item,plan,stats}, variants=[], references=[]) {
    const n=stats?.n || 0;
    const ids=atlas.souvenirs[item.id].augmentIds;
    const terms=ids.map(id=>({item:itemsById.get(id).item, seen:stats?.terms[augmentKeys.get(id)]}))
        .sort((a,b)=>(b.seen?.n||0)-(a.seen?.n||0));
    const gear=(rows=[])=>rows.map(([id,count])=>guideGear(id,`${(isEnglish ? `${count}/${quantity(n,"runs")}` : `${count}/${n} 局搭配`)}`)).join("");
    const other=(stats?.companions || []).map(([i,count])=>entryChip("relic",souvenirsById.get(replays.souvenirIds[i]).item,`${(isEnglish ? `Held together in ${count}/${quantity(n,"runs")}` : `${count}/${n} 局同持`)}`)).join("");
    const support=(stats?.support || []).map(([i,count])=>entryChip("augment",itemsById.get(replays.augmentIds[i]).item,`${(isEnglish ? `Used together in ${count}/${quantity(n,"runs")}` : `${count}/${n} 局同带`)}`)).join("");
    const equipment=gear(stats?.core) || [...new Set(references.flatMap(p=>p.gear))]
        .map(id=>guideGear(id,tr("参考搭配 · 待验证","Suggested · Awaiting data"))).join("");
    const optional=gear(stats?.optional);
    const loadout=[[tr("核心装备","Core items"),equipment],[tr("可选装备","Optional items"),optional],[tr("搭配纪念品","Paired souvenirs"),other],[tr("辅助技能词条","Supporting augments"),support]]
        .filter(([,html])=>html).map(([label,html])=>`<div><dt>${label}</dt><dd>${html}</dd></div>`).join("");
    const statsText=n ? `${(isEnglish ? `${quantity(n,"builds")} · ${quantity(stats.wins,"wins")} (${(100*stats.wins/n).toFixed(1)}%)` : `${n} 局成型 · ${stats.wins} 局通关（${(100*stats.wins/n).toFixed(1)}%）`)}` :
        stats?.held ? `${(isEnglish ? `Held at the end of ${quantity(stats.held,"runs")}. None had an active matching augment.` : `${stats.held} 局终局持有，暂无同时镶入生效专属词条的记录。`)}` : tr("本难度暂无终局持有记录。","No final inventory records at this difficulty.");
    return `<article class="build-card mechanism-card" id="route-${esc(item.id)}">
      <header><h2 tabindex="-1">${esc(plan.title)}</h2>
      ${entryChip("relic",item,tr("核心纪念品","Core souvenir"))}</header>
      <p class="build-intro">${esc(plan.play)}</p>
      ${variants.length?`<div class="variant-links"><span>${(isEnglish ? `Item builds` : `玩家出装`)}</span>${variants.map(p=>`<button data-route="${esc(p.id)}">${esc(p.gear.map(id=>atlas.gear[id].name).join(tr("＋"," + ")))} ↑</button>`).join("")}</div>`:""}
      <section class="core-terms"><h3>${(isEnglish ? `Prioritize these augments` : `优先拿的专属强化`)}</h3>${terms.map(v=>coreTerm(v.item,v.seen)).join("")}</section>
      ${loadout?`<dl class="loadout">${loadout}</dl>`:""}
      <p class="build-stats">${tr(`${scopeForPick(item)} 起 · `,`Since ${scopeForPick(item)} · `)}${esc(statsText)}${n?sampleLabel({n}):""}</p></article>`;
}
function sourceLink(label, url) {
    return `<a class="source-link" href="${esc(url)}">${esc(label)} ↗</a>`;
}
function replayExample(sample) {
    if (!sample) return "";
    const date = new Date(sample.start*1000).toLocaleString(tr("zh-CN","en-GB"), {
        timeZone:"Asia/Kuala_Lumpur",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hour12:false
    });
    const first = sample.opening == null ? "" : tr("首拿","First pick · ")+catalog.souvenirs[sample.opening].name+tr("。",".");
    const socket = sample.copies ? `${(isEnglish ? `Top augment · ${quantity(sample.copies,"copies")}, highest level ${sample.level}.` : `首选词条共 ${sample.copies} 条，最高 ${sample.level} 级。`)}` : `${(isEnglish ? `Highest level of the top augment · ${sample.level}.` : `首选词条最高 ${sample.level} 级。`)}`;
    const rounds = sample.timeline.map(([id,round])=>`${(isEnglish ? `Round ${round} · ${atlas.gear[id].name}` : `第 ${round} 轮见到${atlas.gear[id].name}`)}`);
    return `<p><b>${(isEnglish ? `Example run · Difficulty ${sample.difficulty} · ${sample.won?tr("通关","Win"):tr("未通关","Loss")}` : `实战一例 · 难度 ${sample.difficulty} · ${sample.won?tr("通关","Win"):tr("未通关","Loss")}`)}</b><br>
        ${(isEnglish ? `Started ${esc(date)} · #${esc(sample.match)}` : `${esc(date)} 开局 · #${esc(sample.match)}`)}<br>${esc(first+socket)}</p>
        ${rounds.length?`<p>${(isEnglish ? `${esc(rounds.join(tr("，",", ")))}.` : `${esc(rounds.join(tr("，",", ")))}。`)}</p>`:""}`;
}
function equipmentPlan(plan, stats) {
    const order=stats?.order;
    if (order) {
        const piece=id=>atlas.gear[id].name+(plan.gear.includes(id)?"":tr("（可选）"," (optional)"));
        return `${(isEnglish ? `Build ${piece(order.first)} first, then ${piece(order.second)}. This was the order in ${order.before} of the ${quantity(order.n,"runs")} with a clear sequence.` : `先出${piece(order.first)}，再补${piece(order.second)}。可分先后的 ${order.n} 局里有 ${order.before} 局按这个顺序成装。`)}`;
    }
    const timeline = stats?.sample?.timeline || [];
    const targets = new Set(plan.gear);
    if (targets.size===1 && stats?.optional?.length) targets.add(stats.optional[0][0]);
    const seen = timeline.filter(([id])=>targets.has(id));
    if (seen.length>=2 && seen[0][1]!==seen[1][1]) {
        const steps=seen.map(([id,r])=>`${(isEnglish ? `Round ${r} · ${atlas.gear[id].name}${plan.gear.includes(id)?"":tr("（可选）"," (optional)")}` : `第 ${r} 轮${atlas.gear[id].name}${plan.gear.includes(id)?"":tr("（可选）"," (optional)")}`)}`);
        return `${(isEnglish ? `One run · ${steps.join(" → ")} (first appearance)` : `单局参考 · ${steps.join(" → ")}（按首次出现轮次）`)}`;
    }
    return plan.gear.length>1 ? tr("按商店来件决定先后，列出的核心都要做。","Build all the core items. Let shop availability determine the order.") : "";
}
function communityCard(plan, stats, all) {
    const n = stats?.n || 0;
    const since = stats?.sinceBuild || heroBuild();
    const reference = communityGear[plan.hero];
    const optional = stats?.optional || [];
    const sources = plan.sources.map(([name,url])=>sourceLink(name,url));
    const referenceApplies = reference && [...plan.gear,...optional.map(([id])=>id)].some(id=>reference.gear.includes(id));
    if (referenceApplies) sources.push(sourceLink(tr("StatsDota 英雄出装","StatsDota item builds"),reference.url));
    const termChips = plan.terms.map((id,i)=>{
        const item = itemsById.get(id).item;
        const level = atlas.augments[id]?.firstLevel;
        const condition = item.target && !plan.relics.includes(item.target) ? tr("拿到","After ")+souvenirsById.get(item.target).item.name+tr("后再补",", add this") : tr("再补","Then take");
        let hint = (i===0 ? tr("优先叠","Stack first") : condition) + (level ? ` ${(isEnglish ? `· Active from level ${level}` : `· ${level} 级起生效`)}` : "");
        if (i===0 && n===1 && plan.hero==="muerta") {
            hint+=stats.copies ? tr(` · 本局 ${stats.copies} 条，最高 ${stats.level} 级`,` · This run had ${quantity(stats.copies,"copies")}, up to level ${stats.level}`) : tr(` · 本局 ${stats.level} 级`,` · Level ${stats.level} in this run`);
        } else if (i===0 && n) {
            hint+=stats.copies ? ` ${(isEnglish ? `· Typically ${quantity(stats.copies,"copies")}, highest level ${stats.level}` : `· 常见 ${stats.copies} 条，最高一条通常 ${stats.level} 级`)}` : ` ${(isEnglish ? `· Usually level ${stats.level}` : `· 常见 ${stats.level} 级`)}`;
        }
        return entryChip("augment",item,hint);
    });
    const row = (label,content)=>content ? `<div><dt>${label}</dt><dd>${content}</dd></div>` : "";
    const relics = plan.relics.map(id=>{
        const first = stats?.first?.[id] || 0;
        return entryChip("relic",souvenirsById.get(id).item, n ? `${(isEnglish ? `First pick in ${first}/${quantity(n,"runs")}` : `${first}/${n} 局首拿`)}` : "");
    }).join("");
    const flexible = (stats?.openings || []).map(([i,count])=>entryChip("relic",catalog.souvenirs[i],`${(isEnglish ? `First pick in ${count}/${quantity(n,"runs")}` : `${count}/${n} 局首拿`)}`)).join("");
    const order=stats?.order;
    const gearIds=order && plan.gear.includes(order.second) && plan.gear.includes(order.first) ? [order.first,order.second] : plan.gear;
    const gearHint=key=>{
        const use=buildNames.notes[key] || atlas.gear[key].group;
        const timing=stats?.timings?.[key];
        if (timing && n===1 && plan.hero==="muerta") return use + tr(` · 本局第 ${timing.round} 轮`,` · Round ${timing.round} in this run`);
        return timing ? `${(isEnglish ? `${use} · Usually round ${timing.round}` : `${use} · 常见第 ${timing.round} 轮`)}` : use;
    };
    const gearText=equipmentPlan(plan,stats);
    const example = plan.example;
    const day = example && new Date(example.start*1000).toLocaleDateString(tr("zh-CN","en-GB"),{timeZone:"Asia/Kuala_Lumpur",month:"numeric",day:"numeric"});
    let observation = n ? `${(isEnglish ? `Since ${since} · ${quantity(n,"builds")} · ${quantity(stats.wins,"wins")} (${(100*stats.wins/n).toFixed(1)}%)` : `${since} 更新后 ${n} 局成型 · ${stats.wins} 局通关（${(100*stats.wins/n).toFixed(1)}%）`)}` : tr(`${since} 起本难度暂无完整搭配录像`,`No complete build since ${since} at this difficulty`);
    if (!n && stats?.mechanic) observation += `${(isEnglish ? `. In ${quantity(stats.mechanic,"runs")}, players had the core souvenir and preferred augment` : `。有 ${stats.mechanic} 局拿到核心纪念品并镶入首选词条`)}`;
    if (!n && all?.n) observation += `${(isEnglish ? `. Complete builds at other difficulties in this period · ${all.n}` : `。同期其他难度有 ${all.n} 局完整搭配`)}`;
    return `<article class="build-card player-card" id="route-${esc(plan.id)}">
      <header><h2 tabindex="-1">${esc(plan.title)}</h2>${plan.branch?tr("<span class=\"build-most\">出装分支</span>","<span class=\"build-most\">Variant</span>"):""}</header>
      <p class="build-stats">${esc(observation)}${n?sampleLabel({n}):""}</p>
      ${n && !stats.wins?tr("<p class=\"guide-notice\">本难度还没有通关记录，建议先看其他构筑。</p>","<p class=\"guide-notice\">No wins yet at this difficulty. Consider other builds first.</p>"):""}
      <p class="build-intro">${esc(plan.play)}</p>
      <dl class="loadout">${row(relics?tr("核心纪念品","Core souvenir"):tr("首件灵活选 · 实战常拿","Flexible opener · Common picks"),relics || flexible || tr("<small>首件可灵活选</small>","<small>Any opening pick</small>"))}
        ${row(tr("先叠这条","Stack first"),termChips[0]+(n ? termRank(atlas.augments[plan.terms[0]], stats.level) : ""))}
        ${row(tr("核心装备","Core items"),gearIds.map(id=>guideGear(id,gearHint(id))).join("")+(gearText?`<small class="gear-order">${esc(gearText)}</small>`:""))}
        ${row(tr("后续强化","Next augments"),termChips.slice(1).join(""))}
        ${row(tr("可选装备","Optional items"),optional.map(([id,count])=>guideGear(id,`${(isEnglish ? `${count}/${quantity(n,"runs")}` : `${count}/${n} 局搭配`)}`)).join(""))}</dl>
      <details class="build-evidence"><summary>${n?tr("看实战对局与出装轮次","Run example and item timings"):tr("构筑出处与统计口径","Build sources and methodology")}</summary>
        ${periodComparison(stats)}
        ${replayExample(stats?.sample)}
        ${Object.keys(stats?.timings||{}).length?`<p>${(isEnglish ? `Item timings use the median round of first appearance in a main slot. ${esc(gearIds.filter(id=>stats.timings[id]).map(id=>atlas.gear[id].name+tr("有 "," in ")+stats.timings[id].n+tr(" 局记录"," runs")).join(tr("，",", ")))}.` : `成装轮次按主装备格首次出现取中位数。${esc(gearIds.filter(id=>stats.timings[id]).map(id=>atlas.gear[id].name+tr("有 "," in ")+stats.timings[id].n+tr(" 局记录"," runs")).join(tr("，",", ")))}。`)}</p>`:""}
        <p>${(isEnglish ? `A complete build requires the same player to finish with the listed core items and souvenirs and an active preferred augment in a main slot. Other upgrades and optional items can vary. Recommendations use only DC Build Brain runs started after the update to ${since}.` : `成型要求同一玩家终局同时持有所列核心装备、核心纪念品，且在主装备格镶入生效的首选词条。「再补」和可选装备可灵活调整。推荐统计只用 ${since} 更新后的 DC Build Brain 录像。`)}</p>
        ${plan.historical && !stats?.sinceBuild?tr("<p>这套搭配从 12 月 11 日以来的录像中筛出。新版独立样本还未达到发现新构筑的标准。</p>","<p>This pairing appears in replays from Dec 11 onward. It has yet to meet the discovery threshold using the latest build alone.</p>"):""}
        ${example && !stats?.sinceBuild?`<p>${(isEnglish ? `Earlier report · Started ${esc(day)} · Difficulty ${example.difficulty} · #${esc(example.match)}. This example is separate from the statistics.` : `历史战报 · ${esc(day)}开局 · 难度 ${example.difficulty} · #${esc(example.match)}。单场战报单独展示。`)}</p>`:""}
        ${referenceApplies?`<p>${(isEnglish ? `StatsDota also lists ${esc([...gearIds,...optional.map(([id])=>id)].filter(id=>reference.gear.includes(id)).map(id=>atlas.gear[id].name).join(tr("、",", ")))} among this hero’s common items in a different sample.` : `StatsDota 的英雄常见成装也包括${esc([...gearIds,...optional.map(([id])=>id)].filter(id=>reference.gear.includes(id)).map(id=>atlas.gear[id].name).join(tr("、",", ")))}，统计范围与本构筑不同。`)}</p>`:""}
        <div class="source-links">${sources.join("")}</div></details></article>`;
}
function guide() {
    state.page = "guide"; save();
    const diff = difficultyOptions.find(x=>x.id===draft().difficulty);
    const buckets = ratings.builds || {};
    const local = buckets[diff.tier];
    const fallback = !local?.routes.length && !!buckets.all?.routes.length;
    const routes = (fallback ? buckets.all : local)?.routes || [];
    const mechanisms=catalog.souvenirs.filter(s=>s.hero===currentHero.id || playstyles[s.id]?.heroes?.includes(currentHero.id)).map(item=>({
        item,plan:playstyles[item.id],stats:local?.mechanisms?.[souvenirKeys.get(item.id)]
    })).sort((a,b)=>(b.stats?.n||0)-(a.stats?.n||0) || (b.stats?.held||0)-(a.stats?.held||0));
    const players=[...communityBuilds.filter(p=>p.hero===currentHero.id),...(buckets.all?.replayPlans || [])];
    const tally=plan=>local?.community?.[plan.id];
    const all=plan=>buckets.all?.community?.[plan.id];
    const witnessed=plan=>!!all(plan)?.n;
    const featured=players.filter(witnessed).sort((a,b)=>(tally(b)?.n||0)-(tally(a)?.n||0) || (all(b)?.n||0)-(all(a)?.n||0));
    const refreshed=players.filter(p=>!witnessed(p) && all(p)?.sinceBuild);
    const leads=players.filter(p=>!witnessed(p) && !all(p)?.sinceBuild);
    const playerCard=plan=>communityCard(plan,tally(plan),all(plan));
    const current=featured.filter(p=>tally(p)?.n).sort((a,b)=>Number(!!tally(b).wins)-Number(!!tally(a).wins));
    const other=featured.filter(p=>!tally(p)?.n);
    const jumps=plans=>plans.map(p=>`<button data-route="${esc(p.id)}">${esc(p.title)}</button>`).join("");
    if (currentHero.id==="muerta") {
        const highlight=m=>Number(m.item.id.endsWith("_deadeye_flintlocks"));
        mechanisms.sort((a,b)=>highlight(b)-highlight(a));
    }
    const tierCount = local?.games || 0;
    const scope = tr(`${heroBuild()} 起本档 ${tierCount} 局 · `, `${quantity(tierCount,"runs")} since ${heroBuild()} · `)+replayPeriod(diff.tier);
    const bounceOrder = local?.community?.["replay-deadeye_flintlocks"]?.order;
    const bounceGear = bounceOrder
        ? tr(`7035 起本档 ${bounceOrder.n} 局可判断出装顺序${bounceOrder.n<lowSample?"（低样本）":""}，其中 ${bounceOrder.before} 局先出${atlas.gear[bounceOrder.first].name}，再补${atlas.gear[bounceOrder.second].name}。`,
             `Of ${quantity(bounceOrder.n,"runs")} with a known item order at this difficulty since 7035${bounceOrder.n<lowSample?" (small sample)":""}, ${bounceOrder.before} built ${atlas.gear[bounceOrder.first].name} before ${atlas.gear[bounceOrder.second].name}.`)
        : tr("核心装备可选怪蛇之息和代达罗斯之殇。","Consider Hydra’s Breath and Daedalus for your core items.");
    const pending = currentHero.id==="muerta" && !current.length;
    const smallSample = currentHero.id==="muerta" && (local?.games||0)<lowSample;
    const overview=mechanisms.map(m=>mechanismCard(m,current.filter(p=>p.relics.includes(m.item.id)),
        refreshed.filter(p=>p.relics.includes(m.item.id)))).join("");
    const note = fallback ? `<p class="guide-notice">${(isEnglish ? `${esc(diff.label)} has ${quantity(local?.games || 0,"runs")} for ${esc(currentHero.name)}, with too few completed builds. The following routes use all difficulties from the same period.` : `${esc(diff.label)}有 ${local?.games || 0} 局${esc(currentHero.name)}录像，成型记录不足。以下流派取自同期全部难度。`)}</p>` : "";
    const choices = difficultyOptions.map(x=>`<option value="${esc(x.id)}" ${x.id===diff.id?"selected":""}>${esc(x.label)}</option>`).join("");
    setPage(`<div class="guide-nav">${backButton(tr("换英雄","Heroes"),"home")}<select id="guide-tier" aria-label="${(isEnglish ? `Build difficulty` : `流派难度`)}">${choices}</select></div>
      <div class="guide-hero"><img src="art/${esc(currentHero.id)}.webp" alt=""><div>${title(currentHero.name+tr("出装指南"," builds"))}<p>${esc(currentHero.role)}<br>${esc(scope)}</p></div></div>
      ${poolLink(currentHero)}
      ${heroPatch(currentHero.id)}
      ${currentHero.id==="muerta" ? `<p class="guide-notice">${tr("双枪跳弹先拿神枪手燧发枪。冷却 2 秒，靠神枪在手触发。先把弹跳威力升到 3 级，再补神枪在手触发几率。","Take Deadeye Flintlocks first. It triggers on Gunslinger procs and has a 2-second cooldown. Raise Bounce Strength to level 3, then increase Gunslinger’s proc chance. ")}${esc(bounceGear)}</p>`:""}
      ${pending ? `<p class="guide-notice">${tr(`${smallSample?"本档样本少，":""}暂无符合条件的完整构筑。下方按纪念品介绍玩法。`,`${smallSample?"Small sample. ":""}No complete builds recorded at this difficulty yet. See the souvenir guides below.`)}</p>` : `
      ${smallSample ? `<p class="guide-notice">${tr("7031 本档样本少，通关率仅供参考。","Small sample at this difficulty. Clear rates may change substantially.")}</p>`:""}
      <div class="guide-section"><h2>${(isEnglish ? `Player builds` : `玩家构筑`)}</h2><span>${(isEnglish ? `${quantity(current.length,"builds")} · Wins first` : `${current.length} 套 · 有通关记录的优先`)}</span></div>
      ${current.length?`<nav class="route-jumps" aria-label="${(isEnglish ? `Jump to a player build` : `直达玩家构筑`)}">${jumps(current)}</nav>`:tr("<p class=\"guide-notice\">本难度暂无成型录像，可查阅下方纪念品玩法和其他难度的战报。</p>","<p class=\"guide-notice\">No complete builds at this difficulty. See the souvenir guides or check runs at other difficulties below.</p>")}
      `}
      <button class="guide-extra" data-action="opening">${(isEnglish ? `First picks and augment comparison` : `查看首件榜与强化比较`)} <span aria-hidden="true">→</span></button>
      ${current.map(playerCard).join("")}
      ${refreshed.length?`<div class="guide-section"><h2>${tr("改版玩法","Revised builds")}</h2><span>${tr("按改动版本重算","By patch")}</span></div>
      <p class="guide-notice">${tr("保留核心搭配供参考。新版还没有成型记录，旧版通关率已移除。","Use these core pairings as a starting point. We have removed pre-patch rates and are waiting for complete runs.")}</p>
      ${refreshed.map(playerCard).join("")}`:""}
      <div class="guide-section"><h2>${(isEnglish ? `Souvenir builds` : `纪念品玩法`)}</h2><span>${(isEnglish ? `Effects by level` : `查看专属词条各级效果`)}</span></div>
      <nav class="route-jumps" aria-label="${(isEnglish ? `Jump to a souvenir build` : `直达纪念品玩法`)}">${jumps(mechanisms.map(m=>({id:m.item.id,title:m.plan.title})))}</nav>
      ${overview}
      ${other.length?`<details class="other-builds"><summary>${(isEnglish ? `Builds at other difficulties · ${other.length}` : `其他难度的玩家构筑 · ${other.length} 套`)}</summary>${other.map(playerCard).join("")}</details>`:""}
      ${leads.length?`<details class="other-builds"><summary>${(isEnglish ? `Awaiting new runs · ${leads.length}` : `新版待验证 · ${leads.length} 套`)}</summary><p class="guide-notice">${(isEnglish ? `No matching complete builds recorded since the update to ${heroBuild()}.` : `这些旧搭配在 ${heroBuild()} 更新后还没有完整出装记录。`)}</p>${leads.map(playerCard).join("")}</details>`:""}
      ${routes.length?`<details class="other-builds"><summary>${(isEnglish ? `More ability and item pairings` : `更多技能与装备搭配`)}</summary>${note}${routes.map(buildCard).join("")}</details>`:""}`);
}
function opening() {
    state.page = "opening"; save();
    setPage(`${backButton(tr("出装指南","Build guide"),"guide")}${title(tr("首件纪念品优先级","First souvenir rankings"))}${heroStrip()}
        <p class="prompt">${(isEnglish ? `Ranked by clear rate after each opening pick. Tap your souvenir to see which augments to take next.` : `按开局实拿后的通关表现排序。点你这局拿到的纪念品，查看后续强化。`)}</p>
        <p class="entry-note">${tr("叠巢瓮从 7041 重算，另 40 件从 7038 起统计。神枪手燧发枪沿用 7035，其余纪念品按原起点累加。","Nesting Urn starts at 7041. The other 40 souvenirs affected by the previous patch start at 7038. Deadeye Flintlocks starts at 7035. All others keep their existing windows.")}</p>
        ${findInput("souvenir-search",tr("搜索纪念品名称或效果","Search souvenirs or effects"),souvenirQuery)}
        <div class="priority-list" id="souvenirs"></div>`);
    paintOpening();
}
function paintOpening() {
    const list = openingRows.filter(({item})=>matches(souvenirQuery,item.name,item.search,item.effect));
    $("#souvenirs").innerHTML = list.map(row=>{
        const a=row.item;
        return `<button class="priority-row opening-choice" data-souvenir="${esc(a.id)}">
            ${icon(a)}<span class="priority-copy"><span class="order">${rankText(row)}${draft().souvenir===a.id?tr(" · 当前持有"," · Equipped"):""}</span>
            <strong>${esc(a.name)}</strong>${statsLine(row)}<span class="desc">${esc(a.effect)}</span></span>
            <span class="points">${percentage(row)}<small>${(isEnglish ? `Clear rate` : `通关率`)}</small><span class="choose">${(isEnglish ? `Pick ›` : `拿取 ›`)}</span></span>
            </button>`;
    }).join("") || `<div class="empty">${tr("没有匹配的纪念品","No souvenirs found")}<button class="text-action" data-action="clear-souvenir">${tr("查看全部纪念品","Show all souvenirs")}</button></div>`;
}
function chooseSouvenir(id) {
    if (!openingRows.some(({item})=>item.id===id)) return;
    const d = draft();
    if (d.souvenir && d.souvenir!==id) d.ids=[];
    d.souvenir=id; group="all"; itemQuery=""; souvenirQuery="";
    normalizeDraft(); pick();
}
function pick() {
    if (!activeProfile) return opening();
    state.page = "pick"; save();
    setPage(`${backButton(tr("重选首件纪念品","Change first pick"),"opening")}${title(tr("强化词条优先级","Augment priorities"))}${heroStrip()}
        <div class="stage-control"><label for="stage">${(isEnglish ? `Time frame` : `统计范围`)}</label><select id="stage">${Object.entries(stages).map(([id,label])=>
            `<option value="${id}" ${id===draft().stage?"selected":""}>${label}</option>`).join("")}</select></div>
        <p class="prompt" id="scope-note">${scopeNote()}</p>
        ${findInput("item-search",tr("搜索强化名称、技能或效果","Search augments, abilities or effects"),itemQuery)}
        <div id="groups" class="filters" role="group" aria-label="${(isEnglish ? `Augment type` : `强化类别`)}"></div>
        <div id="chosen" class="selected-list" aria-label="${(isEnglish ? `Selected options` : `已选候选`)}"></div>
        <p id="notice" class="status" role="status"></p>
        <div id="options" class="candidates"></div>`,
        `<div id="pick-count" class="dock-label"></div><button id="compare" class="primary" data-action="compare">${tr("比较本轮候选","Compare picks")} <span aria-hidden="true">→</span></button>`);
    paintOptions();
}
function itemGroup(item) {
    if (item.kind === "souvenir_augment") return "relic";
    return item.hero ? "skill" : "general";
}
function paintOptions() {
    const selected = draft().ids;
    $("#groups").innerHTML = Object.entries(groups).map(([id,label])=>filterButton("group",id,label,group===id)).join("");
    const list = augmentRows.filter(({item:a})=>
        (group==="all" || group===itemGroup(a)) && matches(itemQuery,a.name,a.search,a.effect,a.group));
    $("#options").innerHTML = list.map(row=>{
        const a=row.item;
        const number=selected.indexOf(a.id)+1;
        return `<button class="priority-row option" data-item="${esc(a.id)}" aria-pressed="${!!number}">
          ${icon(a)}<span class="priority-copy"><span class="order">${rankText(row)}${a.target===draft().souvenir?tr(" · 首件专属"," · First souvenir"):""}</span>
          <strong>${esc(a.name)}</strong>${statsLine(row)}<span class="desc">${esc(a.effect)}</span></span>
          <span class="points">${percentage(row)}<small>${(isEnglish ? `Clear rate` : `通关率`)}</small><span class="pick-mark" aria-hidden="true">${number||"+"}</span></span></button>`;
    }).join("") || `<div class="empty">${group==="relic" && !itemQuery ? tr("图鉴没有收录这件纪念品的专属强化。","No exclusive augments listed for this souvenir.") : tr("没有匹配的强化。","No matching augments.")}<button class="text-action" data-action="reset-search">${(isEnglish ? `Show all augments` : `查看全部强化`)}</button></div>`;
    $("#pick-count").innerHTML = `${(isEnglish ? `Selected` : `本轮已选`)} <b>${selected.length} / 3</b>`;
    $("#compare").disabled = selected.length < 2;
    $("#chosen").innerHTML = selected.map((id,i)=>`<button class="remove" data-remove="${esc(id)}" aria-label="${(isEnglish ? `Remove ${esc(itemsById.get(id).item.name)}` : `移除${esc(itemsById.get(id).item.name)}`)}">${i+1} · ${esc(itemsById.get(id).item.name)} ×</button>`).join("");
    $("#notice").textContent = itemQuery.trim() ? `${(isEnglish ? `${list.length} results` : `找到 ${list.length} 项`)}` : "";
}
function toggleItem(id, fromChip) {
    const selected = draft().ids;
    const index = selected.indexOf(id);
    if (index >= 0) selected.splice(index,1);
    else if (selected.length < 3) selected.push(id);
    else {
        $("#notice").textContent = tr("已选满 3 项，先移除一项即可更换。","Three selected. Remove one to pick another.");
        say($("#notice").textContent); return;
    }
    save(); paintOptions();
    // Keep the keyboard cursor on the same option after rebuilding the list.
    if (!fromChip) main.querySelector(`[data-item="${CSS.escape(id)}"]`)?.focus({preventScroll:true});
    else ($("#chosen button") || $("#groups [aria-pressed=true]")).focus({preventScroll:true});
    say(`${(isEnglish ? `${selected.length} selected` : `已选 ${selected.length} 项`)}`);
}
function results() {
    const selected = draft().ids;
    if (selected.length < 2) return pick();
    state.page = "result"; save();
    const rows = ranked(augmentRows.filter(row=>selected.includes(row.item.id)).map(row=>({...row})));
    const cards = rows.map(row=>{
        const preferred = row.n>=lowSample && row.rank===1;
        const label = preferred ? (row.tied?tr("并列优先","Tied for first"):tr("优先拿取","Top pick")) : rankText(row);
        return `<li class="rank ${preferred?"top":""}">
          <div class="meta-row"><span class="rank-label">${(isEnglish ? `${label} · Option ${selected.indexOf(row.item.id)+1}` : `${label} · 候选 ${selected.indexOf(row.item.id)+1}`)}</span>
          <span class="score">${(isEnglish ? `Clear rate` : `通关率`)} <b>${percentage(row)}</b></span></div>
          <div class="rank-head">${icon(row.item)}<strong class="rank-name">${esc(row.item.name)}</strong></div>
          <p>${sampleScope(row)}${sampleText(row)}${sampleLabel(row)}</p><p class="effect">${esc(row.item.effect)}</p></li>`;
    }).join("");
    setPage(`${title(tr("本轮强化推荐","Augment picks this round"))}${heroStrip()}<p class="prompt">${stages[draft().stage]} · ${scopeNote()}</p>
       <ol class="rank-list">${cards}</ol><p class="notes">${rankingNote()}</p>`,
       `<button class="text-action" data-action="pick">${tr("调整候选","Edit picks")}</button><button class="primary" data-action="next">${tr("开始下一轮","Next round")} <span aria-hidden="true">→</span></button>`);
}
function scopeNote() {
    const n = activeProfile.opening?.[1] || 0;
    if (!n) return tr("这位英雄在此难度下还没有实拿该首件的样本。","No runs with this first pick for this hero and difficulty.");
    if (!augmentRows.some(row=>row.n)) return `${(isEnglish ? `${quantity(n,"runs")} with this first pick. No matching augments in this time frame. Try a different one.` : `有 ${n} 局实拿该首件，当前范围没有可识别的强化记录。可以切换统计范围。`)}`;
    const evidence = draft().stage==="final" ? tr("按终局装备上的词条统计。","Counts augments socketed at the end of the run.") : tr("按拿取首件后首次买入该词条的轮次统计。","Counts the first purchase of each augment after the opening pick.");
    return `${(isEnglish ? `${quantity(n,"runs")} with this first pick. ${evidence}` : `共 ${n} 局实拿该首件。${evidence}`)}`;
}
function rankingNote() {
    return `${(isEnglish ? `Options with fewer than ${quantity(lowSample,"runs")} are marked as small samples and listed last. Within each group, the lower bound of the 95% Wilson interval for clear rate determines the order. Larger samples break ties.` : `少于 ${lowSample} 局标为低样本，排在样本充足的选项之后。组内按通关率的 95% 威尔逊区间下限排序，同下限优先显示样本更多的选项。`)}`;
}
function showDialog(heading, content) {
    modal.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${heading}</h2><button class="close" data-action="close" aria-label="${(isEnglish ? `Close` : `关闭`)}">×</button></div>${content}`;
    if (!modal.open) modal.showModal();
}
function settings() {
    const d = draft();
    function options(rows, value) {
        return rows.map(r=>`<option value="${esc(r.id)}" ${r.id===value?"selected":""}>${esc(r.name)}</option>`).join("");
    }
    showDialog(tr("切换难度","Difficulty"), `<label>${(isEnglish ? `Difficulty` : `游戏难度`)}<select id="difficulty">${options(difficultyOptions.map(x=>({...x,name:x.label})),d.difficulty)}</select></label>
      <p>${rankingNote()}</p><button class="primary" data-action="apply">${(isEnglish ? `Apply` : `应用难度`)}</button>`);
}
function about() {
    const snapshot = new Date(replays.snapshot).toLocaleString(tr("zh-CN","en-GB"),{timeZone:"Asia/Kuala_Lumpur",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false});
    const localTime=epoch=>new Date(epoch*1000).toLocaleString(tr("zh-CN","en-GB"),{timeZone:"Asia/Kuala_Lumpur",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false});
    const windowN=period=>Object.values(replays.windowCounts[period]).reduce((sum,n)=>sum+n,0).toLocaleString(tr("zh-CN","en-GB"));
    const periods=[["prior",tr("12 月 11 日零点","Dec 11, midnight")],["interim","7028 · "+localTime(replays.balanceStart)],["previous","7029 · "+localTime(replays.secondStart)],["current","7030 · "+localTime(replays.liveStart)]];
    const mu=replays.heroUpdates.muerta;
    const stats=replays.refresh;
    const fmt=n=>n.toLocaleString(tr("zh-CN","en-GB"));
    const flagged=(stats.rejected.invoker||0)+(stats.rejected.economy||0);
    const held=stats.checked-replays.validMatches-flagged;
    const latest=replays.patch7035, current=replays.patch7038, rollback=replays.latest;
    const change=replays.releaseChange;
    const info=`<h3>${tr("实战数据","Replay data")}</h3>
      ${change ? `<p>${tr(`相比 v${esc(change.version)} 新增 ${fmt(change.games)} 局有效录像，其中难度 5 及以上 ${fmt(change.high)} 局。`,`${fmt(change.games)} qualifying runs added since v${esc(change.version)}, including ${fmt(change.high)} at difficulty 5+.`)}</p>` : ""}
      <p>${tr(`最新一局开局于 ${esc(localTime(replays.lastStart))}（UTC+8）。录像库于 ${esc(snapshot)} 发布这批数据。`,`The latest run started at ${esc(localTime(replays.lastStart))} (UTC+8). The replay snapshot was published on ${esc(snapshot)}.`)}</p>
      <h3>${tr("12 月 18 至 24 日 · 7041 至 7052","Dec 18–24 · Builds 7041–7052")}</h3>
      <p>${tr(`从 ${esc(localTime(rollback.start))} 起纳入 ${fmt(rollback.games)} 局，难度 5 及以上 ${fmt(rollback.high)} 局。只有叠巢瓮、它的专属强化和「合并蛇棒」从 7041 重算。7042 至 7052 沿用原统计起点。`,`Since ${esc(localTime(rollback.start))}, ${quantity(rollback.games,"runs")} qualified, including ${fmt(rollback.high)} at difficulty 5+. Only Nesting Urn, its augment and Merged Plague Wards reset at 7041. Builds 7042–7052 kept the same windows.`)}</p>
      <h3>${tr("12 月 18 日 · 7038","Dec 18 · Build 7038")}</h3>
      <p>${tr(`从 ${esc(localTime(current.start))} 起纳入 ${fmt(current.games)} 局，其中难度 5 及以上 ${fmt(current.high)} 局。38 件直接改动和 3 件受关联技能影响的纪念品，以及相关词条和 70 套构筑重新统计。其中叠巢瓮与合并蛇棒已在 7041 再次重算，其他构筑继续累加。`,`Since ${esc(localTime(current.start))}, ${quantity(current.games,"runs")} qualified, including ${fmt(current.high)} at difficulty 5+. New windows apply to 38 changed souvenirs, 3 tied to changed abilities, affected augments and 70 builds. Nesting Urn and Merged Plague Wards reset again at 7041. Other builds keep their history.`)}</p>
      <h3>${tr("12 月 17 日 · 7037","Dec 17 · Build 7037")}</h3>
      <p>${tr(`7037 起纳入 ${fmt(replays.patch7037.games)} 局，其中难度 5 及以上 ${fmt(replays.patch7037.high)} 局。未发现新增平衡改动，以下统计已包含这些对局。`,`Since 7037, ${quantity(replays.patch7037.games,"runs")} qualified, including ${fmt(replays.patch7037.high)} at difficulty 5+. No additional balance changes were found. These runs are included below.`)}</p>
      <h3>${tr("12 月 16 日 · 7035","Dec 16 · Build 7035")}</h3>
      <p>${tr(`从 ${esc(localTime(latest.start))} 起纳入 ${fmt(latest.games)} 局，其中难度 5 及以上 ${fmt(latest.high)} 局。当时重算了神枪手燧发枪与凤凰余烬，凤凰余烬已在 7038 再次重算。`,`From ${esc(localTime(latest.start))}, ${quantity(latest.games,"runs")} qualified, including ${fmt(latest.high)} at difficulty 5+. Deadeye Flintlocks and Phoenix Ash reset then. Phoenix Ash reset again at 7038.`)}</p>
      <h3>${tr("12 月 15 日 · 7033 与 7034","Dec 15 · Builds 7033 and 7034")}</h3>
      <p>${tr(`7033 平衡更新从 ${esc(localTime(replays.patch7033.start))} 起计，收录 ${fmt(replays.patch7033.games)} 局，其中难度 5 及以上 ${fmt(replays.patch7033.high)} 局。受影响的 ${replays.patch7033.relics.length} 件纪念品、飞斧等相关流派及强化从 7033 重新统计。未改动的项目保留原有样本，追加新录像。`,`Since the 7033 balance update at ${esc(localTime(replays.patch7033.start))}, we have ${quantity(replays.patch7033.games,"runs")}, including ${fmt(replays.patch7033.high)} at difficulty 5+. The ${replays.patch7033.relics.length} affected souvenirs, related builds such as Whirling Axes, and affected augments start at 7033. Other entries keep accumulating runs.`)}</p>
      <h3>${tr("7031 更新后 · 全部英雄","All heroes since 7031")}</h3>
      <p>${tr(`从 ${esc(localTime(mu.start))} 起，筛查 ${fmt(stats.postChecked)} 局，纳入 ${fmt(stats.postGames)} 局，其中难度 5 及以上 ${fmt(stats.postHigh)} 局。同局有多位英雄时只计一次。`,`Of ${fmt(stats.postChecked)} runs starting from ${esc(localTime(mu.start))}, ${fmt(stats.postGames)} qualified, including ${fmt(stats.postHigh)} at difficulty 5+. Each run counts once across all heroes.`)}</p>
      <h3>${tr("琼英碧灵 · 7031","Muerta · 7031")}</h3>
      <p>${tr(`琼英碧灵的基础统计从 7031 开始，燧发枪从 7035 起统计，凤凰余烬从 7038 起统计。纳入 ${mu.games} 局，其中难度 5 及以上 ${mu.high} 局。`,`Muerta’s baseline starts at 7031. Flintlocks starts at 7035 and Phoenix Ash at 7038. We kept ${mu.games}, including ${mu.high} at difficulty 5+.`)}</p>
      <h3>${tr("其他 30 位英雄与共享纪念品 · 7030 起，改动项除外","Other 30 heroes and shared souvenirs · 7030 onward, except changed entries")}</h3>
      <p>${tr(`7030 起共纳入 ${windowN("current")} 局，含难度 5 及以上 ${fmt(replays.tierCounts[5])} 局。已包含上面的 7031 对局。各英雄页标明本档 7041 后的场次。`,`The ${windowN("current")} runs since 7030 include ${fmt(replays.tierCounts[5])} at difficulty 5+. These totals already include the 7031 runs above. Each hero page shows how many were played since 7041 at the selected difficulty.`)}</p>
      <details><summary>${tr("异常筛查与核验","Outlier checks and verification")}</summary>
        <p>${tr(`7030 起逐局检查 ${fmt(stats.checked)} 局的回合和结算记录，另核对 ${stats.raw} 份原始录像。排除属性或经济离群值 ${flagged} 局，另有 ${held} 局存疑，未计入统计。`,`We screened round and final records for ${fmt(stats.checked)} runs since 7030 and checked ${stats.raw} original demos. We excluded ${flagged} stat or economy outliers and set aside ${held} unresolved runs.`)}</p>
        <p>${tr("任一玩家金币或净资产达到 100,000，或原始录像中祈求者生命或魔法上限达到 10,000，整局排除。回合摘要不含生命和魔法上限。带元素球等级词条的同件装备在主装备栏和背包间连续切换至少 4 次，或达贡之神力消失后重现至少 2 次，缺少原始录像核验时暂不计入。正常升级魔鬼意志不触发此规则。筛查可能漏掉回合内的异常，不能据此判定玩家违规。","We exclude a run if any player reaches 100,000 gold or net worth, or if a demo shows Invoker reaching 10,000 max health or mana. Round summaries omit health and mana caps. Without a demo we set aside runs showing four or more main-slot/backpack switches of the same orb-boosting item, or two reappearances of Dagon after it disappears. Upgrades to Devil’s Will do not count. These checks can miss changes within a round and cannot establish cheating.")}</p></details>
      <p>${tr(`12 月 11 日起共纳入 ${fmt(replays.windowMatches)} 局。`,`Total since Dec 11 · ${fmt(replays.windowMatches)} qualifying runs.`)}</p>
      <div class="periods"><b>${(isEnglish ? `Start of each period and run count` : `各时段起点与对局数`)}</b>${periods.map(([key,label])=>`<div><span>${esc(label)}</span><span>${(isEnglish ? `${windowN(key)} runs` : `${windowN(key)} 局`)}</span></div>`).join("")}</div>
      <p>${tr("按 OpenDota 开局时间与公开客户端配置提交时间分组。版本边界为近似值，时间均为马来西亚时间（UTC+8）。","Groups use OpenDota start times and public client commits. Build boundaries are approximate. All times are Malaysia time (UTC+8).")}</p>
      <div class="source-links">${sourceLink(tr("DC Build Brain 录像库","DC Build Brain replays"),"https://github.com/madonchik123/dc-build-brain/releases/tag/dc-brain-rows")}</div>
      <h3>${(isEnglish ? `How we count` : `统计方式`)}</h3>
      <p>${(isEnglish ? `Difficulties 1–4 are separate. For 5 and above, the clear rate uses pooled wins and runs.` : `难度 1 至 4 单独统计。难度 5 及以上按合并后的胜场和场次计算通关率。`)}</p>
      <p>${(isEnglish ? `Souvenir builds are ordered by completed runs at the selected difficulty. The same player must finish with the core souvenir and an active matching augment in one of six main slots. Copy counts and highest levels are medians. Items, companion souvenirs and clear rates come from the same set of runs. One run can qualify for several builds.` : `纪念品流派按所选难度的成型局数展示。成型指同一玩家在结算时同时持有核心纪念品，且六个主装备格至少镶有一条已生效的对应强化。次数按有效镶孔计，常见条数及最高等级取这些玩家的中位数。每个流派的装备、搭配纪念品和通关率取自同一组成型局。一局可同时满足多个流派。`)}</p>
      <p>${(isEnglish ? `Souvenir and augment values follow Dota 2 client build 7052. Other pairings are grouped by primary ability and item choices.` : `纪念品和强化按 Dota 2 客户端 7052 配置整理。更多技能与装备搭配按主修技能和出装归类。`)}</p>
      <p>${(isEnglish ? `Player builds come from individual replays and community reports. A new build needs at least five difficulty 5+ runs with the souvenir, preferred active augment and two core items together. At least three must start with that souvenir or stack that augment, and there must be a win. Older builds qualify only with matching runs since the update. Rates include both wins and losses from the stated period. StatsDota is used to cross-check common items.` : `玩家构筑来自逐局录像和 Midway of Madness 玩家战报。用新版录像发现的搭配要求难度 5 及以上至少 5 局同时持有指定纪念品、首选生效词条和两件核心成装。其中至少 3 局首拿该纪念品或重复镶入该词条，且有通关记录。旧搭配保留为检索条件，更新后能找到同一套装备和词条的对局才进入推荐。通关率覆盖该时段内同条件的全部胜负。StatsDota 仅核对英雄常见成装。`)}</p>
      <p>${(isEnglish ? `Variants share a souvenir but use different core items. Stacking priorities reflect mechanics and active sockets. Completion rounds are medians of first appearances in main slots. A typical order requires at least five runs with known order, covering at least half of the builds, with at least 65% agreement. Otherwise we show one example or a flexible order.` : `出装分支和原玩法共用纪念品，核心装备不同。优先叠的词条根据玩法和生效镶孔推荐。成装轮次按主装备格首次出现取中位数。可判明先后的对局有至少 5 局、占成型局至少一半，且其中至少 65% 同序时显示常见顺序。其他情况标为单局参考或灵活出装。`)}</p>
      <p>${(isEnglish ? `First picks and comparisons use actual choices for the selected hero and difficulty. Each choice counts once per run. Optional items are ranked by frequency in the same completed builds.` : `首件榜和强化比较按英雄、难度与实际拿取记录统计。每个选项每局最多计一次。可选装备取自同一组成型对局的其余装备，按实际搭配局数排列。`)}</p>
      <p>${rankingNote()}</p><p>${(isEnglish ? `Chinese reference data, portraits and icons come from JOA0O’s midway-of-madness (${esc(catalog.patch)}) and the Valve assets it references. Antique recipes and effects use the project’s data, supplemented with Dota 2 item data. Encounters, tarot and three special items use letter placeholders where no icon is available. Game art belongs to its respective owners.` : `中文图鉴、英雄立绘与图标来自 JOA0O 的 midway-of-madness。素材底本 ${esc(catalog.patch)}。活动古董优先使用好友项目的配方与效果，常规装备补充自 Dota 2 中文物品表。图标来自好友项目发布包及项目引用的 Valve 图标库。奇遇与塔罗使用类别字标。三件无独立图标的活动特殊物品使用名称首字。游戏美术归原权利人所有。`)}</p>
      <details><summary>${(isEnglish ? `Upstream license` : `查看图鉴项目许可`)}</summary><pre id="license"></pre></details>`;
    showHistory(info);
    fetch("LICENSE-upstream.txt").then(r=>r.text()).then(t=>{if ($("#license")) $("#license").textContent=t;}).catch(()=>{});
}
function back() {
    if (modal.open) { if (detailTrail.length) detailBack(); else modal.close(); return true; }
    if (state.page === "atlas") { leaveBook(); return true; }
    if (state.page === "result") { pick(); return true; }
    if (state.page === "pick") { souvenirQuery=""; opening(); return true; }
    if (state.page === "opening") { guide(); return true; }
    if (state.page === "guide") { home(); return true; }
    return false;
}
window.appBack = back;
document.addEventListener("click", event=>{
    const el = event.target.closest("button");
    if (!el || !catalog) return;
    const d = el.dataset;
    if (d.route) {
        const card=document.getElementById("route-"+d.route);
        card?.scrollIntoView({block:"start"});
        card?.querySelector("h2")?.focus({preventScroll:true});
        return;
    }
    if (el.id === "about") return about();
    if (el.id === "atlas-open") return state.page==="atlas" ? undefined : showBook();
    if (d.poolkind) {
        detailTrail[detailTrail.length-1].kind=d.poolkind;
        renderDetail();
        modal.querySelector('[data-poolkind="'+d.poolkind+'"]').focus({preventScroll:true});
        return;
    }
    if (d.detail) return openDetail(d.detail,d.origin);
    if (d.book) { atlasTab=d.book; atlasGroup=""; atlasQuery=""; showBook(); return; }
    if ("hero" in d) return openHero(d.hero);
    if ("souvenir" in d) return chooseSouvenir(d.souvenir);
    if ("attr" in d) {
        homeFilter=d.attr; paintRoster();
        $("#attrs").querySelector('[aria-pressed="true"]').focus({preventScroll:true}); return;
    }
    if ("group" in d) {
        group=d.group; itemQuery=""; $("#item-search").value=""; paintOptions();
        $("#groups").querySelector('[aria-pressed="true"]').focus({preventScroll:true}); return;
    }
    if ("item" in d || "remove" in d) return toggleItem(d.item || d.remove, "remove" in d);
    switch (d.action) {
        case "clear-home": homeFilter=""; homeQuery=""; $("#hero-search").value=""; paintRoster(); $("#hero-search").focus(); break;
        case "reset-search": group="all"; itemQuery=""; $("#item-search").value=""; paintOptions(); $("#item-search").focus(); break;
        case "clear-souvenir": souvenirQuery=""; $("#souvenir-search").value=""; paintOpening(); $("#souvenir-search").focus(); break;
        case "opening": souvenirQuery=""; opening(); break;
        case "guide": guide(); break;
        case "leave-atlas": leaveBook(); break;
        case "detail-back": detailBack(); break;
        case "clear-book": atlasGroup=""; atlasQuery=""; showBook(); break;
        case "home": home(); break;
        case "pick": pick(); break;
        case "compare": results(); break;
        case "next": draft().ids=[]; group="all"; itemQuery=""; pick(); break;
        case "settings": settings(); break;
        case "close": modal.close(); break;
        case "apply": {
            const before = draft().ids.length;
            draft().difficulty = $("#difficulty").value;
            modal.close(); normalizeDraft();
            if (state.page==="opening" || !activeProfile) opening();
            else if (state.page==="result" && draft().ids.length>=2) results();
            else pick();
            if (draft().ids.length < before) {
                const note = tr("已移除当前难度下不会出现的候选。","Removed picks unavailable at this difficulty.");
                say(note); if ($("#notice")) $("#notice").textContent = note;
            }
            break;
        }
    }
});
document.addEventListener("change",event=>{
    if (event.target.id==="guide-tier") {
        draft().difficulty=event.target.value; normalizeDraft(); guide();
        $("#guide-tier").focus({preventScroll:true});
    }
    if (event.target.id==="stage") {
        draft().stage=event.target.value; normalizeDraft(); save(); paintOptions();
        $("#scope-note").textContent=scopeNote();
    }
});
document.addEventListener("input", event=>{
    if (event.target.id==="hero-search") { homeQuery=event.target.value; paintRoster(); }
    if (event.target.id==="souvenir-search") { souvenirQuery=event.target.value; paintOpening(); }
    if (event.target.id==="item-search") { itemQuery=event.target.value; paintOptions(); }
});
document.addEventListener("keydown",event=>{
    if(event.key==="Escape" && !modal.open && back()) event.preventDefault();
});
async function start() {
    try {
        [catalog,replays,buildNames,atlas,playstyles,communityBuilds,communityGear,gearPools] = await Promise.all([read("catalog.json"),read("replays.json"),read("build-names.json"),read("atlas.json"),read("relic-playstyles.json"),read("community-builds.json"),read("community-gear.json"),read("gear-pools.json")]);
        await localizeData();
        difficultyOptions = replays.tiers.map(tier=>({tier,id:catalog.difficulties[tier-1].id,
            label:tier===5 ? tr("难度 5 及以上","Difficulty 5+") : `${(isEnglish ? `Difficulty ${tier} · ${catalog.difficulties[tier-1].name}` : `难度 ${tier} · ${catalog.difficulties[tier-1].name}`)}`}));
        souvenirKeys = new Map(replays.souvenirIds.map((id,i)=>[id,i]));
        augmentKeys = new Map(replays.augmentIds.map((id,i)=>[id,i]));
        heroes = new Map(catalog.heroes.map(h=>[h.id,h]));
        itemsById = new Map(catalog.items.map((item,index)=>[item.id,{item,index}]));
        souvenirsById = new Map(catalog.souvenirs.map((item,index)=>[item.id,{item,index}]));
        indexGearPools();
        await resumePage();
        AppUpdates.start();
    } catch {
        setPage(`${title(tr("本地图鉴未能载入","Couldn’t load the offline guide"))}<button class="primary" id="retry">${(isEnglish ? `Retry` : `重新打开`)}</button>`);
        $("#retry").onclick = start;
    }
}
document.addEventListener("DOMContentLoaded",start,{once:true});
