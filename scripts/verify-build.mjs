import assert from "node:assert/strict";import fs from "node:fs";
const required=["dist/index.html","dist/lab/index.html","dist/learn/washer/index.html","dist/learn/gears/index.html","dist/learn/n8n-rss-telegram/index.html","dist/portfolio/shaft-bearing-prj-002/index.html","dist/videos/index.html","dist/pagefind/pagefind.js","dist/sitemap.xml","dist/robots.txt"];
for(const file of required)assert.ok(fs.existsSync(file),`Build output missing: ${file}`);
const home=fs.readFileSync("dist/index.html","utf8");assert.ok(home.includes("/mekahoosh/lab/"));assert.ok(home.includes("RezaMechLab"));
const contact=fs.readFileSync("dist/contact/index.html","utf8");assert.ok(!contact.includes('class="contact-form"'));
console.log("Build outputs, Pagefind, base path, brand and webhook-hidden state: OK.");