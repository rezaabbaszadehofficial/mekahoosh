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

const base = process.env.QA_URL || "http://127.0.0.1:8124/mekahoosh/";
const origin = new URL(base).origin;
const unexpectedRequests = [];
page.on("request", (request) => {
  const requestOrigin = new URL(request.url()).origin;
  if (request.method() !== "GET" || requestOrigin !== origin) {
    unexpectedRequests.push({
      method: request.method(),
      url: request.url(),
    });
  }
});

try {
  await page.goto(base + "academy/");
  const widget = page.locator("[data-mk-assistant]");
  assert.equal(await widget.count(), 1);

  // The cloud endpoint must remain blank while the owner has disabled it.
  assert.equal(await widget.getAttribute("data-webhook"), "");

  const firstTitle = await widget.evaluate((root) => {
    const items = JSON.parse(root.dataset.knowledge || "[]");
    return items[0]?.title || "";
  });
  assert.ok(firstTitle.length > 2, "Published local knowledge should be available");

  await page.click("[data-open]");
  assert.equal(await page.locator("[data-panel]").isVisible(), true);

  await page.fill("#mk-ai-input", firstTitle);
  await page.press("#mk-ai-input", "Enter");
  await page.waitForFunction(() =>
    document.querySelector("[data-status]")?.textContent.includes(
      "راهنمای محلی فعال است",
    ),
  );

  const sourceLinks = await page.locator(".mk-sources a").evaluateAll((links) =>
    links.map((link) => link.href),
  );
  assert.ok(sourceLinks.length > 0, "Local answer should cite published site pages");
  assert.ok(
    sourceLinks.every((href) => {
      const target = new URL(href);
      return target.origin === location.origin && target.pathname.startsWith("/mekahoosh/");
    }),
    "Local sources must remain within the MekaHoosh site",
  );

  assert.deepEqual(
    unexpectedRequests,
    [],
    "A locally configured widget must not call external endpoints or send non-GET requests",
  );

  await page.keyboard.press("Escape");
  assert.equal(await page.locator("[data-panel]").isHidden(), true);
  assert.equal(await page.locator("[data-open]").getAttribute("aria-expanded"), "false");

  console.log("Widget local mode verified: blank webhook, grounded local sources, no outbound calls, Escape");
} finally {
  await browser.close();
}
