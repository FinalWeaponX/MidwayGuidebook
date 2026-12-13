"use strict";

// Keep the choice outside saved drafts, so an app upgrade never resets a run.
const languageKey = "midway-language";
const resumeKey = "midway-resume";
const isEnglish = (() => {
    if (location.hash === "#en" || location.hash === "#zh") return location.hash === "#en";
    const fallback = /^zh\b/i.test(navigator.language) ? "zh" : "en";
    try {
        const language = localStorage.getItem(languageKey) ||
            (localStorage.getItem("midway-pocket-v1") ? "zh" : fallback);
        localStorage.setItem(languageKey, language);
        return language === "en";
    } catch { return fallback === "en"; }
})();
function tr(zh, en) { return isEnglish ? en : zh; }
function quantity(count, plural) {
    const singular = {heroes:"hero", entries:"entry", copies:"copy", pts:"pt"};
    return count + " " + (count === 1 ? singular[plural] || plural.slice(0,-1) : plural);
}

document.documentElement.lang = tr("zh-CN", "en");
const languageButton = document.getElementById("language");
languageButton.textContent = tr("EN", "中文");
languageButton.lang = tr("en", "zh-CN");
languageButton.setAttribute("aria-label", tr("Switch to English", "切换到中文"));
if (isEnglish) {
    document.title = "MidwayGuidebook · Builds";
    document.querySelector(".wordmark strong").textContent = "MidwayGuidebook";
    document.querySelector(".wordmark span").textContent = "Builds";
    document.getElementById("atlas-open").textContent = "Atlas";
    document.getElementById("about").textContent = "Updates";
    document.getElementById("about").setAttribute("aria-label", "Patch notes and replay data");
    document.querySelector("#main [role=status]").textContent = "Opening the offline guide…";
}

// Only replace visible text. IDs, pool membership, rank deltas and counts are shared.
let english;
function translatePlan(plan) {
    [plan.title,plan.play] = english.plans[plan.title];
    const labels = {"玩家战报":"Player report","玩家战报（更新前）":"Pre-update report",
        "玩家打法详解（更新前）":"Pre-update strategy guide"};
    for (const source of plan.sources || []) source[0] = labels[source[0]] || source[0];
}
function translateProfile(id, profile) {
    const families = {"普攻":"Attacks","施法":"Spells","团队":"Team support","混合":"Hybrid","防护":"Defense"};
    for (const bucket of Object.values(profile.builds)) {
        for (const route of bucket.routes) {
            route.focus = english.skills[id][route.focus];
            route.family = families[route.family];
        }
        for (const plan of bucket.replayPlans || []) translatePlan(plan);
    }
}
async function localizeData() {
    if (!isEnglish) return;
    english = await read("en.json");
    catalog.patch = catalog.patch.replace("暗黑狂欢","Dark Carnival").replace(/（(\d+) 英雄）/," ($1 heroes)");
    for (const hero of catalog.heroes) {
        hero.zh = hero.name;
        hero.name = hero.en;
        hero.role = english.roles[hero.id];
    }
    const difficulties = {clown:"Clown",jester:"Jester",fool:"Fool",buffoon:"Buffoon",
        puppet_king:"Puppet King",madness:"Madness"};
    for (const level of catalog.difficulties) level.name = difficulties[level.id];
    for (const item of catalog.souvenirs) {
        item.search += " " + item.name + " " + item.effect;
        [item.name,item.effect] = english.relics[item.id];
        atlas.souvenirs[item.id].description = item.effect;
        item.group = "Souvenir";
    }
    const units = {"秒":" s","架":""};
    for (const item of catalog.items) {
        item.search += " " + item.name + " " + item.effect;
        const extra = atlas.augments[item.id];
        const [name,effect,levels,source,fields] = english.augments[item.id];
        Object.assign(item,{name,effect,group:english.groups[item.group]});
        if (item.ability) item.ability = english.skills[item.hero][item.ability];
        Object.assign(extra,{levels,source});
        extra.fields?.forEach((f,i)=>{
            f.name = fields[i];
            f.unit = units[f.unit] ?? f.unit;
        });
    }
    const sources = {"活动图鉴":"Event catalog","好友项目配方":"Community recipe","常规物品表":"Standard item list"};
    for (const item of Object.values(atlas.gear)) {
        const [name,effect,stats] = english.gear[item.id];
        item.search = [item.name, ...item.effects, ...item.stats].join(" ");
        Object.assign(item,{name,stats,group:english.groups[item.group],effects:effect ? [effect] : []});
        for (const recipe of item.recipes) recipe.source = sources[recipe.source];
    }
    for (const path of atlas.exchange) {
        const [name,summary,gains] = english.exchange[path.id];
        path.search = path.name + " " + path.summary;
        Object.assign(path,{name,summary});
        for (const step of path.stepSummary) step.gain = gains[step.nodeId];
    }
    buildNames.notes = english.notes;
    buildNames.skills = english.tips;
    communityBuilds.forEach(translatePlan);
    Object.values(playstyles).forEach(translatePlan);
}

// A reload rebuilds all localized constants. Restore only navigation and filters.
// The same versioned draft, including difficulty and picks, stays in local storage.
languageButton.addEventListener("click",()=>{
    const next = tr("en","zh");
    save();
    try {
        sessionStorage.setItem(resumeKey,JSON.stringify({
            page:state.page,bookOrigin,atlasTab,atlasQuery,groupIndex:groupOrder[atlasTab].indexOf(atlasGroup),
            homeFilter,homeQuery,group,itemQuery,souvenirQuery,scroll:window.scrollY
        }));
        localStorage.setItem(languageKey,next);
        if (location.hash) history.replaceState(null,"",location.pathname);
    } catch { location.hash = next; }
    location.reload();
});
async function resumePage() {
    let prev;
    try {
        prev = JSON.parse(sessionStorage.getItem(resumeKey));
        sessionStorage.removeItem(resumeKey);
    } catch { /* No saved navigation. */ }
    const page = prev?.page === "atlas" ? prev.bookOrigin?.page : prev?.page || state.page;
    if (prev) ({homeFilter,homeQuery}=prev);
    if (page !== "home" && heroes.has(state.last)) await openHero(state.last);
    else home(false);
    if (prev) {
        ({group,itemQuery,souvenirQuery,atlasTab,atlasQuery}=prev);
        atlasGroup = groupOrder[atlasTab][prev.groupIndex] || "";
        if (currentHero) ({opening,pick,result:results})[page]?.();
        if (prev.page === "atlas") {
            showBook();
            bookOrigin = prev.bookOrigin;
        }
        window.scrollTo(0,prev.scroll);
    }
    languageButton.disabled = false;
}
