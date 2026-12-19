"""Offline regression tests for per-souvenir refreshes."""
import json
import unittest

from import_replays import ASSETS
from replay_windows import PATCH_7041, RESET_7041, PATCH_7038, RESET_7038, PATCH_7033, PATCH_7035, RESET_7035, RESET_RELICS, REMOVED_FROM_POOL, PatchWindows


def read(name):
    return json.loads((ASSETS / (name + ".json")).read_bytes())


class Windows(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog = read("catalog")
        cls.rules = PatchWindows(cls.catalog)
        cls.replays = read("replays")

    def test_boundary_and_untouched_pick(self):
        affected = self.rules.names.index("item_dark_carnival_relic_dancing_dragon")
        other = self.rules.names.index("item_dark_carnival_relic_smoldering_soul")
        for start, expected in [(PATCH_7033 - 1, False), (PATCH_7033, True)]:
            self.assertEqual(self.rules.eligible("lina", affected, start), expected)
            self.assertTrue(self.rules.eligible("lina", other, start))
        self.assertFalse(self.rules.eligible("largo", self.rules.removed["largo"], PATCH_7033))
        self.assertTrue(self.rules.eligible("sniper", self.rules.removed["largo"], PATCH_7033))

    def test_7035_boundary(self):
        self.assertEqual(len(self.rules.terms35), 3)
        for start, expected in [(PATCH_7035 - 1, False), (PATCH_7035, True)]:
            for name in RESET_7035 - RESET_7038:
                self.assertEqual(self.rules.eligible("muerta", self.rules.names.index(name), start), expected)
            for index in self.rules.terms35 - self.rules.terms38:
                self.assertEqual(self.rules.term_eligible(index, start), expected)
            self.assertTrue(self.rules.eligible("muerta", self.rules.names.index("item_dark_carnival_relic_gatling_core"), start))
            self.assertTrue(all(self.rules.term_eligible(i, start) for i in self.rules.terms - self.rules.terms38))
        key = "item_dark_carnival_relic_deadeye_flintlocks"
        self.assertEqual(read("atlas")["souvenirs"][key]["cooldown"], "2")
        self.assertIn("2 秒", read("atlas")["souvenirs"][key]["description"])
        self.assertIn("2 seconds", read("en")["relics"][key][1])
        self.assertIn("2 秒", read("relic-playstyles")[key]["play"])
        self.assertIn("2-second", read("en")["plans"]["双枪跳弹"][1])
        self.assertIn("物品被禁用", read("atlas")["souvenirs"]["item_dark_carnival_relic_supernova"]["description"])

    def test_7038_boundary(self):
        fresh = self.replays["patch7038"]
        self.assertEqual(fresh["build"], 7038)
        self.assertEqual(fresh["start"], PATCH_7038)
        self.assertEqual(len(RESET_7038), 41)
        self.assertEqual(fresh["relics"], sorted(RESET_7038))
        self.assertEqual(fresh["terms"], sorted(self.rules.terms38))
        for relic in RESET_7038:
            index = self.rules.names.index(relic)
            self.assertFalse(self.rules.eligible("ursa", index, PATCH_7038 - 1))
            self.assertEqual(self.rules.eligible("ursa", index, PATCH_7038), relic not in RESET_7041)
            self.assertLessEqual(self.replays["relicPurchases"].get(relic, {}).get("openings", 0), fresh["games"])
            for n in self.replays["relicHeroes"].get(relic, {}).values():
                self.assertLessEqual(n, fresh["games"])
        for index in self.rules.terms38:
            self.assertFalse(self.rules.term_eligible(index, PATCH_7038 - 1))
            self.assertEqual(self.rules.term_eligible(index, PATCH_7038), index not in self.rules.terms41)
        self.assertIn("item_dark_carnival_affix_kez_raptor_dance_damage", self.replays["augmentIds"])
        self.assertNotIn("item_dark_carnival_affix_ursa_fury_swipes_dc_bonus_reset_time", self.replays["augmentIds"])

    def test_7041_urn_only(self):
        key = "item_dark_carnival_relic_nesting_urn"
        index = self.rules.names.index(key)
        cutoff = self.replays["latest"]
        self.assertEqual((cutoff["build"], cutoff["start"]), (7041, PATCH_7041))
        self.assertEqual(cutoff["relics"], [key])
        self.assertEqual(cutoff["terms"], sorted(self.rules.terms41))
        self.assertEqual(len(cutoff["terms"]), 1)
        for start, expected in [(PATCH_7041 - 1, False), (PATCH_7041, True)]:
            self.assertEqual(self.rules.eligible("venomancer", index, start), expected)
            for term in self.rules.terms41:
                self.assertEqual(self.rules.term_eligible(term, start), expected)
            self.assertTrue(all(self.rules.term_eligible(i, start)
                                for i in self.rules.terms38 - self.rules.terms41))
        self.assertLessEqual(cutoff["games"], self.replays["patch7038"]["games"])
        self.assertLessEqual(self.replays["relicPurchases"].get(key, {}).get("openings", 0), cutoff["games"])
        for amount in self.replays["relicHeroes"].get(key, {}).values():
            self.assertLessEqual(amount, cutoff["games"])
        for group in read("profiles/venomancer")["builds"].values():
            self.assertEqual(group["community"]["replay-nesting_urn"]["sinceBuild"], 7041)
            self.assertEqual(group["community"]["player-f7d7a58"]["sinceBuild"], 7038)
            self.assertNotIn("sinceBuild", group["community"]["replay-serpent_locket"])
        zh = next(x["effect"] for x in self.catalog["souvenirs"] if x["id"] == key)
        self.assertEqual(zh, read("atlas")["souvenirs"][key]["description"])
        for label in (zh, read("en")["relics"][key][1], read("relic-playstyles")[key]["play"],
                      read("en")["plans"]["合并蛇棒"][1]):
            self.assertIn("85%", label)
            self.assertNotIn("110%", label)

    def test_published_windows(self):
        snapshot = self.replays
        latest = snapshot["patch7033"]
        patch = snapshot["patch7035"]
        fresh = snapshot["patch7038"]
        self.assertEqual(patch["relics"], sorted(RESET_7035))
        self.assertEqual(patch["terms"], sorted(self.rules.terms35))
        self.assertLessEqual(snapshot["patch7037"]["games"], patch["games"])
        self.assertLessEqual(patch["games"], latest["games"])
        for name in RESET_7035 - RESET_7038:
            self.assertLessEqual(snapshot["relicPurchases"].get(name, {}).get("openings", 0), patch["games"])
            for n in snapshot["relicHeroes"].get(name, {}).values():
                self.assertLessEqual(n, patch["games"])
        self.assertEqual(latest["relics"], sorted(RESET_RELICS))
        self.assertEqual(snapshot["augmentIds"], [x["id"] for x in self.catalog["items"]])
        self.assertNotIn("item_dark_carnival_affix_kez_echo_slash_katana_strikes", snapshot["augmentIds"])
        for name in RESET_RELICS:
            self.assertLessEqual(snapshot["relicPurchases"].get(name, {}).get("openings",0), latest["games"])
            for n in snapshot["relicHeroes"].get(name, {}).values():
                self.assertLessEqual(n, latest["games"])
        for h,key in REMOVED_FROM_POOL.items():
            self.assertNotIn(h, read("atlas")["souvenirs"][key]["flexHeroes"])
            self.assertNotIn(h, snapshot["relicHeroes"].get(key, {}))
        for h in self.catalog["heroes"]:
            hero = h["id"]
            profile = read("profiles/" + hero)
            groups = profile["builds"]
            plans = [p for p in read("community-builds") if p["hero"] == hero] + groups["all"]["replayPlans"]
            for tier, group in groups.items():
                for plan in plans:
                    stats = group["community"][plan["id"]]
                    changed = self.rules.plan_build(plan)
                    self.assertEqual(stats.get("sinceBuild"), changed, plan["title"])
                    if changed:
                        self.assertFalse({"prior", "interim", "previous"} & stats.keys())
                        window = {7033: latest, 7035: patch, 7038: fresh, 7041: snapshot["latest"]}[changed]
                        self.assertLessEqual(stats["n"], window["games"])
                        if stats["n"]:
                            self.assertGreaterEqual(stats["sample"]["start"], window["start"], plan["title"])
                        else:
                            self.assertFalse({"sample", "order", "timings"} & stats.keys())
                for key, stats in group.get("mechanisms", {}).items():
                    if int(key) in self.rules.changed:
                        self.assertLessEqual(stats["held"], latest["games"])
                for key, stats in profile.get(tier, {}).items():
                    if int(key) in self.rules.changed:
                        self.assertLessEqual(stats["opening"][1], latest["games"])
                    if int(key) in self.rules.changed38:
                        self.assertLessEqual(stats["opening"][1], fresh["games"])
                    if not fresh["games"]:
                        for kind in ("bought", "early", "mid", "late", "final"):
                            self.assertFalse(set(map(int, stats.get(kind, {}))) & self.rules.terms38)
                    if not latest["games"]:
                        for kind in ("bought", "early", "mid", "late", "final"):
                            self.assertFalse(set(map(int,stats.get(kind,{}))) & self.rules.terms)

    def test_preserved_build_definitions(self):
        from pathlib import Path
        pinned = json.loads(Path(__file__).with_name("patch-7041-templates.json").read_bytes())
        for expected in pinned:
            plans = read("profiles/" + expected["hero"])["builds"]["all"]["replayPlans"]
            actual = next(p for p in plans if p["id"] == expected["id"])
            for key in ("relics", "gear", "terms"):
                self.assertEqual(actual[key], expected[key], expected["title"])

    def test_hero_specific_coverage(self):
        muerta = read("profiles/muerta")["builds"]["5"]["community"]
        self.assertEqual(muerta["replay-deadeye_flintlocks"]["sinceBuild"], 7035)
        self.assertNotIn("sinceBuild", muerta["replay-gatling_core"])
        troll = read("profiles/troll_warlord")["builds"]["5"]["community"]
        self.assertEqual(troll["player-6d61ce4"]["sinceBuild"], 7033)
        self.assertNotIn("sinceBuild", troll["replay-rage_band"])
        self.assertGreater(troll["replay-rage_band"]["n"], 0)
        lina = read("profiles/lina")["builds"]["5"]["community"]
        self.assertEqual(lina["replay-dancing_dragon"]["sinceBuild"], 7038)
        self.assertGreater(lina["replay-smoldering_soul"]["n"], 0)


if __name__ == "__main__":
    unittest.main()
