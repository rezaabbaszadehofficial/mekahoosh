import { published, route, url, kind } from "../lib";
import s from "../site.json";
import type { APIRoute } from "astro";
const esc = (x: string) =>
  x.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export const GET: APIRoute = async ({ site }) => {
  const posts = (await published()).filter((p) =>
    ["blog", "learn", "videos"].includes(kind(p)),
  );
  return new Response(
    '<rss version="2.0"><channel><title>' +
      esc(s.name) +
      "</title><link>" +
      new URL(url(), site) +
      "</link><description>" +
      esc(s.intro) +
      "</description>" +
      posts
        .map(
          (p) =>
            "<item><title>" +
            esc(p.data.title) +
            "</title><link>" +
            new URL(url(route(p) + "/"), site) +
            "</link><description>" +
            esc(p.data.description) +
            "</description><pubDate>" +
            p.data.date.toUTCString() +
            "</pubDate></item>",
        )
        .join("") +
      "</channel></rss>",
  );
};
