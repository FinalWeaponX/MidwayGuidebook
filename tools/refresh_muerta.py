"""Earlier Muerta pairings supply search criteria only. All counts come from build 7031."""
from pathlib import Path

from replay_builds import SHARED
from replay_screen import load

HERE = Path(__file__).resolve().parent
ASSETS = HERE.parent/"app/src/main/assets"


def templates():
    styles = load(ASSETS/"relic-playstyles.json")
    for slug, title, play, _ in SHARED["muerta"]:
        styles.setdefault("item_dark_carnival_relic_" + slug, dict(title=title, play=play))
    for plan in load(HERE/"muerta-templates.json"):
        relic = plan["relics"][0]
        style = styles[relic]
        yield dict(plan, hero="muerta", title=style["title"], play=style["play"], sources=[])
