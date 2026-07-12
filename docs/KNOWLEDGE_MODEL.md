# Knowledge model

## Principle

The project stores evidence-bearing assertions, not bare compatibility booleans. Missing evidence resolves to `unknown`, never to compatible.

The v0.1 catalog is deliberately `synthetic-educational`. It tests the interaction contract without publishing a usable product formula or pretending that class-level rules are universal scientific facts.

## Node

A node represents a functional or environmental placeholder:

- stable ID;
- bilingual label, category, and description;
- declared roles and functional intents;
- evidence IDs;
- explicit synthetic flag.

Nodes contain no ratios, quantities, grades, suppliers, trade names, or manufacturing instructions.

## Relation assertion

Each relation is symmetric in v0.1 and contains:

- two node IDs;
- `explore`, `conditional`, or `conflict` state;
- evidence strength;
- explanatory reason and next action;
- conditions;
- evidence IDs;
- rule version and review date;
- an explicit hard-block flag.

The deterministic priority is:

```text
selected > hard conflict > soft-conflict review > conditional > unknown > explore
```

Unknown is a first-class outcome. A recommendation score can never override a conflict.

Classification considers the candidate against every selected node. One positive edge cannot hide a missing, conditional, or conflict edge. Effect hypotheses are suppressed whenever any selected pair remains unknown, conditional, or conflicting.

A soft conflict, missing condition, or unknown relation is not directly added. The first activation opens its explanation; a separate review-only action is required to add it as unresolved. A hard conflict never enters the selection.

## Effect hypothesis

An effect rule is matched only when all required node IDs are selected. Its output is phrased as a hypothesis or planning question, not a guaranteed product effect.

## Visual placement

The domain engine assigns states without coordinates. A separate deterministic layout maps states to stable rings and side boundaries, resolves card collisions, and routes repelled nodes around the protected center. Changing animation, screen size, drag position, or frame timing cannot alter a scientific classification.

## Future curated assertion

Before the catalog can move from synthetic to curated data, every real assertion must add condition-complete provenance such as:

```text
assertion ID
subject and object stable IDs
predicate
medium or phase
pH and temperature context
material grade or form
intended use and jurisdiction where relevant
source URI and record ID or DOI
ECO evidence-method code
licence
curator and review state
validity and review dates
experimental verification action
```

Pairwise rules are insufficient for some systems. The roadmap therefore includes interaction sets/hyperedges before any real compatibility corpus is accepted.
