import fs from "node:fs";
const root = (process.env.SITE_URL || "http://localhost:4321").replace(
  /\/$/,
  "",
);
const pages = fs
  .readdirSync("dist", { recursive: true })
  .filter((p) => p.endsWith("index.html") && !/^(404|search)\//.test(p));
fs.writeFileSync(
  "dist/sitemap.xml",
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    pages
      .map(
        (p) =>
          "<url><loc>" +
          encodeURI(root + "/" + p.slice(0, -10)) +
          "</loc></url>",
      )
      .join("") +
    "</urlset>",
);
fs.writeFileSync(
  "dist/robots.txt",
  "User-agent: *\nAllow: /\nSitemap: " + root + "/sitemap.xml\n",
);
if (fs.existsSync("dist/404/index.html")) {
  fs.copyFileSync("dist/404/index.html", "dist/404.html");
  fs.rmSync("dist/404", { recursive: true });
}

import sharp from "sharp";
import { createHash } from "node:crypto";
const settings = JSON.parse(fs.readFileSync("src/site.json", "utf8"));
const icons = [];
for (const size of [192, 512]) {
  const src = "app-" + size + ".png";
  await sharp("public" + settings.logo)
    .resize(size, size, { fit: "contain", background: "#090b0e" })
    .flatten({ background: "#090b0e" })
    .png()
    .toFile("dist/" + src);
  icons.push({ src, sizes: size + "x" + size, type: "image/png" });
}
fs.writeFileSync(
  "dist/manifest.webmanifest",
  JSON.stringify({
    name: settings.name,
    short_name: settings.name,
    lang: "fa",
    dir: "rtl",
    start_url: "./",
    scope: "./",
    display: "standalone",
    background_color: "#090b0e",
    theme_color: "#090b0e",
    icons,
  }),
);
const files = fs
  .readdirSync("dist", { recursive: true })
  .filter(
    (p) =>
      fs.statSync("dist/" + p).isFile() &&
      (/^(journey|learn\/(ml-01-data|ml-02-knn|ml-03-alerts|n8n)|blog\/motor-validation)\/index.html$/.test(
        p,
      ) ||
        (/^_astro\/.*\.(woff2|js|css)$/.test(p) &&
          !p.startsWith("_astro/arm.")) ||
        [
          "motors.csv",
          "motor-report.json",
          "icons/rubika.png",
          "icons/eitaa.png",
          "manifest.webmanifest",
          settings.logo.slice(1),
        ].includes(p)),
  );
const revision = createHash("sha256");
for (const file of files)
  revision.update(file).update(fs.readFileSync("dist/" + file));
const resources = files.map((f) => "./" + f.replace(/index\.html$/, ""));
fs.writeFileSync(
  "dist/offline.js",
  "const resources=" +
    JSON.stringify(resources) +
    ",revision=" +
    JSON.stringify(revision.digest("hex").slice(0, 16)) +
    ";\n" +
    fs.readFileSync("src/offline.js", "utf8"),
);
