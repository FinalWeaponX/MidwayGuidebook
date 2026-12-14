"use strict";

// The same notes power both the hero guide and the offline update log.
const heroChanges = {
    mars: [
        tr("竞技场冷却加长，队长能穿墙。斗兽场强化只加持续时间。","Arena has a longer cooldown. Captains can walk through walls. The Colosseum augment only adds duration."),
        tr("热血竞技场各级冷却从 50/45/40 秒调到 55/50/45 秒，神杖仍减 10 秒。队长不会被击退，穿墙时仍会受到矛伤。","Arena of Blood cooldown rose from 50/45/40 to 55/50/45 seconds. Scepter still reduces it by 10 seconds. Captains take spear damage when crossing a wall but are not pushed back."),
        tr("斗兽场保留基础两道墙。专属强化 3 级延长 1 秒，4 级延长 2 秒，不再增加墙数。遇到队长，先看它的移动方向再放圈。","Colosseum retains its two rings. Its augment adds 1 second at level 3 or 2 seconds at level 4. It no longer adds rings. Watch which way a Captain is moving before casting.")
    ],
    venomancer: [
        tr("蛇棒词条同时加攻击和生命。古董池新增亲王短刀。","The ward augment now grants damage and health. Prince’s Knife joins the antique pool."),
        tr("瘟疫守卫攻击力加成从 15/20/25/30 提高到 20/30/40/50，同时增加 50/100/150/200 生命值。","The Plague Ward damage bonus rose from 15/20/25/30 to 20/30/40/50 and now includes 50/100/150/200 extra health."),
        tr("猎鹰战刃移出常规物品池。走合并蛇棒时，优先叠巢瓮，再补守卫攻击与生命。","Falcon Blade left the regular pool. For merged wards, stack Nesting Urn first, then ward damage and health.")
    ],
    arc_warden: [
        tr("乱流、磁场、分身与闪光幽魂都有加强，备选纪念品也换了。","Flux, Magnetic Field, Tempest Double and Spark Wraith were buffed. The flex pool also changed."),
        tr("乱流电容的击退区域伤害从 1.5 倍升到 2 倍。强化从 2 级起生效，额外系数为 0/0.5/1/1.5，额外击退范围为 0/40/80/120。","Flux Capacitor’s knockback area damage rose from 1.5× to 2×. Its augment starts at level 2, adding 0/0.5/1/1.5 to the multiplier and 0/40/80/120 to the knockback radius."),
        tr("双层气泡每层攻击力和攻击距离从 40 提高到 50，两项强化各加 0/15/25/35。调谐核心的额外分身时间从 3 秒提高到 6 秒。","Double Bubble now gives 50 damage and attack range per stack, up from 40. Each augment adds 0/15/25/35. Attunement Core’s bonus duration rose from 3 to 6 seconds."),
        tr("闪光幽魂的攻击作用范围与搜寻范围强化均从 60/90/120/150 提高到 75/125/175/225。","Spark Wraith’s damage and search radius bonuses rose from 60/90/120/150 to 75/125/175/225."),
        tr("备选池加入维生素软糖和幼蛙铃，移出织坊守卫护腿和独轮车。","Gummy Vitamin and Frogling Bell replaced Loomkeeper’s Chausses and Unicycle in the flex pool.")
    ],
    oracle: [
        tr("气运之末前期冷却缩短，反伤和暴击加强，手稿每层增伤降低。","Fortune’s End has a shorter early cooldown. Reflection and crits improved. Manuscripts grant less damage per stack."),
        tr("气运之末冷却从 12/10/8/6 秒降到 9/8/7/6 秒。命运之轮暴击几率从 30% 提高到 35%，暴击伤害强化改为 0/100/150/200%。","Fortune’s End cooldown fell from 12/10/8/6 to 9/8/7/6 seconds. Wheel of Fortune crit chance rose from 30% to 35%. Its crit damage bonus is now 0/100/150/200%."),
        tr("织命者丝线反伤范围从 700 提高到 900，反伤强化改为 0/50/100/150%。织焰火种基础威力从 75% 提高到 90%，专属强化改为 0/20/30/40%。","Fatespinner’s Threads reflect radius rose from 700 to 900, with a 0/50/100/150% reflection bonus. Flameweaver’s Spark base potency rose from 75% to 90%. Its bonus is now 0/20/30/40%."),
        tr("假先知的手稿每层额外增伤的 3、4 级加成从 10% 和 15% 降为 5% 和 10%。","False Prophet’s Manuscripts grant 5% and 10% bonus damage per stack at levels 3 and 4, down from 10% and 15%.")
    ],
    windrunner: [
        tr("强力击更容易叠伤，束缚击增伤多持续 1 秒。","Powershot stacks damage faster. Shackleshot amplifies damage for an extra second."),
        tr("强力击冷却缩减词条从 8/12/16/20% 提高到 10/15/20/25%。巨兽之筋每次击杀提升伤害从 2/4/6/8 提高到 3/5/7/9。","Powershot’s cooldown reduction rose from 8/12/16/20% to 10/15/20/25%. Behemoth’s Sinew now grants 3/5/7/9 damage per kill, up from 2/4/6/8."),
        tr("晴风细绳提供的增伤从 7 秒延长到 8 秒。","Sunbreeze Twine’s damage amplification now lasts 8 seconds, up from 7.")
    ],
    dawnbreaker: [
        tr("三个技能耗蓝降低。守卫之眼进入古董池，黯灭移出常规池。","Three abilities cost less mana. Watcher’s Gaze joined the antique pool and Desolator left the regular pool."),
        tr("星破天惊耗蓝从 110 降到 90，上界重锤从 100/110/120/130 降到 80/90/100/110，天光现世从 150/200/250 降到 125/175/225。","Starbreaker mana cost fell from 110 to 90, Celestial Hammer from 100/110/120/130 to 80/90/100/110, and Solar Guardian from 150/200/250 to 125/175/225."),
        tr("幼蛙铃也已移出备选纪念品池。","Frogling Bell left the flex pool.")
    ],
    gyrocopter: [tr("古董池加入守卫之眼，常规物品池移出黯灭。","Watcher’s Gaze joined the antique pool. Desolator left the regular pool.")],
    bex: [tr("古董池加入朱红长袍，常规物品池移出辉耀。","Vermillion Robe joined the antique pool. Radiance left the regular pool.")],
    troll_warlord: [tr("古董池加入亲王短刀，常规物品池移出猎鹰战刃。","Prince’s Knife joined the antique pool. Falcon Blade left the regular pool.")],
    ursa: [tr("古董池加入亲王短刀，常规物品池移出猎鹰战刃。","Prince’s Knife joined the antique pool. Falcon Blade left the regular pool.")]
};
const refreshChange = tr("阿格隆的幸运胫骨基础刷新概率仍为 25%，专属词条 3、4 级加成从 10% 和 15% 降为 7% 和 12%。","Aggron’s Lucky Tibia retains its 25% base refresh chance. Its level 3 and 4 bonuses fell from 10% and 15% to 7% and 12%.");
const shopChange = {
    item_watchers_gaze:tr("破晓辰星、矮人直升机的古董池新增此物。黯灭移出这两位英雄的常规物品池。","Added to the antique pools for Dawnbreaker and Gyrocopter. Desolator left both regular pools."),
    item_vermillion_robe:tr("贝格至友的古董池新增此物。辉耀移出该英雄的常规物品池。","Added to the antique pool for Bex & Bogg. Radiance left their regular pool."),
    item_princes_knife:tr("巨魔战将、熊战士、剧毒术士的古董池新增此物。猎鹰战刃移出这三位英雄的常规物品池。","Added to the antique pools for Troll Warlord, Ursa and Venomancer. Falcon Blade left their regular pools.")
};
const flintlocksTooltip7030 = tr("当时的英文说明改为神枪在手触发时，被命中的目标射出弹无虚发，造成原技能 25% 的伤害。该版本未发现对应数值变动，无法据此确认跳弹限制已移除。","The revised English tooltip said each Gunslinger target fired a Dead Shot for 25% of its normal damage. Build 7030 had no corresponding value change. This did not confirm that ricochet limits were removed.");
const recentChanges = {
    ursa: [tr("神杖激怒改按百分比缩短冷却。","Scepter now reduces Enrage cooldown by a percentage."),tr("神杖将冷却固定为 30 秒的算法改为按等级缩短约 33.33%／25%／14.29%。基础冷却仍为 45／40／35 秒，不计其他强化时，神杖后各级仍约 30 秒。","Scepter now cuts cooldown by roughly 33.33%/25%/14.29% instead of setting it to 30 seconds. Base cooldown remains 45/40/35 seconds. With Scepter alone it is still about 30 seconds at all levels.")],
    muerta: [tr("神射手燧发枪的伤害倍率从 25% 提高到 50%。","Deadeye Flintlocks damage increased from 25% to 50%."),
        tr("神枪在手触发时，每个被命中的目标都会射出弹无虚发。伤害从原技能的 25% 提高到 50%。冷却仍为 4 秒，弹跳威力强化在 3 级和 4 级仍分别提供 10% 和 15%。","When Gunslinger procs, each target hit fires a Dead Shot. Its damage increased from 25% to 50% of Dead Shot’s normal damage. The cooldown is still 4 seconds. Bounce Strength still grants 10% at level 3 and 15% at level 4.")]
};
function heroPatch(hero) {
    const newer=recentChanges[hero];
    const note=newer ? [newer[0],newer[1],...(heroChanges[hero]||[]).map(x=>tr("12 月 12 日 · ","Dec 12 · ")+x)] : heroChanges[hero];
    if (!note) return "";
    const day=hero==="muerta"?14:newer?13:12;
    const intro=`<b>${tr(`12 月 ${day} 日更新`,`Dec ${day} update`)}</b> ${esc(note[0])}`;
    return note.length>1
        ? `<details class="patch-note"><summary>${intro}</summary>${paragraphs(note.slice(1))}</details>`
        : `<p class="patch-note">${intro}</p>`;
}
function periodComparison(stats) {
    if (!stats?.prior && !stats?.interim && !stats?.previous) return "";
    const periods=[[tr("12 月 11 日起至 7028 前","Dec 11 to build 7028"),stats.prior],[tr("7028 期间","Build 7028"),stats.interim],[tr("7029 期间","Build 7029"),stats.previous],[tr("7030 更新后","Since 7030"),stats]];
    return `<div class="periods"><b>${(isEnglish ? `Same core build and difficulty` : `本难度 · 相同核心搭配`)}</b>${periods.map(([title,record])=>{
        const result=record?.n ? `${(isEnglish ? `${record.wins}/${record.n} wins · ${(100*record.wins/record.n).toFixed(1)}%${record.n<lowSample?tr("（低样本）"," (small sample)"):""}` : `${record.wins}/${record.n} 通关 · ${(100*record.wins/record.n).toFixed(1)}%${record.n<lowSample?tr("（低样本）"," (small sample)"):""}`)}` : tr("暂无记录","No records");
        return `<div><span>${title}</span><span>${result}</span></div>`;
    }).join("")}<small>${(isEnglish ? `Grouped by start time. Party composition and difficulty mix can affect the results.` : `按开局时间分组。队伍构成和难度分布也会影响结果。`)}</small></div>`;
}
