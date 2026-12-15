"use strict";
// Build a second, offline entry point for the system WebView on older phones.
// Preserve the modern source files and use the exact same data and script order.
const fs = require("node:fs");
const path = require("node:path");
const babel = require("@babel/standalone/babel.min.js");
const input = path.resolve(__dirname, "../app/src/main/assets");
const dest = path.resolve(__dirname, "../app/build/generated/compat");
fs.mkdirSync(dest, {recursive:true});
const read = f => fs.readFileSync(path.join(input, f), "utf8");
const write = (name, data) => fs.writeFileSync(path.join(dest, name), data);
const html = read("index.html");
const files = [...html.matchAll(/<script defer src="([\w.-]+)"><\/script>/g)].map(m=>m[1]);
if (!files.includes("app.js") || !files.includes("atlas.js")) throw Error("Unexpected entry page");
const code = babel.transform(files.map(read).join("\n"), {
    sourceType:"script", compact:true, comments:false,
    presets:[["env",{targets:{chrome:"37"},modules:false,bugfixes:true}]]
}).code;
function moduleText(file) { return fs.readFileSync(require.resolve(file), "utf8"); }
write("compat.js", [
    "/*\n"+moduleText("@babel/standalone/LICENSE")+"\n"+moduleText("core-js-bundle/LICENSE")+"\n*/",
    moduleText("core-js-bundle/minified.js"),
    fs.readFileSync(path.join(__dirname,"webview-compat.js"),"utf8"),
    code
].join("\n;\n"));
write("compat.html", html.replace("style.css","compat.css")
    .replace(/(?:\s*<script defer src="[\w.-]+"><\/script>)+/, '\n  <script defer src="compat.js"></script>'));
const css = read("style.css");
const colors = Object.fromEntries([...css.matchAll(/(--\w+):\s*(#[\da-f]+);/gi)].map(m=>[m[1],m[2]]));
write("compat.css", css.replace(/var\((--\w+)\)/g,(m,k)=>colors[k]||m)
    .replace(/clamp\(([^,]+),[^)]+\)/g,"$1")
    .replaceAll("overflow-wrap:anywhere","word-break:break-word") + `
main {display:block}
.feature {z-index:0}
.section-title .count {margin-left:6px}
.entry-head h2:focus,h1:focus {outline:none}
.entry-chip .item-icon {margin-right:5px}
dialog {width:92%;max-width:490px}
.feature-art {right:0;top:0;bottom:0}
.feature:before {left:0;top:0;right:0;bottom:0}
.with-dock {padding-bottom:145px}
.wordmark img,.guide-hero img,.entry-head img,.entry-chip .item-icon,.glass {margin-right:7px}
.mast-actions button,.book-shortcuts button {margin-left:4px}
.entry-head > div,.chip-copy,.priority-row > :nth-child(2) {min-width:0;flex:1}
.roster,.pool-portraits,.recipe-grid,.loadout dd,.book-grid {display:flex;flex-wrap:wrap}
.roster .hero-tile {width:31.33%;margin:1%}
.hero-tile img {height:16vw;max-height:140px}
.pool-portraits button {width:18%;margin:1%;word-break:break-word}
html:lang(en) .pool-portraits button {width:23%}
.pool-portraits img {height:11vw;max-height:75px}
.recipe-grid .entry-chip,.loadout dd .entry-chip,.book-grid .entry-chip {width:50%}
.book-heading,.gear-order,.loadout dd > small,.player-card .loadout>div:nth-child(2) .entry-chip {width:100%}
.priority-row {display:flex}
.priority-row > :nth-child(2) {margin:0 7px}
.build-plan > div,.loadout>div {margin-bottom:10px}
.pool-upgrade .entry-chip {min-width:0}
.entry-dialog,.history-dialog {width:94%}
.pool-tabs button,.pool-link span {min-width:0}
@media(max-width:365px) {
 .wordmark span {display:none}
 .mast-inner,main {padding-left:12px;padding-right:12px}
 .pool-tabs .filter span {padding:4px 0}
}
`);
