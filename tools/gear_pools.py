"""Read shop pools directly from the two Valve resources in the installed game.

This small reader is intentionally tied to the KV3 v5 layout of the pinned files.
It reads the string-reference runs for the named fields only. Reject other
layouts instead of silently interpreting a changed schema as a valid pool.
"""
import hashlib
import json
import os
from pathlib import Path
import struct

ASSETS = Path(__file__).resolve().parents[1] / "app/src/main/assets"
BUILD = 7049
BASE = "scripts/dark_carnival_game_mode"
FILES = {
    BASE + "_item_pool.vdata_c": "8bd10b995d280916ba64b2d797625698b043b60de7d8b2a336829f757bd5624e",
    BASE + ".vdata_c": "ae7d5580a3862a7705f6262ed7127f20417357fff63dfc67f0fcebe8641b9121",
}


def reference_stream(data):
    from lz4.block import decompress
    pos = data.index(b"DATA") + 4
    pos += struct.unpack_from("<I", data, pos)[0]
    if data[pos:pos+4] != b"\x053VK" or struct.unpack_from("<I", data, pos+20)[0] != 1:
        raise ValueError("Expected LZ4 KV3 v5")
    size, packed, size2, packed2 = struct.unpack_from("<4I", data, pos+72)
    pos += 120
    table = decompress(data[pos:pos+packed], size).split(b"\0")
    words = decompress(data[pos+packed:pos+packed+packed2], size2)
    return [table[i].decode("ascii", "ignore") if i < len(table) else ""
            for (i,) in struct.iter_unpack("<I", words[:len(words)//4*4])]


def extract(resources, catalog, atlas):
    streams = []
    for path, digest in FILES.items():
        data = resources[path].read()
        if hashlib.sha256(data).hexdigest() != digest:
            raise ValueError("Unrecognized Dota resource: " + path)
        streams.append(reference_stream(data))
    pool, mode = streams
    roster = {h["id"] for h in catalog["heroes"]}

    def canonical(key):
        item = atlas["aliases"].get(key, key)
        if item not in atlas["gear"]:
            raise ValueError("Missing atlas entry for " + key)
        return item

    def entries(source, start, end, offset=0):
        i = source.index(start, offset) + 1
        j = source.index(end, i)
        if source[i] != "m_vecItemNames" or j <= i+1:
            raise ValueError("Malformed Valve item list")
        return [canonical(key) for key in source[i+1:j]]

    heroes = {}
    for i, field in enumerate(pool):
        if field != "m_sHeroName" or not pool[i+1].startswith("npc_dota_hero_"):
            continue
        hero = pool[i+1].removeprefix("npc_dota_hero_")
        if hero in heroes or hero not in roster:
            raise ValueError("Unknown or duplicate hero " + hero)
        heroes[hero] = dict(items=entries(pool, "m_Items", "m_Antiques", i),
                            antiques=entries(pool, "m_Antiques", "m_Souvenirs", i))
    if set(heroes) != roster:
        raise ValueError("Missing hero pools")
    # Shared limited-time candidates are a separate list, never merged into m_Items.
    limited = entries(mode, "m_LimitedTimeOfferItems", "m_LimitedTimeOfferAugmentUpgraders")
    upgrades = {}
    i = mode.index("m_mapLimitedTimeOfferUpgrades") + 1
    while mode[i] != "m_mapLimitedTimeSlotTypeToWeight":
        base = canonical(mode[i])
        if base not in limited or mode[i+1] != "m_mapHeroToUpgrade":
            raise ValueError("Invalid limited offer upgrade")
        i += 2
        upgrades[base] = {}
        while mode[i].startswith("npc_dota_hero_"):
            hero = mode[i].removeprefix("npc_dota_hero_")
            if hero not in roster or hero in upgrades[base]:
                raise ValueError("Invalid offer hero " + hero)
            upgrades[base][hero] = canonical(mode[i+1])
            i += 2
    if len(limited) != 27 or sum(map(len, upgrades.values())) != 27:
        raise ValueError("Incomplete limited offers")
    return dict(build=BUILD, heroes=heroes, limited=limited, upgrades=upgrades)


if __name__ == "__main__":
    import vpk
    root = Path(os.environ["DOTA_GAME_ROOT"]) / "dota"
    if f"ClientVersion={BUILD}" not in (root / "steam.inf").read_text().splitlines():
        raise ValueError(f"Expected Dota 2 build {BUILD}")
    result = extract(vpk.open(str(root / "pak01_dir.vpk")),
                     json.loads((ASSETS / "catalog.json").read_bytes()),
                     json.loads((ASSETS / "atlas.json").read_bytes()))
    (ASSETS / "gear-pools.json").write_bytes(json.dumps(result, separators=(",", ":")).encode())
