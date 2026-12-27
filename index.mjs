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
