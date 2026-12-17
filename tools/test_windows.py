"""Offline regression tests for per-souvenir refreshes."""
import json
import unittest

from import_replays import ASSETS
from replay_windows import PATCH_7033, PATCH_7035, RESET_7035, RESET_RELICS, REMOVED_FROM_POOL, PatchWindows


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
            for name in RESET_7035:
                self.assertEqual(self.rules.eligible("muerta", self.rules.names.index(name), start), expected)
            for index in self.rules.terms35:
                self.assertEqual(self.rules.term_eligible(index, start), expected)
            self.assertTrue(self.rules.eligible("muerta", self.rules.names.index("item_dark_carnival_relic_gatling_core"), start))
            self.assertTrue(all(self.rules.term_eligible(i, start) for i in self.rules.terms))
        key = "item_dark_carnival_relic_deadeye_flintlocks"
        self.assertEqual(read("atlas")["souvenirs"][key]["cooldown"], "2")
        self.assertIn("2 秒", read("atlas")["souvenirs"][key]["description"])
        self.assertIn("2 seconds", read("en")["relics"][key][1])
        self.assertIn("2 秒", read("relic-playstyles")[key]["play"])
        self.assertIn("2-second", read("en")["plans"]["双枪跳弹"][1])
        self.assertIn("物品被禁用", read("atlas")["souvenirs"]["item_dark_carnival_relic_supernova"]["description"])

    def test_published_windows(self):
        snapshot = self.replays
        latest = snapshot["patch7033"]
        patch = snapshot["latest"]
        self.assertEqual(patch["relics"], sorted(RESET_7035))
        self.assertEqual(patch["terms"], sorted(self.rules.terms35))
        self.assertLessEqual(snapshot["patch7037"]["games"], patch["games"])
        self.assertLessEqual(patch["games"], latest["games"])
        for name in RESET_7035:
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
                        window = patch if changed == 7035 else latest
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
                    if not latest["games"]:
                        for kind in ("bought", "early", "mid", "late", "final"):
                            self.assertFalse(set(map(int,stats.get(kind,{}))) & self.rules.terms)

    def test_hero_specific_coverage(self):
        muerta = read("profiles/muerta")["builds"]["5"]["community"]
        self.assertEqual(muerta["replay-deadeye_flintlocks"]["sinceBuild"], 7035)
        self.assertNotIn("sinceBuild", muerta["replay-gatling_core"])
        troll = read("profiles/troll_warlord")["builds"]["5"]["community"]
        self.assertEqual(troll["player-6d61ce4"]["sinceBuild"], 7033)
        self.assertNotIn("sinceBuild", troll["replay-rage_band"])
        self.assertGreater(troll["replay-rage_band"]["n"], 0)
        lina = read("profiles/lina")["builds"]["5"]["community"]
        self.assertEqual(lina["replay-dancing_dragon"]["sinceBuild"], 7033)
        self.assertGreater(lina["replay-smoldering_soul"]["n"], 0)


if __name__ == "__main__":
    unittest.main()
