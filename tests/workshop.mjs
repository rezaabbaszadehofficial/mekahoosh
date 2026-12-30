import { chromium } from "playwright-core";
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const base = process.env.QA_URL || "http://127.0.0.1:8124/mekahoosh/";
assert(
  ["127.0.0.1", "localhost"].includes(new URL(base).hostname) &&
    new URL(base).protocol === "http:",
);
if (process.env.PREVIEW)
  assert(new URL(process.env.PREVIEW).protocol === "file:");
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
const page = await browser.newPage({
  viewport: { width: 375, height: 844 },
  reducedMotion: "reduce",
});
page.setDefaultTimeout(7500);
const errors = [];
page.on("pageerror", (err) => errors.push(err.message));
const get = async (sel) => {
  const promise = page.waitForEvent("download");
  await page.click(sel);
  return readFileSync(await (await promise).path(), "utf8");
};
try {
  await page.goto(process.env.PREVIEW || base + "workshop/");
  const assistant = page.locator("[data-mk-assistant]");
  assert.equal(await assistant.count(), 1);
  assert.equal(await assistant.getAttribute("data-webhook"), "");
  await page.fill("#conclusion", "تمرین نمونه");
  for (const penalty of [5, 0, 1, 10]) {
    await page.reload();
    await page.fill("#conclusion", "تمرین نمونه");
    console.log("Testing penalty", penalty);
    await page.locator("#penalty").evaluate((el, n) => {
      el.value = n;
      el.dispatchEvent(new Event("input"));
    }, penalty);
    const costs = [2 * penalty + 1, penalty + 1, 2];
    const shown = await page.locator(".cost").allTextContents();
    assert.deepEqual(
      shown,
      costs.map((n) => n.toLocaleString("fa") + " واحد"),
    );
    const code = await get("#get-python");
    assert.equal(
      code,
      readFileSync("src/motor_study.py", "utf8")
        .replace("PENALTY = 5", "PENALTY = " + penalty)
        .replace(
          "__TRAINING_CSV__",
          readFileSync("src/motors.csv", "utf8").trim(),
        ),
    );
    const py = execFileSync("python3", ["-I", "-"], {
      input: code,
      encoding: "utf8",
    });
    const flow = JSON.parse(await get("#get-flow"));
    assert.equal(flow.active, false);
    const records = new Function(flow.nodes[1].parameters.jsCode)();
    const outputs = new Function("$input", flow.nodes[2].parameters.jsCode)({
      all: () => records,
    });
    assert.deepEqual(
      outputs.map((x) => x.json.cost),
      costs,
    );
    assert.deepEqual(
      [...py.matchAll(/cost (\d+)/g)].map((x) => Number(x[1])),
      costs,
    );
    const report = await get("#get-study");
    assert(report.includes("تمرین نمونه"));
    assert(
      !code.includes("تمرین نمونه") &&
        !JSON.stringify(flow).includes("تمرین نمونه"),
    );
    if (penalty === 5 && process.env.CAPTURE) {
      writeFileSync("../audit/motor_study.py", code);
      writeFileSync(
        "../audit/motor-study-n8n.json",
        JSON.stringify(flow, null, 2),
      );
    }
  }
  console.log(
    "Python, browser, n8n code with simulated input matched for 4 cost settings.",
  );
  if (!process.env.PREVIEW) {
    await page.click('#workshop a[href*="work=review"]');
    assert.equal(await page.inputValue("#work"), "review");
    for (const name of ["motion", "info", "visual"]) {
      await page.goto(base + "services/" + name + "/");
      await page.click("article a.btn");
      assert.equal(await page.inputValue("#work"), name);
      await page.fill("#goal", "نمونه");
      await page.click("#builder button");
      assert(
        (await page.inputValue("#proposal")).includes(
          await page.innerText("#work option:checked"),
        ),
      );
    }
    await page.goto(base + "search/");
    for (const [q, route] of [
      ["تماس", "contact"],
      ["مدارس", "schools"],
      ["دوره جامع مبانی", "academy"],
      ["رزومه", "about"],
      ["نمونه‌کار", "portfolio"],
      ["کارگاه", "workshop"],
    ]) {
      await page.fill("#query", q);
      assert.equal(
        await page.locator("#results a").first().getAttribute("href"),
        "/mekahoosh/" + route + "/",
      );
    }
    await page.goto(base);
    assert(await page.locator(".meka-voice-compact .robot-stage").isVisible());
    assert.equal(
      await page.locator(".meka-voice-compact .voice-cta").getAttribute("href"),
      "/mekahoosh/assistant/",
    );
    const launcher = await page.locator(".mk-launcher").boundingBox();
    assert(launcher && launcher.x < (await page.evaluate(() => innerWidth)) / 2);
    await page.goto(base + "assistant/");
    assert(await page.locator(".meka-voice:not(.meka-voice-compact) .voice-console").isVisible());
  }
  for (const route of process.env.PREVIEW
    ? [""]
    : [
        "workshop/",
        "services/",
        "contact/",
        "portfolio/",
        "schools/",
        "faq/",
        "about/",
        "search/",
        "paths/",
        "blog/",
        "learn/",
      ]) {
    if (!process.env.PREVIEW) await page.goto(base + route);
    for (const width of [320, 375, 430, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 1,
        ),
        route + width,
      );
      if (
        (width === 375 || width === 1024) &&
        route === "workshop/" &&
        process.env.CAPTURE
      )
        await page.screenshot({ path: "../audit/workshop" + width + ".png" });
    }
    if (!process.env.PREVIEW) {
      await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
      const issues = await page.evaluate(async () =>
        (await window.axe.run()).violations.map((v) => [
          v.id,
          v.nodes.slice(0, 2).map((n) => n.target),
        ]),
      );
      if (issues.length) errors.push([route, issues]);
    }
  }
} finally {
  await browser.close();
  console.log(JSON.stringify(errors));
}
assert.deepEqual(errors, []);
