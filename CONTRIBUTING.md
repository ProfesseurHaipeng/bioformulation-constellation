# Contributing

Contributions to the interaction engine, accessibility, tests, translations, documentation, and synthetic catalog are welcome.

## Before opening a pull request

```bash
npm ci
npm run check
```

## Public-data rule

Never submit a real formula, ratio, quantity, process sequence, supplier-confidential document, trade secret, customer data, private laboratory record, credential, or unpublished result.

Version 0.1 accepts synthetic assertions only. A future curated-data policy must be merged before any real assertion is accepted.

## Future real assertion checklist

A real assertion will require all of the following:

- stable subject and object identifiers;
- explicit conditions, including relevant medium/phase, pH, temperature, material grade/form, intended use, and ranges;
- source URI and record identifier or DOI;
- evidence-method code;
- record-level licence;
- curator, review state, and review date;
- uncertainty statement and verification action;
- wording that does not imply safety, approval, or guaranteed performance.

Unknown remains unknown. Do not add a positive edge merely because no conflict was found.

## Pull-request expectations

- Keep one concern per pull request.
- Explain the user-visible or knowledge-model impact.
- Add or update tests for deterministic behavior.
- Preserve keyboard access, focus behavior, the equivalent list view, and reduced-motion support.
- Do not add telemetry, persistence, runtime network access, or data-entry fields without a separate threat-model review.
