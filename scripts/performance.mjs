import { mkdir, readFile, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { join } from "node:path";

const base = new URL(
  process.env.QA_URL || "http://127.0.0.1:8124/mekahoosh/",
);
if (!["127.0.0.1", "localhost"].includes(base.hostname) || base.protocol !== "http:") {
  throw new Error("Performance audit must target the local CI preview.");
}

const chromePath = process.env.CHROME || process.env.CHROME_PATH;
if (!chromePath) {
  throw new Error("Set CHROME to the Chromium executable installed by Playwright.");
}

const lighthouseVersion = "13.9.1";
const targets = [
  ["home", ""],
  ["academy", "academy/"],
  ["labs", "labs/"],
  ["services", "services/"],
];
const outputDir = join("artifacts", "lighthouse");
await mkdir(outputDir, { recursive: true });

function run(command, args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", env });
    child.once("error", reject);
    child.once("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} exited with code ${code}`));
    });
  });
}

const summary = [];
for (const [name, path] of targets) {
  const url = new URL(path, base).href;
  const reportPath = join(outputDir, `${name}.json`);
  const args = [
    "--yes",
    `lighthouse@${lighthouseVersion}`,
    url,
    "--quiet",
    "--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage",
    "--only-categories=performance,accessibility,best-practices,seo",
    "--output=json",
    `--output-path=${reportPath}`,
  ];

  console.log(`Running Lighthouse ${lighthouseVersion} (mobile default): ${url}`);
  await run("npx", args, { ...process.env, CHROME_PATH: chromePath });

  const report = JSON.parse(await readFile(reportPath, "utf8"));
  const score = (id) => {
    const value = report.categories?.[id]?.score;
    return Number.isFinite(value) ? Math.round(value * 100) : null;
  };
  const metric = (id) => {
    const value = report.audits?.[id]?.numericValue;
    return Number.isFinite(value) ? Math.round(value) : null;
  };
  const result = {
    page: name,
    url,
    lighthouseVersion,
    preset: "mobile",
    scores: {
      performance: score("performance"),
      accessibility: score("accessibility"),
      bestPractices: score("best-practices"),
      seo: score("seo"),
    },
    metrics: {
      firstContentfulPaintMs: metric("first-contentful-paint"),
      largestContentfulPaintMs: metric("largest-contentful-paint"),
      totalBlockingTimeMs: metric("total-blocking-time"),
      cumulativeLayoutShift: report.audits?.["cumulative-layout-shift"]?.numericValue ?? null,
      speedIndexMs: metric("speed-index"),
    },
  };
  summary.push(result);
  console.log("LIGHTHOUSE_RESULT " + JSON.stringify(result));
}

const summaryPath = join(outputDir, "summary.json");
await writeFile(summaryPath, JSON.stringify(summary, null, 2) + "\n");
console.log(`Lighthouse baseline saved: ${summaryPath}`);
