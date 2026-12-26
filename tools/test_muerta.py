"""Regression checks for the isolated 7031 import. No network required."""
import unittest

from import_replays import ASSETS, eligible_result, release_change
from replay_screen import HERE, HERO, INVOKER, START, Screening, filter_game, load

NORMAL = [7031, 3150, 2900, 7100, 41600]


def game():
    return dict(match_id="120", difficulty=7, winner=2, players=[
        dict(hero=HERO), dict(hero=INVOKER, final=dict(items=[dict(item="item_dagon_5")]))
    ])


class TestReplayScreen(unittest.TestCase):
    def test_cumulative_release_change(self):
        windows = {"prior": {1: 3, 5: 5}, "current": {4: 2, 5: 7}}
        baseline = dict(version="1.0.0", windowMatches=11, high=8)
        self.assertEqual(release_change(dict(compareTo=baseline), windows),
                         dict(version="1.0.0", games=6, high=4))
        self.assertIsNone(release_change({}, windows))
        with self.assertRaises(ValueError):
            release_change(dict(compareTo=dict(baseline, high=15)), windows)

    def test_high_tiers_need_no_index_entry(self):
        checks = Screening()
        for tier in (4, 5, 21, 25, 26, 50, 75):
            row = dict(game(), difficulty=tier, match_id=str(tier))
            self.assertTrue(eligible_result(tier, row["winner"]))
            self.assertFalse(checks.omit(row, START + 1))
        self.assertEqual(checks.tiers, {4: 1, 5: 6})

    def test_invalid_tiers_and_undecided_runs_are_skipped(self):
        for tier in (None, "5", -1, 0, 5.5, True):
            self.assertFalse(eligible_result(tier, 2))
        for winner in (None, 0, 1, 4):
            self.assertFalse(eligible_result(21, winner))
        self.assertTrue(eligible_result(26, 3))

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
        raw = data["rawTierCounts"]
        self.assertIn("21", raw)
        self.assertGreater(max(map(int, raw)), 25)
        self.assertEqual(sum(raw.values()), data["validMatches"])
        self.assertEqual(sum(n for tier, n in raw.items() if int(tier) >= 5), data["tierCounts"]["5"])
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
