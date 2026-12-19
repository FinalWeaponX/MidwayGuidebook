"""Find recurring high-difficulty loadouts and check every route against all outcomes."""
from collections import Counter, defaultdict
from dataclasses import dataclass
from itertools import combinations
from statistics import median_low
from replay_dates import BALANCE_START, SECOND_START, LIVE_START
from replay_windows import PATCH_7033, PATCH_7035, PATCH_7038, PATCH_7041, PatchWindows, RESET_PLANS


# For spell-led variants, require both pieces to support casting. Otherwise a
# popular attack pair can turn every build on a ranged hero into the same one.
CASTER_VARIANTS = {
    "aviators_radio", "rocket_rig", "squirrel_scope", "revenant_charm",
    "behemoths_sinew", "solar_mirror", "wizards_staff", "rampage_paws",
}
CASTER_GEAR = {
    "item_octarine_core", "item_spell_prism", "item_ultimate_scepter", "item_trident",
    "item_timeless_relic", "item_yasha_and_kaya", "item_kaya_and_sange", "item_bloodstone",
    "item_quickening_charm", "item_refresher", "item_arcane_blink", "item_wind_waker",
}

# Same souvenir as a published report, but a different pair of core items.
# Keep the variant named and tied to that pair as future samples change.
GEAR_BRANCHES = {
    "stonehall_gauntlet": ("勇气反击 · 暴击", "item_berserkers_sabatons", "item_greater_crit"),
    "pocket_mirror": ("施法造幻象 · 冷却", "item_octarine_core", "item_ultimate_scepter"),
    "dancing_dragon": ("龙翼光击阵 · 玲珑心", "item_octarine_core", "item_ultimate_scepter"),
    "raging_rotor": ("反击螺旋 · 神杖", "item_ristuls_devotion", "item_ultimate_scepter"),
    "royal_escort_sash": ("护卫补盾 · 暴击", "item_greater_crit", "item_octarine_core"),
    "blastfire_wraith": ("普攻幽魂 · 神杖", "item_hydras_breath", "item_ultimate_scepter"),
    "fatespinners_threads": ("敕令反伤 · 团疗", "item_guardian_greaves", "item_ultimate_scepter"),
}

# Each shared souvenir needs a reason to play it on this particular hero.
# These are candidates. A card is published only after checking real loadouts.
SHARED = {
    "largo": [
        ("tether", "乐曲牵线双疗", "与受伤的前排保持连接，用大屿灵药给自己回血，把回复同步给队友。", "大屿灵药"),
        ("gorgons_gem", "回蓝护盾蛙震", "护盾靠魔法承伤。把蛙力千钧留给密集怪群，用技能伤害补回魔法。", "蛙力千钧"),
    ],
    "legion_commander": [("aggrons_lucky_tibia", "刷新强攻接力", "先把强攻给承伤的队友，触发刷新后再照顾第二个目标。", "强攻")],
    "shredder": [("death_ward", "飞轮落死亡守卫", "选好站位再放锯齿飞轮，死亡守卫会在你脚下出现。把怪引到守卫能连续弹射的位置。", "锯齿飞轮")],
    "gyrocopter": [("eldwurms_heart", "变龙高射清群", "靠高射火炮收小怪，凑够击杀后利用变龙的攻击距离和溅射，站在怪群外连续普攻。", "高射火炮")],
    "venomancer": [
        ("caustic_finale", "瘴气挂毒引爆", "先用瘴气给整群小怪挂减益，优先击杀残血目标，让巨钳的爆炸覆盖其余敌人。", "瘴气"),
        ("fatal_bonds", "毒刺连锁分伤", "用瘴气和毒刺给多个敌人挂上致命连接，再集火其中一个，让伤害传给其余目标。", "瘴气"),
    ],
    "sniper": [("gatling_core", "定点叠攻速", "先用瞄准拉出安全射程，再连续攻击叠满攻速。移动会清空层数，躲完技能后重新找站位。", "瞄准")],
    "muerta": [("gatling_core", "站桩双枪越界", "提前选好能持续射击的位置，普攻叠攻速，首领停下来时开越界。走位后需要重新叠层。", "神枪在手")],
    "dark_seer": [("proximity_mine", "奔腾绕圈布雷", "给自己套离子外壳并开奔腾，沿怪物前进方向提前埋雷。让追兵踩雷降低魔抗，再用外壳贴身输出。", "奔腾")],
    "lina": [("aggrons_lucky_tibia", "刷新神灭斩", "把神灭斩留给队长和首领，触发幸运胫骨刷新就趁目标还在射程内再打一轮。", "神灭斩")],
    "hoodwink": [("kazurai_katana", "流血普攻", "用密林奔走拉开距离，持续攻击同一目标叠流血，借爆栗出击补清怪伤害。", "爆栗出击")],
    "troll_warlord": [("berserkers_blood", "耗血飞斧灼烧", "耗血施法不会消除飞斧冷却。交替使用两种飞斧控制怪群，等冷却时普攻叠灼烧，靠力量提供的回复周转。", "旋风飞斧")],
    "axe": [("bristleback", "背身刺针反击", "把怪聚在一起，利用侧背减伤扛住攻击，让背后受击触发更多刺针，配合反击螺旋清群。", "反击螺旋")],
    "kunkka": [("aggrons_lucky_tibia", "刷新连船", "先用洪流限制走位，再让幽灵船撞进怪群。幽灵船刷新后沿敌人的移动方向接第二艘。", "幽灵船")],
    "mirana": [("side_gunner", "跳跃侧翼机枪", "用跳跃调整位置，保持敌人在攻击范围内。机枪会按间隔追加攻击，普攻装兼顾两路输出。", "跳跃")],
    "marci": [("kazurai_katana", "连拳叠流血", "用回身踢接近首领，开怒拳破连续出拳，尽量让每轮连击都落在同一个目标上。", "怒拳破")],
    "crystal_maiden": [("curiosity", "奇心极寒领域", "靠近频繁施法的队友攒奇心，叠起范围后施放极寒领域，用技能收掉队长积累永久层。", "极寒领域")],
    "kez": [
        ("blade_dance", "迅风斩暴击", "在迅风斩就绪时用制敌爪钩接近队长，接普攻触发连续暴击。用下一轮技能填补冷却。", "制敌爪钩"),
        ("juxtapose", "双刀幻象围攻", "抓住队长停留的时间持续普攻，制造跟着打同一目标的幻象。用制敌爪钩重新贴近。", "制敌爪钩"),
    ],
    "techies": [("gorgons_gem", "粘弹魔法盾", "让粘性炸弹和感应地雷覆盖同一批敌人，用技能伤害回蓝，维持承伤的魔法盾。", "粘性炸弹")],
    "void_spirit": [("nishai_totem", "突进震晕连控", "太虚之径贴近后接共鸣脉冲，在敌群内连续施法触发图腾，利用小怪阵亡后的击飞继续控制。", "共鸣脉冲")],
    "snapfire": [("moon_glaive", "战刃弹射清群", "瞄准怪群中央的敌人普攻，让弹射战刃有足够的邻近目标，配合霹雳铁手清场。", "霹雳铁手")],
    "invoker": [("gorgons_gem", "陨石回蓝护盾", "用强袭飓风调整落点，接混沌陨石覆盖成排的敌人，靠持续技能伤害补充魔法护盾。", "混沌陨石")],
    "arc_warden": [("moon_glaive", "磁场战刃弹射", "站在磁场里攻击扎堆的敌人，用持续普攻触发战刃弹射，优先打周围还有小怪的目标。", "磁场")],
    "dazzle": [
        ("purification", "暗影波治疗转伤", "让前排靠近怪群再放暗影波，让队友得到治疗的同时触发头环的范围伤害。", "暗影波"),
        ("aggrons_lucky_tibia", "刷新暗影波", "优先让暗影波覆盖多名队友，刷新后接第二次群疗，薄葬留给短时间内承受大量伤害的目标。", "暗影波"),
    ],
    "mars": [("bristleback", "背甲刺针守场", "在竞技场里把敌人聚到身边。正面用护身甲盾，背后受击让刺针更快叠伤。", "护身甲盾")],
    "oracle": [("purification", "涤罪治疗转伤", "给靠近怪群的友军施放命运敕令和涤罪之焰，利用头环把治疗转成周围的魔法伤害。", "涤罪之焰")],
    "keeper_of_the_light": [("gorgons_gem", "冲击波回蓝护盾", "把冲击波沿敌群纵向打出，用技能伤害补充承伤的魔法。空档用查克拉魔法补蓝。", "冲击波")],
    "ursa": [("blade_dance", "迅风斩连拍", "迅风斩就绪时贴近首领，用连续暴击叠起怒意狂击。超强力量留给持续贴身的窗口。", "怒意狂击")],
    "windrunner": [("kazurai_katana", "集火叠流血", "集中火力锁定首领，利用连续攻击叠流血。需要走位时开风行，尽量保持射程。", "集中火力")],
    "spirit_breaker": [("proximity_mine", "冲刺铺雷", "把暗影冲刺的路径对准整条怪线，按移动距离埋下地雷，再带追兵沿原路踩雷。", "暗影冲刺")],
    "dawnbreaker": [("nishai_totem", "落地震晕接锤", "用天光现世落在前排附近，接星破天惊，在怪群中触发图腾的近身控制。", "星破天惊")],
    "bex": [("fatal_bonds", "尖啸连锁分伤", "先用舒格斯尖啸给怪群挂减益，靠狱链把输出分给已连接的敌人，集中处理高血量目标。", "舒格斯尖啸")],
}


@dataclass(slots=True)
class Run:
    difficulty: int
    won: bool
    match: str
    start: int
    opening: int | None
    held: set
    gear: dict
    levels: dict
    copies: Counter


def ranked(counter):
    return sorted(counter, key=lambda key: (-counter[key], key))


class ReplayBuilds:
    def __init__(self, catalog, atlas, playstyles, community):
        self.runs = defaultdict(list)
        self.souvenirs = catalog["souvenirs"]
        self.terms = catalog["items"]
        self.relic_ids = {r["id"]: i for i, r in enumerate(self.souvenirs)}
        self.term_ids = {t["id"]: i for i, t in enumerate(self.terms)}
        self.playstyles = playstyles
        self.community = community
        self.templates = ()
        self.pinned = ()
        self.windows = PatchWindows(catalog)
        self.terms_by_relic = {
            i: [self.term_ids[k] for k in atlas["souvenirs"][r["id"]]["augmentIds"]]
            for i, r in enumerate(self.souvenirs)
        }

    def record(self, hero, difficulty, won, match, start, opening, held, gear, levels, copies):
        self.runs[hero].append(Run(difficulty, won, match, start, opening, held, gear, levels, copies))

    def candidates(self, hero):
        for i, relic in enumerate(self.souvenirs):
            if relic["hero"] == hero:
                plan = self.playstyles[relic["id"]]
                description = relic["effect"].replace("格斗士集结", "角斗士，集结")
                if "舒格斯尖啸" not in description:
                    description = description.replace("尖啸", "舒格斯尖啸")
                yield i, plan["title"], plan["play"], description
        for slug, title, play, skill in SHARED.get(hero, ()):
            yield self.relic_ids["item_dark_carnival_relic_" + slug], title, play, skill

    def discover(self, hero, runs, existing):
        """Choose pairs by frequency, before examining their win/loss split."""
        high = [r for r in runs if r.difficulty >= 5]
        for i, title, play, focus in self.candidates(hero):
            relic_id = self.souvenirs[i]["id"]
            same = [p for p in existing if p["relics"] == [relic_id]]
            held = [r for r in high if i in r.held]
            invested = Counter(t for r in held for t in self.terms_by_relic[i] if r.copies[t])
            if not invested:
                continue
            term = ranked(invested)[0]
            active = [r for r in held if r.copies[term]]
            slug = relic_id.removeprefix("item_dark_carnival_relic_")
            if RESET_PLANS.get("replay-" + slug) == hero:
                active = [r for r in active if r.start >= PATCH_7033]
            focused = [r for r in active if r.opening == i or r.copies[term] >= 2]
            pairs = Counter(pair for r in focused for pair in combinations(sorted(r.gear), 2)
                            if slug not in CASTER_VARIANTS or CASTER_GEAR.issuperset(pair))
            if not pairs:
                continue
            pair = ranked(pairs)[0]
            if same:
                variant = GEAR_BRANCHES.get(slug)
                if not variant or set(variant[1:]) != set(pair) or any(set(p["gear"]) <= set(pair) for p in same):
                    continue
                title = variant[0]
            formed = [r for r in active if all(k in r.gear for k in pair)]
            committed = [r for r in formed if r.opening == i or r.copies[term] >= 2]
            if len(formed) < 5 or len(committed) < 3 or not any(r.won for r in committed):
                continue
            support = Counter()
            for r in formed:
                for idx in r.levels:
                    item = self.terms[idx]
                    ability = item.get("ability", "")
                    if item.get("hero") != hero or not ability:
                        continue
                    if any(part.split("（")[0] in focus and (len(part) > 1 or part == focus)
                           for part in ability.split(" / ")):
                        support[idx] += 1
            terms = [term]
            terms.extend(t for t in ranked(invested) if t != term and any(r.copies[t] for r in formed))
            terms.extend(t for t in ranked(support) if support[t] >= 2)
            yield dict(id="replay-" + slug, hero=hero, branch=bool(same),
                       title=title, play=play, relics=[relic_id], gear=list(pair),
                       terms=[self.terms[t]["id"] for t in terms[:3]], sources=[])

    def summary(self, runs, plan):
        term = self.term_ids[plan["terms"][0]]
        required = {self.relic_ids[k] for k in plan["relics"]}
        core = set(plan["gear"])
        souvenir_term = self.terms[term].get("target")
        active = [r for r in runs if required <= r.held and
                  (r.copies[term] if souvenir_term else term in r.levels)]
        formed = [r for r in active if core <= r.gear.keys()]
        if not formed:
            return dict(n=0, wins=0, mechanic=len(active) if required else 0, optional=[])
        extras = Counter(k for r in formed for k in r.gear if k not in core)
        optional = [[k, extras[k]] for k in ranked(extras)[:3]]
        equipment = list(plan["gear"])
        if len(core) == 1 and optional and optional[0][1] >= 3:
            equipment.append(optional[0][0])
        timings = {}
        for k in plan["gear"]:
            rounds = [r.gear[k] for r in formed if r.gear[k] is not None]
            if len(rounds) >= max(5, len(formed) / 2):
                timings[k] = dict(n=len(rounds), round=median_low(rounds))
        counts = Counter()
        if len(equipment) == 2:
            a, b = equipment
            for r in formed:
                first, second = r.gear.get(a), r.gear.get(b)
                if first is not None and second is not None and first != second:
                    counts[a if first < second else b] += 1
        order = None
        if counts.total() >= max(5, len(formed) / 2):
            earlier = ranked(counts)[0]
            if counts[earlier] >= counts.total() * .65:
                order = dict(first=earlier, second=next(k for k in equipment if k != earlier),
                             n=counts.total(), before=counts[earlier])
        # Prefer a victory with this opening and identifiable equipment rounds.
        def quality(r):
            return (r.won, r.opening in required or r.copies[term] >= 2,
                    sum(r.gear.get(k) is not None for k in equipment),
                    r.opening in required, r.copies[term], r.difficulty, r.start)
        sample = max(formed, key=quality)
        timeline = sorted(((k, v) for k, v in sample.gear.items() if v is not None),
                          key=lambda pair: (pair[1], pair[0]))
        example = dict(match=sample.match, start=sample.start, difficulty=sample.difficulty,
                       won=sample.won, opening=sample.opening, timeline=timeline,
                       level=sample.levels[term], copies=sample.copies[term])
        openings = Counter(r.opening for r in formed if r.opening is not None)
        return dict(n=len(formed), wins=sum(r.won for r in formed), mechanic=len(active) if required else len(formed),
                    optional=optional, order=order, timings=timings, sample=example,
                    copies=median_low(r.copies[term] for r in formed) if souvenir_term else None,
                    level=median_low(r.levels[term] for r in formed),
                    openings=[[k, openings[k]] for k in ranked(openings)[:2]],
                    first={k: openings[self.relic_ids[k]] for k in plan["relics"]})

    def summarize(self, by_hero):
        for hero, runs in self.runs.items():
            existing = [plan for plan in self.community if plan["hero"] == hero]
            live = [r for r in runs if r.start >= LIVE_START]
            prior = [r for r in runs if r.start < BALANCE_START]
            interim = [r for r in runs if BALANCE_START <= r.start < SECOND_START]
            previous = [r for r in runs if SECOND_START <= r.start < LIVE_START]
            # Older pairings can supply a search template. Newer eligible pairs
            # supersede them. Only current runs provide order, example and stats.
            candidates = {p["id"]:dict(p, historical=True) for p in self.templates if p["hero"] == hero}
            candidates.update({p["id"]:dict(p, historical=True) for p in self.discover(hero, runs, existing)})
            candidates.update({p["id"]:p for p in self.discover(hero, live, existing)})
            # A filtered pre-patch run must never rewrite a reset build into a
            # different pairing simply because its primary sockets disappeared.
            for p in self.templates:
                if p["hero"] == hero and self.windows.plan_build(p) in (7038, 7041):
                    candidates[p["id"]] = dict(p, historical=True)
            for p in self.pinned:
                if p["hero"] == hero:
                    candidates[p["id"]] = dict(p, sources=[])
            plans = list(candidates.values())
            for scope in ("all",1,2,3,4,5):
                by_hero[hero].setdefault(scope, {"games":0, "routes":[]})
            by_hero[hero]["all"]["replayPlans"] = plans
            for scope, data in by_hero[hero].items():
                def at_tier(rows):
                    return rows if scope == "all" else [r for r in rows if min(r.difficulty,5)==scope]
                selected = at_tier(live)
                periods = {None: selected, 7033: [r for r in selected if r.start >= PATCH_7033],
                           7035: [r for r in selected if r.start >= PATCH_7035],
                           7038: [r for r in selected if r.start >= PATCH_7038],
                           7041: [r for r in selected if r.start >= PATCH_7041]}
                data["community"] = {}
                for p in existing + plans:
                    build = self.windows.plan_build(p)
                    summary = self.summary(periods[build], p)
                    if build:
                        summary["sinceBuild"] = build
                    data["community"][p["id"]] = summary
                for period, older in (("prior",prior),("interim",interim),("previous",previous)):
                    historical = at_tier(older)
                    for p in existing + plans:
                        if self.windows.reset_plan(p):
                            continue
                        term = self.term_ids[p["terms"][0]]
                        required = {self.relic_ids[k] for k in p["relics"]}
                        core = set(p["gear"])
                        formed = [r for r in historical if required <= r.held and core <= r.gear.keys()
                                  and (r.copies[term] if self.terms[term].get("target") else term in r.levels)]
                        if formed:
                            data["community"][p["id"]][period] = dict(n=len(formed), wins=sum(r.won for r in formed))
