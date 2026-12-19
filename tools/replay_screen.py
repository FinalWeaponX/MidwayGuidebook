"""Match-level checks for the active recommendation period, before aggregating any hero."""
import json
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path
from replay_dates import PATCH_7033, PATCH_7035, PATCH_7037, PATCH_7038, PATCH_7041

START = int(datetime.fromisoformat("2026-12-14T15:02:06+08:00").timestamp())
HERO = "npc_dota_hero_muerta"
INVOKER = "npc_dota_hero_invoker"
ORBS = {f"item_dark_carnival_affix_invoker_{orb}_level" for orb in ("quas", "wex", "exort")}
HERE = Path(__file__).resolve().parent


def load(path):
    return json.loads(path.read_bytes())


def repeated_swaps(player, rounds):
    # Do not combine unrelated gear changes or ambiguous duplicate items.
    targets = {item["item"] for item in (player.get("final") or {}).get("items") or []
               if any(s.get("augment") in ORBS for s in item.get("sockets") or [])}
    for name in targets:
        states = []
        for frame in rounds:
            slots = [i["slot"] for i in frame.get("items") or []
                     if i.get("item") == name and i.get("slot") in range(9)]
            if len(slots) != 1:
                states = []
                continue
            states.append(slots[0] < 6)
            if len(states) >= 5 and sum(a != b for a, b in zip(states, states[1:])) >= 4:
                return True
    return False


def dagon_cycles(rounds):
    # A normal upgrade to Devil's Will must not count as a disappearance.
    last, returns, missing = False, 0, False
    for frame in rounds:
        gear = {i.get("item") or "" for i in frame.get("items") or []}
        active = any(i == "item_dagon" or i.startswith("item_dagon_") for i in gear)
        if {"item_devils_will", "item_dc_devils_will"} & gear:
            missing = False
        elif active and missing:
            returns += 1
            missing = False
        elif last and not active:
            missing = True
        last = active
    return returns >= 2


def filter_game(row, audit=None, *, recent=True):
    """Reject extreme values. Quarantine unusual patterns if a demo cannot resolve them."""
    players = row.get("players") or []
    if not players or row.get("winner") not in (2, 3):
        return "ambiguous"
    has_invoker = any(p.get("hero") == INVOKER for p in players)
    if audit is not None:
        version, hp, mana, gold, worth = audit
        if recent and version != 7031:
            return "version"
        if worth <= 0 or (has_invoker and min(hp, mana) <= 0):
            return "unverified"
        if has_invoker and max(hp, mana) >= 10000:
            return "invoker"
        if max(gold, worth) >= 100000:
            return "economy"
    suspect = None
    for player in players:
        frames = player.get("rounds") or {}
        rounds = [frames[n] for n in sorted(frames, key=int)]
        for frame in [*rounds, player.get("final") or {}]:
            if max(frame.get("gold") or 0, frame.get("net_worth") or 0) >= 100000:
                return "economy"
        if audit is None:
            if player.get("hero") == INVOKER and repeated_swaps(player, rounds):
                suspect = "orbReview"
            elif dagon_cycles(rounds):
                suspect = "dagonReview"
    return suspect


class Screening:
    def __init__(self):
        self.audits = load(HERE/"replay-audit-7031.json")["audit"]
        self.checked = self.post = self.raw = self.post_raw = self.candidates = 0
        self.excluded, self.post_excluded, self.mu_excluded = Counter(), Counter(), Counter()
        self.tiers = Counter()
        self.by_hero = defaultdict(Counter)
        self.latest = Counter()
        self.latest_hero = defaultdict(Counter)
        self.after35, self.after37 = Counter(), Counter()
        self.after38, self.heroes38 = Counter(), defaultdict(Counter)
        self.after41, self.heroes41 = Counter(), defaultdict(Counter)
        self.heroes35 = defaultdict(Counter)
        self.mu_last = self.last = self.mu_raw = 0

    def omit(self, row, start):
        mid = str(row["match_id"])
        players = row.get("players") or []
        recent = start >= START
        mu = recent and sum(p.get("hero") == HERO for p in players) == 1
        audit = self.audits.get(mid)
        self.checked += 1
        self.raw += int(audit is not None)
        self.post += int(recent)
        self.post_raw += int(recent and audit is not None)
        self.candidates += int(mu)
        self.mu_raw += int(mu and audit is not None)
        reason = filter_game(row, audit, recent=recent)
        if reason:
            self.excluded[reason] += 1
            if recent:
                self.post_excluded[reason] += 1
            if mu:
                self.mu_excluded[reason] += 1
            return True
        self.last = max(self.last, start)
        if recent:
            tier = min(5, row["difficulty"])
            self.tiers[tier] += 1
            if start >= PATCH_7033:
                self.latest[tier] += 1
            if start >= PATCH_7035:
                self.after35[tier] += 1
            if start >= PATCH_7037:
                self.after37[tier] += 1
            if start >= PATCH_7038:
                self.after38[tier] += 1
            if start >= PATCH_7041:
                self.after41[tier] += 1
            if mu:
                self.mu_last = max(self.mu_last, start)
            for key, n in Counter(p.get("hero") for p in players).items():
                if key and n == 1:
                    self.by_hero[key.removeprefix("npc_dota_hero_")][tier] += 1
                    if start >= PATCH_7033:
                        self.latest_hero[key.removeprefix("npc_dota_hero_")][tier] += 1
                    if start >= PATCH_7035:
                        self.heroes35[key.removeprefix("npc_dota_hero_")][tier] += 1
                    if start >= PATCH_7038:
                        self.heroes38[key.removeprefix("npc_dota_hero_")][tier] += 1
                    if start >= PATCH_7041:
                        self.heroes41[key.removeprefix("npc_dota_hero_")][tier] += 1
        return False

    def metadata(self, snapshot):
        mu = self.by_hero["muerta"]
        assert self.post == self.tiers.total() + self.post_excluded.total()
        assert self.candidates == mu.total() + self.mu_excluded.total()
        return dict(
            patch7037=dict(build=7037, start=PATCH_7037, games=self.after37.total(), high=self.after37[5]),
            latest=dict(build=7041, start=PATCH_7041, games=self.after41.total(), high=self.after41[5], byHero=self.heroes41),
            patch7038=dict(build=7038, start=PATCH_7038, games=self.after38.total(), high=self.after38[5], byHero=self.heroes38),
            patch7035=dict(build=7035, start=PATCH_7035, games=self.after35.total(),
                        high=self.after35[5], byHero=self.heroes35),
            patch7033=dict(build=7033, start=PATCH_7033, games=self.latest.total(),
                        high=self.latest[5], byHero=self.latest_hero),
            refresh=dict(checked=self.checked, raw=self.raw, rejected=dict(self.excluded),
                         postChecked=self.post, postRaw=self.post_raw, postRejected=dict(self.post_excluded),
                         postGames=self.tiers.total(), postHigh=self.tiers[5], postByHero=self.by_hero),
            heroUpdates=dict(muerta=dict(screened=self.post, candidates=self.candidates, raw=self.mu_raw,
                                         rejected=dict(self.mu_excluded), build=7031, start=START,
                                         lastStart=self.mu_last, snapshot=snapshot, games=mu.total(),
                                         high=mu[5], tiers=dict(sorted(mu.items())))))
