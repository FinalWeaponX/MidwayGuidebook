"""Identify skill investments and summarize equipment, relics and stacked affixes from the same runs."""
from collections import Counter, defaultdict
from dataclasses import dataclass
from statistics import median_low
from replay_builds import ReplayBuilds
from replay_dates import BALANCE_START, LIVE_START
from replay_windows import PATCH_7033, PATCH_7038, PATCH_7041, PatchWindows

# Removed from the hero's regular shop. Do not recommend buying a removed
# component independently. Antique recipes still reference those components.
REMOVED = {"bex":"item_radiance", "dawnbreaker":"item_desolator", "gyrocopter":"item_desolator",
           "troll_warlord":"item_falcon_blade", "ursa":"item_falcon_blade", "venomancer":"item_falcon_blade"}

# Only signature pieces vote. Multipurpose gear such as Scepter can still appear alongside them.
FAMILIES = {
    "普攻": "greater_crit hydras_breath mjollnir satanic butterfly monkey_king_bar moon_shard desolator bfury "
            "harpoon echo_sabre hurricane_pike maelstrom abyssal_blade basher rapier swift_blink manta "
            "skadi silver_edge diffusal_blade disperser enchanted_quiver ballista penta_edged_sword",
    "施法": "octarine_core refresher dagon dagon_2 dagon_3 dagon_4 dagon_5 kaya_and_sange yasha_and_kaya "
            "ethereal_blade phylactery angels_demise timeless_relic spell_prism bloodstone arcane_blink",
    "防护": "heart crimson_guard shivas_guard eternal_shroud aeon_disk sphere giants_ring overwhelming_blink",
    "团队": "guardian_greaves pipe boots_of_bearing solar_crest spirit_vessel lotus_orb wraith_pact",
}
FAMILY_BY_ITEM = {"item_" + k: family for family, keys in FAMILIES.items() for k in keys.split()}


@dataclass(slots=True)
class Loadout:
    won: bool
    gear: dict
    opening: int | None
    other_relics: set
    levels: dict


def frequent(counter):
    return min(counter, key=lambda k: (-counter[k], k)) if counter else None


class PlayerBuilds:
    def __init__(self, catalog, glossary, augment_ids, relic_ids, atlas, playstyles, community):
        self.buckets = defaultdict(list)
        self.hero_games = Counter()
        self.gear_names = set(glossary["gear"]) | {k for k, v in atlas["gear"].items() if v["group"] == "古董" and v["cost"] >= 2500}
        self.aliases = atlas["aliases"]
        self.augment_ids = augment_ids
        self.relic_ids = relic_ids
        self.items = catalog["items"]
        self.main_ability = {i: a for i, a in enumerate(self.items) if a.get("hero") and a.get("ability")}
        self.souvenirs = catalog["souvenirs"]
        self.route_heroes = {i: [s["hero"]] if s.get("hero") else playstyles[s["id"]]["heroes"]
                             for i, s in enumerate(self.souvenirs) if s["id"] in playstyles}
        self.terms_by_relic = {i: [augment_ids[k.lower()] for k in atlas["souvenirs"][s["id"]]["augmentIds"]]
                               for i, s in enumerate(self.souvenirs)}
        self.first_level = {i: atlas["augments"][a["id"]]["firstLevel"] for i,a in enumerate(self.items) if a.get("target")}
        # Flux Repulsor started granting a bonus at level 2 in build 7028.
        self.prior_levels = dict(self.first_level)
        self.prior_levels[augment_ids["item_dark_carnival_affix_relic_flux_repulsor_push_damage_multiplier"]] = 3
        self.mechanism_runs = defaultdict(list)
        self.replay_builds = ReplayBuilds(catalog, atlas, playstyles, community)
        self.windows = PatchWindows(catalog)

    def record(self, hero, difficulty, won, player, opening, match_id, start):
        tier = min(difficulty, 5)
        final = player.get("final") or {}
        gear, levels = {}, {}
        active_copies = Counter()
        thresholds = self.prior_levels if start < BALANCE_START else self.first_level
        for item in final.get("items") or []:
            if item.get("slot") not in range(6):
                continue
            name = item.get("item")
            name = self.aliases.get(name, name)
            if name in self.gear_names and name != REMOVED.get(hero):
                gear[name] = None
            for socket in item.get("sockets") or []:
                idx = self.augment_ids.get((socket.get("augment") or "").lower())
                level = socket.get("level")
                if idx is not None and isinstance(level, int) and level > 0:
                    levels[idx] = max(levels.get(idx, 0), level)
                    if idx in thresholds and level >= thresholds[idx]:
                        active_copies[idx] += 1
        held = {self.relic_ids[x["relic"]] for x in final.get("relics") or [] if x.get("relic") in self.relic_ids}
        # Keep other builds in this same match. Strip individual stale picks,
        # held souvenirs and sockets before computing any joint statistics.
        if not self.windows.eligible(hero, opening, start):
            opening = None
        held = {i for i in held if self.windows.eligible(hero, i, start)}
        original_levels = levels
        if start < PATCH_7041:
            levels = {i:v for i,v in levels.items() if self.windows.term_eligible(i, start)}
            active_copies = Counter({i:v for i,v in active_copies.items() if self.windows.term_eligible(i, start)})
        if start < LIVE_START:
            self.replay_builds.record(hero,difficulty,won,match_id,start,opening,held,gear,levels,active_copies)
            return
        for scope in (tier, "all"):
            self.hero_games[hero, scope] += 1
        for key, snapshot in (player.get("rounds") or {}).items():
            for item in snapshot.get("items") or []:
                name = item.get("item")
                name = self.aliases.get(name, name)
                if name in gear and item.get("slot") in range(6):
                    r = int(key)
                    if gear[name] is None or r < gear[name]:
                        gear[name] = r
        self.replay_builds.record(hero, difficulty, won, match_id, start, opening, held, gear, levels, active_copies)
        for relic in held:
            if hero in self.route_heroes.get(relic, ()):
                for scope in (tier, "all"):
                    self.mechanism_runs[hero, scope, relic].append((won, tuple(gear), held, levels, active_copies))
        investment = Counter()
        # Do not turn an old axes run into a Fervor run by removing its main skill.
        for idx, level in original_levels.items():
            a = self.main_ability.get(idx)
            if a and a["hero"] == hero:
                investment[a["ability"]] += level
        leaders = investment.most_common(2)
        if leaders and ((start < PATCH_7033 and (hero, leaders[0][0]) in self.windows.focus)
                        or (start < PATCH_7038 and (hero, leaders[0][0]) in self.windows.focus38)):
            return
        if not gear or not leaders or leaders[0][1] < 2 or (len(leaders) == 2 and leaders[0][1] == leaders[1][1]):
            return
        roles = Counter(FAMILY_BY_ITEM[k] for k in gear if k in FAMILY_BY_ITEM).most_common(2)
        family = roles[0][0] if roles and (len(roles) == 1 or roles[0][1] > roles[1][1]) else "混合"
        other_relics = held.copy()
        other_relics.discard(opening)
        row = Loadout(won, gear, opening, other_relics, levels)
        for scope in (tier, "all"):
            self.buckets[hero, scope, leaders[0][0], family].append(row)

    def guide(self, focus, family, players):
        gear_counts = Counter(k for run in players for k in run.gear
                              if family == "混合" or FAMILY_BY_ITEM.get(k) == family)
        core = frequent(gear_counts)
        runs = [r for r in players if core in r.gear]
        sides = Counter(k for r in runs for k in r.gear if k != core)
        side = frequent(sides)
        equipment = [core]
        if side and sides[side] >= max(3, len(runs) * 0.15):
            equipment.append(side)
            runs = [r for r in runs if side in r.gear]
        # Only give a purchase order when both first-seen rounds are identifiable and agree often.
        ordered = False
        if len(equipment) == 2:
            before = Counter()
            for r in runs:
                a, b = r.gear[core], r.gear[side]
                if a is not None and b is not None and a != b:
                    before[core if a < b else side] += 1
            first = frequent(before)
            if first and before.total() >= max(5, len(runs) * 0.5) and before[first] / before.total() >= 0.65:
                ordered = True
                if first == side:
                    equipment.reverse()
        openings = Counter(r.opening for r in runs if r.opening is not None)
        companions = Counter(k for run in runs for k in run.gear if k not in equipment)
        optional = [[k, n] for k, n in sorted(companions.items(), key=lambda pair: (-pair[1], pair[0]))[:3]]
        relic = frequent(openings)
        alternatives = openings.copy()
        alternatives.pop(relic, None)
        reserve = frequent(alternatives)
        follow = Counter(k for r in runs if relic is not None and r.opening == relic for k in r.other_relics)
        second = frequent(follow)
        levels = defaultdict(list)
        for r in runs:
            for k, level in r.levels.items():
                levels[k].append(level)
        stacks = {k: sum(v >= 2 for v in values) for k, values in levels.items()}
        # Prefer the focus skill for the first slot. Companion choices use the same completed loadouts.
        priority = sorted(levels, key=lambda k: (-stacks[k], -len(levels[k]), k))
        primary = next(k for k in priority if self.items[k].get("ability") == focus)
        terms = [primary]
        for k in priority:
            if k != primary and self.items[k].get("ability") == focus:
                terms.append(k)
                break
        return dict(focus=focus, family=family, equipment=equipment, optional=optional, ordered=ordered, n=len(runs), wins=sum(r.won for r in runs),
                    relic=[relic, openings[relic]] if relic is not None else None,
                    reserve=[reserve, alternatives[reserve]] if reserve is not None and alternatives[reserve] >= 3 else None,
                    follow=[second, follow[second]] if second is not None and follow[second] >= max(5, openings[relic] / 8) else None,
                    terms=[dict(i=k, n=len(levels[k]), stacked=stacks[k], level=median_low(levels[k])) for k in terms])

    def mechanism(self, hero, relic, players):
        ids = self.terms_by_relic[relic]
        term_levels, copies = defaultdict(list), defaultdict(list)
        equipment, companions, support = Counter(), Counter(), Counter()
        loadouts = []
        wins = formed = 0
        description = self.souvenirs[relic]["effect"]
        for won, gear, held, levels, active in players:
            effective = [i for i in ids if active[i]]
            if not effective:
                continue
            formed += 1
            wins += won
            for i in effective:
                term_levels[i].append(levels[i])
                copies[i].append(active[i])
            equipment.update(gear)
            loadouts.append(gear)
            companions.update(held - {relic})
            support.update(i for i in levels if i in self.main_ability and
                           self.main_ability[i]["hero"] == hero and
                           self.main_ability[i]["ability"].replace(" ", "") in description.replace(" ", ""))
        def top(counter, limit):
            return sorted(counter.items(), key=lambda v:(-v[1],v[0]))[:limit]
        core = top(equipment, 1)
        matching = [gear for gear in loadouts if core and core[0][0] in gear]
        sides = Counter(k for gear in matching for k in gear if k != core[0][0])
        second = top(sides, 1)
        if second and second[0][1] >= max(3, len(matching)*.25):
            core += second
            matching = [gear for gear in matching if second[0][0] in gear]
        core_ids = {k for k,n in core}
        optional = Counter(k for gear in matching for k in gear if k not in core_ids)
        return dict(held=len(players), n=formed, wins=wins,
                    terms={i:dict(n=len(v),level=median_low(v),copies=median_low(copies[i]))
                           for i,v in term_levels.items()}, core=core, optional=top(optional,3),
                    companions=top(companions,2), support=top(support,2))

    def summarize(self):
        by_hero = defaultdict(dict)
        for (hero, scope), n in self.hero_games.items():
            by_hero[hero][scope] = {"games": n, "routes": []}
        self.replay_builds.summarize(by_hero)
        for (hero, scope, relic), players in self.mechanism_runs.items():
            by_hero[hero][scope].setdefault("mechanisms", {})[relic] = self.mechanism(hero, relic, players)
        for (hero, scope, focus, family), players in self.buckets.items():
            if len(players) >= 3:
                route = self.guide(focus, family, players)
                if route["n"] >= 3:
                    by_hero[hero][scope]["routes"].append(route)
        for scopes in by_hero.values():
            for bucket in scopes.values():
                candidates = sorted(bucket["routes"], key=lambda r: (-r["n"], r["focus"], r["family"]))
                selected = []
                if candidates:
                    selected.append(candidates[0])
                for route in candidates[1:]:
                    if len(selected) == 3:
                        break
                    if (route["n"] >= min(30, candidates[0]["n"] * .2) and route["family"] != "混合" and
                            all(route["family"] != s["family"] and route["focus"] != s["focus"] for s in selected)):
                        selected.append(route)
                for route in candidates:
                    if len(selected) == 3:
                        break
                    if all(s["focus"] != route["focus"] or set(s["equipment"]).isdisjoint(route["equipment"])
                           for s in selected):
                        selected.append(route)
                bucket["routes"] = selected
        return by_hero
