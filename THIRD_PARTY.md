# Sources and credits · 数据与素材来源

MidwayGuidebook is an independent community reference for Dota 2. 迷乱宝典是玩家制作的非官方攻略工具。

| Source · 来源 | Use · 用途 |
| --- | --- |
| Valve Dota 2 build 7034 · [item pools](tools/gear_pools.py) | Hero equipment and antiques, shared limited offers and per-hero upgrades. 英雄装备、古董、共享特价和英雄特价升级关系直接从 Valve 客户端提取。 |
| [Babel Standalone](https://github.com/babel/babel) · [core-js](https://github.com/zloirock/core-js) | MIT. Offline compatibility bundle for older WebViews. 旧版 WebView 兼容脚本，许可原文随兼容脚本打包。 |
| [JOA0O / midway-of-madness](https://github.com/JOA0O/midway-of-madness/tree/8a0ce79e47979c0fe7380b0f20a42727cd334e12) · [1.1.0](https://github.com/JOA0O/midway-of-madness/releases/tag/1.1.0) | Catalog, recipes and artwork references, including hero portraits. 基础图鉴、配方、英雄立绘与图标来源。 [Upstream MIT notice](app/src/main/assets/LICENSE-upstream.txt) |
| [DC Build Brain](https://github.com/madonchik123/dc-build-brain/releases/tag/dc-brain-rows) · [Row cutoff](tools/replay-snapshot.json) · [Base index](https://github.com/madonchik123/dc-build-brain/blob/1c3efa4e8071d77a4ccf718f88bc8e805b6f39b7/game/index.json) | Public replay observations used to calculate aggregate statistics and select run examples. 公开录像统计与对局样例。 |
| [OpenDota](https://www.opendota.com/) · [dotaconstants](https://github.com/odota/dotaconstants/blob/f39638469a9ef3fef03222ba9dda32153924ca05/build/items.json) | Match start times and item prices. 对局开局时间与装备价格。 |
| [Dota 2](https://www.dota2.com/) · [GameTracking-Dota2](https://github.com/SteamTracking/GameTracking-Dota2/commit/0e84057648b457117a73390f7bc6299cc03e7eb2) | Client build 7030, terminology, game descriptions, balance changes and patch timing. 游戏术语、说明、版本改动与时间分界。 |
| [7033](https://github.com/SteamTracking/GameTracking-Dota2/commit/0e2fd9c450a5dffe32bbe23662e30345263387fd) · [7034](https://github.com/SteamTracking/GameTracking-Dota2/commit/515b8c96e5fa643afa442ce969f49e7e892f7a8e) · [Community notes](https://www.reddit.com/r/DotA2/comments/1yl42k0/todays_mom_update_bosss_have_truesight_troll_aghs/) · [Troll player report](https://www.reddit.com/r/DotA2/comments/1yl4ar6/i_think_troll_warlord_0_cooldown_axes_got_nerfed/) | Client balance values and separate community evidence for Whirling Axes. 旋风飞斧神杖数值与零冷却玩法的玩家反馈分开标注。 |
| [7031 client changes](https://github.com/SteamTracking/GameTracking-Dota2/commit/2af36a014f495112bab67369f5230f57bb971aac) · [Valve issue tracker](https://github.com/ValveSoftware/Dota2-Gameplay/issues/38282#issuecomment-7694302014) · [Finargot](https://finargot.ru/blog/valve-pofiksili-abuzy-s-dagonami-i-invokerom-v-balagane-bezumiya-11308) | Deadeye Flintlocks values and community reports on Invoker and Dagon. 神射手燧发枪改动与两项社区修复反馈。 |
| [Clarity](https://github.com/skadistats/clarity) 5.0.2 · [7031 audit](tools/replay-audit-7031.json) | External offline parser for public Valve demos obtained through OpenDota. 原始录像仅用于离线核验版本与属性峰值，解析器及录像均未打包进 APK。 |
| [Midway Madness](https://midwaymadness.org/zh/builds) · [StatsDota](https://statsdota.com/) | Player build references and equipment comparisons. 玩家战报与装备参考。 |

The MIT license in this repository covers original application code. Valve and other owners retain their rights in game names, logos, artwork, localized game text and other third-party materials. The project does not grant additional rights to these materials or external datasets. The included [Gradle wrapper](https://github.com/gradle/gradle/blob/v8.14.0/LICENSE) is distributed under its upstream terms.

本仓库的 MIT 许可适用于原创应用代码。游戏名称、标志、美术、客户端文本以及外部数据归相应权利人所有，沿用各自的使用条款。随附的 Gradle Wrapper 遵循上游许可。

English guides and interface copy were written with an LLM using the Chinese guides and client terminology. Official English names and available descriptions were checked against the client. The app has no online translation dependency.

英文界面、攻略和改动摘要由大语言模型结合中文原稿与客户端术语撰写。已有游戏英文原文的名称和说明依据客户端核对。应用无需在线翻译服务。
