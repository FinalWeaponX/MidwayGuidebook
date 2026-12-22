"""Build the offline catalog using the friend's checkout and its 1.1.0 release.

Usage: python tools/import_catalog.py PATH_TO_CHECKOUT PATH_TO_RELEASE_EXE
Build dependencies: requests, pillow, pyinstaller. The release is read as an archive.
"""
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
from hashlib import sha256
import argparse
import json
import sys
from urllib.parse import urlparse

import requests
from game_rules import apply_game_rules
from PIL import Image
from PyInstaller.archive.readers import CArchiveReader

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "app/src/main/assets"
ART = ASSETS / "art"


def save_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf8")


def download_icon(url):
    if not url or urlparse(url).scheme != "https":
        return url, ""
    name = "art/" + sha256(url.encode()).hexdigest()[:16] + ".webp"
    target = ASSETS / name
    if not target.exists():
        for attempt in range(2):
            try:
                response = requests.get(url, timeout=(6, 15))
                response.raise_for_status()
                image = Image.open(BytesIO(response.content)).convert("RGBA")
                image.thumbnail((96, 96))
                image.save(target, quality=88)
                break
            except (OSError, requests.RequestException) as error:
                if attempt or getattr(getattr(error, "response", None), "status_code", None) == 404:
                    print("No image:", url, flush=True)
                    return url, ""
    return url, name


def load_game_data(source):
    data = json.loads((source / "data/cache/midway_data.json").read_bytes())
    return apply_game_rules(data)


def import_catalog(source, release):
    sys.path.insert(0, str(source))
    from advisor.knowledge import DIFFICULTIES, SPECIAL_BUILDS

    data = load_game_data(source)
    archive = CArchiveReader(str(release))
    ART.mkdir(parents=True, exist_ok=True)
    app_icon = Image.open(source / "assets/app_icon.ico").convert("RGBA")
    app_icon.save(ROOT / "app/src/main/res/drawable-nodpi/midway.png")
    app_icon.resize((64, 64), Image.Resampling.LANCZOS).save(ART / "mark.png")
    for hero_id in data["heroes"]:
        key = "seed_data\\portraits\\portrait\\" + hero_id + ".png"
        portrait = Image.open(BytesIO(archive.extract(key)))
        portrait.save(ART / (hero_id + ".webp"), lossless=True)

    souvenirs = {item["id"]: item for item in data["souvenirs"]}
    def relic_search(s):
        parts = [s.get("name_en"), s.get("client_zh")]
        if s["id"].endswith("_deadeye_flintlocks"):
            parts.append("神射手燧发枪")
        return " ".join(filter(None, parts))

    opening_items = [dict(id=s["id"], name=s["name_zh"], search=relic_search(s),
                          group="纪念品", hero=s.get("only_hero"), icon=s.get("icon_url"),
                          effect=s.get("summary") or s.get("description", ""))
                     for s in souvenirs.values()]
    items = []
    for entry in opening_items:
        official = souvenirs[entry["id"]].get("client_zh")
        if official:
            entry["clientZh"] = official
    for aug in data["augments"]:
        items.append(dict(id=aug["id"], name=aug["name"], group=aug["category_zh"],
                          kind="augment", hero=aug.get("hero_id"), ability=aug.get("ability_name", ""), effect=aug["description"],
                          icon=aug.get("icon_url"), search=" ".join(aug.get("aliases") or []),
                          eldritch=aug["category"] == "eldritch"))
    for aug in data["souvenir_augments"].values():
        target = souvenirs[aug["targetSouvenirId"]]
        items.append(dict(id=aug["id"], name=aug["name"], group="纪念品强化",
                          kind="souvenir_augment", hero=target.get("only_hero"), target=target["id"],
                          effect=aug["effect"], icon=target.get("icon_url"),
                          search=relic_search(target), eldritch=False))

    all_items = items + opening_items
    with ThreadPoolExecutor(max_workers=12) as pool:
        icons = dict(pool.map(download_icon, sorted({a["icon"] or "" for a in all_items})))
    for item in all_items:
        item["icon"] = icons.get(item["icon"]) or ""

    heroes = []
    for hero in data["heroes"].values():
        hid = hero["id"]
        builds = [dict(id=b["id"], name=b["name"]) for b in SPECIAL_BUILDS.get(hid, [])]
        heroes.append(dict(id=hid, name=hero["name_zh"], en=hero["name_en"],
                           attr=hero["primary_attr"], role=hero.get("role_tag", ""),
                           builds=builds, starter=hero.get("unlock_tier") == "starter"))
    save_json(ASSETS / "catalog.json", dict(patch=data["patch"], heroes=heroes, items=items, souvenirs=opening_items,
              difficulties=[dict(id=d["id"], name=d["short_zh"]) for d in DIFFICULTIES]))
    print(len(heroes), "heroes,", len(items), "augments,", sum(bool(v) for v in icons.values()), "icons")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("checkout", type=Path)
    parser.add_argument("release", type=Path)
    args = parser.parse_args()
    import_catalog(args.checkout.resolve(), args.release.resolve())
