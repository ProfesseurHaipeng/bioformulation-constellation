import { readdir, readFile, stat } from "node:fs/promises";
import { join, resolve } from "node:path";

const root = resolve("dist");
const errors = [];
const files = [];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await walk(path);
    if (entry.isFile()) files.push(path);
  }
}

await walk(root);

for (const required of ["index.html", "robots.txt", "sitemap.xml"]) {
  const path = join(root, required);
  const info = await stat(path).catch(() => undefined);
  if (!info?.isFile()) errors.push(`dist/${required} is missing`);
}

const prohibited = [
  [/\bfetch\s*\(/, "fetch"],
  [/\bXMLHttpRequest\b/, "XMLHttpRequest"],
  [/\bWebSocket\b/, "WebSocket"],
  [/\bEventSource\b/, "EventSource"],
  [/\bsendBeacon\b/, "sendBeacon"],
  [/\blocalStorage\b/, "localStorage"],
  [/\bsessionStorage\b/, "sessionStorage"],
  [/\bindexedDB\b/, "indexedDB"],
  [/\bdocument\.cookie\b/, "cookie access"],
  [/\bcaches\s*\./, "Cache API"],
  [/\/Users\/[^/\s]+\//, "private absolute user path"],
];

for (const path of files) {
  if (!/\.(?:html|js|css|map|xml|txt)$/.test(path)) continue;
  const text = await readFile(path, "utf8");
  for (const [pattern, label] of prohibited) {
    if (pattern.test(text)) errors.push(`${path}: contains prohibited ${label}`);
  }
  if (
    /\.html$/.test(path) &&
    /<(?:script|img)[^>]+src=["']https?:|<link[^>]+rel=["'](?:stylesheet|preload|modulepreload)["'][^>]+href=["']https?:|url\(["']?https?:/i.test(
      text,
    )
  ) {
    errors.push(`${path}: contains a remote runtime resource`);
  }
}

if (errors.length) {
  console.error(`Built-bundle check failed (${errors.length}):\n${errors.map((item) => `- ${item}`).join("\n")}`);
  process.exit(1);
}

console.log(`Built-bundle check passed: ${files.length} files, no runtime network APIs, persistence, or private paths.`);
