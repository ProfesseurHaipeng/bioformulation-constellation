PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS sources (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  organization TEXT NOT NULL,
  uri TEXT NOT NULL,
  license TEXT NOT NULL,
  evidence_code TEXT NOT NULL,
  note_en TEXT NOT NULL,
  note_zh TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS nodes (
  id TEXT PRIMARY KEY,
  label_en TEXT NOT NULL,
  label_zh TEXT NOT NULL,
  category_en TEXT NOT NULL,
  category_zh TEXT NOT NULL,
  description_en TEXT NOT NULL,
  description_zh TEXT NOT NULL,
  roles_json TEXT NOT NULL,
  intents_json TEXT NOT NULL,
  evidence_ids_json TEXT NOT NULL,
  synthetic INTEGER NOT NULL CHECK (synthetic IN (0, 1)),
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'public')),
  source_id TEXT NOT NULL REFERENCES sources(id),
  curator TEXT NOT NULL,
  reviewed_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS relations (
  id TEXT PRIMARY KEY,
  left_id TEXT NOT NULL REFERENCES nodes(id),
  right_id TEXT NOT NULL REFERENCES nodes(id),
  kind TEXT NOT NULL CHECK (kind IN ('explore', 'conditional', 'conflict')),
  hard_block INTEGER NOT NULL CHECK (hard_block IN (0, 1)),
  strength TEXT NOT NULL CHECK (strength IN ('synthetic', 'curator-reviewed')),
  reason_en TEXT NOT NULL,
  reason_zh TEXT NOT NULL,
  action_en TEXT NOT NULL,
  action_zh TEXT NOT NULL,
  conditions_json TEXT NOT NULL,
  evidence_ids_json TEXT NOT NULL,
  rule_version TEXT NOT NULL,
  last_reviewed TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'public')),
  UNIQUE (left_id, right_id)
);

CREATE TABLE IF NOT EXISTS effects (
  id TEXT PRIMARY KEY,
  requires_json TEXT NOT NULL,
  title_en TEXT NOT NULL,
  title_zh TEXT NOT NULL,
  explanation_en TEXT NOT NULL,
  explanation_zh TEXT NOT NULL,
  evidence_ids_json TEXT NOT NULL,
  strength TEXT NOT NULL CHECK (strength IN ('synthetic', 'curator-reviewed')),
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'public'))
);

CREATE TABLE IF NOT EXISTS import_runs (
  id INTEGER PRIMARY KEY,
  file_name TEXT NOT NULL,
  file_sha256 TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('dry-run', 'commit')),
  row_count INTEGER NOT NULL,
  rejected_count INTEGER NOT NULL,
  imported_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
