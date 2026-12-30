import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const base = process.env.QA_URL || "http://127.0.0.1:8124/mekahoosh/";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--disable-dev-shm-usage", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({
  reducedMotion: "reduce",
  viewport: { width: 1280, height: 900 },
});
page.setDefaultTimeout(7500);
const errors = [];
page.on("pageerror", (err) => errors.push(err.message));
page.on("console", (message) => {
  if (message.type() === "error") console.log("BROWSER_CONSOLE_ERROR", message.text());
});
page.on("requestfailed", (request) => {
  if (request.url().includes("/_astro/") || request.url().includes("offline.js"))
    console.log("BROWSER_REQUEST_FAILED", request.url(), request.failure()?.errorText);
});
page.on("response", (r) => {
  if (r.status() >= 400) errors.push([r.status(), r.url()]);
  if (r.url().endsWith("/offline.js"))
    console.log("OFFLINE_SCRIPT_RESPONSE", r.status(), r.headers()["content-type"]);
});
page.on("requestfailed", (r) => {
  if (r.url().includes("offline.js"))
    console.log("OFFLINE_SCRIPT_REQUEST_FAILED", r.url(), r.failure()?.errorText);
});
const goto = async (path) => {
  await page.goto(base + path);
  await page.evaluate(() => document.fonts.ready);
};
const click = (sel) => page.locator(sel).click();
const txt = (sel) => page.locator(sel).innerText();
async function download(sel) {
  const promise = page.waitForEvent("download");
  await click(sel);
  const d = await promise;
  return fs.readFileSync(await d.path());
}
async function axe() {
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  const issues = await page.evaluate(async () =>
    (await window.axe.run()).violations.map((v) => [
      v.id,
      v.nodes.map((n) => n.target),
    ]),
  );
  if (issues.length) errors.push([page.url(), issues]);
}
try {
  await goto("");
  assert.equal(await page.locator(".node").count(), 6);
  await page.locator(".measure").nth(3).click();
  assert.equal(await txt("#decision"), "مشکل پنهان");
  await page.press("#alert-limit", "ArrowLeft");
  assert.equal(await txt("#decision"), "هشدار درست");
  await click(".launch a:first-child");
  assert(page.url().endsWith("/videos/ai-zero-01/"));
  assert.equal(
    await page.locator(".episode .btn").first().getAttribute("href"),
    "https://www.instagram.com/rezamechlab/reel/DhgFhLIAoLC/",
  );
  await axe();
  assert.match(await txt("#guess"), /گلابی/);
  await click("#add-apple");
  assert.match(await txt("#guess"), /سیب/);
  await click("#shape");
  assert.match(await txt("#guess"), /گلابی/);
  await click("#restart-fruit");
  assert.equal(await page.locator(".sample:visible").count(), 3);
  await click(".fruit .next");
  assert(page.url().endsWith("/challenge/"));
  await axe();
  for (const correct of [true, false]) {
    const answer = '[data-answer="' + correct + '"]:visible';
    await page.locator(answer).first().click();
    await click("#advance");
    assert.match(await txt("#live-count"), /۱ مشکل پنهان و ۱ هشدار اشتباه/);
    await page.press("#cutoff", "ArrowLeft");
    assert.match(await txt("#live-count"), /۰ مشکل پنهان و ۲ هشدار اشتباه/);
    if (!correct) await page.press("#cutoff", "ArrowLeft");
    await click("#submit-cut");
    await click("#advance");
    await page.locator(answer).first().click();
    await click("#advance");
    assert.match(await txt("#score"), correct ? /۳ از ۳/ : /۰ از ۳/);
    const png = await download("#story");
    assert.equal(png.readUInt32BE(16), 1080);
    assert.equal(png.readUInt32BE(20), 1920);
    assert.match((await download("#report")).toString(), /۲ هشدار اشتباه/);
    await click("#again");
  }
  console.log(
    "Reel, fruit, motor, downloads, scoring, reset and orbit verified",
  );
  await goto("learn/ai-start/");
  await click('[data-right="yes"]');
  await goto("");
  assert.match(await txt("#start-course"), /۲/);
  await goto("academy/");
  assert.match(await txt("#quiz-count"), /۱ از ۱۲/);
  await goto("search/");
  for (const [term, href] of [
    ["سیب", "videos/ai-zero-01/"],
    ["SQLite", "learn/sql-data/"],
    ["آستانه", "challenge/"],
  ]) {
    await page.fill("#query", term);
    await page
      .locator('#results a[href$="' + href + '"]')
      .first()
      .waitFor();
  }
  await goto("learn/gears/");
  await page.locator("#calc input").first().fill("40");
  assert.match(await txt("#calc output"), /۶۰۰/);
  for (const lab of ["qubit", "arm"]) {
    await goto("learn/" + lab + "/");
    const a = await txt("#answer");
    await page.press("#angle", "ArrowLeft");
    assert.notEqual(await txt("#answer"), a);
  }
  await click("#load-arm");
  await page.waitForFunction(
    () =>
      !document.querySelector("#stage").hidden ||
      document.querySelector("#arm-note").innerText.includes("نشد"),
  );
  console.log("WebGL", await txt("#arm-note"));
  await goto("paths/");
  for (const link of await page.locator("[data-plan]").all()) {
    await link.click();
    assert((await download(".plan:visible .brief")).length > 300);
  }
  await goto("learn/ml-03-alerts/");
  await click("#snapshot");
  await page.press("#threshold", "ArrowLeft");
  assert((await download("#export-run")).length > 60);
  console.log("Search, quiz resume, gear, qubit, arm, six plans, CSV verified");
  for (const route of [
    "",
    "videos/",
    "videos/ai-zero-01/",
    "challenge/",
    "labs/",
    "academy/",
    "journey/",
  ]) {
    await goto(route);
    if (["", "videos/"].includes(route)) await axe();
    for (const width of [
      320, 360, 375, 390, 430, 768, 850, 1024, 1280, 1440, 1920,
    ]) {
      await page.setViewportSize({ width, height: 840 });
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        )
      )
        errors.push([route, width, "overflow"]);
    }
  }
  console.log("7 pages x 11 viewports");
  await goto("journey/");
  await click("#offline button");
  await page.waitForFunction(() =>
    document.querySelector("#offline-state").textContent.includes("آماده"),
  );
  const offlineSnapshot = async (label) => {
    const snapshot = await page.evaluate(async () => {
      const registrations = await navigator.serviceWorker.getRegistrations();
      const ready = await navigator.serviceWorker.ready;
      return {
        href: location.href,
        origin: location.origin,
        controller: navigator.serviceWorker.controller?.scriptURL || null,
        ready: ready.active
          ? { scriptURL: ready.active.scriptURL, state: ready.active.state }
          : null,
        registrations: registrations.map((registration) => ({
          scope: registration.scope,
          active: registration.active
            ? { scriptURL: registration.active.scriptURL, state: registration.active.state }
            : null,
          installing: registration.installing
            ? { scriptURL: registration.installing.scriptURL, state: registration.installing.state }
            : null,
          waiting: registration.waiting
            ? { scriptURL: registration.waiting.scriptURL, state: registration.waiting.state }
            : null,
        })),
        caches: await caches.keys(),
        stateText: document.querySelector("#offline-state")?.textContent || "",
      };
    });
    console.log(label, JSON.stringify(snapshot));
  };
  await offlineSnapshot("OFFLINE_DEBUG_AFTER_INSTALL");
  await page.reload();
  await page.waitForTimeout(500);
  await offlineSnapshot("OFFLINE_DEBUG_AFTER_RELOAD");
  await page.context().setOffline(true);
  await goto("challenge/");
  const challengeDiagnostics = await page.evaluate(async () => {
    const cacheNames = await caches.keys();
    const scriptElements = [...document.scripts];
    const scripts = await Promise.all(scriptElements.map(async (script) => {
      const src = script.src;
      const cacheHits = [];
      if (src) {
        for (const name of cacheNames) {
          const cache = await caches.open(name);
          const response = await cache.match(src, { ignoreSearch: true });
          if (response) cacheHits.push({
            cache: name,
            status: response.status,
            contentType: response.headers.get("content-type"),
            contentLength: response.headers.get("content-length"),
          });
        }
      }
      return {
        src,
        type: script.type,
        async: script.async,
        defer: script.defer,
        cacheHits,
      };
    }));
    const cacheSummaries = await Promise.all(cacheNames.map(async (name) => {
      const cache = await caches.open(name);
      const requests = await cache.keys();
      return {
        name,
        count: requests.length,
        challengeHtml: requests.some((r) => r.url.endsWith("/challenge/")),
        challengeScripts: requests
          .map((r) => r.url)
          .filter((url) => url.includes("/_astro/Challenge")),
      };
    }));
    const answerButtons = [...document.querySelectorAll('#mission [data-answer="true"]')];
    const resources = performance.getEntriesByType("resource")
      .filter((entry) => entry.initiatorType === "script")
      .map((entry) => ({ name: entry.name, duration: Math.round(entry.duration), transferSize: entry.transferSize }));
    return {
      readyState: document.readyState,
      online: navigator.onLine,
      controller: navigator.serviceWorker.controller?.scriptURL || null,
      title: document.title,
      missionPresent: Boolean(document.querySelector("#mission")),
      answerButtons: answerButtons.map((button) => ({
        text: button.textContent?.trim(),
        hidden: button.hidden,
        disabled: button.disabled,
        handlerType: typeof button.onclick,
      })),
      advanceHidden: document.querySelector("#advance")?.hidden,
      scripts,
      resources,
      cacheSummaries,
    };
  });
  console.log("OFFLINE_CHALLENGE_DIAGNOSTICS", JSON.stringify(challengeDiagnostics));
  await page.waitForFunction(
    () => {
      const answer = document.querySelector('#mission [data-answer="true"]');
      return answer instanceof HTMLButtonElement && typeof answer.onclick === "function";
    },
    null,
    { timeout: 10000 },
  );
  await click('#mission [data-answer="true"]:visible');
  await page.waitForFunction(
    () => document.querySelector("#advance")?.hidden === false,
    null,
    { timeout: 5000 },
  );
  assert(await page.locator("#advance").isVisible());
  await goto("workshop/");
  await page.press("#penalty", "ArrowRight");
  assert.match(await txt("#penalty-label"), /۶/);
  console.log("Offline challenge and workshop verified");
} finally {
  console.log("Issues", JSON.stringify(errors));
  await browser.close();
}
assert.deepEqual(errors, []);
