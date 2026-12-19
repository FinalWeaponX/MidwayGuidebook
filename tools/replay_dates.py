"""Resolve actual match start times for release shards that can overlap the window."""
import gzip
import json
import re
from datetime import datetime
from time import sleep

import requests

SINCE = "2026-12-11T00:00:00+08:00"
CUTOFF = int(datetime.fromisoformat(SINCE).timestamp())
# SteamTracking commit times (UTC+8). The rows do not include a server build.
BALANCE_START = int(datetime.fromisoformat("2026-12-12T05:25:52+08:00").timestamp())
SECOND_START = int(datetime.fromisoformat("2026-12-12T08:12:28+08:00").timestamp())
LIVE_START = int(datetime.fromisoformat("2026-12-13T07:19:59+08:00").timestamp())
PATCH_7033 = int(datetime.fromisoformat("2026-12-15T07:53:57+08:00").timestamp())
PATCH_7035 = int(datetime.fromisoformat("2026-12-16T08:57:15+08:00").timestamp())
PATCH_7037 = int(datetime.fromisoformat("2026-12-17T07:09:16+08:00").timestamp())
PATCH_7038 = int(datetime.fromisoformat("2026-12-18T07:02:52+08:00").timestamp())
PATCH_7041 = int(datetime.fromisoformat("2026-12-18T10:40:05+08:00").timestamp())
EXPLORER = "https://api.opendota.com/api/explorer"
MATCH_ID = re.compile(rb'"match_id"\s*:\s*"?(\d+)')


def date_queries(missing):
    # Encode sorted IDs as integer gaps to keep the Explorer GET request short.
    # PostgreSQL reconstructs the exact IDs, never estimates a start time.
    offset = 0
    while offset < len(missing):
        batch = missing[offset:offset + 3000]
        while True:
            gaps = ".".join(str(x - y) for x, y in zip(batch, [batch[0]] + batch))
            if len(gaps) <= 7050:
                break
            batch = batch[:max(1, len(batch) * 7000 // len(gaps))]
        query = ("SELECT match_id,start_time FROM public_matches WHERE match_id = ANY(ARRAY("
                 f"SELECT {batch[0]} + sum(x::int) OVER (ORDER BY n) FROM "
                 f"unnest(string_to_array('{gaps}','.')) WITH ORDINALITY AS t(x,n)))")
        yield set(batch), query
        offset += len(batch)


def resolve_starts(cache, release_assets):
    candidates = set()
    for asset in release_assets:
        # An immutable, digest-checked shard already uploaded before midnight
        # cannot contain a game that starts after midnight.
        uploaded = datetime.fromisoformat(asset["created_at"].replace("Z", "+00:00"))
        if uploaded.timestamp() < CUTOFF:
            continue
        with gzip.open(cache / asset["name"]) as rows:
            candidates.update(int(MATCH_ID.search(line)[1]) for line in rows)

    path = cache / "opendota-start-times.json"
    starts = {int(k): v for k, v in json.loads(path.read_bytes()).items()} if path.exists() else {}
    missing = sorted(candidates - starts.keys())

    def save_cache():
        temp = path.with_suffix(".tmp")
        temp.write_text(json.dumps(starts, separators=(",", ":")), encoding="utf8")
        temp.replace(path)

    for batch, query in date_queries(missing):
        for attempt in range(12):
            try:
                response = requests.get(EXPLORER, params={"sql": query}, timeout=(12, 55))
                if response.status_code == 429 and attempt < 11:
                    print("Pausing for the OpenDota minute limit", flush=True)
                    sleep(max(60, int(response.headers.get("Retry-After", 60))))
                    continue
                response.raise_for_status()
                for row in response.json()["rows"]:
                    if row["start_time"] and int(row["match_id"]) in batch:
                        starts[int(row["match_id"])] = int(row["start_time"])
                break
            except (requests.RequestException, ValueError, KeyError):
                if attempt >= 3:
                    raise
                sleep(3 * (attempt + 1))
        save_cache()
        print(f"{len(candidates & starts.keys())}/{len(candidates)} dated", flush=True)
    for mid in sorted(candidates - starts.keys()):
        response = requests.get(f"https://api.opendota.com/api/matches/{mid}", timeout=(12, 40))
        if response.status_code == 404:
            continue
        response.raise_for_status()
        row = response.json()
        if row.get("start_time") and str(row.get("match_id")) == str(mid):
            starts[mid] = int(row["start_time"])
    save_cache()
    return {str(mid): starts[mid] for mid in candidates if starts.get(mid, 0) >= CUTOFF}, len(candidates - starts.keys())
