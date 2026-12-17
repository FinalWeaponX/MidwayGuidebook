"""Windows for Midway balance changes. IDs, never translations or sheet positions."""
from replay_dates import PATCH_7033, PATCH_7035

# 11 direct changes, plus four hero souvenirs built around changed skills.
RESET_RELICS = frozenset("item_dark_carnival_relic_" + s for s in (
    "admirals_cutlass", "wild_raptors", "claddish_cutlass", "aviators_radio",
    "dancing_dragon", "resonant_uchigatana", "sawed_off_barrel", "aether_echoes",
    "heavy_dice", "planeshifting_gauntlets", "sunward_armor",
    "berserkers_kit", "trick_hatchets", "dirty_claws", "bear_scouts_sash",
))
RESET_7035 = frozenset({"item_dark_carnival_relic_deadeye_flintlocks",
                        "item_dark_carnival_relic_supernova"})
REMOVED_FROM_POOL = {
    "largo": "item_dark_carnival_relic_death_ward",
    "mars": "item_dark_carnival_relic_froglings",
}
# The Blood build on Troll uses axes to apply its burn. The shared souvenir
# itself is unchanged, so its other holders and its opening stats remain valid.
RESET_PLANS = {"replay-berserkers_blood": "troll_warlord"}
SKILLS = tuple("item_dark_carnival_affix_" + suffix for suffix in (
    "troll_warlord_whirling_axes_", "ursa_fury_swipes_dc_", "kez_echo_slash_",
    "kez_shodo_sai_sai_proc_vuln_chance", "kunkka_admirals_rum_ghostship_absorb_",
))


class PatchWindows:
    def __init__(self, catalog):
        self.names = [item["id"] for item in catalog["souvenirs"]]
        self.changed = {i for i, name in enumerate(self.names) if name in RESET_RELICS}
        self.changed35 = {i for i, name in enumerate(self.names) if name in RESET_7035}
        self.terms35 = {i for i, t in enumerate(catalog["items"]) if t.get("target") in RESET_7035}
        self.ids35 = {catalog["items"][i]["id"] for i in self.terms35}
        assert len(self.changed35) == len(RESET_7035)
        self.removed = {hero: self.names.index(name) for hero, name in REMOVED_FROM_POOL.items()}
        self.terms = {i for i, t in enumerate(catalog["items"])
                      if t.get("target") in RESET_RELICS or t["id"].startswith(SKILLS)}
        self.focus = {(t.get("hero"), t.get("ability")) for i, t in enumerate(catalog["items"])
                      if i in self.terms and t.get("ability")}
        assert len(self.changed) == len(RESET_RELICS)

    def eligible(self, hero, relic, start):
        return (relic is not None and self.removed.get(hero) != relic
                and (start >= PATCH_7033 or relic not in self.changed)
                and (start >= PATCH_7035 or relic not in self.changed35))

    def term_eligible(self, index, start):
        return ((start >= PATCH_7033 or index not in self.terms)
                and (start >= PATCH_7035 or index not in self.terms35))

    def plan_build(self, p):
        if RESET_7035.intersection(p["relics"]) or p["terms"][0] in self.ids35:
            return 7035
        if (RESET_RELICS.intersection(p["relics"]) or p["terms"][0].startswith(SKILLS)
                or RESET_PLANS.get(p["id"]) == p["hero"]):
            return 7033
        return None

    def reset_plan(self, p):
        return self.plan_build(p) is not None

    def metadata35(self):
        return dict(relics=sorted(RESET_7035), terms=sorted(self.terms35))

    def metadata(self):
        return dict(relics=sorted(RESET_RELICS), removed=REMOVED_FROM_POOL,
                    terms=sorted(self.terms))
