"""Refresh the build glossary from the friend's catalog and official Chinese item names."""
import json
import sys
from pathlib import Path
from urllib.parse import urlparse

from import_replays import ASSETS, fetch, save

# Concise descriptions of the equipment seen in this snapshot, from Valve's Chinese item datafeed.
GEAR_NOTES = {
    "greater_crit":"普攻暴击", "ultimate_scepter":"升级英雄技能", "octarine_core":"缩短冷却",
    "hydras_breath":"攻击附毒，远程可分裂", "satanic":"普攻吸血", "shivas_guard":"范围减速、降低敌方攻速",
    "kaya_and_sange":"法术增强、降低耗蓝", "mjollnir":"普攻触发连环闪电", "guardian_greaves":"全队回血回蓝",
    "berserkers_sabatons":"消耗生命换攻击、力量和护甲", "butterfly":"提升攻速与闪避",
    "ristuls_devotion":"团队攻击与吸血光环", "assault":"友军加攻速、敌军减甲", "bloodstone":"技能吸血",
    "pipe":"团队魔法护盾", "desolator":"普攻减甲", "crimson_guard":"团队物理格挡", "bfury":"近战分裂",
    "echo_sabre":"近战连击", "yasha_and_kaya":"法术增强、加快施法", "moon_shard":"提升攻速",
    "devastator":"攻击附毒、降低魔抗", "specialists_array":"远程分裂射击", "starforge":"范围眩晕与灼烧",
    "armlet":"消耗生命换攻击和力量", "consecrated_wraps":"积攒能量抵挡伤害", "overwhelming_blink":"跳入敌群造成减速",
    "sange_and_yasha":"攻速与状态抗性", "cyclone":"吹风控场或自保", "mage_slayer":"降低目标技能伤害",
}

def glossary(checkout):
    source = json.loads((checkout / "data/cache/midway_data.json").read_bytes())
    prices = json.loads(fetch("https://raw.githubusercontent.com/odota/dotaconstants/"
                              "f39638469a9ef3fef03222ba9dda32153924ca05/build/items.json"))
    official = json.loads(fetch("https://www.dota2.com/datafeed/itemlist?language=schinese"))
    names = {v["name"]: v["name_loc"] for v in official["result"]["data"]["itemabilities"]}
    excluded = {"ultimate_scepter_2", "ultimate_scepter_roshan", "ultimate_orb", "relic", "mystic_staff",
                "reaver", "eagle", "soul_booster"}
    gear = {f"item_{key}": names[f"item_{key}"] for key, value in prices.items()
            if (value.get("cost") or 0) >= 2500 and names.get(f"item_{key}")
            and not key.startswith("recipe_") and key not in excluded}
    for item in [*source["materials"].values(), *source["antiques"]]:
        stem = Path(urlparse(item.get("icon_url") or "").path).stem
        for slug in (stem, (item.get("slug") or item.get("id", "")).replace("-", "_")):
            key = "item_" + slug
            if slug not in excluded and (key in gear or
                    (item.get("item_cost") or item.get("cost") or 0) >= 2500 and (key in names or slug in prices)):
                gear[key] = item["name_zh"]
                break
    skills = {hero: {a["name"]: a["description"].split("。")[0].split("\n")[0].strip("。")
                     for a in entry["abilities"] if a.get("description")}
              for hero, entry in source["heroes"].items()}
    skills["mars"]["热血竞技场"] = "召唤竞技场围住普通敌人。队长能穿墙，仍受矛伤，不会被击退"
    skills["ursa"]["怒意狂击"] = "持续攻击同一目标可叠加额外伤害，技能 1 至 4 级的上限分别为 5/6/7/8 层"
    save(ASSETS / "build-names.json", {"gear": gear, "skills": skills,
         "notes": {"item_" + k: v for k, v in GEAR_NOTES.items()}})


if __name__ == "__main__":
    glossary(Path(sys.argv[1]))
