"use strict";

// Local calendar days are UTC+8. Each revision opens its own public diff.
const eventHistory = [
    {build: 7052, day: 24, sha: "e191b762894441f1742a056d0c7ea36ea74cc3f0",
     title: tr("客户端和服务器维护，玩法数值未见变化","Client and server maintenance · No balance changes found"), notes: [
        [tr("维护","Maintenance"),tr("迷乱奇境 · 装备池、纪念品与强化","Midway of Madness · Item pools, souvenirs and augments"),
         tr("此次更新替换了客户端和服务器程序。31 位英雄的装备池、186 件纪念品与 846 条强化均未见调整。公开记录未列出具体修复，所有构筑沿用原来的录像统计起点。","The client and server binaries were updated. We found no changes to the item pools for all 31 heroes, the 186 souvenirs or the 846 augments. The public record lists no specific fixes. All builds keep their existing replay windows."),"特价装备 古董 程序更新 server maintenance"]]},
    {build: 7049, day: 23, sha: "1151a0e9a7b96a5939ef259e7c0b99f480939556",
     title: tr("物品文件更新，活动装备池不变","Item data updated · Same event item pools"), notes: [
        [tr("维护","Maintenance"),tr("迷乱奇境 · 装备与纪念品","Midway of Madness · Items and souvenirs"),
         tr("游戏更新了物品文件和服务器程序。31 位英雄的常规装备、古董和特价装备池均未变化。纪念品与强化数值也未见调整，所有构筑沿用原来的录像统计起点。","The item data file and server binaries changed. All 31 heroes keep the same regular items, antiques and special offers. We found no changes to souvenir or augment values. Each build keeps its existing replay window."),"商店 限时特价 英雄 装备池 items_game shop"]]},
    {build: 7048, day: 23, sha: "42a295bc4f2764ecb82c8a80c5e9207167c0559a",
     title: tr("粒子系统更新","Particle system update"), notes: [
        [tr("维护","Maintenance"),tr("特效 · 粒子模拟","Effects · Particle simulation"),
         tr("客户端更新了与粒子清理和 GPU 模拟有关的诊断信息。公开记录未说明是否修复了特定技能的特效问题。","The client updated diagnostic messages for particle cleanup and GPU simulation. The public changes do not identify a fix for any specific ability effect."),"特效 粒子 particles"]]},
    {build: 7047, day: 23, sha: "cc10a90fad3acf670f994feda0ab1b704a9a9ce4",
     title: tr("服务器程序更新","Server update"), notes: [
        [tr("维护","Maintenance"),tr("迷乱奇境 · 服务器","Midway of Madness · Server files"),
         tr("本次更新替换了服务器程序。公开文件中未见迷乱奇境的平衡调整，也没有可确认的具体修复清单。","The server binaries were updated. The public files show no event balance changes and do not specify which bugs, if any, were fixed."),"服务端 server"]]},
    {build: 7046, day: 22, sha: "5a049b392a440684bc0501452aa01e951963357f",
     title: tr("简中说明补全，玩法数值未见调整","Updated translations and tooltips · No balance changes found"), notes: [
        [tr("说明","Tooltips"),tr("选人界面 · 近期改动","Hero selection · Recent Changes"),
         tr("简中客户端已收录两组共 292 条近期改动，包含此前版本的调整。7046 的公开配置未显示新的英雄、纪念品或强化数值变动，录像继续按各自原来的起点累加。","The Simplified Chinese client now lists 292 notes in two groups, including changes from earlier builds. The public files for 7046 show no new hero, souvenir or augment balance changes. Each build keeps its existing replay window."),"中文 翻译 本地化 简体中文 localization"],
        [tr("说明","Tooltips"),tr("巨魔战将 · 狂战士器具","Troll Warlord · Berserker’s Kit"),
         tr("中文说明补上了飞斧的即时攻击。每命中一个敌人，对其进行一次 50% 伤害的攻击。远程飞斧必定残废，近战飞斧必定诱捕。飞斧的神杖基础冷却仍为 4.5 秒。","The Chinese tooltip now mentions the instant attack for 50% damage against each enemy hit. Ranged axes always maim and melee axes always ensnare. With Aghanim’s Scepter, the base cooldown remains 4.5 seconds."),"狂战士套件 旋风飞斧 0CD Whirling Axes"],
        [tr("说明","Tooltips"),tr("裂魂人 · 沉重骰子","Spirit Breaker · Heavy Dice"),
         tr("巨力重击按造成伤害的 65% 治疗裂魂人。重击结束时，再次重击同一目标的几率为巨力重击触发几率的 75%，并非固定 75%。本次补全了中文治疗说明。","The Chinese tooltip now includes the heal for 65% of Greater Bash damage. Each bash can trigger another against the same target at 75% of Greater Bash’s proc chance, not a flat 75% chance."),"重铅骰子 吸血 白牛 Greater Bash"],
        [tr("说明","Tooltips"),tr("长盾与炎阳纹章 · 护盾叠加","Pavise and Solar Crest · Stacking barriers"),
         tr("不同英雄的长盾和炎阳纹章施加的物理护盾可以叠加。不同英雄施加的日耀效果也可叠加。长盾的中文说明现已明确这一点。","Physical barriers from Pavises and Solar Crests owned by different heroes stack. Shine effects from different heroes also stack. The Chinese Pavise tooltip now explains the interaction."),"日耀 Shine 保护"]],
    },
    {build: 7045, day: 19, sha: "a8e2e7c15dde7469cdb35a8440b36f402cc32590",
     title: tr("客户端与服务器更新，叠巢瓮仍为 85%","Client and server update · Nesting Urn stays at 85%"), notes: [
        [tr("维护","Maintenance"),tr("迷乱奇境 · 平衡数据","Midway of Madness · Balance data"),
         tr("更新了客户端和服务器程序。未见新的活动平衡改动。剧毒的叠巢瓮仍按总最大生命值和总攻击力的 85% 合并，沿用 7041 起的录像。","Client and server binaries were updated. No further event balance changes were found. Venomancer’s Nesting Urn still inherits 85% of combined max health and attack damage. Its replay window still starts at 7041."),"剧毒术士 合并蛇棒 Venomancer Nesting Urn"]]},
    {build: 7044, day: 19, sha: "a6846078c37ce3f64bb79f5d2e8cae51a21718f1",
     title: tr("中立生物技能栏和网络数据处理","Neutral ability slots and network handling"), notes: [
        [tr("说明","Tooltips"),tr("陈 · 中立生物技能栏","Chen · Neutral ability slots"),
         tr("七种中立生物的升级被动移至第五格，为陈的技能留出第四格。此项属于基础游戏，未见迷乱奇境的技能数值调整。","Seven neutral units now use slot five for their upgrade passive, freeing slot four for Chen’s abilities. This is a base-game change. No event ability values changed."),"野怪 Chen neutrals"],
        [tr("维护","Maintenance"),tr("网络与文本","Networking and localization"),
         tr("引擎增加了网络实体数据异常时的检查，并更新了部分语言的活动剧情文本。","The engine added checks for invalid network entity data. Some translations of the event story were updated."),"network"]]},
    {build: 7043, day: 19, sha: "0d0e604596ce95e4cad41c9721d94a50e3650a99",
     title: tr("客户端和服务器维护","Client and server maintenance"), notes: [
        [tr("维护","Maintenance"),tr("程序文件","Game binaries"),
         tr("客户端与服务器程序均有更新。公开配置未显示迷乱奇境的英雄、纪念品或强化数值变化。","Client and server binaries changed. The public event files show no new hero, souvenir or augment balance changes."),""]]},
    {build: 7042, day: 19, sha: "714cb4cc357d966f5885d925b7bd32c47386587c",
     title: tr("服务器维护","Server maintenance"), notes: [
        [tr("维护","Maintenance"),tr("服务器文件","Server files"),
         tr("服务器程序更新，未见活动平衡数据变动。具体修复内容未公布。","Server binaries changed. No event balance changes were found. Specific fixes were not disclosed."),""]]},
    {build: 7041, day: 18, sha: "6b7e8b19cf7bc6bec917a9c9b6a3adef253d7edc",
     title: tr("剧毒术士 · 叠巢瓮合并比例回调","Venomancer · Nesting Urn rollback"),
     notes: [urnRollback.slice(0,4)]},
    {build: 7038, day: 18, sha: "15d26bba686c7c9de9f02a3ead5484dd23653fd7",
     title: tr("隐藏关、净化降价与 38 件纪念品","Hidden stage, cheaper cleansers and 38 souvenir changes"),
     notes: changes7038.map(row=>row.slice(0,4))},
    {build: 7037, day: 17, sha: "ba87ffd5ee59a7e744ad700e259c3902a7032c6b",
     title: tr("百戏大王模型更新，未见平衡改动","Ringmaster model update, no new balance changes found"), notes: [
        [tr("说明","Tooltips"),tr("百戏大王 · 护甲模型","Ringmaster · Armor model"),
         tr("更新了百戏大王的护甲模型以及客户端和服务器文件。公开配置中未发现新的英雄、纪念品或强化数值改动，录像统计沿用各自的起算版本。","The update changed Ringmaster’s armor model and client and server files. No further hero, souvenir or augment balance changes were found in the public data. Replay windows stay unchanged."),"Ringmaster Cursed Cogliacci"]]},
    {build: 7035, day: 16, sha: "397eee03046d14317770b141a0281f5f0800d9a1",
     title: tr("燧发枪冷却减半，凤凰余烬与复活调整","Flintlocks cooldown halved, Phoenix Ash and Respawn changes"), notes: [
        ...changes7035.map(row=>[tr("强化","Augments"),row.label,row.text,row.aliases]),
        [tr("英雄","Heroes"),tr("复活 · 沉默期间可用","Respawn · Usable while silenced"),
         tr("沉默期间也能使用复活。落点仍须在友方英雄或自身复活点的 500 距离内。","You can now use Respawn while silenced. The target point must still be within 500 units of an allied hero or your own respawn point."),"Respawn silence"]]},

    {build: 7034, day: 15, sha: "515b8c96e5fa643afa442ce969f49e7e892f7a8e",
     title: tr("等待玩家阶段与本地化调整","Waiting for players and localization"), notes: [
        [tr("说明","Tooltips"), tr("迷乱奇境 · 开局等待","Midway of Madness · Waiting for players"),
         tr("客户端调整了等待玩家时的计时与播报记录，并更新多语言资源。未发现新的英雄、纪念品或强化数值改动。下方 7033 收录本次平衡更新。","The client changed how it tracks waiting time and announcer lines and refreshed localization files. No additional hero, souvenir or augment values changed. See 7033 for the balance update.")]
     ]},
    {build: 7033, day: 15, sha: "0e2fd9c450a5dffe32bbe23662e30345263387fd",
     title: tr("巨魔飞斧冷却调整、龙翼削弱、电台加强与首领真视","Whirling Axes cooldown, Dragon Wings nerf, Radio buff and boss True Sight"),
     notes: changes7033.map(row=>[row.kind,row.label,row.text,row.aliases,row.report])},
    {build: 7031, day: 14, sha: "2af36a014f495112bab67369f5230f57bb971aac",
     title: tr("神枪手燧发枪加强与两项社区修复反馈","Deadeye Flintlocks buff and two community-reported fixes"), notes: [
        [tr("强化","Augments"), tr("琼英碧灵 · 神枪手燧发枪","Muerta · Deadeye Flintlocks"), recentChanges.muerta[1], "奶绿 Muerta Deadeye Flintlocks"],
        [tr("修复","Fixes"), tr("祈求者 · 属性异常","Invoker · Stat stacking"),
         tr("社区反馈已修复。此前祈求者的生命和魔法上限可能异常叠加。尚未见 Valve 公告确认。","Players report that Invoker’s maximum health and mana no longer stack abnormally. Valve has yet to confirm the fix."), "卡尔 Invoker BUG",
         "https://github.com/ValveSoftware/Dota2-Gameplay/issues/38282#issuecomment-7694302014"],
        [tr("修复","Fixes"), tr("达贡之神力 · 金币异常","Dagon · Excess gold"),
         tr("社区反馈已修复。此前出售升级后的达贡之神力可能获得异常金币。尚未见 Valve 公告确认。","The community reports a fix for excessive gold from selling upgraded Dagons. Valve has yet to confirm the fix."), "大根 红杖 刷钱 Dagon BUG",
         "https://finargot.ru/blog/valve-pofiksili-abuzy-s-dagonami-i-invokerom-v-balagane-bezumiya-11308"],
    ]},
    {build: 7030, day: 13, sha: "0e84057648b457117a73390f7bc6299cc03e7eb2",
     title: tr("激怒冷却与尖牙怪狂暴","Enrage cooldown and Toothy Toothums’ rage"), notes: [
        [tr("英雄","Heroes"), tr("熊战士 · 激怒","Ursa · Enrage"), recentChanges.ursa[1]],
        [tr("关卡","Encounters"), tr("尖牙怪 Mk2 · 狂暴","Toothy Toothums Mk2 · Rage"), tr("噬魂鬼机关的狂暴伤害阈值从最大生命的 35% 降至 30%。停止受击 1 秒后，怒气初始衰减从每秒 1% 提高到 4%，上限仍为每秒 10%。","The Lifestealer automaton’s damage threshold fell from 35% to 30% of max health. After 1 second without a hit, the initial rage drain rose from 1% to 4% per second. The cap remains 10% per second.")],
        [tr("说明","Tooltips"), tr("琼英碧灵 · 神枪手燧发枪","Muerta · Deadeye Flintlocks"), flintlocksTooltip7030, "奶绿 Muerta Deadeye Flintlocks"],
    ]},
    {build: 7029, day: 12, sha: "36a7355f7275e2cde0d4a96a35a610b21ade9af8",
     title: tr("蛇棒加强，幸运胫骨刷新削弱","Stronger wards and fewer Lucky Tibia refreshes"), notes: [
        [tr("强化","Augments"), tr("剧毒术士 · 瘟疫守卫","Venomancer · Plague Ward"), heroChanges.venomancer[1]],
        [tr("强化","Augments"), tr("阿格隆的幸运胫骨","Aggron’s Lucky Tibia"), refreshChange],
        [tr("关卡","Encounters"), tr("菁英 · 力量吸取与笨手笨脚","Elites · Strength drain and nets"), tr("每秒吸取的力量从 10 降至 3，力量下限从 40% 提高到 60%。网的触发距离从 600 提高到 800，延迟 1.5 秒生效，半径 200。","Strength drain fell from 10 to 3 per second. The minimum rose from 40% to 60%. Net trigger range rose from 600 to 800. Nets now take effect after 1.5 seconds in a radius of 200.")],
    ]},
    {build: 7028, day: 12, sha: "62688d536bdc3e2541998c9ed3feda5ecc447c65",
     title: tr("玛尔斯竞技场削弱，四位英雄加强","Mars arena nerf and four hero buffs"), notes: [
        [tr("英雄","Heroes"), tr("玛尔斯 · 热血竞技场","Mars · Arena of Blood"), heroChanges.mars[1]],
        [tr("强化","Augments"), tr("玛尔斯 · 斗兽场","Mars · Colosseum"), heroChanges.mars[2]],
        [tr("英雄","Heroes"), tr("天穹守望者 · 乱流、磁场与分身","Arc Warden · Flux, field and doubles"), heroChanges.arc_warden.slice(1).join("")],
        [tr("英雄","Heroes"), tr("神谕者 · 气运之末与纪念品","Oracle · Fortune’s End and souvenirs"), heroChanges.oracle.slice(1).join("")],
        [tr("英雄","Heroes"), tr("风行者 · 强力击与束缚击","Windranger · Powershot and Shackleshot"), heroChanges.windrunner.slice(1).join("")],
        [tr("英雄","Heroes"), tr("破晓辰星 · 技能耗蓝","Dawnbreaker · Mana costs"), heroChanges.dawnbreaker.slice(1).join("")],
        [tr("装备","Items"), tr("破晓辰星、矮人直升机、贝格至友","Dawnbreaker, Gyrocopter and Bex & Bogg"), tr("破晓辰星和矮人直升机的古董池加入守卫之眼，常规池移出黯灭。贝格至友的古董池加入朱红长袍，常规池移出辉耀。","Dawnbreaker and Gyrocopter gained Watcher’s Gaze as an antique and lost Desolator from their regular pools. Bex & Bogg gained Vermillion Robe and lost Radiance.")],
        [tr("装备","Items"), tr("巨魔战将、熊战士、剧毒术士","Troll Warlord, Ursa and Venomancer"), tr("三位英雄的古董池加入亲王短刀，常规物品池移出猎鹰战刃。","All three gained Prince’s Knife as an antique and lost Falcon Blade from their regular pools.")],
        [tr("关卡","Encounters"), tr("奇遇 · 长大、缩小和憨包","Encounters · Grow, Shrink and Keeno"), tr("长大增加 25% 最大生命值，减 15 移速。缩小增加 65 移速，减 10% 最大生命值。憨包可用 30 作用范围换 9% 冷却缩减，或用 8% 冷却缩减换 65 作用范围。","Grow grants 25% max health at the cost of 15 movement speed. Shrink grants 65 movement speed at the cost of 10% max health. Keeno trades 30 area of effect for 9% cooldown reduction, or 8% cooldown reduction for 65 area of effect.")],
    ]},
    {build: 7026, day: 11, sha: "b1a9fda4754a032b0b966e866d8332b9de713e24",
     title: tr("船长舵轮削弱，装备主动强化上调","Shorter Captain’s Wheel storms and stronger item actives"), notes: [
        [tr("强化","Augments"), tr("昆卡 · 船长舵轮","Kunkka · Captain’s Wheel"), tr("3／4 级词条额外持续时间从 2／3 秒降为 1／2 秒。幽灵船撞毁后的洪流基础持续 3 秒，单条 3 级共 4 秒，4 级共 5 秒。","Bonus duration at levels 3/4 fell from 2/3 to 1/2 seconds. The storm after Ghostship crashes lasts 3 seconds by default. One level 3 augment brings it to 4 seconds and level 4 to 5 seconds."), tr("船轮 船长","wheel captain")],
        [tr("强化","Augments"), tr("装备主动技能","Item Active Ability"), tr("四级效果加成从 25／50／75／100% 提高到 30／55／80／105%。","Bonuses rose from 25/50/75/100% to 30/55/80/105%.")],
        [tr("装备","Items"), tr("阿托斯之棍、缚灵索","Rod of Atos and Gleipnir"), tr("主动技能冷却均为 10 秒。弹道沿途伤害分别为 100 和 200，范围 150。伤害和范围都能获得主动强化加成。","Both have a 10-second cooldown. Their projectiles deal 100 and 200 damage respectively within a radius of 150 along the path. Active bonuses scale both damage and radius."), tr("阿托斯 atos","atos")],
        [tr("装备","Items"), tr("亲王短刀","Prince’s Knife"), tr("加入法师克星效果，降低目标 40% 技能增强，持续 3 秒，每秒造成 35 点伤害。","Added Mage Slayer. Reduces the target’s spell amplification by 40% for 3 seconds and deals 35 damage per second.")],
        [tr("强化","Augments"), tr("虚无之矛","Nothl Spear"), tr("生命消耗从魔法消耗的 2 倍改为 1.5 倍。每点力量提供的生命恢复比例从 3% 升至 4%，3／4 级恢复强化改为 3／4%。4 级灼烧的每层额外伤害从 12 提高到 18。","Health cost fell from 2× to 1.5× mana cost. Health regeneration per Strength rose from 3% to 4%. The level 3/4 regen bonus is now 3/4%. Level 4 bonus burn damage per stack rose from 12 to 18.")],
        [tr("强化","Augments"), tr("虚无之灵 · 次元之刃","Void Spirit · Dimensional Blade"), tr("太虚之径后接下来的 3 次攻击可分裂，3／4 级强化再加 1／2 次。","The next 3 attacks after Astral Step cleave. Levels 3/4 add another 1/2 attacks.")],
        [tr("强化","Augments"), tr("破晓辰星 · 太阳能电池、脉冲星爆发","Dawnbreaker · Solar Battery and Pulsar Explosion"), tr("太阳能电池魔法消耗从 75 降到 25。脉冲星爆发的 3／4 级强化额外增加 2／4 把锤子。","Solar Battery mana cost fell from 75 to 25. Pulsar Explosion gains 2/4 extra hammers at levels 3/4.")],
        [tr("装备","Items"), tr("矮人直升机、破晓辰星","Gyrocopter and Dawnbreaker"), tr("常规物品池加入金箍棒。","Monkey King Bar joined the regular item pool."), tr("飞机","gyro")],
        [tr("强化","Augments"), tr("电炎绝手、贝格至友 · 纪念品池","Snapfire and Bex & Bogg · Souvenir pools"), tr("电炎绝手的主池用大魔导师之杖换下幼蛙铃，备选池补入骸骨魔典。贝格至友的主池用克拉斯祖瑞姆斗篷换下践踏之爪，备选池加入王者巨钳、奥特米尔狱链、老石子和瑞兹拉克的电锯。","For Snapfire, Grand Magus Staff replaced Frogling Bell in the main pool and Skeletal Grimoire joined the flex pool. For Bex & Bogg, Claszureme Cloak replaced Trample Claws in the main pool. King’s Pincer, Ultimyr Hellchains, Old Pebble and Rizzrak’s Saw joined the flex pool.")],
        [tr("关卡","Encounters"), tr("限时商店与营救关","Limited offers and rescue rooms"), tr("限时栏的物品权重从 62 调到 63，纪念品从 15 调到 13，清洗工具从 3 调到 5。营救关笼子的基础生命与成长均从 1000 提高到 1150。","Offer weights shifted from 62 to 63 for items, 15 to 13 for souvenirs, and 3 to 5 for cleansers. Cage base health and growth both rose from 1000 to 1150.")],
    ]},
    {build: 7022, day: 10, sha: "c0aed141f65e851d1333414ff1fda9b103ec9d7d",
     title: tr("霹雳铁手词条与单位寻路","Lil’ Shredder and unit pathfinding"), notes: [
        [tr("强化","Augments"), tr("电炎绝手 · 霹雳铁手","Snapfire · Lil’ Shredder"), tr("攻击次数词条保留 1／2／3／4 次额外攻击，移除这条强化额外提供的每次攻击减甲。","The attack count augment still adds 1/2/3/4 shots but no longer provides extra armor reduction per hit.")],
        [tr("关卡","Encounters"), tr("敌方单位","Enemy units"), tr("多种单位取消单独设置的寻路搜索深度。结算界面同步调整齿轮数量的显示。","Removed custom pathfinding search depths for several units. Updated the postgame display of Cogs.")],
    ]},
    {build: 7021, day: 10, sha: "b56e9a43d8c30495d4b75743fc107c0b2a3b99fa",
     title: tr("限时商店拆分工具栏位","Separate offer slots for upgrade tools"), notes: [
        [tr("装备","Items"), tr("限时商店","Limited offers"), tr("物品权重由 65 降至 62。强化工具拆分为升级工具和清洗工具，权重分别为 5 和 3。","Item weight fell from 65 to 62. Tools split into upgraders and cleansers with weights of 5 and 3 respectively.")],
        [tr("英雄","Heroes"), tr("剧毒术士 · 恶性瘟疫","Venomancer · Noxious Plague"), tr("增加传播目标上限，最多 20 个目标。","Spread is now capped at 20 targets.")],
        [tr("说明","Tooltips"), tr("全纪念品成就","Collect every souvenir"), tr("说明明确需击败首个首领，该局收集才计入进度。","The tooltip specifies that the run only counts after defeating the first boss.")],
    ]},
    {build: 7020, day: 10, sha: "13bee14fd2b4bcbe745fefbd29ff963b2c9fd8d0",
     title: tr("新增 11 位英雄，开放难度 4、5 和疯魔","11 new heroes, difficulties 4 and 5, and Insanity"), notes: [
        [tr("关卡","Encounters"), tr("花衣小丑、木偶王与疯魔","Harlequin, Puppet King and Insanity"), tr("增加难度 4 花衣小丑和难度 5 木偶王，木偶王以真身登场。解锁疯魔后，每次击败木偶王都会继续提高挑战难度。同步增加成就。","Added Harlequin (4) and Puppet King (5). Cogliacci reveals his true form. In Insanity, each win over Cogliacci raises the difficulty again. New achievements are available.")],
        [tr("英雄","Heroes"), tr("可用英雄扩至 31 位","Roster expanded to 31"), tr("新增天穹守望者、贝格至友、破晓辰星、戴泽、祈求者、光之守卫、玛尔斯、神谕者、裂魂人、熊战士和风行者。","Added Arc Warden, Bex & Bogg, Dawnbreaker, Dazzle, Invoker, Keeper of the Light, Mars, Oracle, Spirit Breaker, Ursa and Windranger.")],
        [tr("强化","Augments"), tr("贝格至友、破晓辰星 · 新纪念品","New Bex & Bogg and Dawnbreaker souvenirs"), tr("贝格至友加入胆囊肿胀、诅咒口哨、鲸吞宝珠和丰饶裹布。破晓辰星加入闪光重锤、脉冲星爆发、太阳能电池和向阳战甲。","Bex & Bogg gained Bloated Bilesac, Curse Whistle, Engorger’s Orb and Fertile Wraps. Dawnbreaker gained Gleaming Hammer, Pulsar Explosion, Solar Battery and Sunward Armor.")],
        [tr("强化","Augments"), tr("祈求者 · 日冕镜","Invoker · Sol Apex Mirror"), tr("阳炎冲击获得 2 点能量，作用范围增加 200，延迟降至 0.5 秒。命中的敌人还会受到 75% 混沌陨石伤害和持续 3 秒的烧灼。","Sun Strike gains 2 charges and 200 area of effect, with a 0.5-second delay. Enemies hit also take 75% of Chaos Meteor’s damage and burn for 3 seconds.")],
        [tr("强化","Augments"), tr("凯、琼英碧灵 · 镜像和越界","Kez and Muerta · Images and Pierce the Veil"), tr("克劳的老伙计产生的镜像以 25% 范围和 100% 伤害释放猛禽之舞的打击。帷行者罩袍的越界延长时间上限为基础持续时间的 200%。","Kraw’s Old Faithful images strike with 25% of Raptor Dance’s radius and 100% of its damage. Veilwalker’s Shroud caps bonus duration at 200% of base duration.")],
        [tr("强化","Augments"), tr("军团指挥官、黑暗贤者","Legion Commander and Dark Seer"), tr("薪火印记为强攻增加 1% 最大生命值恢复。袖珍镜生成的幻象承受复制之墙幻象 2 倍的伤害。","Pyrebrand adds 1% max health regeneration to Press the Attack. Pocket Mirror illusions take twice the damage of Wall of Replica illusions.")],
        [tr("强化","Augments"), tr("莉娜 · 龙翼","Lina · Dragon Wings"), tr("龙破斩每飞行 250 距离落下一次光击阵，初始半径和伤害均为 50%。龙翼自带 100 施法距离，3／4 级距离强化从 50／100 提高到 250／500，叠一条后共加 350／600 距离，光击阵半径和伤害达到 75%／100%。","Dragon Slave triggers Light Strike Array every 250 distance at 50% radius and damage. Dragon Wings grants 100 cast range. The level 3/4 range bonus rose from 50/100 to 250/500. With one copy, total bonus range is 350/600 and radius and damage reach 75/100%."), tr("火女","slayer")],
        [tr("强化","Augments"), tr("矮人直升机 · 僚机徽章","Gyrocopter · Wingman’s Badge"), tr("每次召唤飞弹攻击召出的基础僚机从 1 架增至 2 架。3／4 级强化从额外 2／3 架调整为 1／2 架，单次最多生成 4 架。凝固汽油弹阵的攻击力比例从 50% 降至 40%。","Each Call Down strike now summons 2 wingmen, up from 1. Level 3/4 bonuses fell from 2/3 to 1/2 extra wingmen, for a maximum of 4 per strike. Napalm Array’s attack damage factor fell from 50% to 40%."), tr("飞机 法系飞机","gyro spell gyro")],
        [tr("英雄","Heroes"), tr("矮人直升机、军团指挥官","Gyrocopter and Legion Commander"), tr("追踪导弹增伤从固定 15% 改为 4／6／8／10%。压倒性优势冷却由固定 13 秒改为 16／15／14／13 秒。","Homing Missile’s damage amplification changed from 15% to 4/6/8/10%. Overwhelming Odds cooldown changed from 13 to 16/15/14/13 seconds.")],
        [tr("强化","Augments"), tr("玛尔斯 · 斗兽场初版","Mars · Original Colosseum"), tr("开放时 3／4 级增加 1／2 秒持续时间，4 级还会额外增加一道墙。12 月 12 日的 7028 版本移除了加墙效果。","At launch, levels 3/4 added 1/2 seconds, and level 4 added another ring. Build 7028 on Dec 12 removed the extra ring.")],
        [tr("强化","Augments"), tr("森海飞霞、狙击手","Hoodwink and Sniper"), tr("松针蒺藜的树木间距从 300 提高到 400，弹射比例从 30% 降至 25%。松鼠瞄准镜每轮最多提供的技能增强从 3% 提高到 5%。训练瞄准镜每轮最多叠 5 层。","Conifer Caltrops tree spacing rose from 300 to 400 and its bounce factor fell from 30% to 25%. Squirrel Scope’s spell amplification cap per round rose from 3% to 5%. Training Scope is capped at 5 stacks per round.")],
        [tr("强化","Augments"), tr("水晶室女、工程师","Crystal Maiden and Techies"), tr("迷你冰屋的治疗比例从 30% 升到 50%。疗愈之泉增加 400 施法距离，3／4 级另加 200／400。","Miniature Igloo’s healing rose from 30% to 50%. Medic Spring grants 400 cast range plus another 200/400 at levels 3/4.")],
        [tr("强化","Augments"), tr("通用纪念品","Shared souvenirs"), tr("基本法则丝线的治疗和回魔传递比例从 60% 降至 40%，斯莱拉克之心的远程溅射从 50% 降至 35%。海军上将的弯刀加入 150% 力量伤害。奥林匹斯护手的智力伤害系数由 40% 升至 50%。","Fundamental Threads transfers 40% of health and mana restored, down from 60%. Slyrak’s Heart ranged splash fell from 50% to 35%. Admiral’s Cutlass gained 150% Strength scaling. Olympian Gauntlets’ Intelligence scaling rose from 40% to 50%.")],
        [tr("关卡","Encounters"), tr("首领与补给","Bosses and shrines"), tr("巫妖机关的连环霜冻、冰锥和冰锥炸弹各级伤害降低 50。尖牙怪的撕裂伤口范围从 350 降至 275，减速从 80% 降至 50%，新增命中伤害。圣坛的生命与魔法恢复倍率从 3 提高到 4。","The Lich automaton’s Chain Frost, icicles and icicle bombs deal 50 less damage at each level. Open Wounds radius fell from 350 to 275 and its slow from 80% to 50%. It now deals impact damage. Shrine health and mana regen multipliers rose from 3 to 4.")],
    ]},
    {build: 7014, day: 8, sha: "e187ffcf9df3f6d6762ef69c49c4e8206f47325e",
     title: tr("关卡触发区域的异常处理","Room trigger safety checks"), notes: [
        [tr("修复","Fixes"), tr("离开触发区域","Leaving a trigger area"), tr("退出区域时，脚本会先检查触发单位和调用者是否还存在，避免读取已经消失的单位。","The exit script checks that the activating unit and caller still exist before reading their IDs.")],
    ]},
    {build: 7013, day: 8, sha: "4058f66012b92a03a11ec801c00471df1a4be82b",
     title: tr("首领奖励、复活和背包强化修复","Boss rewards, extra lives and backpack fixes"), notes: [
        [tr("关卡","Encounters"), tr("奖励与冷却","Rewards and cooldowns"), tr("参与迷乱奇境可获得窥命石，击败木偶王再获得半次糖果厂重掷进度。难度每比 1 高一级，多获得 10% 齿轮。首领战后刷新冷却。","Playing earns Seeing Stones. Defeating Cogliacci awards half a Candyworks reroll. Each step above difficulty 1 grants 10% more Cogs. Boss rounds refresh cooldowns.")],
        [tr("修复","Fixes"), tr("成就结算","Achievement tracking"), tr("百万伤害成就计入对木偶王造成的伤害。难度 3 不买命通关按玩家个人判断，队友买命不再影响个人达成。另修复部分达成后未计数的问题。","Damage to Cogliacci now counts towards a million damage. The no-life-purchases achievement at difficulty 3 now checks each player individually. Other missing achievement progress was fixed.")],
        [tr("修复","Fixes"), tr("背包与装备强化","Backpacks and item augments"), tr("修复背包中邪异强化的特殊效果不生效。爆破靴强化会缩短布雷距离，夜银战刃强化会减小每次弹射的伤害衰减。达贡之神力、死灵书、坚毅之件等装备的属性与主动强化也得到修复。","Eldritch modifiers now apply from the backpack. Explosive Boots augments shorten the distance between mines. Nightsilver Glaive augments reduce damage falloff. Fixed stat and active augments on Dagon, Necronomicon, Unwavering Condition and other items.")],
        [tr("修复","Fixes"), tr("凤凰余烬与复活","Phoenix Ash and revivals"), tr("触发凤凰余烬会回满魔法并重置冷却。肉山把英雄扔回后台时不再误触发。修复回合结束时被獸或肉山抓住会导致英雄消失的问题。","Phoenix Ash refills mana and resets cooldowns. Roshan throwing a hero backstage no longer triggers it. Heroes held by Primal Beast or Roshan when a round ends no longer disappear.")],
        [tr("修复","Fixes"), tr("琼英碧灵、虚无之灵","Muerta and Void Spirit"), tr("修复琼英碧灵的超自然处理小数百分比时的错误，以及虚无之灵的异化与纪念品交互异常。","Fixed fractional percentages for Supernatural and souvenir interactions with Dissimilate.")],
        [tr("修复","Fixes"), tr("关卡与商店","Rooms and shop"), tr("修复锁定组件后重复购买图纸、部分地面无法通行、宝箱落在后台外、最终首领战小地图偏移和后台无法扔派。修复巫妖把人推出房间、肉山抓不到出口处玩家及多处崩溃。","Fixed duplicate recipe purchases with locked components, blocked paths, misplaced chests, boss minimaps and backstage pie use. Fixed Lich pushing heroes out of the room, Roshan missing heroes at the exit and several crashes.")],
    ]},
    {build: 7011, day: 7, sha: "6e36e6ffc55c2878dacdf08a32f930518ff06518",
     title: tr("多级装备强化与奥林匹斯护手","Item level bonuses and Olympian Gauntlets"), notes: [
        [tr("装备","Items"), tr("达贡之神力、死灵书等","Dagon, Necronomicon and more"), tr("补充不同装备等级获得基础属性与主动效果强化的配置，包括达贡之神力的伤害和施法距离、死灵书的召唤物属性。","Updated how stat and active augments apply at different item levels, including Dagon damage and cast range and Necronomicon summon stats.")],
        [tr("强化","Augments"), tr("奥林匹斯护手","Olympian Gauntlets"), tr("闪电伤害改用 10 点基础伤害加 40% 智力计算，3／4 级强化分别增加 10／20 点基础伤害和 10／20 个百分点的智力系数。12 月 10 日基础智力系数再升至 50%。","Lightning now deals 10 base damage plus 40% of Intelligence. Levels 3/4 add 10/20 base damage and 10/20 percentage points of scaling. Base scaling rose to 50% on Dec 10.")],
    ]},
    {build: 7010, day: 5, sha: "339707f3ca903ad033caa4aa2775e3180686802e",
     title: tr("奇遇关下车距离参数调整","Dismount distance change"), notes: [
        [tr("关卡","Encounters"), tr("奇遇关交互","Event room interactions"), tr("移除在门口下车时单独设置的 350 距离参数。公开配置未给出替代距离。","Removed the separate 350 dismount distance at the door. The public files do not specify a replacement.")],
    ]},
    {build: 7009, day: 5, sha: "9820fcb4ecdf620e9362c73737b82003d413f2fd",
     title: tr("朗戈节拍与玛西护盾调整","Largo’s beat and Marci’s barrier"), notes: [
        [tr("强化","Augments"), tr("朗戈 · 踏拍节拍器","Largo · Stomping Metronome"), tr("踩中节拍触发的蛙力千钧伤害比例从 50% 降至 30%。3／4 级额外伤害比例由 20／30% 降至 10／20%。","On-beat Frogstomp damage fell from 50% to 30%. Bonus damage at levels 3/4 fell from 20/30% to 10/20%.")],
        [tr("强化","Augments"), tr("玛西 · 皇家护卫绶带","Marci · Royal Escort Sash"), tr("护卫术光环半径由 500 降到 400。共享护盾为基础值的 175%，3／4 级词条额外加 25／50 个百分点。","Bodyguard aura radius fell from 500 to 400. The shared barrier has 175% of its base value, with another 25/50 percentage points at levels 3/4.")],
        [tr("说明","Tooltips"), tr("昆卡 · 小小船与强化重掷","Kunkka · Tiny Boat and rerolls"), tr("补充小型幽灵船与洪流的配合说明。重掷提示明确装备上的强化会统一转向一个随机技能或纪念品，稀有度保持不变。","Clarified how the small Ghostship interacts with Torrent. Rerolling directs all augments on the item to one random ability or souvenir while preserving rarity."), tr("船长","admiral")],
    ]},
    {build: 7008, day: 5, sha: "d08cf8611a25208196b81f17a2e3abe5a10fb26f",
     title: tr("玛西特快专递与多条纪念品强化","Marci’s Special Delivery and souvenir augments"), notes: [
        [tr("强化","Augments"), tr("玛西 · 特快专递","Marci · Special Delivery"), tr("伤害强化从 25／50／75／100 提升到 100／200／300／400。","Damage bonuses rose from 25/50/75/100 to 100/200/300/400.")],
        [tr("强化","Augments"), tr("工程师 · 备用线圈","Techies · Spare Coil"), tr("调整电击间隔词条的计算方向，3／4 级配置值改为 10／20。爆破靴的 3／4 级距离强化数值改为 20／40，夜银战刃的衰减强化改为 8／10。两项效果方向见 12 月 8 日官方汇总。","Reversed the interval adjustment to 10/20 at levels 3/4. Explosive Boots distance values changed to 20/40 and Nightsilver Glaive falloff values to 8/10. See the Dec 8 notes for their effects.")],
    ]},
    {build: 7007, day: 4, sha: "5577b590ae307fbb2835fb52ce87bdfc78c8df8d",
     title: tr("霹雳铁手、残阴与共鸣脉冲","Lil’ Shredder, Aether Remnant and Resonant Pulse"), notes: [
        [tr("英雄","Heroes"), tr("电炎绝手 · 霹雳铁手","Snapfire · Lil’ Shredder"), tr("冷却改为 17／15／13／11 秒，攻击力比例为 75%，攻击次数为 4／5／6／7。蜥蜴绝吻的最短施法距离改为 0。","Cooldown changed to 17/15/13/11 seconds, attack damage to 75% and attacks to 4/5/6/7. Mortimer Kisses minimum cast range is now 0.")],
        [tr("强化","Augments"), tr("虚无之灵 · 残阴与共鸣脉冲","Void Spirit · Aether Remnant and Resonant Pulse"), tr("残阴牵引词条同时增加监视距离和宽度。共鸣脉冲增加神杖印记威力词条，太虚之径距离词条同时提升威力。","Aether Remnant’s pull augment adds watch distance and width. Resonant Pulse gained a Scepter mark potency augment. Astral Step’s distance augment also increases potency.")],
        [tr("强化","Augments"), tr("物品镶孔","Item sockets"), tr("装备主动技能效果和额外充能强化要求装备具有主动技能。","Item active bonuses and extra charge augments now require an active item.")],
    ]},
    {build: 7006, day: 4, sha: "e51c920164efc6d1fa43da93f67c7e8efc4ccb16",
     title: tr("首轮英雄、纪念品与关卡平衡","First hero, souvenir and encounter balance pass"), notes: [
        [tr("英雄","Heroes"), tr("莉娜、虚无之灵、玛西","Lina, Void Spirit and Marci"), tr("莉娜的神灭斩伤害设为 500／650／800，冷却 60／50／40 秒。虚无之灵的残阴伤害提高至 90／180／270／360，共鸣脉冲提高至 75／150／225／300。玛西过肩摔提高到 100／200／300／400。","Laguna Blade damage was set to 500/650/800 with a 60/50/40 second cooldown. Aether Remnant damage rose to 90/180/270/360 and Resonant Pulse to 75/150/225/300. Dispose damage rose to 100/200/300/400.")],
        [tr("强化","Augments"), tr("水晶室女 · 寒霜手杖与技能","Crystal Maiden · Chilling Cane and abilities"), tr("手杖额外耗蓝和伤害均改为 20%。冰霜新星伤害强化调为 90／135／185／225，冰封禁制每秒伤害强化调为 35／50／65／80，极寒领域每次冰爆伤害强化调为 60／90／120／150。","Chilling Cane’s extra mana cost and damage are both 20%. Crystal Nova damage bonuses changed to 90/135/185/225, Frostbite damage per second to 35/50/65/80 and Freezing Field damage per explosion to 60/90/120/150.")],
        [tr("强化","Augments"), tr("狙击手、凯、工程师","Sniper, Kez and Techies"), tr("训练瞄准镜每击杀一名队长获得的暗杀伤害由 50 降至 30。影隼护符的冷却缩减和隐身时间从 2 秒增至 3 秒。备用线圈的爆炸半径增加 200，并加入到期爆炸。","Training Scope now grants 30 Assassinate damage per Captain kill, down from 50. Shadowhawk’s Charm cooldown reduction and invisibility rose from 2 to 3 seconds. Spare Coil adds 200 explosion radius and an explosion on expiry.")],
        [tr("强化","Augments"), tr("虚无之灵、矮人直升机与通用纪念品","Void Spirit, Gyrocopter and shared souvenirs"), tr("回响手套 3／4 级攻击速度比例加成提高到 25／50%。矮人直升机备选池用虚无之矛换下尤涅若的武士刀。基恩信标的炮塔从 8 秒延长到 9 秒。海军上将的弯刀从 3 级开始增加攻击和分裂伤害。","Reverberating Gloves level 3/4 attack speed bonuses rose to 25/50%. Nothl Spear replaced Yurnero’s Katana in Gyrocopter’s flex pool. Keen Beacon turrets last 9 seconds, up from 8. Admiral’s Cutlass grants attack and cleave damage starting at level 3.")],
        [tr("关卡","Encounters"), tr("敌人控制与肉山追击","Enemy stuns and Roshan"), tr("缩短多种小丑、巨蛙与触须重击的眩晕时间。肉山飞行追击增加 60 秒后的移速成长配置。","Shortened stuns from several clowns, giant frogs and tentacles. Added movement speed growth after 60 seconds during Roshan’s flying chase.")],
    ]},
    {build: 7003, day: 3, sha: "ce02aad5ae66886cf94499e09c78401837ce8ae5",
     title: tr("开局奖励和技能说明","Opening rewards and tooltips"), notes: [
        [tr("说明","Tooltips"), tr("水晶室女 · 奥术光环","Crystal Maiden · Arcane Aura"), tr("补充全图友军回魔与自身回魔增强说明，同时调整生命药水名称和随机获得强化的提示。","Clarified global ally mana regeneration and Crystal Maiden’s own regeneration amplification. Updated the Health Potion name and random augment notification.")],
    ]},
    {build: 7001, day: 3, sha: "398478dce06d93ff68c8c4624f4a9ab56aa5d121",
     title: tr("迷乱奇境上线","Midway of Madness launches"), notes: [
        [tr("关卡","Encounters"), tr("暗黑狂欢 · 混乱寰宇","Dark Carnival · Cosmic Chaos"), tr("四人合作挑战迷乱奇境，首批开放 20 位英雄和小丑、王牌小丑、宫廷小丑三个难度。每局选择纪念品，购买装备并镶入强化，通过战斗和奇遇挑战木偶王。","Four players face Cogliacci in a co-op run. The mode launched with 20 heroes and three difficulties, Clown, Joker and Jester. Pick souvenirs, buy items and socket augments as you progress through fights and encounters.")],
        [tr("关卡","Encounters"), tr("齿轮与永久升级","Cogs and permanent upgrades"), tr("局后获得的齿轮可用于解锁英雄和提升升级点数上限，供后续挑战使用。","Spend Cogs earned after each run to unlock heroes and raise your upgrade point cap.")],
    ]},
];

// Valve publishes selected summaries. Smaller hotfixes are tracked by build.
const officialUpdates = {
    7001:"https://www.dota2.com/newsentry/689775303935921243",
    7013:"https://www.dota2.com/news/updates/20604/",
    7020:"https://www.dota2.com/newsentry/689775938650508005"
};
function showHistory(info) {
    modal.classList.add("history-dialog");
    modal.addEventListener("close",()=>modal.classList.remove("history-dialog"),{once:true});
    showDialog(tr("更新日志","Patch notes"),`<div class="history-nav">
      <button aria-pressed="true" aria-controls="events">${(isEnglish ? `Game updates` : `活动改动`)}</button>
      <button aria-pressed="false" aria-controls="record-info">${tr("录像与来源","Data & sources")}</button>
      <button aria-pressed="false" aria-controls="app-updates">${tr("应用更新","App updates")}</button></div>
      <section id="events">
        <div class="history-query">
          <input type="search" id="history-search" aria-label="${(isEnglish ? `Search patch notes` : `搜索活动改动`)}" placeholder="${(isEnglish ? `Hero, souvenir or build` : `搜英雄、纪念品、版本号`)}" maxlength="60">
          <select id="history-kind" aria-label="${(isEnglish ? `Filter by type` : `筛选类型`)}">
            <option value="">${(isEnglish ? `All` : `全部`)}</option><option>${(isEnglish ? `Heroes` : `英雄`)}</option><option value="强化">${(isEnglish ? `Souvenirs & augments` : `纪念品与强化`)}</option>
            <option>${(isEnglish ? `Items` : `装备`)}</option><option>${(isEnglish ? `Encounters` : `关卡`)}</option><option>${(isEnglish ? `Fixes` : `修复`)}</option><option>${(isEnglish ? `Tooltips` : `说明`)}</option><option>${tr("维护","Maintenance")}</option>
          </select>
        </div>
        <p id="history-count" role="status"></p>
        <div id="event-list"></div>
        <p class="history-caption">${(isEnglish ? `Dates use Malaysia time. Community reports are labeled separately from announcements and client changes. Server-only changes may be missing. Source links require internet access.` : `日期按马来西亚时间显示。社区反馈与公告、客户端改动分开标注，未公开的服务器调整可能缺失。查看原文需要联网。`)}</p>
      </section>
      <section id="record-info" hidden>${info}</section>
      <section id="app-updates" hidden></section>`);
    AppUpdates.paint();
    const tabs=modal.querySelectorAll(".history-nav button");
    const query=$("#history-search"), kind=$("#history-kind");
    for (const tab of tabs) tab.onclick=()=>{
        for (const button of tabs) {
            button.setAttribute("aria-pressed",String(button===tab));
            document.getElementById(button.getAttribute("aria-controls")).hidden=button!==tab;
        }
        modal.scrollTop=0;
    };
    const normalize=text=>isEnglish ? text.toLowerCase().replace(/['’]/g,"").replace(/\bgyro\b/g,"gyrocopter").replace(/\s+/g,"") : text.toLowerCase().replace(/\s+/g,"").replaceAll("马尔斯","玛尔斯")
        .replaceAll("飞机","矮人直升机").replaceAll("船轮","船长舵轮").replaceAll("火女","莉娜")
        .replaceAll("神射手燧发枪","神枪手燧发枪").replaceAll("拍拍熊","熊战士").replaceAll("老奶奶","电炎绝手");
    const clientNames=new Map(catalog.souvenirs.filter(item=>item.clientZh)
        .map(item=>[normalize(item.clientZh),normalize(item.name)]));
    function paint() {
        const words=query.value.toLowerCase().trim().split(/\s+/).map(normalize)
            .map(word=>clientNames.get(word)||word);
        const filtered=!!(words[0]||kind.value);
        let count=0, patches=0;
        const result=eventHistory.map(patch=>{
            const {day,build,notes,title,sha}=patch;
            const date=`${(isEnglish ? `Dec ${day}` : `12 月 ${day} 日`)}`;
            const subject=normalize(title);
            const keywords=words.filter(w=>!subject.includes(w) || notes.some(row=>normalize(row.join(" ")).includes(w)));
            const rows=notes.filter(([type,label,description,alias])=>{
                if (kind.value && type!==(kind.value==="强化"?tr("强化","Augments"):kind.value)) return false;
                const body=normalize([date,"12/"+day,build,type,label,description,alias].join(" "));
                return keywords.every(w=>/^7[0-9]{3}$/.test(w) ? String(build)===w : body.includes(w));
            });
            if (!rows.length) return "";
            patches++;
            count+=rows.length;
            const reference=officialUpdates[build];
            const entries=rows.map(([type,label,description,,report])=>`<article>
                <h3><small>${esc(type)}</small>${esc(label)}</h3><p>${esc(description)}</p>
                ${report?sourceLink(tr("社区反馈","Community report"),report):""}
            </article>`).join("");
            const full=rows.length===notes.length;
            const expand=words[0] || (filtered ? patches===1 : build===eventHistory[0].build);
            const sameHero=rows.length>1 && rows.every(row=>row[1].split(" · ")[0]===rows[0][1].split(" · ")[0]);
            const heading=full || (rows.length>1 && !sameHero) ? title : rows[0][1];
            return `<details class="event" data-build="${build}" ${expand?"open":""}>
                <summary><span class="event-date">${date}</span><span class="event-build">${(isEnglish ? `${build} · ${quantity(rows.length,"entries")}` : `${build} · ${rows.length} 条`)}</span>
                <strong>${esc(heading)}</strong></summary>
                ${build===7013?tr("<p class=\"history-caption\">官方汇总了此前数日的改动，部分修复已提前生效。</p>","<p class=\"history-caption\">Valve’s summary covers several days. Some fixes went live earlier.</p>"):""}
                ${entries}
                <div class="source-links">
                  ${reference?sourceLink(tr("官方公告","Official post"),reference):""}
                  ${rows.some(row=>!row[4])?sourceLink(tr("客户端记录","Client changes"),"https://github.com/SteamTracking/GameTracking-Dota2/commit/"+sha):""}
                </div>
            </details>`;
        }).join("");
        $("#history-count").textContent=filtered ? `${(isEnglish ? `${quantity(patches,"builds")} · ${quantity(count,"entries")}` : `匹配 ${patches} 个版本 · ${count} 条改动`)}`
          : `${(isEnglish ? `Dec 3–${eventHistory[0].day}, 2026 · ${quantity(count,"entries")}` : `2026 年 12 月 3 日至 ${eventHistory[0].day} 日 · ${count} 条改动`)}`;
        $("#event-list").innerHTML=result || tr("<p>没有找到相符的改动。试试英雄名或装备名。</p><button class=\"primary\" id=\"reset-history\">清除筛选</button>","<p>No matching changes. Try a hero or item name.</p><button class=\"primary\" id=\"reset-history\">Clear filters</button>");
        if (!result) $("#reset-history").onclick=()=>{query.value="";kind.value="";paint();query.focus();};
        modal.scrollTop=0;
    }
    query.oninput=paint;
    kind.onchange=paint;
    paint();
}
