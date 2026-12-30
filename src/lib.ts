import { getCollection, type CollectionEntry } from "astro:content";
import site from "./site.json";
export const base = import.meta.env.BASE_URL.replace(/\/$/, "");
export const url = (s = "") => base + "/" + s.replace(/^\/+/, "");
export const labels: Record<string, string> = {
  dashboard: "دفتر یادگیری من",
  assistant: "دستیار صوتی مکاهوش",
  news: "اتاق خبر هوش مصنوعی",
  tools: "دانشنامه ابزارهای هوش مصنوعی",
  "ai-tools": "راهنمای انتخاب ابزارهای هوش مصنوعی",
  editorial: "مدیریت و تحریریه مکاهوش",
  workshop: "پایتون برای مهندسان؛ از دادهٔ موتور تا گزارش n8n",
  challenge: "خطای مدل را پیدا کن",
  paths: "برای پروژه هوش مصنوعی چه زبانی یاد بگیرم؟",
  academy: "دوره جامع مبانی هوش مصنوعی",
  journey: "از داده موتور تا گزارش خودکار",
  schools: "مدارس تخصصی",
  labs: "آزمایشگاه",
  learn: "آموزش‌ها",
  portfolio: "پروژه‌ها",
  blog: "مقالات",
  services: "خدمات مهندسی و طراحی",
  about: "درباره من",
  contact: "تماس با من",
  videos: "ویدئوها",
  faq: "پرسش‌های متداول",
  privacy: "حریم خصوصی",
  search: "جست‌وجو",
  category: "موضوعات",
  "404": "صفحه پیدا نشد",
};
export const paths: Record<string, string> = {
  رباتیک: "robotics",
  اتوماسیون: "automation",
  کوانتوم: "quantum",
  مکانیک: "mechanics",
  "یادگیری ماشین": "machine-learning",
  "طراحی سه‌بعدی": "cad",
  "هوش مصنوعی": "ai",
  "ارتباط تصویری": "design",
  "اخبار هوش مصنوعی": "ai-news",
  "ابزارهای هوش مصنوعی": "ai-tools",
};
export const cat = (c: string) =>
  "category/" + (paths[c] || c.trim().replace(/[^\p{L}\p{N}]+/gu, "-"));
export type Post = CollectionEntry<"posts">;
export const kind = (p: Post) => p.filePath!.split("/").at(-2)!;
export const route = (p: Post) => kind(p) + "/" + p.data.slug;
export async function published() {
  const list = (await getCollection("posts"))
    .filter((p) => !p.data.draft)
    .sort((a, b) => +b.data.date - +a.data.date || a.id.localeCompare(b.id));
  if (new Set(list.map(route)).size !== list.length) throw Error("نامک تکراری");
  return list;
}
export const valid = (u: string) =>
  URL.canParse(u) && new URL(u).protocol === "https:";
export const socials = site.links.filter((l) => valid(l.url));
