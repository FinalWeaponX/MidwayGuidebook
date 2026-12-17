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
    muerta: [tr("神枪手燧发枪的伤害倍率从 25% 提高到 50%。","Deadeye Flintlocks damage increased from 25% to 50%."),
        tr("神枪在手触发时，每个被命中的目标都会射出弹无虚发。伤害从原技能的 25% 提高到 50%。当时冷却为 4 秒，7035 已缩短至 2 秒。弹跳威力强化在 3 级和 4 级仍分别提供 10% 和 15%。","When Gunslinger procs, each target hit fires a Dead Shot. Its damage increased from 25% to 50% of Dead Shot’s normal damage. The cooldown was 4 seconds in this build. Build 7035 later cut it to 2 seconds. Bounce Strength still grants 10% at level 3 and 15% at level 4.")]
};
// Share each verified change across the log, hero summary and detail sheets.
const changes7033 = [
    {hero:"lina", target:"item_dark_carnival_relic_dancing_dragon",
     kind:tr("强化","Augments"), label:tr("莉娜 · 龙翼","Lina · Dragon Wings"), aliases:"火女 Light Strike Array",
     headline:tr("龙翼距离不变，光击阵加成降低。","Dragon Wings keeps its range but grants smaller, weaker arrays."),
     text:tr("龙破斩仍每 250 距离触发一次光击阵。3／4 级强化仍加 250／500 施法距离，半径与伤害加成从 25／50 降至 10／20 个百分点。算上基础值，单条分别为 60%／70%，额外施法距离为 350／600。",
             "Dragon Slave still triggers an array every 250 units. Level 3/4 still adds 250/500 cast range, but the radius and damage bonus fell from 25/50 to 10/20 percentage points. One copy gives 60%/70% of normal radius and damage and 350/600 total bonus range.")},
    {hero:"gyrocopter", target:"item_dark_carnival_relic_aviators_radio",
     kind:tr("强化","Augments"), label:tr("矮人直升机 · 飞行员电台","Gyrocopter · Aviator’s Radio"), aliases:"飞机 Aviator's Radio",
     headline:tr("电台引导的召唤飞弹威力翻倍。","Aviator’s Radio doubles the power of its triggered strike."),
     text:tr("追踪导弹命中触发的召唤飞弹，伤害和减速持续时间从原技能的 30% 提到 60%。3／4 级强化从加 20／30 改为加 30／40 个百分点，单条达到 90%／100%。",
             "The Call Down strike triggered by Homing Missile now deals 60% of normal damage and slows for 60% of the usual duration, up from 30%. Level 3/4 adds 30/40 points instead of 20/30, bringing both to 90%/100%.")},
    {hero:"sniper", target:"item_dark_carnival_relic_sawed_off_barrel",
     kind:tr("强化","Augments"), label:tr("狙击手 · 截短枪管","Sniper · Sawed-off Barrel"), aliases:"火枪 dwarf",
     headline:tr("主动爆头更频繁，爆头伤害翻倍。","Active Headshot hits harder and is available more often."),
     text:tr("主动爆头冷却从 10 秒降到 8 秒，耗蓝从 50 降到 40。爆头伤害倍率为 2，单条 3／4 级强化再加 0.25／0.5，达到 2.25／2.5 倍。该倍率只计算爆头伤害。",
             "Active Headshot now costs 40 mana instead of 50 and has an 8-second cooldown, down from 10. Headshot damage starts at 2×. A level 3/4 augment adds 0.25/0.5 for a total of 2.25×/2.5×. This multiplier applies to Headshot damage only.")},
    {hero:"kez", target:"item_dark_carnival_relic_resonant_uchigatana",
     kind:tr("强化","Augments"), label:tr("凯 · 共鸣打刀与回音重斩","Kez · Resonant Uchigatana and Echo Slash"), aliases:"鸟人 武士",
     headline:tr("回音重斩的额外攻击次数改从共鸣打刀拿。","Get extra Echo Slash strikes from Resonant Uchigatana."),
     text:tr("单独加攻击次数的词条停止掉落。共鸣打刀 3／4 级保留宽度加成，另加 1／2 次攻击，攻击间隔缩短 10%／20%。基础间隔为 1.2 秒，对应天赋可再缩短 50%。",
             "The standalone extra-strikes augment no longer drops. Level 3/4 Uchigatana keeps its width bonus, adds 1/2 strikes and cuts the interval by 10%/20%. The base interval is 1.2 seconds, with a 50% reduction from the corresponding talent.")},
    {hero:"kez", target:"item_dark_carnival_affix_kez_shodo_sai_sai_proc_vuln_chance",
     kind:tr("强化","Augments"), label:tr("凯 · 翔影之钗","Kez · Shodo Sai"), aliases:"鸟人",
     text:tr("致命一击基础几率按技能等级为 22%／23%／24%／25%。强化由加 3／4／5／6 调至加 3／5／7／9 个百分点。",
             "Base critical chance is 22%/23%/24%/25% by ability level. The augment now adds 3/5/7/9 percentage points, up from 3/4/5/6.")},
    {hero:"kunkka", target:"item_dark_carnival_relic_claddish_cutlass",
     kind:tr("强化","Augments"), label:tr("昆卡 · 克拉狄什弯刀","Kunkka · Claddish Cutlass"), aliases:"船长 水刀",
     headline:tr("水刀多了充能，朗姆酒延后结算的比例降低。","More Tidebringer charges, less damage delayed by Rum."),
     text:tr("3／4 级弯刀强化额外提供 1／2 次潮汐使者充能。加上纪念品自带的 2 次，单条共 3／4 次。每层移速、攻击力和叠层上限的加成仍在。",
             "Level 3/4 adds 1/2 Tidebringer charges. With the two from the souvenir, that gives 3/4 charges. Speed, damage per stack and max-stack bonuses remain.")},
    {hero:"kunkka", target:"item_dark_carnival_affix_kunkka_admirals_rum_ghostship_absorb_AbilityCooldown",
     kind:tr("强化","Augments"), label:tr("昆卡 · 统帅朗姆酒","Kunkka · Admiral’s Rum"), aliases:"船长",
     text:tr("延后结算伤害的强化由 6%／9%／12%／15% 降至 3%／5%／7%／9%。同一词条的冷却缩减仍是 8%／12%／16%／20%。",
             "The delayed damage bonus fell from 6%/9%/12%/15% to 3%/5%/7%/9%. The same augment still reduces cooldown by 8%/12%/16%/20%.")},
    {hero:"spirit_breaker", target:"item_dark_carnival_relic_heavy_dice",
     kind:tr("强化","Augments"), label:tr("裂魂人 · 重铅骰子","Spirit Breaker · Heavy Dice"), aliases:"白牛",
     headline:tr("重击能回血，护手能追击更久。","Bashes now heal, and Gauntlets extend the chase."),
     text:tr("巨力重击新增 50% 伤害吸血。3／4 级强化保留再次重击几率加成，另加 10／20 个百分点的重击吸血，单条达到 60%／70%。",
             "Greater Bash now heals for 50% of its damage. The level 3/4 augment retains its rebash bonus and adds 10/20 points of bash lifesteal, reaching 60%/70% with one copy.")},
    {hero:"spirit_breaker", target:"item_dark_carnival_relic_planeshifting_gauntlets",
     kind:tr("强化","Augments"), label:tr("裂魂人 · 位面迁跃护手","Spirit Breaker · Planeshifting Gauntlets"), aliases:"白牛",
     text:tr("幽冥一击后虚无 6 秒，攻速加成从 40 提至 75，新增 75 移速和 25% 随机效果触发几率加成。3／4 级强化延长 0.5／1 秒，攻速与移速各再加 50／75。",
             "For 6 seconds after Nether Strike, bonus attack speed rises from 40 to 75. Gain 75 movement speed and a 25% boost to proc chance. Level 3/4 adds 0.5/1 second and another 50/75 to both speeds.")},
    {hero:"dawnbreaker", target:"item_dark_carnival_relic_sunward_armor",
     kind:tr("强化","Augments"), label:tr("破晓辰星 · 向阳战甲","Dawnbreaker · Sunward Armor"), aliases:"大锤",
     headline:tr("反击词条改为 3 级生效。","Counter chance now starts at level 3."),
     text:tr("反击几率加成从 4／8／12／16 改为 0／0／10／20 个百分点。基础 17%，单条 3／4 级分别为 27%／37%。前两级不再增加几率。",
             "The bonus changed from 4/8/12/16 to 0/0/10/20 percentage points. Counter chance stays at 17% for the first two levels and reaches 27%/37% with one level 3/4 copy.")},
    {hero:"ursa", target:"",
     kind:tr("英雄","Heroes"), label:tr("熊战士 · 怒意狂击","Ursa · Fury Swipes"), aliases:"拍拍熊",
     headline:tr("怒意狂击满级可叠 8 层。","Fury Swipes now stacks up to eight times at max level."),
     text:tr("基础层数上限由固定 6 层改为随技能等级变化的 5／6／7／8 层。1 级少一层，2 级不变，3／4 级多一层和两层。",
             "The base cap changed from 6 at all levels to 5/6/7/8. That is one fewer at level 1, no change at level 2 and one or two more at levels 3 and 4.")},
    {hero:"troll_warlord", target:"item_dark_carnival_affix_troll_warlord_whirling_axes_AbilityCooldown_AbilityManaCost",
     kind:tr("英雄","Heroes"), label:tr("巨魔战将 · 神杖旋风飞斧","Troll Warlord · Whirling Axes and Scepter"), aliases:"巨魔 飞斧 0CD 零冷却 无限飞斧 神杖",
     headline:tr("飞斧旧版 0 CD 循环失效。","The old zero-cooldown axes loop is gone."),
     text:tr("近战和远程飞斧的基础冷却各为 9 秒。神杖从固定减 5 秒改为缩短 50%，单算神杖从 4 秒变为 4.5 秒。戏法短斧切形态后首击的 3 秒冷却另算。",
             "Both casts have a 9-second cooldown. Scepter now halves it instead of subtracting 5 seconds, taking each from 4 to 4.5 seconds with Scepter alone. Trick Hatchets has a separate 3-second cooldown.")},
    {hero:"troll_warlord", target:"",
     kind:tr("修复","Fixes"), label:tr("巨魔战将 · 旧版飞斧 0 CD 流","Troll Warlord · Old zero-cooldown axes loop"), aliases:"巨魔 神杖 零CD 0CD 无限飞斧 Whirling Axes",
     report:"https://www.reddit.com/r/DotA2/comments/1yl4ar6/i_think_troll_warlord_0_cooldown_axes_got_nerfed/",
     text:tr("社区玩家反馈，过去叠冷却后连续施放飞斧的打法已失效。客户端能确认神杖计算方式改动，未见 Valve 单独发布修复公告。实战建议交替施放，冷却期间接普攻。",
             "Players report that stacking cooldown reduction no longer sustains the old nonstop axes loop. The client confirms the Scepter change. We found no separate Valve fix notice. Alternate casts and attack between them.")},
    {hero:"", target:"item_dark_carnival_relic_admirals_cutlass",
     kind:tr("强化","Augments"), label:tr("海军上将的弯刀","Admiral’s Cutlass"), aliases:"共享弯刀",
     text:tr("基础冷却由 13 秒降至 10 秒。额外攻击力与分裂伤害词条在 3／4 级新增 10%／20% 冷却缩减，单条后为 9／8 秒。",
             "Base cooldown fell from 13 to 10 seconds. The bonus damage and cleave augment now also cuts cooldown by 10%/20% at level 3/4, bringing it to 9/8 seconds.")},
    {hero:"", target:"item_dark_carnival_relic_wild_raptors",
     kind:tr("强化","Augments"), label:tr("斯洛姆哨","Slom Whistle"), aliases:"猛禽",
     text:tr("俯冲伤害从 5 加 60% 力量提高到 5 加 75% 力量。3／4 级强化额外加 10／20 点伤害与 50%／75% 力量。单条后分别为 15 加 125% 力量、25 加 150% 力量。",
             "Dive damage rose from 5 plus 60% of strength to 5 plus 75%. Level 3/4 adds 10/20 damage and 50%/75% of strength. With one copy the totals are 15 plus 125% or 25 plus 150% of strength.")},
    {hero:"void_spirit", target:"item_dark_carnival_relic_aether_echoes",
     kind:tr("强化","Augments"), label:tr("虚无之灵 · 以太回响","Void Spirit · Aether Echoes"), aliases:"紫猫",
     headline:tr("以太回响新增传送距离参数。","Aether Echoes gains a teleport distance parameter."),
     text:tr("客户端新增 200 距离的传送参数，未写明短距离位移的判定条件。残阴持续 4 秒，伤害与牵引持续时间仍为 70%。",
             "A new teleport distance parameter is set to 200. The client does not specify how short moves are evaluated. Remnants still last 4 seconds with 70% damage and pull duration.")},
    {hero:"largo", target:"item_dark_carnival_relic_death_ward",
     kind:tr("强化","Augments"), label:tr("朗戈 · 巫毒杖","Largo · Voodoo Staff"), aliases:"青蛙",
     headline:tr("巫毒杖移出朗戈的备选池。","Voodoo Staff left Largo’s flex pool."),
     text:tr("朗戈的备选纪念品池不再列出巫毒杖。其他英雄的巫毒杖配置没有这一调整。",
             "Voodoo Staff was removed from Largo’s flex souvenir pool. Other heroes’ Voodoo Staff pools are unchanged.")},
    {hero:"mars", target:"item_dark_carnival_relic_froglings",
     kind:tr("强化","Augments"), label:tr("玛尔斯 · 幼蛙铃","Mars · Frogling Bell"), aliases:"马尔斯",
     headline:tr("幼蛙铃移出玛尔斯的备选池。","Frogling Bell left Mars’s flex pool."),
     text:tr("玛尔斯的备选池移除了幼蛙铃。其他英雄仍按各自的主池与备选池获得。",
             "Frogling Bell is no longer in Mars’s flex pool. Other heroes retain their own main and flex pools.")},
    {hero:"", target:"item_kaya_and_sange",
     kind:tr("装备","Items"), label:tr("散慧对剑 · 魔法消耗降低","Kaya and Sange · Mana cost reduction"), aliases:"慧光 散华",
     text:tr("魔法消耗降低现在会获得装备属性加成。基础说明仍是 25%，实际数值需看当前装备等级。",
             "Mana cost reduction now benefits from item stat scaling. The listed base remains 25%. Check the current item level for its actual value.")},
    {hero:"", target:"",
     kind:tr("关卡","Encounters"), label:tr("首领 · 真视","Bosses · True Sight"), aliases:"Boss 反隐",
     text:tr("迷乱奇境新增首领真视，配置半径为 3500。靠隐身保命时，先拉开与首领的距离。",
             "Bosses gained True Sight with a configured radius of 3,500. Create distance before relying on invisibility for safety.")},
    {hero:"bex", target:"item_dark_carnival_relic_curse_whistle",
     kind:tr("说明","Tooltips"), label:tr("贝格至友 · 诅咒口哨与技能说明","Bex & Bogg · Curse Whistle and tooltips"), aliases:"小贝",
     headline:tr("诅咒口哨说明补全了技能名。","Curse Whistle now names the full ability."),
     text:tr("诅咒口哨明确对应舒格斯尖啸。英文说明补充疯狂值的衰减、额外攻速、邪异之握的移速减缓及牵引结束效果。未发现对应数值改动。",
             "Curse Whistle now names Shriek of Shuggoth. English tooltips clarify Madness decay, bonus attack speed, movement slow and the end of the Eldritch Grasp pull. No matching balance changes were found.")}
];
const changes7035 = [
    {hero:"muerta", target:"item_dark_carnival_relic_deadeye_flintlocks",
     label:tr("琼英碧灵 · 神枪手燧发枪","Muerta · Deadeye Flintlocks"), aliases:"奶绿 神射手燧发枪 Muerta Deadeye Flintlocks",
     headline:tr("神枪手燧发枪冷却缩短至 2 秒","Deadeye Flintlocks now has a 2-second cooldown"),
     text:tr("冷却从 4 秒缩短到 2 秒。冷却结束后，下次触发神枪在手时，每个被命中的目标都会射出弹无虚发，伤害仍为原技能的 50%。弹跳威力在 3 级和 4 级分别增加 10% 和 15%。",
             "Cooldown reduced from 4 seconds to 2. Once it’s ready, the next Gunslinger proc makes each target hit fire a Dead Shot for 50% of its normal damage. Bounce Strength still adds 10% at level 3 and 15% at level 4.")},
    {target:"item_dark_carnival_relic_supernova",
     label:tr("凤凰余烬","Phoenix Ash"), aliases:"凤凰蛋 物品禁用 Phoenix Ash mute",
     text:tr("物品被禁用时，阵亡仍能触发凤凰余烬。每回合限一次，恒星持续 6 秒，基础生命仍为 8 格。",
             "Phoenix Ash can now trigger on death even when your items are muted. It still triggers once per round. The sun lasts 6 seconds and starts with 8 hit points.")}
];
function patchDetail(id) {
    const recent = changes7035.find(row=>row.target===id);
    if (recent) return detailSection(tr("12 月 16 日更新 · 7035","Dec 16 update · 7035"),paragraphs([recent.text]));
    const axes=/^item_dark_carnival_(?:relic_(?:trick_hatchets|berserkers_kit)|affix_troll_warlord_whirling_axes_.*)$/.test(id);
    const row = changes7033.find(entry=>axes ? entry.hero==="troll_warlord" && entry.target : entry.target === id);
    return row ? detailSection(tr("12 月 15 日更新 · 7033","Dec 15 update · 7033"),paragraphs([row.text])) : "";
}
function heroPatch(hero) {
    const recent=changes7035.find(row=>row.hero===hero);
    if (recent) return `<details class="patch-note"><summary><b>${tr("12 月 16 日更新","Dec 16 update")}</b> ${esc(recent.headline)}</summary>${paragraphs([recent.text])}</details>`;
    const current=changes7033.filter(row=>row.hero===hero);
    const newer=recentChanges[hero];
    const note=newer ? [newer[0],newer[1],...(heroChanges[hero]||[]).map(x=>tr("12 月 12 日 · ","Dec 12 · ")+x)] : heroChanges[hero];
    const day=hero==="muerta"?14:newer?13:12;
    if (current.length) {
        const old=note ? note.slice(1).map(line=>tr(`12 月 ${day} 日 · `,`Dec ${day} · `)+line) : [];
        return `<details class="patch-note"><summary><b>${tr("12 月 15 日更新","Dec 15 update")}</b> ${esc(current[0].headline)}</summary>${paragraphs([...current.map(row=>row.text),...old])}</details>`;
    }
    if (!note) return "";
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
