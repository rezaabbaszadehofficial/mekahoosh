import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const base = process.env.QA_URL || "http://127.0.0.1:8124/mekahoosh/";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
const page = await browser.newPage({
  viewport: { width: 375, height: 844 },
  reducedMotion: "reduce",
});
page.setDefaultTimeout(11000);
const errors = [];
const goto = async (route) => {
  await page.goto(base + route);
  await page.evaluate(() => document.fonts.ready);
};
page.on("pageerror", (err) => errors.push(err.message));
page.on("request", (r) => {
  if (r.method() !== "GET") errors.push(r.method());
});
async function download(id) {
  const pending = page.waitForEvent("download");
  await page.click(id);
  return readFileSync(await (await pending).path(), "utf8");
}
const text = (id) => page.innerText(id);
try {
  await goto("learn/ai-start/");
  await page.click('[data-right="yes"]');
  await page.click("#save-pin");
  await goto("journey/");
  await page.check('.milestone input[data-lesson="learn/ml-01-data"]');
  await goto("dashboard/");
  assert.match(await text('[data-lane="ai"] .amount'), /۱ از [۰-۹]+/);
  assert.match(await text('[data-lane="motor"] .amount'), /۱ از ۵/);
  assert.equal(await page.locator("#pin-list a").count(), 1);
  const state = JSON.parse(await download("#backup"));
  assert.equal(state.pins[0], "learn/ai-start");
  await page.click("#pin-list button");
  const upload = (data) =>
    page.setInputFiles("#restore", {
      name: "p.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(data)),
    });
  await upload({ ...state, pins: ["https://example.invalid/"] });
  await page.waitForFunction(() =>
    document.querySelector("#state-note").textContent.includes("سازگار نیست"),
  );
  assert.equal(await page.isVisible("#commit-import"), false);
  await upload(state);
  await page.click("#cancel-import");
  assert.equal(await page.locator("#pin-list a").count(), 0);
  await page.evaluate(() => localStorage.removeItem("meka:quiz:ai-start"));
  await goto("workshop/");
  await page.click("#save-pin");
  await goto("dashboard/");
  await upload(state);
  await page.click("#commit-import");
  assert.equal(await page.locator("#pin-list a").count(), 2);
  assert.match(await text('[data-lane="ai"] .amount'), /۱ از [۰-۹]+/);
  assert.equal(
    await page.locator("[data-lane=motor] a").getAttribute("href"),
    "/mekahoosh/learn/ml-02-knn/",
  );
  const other = await browser.newPage({ reducedMotion: "reduce" });
  await other.goto(base + "dashboard/");
  assert.match(await other.innerText('[data-lane="ai"] .amount'), /۰ از [۰-۹]+/);
  await other.setInputFiles("#restore", {
    name: "m.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(state)),
  });
  await other.click("#commit-import");
  await other.reload();
  assert.match(await other.innerText('[data-lane="ai"] .amount'), /۱ از [۰-۹]+/);
  assert.match(await other.innerText('[data-lane="motor"] .amount'), /۱ از ۵/);
  assert.equal(await other.locator("#pin-list a").count(), 1);
  await other.close();
  console.log(
    "Progress, pin, backup, rejection, cancellation and merging verified",
  );
  await goto("portfolio/shaft-bearing-prj-002/");
  assert.match(await text("#moment"), /۴۹٫۳۹/);
  await page.click("#half-speed");
  assert.match(await text("#moment"), /۹۸٫۷۹/);
  await page.click("#base-speed");
  assert.match(await text("#moment"), /۴۹٫۳۹/);
  for (const slug of ["solidworks", "technical-workflows"]) {
    await goto("services/" + slug + "/");
    await page.click("article a.btn.secondary");
    assert.equal(await page.inputValue("#work"), slug);
    await page.fill("#goal", "آزمایش درخواست محلی");
    await page.click("#builder button");
    assert((await download("#save-brief")).includes("آزمایش درخواست محلی"));
  }
  await goto("learn/n8n-rss-telegram/");
  const original = await page.inputValue("#caption");
  await page.fill("#caption", "ویرایش آزمایشی");
  await page.selectOption("#draft-item", { index: 2 });
  await page.selectOption("#draft-item", { index: 0 });
  assert.equal(await page.inputValue("#caption"), "ویرایش آزمایشی");
  assert((await download("#write-caption")).includes("ویرایش آزمایشی"));
  await page.click("#undo-caption");
  assert.equal(await page.inputValue("#caption"), original);
  const flow = JSON.parse(await download("#drafts a[download]"));
  assert.equal(flow.active, false);
  assert.deepEqual(
    flow.nodes.map((n) => n.type.split(".").pop()),
    ["manualTrigger", "rssFeedRead", "code", "stickyNote"],
  );
  console.log("Shaft, briefs and draft workshop verified");
  for (const route of [
    "dashboard/",
    "portfolio/shaft-bearing-prj-002/",
    "services/solidworks/",
    "services/technical-workflows/",
    "learn/n8n-rss-telegram/",
    "videos/instagram-reels/",
    "",
  ]) {
    await goto(route);
    for (const width of [320, 375, 430, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1,
        )
      )
        errors.push([route, width, "overflow"]);
      if (
        (width === 375 || width === 1024) &&
        process.env.CAPTURE &&
        [
          "dashboard/",
          "portfolio/shaft-bearing-prj-002/",
          "learn/n8n-rss-telegram/",
          "",
        ].includes(route)
      )
        await page.screenshot({
          path: "../finish/" + (route.split("/")[0] || "home") + width + ".png",
        });
    }
    await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    const issues = await page.evaluate(async () =>
      (await window.axe.run()).violations.map((v) => [
        v.id,
        v.nodes.slice(0, 2).map((n) => n.target),
      ]),
    );
    if (issues.length) errors.push([route, issues]);
  }
  await goto("journey/");
  await page.click("#offline button");
  await page.waitForFunction(
    () =>
      document.querySelector("#offline-state").textContent.includes("آماده"),
    null,
    { timeout: 60000 },
  );
  await page.context().setOffline(true);
  await goto("");
  await page.click(".desk-link");
  assert.match(await text("h1"), /دفتر/);
  await goto("portfolio/shaft-bearing-prj-002/");
  await page.click("#half-speed");
  assert.match(await text("#moment"), /۹۸٫۷۹/);
  await goto("search/");
  await page.fill("#query", "SQLite");
  await page.waitForSelector("#results a[href$='/learn/sql-data/']");
  await goto("learn/n8n-rss-telegram/");
  assert.equal(await page.inputValue("#caption"), original);
  console.log("Full offline mode and offline Pagefind verified.");
} finally {
  await browser.close();
  console.log(JSON.stringify(errors));
}
assert.deepEqual(errors, []);
