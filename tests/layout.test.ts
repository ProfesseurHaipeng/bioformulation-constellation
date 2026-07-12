import { describe, expect, it } from "vitest";
import catalogData from "../src/data/catalog.json";
import { classifyNodes } from "../src/domain/engine";
import { buildArcPath, layoutConstellation } from "../src/domain/layout";
import type { KnowledgeCatalog } from "../src/domain/types";

const catalog = catalogData as KnowledgeCatalog;

function expectNoCardCollisions(
  positions: Map<string, { x: number; y: number }>,
  nodeWidth = 124,
  nodeHeight = 92,
): void {
  const entries = [...positions];
  for (let leftIndex = 0; leftIndex < entries.length; leftIndex += 1) {
    const left = entries[leftIndex];
    if (!left) continue;
    for (
      let rightIndex = leftIndex + 1;
      rightIndex < entries.length;
      rightIndex += 1
    ) {
      const right = entries[rightIndex];
      if (!right) continue;
      const overlapX = Math.abs(left[1].x - right[1].x) < nodeWidth;
      const overlapY = Math.abs(left[1].y - right[1].y) < nodeHeight;
      expect(overlapX && overlapY, `${left[0]} overlaps ${right[0]}`).toBe(false);
    }
  }
}

function firstCollision(
  positions: Map<string, { x: number; y: number }>,
  nodeWidth: number,
  nodeHeight: number,
): string | undefined {
  const entries = [...positions];
  for (let leftIndex = 0; leftIndex < entries.length; leftIndex += 1) {
    const left = entries[leftIndex];
    if (!left) continue;
    for (
      let rightIndex = leftIndex + 1;
      rightIndex < entries.length;
      rightIndex += 1
    ) {
      const right = entries[rightIndex];
      if (!right) continue;
      if (
        Math.abs(left[1].x - right[1].x) < nodeWidth &&
        Math.abs(left[1].y - right[1].y) < nodeHeight
      ) {
        return `${left[0]} overlaps ${right[0]}`;
      }
    }
  }
  return undefined;
}

function distanceToSegment(
  point: { x: number; y: number },
  start: { x: number; y: number },
  end: { x: number; y: number },
): number {
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  const denominator = deltaX * deltaX + deltaY * deltaY;
  const projection = denominator
    ? Math.max(
        0,
        Math.min(
          1,
          ((point.x - start.x) * deltaX + (point.y - start.y) * deltaY) /
            denominator,
        ),
      )
    : 0;
  return Math.hypot(
    start.x + projection * deltaX - point.x,
    start.y + projection * deltaY - point.y,
  );
}

describe("constellation layout", () => {
  it("is deterministic for the same state", () => {
    const classified = classifyNodes(catalog, ["OX-I"]);
    expect([...layoutConstellation(classified, 1000, 640)]).toEqual([
      ...layoutConstellation(classified, 1000, 640),
    ]);
  });

  it("places blocked nodes at the side boundary", () => {
    const classified = classifyNodes(catalog, ["OX-I"]);
    const positions = layoutConstellation(classified, 1000, 640);
    const red = positions.get("RED-J");
    expect(red?.x === 80 || red?.x === 920).toBe(true);
    expect(classified.find((item) => item.node.id === "BIO-L")?.state).toBe(
      "review",
    );
  });

  it("keeps all points within the graph surface", () => {
    const positions = layoutConstellation(
      classifyNodes(catalog, ["BASE-A"]),
      1000,
      640,
    );
    for (const position of positions.values()) {
      expect(position.x).toBeGreaterThanOrEqual(0);
      expect(position.x).toBeLessThanOrEqual(1000);
      expect(position.y).toBeGreaterThanOrEqual(0);
      expect(position.y).toBeLessThanOrEqual(640);
    }
  });

  it("supports the minimum mobile width without non-finite coordinates", () => {
    const positions = layoutConstellation(
      classifyNodes(catalog, ["BASE-A", "MOIST-B"]),
      320,
      760,
    );
    expect(positions.size).toBe(catalog.nodes.length);
    for (const position of positions.values()) {
      expect(Number.isFinite(position.x)).toBe(true);
      expect(Number.isFinite(position.y)).toBe(true);
    }
  });

  it("keeps a single mobile selection above the center core", () => {
    const positions = layoutConstellation(
      classifyNodes(catalog, ["BASE-A"]),
      390,
      760,
    );
    expect(positions.get("BASE-A")).toEqual({ x: 195, y: 294 });
  });

  it("falls back to side slots when more than four nodes are selected", () => {
    const positions = layoutConstellation(
      classifyNodes(catalog, ["BASE-A", "MOIST-B", "TEXT-C", "BUFFER-F", "BIND-G"]),
      390,
      760,
    );
    for (const id of ["BASE-A", "MOIST-B", "TEXT-C", "BUFFER-F", "BIND-G"]) {
      expect([58, 332]).toContain(positions.get(id)?.x);
    }
  });

  it("handles a one-item mobile surface without division by zero", () => {
    const one = classifyNodes(catalog, []).slice(0, 1);
    const positions = layoutConstellation(one, 390, 760);
    expect([...positions.values()]).toEqual([{ x: 58, y: 62 }]);
  });

  it("resolves desktop card collisions for conflict and dense selections", () => {
    expectNoCardCollisions(
      layoutConstellation(classifyNodes(catalog, ["OX-I"]), 1000, 640),
    );
    expectNoCardCollisions(
      layoutConstellation(
        classifyNodes(catalog, ["BASE-A", "MOIST-B", "TEXT-C"]),
        1000,
        640,
      ),
    );
  });

  it("routes a repelled node around the protected center", () => {
    const center = { x: 500, y: 320 };
    const before = layoutConstellation(classifyNodes(catalog, []), 1000, 640);
    const after = layoutConstellation(classifyNodes(catalog, ["OX-I"]), 1000, 640);
    const start = before.get("RED-J");
    const end = after.get("RED-J");
    expect(start).toBeDefined();
    expect(end).toBeDefined();
    const path = buildArcPath(start!, end!, center, 140, 9);
    for (let index = 0; index < path.length - 1; index += 1) {
      expect(distanceToSegment(center, path[index]!, path[index + 1]!)).toBeGreaterThan(
        108,
      );
    }
  });

  it("keeps every selection collision-free at responsive breakpoints", () => {
    const ids = catalog.nodes.map((node) => node.id);
    const cases = [
      { width: 521, height: 760 },
      { width: 641, height: 560 },
    ];
    for (const dimensions of cases) {
      for (let mask = 0; mask < 2 ** ids.length; mask += 1) {
        const selected = ids.filter((_, index) => (mask & (1 << index)) !== 0);
        const positions = layoutConstellation(
          classifyNodes(catalog, selected),
          dimensions.width,
          dimensions.height,
        );
        const collision = firstCollision(positions, 96, 96);
        if (collision) {
          throw new Error(
            `${dimensions.width}x${dimensions.height}, mask ${mask}: ${collision}`,
          );
        }
      }
    }
  });
});
