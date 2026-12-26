"""Build offline conditional counts from the DC Build Brain release. Python 3.10+, requests."""
import argparse
import gzip
import hashlib
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from time import sleep

import requests
from collections import Counter
from player_builds import PlayerBuilds
from replay_screen import Screening, START
from replay_windows import PatchWindows
try:
    from orjson import loads as read_row
except ImportError:
    read_row = json.loads
from replay_dates import SINCE, resolve_starts, BALANCE_START, SECOND_START, LIVE_START

ASSETS = Path(__file__).resolve().parents[1] / "app/src/main/assets"
PROJECT = "madonchik123/dc-build-brain"
IDS_REV = "7f8cdabbcc272f13d8dd0ec505c29e906d0b9455"
RAW = f"https://raw.githubusercontent.com/{PROJECT}"
RELEASE = f"https://api.github.com/repos/{PROJECT}/releases/tags/dc-brain-rows"


def fetch(url):
    for attempt in range(4):
        try:
            r = requests.get(url, timeout=(12, 75))
            r.raise_for_status()
            return r.content
        except requests.RequestException:
            if attempt == 3:
                raise
            sleep(2 ** attempt)


def prepare(cache):
    # Rows are published ahead of the aggregated index. Pin the extra shards
    # by upload time and check the deduplicated total in build().
    pin = json.loads(Path(__file__).with_name("replay-snapshot.json").read_bytes())
    rows = [a for a in json.loads(fetch(RELEASE))["assets"]
            if a["name"].endswith(".jsonl.gz") and a["created_at"] <= pin["generated"]]
    if len(rows) != pin["shards"]:
        raise ValueError("Incomplete replay release for the pinned snapshot")

    def shard(a):
        path = cache / a["name"]
        digest = a["digest"].removeprefix("sha256:")
        if not path.exists() or hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            data = fetch(a["browser_download_url"])
            if hashlib.sha256(data).hexdigest() != digest:
                raise ValueError(f"Digest mismatch: {path.name}")
            path.write_bytes(data)
        return path

    cache.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=8) as pool:
        paths = sorted(pool.map(shard, rows))
    ids = json.loads(fetch(f"{RAW}/{IDS_REV}/data/item_ids.json"))
    starts, undated = resolve_starts(cache, rows)
    if undated:
        raise ValueError(f"Missing {undated} match start times")
    return pin, paths, ids, starts, undated


def eligible_result(difficulty, winner):
    # The original index lists only difficulties seen when it was built.
    # Later runs include 21 and tiers above 25. Keep all positive tiers and group 5+ downstream.
    return type(difficulty) is int and difficulty > 0 and winner in (2, 3)


def first_pick(player, relic_ids):
    doors = [d for d in player.get("dialogs") or [] if d.get("npc") == "DoorPrize"]
    if len(doors) != 1:
        return None
    door = doors[0]
    picked = door.get("picked") or {}
    name = picked.get("item") or picked.get("option")
    offered = {o.get("item") or o.get("option") for o in door.get("offered") or []}
    if name not in relic_ids or name not in offered or not isinstance(door.get("round"), int):
        return None
    return relic_ids[name], door["round"]


def observations(player, door_round, scroll_ids, augment_ids):
    earliest = {}
    for shop in player.get("shop") or []:
        r = shop.get("round")
        if not isinstance(r, int):
            continue
        for sku, _level in shop.get("scrolls_bought") or []:
            index = scroll_ids.get(sku)
            if index is not None:
                earliest[index] = min(r, earliest.get(index, r))
    for index, r in earliest.items():
        if r > door_round:
            yield "bought", index
            yield ("early" if r <= 5 else "mid" if r <= 10 else "late"), index
    final = player.get("final") or {}
    for item in final.get("items") or []:
        for socket in item.get("sockets") or []:
            index = augment_ids.get((socket.get("augment") or "").lower())
            if index is not None:
                yield "final", index


def tally(pair, won):
    pair[0] += won
    pair[1] += 1


def save(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf8")


def release_change(index, windows):
    """Compare the same Dec 11 cohort across releases, including all difficulty 5+ tiers."""
    previous = index.get("compareTo")
    if not previous:
        return None
    games = sum(sum(group.values()) for group in windows.values()) - previous["windowMatches"]
    high = sum(group.get(5, 0) for group in windows.values()) - previous["high"]
    if not 0 <= high <= games:
        raise ValueError("Replay comparison requires compatible cumulative windows")
    return dict(version=previous["version"], games=games, high=high)


def build(index, paths, ids, starts, undated):
    from refresh_muerta import templates
    checks = Screening()
    catalog = json.loads((ASSETS / "catalog.json").read_bytes())
    profiles = {h["id"]: {} for h in catalog["heroes"]}
    relic_names = [s["id"] for s in catalog["souvenirs"]]
    augment_names = [a["id"] for a in catalog["items"]]
    relic_ids = {name: i for i, name in enumerate(relic_names)}
    muerta_exclusive = {r["id"] for r in catalog["souvenirs"] if r.get("hero") == "muerta"}
    augment_ids = {name.lower(): i for i, name in enumerate(augment_names)}
    assert len(augment_ids) == len(augment_names)
    scroll_ids = {int(k): augment_ids[v.lower()] for k, v in ids.items() if v.lower() in augment_ids}
    glossary = json.loads((ASSETS / "build-names.json").read_bytes())
    atlas = json.loads((ASSETS / "atlas.json").read_bytes())
    playstyles = json.loads((ASSETS / "relic-playstyles.json").read_bytes())
    community = json.loads((ASSETS / "community-builds.json").read_bytes())
    builds = PlayerBuilds(catalog, glossary, augment_ids, relic_ids, atlas, playstyles, community)
    patches = PatchWindows(catalog)
    builds.replay_builds.templates = list(templates())
    # Keep the published pair and primary socket when discovery changes its
    # favorite. Recompute every count, item timing and example from the rows.
    # A newly popular item or third augment must not redefine an existing cohort.
    builds.replay_builds.pinned = [
        plan for build_id in (7041, 7046, 7049, 7052) for plan in
        json.loads(Path(__file__).with_name(f"patch-{build_id}-templates.json").read_bytes())
    ]
    # Retain the named guide and core gear when no new run has formed yet.
    # This file contains no performance data or match IDs.
    for p in [plan for number in (7033, 7038) for plan in
              json.loads(Path(__file__).with_name(f"patch-{number}-templates.json").read_bytes())]:
        if "play" not in p:
            p["play"] = playstyles[p["relics"][0]]["play"]
        builds.replay_builds.templates.append(dict(p, sources=[]))
    seen, valid, matched = set(), 0, 0
    equipment_seen = set()
    tier_counts = Counter()
    raw_counts = Counter()
    windows = {k:Counter() for k in ("prior","interim","previous","current")}
    relic_heroes = {}
    relic_openings = Counter()
    relic_terms = {}
    for number, path in enumerate(paths):
        if number % 50 == 0:
            print(f"Processing {number}/{len(paths)} shards", flush=True)
        with gzip.open(path) as rows:
            for line in rows:
                row = read_row(line)
                match = str(row["match_id"])
                if match in seen:
                    continue
                seen.add(match)
                diff, winner = row.get("difficulty"), row.get("winner")
                if not eligible_result(diff, winner):
                    continue
                players = row.get("players") or []
                if starts.get(match, 0) >= LIVE_START and checks.omit(row, starts[match]):
                    continue
                # The equipment encyclopedia also covers items absent from this date window.
                for player in players:
                    for item in (player.get("final") or {}).get("items") or []:
                        name = item.get("item") or ""
                        if item.get("slot") in range(6) and name.startswith("item_") and not name.startswith(("item_dark_carnival_", "item_recipe_")):
                            equipment_seen.add(name)
                if str(match) not in starts:
                    continue
                start_epoch = starts[str(match)]
                window = ("prior" if start_epoch < BALANCE_START else
                          "interim" if start_epoch < SECOND_START else
                          "previous" if start_epoch < LIVE_START else "current")
                windows[window][min(diff, 5)] += 1
                if window != "current":
                    counts = Counter(p.get("hero") for p in players)
                    for player in players:
                        hero = (player.get("hero") or "").removeprefix("npc_dota_hero_")
                        if hero != "muerta" and hero in profiles and counts[player["hero"]] == 1:
                            pick = first_pick(player, relic_ids)
                            builds.record(hero, diff, winner == 2, player, pick[0] if pick else None,
                                          str(match), start_epoch)
                    continue
                valid += 1
                raw_counts[diff] += 1
                diff = min(diff, 5)
                tier_counts[diff] += 1
                cohorts = {}
                holdings = set()
                hero_counts = Counter(p.get("hero") for p in players)
                for player in players:
                    hero = (player.get("hero") or "").removeprefix("npc_dota_hero_")
                    if hero not in profiles:
                        continue
                    older_muerta = hero == "muerta" and start_epoch < START
                    pick = first_pick(player, relic_ids)
                    if pick and (not patches.eligible(hero, pick[0], start_epoch) or
                                 (older_muerta and relic_names[pick[0]] in muerta_exclusive)):
                        pick = None
                    if pick:
                        holdings.add((relic_names[pick[0]], hero))
                    for held in (player.get("final") or {}).get("relics") or []:
                        if (patches.eligible(hero, relic_ids.get(held.get("relic")), start_epoch)
                                and not (older_muerta and held["relic"] in muerta_exclusive)):
                            holdings.add((held["relic"], hero))
                    if not older_muerta and hero_counts[player["hero"]] == 1:
                        builds.record(hero, row["difficulty"], winner == 2, player, pick[0] if pick else None,
                                      str(match), starts[str(match)])
                    if pick is None:
                        continue
                    relic, start = pick
                    terms = cohorts.setdefault((hero, relic), set())
                    terms.update((scope, index) for scope, index in observations(player, start, scroll_ids, augment_ids)
                                 if patches.term_eligible(index, start_epoch))
                matched += bool(cohorts)
                for relic, hero in holdings:
                    relic_heroes.setdefault(relic, Counter())[hero] += 1
                # Both the pick and purchase must belong to the same player.
                # Multiple players taking the same pair count as one match.
                relic_openings.update({relic for hero, relic in cohorts})
                purchases = {(relic, term) for (hero, relic), terms in cohorts.items()
                             for scope, term in terms if scope == "bought"}
                for relic, term in purchases:
                    relic_terms.setdefault(relic, Counter())[term] += 1
                for (hero, relic), terms in cohorts.items():
                    if hero == "muerta" and start_epoch < START:
                        continue
                    cohort = profiles[hero].setdefault(diff, {}).setdefault(relic, {})
                    tally(cohort.setdefault("opening", [0, 0]), winner == 2)
                    for scope, term in sorted(terms):
                        tally(cohort.setdefault(scope, {}).setdefault(term, [0, 0]), winner == 2)
    if len(seen) != index["matches"] or valid == 0 or matched == 0:
        raise ValueError("Replay coverage does not match the source snapshot")
    print(f"{len(seen)} unique replays, {valid} known results, {matched} with recognized door picks")
    target = ASSETS / "profiles"
    target.mkdir(exist_ok=True)
    guides = builds.summarize()
    meta = checks.metadata(index["generated"])
    meta["patch7033"].update(patches.metadata())
    meta["patch7035"].update(patches.metadata35())
    meta["patch7038"].update(patches.metadata38())
    meta["latest"].update(patches.metadata41())
    if checks.checked != valid + checks.excluded.total():
        raise ValueError("Mismatched screening totals")
    if guides["muerta"]["all"]["games"] != meta["heroUpdates"]["muerta"]["games"]:
        raise ValueError("Mismatched Muerta cohort")
    for hero, profile in profiles.items():
        profile["builds"] = guides.get(hero, {})
        save(target / f"{hero}.json", profile)
    save(ASSETS / "replays.json", dict(**meta, snapshot=index["generated"], sourceMatches=index["matches"],
         validMatches=valid, matchedMatches=matched, since=SINCE, undatedMatches=undated,
         windowCounts=windows, windowMatches=sum(v.total() for v in windows.values()),
         balanceStart=BALANCE_START, secondStart=SECOND_START, liveStart=LIVE_START,
         firstStart=min(s for s in starts.values() if s>=LIVE_START), lastStart=checks.last, tiers=[1,2,3,4,5],
         tierCounts=dict(sorted(tier_counts.items())), rawTierCounts=dict(sorted(raw_counts.items())),
         relicHeroes={k:dict(sorted(v.items(),key=lambda pair:(-pair[1],pair[0]))) for k,v in sorted(relic_heroes.items())},
         relicPurchases={relic_names[i]:dict(openings=n,terms=sorted(relic_terms.get(i,{}).items(),
                         key=lambda pair:(-pair[1],pair[0]))[:3]) for i,n in sorted(relic_openings.items())},
         souvenirIds=relic_names, augmentIds=augment_names, equipmentSeen=sorted(equipment_seen),
         releaseChange=release_change(index, windows)))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    cache = parser.parse_args().cache
    build(*prepare(cache))
