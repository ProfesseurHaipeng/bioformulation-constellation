import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const catalogPath = new URL("../src/data/catalog.json", import.meta.url);
const schemaPath = new URL("../schema/knowledge.schema.json", import.meta.url);
const catalog = JSON.parse(await readFile(catalogPath, "utf8"));
const schema = JSON.parse(await readFile(schemaPath, "utf8"));
const errors = [];

const ajv = new Ajv2020({ allErrors: true, strict: true });
const validateSchema = ajv.compile(schema);
if (!validateSchema(catalog)) {
  for (const error of validateSchema.errors ?? []) {
    errors.push(`schema ${error.instancePath || "/"}: ${error.message}`);
  }
}

const add = (message) => errors.push(message);
const unique = (items, label) => {
  const seen = new Set();
  for (const item of items) {
    if (seen.has(item.id)) add(`duplicate ${label} id: ${item.id}`);
    seen.add(item.id);
  }
  return seen;
};
const localised = (value, path) => {
  if (!value || typeof value.en !== "string" || !value.en.trim()) add(`${path}.en is required`);
  if (!value || typeof value.zh !== "string" || !value.zh.trim()) add(`${path}.zh is required`);
};

if (catalog.schemaVersion !== 1) add("schemaVersion must be 1");
if (catalog.dataMode !== "synthetic-educational") add("v0.1 must remain synthetic-educational");
if (!Array.isArray(catalog.nodes) || catalog.nodes.length < 2) add("at least two nodes are required");
if (!Array.isArray(catalog.relations)) add("relations must be an array");
if (!Array.isArray(catalog.effects)) add("effects must be an array");
if (!Array.isArray(catalog.evidence)) add("evidence must be an array");

const nodeIds = unique(catalog.nodes ?? [], "node");
const relationIds = unique(catalog.relations ?? [], "relation");
const effectIds = unique(catalog.effects ?? [], "effect");
const evidenceIds = unique(catalog.evidence ?? [], "evidence");
void relationIds;
void effectIds;

const prohibitedKeys = new Set([
  "percentage",
  "amount",
  "dosage",
  "concentration",
  "parts",
  "recipe",
  "manufacturingSteps",
]);
const prohibitedKeyPattern = /(?:formula|recipe|ratio|percentage|dosage|concentration|amount|quantity|manufacturing|processSteps)/i;
const inspectKeys = (value, path = "catalog") => {
  if (Array.isArray(value)) return value.forEach((item, index) => inspectKeys(item, `${path}[${index}]`));
  if (!value || typeof value !== "object") return;
  for (const [key, child] of Object.entries(value)) {
    if (prohibitedKeys.has(key) || prohibitedKeyPattern.test(key)) {
      add(`${path}.${key} is prohibited from the public knowledge model`);
    }
    inspectKeys(child, `${path}.${key}`);
  }
};
inspectKeys(catalog);

for (const [index, node] of (catalog.nodes ?? []).entries()) {
  const path = `nodes[${index}]`;
  localised(node.label, `${path}.label`);
  localised(node.category, `${path}.category`);
  localised(node.description, `${path}.description`);
  if (node.synthetic !== true) add(`${path} must remain synthetic in v0.1`);
  if (!Array.isArray(node.roles) || node.roles.length === 0) add(`${path}.roles is required`);
  if (!Array.isArray(node.intents) || node.intents.length === 0) add(`${path}.intents is required`);
  if (!Array.isArray(node.evidenceIds) || node.evidenceIds.length === 0) add(`${path}.evidenceIds is required`);
  for (const evidenceId of node.evidenceIds ?? []) {
    if (!evidenceIds.has(evidenceId)) add(`${path} references missing evidence ${evidenceId}`);
  }
}

const pairs = new Set();
for (const [index, relation] of (catalog.relations ?? []).entries()) {
  const path = `relations[${index}]`;
  if (!nodeIds.has(relation.left)) add(`${path}.left is unknown: ${relation.left}`);
  if (!nodeIds.has(relation.right)) add(`${path}.right is unknown: ${relation.right}`);
  if (relation.left === relation.right) add(`${path} cannot be a self relation`);
  const pair = [relation.left, relation.right].sort().join("::");
  if (pairs.has(pair)) add(`${path} duplicates pair ${pair}`);
  pairs.add(pair);
  if (!["explore", "conditional", "conflict"].includes(relation.kind)) add(`${path}.kind is invalid`);
  if (relation.hardBlock && relation.kind !== "conflict") add(`${path}.hardBlock requires conflict kind`);
  if (relation.strength !== "synthetic") add(`${path} must remain synthetic in v0.1`);
  if (!Array.isArray(relation.evidenceIds) || relation.evidenceIds.length === 0) add(`${path}.evidenceIds is required`);
  localised(relation.reason, `${path}.reason`);
  localised(relation.action, `${path}.action`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(relation.lastReviewed ?? "")) add(`${path}.lastReviewed must be YYYY-MM-DD`);
  for (const evidenceId of relation.evidenceIds ?? []) {
    if (!evidenceIds.has(evidenceId)) add(`${path} references missing evidence ${evidenceId}`);
  }
}

for (const [index, effect] of (catalog.effects ?? []).entries()) {
  const path = `effects[${index}]`;
  if (!Array.isArray(effect.requires) || effect.requires.length < 2) add(`${path}.requires needs at least two nodes`);
  for (const nodeId of effect.requires ?? []) {
    if (!nodeIds.has(nodeId)) add(`${path} references missing node ${nodeId}`);
  }
  if (effect.strength !== "synthetic") add(`${path} must remain synthetic in v0.1`);
  localised(effect.title, `${path}.title`);
  localised(effect.explanation, `${path}.explanation`);
  if (!Array.isArray(effect.evidenceIds) || effect.evidenceIds.length === 0) add(`${path}.evidenceIds is required`);
  for (const evidenceId of effect.evidenceIds ?? []) {
    if (!evidenceIds.has(evidenceId)) add(`${path} references missing evidence ${evidenceId}`);
  }
}

for (const [index, evidence] of (catalog.evidence ?? []).entries()) {
  const path = `evidence[${index}]`;
  if (!evidence.uri || !evidence.license || !evidence.evidenceCode) add(`${path} needs uri, license, and evidenceCode`);
  localised(evidence.note, `${path}.note`);
}

if (errors.length) {
  console.error(`Knowledge validation failed (${errors.length}):\n${errors.map((item) => `- ${item}`).join("\n")}`);
  process.exit(1);
}

console.log(`Knowledge validation passed: ${catalog.nodes.length} synthetic nodes, ${catalog.relations.length} relations, ${catalog.effects.length} effect rules (${root}).`);
