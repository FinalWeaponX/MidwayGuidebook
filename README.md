# MidwayGuidebook · 迷乱宝典

[中文说明](README.zh-CN.md) · [Gitee mirror](https://gitee.com/lichenyang96/MidwayGuidebook/releases) · [Download the Android APK](https://github.com/FinalWeaponX/MidwayGuidebook/releases/latest) · [Sources and credits](THIRD_PARTY.md)

An offline Android companion for **Dota 2 · Midway of Madness**. Pick a hero to see what to stack first, which souvenir makes the build work and what to buy next. Switch between English and Simplified Chinese from the top bar.

迷乱奇境离线安卓攻略。选英雄后直接看玩家流派、首件纪念品、优先强化和出装顺序。点右上角「中文」或「EN」切换语言。

<p>
  <img src="docs/guide-zh.png" width="30%" alt="莉娜的中文玩家构筑与优先词条">
  <img src="docs/dragon-en.png" width="30%" alt="Long-range Dragon Wings with the level 4 augment and core item">
  <img src="docs/atlas-en.png" width="30%" alt="Souvenir effects and related augments">
</p>

## App updates

Install this full APK manually once if you use v1.14.0 or earlier. Starting with v1.15.0, the guide checks Gitee and GitHub on launch and every 15 minutes while open. Returning within two minutes avoids a duplicate check. Snoozing a release for 24 hours still allows a prompt for a later version. Starting with v1.16.0, Update now downloads the full APK in the app. Both languages prefer Gitee, with GitHub as a fallback for the same version. The guide checks the SHA-256 digest, package name, version and signing certificate before Android asks you to confirm installation. Android may first prompt you to allow installs from this app.

Under **Updates → App updates**, check manually, disable foreground checks or turn on background notifications. Android schedules optional background checks roughly every six hours when online. Battery restrictions may delay them. Disable both switches to stop automatic checks. Checks read public release metadata without sending your picks or saves. See the [bilingual release notes](docs/release-1.17.6.md).

## Use it during a run

1. Install an APK from [Releases](https://github.com/FinalWeaponX/MidwayGuidebook/releases) or build version **1.17.6** from this source. Requires Android 5.0 or later and a working system WebView. The signed APK includes v1, v2 and v3 signatures.
2. Find your hero by English or Chinese name. Each hero remembers its difficulty. The default groups difficulties 5 and higher.
3. Jump to a player build. For example, Lina’s **Long-range Dragon Wings** starts with the augment that raises both cast range and Light Strike Array potency. Tap an icon to check its effect, ranks, components or cost.
4. Open **First picks and augment comparison** to compare opening clear rates and sample sizes. Pick the souvenir you actually got, then compare the augments offered during that part of the run.

**Item pools** on each hero page separate regular items, antiques and shared special offers. Tap an item to see the eligible heroes, then tap a portrait to open that hero’s pool. Hero-specific special offer upgrades appear separately. The lists come directly from the Dota 2 build 7052 game files. Neither purchases nor recipe components determine who can roll an item.

**Atlas** covers 219 items, 186 souvenirs, 846 augments and 8 upgrade paths. **Updates** includes 264 entries across 33 game builds from December 3–24, 2026. The APK works offline. External source links open in your browser. Language and picks stay on the device.

## Reading the numbers

**December 29 · [Replay refresh in v1.17.6](docs/release-1.17.6.md)**

This release adds 1,040 qualifying runs since v1.17.5, including 784 at difficulty 5+. All 31 heroes have new runs, and 151 of 185 builds gained samples. The game remains on build 7052 and the replay windows are unchanged. The latest run started on Dec 26 at 22:09:57 (UTC+8). **Updates → Data & sources** shows the start time separately from the snapshot publication time.

**December 26 · [Replay refresh in v1.17.5](docs/release-1.17.5.md)**

The game is still on build 7052. Compared with v1.17.4, the guide includes 4,455 more qualifying runs, including 3,366 at difficulty 5+. All 31 heroes have new runs, and 178 of the 185 builds have new samples. Each souvenir and build keeps its existing replay window. Open **Updates → Data & sources** for the changes in sample size and the latest replay time.

**December 24 · [7052](https://github.com/SteamTracking/GameTracking-Dota2/commit/e191b762894441f1742a056d0c7ea36ea74cc3f0)**

The public build history jumps from 7049 to 7052. The client and server binaries changed. No specific fixes were announced. We found no changes to the item pools for 31 heroes, the 186 souvenirs or the 846 augments.

The [December 25 snapshot](docs/release-1.17.4.md) adds 7,302 unique runs. The old importer relied on an early list of difficulty tiers that left out tier 21 and tiers 26 and above. The fix includes 37 of the new runs that would have been skipped and restores 35 older runs. That brings the increase to 7,337 qualifying runs, including 5,689 at difficulty 5+. All 185 builds keep their replay windows and matching criteria. We added samples for 182 builds.

**December 23 · [7047](https://github.com/SteamTracking/GameTracking-Dota2/commit/cc10a90fad3acf670f994feda0ab1b704a9a9ce4) · [7048](https://github.com/SteamTracking/GameTracking-Dota2/commit/42a295bc4f2764ecb82c8a80c5e9207167c0559a) · [7049](https://github.com/SteamTracking/GameTracking-Dota2/commit/1151a0e9a7b96a5939ef259e7c0b99f480939556)**

The updates affected server files, the particle system and item data. We compared all 31 hero item pools, 186 souvenirs and 846 augments with build 7046 and found no balance changes. The new Maintenance filter groups these entries. Of 4,325 new unique runs, 4,309 qualified, including 3,281 at difficulty 5+. All 185 builds keep their original windows and matching criteria.

**December 22 · [7046](https://github.com/SteamTracking/GameTracking-Dota2/commit/5a049b392a440684bc0501452aa01e951963357f)**

The client update fills in missing translations. No new event balance changes were found. All 185 builds keep their existing criteria. Of 9,928 new unique runs, 9,912 qualified. The guide now recognizes the Simplified Chinese client names for 133 souvenirs alongside the existing names. The Pavise and Solar Crest pages explain how barriers from different heroes stack.

**December 18–19 · [7041](https://github.com/SteamTracking/GameTracking-Dota2/commit/6b7e8b19cf7bc6bec917a9c9b6a3adef253d7edc) – [7045](https://github.com/SteamTracking/GameTracking-Dota2/commit/a8e2e7c15dde7469cdb35a8440b36f402cc32590)**

Nesting Urn once again inherits 85% of combined max health and attack damage. Only the urn, its augment and Merged Plague Wards were reset at 10:40:05 on Dec 18 (UTC+8). Of 30,502 eligible runs since then, 22,958 were at difficulty 5+. The other 184 builds keep their cutoffs and matching criteria. The [999-shard snapshot](tools/replay-snapshot.json) contains 375,677 unique matches. The latest eligible run started at 22:09:57 on Dec 26.

**December 18 · [7038](https://github.com/SteamTracking/GameTracking-Dota2/commit/15d26bba686c7c9de9f02a3ead5484dd23653fd7)**

This patch changed 38 souvenirs directly and affected 3 more through related abilities. We reset 70 builds at 07:02:52 (UTC+8). Except for Nesting Urn, these windows remain in use. There are 30,782 eligible games since 7038, including 23,141 on difficulty 5+. See the [reset rules](tools/patch-7038.json).

**December 16–17 · [7035](https://github.com/SteamTracking/GameTracking-Dota2/commit/397eee03046d14317770b141a0281f5f0800d9a1) and [7037](https://github.com/SteamTracking/GameTracking-Dota2/commit/ba87ffd5ee59a7e744ad700e259c3902a7032c6b).** Deadeye Flintlocks now has a 2-second cooldown, down from 4. It still triggers on Gunslinger procs and deals 50% of Dead Shot’s damage. Phoenix Ash can trigger while items are muted. Respawn now works while silenced. Build 7037 changed Ringmaster’s armor model. The public files show no further balance changes.

Flintlocks still counts runs from December 16 at 08:57:15 (UTC+8). Of the 34,868 qualifying games since 7035, 25,952 were on difficulty 5+. Phoenix Ash reset again at 7038.

**December 15 · [7033](https://github.com/SteamTracking/GameTracking-Dota2/commit/0e2fd9c450a5dffe32bbe23662e30345263387fd) and [7034](https://github.com/SteamTracking/GameTracking-Dota2/commit/515b8c96e5fa643afa442ce969f49e7e892f7a8e)**. Both versions of Troll Warlord’s Whirling Axes have a 9-second cooldown. Scepter now halves it instead of subtracting 5 seconds, so Scepter alone gives 4.5 seconds instead of 4. [Players report](https://www.reddit.com/r/DotA2/comments/1yl4ar6/i_think_troll_warlord_0_cooldown_axes_got_nerfed/) that the old zero-cooldown loop no longer works. The Dragon Wings augment now adds 60% to Light Strike Array radius and damage at level 3 and 70% at level 4. Aviator’s Radio reaches 90%/100% power. Kez’s extra strikes now come from Resonant Uchigatana.

We reset 15 affected souvenirs and 17 related builds at 07:53:57 (UTC+8). Opening picks, follow-up augments, complete builds, item order, clear rates and examples use their own windows. Unchanged entries keep accumulating runs. The latest shard was uploaded at 01:25:15 on Dec 27. The latest game started at 22:09:57 on Dec 26. Since 7033 we have 79,347 qualifying games, including 54,518 on difficulty 5+. Guides without a new sample show suggested core items and augments without a historical win rate.

**Build 7031 · Muerta.** The December 14 update doubles Deadeye Flintlocks’ Dead Shot damage from 25% to 50%. Build 7035 later reduced the cooldown from 4 seconds to 2. Reports about fixes to Invoker’s stats and Dagon resale gold are labeled as community reports. Muerta’s builds, first picks, augments and four exclusive souvenirs still use the 7031 cutoff unless a later change applies.

The December 27 snapshot includes 137,993 runs since build 7031, including 90,338 at difficulty 5+. Muerta appears in 19,699 runs, including 13,286 at difficulty 5+.

Muerta uses matches starting from December 14 at 15:02:06 (UTC+8). We screened round and final records for 229,923 runs since 7030 and checked [74 original demos](tools/replay-audit-7031.json). Five runs reached 100,000 gold or net worth. We set aside 816 runs with repeated switches of Invoker’s orb-boosting equipment pending verification. Summaries omit health and mana caps and can miss events within a round. See [the screening rules](tools/replay_screen.py). Run `python tools/import_replays.py <cache>` to repeat the import and `python tools/test_muerta.py` for offline checks.

**Other 30 heroes and shared souvenirs · Since 7030 except where reset.** The December 27 snapshot contains 327,845 qualifying runs starting on or after December 11, 2026 (UTC+8). The 7030 window starts on December 13 at 07:19:59. It includes 229,102 runs, of which 140,123 are difficulty 5+. These counts already include the 7031 runs. Public client changes approximate patch boundaries.

The guide covers **185 builds across 31 heroes**. All have at least one recorded clear at difficulty 5+, and 15 have fewer than 30 runs. Counts can overlap. An observed build requires one player to finish with the listed core gear, required souvenirs and an active priority augment. These rates favor players who reached later rounds. Use the opening rankings to compare first picks.

The app shows raw clear rates and flags samples of 1–29. Opening picks with at least 30 runs come first, ordered by the lower bound of the 95% Wilson interval. A common purchase order requires at least five runs with known order, coverage of at least half the build sample and 65% agreement. Earlier windows provide context. See the [full methodology in Chinese](README.zh-CN.md#实战统计).

## Build and test

The repository includes the offline snapshot and English text. A normal build needs no game installation, replay download, translation API or signing secrets.

Use Node.js 20 or later, npm, JDK 17, Android SDK Platform 35 and Build Tools 35.0.0. Configure `ANDROID_HOME` and `JAVA_HOME`.

```sh
npm ci
./gradlew :app:assembleDebug
```

The Gradle build compiles a second entry page for older WebViews. To regenerate item pools, set `DOTA_GAME_ROOT` to the 7052 game directory, install Python packages `vpk` and `lz4`, and run `python tools/gear_pools.py`. The importer verifies both Valve resource hashes.

On Windows use `.\gradlew.bat :app:assembleDebug`. The APK is in `app/build/outputs/apk/debug/`. To sign a personal release on Windows, run `.\tools\build-apk.ps1 -PersonalBuild` in PowerShell. This creates a local signing identity. Android requires the same signing key for in-place upgrades.

Run all three browser suites from the project root with Node.js and Playwright.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tools/verify-app.cjs
node tools/verify-locale.cjs
node tools/verify-gear.cjs
```

The tests exercise five difficulty groups per hero, reference details, patch search, language switching, numeric parity and narrow layouts. Set `PLAYWRIGHT_MODULE` and `CHROMIUM_PATH` to use an existing installation.

## Contributing

For a correction, include the game build, hero, difficulty, and a screenshot or public replay ID. Keep IDs and values shared across locales. UI text lives in the JavaScript views under `app/src/main/assets/`. The English catalog and build copy live in `en.json`. Update both locales and run the tests when refreshing data. The [import instructions](README.zh-CN.md#构建) describe the optional snapshot tools.

## License

Original application code is released under the [MIT License](LICENSE). Game art, game text and external data retain their respective ownership and terms. See [third-party notices](THIRD_PARTY.md). This is an independent fan project unaffiliated with Valve.
