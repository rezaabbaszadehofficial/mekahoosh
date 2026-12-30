import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
const page = await browser.newPage({
  viewport: { width: 375, height: 844 },
  reducedMotion: "reduce",
});
page.setDefaultTimeout(7500);
const base = process.env.QA_URL || "http://127.0.0.1:8124/mekahoosh/";
const errors = [],
  requests = [];
page.on("pageerror", (err) => errors.push(err.message));
page.on("request", (r) => requests.push([r.method(), r.url()]));
try {
  if (!process.env.PREVIEW) {
    await page.goto(base + "journey/");
    await page.click("#offline button");
    await page.waitForFunction(() =>
      document.querySelector("#offline-state").textContent.includes("آماده"),
    );
    await page.context().setOffline(true);
  }
  await page.goto(process.env.PREVIEW || base + "search/#reader");
  await page.evaluate(() => document.fonts.ready);
  if (process.env.PREVIEW) {
    assert.equal(await page.inputValue("#work"), "review");
    await page.fill("#goal", "گزارش");
    await page.click("#builder button");
    assert((await page.inputValue("#proposal")).includes("بازبینی"));
  }
  requests.length = 0;
  for (const [term, path] of [
    ["چرا تمركز تنش رخ می‌دهد؟", "blog/stress/"],
    ["هزینه هشدار اشتباه", "learn/ml-03-alerts/"],
    ["آموزش‌ها رایگان‌اند؟", "faq/"],
    ["گزارش با n8n", "learn/n8n/"],
    ["پروژه قهوه ساز", "portfolio/coffee/"],
    ["کارگاه پایتون", "workshop/"],
    ["سیب", "videos/ai-zero-01/"],
  ]) {
    await page.fill("#reader-input", term);
    await page.press("#reader-input", "Enter");
    await page.waitForSelector("#extracts a");
    const links = await page
      .locator("#extracts a")
      .evaluateAll((els) => els.map((x) => x.getAttribute("href")));
    console.log(term, links);
    if (
      !process.env.PREVIEW ||
      !["workshop/", "videos/ai-zero-01/"].includes(path)
    )
      assert(links.some((link) => link.endsWith(path)));
  }
  await page.fill("#reader-input", "zqufjkjfme");
  await page.press("#reader-input", "Enter");
  assert.match(await page.innerText("#reader-status"), /پیدا نشد/);
  await page.click("#reader .suggest button:first-child");
  await page.waitForSelector("#extracts a");
  const expectedOrigin = new URL(base).origin;
  assert(
    requests.every(([method, requestUrl]) => {
      const parsed = new URL(requestUrl);
      return (
        method === "GET" &&
        parsed.origin === expectedOrigin &&
        !parsed.pathname.includes("/api/") && !parsed.pathname.includes("/webhook/")
      );
    }),
    JSON.stringify(requests),
  );
  assert(
    requests.some(
      ([method, requestUrl]) =>
        method === "GET" && requestUrl === base + "knowledge.json",
    ),
    "The offline reader must fetch the published local knowledge feed.",
  );
  for (const width of [320, 375, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
      String(width),
    );
    if (width === 375 && process.env.CAPTURE)
      await page
        .locator("#reader")
        .screenshot({ path: "../audit/reader375.png" });
  }
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  const issues = await page.evaluate(async () =>
    (await window.axe.run()).violations.map((v) => [
      v.id,
      v.nodes.slice(0, 2).map((n) => n.target),
    ]),
  );
  if (issues.length) errors.push(issues);
} finally {
  await browser.close();
  console.log(JSON.stringify(errors));
}
assert.deepEqual(errors, []);
