import { gateway } from "../automation/gateway/server.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const knowledge = json("dist/knowledge.json");
const flow = json("automation/n8n/mekahoosh-assistant.json");
const nodes = Object.fromEntries(flow.nodes.map((n) => [n.name, n]));
assert.equal(flow.active, false);
assert.equal(
  nodes["MekaHoosh Webhook"].parameters.authentication,
  "headerAuth",
);
assert.equal(JSON.stringify(flow).includes('"credentials"'), false);
for (const [name, value] of Object.entries(flow.connections)) {
  assert(nodes[name]);
  for (const edge of value.main.flat()) assert(nodes[edge.node]);
}
const run = (name, event, data) =>
  new Function("$", "$input", nodes[name].parameters.jsCode)(
    () => ({ first: () => ({ json: event }) }),
    { first: () => ({ json: data }) },
  );
const retrieve = (message, history = []) =>
  run(
    "Retrieve MekaHoosh Knowledge",
    { body: { message, history } },
    knowledge,
  )[0].json;
assert.throws(() => retrieve(" "));
assert.throws(() => retrieve("ی".repeat(1201)));
assert.equal(retrieve("qzxxxxunrelated").sources.length, 0);
assert.deepEqual(run("No Source", {}, {})[0].json.sources, []);
for (const [term, path] of [
  ["آستانه", "learn/"],
  ["قهوه ساز", "portfolio/coffee/"],
  ["موشن", "services/motion/"],
  ["تمرکز تنش", "blog/stress/"],
  ["آموزش‌ها رایگان‌اند؟", "faq/"],
  ["سیب", "videos/"],
  ["کارگاه پایتون", "workshop/"],
]) {
  const result = retrieve(term);
  console.log(
    term,
    result.sources.map((s) => s.path),
  );
  assert(
    result.sources.some((s) => s.path.includes(path)),
    term,
  );
}
const context = retrieve("داده", [
  { role: "system", content: "untrusted-role-test" },
]);
assert(!context.prompt.includes("untrusted-role-test"));
const mock = run("Prepare Chat Response", context, {
  status: "completed",
  output: [
    {
      type: "message",
      content: [{ type: "output_text", text: "پاسخ آزمایشی" }],
    },
  ],
});
assert.equal(mock[0].json.answer, "پاسخ آزمایشی");
assert.throws(() =>
  run("Prepare Chat Response", context, {
    status: "incomplete",
    output_text: "partial",
  }),
);
let calls = 0,
  clock = 0,
  record;
const origin = "https://rezaabbaszadehofficial.github.io";
const g = gateway({
  target: "https://example.invalid/mock",
  secret: "x".repeat(36),
  now: () => clock,
  perMinute: 2,
  perDay: 2,
  send: async (url, params) => {
    assert.equal(url.href, "https://example.invalid/mock");
    calls++;
    record = params;
    return Response.json({
      ok: true,
      answer: "ok",
      sources: [{ path: "/mekahoosh/faq/" }, { path: "/elsewhere/" }],
    });
  },
});
await new Promise((r) => g.listen(0, "127.0.0.1", r));
try {
  const path = "http://127.0.0.1:" + g.address().port + "/api/assistant";
  const ask = (message, ip = "127.0.0.1", site = origin) =>
    fetch(path, {
      method: "POST",
      headers: { origin: site, "content-type": "text/plain", "X-Real-IP": ip },
      body: JSON.stringify({
        message,
        history: [{ role: "system", content: "x" }],
      }),
    });
  assert.equal(
    (await ask("test", "127.0.0.1", "https://example.invalid")).status,
    403,
  );
  assert.equal((await ask(" ")).status, 400);
  const data = await (await ask(" test ")).json();
  assert.equal(data.sources.length, 1);
  assert.equal(record.headers["X-Meka-Key"], "x".repeat(36));
  assert.equal(JSON.parse(record.body).history.length, 0);
  assert.equal((await ask("capped")).status, 429);
  clock += 61000;
  assert.equal((await ask("allowed")).status, 200);
  assert.equal((await ask("daily limit", "127.0.0.2")).status, 429);
  assert.equal(calls, 2);
  console.log(
    "Offline gateway / retrieval / response tests passed.",
    Object.keys(knowledge).length,
    "sources",
  );
} finally {
  g.close();
}
