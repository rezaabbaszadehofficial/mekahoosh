// Private Node 24 gateway. Bind only to loopback behind a trusted HTTPS reverse
// proxy that OVERWRITES X-Real-IP. No forwarded credentials or chat logging.
import http from "node:http";
import { isIP } from "node:net";
import { pathToFileURL } from "node:url";
export function gateway({
  target,
  secret,
  origin = "https://rezaabbaszadehofficial.github.io",
  send = fetch,
  perMinute = 5,
  perDay = 100,
  now = Date.now,
}) {
  const endpoint = new URL(target);
  if (
    endpoint.protocol !== "https:" ||
    endpoint.username ||
    endpoint.password ||
    endpoint.search ||
    endpoint.hash ||
    !secret ||
    secret.length < 32 ||
    !/^https:\/\//.test(origin)
  )
    throw Error("Check gateway environment");
  const clients = new Map();
  let minute = -1,
    day = -1,
    count = 0;
  return http.createServer(
    { requestTimeout: 12000, headersTimeout: 8000 },
    async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      const reply = (status, data = { ok: false }) => {
        res.writeHead(status);
        res.end(JSON.stringify(data));
      };
      if (req.url !== "/api/assistant") return reply(404);
      if (req.headers.origin !== origin) return reply(403);
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      if (req.method !== "POST") return reply(405);
      const ip = req.headers["x-real-ip"];
      if (typeof ip !== "string" || !isIP(ip)) return reply(403);
      if (
        req.headers["content-type"]?.split(";")[0].trim().toLowerCase() !==
        "text/plain"
      )
        return reply(415);
      const t = now();
      if (Math.floor(t / 86400000) !== day) {
        day = Math.floor(t / 86400000);
        count = 0;
      }
      if (Math.floor(t / 60000) !== minute) {
        minute = Math.floor(t / 60000);
        clients.clear();
      }
      if (
        count >= perDay ||
        (clients.get(ip) || 0) >= perMinute ||
        clients.size > 2048
      )
        return reply(429);
      clients.set(ip, (clients.get(ip) || 0) + 1);
      let body;
      try {
        const chunks = [];
        let total = 0;
        for await (const buf of req) {
          total += buf.length;
          if (total > 49152) return reply(413);
          chunks.push(buf);
        }
        body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      } catch {
        return reply(400);
      }
      if (
        typeof body?.message !== "string" ||
        !body.message.trim() ||
        body.message.length > 1200
      )
        return reply(400);
      const history = Array.isArray(body.history)
        ? body.history
            .slice(-8)
            .filter(
              (x) =>
                ["user", "assistant"].includes(x?.role) &&
                typeof x.content === "string",
            )
            .map((x) => ({ role: x.role, content: x.content.slice(0, 1200) }))
        : [];
      if (count >= perDay) return reply(429);
      count++;
      try {
        const upstream = await send(endpoint, {
          method: "POST",
          redirect: "error",
          headers: { "X-Meka-Key": secret, "Content-Type": "application/json" },
          signal: AbortSignal.timeout(70000),
          body: JSON.stringify({ message: body.message.trim(), history }),
        });
        if (!upstream.ok) return reply(upstream.status === 429 ? 429 : 502);
        const data = await upstream.json();
        if (
          data?.ok !== true ||
          typeof data.answer !== "string" ||
          !data.answer.trim()
        )
          return reply(502);
        const sources = Array.isArray(data.sources)
          ? data.sources
              .slice(0, 5)
              .filter((s) =>
                /^\/mekahoosh\/(learn|blog|portfolio|services|videos|faq|workshop)\/([a-z0-9-]+\/)?$/.test(
                  s?.path,
                ),
              )
              .map(({ path }) => ({ url: origin + path, path }))
          : [];
        reply(200, { ok: true, answer: data.answer.slice(0, 6000), sources });
      } catch {
        reply(502);
      }
    },
  );
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const { MEKA_N8N_URL: target, MEKA_WEBHOOK_SECRET: secret } = process.env;
  gateway({ target, secret }).listen(8787, "127.0.0.1");
}
