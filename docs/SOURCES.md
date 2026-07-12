# Source and provenance policy

There is no authoritative open database that supplies a context-complete universal ingredient compatibility table. Identity, function, hazard, regulation, and formulation interaction are different evidence layers.

Version 0.1 mirrors **no external database**. Its only executable assertions are synthetic and identified as `SYN-001`.

## Preferred future structured sources

- [ChEBI](https://www.ebi.ac.uk/chebi/about/) for stable chemical identifiers, classes, roles, and cross-references. ChEBI data is CC BY 4.0 and requires attribution.
- [Evidence & Conclusion Ontology](https://evidenceontology.org/about_eco/) for evidence-method vocabulary. ECO is released under CC0 1.0.
- [EPA Safer Chemical Ingredients List](https://www.epa.gov/saferchoice/safer-ingredients) for selected functional-use and Safer Choice records, with dataset-level licence verification and no implication of product endorsement.
- [EUR-Lex Regulation (EC) No 1223/2009](https://eur-lex.europa.eu/eli/reg/2009/1223/oj/eng) for European cosmetics legal restrictions and annex identifiers, subject to the [EUR-Lex legal notice](https://eur-lex.europa.eu/content/legal-notice/legal-notice.html?locale=en).
- [FDA prohibited and restricted ingredients](https://www.fda.gov/cosmetics/cosmetics-laws-regulations/prohibited-restricted-ingredients-cosmetics) for curated US regulatory flags and intended-use context.

## Record-level licence filtering required

- [PubChem downloads](https://pubchem.ncbi.nlm.nih.gov/docs/downloads): PubChem aggregates multiple contributors, so each imported field must retain contributor and licence provenance.
- [PMC Open Access Subset](https://pmc.ncbi.nlm.nih.gov/tools/openftlist/): article licences vary; only explicitly compatible records may be processed.
- [Crossref metadata](https://www.crossref.org/documentation/retrieve-metadata/): use citation and retraction metadata, not copied copyrighted abstracts.

## Link-out only

- [CosIng](https://single-market-economy.ec.europa.eu/sectors/cosmetics/cosmetic-ingredient-database_en): useful for name/function discovery, but non-binding and not proof of approval.
- [OECD eChemPortal](https://www.oecd.org/en/data/tools/echemportal-global-portal-to-information-on-chemical-substances.html): preserve the participating source and ownership for every record.
- [ECHA](https://www.echa.europa.eu/legal-notice): do not scrape or reproduce substantial database portions; link to specific source records under applicable terms.

## Claim boundary

A functional role is not proof of finished-product performance. Regulatory permission is not compatibility evidence. Co-occurrence on labels is not compatibility evidence. Absence of a conflict report is not safety evidence.
