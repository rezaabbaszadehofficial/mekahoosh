import { published, kind, route, url } from "../lib";
import site from "../site.json";
import { marked } from "marked";
import sanitize from "sanitize-html";
import type { APIRoute } from "astro";

// Keep prose separate from code, quiz answers and unpublished lessons.
export const GET: APIRoute = async () => {
  const rows = (await published())
    .filter((p) =>
      ["learn", "blog", "portfolio", "services", "videos"].includes(kind(p)),
    )
    .map((p) => {
      const paragraphs = marked
        .lexer(p.body || "")
        .filter((t) => t.type === "paragraph")
        .map((t) =>
          sanitize(t.raw, { allowedTags: [], allowedAttributes: {} })
            .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
            .replace(/\s+/g, " ")
            .trim(),
        )
        .filter((t) => t.length >= 50 && t.length <= 620);
      return [
        url(route(p) + "/"),
        [p.data.title + " — " + p.data.description, ...paragraphs],
      ];
    });
  rows.push([url("faq/"), site.faq.map((item) => item.q + " " + item.a)]);
  rows.push([
    url("workshop/"),
    [
      "کارگاه پایتون برای مهندسان با دادهٔ شبیه‌سازی‌شده موتور و مقایسه هزینهٔ هشدارها، دریافت کد پایتون، گردش‌کار دستی n8n و گزارش متنی را فراهم می‌کند.",
    ],
  ]);
  return Response.json(Object.fromEntries(rows));
};
