"""Regression checks for the isolated 7031 import. No network required."""
import unittest

from import_replays import ASSETS
from replay_screen import HERE, HERO, INVOKER, START, Screening, filter_game, load

NORMAL = [7031, 3150, 2900, 7100, 41600]


def game():
    return dict(match_id="120", difficulty=7, winner=2, players=[
        dict(hero=HERO), dict(hero=INVOKER, final=dict(items=[dict(item="item_dagon_5")]))
    ])


class TestReplayScreen(unittest.TestCase):
    def test_regular_hero_and_item_are_allowed(self):
        self.assertIsNone(filter_game(game(), NORMAL))

    def test_economy_peaks_disqualify_the_whole_game(self):
        row = game()
        row["players"][1].pop("final")
        for field in ("gold", "net_worth"):
            row["players"][1]["rounds"] = {"7": {field: 100000}, "8": {field: 900}}
            self.assertEqual(filter_game(row, NORMAL), "economy")
        for field in (3, 4):
            audit = NORMAL.copy()
            audit[field] = 100000
            self.assertEqual(filter_game(game(), audit), "economy")

    def test_invoker_at_the_cutoff(self):
        for field in (1, 2):
            audit = NORMAL.copy()
            audit[field] = 10000
            self.assertEqual(filter_game(game(), audit), "invoker")
            audit[field] -= 1
            self.assertIsNone(filter_game(game(), audit))
            audit[field] = 0
            self.assertEqual(filter_game(game(), audit), "unverified")

    def test_exclude_incomplete_or_old_demos(self):
        self.assertIsNone(filter_game(game()))
        self.assertEqual(filter_game(game(), [7030, *NORMAL[1:]]), "version")
        self.assertEqual(filter_game(game(), [*NORMAL[:4], 0]), "unverified")

    def test_dagon_upgrades_and_returns(self):
        row = game()
        p = row["players"][1]
        def sequence(items):
            p["rounds"] = {str(i): dict(items=[dict(item=item)] if item else [])
                           for i, item in enumerate(items, start=6)}
            return filter_game(row)
        dagon = "item_dagon_5"
        self.assertIsNone(sequence(["item_dagon", dagon, "item_dc_devils_will", dagon]))
        self.assertIsNone(sequence([dagon, None, dagon]))
        self.assertEqual(sequence([dagon, None, dagon, None, dagon]), "dagonReview")
        self.assertIsNone(filter_game(row, NORMAL))

    def test_orb_switches_require_the_same_item(self):
        row = game()
        p = row["players"][1]
        item = dict(item="item_arcane_boots", sockets=[dict(augment="item_dark_carnival_affix_invoker_exort_level")])
        p["final"] = dict(items=[item])
        p["rounds"] = {str(n): dict(items=[dict(item=item["item"], slot=i)])
                       for n, i in enumerate([0, 6, 1, 7, 3], start=7)}
        self.assertEqual(filter_game(row), "orbReview")
        self.assertIsNone(filter_game(row, NORMAL))
        p["rounds"]["9"]["items"][0]["item"] = "item_power_treads"
        self.assertIsNone(filter_game(row))

    def test_time_and_tier(self):
        checks = Screening()
        for n, t in enumerate([START-1, START, START+1]):
            self.assertFalse(checks.omit(dict(game(), match_id=str(n)), t))
        self.assertEqual(checks.checked, 3)
        self.assertEqual(checks.post, 2)
        self.assertEqual(checks.candidates, 2)
        self.assertEqual(checks.tiers[5], 2)

    def test_published_totals(self):
        data = load(ASSETS/"replays.json")
        stats = data["heroUpdates"]["muerta"]
        builds = load(ASSETS/"profiles/muerta.json")["builds"]
        refresh = data["refresh"]
        self.assertEqual(refresh["checked"], data["validMatches"] + sum(refresh["rejected"].values()))
        self.assertEqual(refresh["postChecked"], refresh["postGames"] + sum(refresh["postRejected"].values()))
        self.assertEqual(refresh["raw"], len(load(HERE/"replay-audit-7031.json")["audit"]))
        self.assertEqual(len(refresh["postByHero"]), 31)
        for hero, recent in refresh["postByHero"].items():
            groups = load(ASSETS/"profiles"/(hero+".json"))["builds"]
            self.assertEqual(groups["all"]["games"], sum(groups[str(k)]["games"] for k in range(1, 6)))
            for tier, count in recent.items():
                self.assertLessEqual(count, groups[tier]["games"])
        self.assertEqual(stats["tiers"],refresh["postByHero"]["muerta"])
        self.assertEqual(stats["start"], START)
        self.assertEqual(stats["games"] + sum(stats["rejected"].values()), stats["candidates"])
        self.assertEqual(stats["games"], builds["all"]["games"])
        self.assertEqual(stats["high"], builds["5"]["games"])
        self.assertEqual(stats["games"], sum(stats["tiers"].values()))
        for level, count in stats["tiers"].items():
            self.assertEqual(builds[level]["games"], count)


if __name__ == "__main__":
    unittest.main()
