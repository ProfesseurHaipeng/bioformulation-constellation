import { lstat, readdir, readFile } from "node:fs/promises";
import { basename, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const excluded = new Set([".git", "node_modules", "dist", "coverage", ".local"]);
const errors = [];
const files = [];
const allowedExtensions = new Set([
  ".cff",
  ".css",
  ".csv",
  ".html",
  ".json",
  ".md",
  ".mjs",
  ".sql",
  ".ts",
  ".txt",
  ".xml",
  ".yml",
]);
const allowedExtensionless = new Set(["LICENSE", ".gitignore"]);

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (excluded.has(entry.name)) continue;
    const absolute = join(directory, entry.name);
    const path = relative(root, absolute);
    const stat = await lstat(absolute);
    if (stat.isSymbolicLink()) {
      errors.push(`${path}: symbolic links are not allowed in the release tree`);
      continue;
    }
    if (stat.isDirectory()) await walk(absolute);
    if (stat.isFile()) {
      if (stat.size > 2_000_000) errors.push(`${path}: file exceeds 2 MB`);
      files.push({ absolute, path, size: stat.size });
    }
  }
}

await walk(root);

const secretPatterns = [
  [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, "private key"],
  [/\bgh[opsu]_[A-Za-z0-9_]{20,}\b/, "GitHub token"],
  [/\bnpm_[A-Za-z0-9]{20,}\b/, "npm token"],
  [/\b(?:sk|rk)-[A-Za-z0-9_-]{20,}\b/, "API token"],
  [/\bAKIA[0-9A-Z]{16}\b/, "AWS access key"],
  [/\/Users\/[^/\s]+\//, "private absolute user path"],
  [/[A-Za-z]:\\Users\\[^\\\s]+\\/, "private Windows user path"],
  [/\/home\/[^/\s]+\//, "private Linux user path"],
  [/(?:api[_-]?key|access[_-]?token|secret)\s*[:=]\s*["']?[A-Za-z0-9_./+-]{16,}/i, "credential assignment"],
];
const runtimeNetworkPatterns = [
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
];

for (const file of files) {
  const name = basename(file.path);
  const extension = extname(name);
  if (!allowedExtensionless.has(name) && !allowedExtensions.has(extension)) {
    errors.push(`${file.path}: file type is outside the exact public release allowlist`);
  }
  if (name.startsWith(".") && name !== ".gitignore") {
    errors.push(`${file.path}: hidden release files are prohibited`);
  }
  if (/\.env(?:\.|$)/.test(file.path)) errors.push(`${file.path}: environment files are not public release material`);
  if (file.size === 0 || file.size > 2_000_000) continue;
  let text;
  try {
    text = await readFile(file.absolute, "utf8");
  } catch (error) {
    errors.push(`${file.path}: unreadable public file (${error instanceof Error ? error.message : "unknown error"})`);
    continue;
  }
  for (const [pattern, label] of secretPatterns) {
    if (pattern.test(text)) errors.push(`${file.path}: possible ${label}`);
  }
  if (file.path.startsWith("src/") && /\.(?:ts|js)$/.test(file.path)) {
    for (const [pattern, label] of runtimeNetworkPatterns) {
      if (pattern.test(text)) errors.push(`${file.path}: runtime ${label} is outside the offline boundary`);
    }
  }
}

const manifestPath = "scripts/release-manifest.txt";
const manifestFile = files.find((file) => file.path === manifestPath);
if (!manifestFile) {
  errors.push(`${manifestPath}: required exact release manifest is missing`);
} else {
  let manifestText = "";
  try {
    manifestText = await readFile(manifestFile.absolute, "utf8");
  } catch (error) {
    errors.push(`${manifestPath}: unreadable (${error instanceof Error ? error.message : "unknown error"})`);
  }
  const expected = new Set(
    manifestText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#")),
  );
  const actual = new Set(files.map((file) => file.path));
  for (const path of expected) {
    if (!actual.has(path)) errors.push(`${path}: listed in release manifest but missing`);
  }
  for (const path of actual) {
    if (!expected.has(path)) errors.push(`${path}: not listed in exact release manifest`);
  }
}

const catalog = await readFile(join(root, "src/data/catalog.json"), "utf8");
if (/\b\d+(?:\.\d+)?\s*%/.test(catalog)) {
  errors.push("src/data/catalog.json: ratio-like percentage data is prohibited");
}
if (/\b\d+(?:\.\d+)?\s*[:/]\s*\d+(?:\.\d+)?\b/.test(catalog)) {
  errors.push("src/data/catalog.json: ratio-like numeric data is prohibited");
}

if (errors.length) {
  console.error(`Public-scope check failed (${errors.length}):\n${errors.map((item) => `- ${item}`).join("\n")}`);
  process.exit(1);
}

console.log(`Public-scope check passed: ${files.length} files, no secrets, private paths, runtime network APIs, persistence, or ratio data.`);
