import { describe, expect, it } from "vitest";

import { BODY_DEFS, BODY_IDS } from "./builders.ts";

const EXPECTED_IDS = [
  "cursor", "glo", "kami", "bolt", "spike", "lux", "nessie", "chupacrab", "wendigo-whisper", "gloomgazer", "krakenling", "lake-beastling", "flatwoods-jelly",
  "blob", "circle", "squircle", "capsule", "drop", "shield", "hexagon", "diamond", "star",
];

describe("body builders", () => {
  it("produces the catalog in its persisted order, cursor first", () => {
    expect(BODY_IDS).toEqual(EXPECTED_IDS);
  });

  it("emits only absolute M, C and Z, which is all the iOS parser understands", () => {
    for (const body of BODY_DEFS) {
      const commands = body.d.match(/[A-Za-z]/g) ?? [];
      const unique = [...new Set(commands)].sort();
      expect(unique, `${body.id} uses unsupported commands`).toEqual(["C", "M", "Z"]);
    }
  });

  it("starts every outline with a move and closes it", () => {
    for (const body of BODY_DEFS) {
      expect(body.d.trimStart().startsWith("M"), body.id).toBe(true);
      expect(body.d.trimEnd().endsWith("Z"), body.id).toBe(true);
    }
  });

  it("gives every curve six numbers", () => {
    for (const body of BODY_DEFS) {
      for (const segment of body.d.split("C").slice(1)) {
        const numbers = segment.match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g) ?? [];
        expect(numbers.length % 6, `${body.id} has a ragged curve`).toBe(0);
      }
    }
  });

  it("dresses the default body as Squishfoot: a cubics-only outline with fur drawn over it", () => {
    const cursor = BODY_DEFS.find(s => s.id === "cursor");
    expect(cursor.name).toBe("Squishfoot");
    expect(cursor.d).toMatch(/^M[-\d. ]+(?: C[-\d. ]+)+ Z$/);
    expect(cursor.detail).toContain('stroke-opacity="0.18"');
    expect(cursor.face).toEqual({ axisX: 100, lift: 14, margin: 10 });
  });
});
