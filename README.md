# MidwayGuidebook · 迷乱宝典

[中文说明](README.zh-CN.md) · [Download the Android APK](https://github.com/FinalWeaponX/MidwayGuidebook/releases/latest) · [Sources and credits](THIRD_PARTY.md)

An offline Android companion for **Dota 2 · Midway of Madness**. Pick a hero to see what to stack first, which souvenir makes the build work and what to buy next. Switch between English and Simplified Chinese from the top bar.

迷乱奇境离线安卓攻略。选英雄后直接看玩家流派、首件纪念品、优先强化和出装顺序。点右上角「中文」或「EN」切换语言。

<p>
  <img src="docs/guide-zh.png" width="30%" alt="莉娜的中文玩家构筑与优先词条">
  <img src="docs/dragon-en.png" width="30%" alt="Long-range Dragon Wings with the level 4 augment and core item">
  <img src="docs/atlas-en.png" width="30%" alt="Souvenir effects and related augments">
</p>

## Use it during a run

1. Install an APK from [Releases](https://github.com/FinalWeaponX/MidwayGuidebook/releases) or build version **1.12.1** from this source. Requires Android 8.0 or later and a current Android System WebView.
2. Find your hero by English or Chinese name. Each hero remembers its difficulty. The default groups difficulties 5 and higher.
3. Jump to a player build. For example, Lina’s **Long-range Dragon Wings** starts with the augment that raises both cast range and Light Strike Array potency. Tap an icon to check its effect, ranks, components or cost.
4. Open **First picks and augment comparison** to compare opening clear rates and sample sizes. Pick the souvenir you actually got, then compare the augments offered during that part of the run.

**Atlas** covers 219 items, 186 souvenirs, 847 augments and 8 upgrade paths. **Updates** includes 73 entries across 18 game builds from December 3–14, 2026. The APK works offline. External source links open in your browser. Language and picks stay on the device.

## Reading the numbers

**Build 7031 · Muerta.** The December 14 update doubles Deadeye Flintlocks’ Dead Shot damage from 25% to 50%. The cooldown stays at four seconds. Reports about fixes to Invoker’s stats and Dagon resale gold are labeled as community reports. Only Muerta’s builds, opening picks, augments and four exclusive souvenir pages use the new data.

The December 14 snapshot at 22:47:51 (UTC+8) includes 1,559 games since build 7031, including 953 at difficulty 5+. Muerta appears in 227 games, including 131 at difficulty 5+. Four of her builds have complete records at that difficulty. Each has fewer than 30 observations.

Muerta uses matches starting from December 14 at 15:02:06 (UTC+8). We screened round and final records for 82,114 runs since 7030 and checked [74 original demos](tools/replay-audit-7031.json). Five runs reached 100,000 gold or net worth. We set aside 599 runs with repeated switches of Invoker’s orb-boosting equipment pending verification. Summaries omit health and mana caps and can miss events within a round. See [the screening rules](tools/replay_screen.py). Run `python tools/import_replays.py <cache>` to repeat the import and `python tools/test_muerta.py` for offline checks.

**Other 30 heroes and shared souvenirs · Since 7030.** The December 14 snapshot contains 180,253 qualifying runs starting on or after December 11, 2026 (UTC+8). The 7030 window starts on December 13 at 07:19:59. It includes 81,510 runs, of which 44,427 are difficulty 5+. These counts already include the 7031 runs. Public client changes approximate patch boundaries.

The latest snapshot has **181 builds across 31 heroes** with qualifying observations on difficulty 5+. Of those, 180 have a clear and 26 have fewer than 30 runs. Counts can overlap. An observed build requires one player to finish with the listed core gear, required souvenirs and an active priority augment. These rates favor players who reached later rounds. Use the opening rankings to compare first picks.

The app shows raw clear rates and flags samples of 1–29. Opening picks with at least 30 runs come first, ordered by the lower bound of the 95% Wilson interval. A common purchase order requires at least five runs with known order, coverage of at least half the build sample and 65% agreement. Earlier windows provide context. See the [full methodology in Chinese](README.zh-CN.md#实战统计).

## Build and test

The repository includes the offline snapshot and English text. A normal build needs no game installation, replay download, translation API or signing secrets.

Use JDK 17, Android SDK Platform 35 and Build Tools 35.0.0. Configure `ANDROID_HOME` and `JAVA_HOME`.

```sh
./gradlew :app:assembleDebug
```

On Windows use `.\gradlew.bat :app:assembleDebug`. The APK is in `app/build/outputs/apk/debug/`. To sign a personal release on Windows, run `.\tools\build-apk.ps1` in PowerShell. This creates a local signing identity. Android requires the same signing key for in-place upgrades.

Run both browser suites from the project root with Node.js and Playwright.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tools/verify-app.cjs
node tools/verify-locale.cjs
```

The tests exercise five difficulty groups per hero, reference details, patch search, language switching, numeric parity and narrow layouts. Set `PLAYWRIGHT_MODULE` and `CHROMIUM_PATH` to use an existing installation.

## Contributing

For a correction, include the game build, hero, difficulty, and a screenshot or public replay ID. Keep IDs and values shared across locales. UI text lives in the JavaScript views under `app/src/main/assets/`. The English catalog and build copy live in `en.json`. Update both locales and run the tests when refreshing data. The [import instructions](README.zh-CN.md#构建) describe the optional snapshot tools.

## License

Original application code is released under the [MIT License](LICENSE). Game art, game text and external data retain their respective ownership and terms. See [third-party notices](THIRD_PARTY.md). This is an independent fan project unaffiliated with Valve.
