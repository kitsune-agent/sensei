import { describe, it, expect } from "vitest";
import path from "node:path";
import { scoreTypeSafety } from "../../src/dimensions/type-safety.js";
import { collectFiles } from "../../src/utils/files.js";

const GOOD = path.resolve(__dirname, "../fixtures/good-project");
const BAD = path.resolve(__dirname, "../fixtures/bad-project");

describe("Type Safety dimension", () => {
  it("scores a TypeScript project with strict mode highly", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreTypeSafety(GOOD, files);
    expect(result.score).toBeGreaterThanOrEqual(70);
    expect(result.name).toBe("Type Safety");
  });

  it("detects TypeScript usage", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreTypeSafety(GOOD, files);
    const typedDetail = result.details.find((d) => d.label === "Typed Language");
    expect(typedDetail!.score).toBe(30);
  });

  it("detects strict mode", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreTypeSafety(GOOD, files);
    const strictDetail = result.details.find((d) => d.label === "Strict Mode");
    expect(strictDetail!.score).toBe(20);
  });

  it("detects type definitions", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreTypeSafety(GOOD, files);
    const typeDefDetail = result.details.find((d) => d.label === "Type Definitions");
    expect(typeDefDetail!.score).toBe(15);
  });

  it("scores untyped project low", async () => {
    const files = collectFiles(BAD);
    const result = await scoreTypeSafety(BAD, files);
    expect(result.score).toBeLessThan(30);
  });
});
