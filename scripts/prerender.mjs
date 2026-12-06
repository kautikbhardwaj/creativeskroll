import { readFile, writeFile, mkdir, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { getPages, render } from "../dist-ssr/entry-server.js";
import { gatePrerenderedControls } from "./prerender-controls.mjs";

const base = "https://www.creativeskroll.com";
const template = await readFile("dist/index.html", "utf8");
if (!template.includes("<!--APP_HTML-->") || !template.includes("<!--SEO_START-->")) {
  throw new Error("Missing prerender placeholders in client template");
}
const pages = getPages();
const escapeXml = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
const imageUrls = new Map();
for (const page of pages) {
  const { markup, head, statusCode } = await render(page.path);
  if (statusCode !== 200 || !markup.includes("<h1")) {
    throw new Error(`Route ${page.path} failed prerender or has no H1 (HTTP ${statusCode})`);
  }
  const path = page.path === "/" ? "dist/index.html" : join("dist", page.path.slice(1) + ".html");
  await mkdir(dirname(path), { recursive: true });
  const html = template.replace(/<!--SEO_START-->[\s\S]*?<!--SEO_END-->/, () => head)
    .replace("<!--APP_HTML-->", () => gatePrerenderedControls(markup));
  await writeFile(path, html);
  const images = new Set();
  for (const match of markup.matchAll(/<img\b[^>]*>/gi)) {
    const src = match[0].match(/\ssrc="([^"]+)"/i)?.[1];
    const alt = match[0].match(/\salt="([^"]*)"/i)?.[1];
    if (!src?.startsWith("/assets/") || !alt?.trim()) continue;
    const decoded = src.replaceAll("&amp;", "&").replaceAll("&#39;", "'").replaceAll("&quot;", '"');
    const url = new URL(decoded, base);
    const file = join("dist", decodeURIComponent(url.pathname).slice(1));
    if ((await stat(file).catch(() => null))?.isFile()) images.add(url.href);
  }
  imageUrls.set(page.path, images);
  console.log(`Prerendered ${page.path} → ${path}`);
}
const missing = await render("/__nonexistent-page__");
if (missing.statusCode !== 404) throw new Error("Unknown path must produce a genuine 404");
await writeFile("dist/404.html", template.replace(/<!--SEO_START-->[\s\S]*?<!--SEO_END-->/, () => missing.head)
  .replace("<!--APP_HTML-->", () => gatePrerenderedControls(missing.markup)));
await writeFile("dist/sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'
  + pages.map(({ path }) => `  <url><loc>${escapeXml(base + path)}</loc>${[...(imageUrls.get(path) || [])].map(url => `<image:image><image:loc>${escapeXml(url)}</image:loc></image:image>`).join("")}</url>`).join("\n")
  + "\n</urlset>\n");
console.log(`Generated sitemap for ${pages.length} indexable pages`);
