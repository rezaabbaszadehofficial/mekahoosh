import { readFileSync, existsSync } from "node:fs";
import { parse } from "yaml";
import assert from "node:assert/strict";
const cms = parse(readFileSync(".pages.yml", "utf8"));
const site = JSON.parse(readFileSync("src/site.json", "utf8"));
for (const entry of cms.content) {
  assert(existsSync(entry.path), entry.path);
  const names = new Set(entry.fields.map((f) => f.name));
  assert.equal(names.size, entry.fields.length);
  if (entry.type === "collection") {
    for (const name of "title slug description category author date updated tags video cover alt body draft featured seo meta og".split(
      " ",
    ))
      assert(names.has(name), name);
    assert.equal(entry.fields.find((f) => f.name === "draft").default, true);
  } else for (const key of Object.keys(site)) assert(names.has(key), key);
}
for (const link of site.links)
  assert.equal(new URL(link.url).protocol, "https:");
for (const image of [site.logo, site.hero, site.portrait])
  assert(existsSync("public" + image), image);
console.log("CMS fields and site assets verified");
const local = new Set([
  "workshop/",
  "labs/",
  "academy/",
  "journey/",
  "schools/",
  "paths/",
  "challenge/",
]);
for (const coll of cms.content.filter((x) => x.type === "collection")) {
  const categories = coll.fields.find((f) => f.name === "category").options
    .values;
  for (const file of (await import("node:fs"))
    .readdirSync(coll.path)
    .filter((x) => x.endsWith(".md"))) {
    const front = parse(
      readFileSync(coll.path + "/" + file, "utf8").split(/^---\s*$/m)[1],
    );
    if (front.draft !== false) continue;
    assert(categories.includes(front.category), file);
    local.add(coll.name + "/" + front.slug + "/");
  }
}
for (const step of site.roadmap)
  assert(
    local.has(step.href) && step.cta && step.title && step.description,
    "Invalid path in roadmap: " + step.href,
  );
