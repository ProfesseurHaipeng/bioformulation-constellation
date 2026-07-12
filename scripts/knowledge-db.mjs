#!/usr/bin/env node
import { createHash } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const schemaPath = resolve(root, "db/migrations/001_initial.sql");
const prohibited = /(?:percentage|percent|quantity|amount|ratio|recipe|formula|配方|比例|浓度|投料|用量|百分比|cas|inci|supplier|供应商)/i;

const args = process.argv.slice(2);
const valueOf = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? args[index + 1] : fallback;
};
const command = args[0] ?? "stats";
const dbPath = resolve(root, valueOf("db", ".local/knowledge.sqlite"));
const inputPath = valueOf("file", "");
const outputPath = valueOf("out", "");
const mode = valueOf("mode", command === "import" ? "dry-run" : "commit");

const open = async () => {
  await mkdir(dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec(await readFile(schemaPath, "utf8"));
  return db;
};
const json = (value) => JSON.stringify(value ?? []);
const parseJson = (value, fallback = []) => {
  if (value === undefined || value === "") return fallback;
  try { return JSON.parse(value); } catch { return String(value).split("|").filter(Boolean); }
};
const csvRows = (text) => {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
  if (!lines.length) return [];
  const split = (line) => line.match(/(?:[^,\"]|\"[^\"]*\")+/g)?.map((cell) => cell.trim().replace(/^\"|\"$/g, "").replace(/\"\"/g, "\"")) ?? [];
  const headers = split(lines[0]);
  return lines.slice(1).map((line) => Object.fromEntries(split(line).map((cell, index) => [headers[index], cell ?? ""])));
};
const readImport = async (path) => {
  const text = await readFile(path, "utf8");
  const parsed = path.toLowerCase().endsWith(".csv") ? csvRows(text) : JSON.parse(text);
  const rows = Array.isArray(parsed) ? parsed : parsed.rows ?? parsed.nodes ?? [];
  return { rows, text };
};
const validateRow = (row, index) => {
  const errors = [];
  const text = JSON.stringify(row);
  if (prohibited.test(text)) errors.push("prohibited formula/material field");
  for (const key of ["id", "label_en", "label_zh", "source_id"]) if (!row[key]) errors.push(`missing ${key}`);
  if (row.synthetic !== undefined && row.synthetic !== true && row.synthetic !== "true" && row.synthetic !== 1 && row.synthetic !== "1") errors.push("only synthetic rows may be imported");
  if (row.visibility && row.visibility !== "public" && row.visibility !== "private") errors.push("visibility must be public or private");
  return errors.map((message) => `row ${index + 1}: ${message}`);
};
const normalize = (row) => ({
  id: row.id, label_en: row.label_en, label_zh: row.label_zh, category_en: row.category_en ?? "Unclassified", category_zh: row.category_zh ?? "未分类",
  description_en: row.description_en ?? "Synthetic educational class.", description_zh: row.description_zh ?? "合成教育分类。", roles_json: json(parseJson(row.roles_json ?? row.roles)), intents_json: json(parseJson(row.intents_json ?? row.intents)), evidence_ids_json: json(parseJson(row.evidence_ids_json ?? row.evidenceIds)), synthetic: row.synthetic === true || row.synthetic === "true" || row.synthetic === 1 || row.synthetic === "1" ? 1 : 0, visibility: row.visibility ?? "private", source_id: row.source_id, curator: row.curator ?? "import-review-required", reviewed_at: row.reviewed_at ?? "unreviewed",
});
const insertNode = (db, row) => db.prepare(`INSERT INTO nodes (id,label_en,label_zh,category_en,category_zh,description_en,description_zh,roles_json,intents_json,evidence_ids_json,synthetic,visibility,source_id,curator,reviewed_at) VALUES (:id,:label_en,:label_zh,:category_en,:category_zh,:description_en,:description_zh,:roles_json,:intents_json,:evidence_ids_json,:synthetic,:visibility,:source_id,:curator,:reviewed_at) ON CONFLICT(id) DO UPDATE SET label_en=excluded.label_en,label_zh=excluded.label_zh,category_en=excluded.category_en,category_zh=excluded.category_zh,description_en=excluded.description_en,description_zh=excluded.description_zh,roles_json=excluded.roles_json,intents_json=excluded.intents_json,evidence_ids_json=excluded.evidence_ids_json,synthetic=excluded.synthetic,visibility=excluded.visibility,source_id=excluded.source_id,curator=excluded.curator,reviewed_at=excluded.reviewed_at`).run(row);

const db = await open();
if (command === "init") { console.log(`Initialized ${dbPath}`); db.close(); process.exit(0); }
if (command === "stats") { for (const table of ["sources", "nodes", "relations", "effects", "import_runs"]) console.log(`${table}: ${db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count}`); db.close(); process.exit(0); }
if (command === "seed") {
  const catalog = JSON.parse(await readFile(resolve(root, "src/data/catalog.json"), "utf8"));
  db.exec("BEGIN");
  try {
    for (const source of catalog.evidence) db.prepare("INSERT OR REPLACE INTO sources (id,title,organization,uri,license,evidence_code,note_en,note_zh) VALUES (?,?,?,?,?,?,?,?)").run(source.id, source.title, source.organization, source.uri, source.license, source.evidenceCode, source.note.en, source.note.zh);
    for (const node of catalog.nodes) insertNode(db, { id: node.id, label_en: node.label.en, label_zh: node.label.zh, category_en: node.category.en, category_zh: node.category.zh, description_en: node.description.en, description_zh: node.description.zh, roles_json: json(node.roles), intents_json: json(node.intents), evidence_ids_json: json(node.evidenceIds), synthetic: 1, visibility: "public", source_id: node.evidenceIds[0] ?? catalog.evidence[0]?.id, curator: "synthetic-seed", reviewed_at: "demo-only" });
    for (const relation of catalog.relations) db.prepare("INSERT OR REPLACE INTO relations (id,left_id,right_id,kind,hard_block,strength,reason_en,reason_zh,action_en,action_zh,conditions_json,evidence_ids_json,rule_version,last_reviewed,visibility) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").run(relation.id, relation.left, relation.right, relation.kind, relation.hardBlock ? 1 : 0, relation.strength, relation.reason.en, relation.reason.zh, relation.action.en, relation.action.zh, json(relation.conditions), json(relation.evidenceIds), relation.ruleVersion, relation.lastReviewed, "public");
    for (const effect of catalog.effects) db.prepare("INSERT OR REPLACE INTO effects (id,requires_json,title_en,title_zh,explanation_en,explanation_zh,evidence_ids_json,strength,visibility) VALUES (?,?,?,?,?,?,?,?,?)").run(effect.id, json(effect.requires), effect.title.en, effect.title.zh, effect.explanation.en, effect.explanation.zh, json(effect.evidenceIds), effect.strength, "public");
    db.exec("COMMIT");
  } catch (error) { db.exec("ROLLBACK"); throw error; }
  console.log(`Seeded ${catalog.nodes.length} nodes, ${catalog.relations.length} relations, ${catalog.effects.length} effects`); db.close(); process.exit(0);
}
if (command === "import") {
  if (!inputPath) throw new Error("Import requires --file path.json or path.csv");
  const { rows, text } = await readImport(resolve(root, inputPath));
  const errors = rows.flatMap(validateRow);
  console.log(JSON.stringify({ mode, file: inputPath, rows: rows.length, accepted: rows.length - errors.length, errors }, null, 2));
  if (errors.length || mode === "dry-run") { db.close(); process.exit(errors.length ? 1 : 0); }
  const hash = createHash("sha256").update(text).digest("hex");
  db.exec("BEGIN");
  try { for (const row of rows) insertNode(db, normalize(row)); db.prepare("INSERT INTO import_runs (file_name,file_sha256,mode,row_count,rejected_count) VALUES (?,?,?,?,?)").run(inputPath, hash, mode, rows.length, 0); db.exec("COMMIT"); } catch (error) { db.exec("ROLLBACK"); throw error; }
  db.close(); process.exit(0);
}
if (command === "export") {
  if (!outputPath) throw new Error("Export requires --out path.json");
  const nodes = db.prepare("SELECT * FROM nodes WHERE visibility = 'public' ORDER BY id").all().map((row) => ({ id: row.id, label: { en: row.label_en, zh: row.label_zh }, category: { en: row.category_en, zh: row.category_zh }, description: { en: row.description_en, zh: row.description_zh }, roles: JSON.parse(row.roles_json), intents: JSON.parse(row.intents_json), evidenceIds: JSON.parse(row.evidence_ids_json), synthetic: Boolean(row.synthetic) }));
  const relations = db.prepare("SELECT * FROM relations WHERE visibility = 'public' ORDER BY id").all().map((row) => ({ id: row.id, left: row.left_id, right: row.right_id, kind: row.kind, hardBlock: Boolean(row.hard_block), strength: row.strength, reason: { en: row.reason_en, zh: row.reason_zh }, action: { en: row.action_en, zh: row.action_zh }, conditions: JSON.parse(row.conditions_json), evidenceIds: JSON.parse(row.evidence_ids_json), ruleVersion: row.rule_version, lastReviewed: row.last_reviewed }));
  const effects = db.prepare("SELECT * FROM effects WHERE visibility = 'public' ORDER BY id").all().map((row) => ({ id: row.id, requires: JSON.parse(row.requires_json), title: { en: row.title_en, zh: row.title_zh }, explanation: { en: row.explanation_en, zh: row.explanation_zh }, evidenceIds: JSON.parse(row.evidence_ids_json), strength: row.strength }));
  const evidence = db.prepare("SELECT * FROM sources ORDER BY id").all().map((row) => ({ id: row.id, title: row.title, organization: row.organization, uri: row.uri, license: row.license, evidenceCode: row.evidence_code, note: { en: row.note_en, zh: row.note_zh } }));
  await mkdir(dirname(resolve(root, outputPath)), { recursive: true });
  const result = { schemaVersion: 1, release: "db-export", dataMode: "synthetic-educational", nodes, relations, effects, evidence };
  await import("node:fs/promises").then(({ writeFile }) => writeFile(resolve(root, outputPath), `${JSON.stringify(result, null, 2)}\n`));
  console.log(`Exported ${nodes.length} public nodes to ${outputPath}`); db.close(); process.exit(0);
}
throw new Error(`Unknown command: ${command}`);
