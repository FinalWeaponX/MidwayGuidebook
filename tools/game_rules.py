"""Import Midway rules from a locally installed, versioned Dota 2 client."""
from html import unescape
import hashlib
import json
import os
from pathlib import Path
import re

import vdf
import vpk
import requests


BUILD = 7052
POOL_SOURCE = ("https://raw.githubusercontent.com/SteamTracking/GameTracking-Dota2/"
               "0e2fd9c450a5dffe32bbe23662e30345263387fd/game/dota/pak01_dir/scripts/"
               "dark_carnival_game_mode_item_pool.vdata")
POOL_SHA = "c3a7211f6191401093f06a28d3f9f5179b053ce9f5c7e48c7ff29e5094cdd0d9"
POOL_FILE = Path(__file__).with_name("pools-7033.json")


def hero_pools():
    if not POOL_FILE.exists():
        response = requests.get(POOL_SOURCE, timeout=40)
        response.raise_for_status()
        if hashlib.sha256(response.content).hexdigest() != POOL_SHA:
            raise ValueError("Unexpected hero pools for build 7033")
        text = response.content.decode("utf-8-sig")
        heroes = re.findall(r'm_sHeroName = "npc_dota_hero_(\w+)"(.*?)(?=\n\t})', text, re.S)
        columns = {"main":"Souvenirs", "flex":"FlexSouvenirPool", "items":"Items", "antiques":"Antiques"}
        pools = {hero:{k:re.findall('"([^"]+)"', body.split('m_'+label+' =')[1].split(']')[0])
                       for k,label in columns.items()} for hero,body in heroes}
        if len(pools) != 31:
            raise ValueError("Missing hero pool")
        POOL_FILE.write_text(json.dumps(pools, indent=1), encoding="utf8")
    return json.loads(POOL_FILE.read_bytes())


FIELD_NAMES = {
    "tidebringer_charges": "潮汐使者充能次数", "headshot_damage_multiplier": "爆头伤害倍数",
    "bash_lifesteal_pct": "%重击吸血", "bonus_move_speed": "移动速度",
    "strike_interval": "攻击间隔", "slow_pct": "%移动减速",
    "AbilityCooldown": "冷却时间", "AbilityChargeRestoreTime": "充能恢复时间",
    "AbilityManaCost": "魔法消耗", "AbilityCastRange": "施法距离", "AbilityDamage": "伤害",
    "AbilityCharges": "充能次数", "additional_levels": "额外技能等级",
    "radius": "范围半径", "ricochet_radius_end": "弹射末端半径", "blast_width_end": "末端宽度",
    "starfall_secondary_radius": "第二次落星范围", "dragon_slave_width_end": "龙破斩末端宽度",
    "num_cannon_volleys": "齐射次数", "replica_damage_outgoing": "%幻象输出伤害",
    "smash_damage": "撞击伤害", "smash_radius": "撞击半径", "tether_mana_amp": "%连接魔法恢复加成",
    "max_target_distance": "最大目标距离", "cleave_attacks": "分裂攻击次数",
    "illusion_damage_out_pct": "%幻象输出伤害", "movespeed_bonus_burst": "爆发移速加成",
}
PERCENT_REDUCTIONS = {"AbilityCooldown", "AbilityManaCost", "AbilityChargeRestoreTime"}


def clean(text):
    text = re.sub(r"<br\s*/?>", "\n", text, flags=re.I)
    return unescape(re.sub(r"<[^>]+>", "", text)).replace(r"\n", "\n").strip()


def scalar(value):
    return value.get("value", "") if isinstance(value, dict) else value


def pretty(value):
    return f"{float(value):g}"


def apply_game_rules(data):
    if not os.getenv("DOTA_GAME_ROOT"):
        raise ValueError("Set DOTA_GAME_ROOT to the Dota 2 game directory before importing data.")
    game = Path(os.environ["DOTA_GAME_ROOT"])
    if f"ClientVersion={BUILD}" not in (game / "dota/steam.inf").read_text().splitlines():
        raise ValueError(f"Use Dota 2 client build {BUILD} for this snapshot")
    pools = hero_pools()
    if pools.keys() != data["heroes"].keys():
        raise ValueError("Incomplete hero pools")
    encounters = {
        "tiny_grow": ("最大生命值 +25%、移动速度 -15。", "+25%, -15"),
        "tiny_shrink": ("移动速度 +65、最大生命值 -10%。", "+65, -10%"),
        "tonko_cooldown_reduction": ("冷却时间减少 +9%、作用范围 -30。", "+9%, -30"),
        "tonko_aoe_bonus": ("作用范围 +65、冷却时间减少 -8%。", "+65, -8%"),
    }
    for entry in data["augments"]:
        slug = entry["id"].removeprefix("item_dark_carnival_affix_event_npc_")
        if slug in encounters:
            entry["description"], entry["values"] = encounters[slug]
            entry["tier_values"] = [entry["values"]]
    addon = game / "dota_addons/dark_carnival"

    def kv(file):
        return vdf.loads((addon / file).read_text("utf-8-sig"))

    def abilities(file):
        return kv(f"scripts/npc/{file}.txt")["DOTAAbilities"]

    archive = vpk.open(str(game / "dota/pak01_dir.vpk"))
    source = archive["resource/localization/abilities_schinese.txt"].read().decode("utf-8-sig")
    locale = {k.lower(): v for k, v in re.findall(r'^\s*"([^"]+)"\s+"((?:\\.|[^"\\])*)"', source, re.M)}
    locale.update({k.lower(): v for k, v in kv("resource/addon_schinese.txt")["lang"]["Tokens"].items()})
    relics = abilities("npc_items_relics")
    special = abilities("npc_items_souvenir_affixes")
    skills = abilities("npc_items_affixes")
    active_key = "item_dark_carnival_affix_item_active_bonus"
    active = next(a for a in data["augments"] if a["id"] == active_key)
    tiers = skills[active_key]["AbilityValues"]["item_active_bonus_pct"].split()
    active["tier_values"] = [n+"%" for n in tiers]
    active["values"] = "/".join(active["tier_values"])
    active["description"] = "提高该装备主动技能的效果数值 "+active["values"]+"。"
    bases = {**abilities("npc_abilities_custom"), **relics}
    for name, info in abilities("npc_abilities_override").items():
        if not isinstance(info, dict):
            continue
        bases.setdefault(name, {}).setdefault("AbilityValues", {}).update(info.get("AbilityValues", {}))

    def tooltip(ability, suffix=""):
        return locale.get(("DOTA_Tooltip_Ability_" + ability + suffix).lower(), "")

    def read_fields(affix):
        fields = []
        for ability, entries in affix["AbilityValues"].items():
            for key, values in entries.items():
                label = tooltip(ability, "_"+key) or tooltip(ability.removesuffix("_dc"), "_"+key) or FIELD_NAMES.get(key)
                if key == "strike_interval" and ability == "kez_echo_slash":
                    label = "攻击间隔"
                if key == "base_damage" and ability == "kez_raptor_dance":
                    label = "基础伤害"
                if key == "strength_pct" and ability.endswith("_sugarsnaps"):
                    label = "%力量转为伤害和治疗"
                if key == "rage_effect_pct" and ability.endswith("_berserkers_kit"):
                    label = "%即时攻击与残废/诱捕效果"
                if not label:
                    raise ValueError(f"Missing field name: {ability}/{key}")
                label = clean(label).strip().strip("：:").strip()
                if key == "AbilityDuration" and label == "DURATION":
                    label = "持续时间"
                original = bases.get(ability, {}).get("AbilityValues", {}).get(key, {})
                reduction = key in PERCENT_REDUCTIONS or isinstance(original, dict) and original.get("affix_percent_reduction") == "1"
                unit = "%" if "%" in label or reduction or key.endswith(("_pct","_percent")) else ""
                if not unit and ("duration" in key.lower() or key in ("invis_fade_time","stun_duration","cooldown_reduction")):
                    unit = "秒"
                fields.append(dict(name=label.strip("%+ ").strip(), unit=unit, reduction=reduction,
                                   key=key, values=[pretty(n) for n in values.split()]))
        return fields

    def effect(fields):
        return "。".join(f["name"] + ("缩减 " if f["reduction"] else " ") +
                         "/".join(n+f["unit"] for n in f["values"]) for f in fields) + "。"

    def levels(fields):
        return ["，".join(f["name"] + ("缩减 " if f["reduction"] else " ") +
                         f["values"][n]+f["unit"] for f in fields) for n in range(4)]

    souvenirs = {s["id"]: s for s in data["souvenirs"]}
    if souvenirs.keys() != relics.keys():
        raise ValueError("Souvenir IDs differ from the pinned release")
    for key, item in souvenirs.items():
        item["main_heroes"] = [h for h,p in pools.items() if key in p["main"]]
        item["flex_heroes"] = [h for h,p in pools.items() if key in p["flex"]]
        if not item.get("only_hero"):
            item["pool_type"] = "shared_main" if item["main_heroes"] else "universal_flex"
        description = tooltip(key, "_Description")
        # Fix placeholder errors in the Chinese templates before substituting values.
        if key.endswith("_drum_magazine"):
            description = description.replace("%attack_speed_per_attack%" * 2, "%attack_speed_per_attack%")
        elif key.endswith("_lightning_hands"):
            description = description.replace("int_damage_multiplier", "int_damage_pct")
        elif key.endswith("_blade_dance"):
            description = description.replace("冷却时间：%post_swiftslash_invulnerability_duration%", "冷却时间：%AbilityCooldown%")
        elif key.endswith("_dimensional_blade"):
            description = description.replace("下次攻击", "下%cleave_attacks%次攻击")
        elif key.endswith("_nothl_sigil"):
            description = "虚无投影可在 1 级学习，最高等级 +1。戴泽的灵魂获得 %soul_attack_speed% 攻击速度，攻击时按造成伤害的 %soul_lifesteal_pct%%% 治疗本体。"
        elif key.endswith("_deadeye_flintlocks"):
            item["name_zh"] = "神枪手燧发枪"
            # Include the cooldown even when a screen only renders the effect.
            description = "神枪在手触发时，每个被命中的目标都会射出弹无虚发，造成该技能原伤害的 %bounce_strength_pct%%%。触发后冷却 %AbilityCooldown% 秒。"
        elif key.endswith("_supernova") and "DOTA_ABILITY_BEHAVIOR_IGNORE_MUTED" in relics[key]["AbilityBehavior"]:
            description += "物品被禁用时仍可触发。"
        elif key.endswith("_squirrel_scope"):
            description = "一箭穿心可在 1 级学习，最高等级 +1，魔法消耗降低 %manacost_reduction_pct%%%。用它击杀队长会刷新冷却，并永久获得 %spell_amp_per_captain%%% 技能增强，每关最多计入 %max_captains_per_round% 名队长。"
        elif key.endswith("_berserkers_kit"):
            description = "旋风飞斧每命中一个敌人，就对其进行一次 %rage_effect_pct%%% 伤害的即时攻击。远程飞斧必定残废，近战飞斧必定诱捕，伤害和持续时间按相同倍率计算。"
        elif key.endswith("_sugarsnaps"):
            description = "龙炎饼干的撞击伤害额外增加电炎绝手力量的 %strength_pct%%%，并按撞击伤害治疗目标。落地后目标获得 %bonus_movement_speed%%% 移动速度，持续 %duration% 秒。"
        elif key.endswith("_miniature_igloo"):
            description = "冰封禁制持续时间延长 %bonus_duration% 秒，可对友军施放。对敌人释放时，沿途友军也能受益。按伤害的 %heal_pct%%% 治疗友军，攻击该友军的敌人也会受到冰封禁制，持续时间为原来的 %counter_duration_pct%%%。"
        elif key.endswith("_wild_raptors"):
            description = "获得 %hawk_count% 只环绕自身的猛禽，每 %hawk_base_attack_interval% 秒俯冲附近敌人，造成 %dive_damage% + %dive_damage_strength_pct%%% 自身力量的伤害并缠绕 %dive_root_duration% 秒。"
        elif key.endswith("_sawed_off_barrel"):
            description = "主动施放爆头，攻击前方 %distance% 距离锥形范围内的所有敌人。每个目标必定触发爆头，爆头伤害为 %headshot_damage_multiplier% 倍，减速为 %headshot_multiplier% 倍，击退倍数为减速倍数的 %knockback_pct%%%。冷却 %cooldown% 秒，消耗 %mana_cost% 魔法。"
        elif key.endswith("_heavy_dice"):
            description = "巨力重击按造成伤害的 %bash_lifesteal_pct%%% 回复生命。每次重击结束时，有机会再次重击同一目标，几率为巨力重击触发几率的 %rebash_chance_pct%%%，可无限连锁。"
        elif key.endswith("_planeshifting_gauntlets"):
            description = "幽冥一击可在 1 级学习，最高等级 +1。施放后进入虚无状态，持续 %ethereal_duration% 秒，仍可攻击。期间攻击速度和移动速度各增加 %bonus_attack_speed%，随机效果的触发几率提升 %bonus_proc_chance_pct%%%。"
        elif key.endswith("_curse_whistle"):
            description = "舒格斯尖啸命中的友军获得等同于该技能伤害的治疗，以及持续 %buff_duration% 秒的 %lifesteal_pct%%% 物理和魔法吸血。小贝在尖啸期间也获得吸血效果。"
        elif key.endswith("_solar_battery"):
            description = "熠熠生辉可主动施放，消耗%mana_cost%魔法，冷却%cooldown%秒。接下来%duration%秒增加%attack_speed%攻击速度，每次攻击都触发熠熠生辉的强力攻击。"
        values = {k.lower(): scalar(v) for k, v in {**relics[key], **relics[key]["AbilityValues"]}.items()}
        description = re.sub(r"%([A-Za-z_]\w*)%", lambda m: values[m[1].lower()], description)
        item["description"] = clean(description.replace("%%", "%")).replace("为就正常", "为正常").replace("移动动", "移动")
        item["summary"] = " ".join(item["description"].split())
        item["cooldown"] = values.get("abilitycooldown") or None
        # Compare against the final guide name after any tooltip corrections.
        client_name = clean(tooltip(key))
        if client_name and client_name != item["name_zh"]:
            item["client_zh"] = client_name
        item["augment_ids"] = []

    augments = {}
    for key, definition in special.items():
        target = next(k for k in definition["AbilityValues"] if k in souvenirs)
        item = souvenirs[target]
        fields = read_fields(definition)
        if key.endswith("dragon_shells_charges"):
            fields[0]["name"] = "额外充能次数"
        # These bonuses add to a fixed relic value. Keep the threshold and the
        # resulting effect available alongside the per-socket increment.
        if key.endswith(("captains_wheel_duration", "wingmans_badge_count", "dancing_dragon_cast_range",
                         "aviators_radio_power", "claddish_cutlass_speed_stacks", "heavy_dice_chance",
                         "sawed_off_barrel_multiplier_distance", "planeshifting_gauntlets_attack_speed",
                         "sunward_armor_counter_chance", "wild_raptors_dive", "berserkers_kit_rage_effect_pct",
                         "squirrel_scope_spell_amp", "sugarsnaps_movement_speed_duration", "dirty_claws_stacks_applied")):
            for field in fields:
                field["base"] = float(scalar(relics[target]["AbilityValues"][field["key"]]))
                if field["key"] == "light_strike_array_pct":
                    field["name"] = "光击阵半径与伤害比例"
                if field["key"] == "wingman_count":
                    field["unit"] = "架"
        title = "、".join(dict.fromkeys(f["name"] for f in fields))
        if key.endswith("dancing_dragon_cast_range"):
            title = "施法距离与光击阵威力"
        first_level = next(i + 1 for i in range(4) if any(float(f["values"][i]) for f in fields))
        tier_values = levels(fields)
        if "base" in fields[0]:
            tier_values = ["，".join(f["name"]+" "+pretty(f["base"]+float(f["values"][i]))+f["unit"]
                                   for f in fields) for i in range(4)]
        augments[key] = dict(id=key, name=item["name_zh"]+" · "+title, targetSouvenirId=target, firstLevel=first_level,
                             effect="词条加成："+effect(fields), tier_values=tier_values, fields=fields)
        item["augment_ids"].append(key)
    data["souvenir_augments"] = augments

    old = {a["id"].lower(): a for a in data["augments"] if a["category"] == "hero_skill"}
    hero_terms = []
    for key, definition in skills.items():
        if key == "item_dark_carnival_affix_kez_echo_slash_katana_strikes" and definition.get("AffixDropDisabled") == "1":
            continue
        prefix = key.removeprefix("item_dark_carnival_affix_")
        if definition.get("AffixSupportAbility") and key.lower() in old:
            entry = old[key.lower()]
            values = definition["AbilityValues"]["affix_bonus_pct"].split()
            entry["tier_values"] = [v+"%" for v in values]
            entry["description"] = "该装备内的"+entry["ability_name"]+"强化效果提升 "+"/".join(entry["tier_values"])+"。"
            hero_terms.append(entry)
            continue
        hero = next((h for h in data["heroes"] if prefix.startswith(h+"_")), None)
        if not hero or not definition.get("AbilityValues"):
            continue
        fields = read_fields(definition)
        ability = next(iter(definition["AbilityValues"]))
        entry = old.get(key.lower())
        if not entry:
            same_skill = next((v for k,v in old.items() if k.startswith("item_dark_carnival_affix_"+ability.lower()+"_")), None)
            source_ability = next((a for a in data["heroes"][hero]["abilities"] if a["id"] == ability), None)
            ability_name = same_skill["ability_name"] if same_skill else clean(tooltip(ability) or source_ability["name"])
            entry = dict(id=key, hero_id=hero, ability_name=ability_name, category="hero_skill",
                         category_zh="英雄技能", icon_url=(same_skill or source_ability).get("icon_url"),
                         aliases=[], tags=[], source="", rarity_tier="")
        entry["name"] = entry["ability_name"] + " · " + "、".join(dict.fromkeys(f["name"] for f in fields))
        entry.update(description=effect(fields), tier_values=levels(fields))
        if key == "item_dark_carnival_affix_troll_warlord_whirling_axes_AbilityCooldown_AbilityManaCost":
            # The two casts are separate client targets with identical bonuses.
            per_cast = {f["key"]: f for f in fields}
            assert len(per_cast) == 2 and fields[:2] == fields[2:]
            reductions = per_cast["AbilityCooldown"]["values"]
            costs = per_cast["AbilityManaCost"]["values"]
            entry["description"] = ("近战与远程飞斧各有 9 秒基础冷却，神杖后各 4.5 秒。两种形态共享此词条的加成。"
                                    + "冷却时间缩减 " + "%/".join(reductions) + "%，魔法消耗缩减 " + "%/".join(costs) + "%。")
            entry["tier_values"] = [f"冷却时间缩减 {c}%，魔法消耗缩减 {m}%" for c, m in zip(reductions, costs)]
        hero_terms.append(entry)
    data["augments"] = [a for a in data["augments"] if a["category"] != "hero_skill"] + hero_terms
    return data
