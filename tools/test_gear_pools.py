"""Check the shipped item pools against Valve's hero tables and known exceptions."""
import json
from pathlib import Path
import unittest

from gear_pools import ASSETS, BUILD


def read(name):
    return json.loads((ASSETS / (name + ".json")).read_bytes())


class GearPools(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = read("gear-pools")
        cls.atlas = read("atlas")
        cls.heroes = cls.data["heroes"]

    def test_direct_membership(self):
        source = json.loads(Path(__file__).with_name("pools-7033.json").read_bytes())
        self.assertEqual(self.data["build"], BUILD)
        self.assertEqual(set(self.heroes), {hero["id"] for hero in read("catalog")["heroes"]})
        self.assertEqual(set(self.heroes), set(source))
        self.assertEqual(len(self.heroes), 31)
        counts = {"items": 0, "antiques": 0}
        for hero, groups in self.heroes.items():
            self.assertEqual(set(groups), set(counts))
            self.assertTrue((ASSETS / "art" / (hero + ".webp")).is_file())
            self.assertFalse(set(groups["items"]) & set(groups["antiques"]))
            for kind, keys in groups.items():
                self.assertEqual(keys, [self.atlas["aliases"].get(k, k) for k in source[hero][kind]])
                self.assertEqual(len(set(keys)), len(keys))
                self.assertFalse(set(keys) - self.atlas["gear"].keys())
                counts[kind] += len(keys)
        self.assertEqual(counts, {"items": 469, "antiques": 395})

    def test_shared_offers_are_not_regular_rolls(self):
        shared = self.data["limited"]
        self.assertEqual(len(shared), 27)
        self.assertEqual(len(set(shared)), 27)
        self.assertFalse(set(shared) - self.atlas["gear"].keys())
        for hero in self.heroes.values():
            self.assertNotIn("item_blink", hero["items"])
            self.assertNotIn("item_force_staff", hero["items"])
            self.assertIn("item_black_king_bar", hero["items"])
        self.assertIn("item_black_king_bar", shared)
        self.assertIn("item_radiance", shared)
        self.assertNotIn("item_radiance", self.heroes["bex"]["items"])
        self.assertNotIn("item_falcon_blade", self.heroes["troll_warlord"]["items"])
        self.assertIn("item_falcon_blade", shared)

    def test_upgrades_are_separate(self):
        mapping = self.data["upgrades"]
        self.assertEqual({base:len(v) for base,v in mapping.items()},
                         {"item_blink":3, "item_force_staff":11, "item_aether_lens":13})
        self.assertEqual(mapping["item_blink"]["largo"], "item_overwhelming_blink")
        self.assertEqual(mapping["item_force_staff"]["axe"], "item_force_boots")
        self.assertEqual(mapping["item_aether_lens"]["gyrocopter"], "item_spy_gadget")
        for base, upgrades in mapping.items():
            self.assertIn(base, self.data["limited"])
            self.assertFalse(set(upgrades) - self.heroes.keys())
            self.assertFalse(set(upgrades.values()) - self.atlas["gear"].keys())


if __name__ == "__main__":
    unittest.main()
