import { published, kind, route, url } from "../lib";
import { marked } from "marked";
import sanitize from "sanitize-html";
import type { APIRoute } from "astro";

// Keep prose separate from code, quiz answers and unpublished lessons.
export const GET: APIRoute = async () => {
  const rows = (await published())
    .filter((p) => kind(p) === "learn")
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
      return [url(route(p) + "/"), paragraphs];
    });
  return Response.json(Object.fromEntries(rows));
};
