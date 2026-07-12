# BioFormulation Constellation

**An evidence-aware, non-generative knowledge navigator for bio/formulation learning.**

[![CI](https://github.com/ProfesseurHaipeng/bioformulation-constellation/actions/workflows/ci.yml/badge.svg)](https://github.com/ProfesseurHaipeng/bioformulation-constellation/actions/workflows/ci.yml)
[![Pages](https://github.com/ProfesseurHaipeng/bioformulation-constellation/actions/workflows/pages.yml/badge.svg)](https://github.com/ProfesseurHaipeng/bioformulation-constellation/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-1f6f4a.svg)](LICENSE)

**[Open the live constellation](https://professeurhaipeng.github.io/bioformulation-constellation/)**

Select a synthetic functional role and watch the knowledge map reorganize:

- declared candidates move toward the center;
- condition-dependent nodes enter a caution orbit;
- soft conflicts are pushed to a review orbit and require an explicit review-only step;
- demo hard conflicts are pushed to the perimeter and cannot be added;
- unknown and condition-dependent relationships require an explicit pending-review step;
- the insight view explains functional-role hypotheses, missing context, evidence records, and what to verify next.

The graph is deterministic. Particle motion communicates rule state; it never decides compatibility.

> Version 0.1 contains synthetic educational classes and assertions only. It is a software and knowledge-schema demonstration—not a usable formula, ingredient recommendation, safety assessment, stability prediction, efficacy claim, or regulatory decision.

## Why this is different

This project does **not** ask an AI model to invent a formula. It makes a curated knowledge model inspectable:

```text
selected roles
      ↓
versioned relation rules
      ↓
explore · needs context · potential conflict · unknown
      ↓
evidence-linked explanation and verification questions
```

Absence of a conflict record never becomes “compatible.” A positive edge means “candidate to explore under declared conditions,” not “safe” or “proven.”

Every candidate is checked against every selected node. One positive edge cannot hide an unknown, conditional, or conflicting relationship, and effect hypotheses stay suppressed while any selected pair is unresolved.

## What ships in v0.1

- Interactive radial constellation with deterministic “explosion” transitions.
- Soft-conflict, condition-pending, and evidence-unknown nodes require explicit review before they can enter the selection.
- Demo hard-conflict nodes move to an explainable, non-selectable perimeter.
- English and Chinese interface.
- Keyboard navigation, equivalent list view, live announcements, and reduced-motion support.
- Synthetic knowledge catalog with nodes, relations, effect hypotheses, and evidence IDs.
- Versioned JSON Schema for future contributions.
- Unit tests for order independence, conflict blocking, unknown preservation, effects, and mobile layout.
- Offline static runtime: no API, telemetry, persistence, uploads, or user formula input.

## Local use

Requirements: Node.js 22.12 or newer.

```bash
npm ci
npm run dev
```

Run the complete validation suite:

```bash
npm run check
```

## Database and import workflow

The repository now includes a local SQLite knowledge store for larger, reviewable catalogs. It is deliberately local: GitHub Pages receives only a reviewed, synthetic public snapshot, and browser imports are preview-only in memory.

```bash
npm run db:init -- --db .local/knowledge.sqlite
npm run db:seed -- --db .local/knowledge.sqlite
npm run db:import -- --db .local/knowledge.sqlite --file examples/imports/synthetic-nodes.csv --mode dry-run
npm run db:import -- --db .local/knowledge.sqlite --file examples/imports/synthetic-nodes.csv --mode commit
npm run db:stats -- --db .local/knowledge.sqlite
```

Imports are rejected when they contain formula, quantity, ratio, CAS/INCI, supplier, or other material-identity fields. Every committed run records a checksum and row counts. Use the page's import control to preview JSON/CSV before deciding what to curate locally; no file is uploaded or persisted by the site.

## Knowledge contribution boundary

Real assertions are intentionally **not** part of v0.1. A future reviewed assertion must include:

- material identity and stable identifier;
- explicit medium/phase, pH, temperature, material grade or form, intended use, and relevant range conditions;
- source URI and record identifier or DOI;
- evidence-method code, licence, curator, review state, and review date;
- uncertainty and an experimental verification action.

See [Knowledge model](docs/KNOWLEDGE_MODEL.md), [source policy](docs/SOURCES.md), [safety boundary](docs/SAFETY_BOUNDARY.md), and [contributing guide](CONTRIBUTING.md).

## Project structure

```text
src/data/catalog.json       synthetic bilingual knowledge catalog
src/domain/engine.ts        deterministic classification and insight logic
src/domain/layout.ts        stable visual placement only
src/main.ts                 accessible interactive application
schema/knowledge.schema.json
tests/
scripts/
docs/
```

## Security and privacy

The shipped site has no data-entry field, external request, analytics, storage, account, or backend. Do not add real formulas, trade secrets, customer data, credentials, regulated records, or proprietary R&D evidence to public issues or pull requests. See [SECURITY.md](SECURITY.md).

## Licence

Software and the bundled synthetic demo catalog are licensed under [MIT](LICENSE). External source links remain under their publishers' terms; no external database is mirrored in v0.1.

---

## 中文说明

BioFormulation Constellation（生物配方星图）是一个**可解释、非生成式**的知识导航器。

选择一个合成功能角色后：

- 有已声明正向关系的节点会向中心聚拢；
- 缺少适用条件的节点进入警示轨道；
- 软冲突节点会进入待审轨道，只有经过明确复核才能作为待审项加入；
- 演示硬冲突节点会被推到外围，无法加入，但仍可查看原因；
- 条件不足和证据未知的关系必须经过明确的待补复核；
- 组合见解只说明功能角色、假设、缺失条件和验证问题。

粒子运动只负责表达状态，不参与科学判断。系统不会输出比例、完整配方、生产步骤，也不会宣称安全、稳定、有效或合规。

v0.1 仅包含合成教育节点和演示规则，不包含海鹏的真实配方、私人研发资料或原始科研数据。后续真实知识必须通过有来源、有许可、有条件、有审核记录的 Pull Request 加入。
