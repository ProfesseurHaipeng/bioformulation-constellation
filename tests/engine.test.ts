import { describe, expect, it } from "vitest";
import catalogData from "../src/data/catalog.json";
import {
  attemptNodeSelection,
  buildInsightReport,
  buildRelationIndex,
  classifyNodes,
  getRelation,
} from "../src/domain/engine";
import type { KnowledgeCatalog } from "../src/domain/types";

const catalog = catalogData as KnowledgeCatalog;

const states = (selected: string[]): Record<string, string> =>
  Object.fromEntries(
    classifyNodes(catalog, selected).map((item) => [item.node.id, item.state]),
  );

describe("constellation engine", () => {
  it("starts with every node available", () => {
    expect(new Set(Object.values(states([])))).toEqual(new Set(["available"]));
  });

  it("moves declared exploration candidates inward", () => {
    const result = states(["BASE-A"]);
    expect(result["MOIST-B"]).toBe("explore");
    expect(result["TEXT-C"]).toBe("explore");
    expect(result["INTERFACE-N"]).toBe("explore");
  });

  it("marks condition-dependent nodes separately", () => {
    const result = states(["BASE-A"]);
    expect(result["BIO-L"]).toBe("conditional");
    expect(result["OIL-M"]).toBe("conditional");
  });

  it("never upgrades an unknown relationship to exploration", () => {
    expect(states(["MOIST-B"])["PRES-H"]).toBe("unknown");
  });

  it("pushes potential conflicts to the blocked perimeter", () => {
    const result = states(["OX-I"]);
    expect(result["RED-J"]).toBe("blocked");
    expect(result["BIO-L"]).toBe("review");
  });

  it("does not add a blocked node", () => {
    const attempt = attemptNodeSelection(catalog, ["OX-I"], "RED-J");
    expect(attempt.accepted).toBe(false);
    expect(attempt.selectedIds).toEqual(["OX-I"]);
    expect(attempt.explanations[0]?.relationId).toBe("REL-005");
    expect(attempt.requiresReview).toBe(false);
  });

  it("requires an explicit review override for a soft conflict", () => {
    const first = attemptNodeSelection(catalog, ["OX-I"], "BIO-L");
    expect(first.accepted).toBe(false);
    expect(first.requiresReview).toBe(true);
    expect(first.selectedIds).toEqual(["OX-I"]);

    const reviewed = attemptNodeSelection(
      catalog,
      ["OX-I"],
      "BIO-L",
      { allowReview: true },
    );
    expect(reviewed.accepted).toBe(true);
    expect(reviewed.requiresReview).toBe(false);
    expect(reviewed.selectedIds).toEqual(["BIO-L", "OX-I"]);
  });

  it("adds a non-blocked node deterministically", () => {
    const attempt = attemptNodeSelection(catalog, ["BASE-A"], "MOIST-B");
    expect(attempt.accepted).toBe(true);
    expect(attempt.selectedIds).toEqual(["BASE-A", "MOIST-B"]);
  });

  it("removes an already selected node", () => {
    const attempt = attemptNodeSelection(
      catalog,
      ["BASE-A", "MOIST-B"],
      "BASE-A",
    );
    expect(attempt.accepted).toBe(true);
    expect(attempt.selectedIds).toEqual(["MOIST-B"]);
  });

  it("throws for a nonexistent node", () => {
    expect(() => attemptNodeSelection(catalog, [], "NOPE")).toThrow(
      "Unknown node: NOPE",
    );
  });

  it("looks up symmetric pair relations", () => {
    const index = buildRelationIndex(catalog);
    expect(getRelation(index, "BASE-A", "MOIST-B")?.id).toBe("REL-001");
    expect(getRelation(index, "MOIST-B", "BASE-A")?.id).toBe("REL-001");
  });

  it("is selection-order independent", () => {
    const first = attemptNodeSelection(catalog, ["BASE-A"], "OIL-M", {
      allowReview: true,
    });
    const second = attemptNodeSelection(catalog, ["OIL-M"], "BASE-A", {
      allowReview: true,
    });
    expect(first.selectedIds).toEqual(second.selectedIds);
    expect(states(first.selectedIds)).toEqual(states(second.selectedIds));
    expect(buildInsightReport(catalog, first.selectedIds)).toEqual(
      buildInsightReport(catalog, second.selectedIds),
    );
  });

  it("matches only fully satisfied effect rules", () => {
    expect(buildInsightReport(catalog, ["BASE-A"]).matchedEffects).toHaveLength(0);
    expect(
      buildInsightReport(catalog, ["BASE-A", "MOIST-B"]).matchedEffects.map(
        (effect) => effect.id,
      ),
    ).toEqual(["EFF-001"]);
  });

  it("does not emit an effect while its pair remains conditional", () => {
    const report = buildInsightReport(catalog, ["BASE-A", "BIO-L"]);
    expect(report.conditions.map((relation) => relation.id)).toContain("REL-008");
    expect(report.matchedEffects.map((effect) => effect.id)).not.toContain(
      "EFF-004",
    );
  });

  it("requires explicit review for conditional and unknown nodes", () => {
    const conditional = attemptNodeSelection(catalog, ["BASE-A"], "BIO-L");
    expect(conditional.accepted).toBe(false);
    expect(conditional.requiresReview).toBe(true);
    expect(conditional.state).toBe("conditional");

    const unknown = attemptNodeSelection(catalog, ["MOIST-B"], "PRES-H");
    expect(unknown.accepted).toBe(false);
    expect(unknown.requiresReview).toBe(true);
    expect(unknown.state).toBe("unknown");
  });

  it("does not let one explore edge hide another selected node's unknown edge", () => {
    const classified = classifyNodes(catalog, ["BASE-A", "PRES-H"]);
    const humectant = classified.find((item) => item.node.id === "MOIST-B");
    expect(humectant?.state).toBe("unknown");
    expect(humectant?.explanations.map((item) => item.selectedNodeId)).toContain(
      "PRES-H",
    );

    const attempt = attemptNodeSelection(
      catalog,
      ["BASE-A", "PRES-H"],
      "MOIST-B",
    );
    expect(attempt.accepted).toBe(false);
    expect(attempt.requiresReview).toBe(true);

    const report = buildInsightReport(catalog, [
      "BASE-A",
      "PRES-H",
      "MOIST-B",
    ]);
    expect(report.unknownPairs.length).toBeGreaterThan(0);
    expect(report.matchedEffects).toHaveLength(0);
  });

  it("preserves condition explanations alongside a soft conflict", () => {
    const bio = classifyNodes(catalog, ["BASE-A", "OX-I"]).find(
      (item) => item.node.id === "BIO-L",
    );
    expect(bio?.state).toBe("review");
    expect(new Set(bio?.explanations.map((item) => item.kind))).toEqual(
      new Set(["conflict", "conditional"]),
    );
  });

  it("reports internal conflicts for an externally supplied invalid selection", () => {
    const report = buildInsightReport(catalog, ["OX-I", "RED-J"]);
    expect(report.conflicts.map((relation) => relation.id)).toEqual(["REL-005"]);
    expect(report.conclusionAllowed).toBe(false);
  });

  it("reports unknown pairs explicitly", () => {
    const report = buildInsightReport(catalog, ["MOIST-B", "PRES-H"]);
    expect(report.unknownPairs).toEqual([{ left: "MOIST-B", right: "PRES-H" }]);
  });

  it("adds preservation and biological verification prompts only when relevant", () => {
    const base = buildInsightReport(catalog, ["BASE-A", "MOIST-B"]);
    const sensitive = buildInsightReport(catalog, ["BIO-L", "PRES-H"]);
    expect(base.nextChecks).toHaveLength(2);
    expect(sensitive.nextChecks).toHaveLength(4);
  });

  it("never emits ratios, recipes, or an affirmative conclusion", () => {
    const serialized = JSON.stringify(
      buildInsightReport(catalog, ["BASE-A", "MOIST-B", "TEXT-C"]),
    ).toLowerCase();
    expect(serialized).not.toMatch(/percentage|dosage|recipe|manufacturing steps/);
    expect(serialized).toContain('"conclusionallowed":false');
  });
});
