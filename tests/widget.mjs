import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
const page = await browser.newPage({
  viewport: { width: 375, height: 720 },
  reducedMotion: "reduce",
});
page.setDefaultTimeout(6000);
const calls = [];
await page.route("https://mock.invalid/api/assistant", async (route) => {
  const req = route.request();
  const body = JSON.parse(req.postData());
  calls.push(body);
  return route.fulfill({
    status: body.message === "سقف" ? 429 : 200,
    json: {
      ok: true,
      answer: "پاسخ آزمایشی [1]",
      sources: [
        { url: "/mekahoosh/learn/ai-start/" },
        { url: "/other/" },
        { url: "https://example.invalid/" },
      ],
    },
    headers: { "Access-Control-Allow-Origin": "*" },
  });
});
try {
  await page.goto(
    process.env.QA_URL || "http://127.0.0.1:8126/mekahoosh/academy/",
  );
  assert.equal(
    await page.locator("[data-mk-assistant]").getAttribute("data-webhook"),
    "https://mock.invalid/api/assistant",
  );
  await page.click("[data-open]");
  await page.fill("#mk-ai-input", "پرسش");
  await page.press("#mk-ai-input", "Enter");
  await page.waitForSelector(".mk-sources a");
  assert.equal(await page.locator(".mk-sources a").count(), 1);
  await page.fill("#mk-ai-input", "سقف");
  await page.click("[data-send]");
  await page.waitForFunction(() =>
    document.querySelector("[data-status]").innerText.includes("خطا"),
  );
  assert.equal(await page.inputValue("#mk-ai-input"), "سقف");
  assert.equal(calls[1].history.length, 2);
  await page.fill("#mk-ai-input", "بعدی");
  await page.click("[data-send]");
  await page.waitForFunction(
    () => document.querySelectorAll(".mk-sources a").length === 2,
  );
  assert.equal(calls[2].history.length, 2);
  await page.keyboard.press("Escape");
  assert(await page.locator("[data-panel]").isHidden());
  console.log(
    "Widget enabled in isolated test: submit, history, local sources, rate limit, retry, Escape passed",
  );
} finally {
  await browser.close();
}
