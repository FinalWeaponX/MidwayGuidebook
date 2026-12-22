"""Build the offline Midway equipment, recipe and augment encyclopedia."""
import argparse
import ast
from concurrent.futures import ThreadPoolExecutor
from html import unescape
from io import BytesIO
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlparse

from PIL import Image
from PyInstaller.archive.readers import CArchiveReader

from import_catalog import download_icon, load_game_data
from import_replays import ASSETS, fetch, save
from player_builds import FAMILY_BY_ITEM

FEED = "https://www.dota2.com/datafeed/"
CDN = "https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/items/"
ROLE = {"weapon":"攻击装备", "caster":"法术装备", "cooldown":"法术装备", "defense":"防护装备",
        "support":"辅助装备", "utility":"辅助装备", "mobility":"移动装备",
        "普攻":"攻击装备", "施法":"法术装备", "防护":"防护装备", "团队":"辅助装备"}
HEADINGS = dict(damage="攻击力", mana_regen="魔法恢复", health="生命值", str="力量", hp_regen="生命恢复",
    armor="护甲", int="智力", attack="攻击速度", mana="魔法值", all="全属性", move_speed="移动速度",
    agi="敏捷", spell_resist="魔法抗性", cast_range="施法距离", evasion="闪避", lifesteal="吸血",
    spell_lifesteal="技能吸血", attack_range_melee="近战攻击距离", attack_range="攻击距离",
    restoration_amp="生命恢复与吸血增强", cooldown_reduction="冷却缩减", aoe_bonus="作用范围",
    attack_range_all="攻击距离", debuff_amp="负面效果增强", primary_attribute="主属性", status_resist="状态抗性",
    projectile_speed="弹道速度", max_mana_percentage="最大魔法", healing_amp="治疗增强",
    manacost_reduction="魔法消耗降低", selected_attrib="所选属性")
GROUPS = {
    "攻击装备": "broom_handle dragon_lance falcon_blade invis_sword lesser_crit mask_of_madness skypiercer specialists_array vampire_fangs",
    "法术装备": "aether_lens kaya meteor_hammer starforge",
    "防护装备": "buckler consecrated_wraps mage_slayer vanguard",
    "辅助装备": "caduceus crellas_crozier helm_of_the_dominator helm_of_the_overlord magic_wand necronomicon necronomicon_2 necronomicon_3 pavise ring_of_basilius ristuls_devotion soul_ring urn_of_shadows",
    "属性配件": "bracer null_talisman oblivion_staff pers sange soul_booster wraith_band yasha",
    "消耗与工具": "aghanims_shard magic_stick quelling_blade",
}
ITEM_GROUPS = {"item_"+k: name for name, keys in GROUPS.items() for k in keys.split()}

def cached(cache, file, url):
    path = cache / file
    if not path.is_file():
        raw = fetch(url)
        json.loads(raw)
        path.write_bytes(raw)
    return json.loads(path.read_bytes())

def normalized(name):
    return re.sub(r"[^a-z0-9]", "", (name or "").lower())

def icon_key(record):
    return Path(urlparse(record.get("icon_url") or "").path).stem

def clean(text):
    return unescape(re.sub(r"<[^>]*>", "", text or "")).strip()

def valve_effects(detail, key):
    values, stats = {}, []
    for v in detail.get("special_values", []):
        nums = v.get("values_float") or v.get("values_int") or []
        if not nums:
            continue
        # Itemdata repeats the full level series for each Dagon and Necronomicon upgrade.
        if (key.startswith("item_dagon") or key.startswith("item_necronomicon")) and len(nums) > 1:
            level = int(key.split("_")[-1]) if key.split("_")[-1].isdigit() else 1
            nums = [nums[min(level, len(nums))-1]]
        val = "/".join(f"{n:.4g}" for n in nums)
        values[v["name"].lower()] = val
        label = clean(v.get("heading_loc"))
        label = re.sub(r"\$(\w+)", lambda m: HEADINGS.get(m[1], ""), label)
        if label.strip("+-：: "):
            stats.append(label.rstrip("：:") + " " + val + ("%" if v.get("is_percentage") else ""))
    desc = detail.get("desc_loc") or ""
    desc = re.sub(r"</h1>", "。", desc, flags=re.I)
    desc = re.sub(r"<br\s*/?>", "\n", desc, flags=re.I)
    desc = re.sub(r"(?<!%)%([a-zA-Z_]\w*)%", lambda m: values.get(m[1].lower(), "相应数值"), desc)
    desc = clean(desc.replace("%%", "%"))
    return [s.strip() for s in desc.splitlines() if s.strip()], stats

def category(key, role, group, recipes, detail):
    if group == "antique":
        return "古董"
    if key in ITEM_GROUPS:
        return ITEM_GROUPS[key]
    if role in ROLE:
        return ROLE[role]
    if key in FAMILY_BY_ITEM:
        return ROLE[FAMILY_BY_ITEM[key]]
    if any(k in key for k in ("boots", "blink", "treads", "sabatons")):
        return "移动装备"
    if detail.get("item_initial_charges", 0) > 0 and not recipes:
        return "消耗与工具"
    if not recipes:
        return "属性配件"
    return "其他装备"

def import_atlas(source, release, cache):
    cache.mkdir(parents=True, exist_ok=True)
    src = load_game_data(source)
    sys.path.insert(0, str(source))
    from advisor.knowledge import EXTRA_BASE_MATERIALS, EXTRA_SHOP_ITEMS
    extra = {**EXTRA_BASE_MATERIALS, **EXTRA_SHOP_ITEMS}
    # This map is local to the upstream downloader, so read its literal without running the app.
    tree = ast.parse((source / "advisor/api_client.py").read_text("utf8"))
    upstream_icons = next(ast.literal_eval(n.value) for n in ast.walk(tree) if isinstance(n, ast.Assign)
                          and any(isinstance(t, ast.Name) and t.id == "extra_valve_icons" for t in n.targets))
    official = cached(cache, "itemlist.json", FEED+"itemlist?language=schinese")["result"]["data"]["itemabilities"]
    by_id = {i["id"]:i["name"] for i in official}
    by_name = {i["name"]:i for i in official}
    english = {normalized(i.get("name_english_loc")):i["name"] for i in official if not i["name"].startswith("item_recipe_")}
    antiques = {a["slug"]:a for a in src["antiques"]}
    friend = {k:{**extra.get(k,{}), **v} for k,v in src["materials"].items()}
    friend = {**extra, **friend, **{k:{**friend.get(k,{}), **v} for k,v in antiques.items()}}
    slugs, records = {}, {}
    for slug, v in friend.items():
        stem = icon_key(v)
        candidates = [upstream_icons.get(slug, ""), stem, slug.replace("-", "_")]
        key = next(("item_"+n for n in candidates if n and "item_"+n in by_name), None)
        key = key or english.get(normalized(v.get("name_en"))) or "item_"+slug.replace("-", "_")
        slugs[slug] = key
        records[key] = (slug, v)
    special_alias = {"item_dc_fairy_trinket":slugs["fairys-trinket"], "item_necronomicon_4":slugs["book-of-the-dead"]}
    aliases = {**{"item_dc_"+s.replace("-","_"):slugs[s] for s in antiques}, **special_alias}
    aliases.update(item_dc_tranquil_boots="item_tranquil_boots", item_dc_boots_of_bearing="item_boots_of_bearing")
    common = json.loads((ASSETS / "build-names.json").read_bytes())
    observed = json.loads((ASSETS / "replays.json").read_bytes())["equipmentSeen"]
    needed = set(records) | common["gear"].keys()
    needed.update(aliases.get(k,k) for k in observed if k in aliases or k in records or k in by_name)
    # Include all ingredients recursively, including alternative recipes and repeated materials.
    def recipes(key):
        _, v = records.get(key, ("", {}))
        if v.get("recipes"):
            return [dict(parts=[slugs[s] for s in r["ingredients"]], fee=r.get("recipeCost",0),
                         total=r.get("totalCost"), source="活动图鉴") for r in v["recipes"]]
        scroll = "item_recipe_" + key.removeprefix("item_")
        routes = by_name.get(scroll, {}).get("recipes") or []
        out = []
        for route in routes:
            ingredients = [by_id[n] for n in route["items"]]
            slips = [k for k in ingredients if k.startswith("item_recipe_")]
            out.append(dict(parts=[k for k in ingredients if k not in slips], scrolls=[scroll,*slips], source="常规物品表"))
        if not out and v.get("ingredients"):
            out = [dict(parts=[slugs[s] for s in v["ingredients"]], fee=None, source="好友项目配方")]
        return out
    defs = {}
    pending = sorted(needed)
    while pending:
        key = pending.pop()
        if key in defs:
            continue
        defs[key] = recipes(key)
        pending.extend(child for r in defs[key] for child in r["parts"] if child not in defs)
    slips = {s for routes in defs.values() for r in routes for s in r.get("scrolls", [])}
    def get_detail(key):
        i = by_name[key]["id"]
        data = cached(cache, f"{i}.json", FEED+f"itemdata?language=schinese&item_id={i}")
        return key, next((v for v in data["result"]["data"]["items"] if v["name"] == key), {})
    with ThreadPoolExecutor(max_workers=8) as pool:
        details = dict(pool.map(get_detail, sorted((defs.keys() | slips) & by_name.keys())))
    archive = CArchiveReader(str(release))
    def gear_icon(key):
        slug, v = records.get(key, ("", {}))
        for tag in ("antique", "material", "extra_item"):
            name = f"seed_data\\portraits\\items\\{tag}__{slug}.png"
            if name in archive.toc:
                dst = f"art/gear-{key}.webp"
                path = ASSETS / dst
                if not path.exists():
                    with Image.open(BytesIO(archive.extract(name))) as im:
                        im.thumbnail((100,100)); im.convert("RGBA").save(path, quality=88)
                return key, dst
        for url in dict.fromkeys([v.get("icon_url"), CDN+key.removeprefix("item_")+".png"]):
            if url:
                _, name = download_icon(url)
                if name:
                    return key, name
        return key, ""
    with ThreadPoolExecutor(max_workers=12) as pool:
        images = dict(pool.map(gear_icon, sorted(defs)))
    equipment = {}
    for key, routes in sorted(defs.items()):
        slug, v = records.get(key, ("", {}))
        d = details.get(key, {})
        antique = slug in antiques
        amt = v.get("item_cost") if antique else v.get("cost")
        if amt is None or (routes and routes[0]["source"] == "常规物品表"):
            amt = d.get("item_cost", amt)
        for r in routes:
            if "scrolls" in r:
                scrolls = [details[s] for s in r.pop("scrolls")]
                r["fee"] = sum(s["item_cost"] for s in scrolls)
                r["scroll"] = "、".join(s["name_loc"] for s in scrolls if s["item_cost"])
                r["total"] = amt
                r["unitCosts"] = {p:details[p]["item_cost"] for p in r["parts"] if p in details}
        effects, stats = valve_effects(d, key)
        if antique:
            effects = [("主动" if e["type"]=="active" else "被动" if e["type"]=="passive" else "")+
                       (" · "+e["name"] if e.get("name") else "")+"。"+e["description"]
                       for e in v.get("effects",[]) if e.get("description")] or [v["short_summary"]]
            stats = v.get("stats",[])
        if not effects and not stats:
            effects = [s for s in (v.get("short_summary") or v.get("tip") or common["notes"].get(key),) if s]
        if key == "item_wraith_pact" and not effects:
            effects = ["主动召出图腾，削弱周围敌人的物理输出。被动为队友提供吸血、攻击、护甲及回蓝光环。"]
            stats = ["+"+str(int(s["values_float"][0]))+" "+HEADINGS[s["name"][6:]]
                     for s in d["special_values"] if s["name"] in ("bonus_health","bonus_mana")]
        # Midway has its own ability overrides in npc_abilities_override.
        if key in ("item_rod_of_atos", "item_gungir"):
            damage = 100 if key == "item_rod_of_atos" else 200
            effects.append(f"迷乱奇境中冷却 10 秒。弹道沿途对 150 范围内的敌人造成 {damage} 点伤害，伤害和范围可受装备主动技能强化。")
        if key == "item_princes_knife":
            effects.append("法师克星持续期间还会降低目标 40% 技能增强。")
        if key == "item_pavise":
            effects = ["主动 · 保护。为友军提供可吸收 250 点物理伤害的护盾，持续 7 秒。",
                       "不同英雄的长盾和炎阳纹章施加的护盾可以叠加。"]
        if key == "item_solar_crest":
            effects = ["主动 · 日耀。为友军提供 5 点护甲、60 攻击速度、15% 移动速度和 350 点物理伤害护盾，持续 7 秒。",
                       "对自己施放时，护甲、移动速度和攻击速度加成减半。",
                       "不同英雄施加的日耀可以叠加，护盾也能与长盾的护盾叠加。"]
        if key == "item_pipe":
            effects = ["主动 · 魔法护盾。为 1200 范围内的友军提供可吸收 425 点魔法伤害的护盾，持续 8 秒。",
                       "被动 · 洞察光环。为 1200 范围内的友军提供 8% 魔法抗性。"]
        if key == "item_force_field":
            effects.append("7038 已修复护盾异常。")
        if key == "item_kaya_and_sange":
            effects.append("装备属性强化现在也会提高魔法消耗降低。")
        if key == "item_tranquil_boots":
            effects = ["主动 · 回春。8 秒内治疗目标 400 点生命，冷却 30 秒。", "被动 · 宁静。提供 6 点每秒生命恢复和 65 移动速度。"]
            stats = []
        if key == "item_boots_of_bearing":
            effects[0] += "同时在 8 秒内为自己恢复 400 点生命，冷却 30 秒。"
        group = category(key,v.get("role"),"antique" if antique else "",routes,d)
        name = common["gear"].get(key) or v.get("name_zh") or d.get("name_loc") or by_name.get(key,{}).get("name_loc")
        if key == "item_travel_boots_2":
            name = "远行鞋（2 级）"
        equipment[key] = dict(id=key,name=name,group=group,en=v.get("name_en") or by_name.get(key,{}).get("name_english_loc",""),
                              cost=amt,icon=images[key],effects=effects,stats=stats,recipes=routes,
                              channel=v.get("channel") or "", aliases=v.get("aliases",[]) if not antique else [])
    # Non-purchasable event drops have separate identities in the replay.
    # In particular the broken scepter cannot be counted as an Aghanim upgrade.
    for suffix, name, cost, desc, stats in [
        ("aghanim_scepter", "破碎神杖", 4200, "失去神杖升级技能的效果，只提供属性。", ["全属性 +10", "生命值 +175", "魔法值 +175"]),
        ("mango_tree", "芒果树", 0, "指定地点种树，每 60 秒产生一颗魔法芒果，并提供顺畅视野。", []),
        ("repair_kit", "维修器具", 0, "在 30 秒内为目标建筑恢复 40% 生命值，期间额外提供 10 点护甲。冷却 60 秒。", ["每秒生命恢复 +25"]),
    ]:
        key = "item_dc_" + suffix
        equipment[key] = dict(id=key,name=name,group="消耗与工具",en=suffix.replace("_"," "),
                              cost=cost,icon="",effects=[desc],stats=stats,recipes=[],channel="drop",aliases=[])
    aug = {a["id"]:dict(rarity=a.get("rarity_tier"),levels=a.get("tier_values") or [],source=a.get("source") or "",
                        tags=a.get("tags") or []) for a in src["augments"]}
    for a in src["souvenir_augments"].values():
        if a.get("tier_values"):
            aug[a["id"]] = {"levels": a["tier_values"], "firstLevel": a["firstLevel"], "fields": a["fields"]}
            continue
        series = re.findall(r"-?\d+(?:\.\d+)?%?(?:/-?\d+(?:\.\d+)?%?){3}(?![\d/])", a["effect"])
        if series:
            aug[a["id"]] = {"levels":[", ".join(values) for values in zip(*(s.split("/") for s in series))]}
    souvenirs = {s["id"]:dict(description=s.get("description") or s.get("summary"),cooldown=s.get("cooldown"),
                              category=s.get("primary_category"),pool=s.get("pool_type"),
                              mainHeroes=s["main_heroes"],flexHeroes=s["flex_heroes"],
                              augmentIds=s["augment_ids"]) for s in src["souvenirs"]}
    save(ASSETS / "atlas.json", dict(gear=equipment,aliases=aliases,augments=aug,souvenirs=souvenirs,
         exchange=src["upgrades"]["branches"]))
    print("Equipment",len(equipment), "missing names", [k for k,v in equipment.items() if not v["name"]],
          "missing icons", [k for k,v in equipment.items() if not v["icon"]],
          "missing effects", [k for k,v in equipment.items() if not(v["effects"] or v["stats"])],flush=True)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("checkout","release","cache"):
        parser.add_argument(arg,type=Path)
    args = parser.parse_args()
    import_atlas(args.checkout.resolve(),args.release.resolve(),args.cache.resolve())
