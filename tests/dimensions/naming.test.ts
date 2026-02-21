import { describe, it, expect } from "vitest";
import path from "node:path";
import { scoreNaming } from "../../src/dimensions/naming.js";
import { collectFiles } from "../../src/utils/files.js";

const GOOD = path.resolve(__dirname, "../fixtures/good-project");
const BAD = path.resolve(__dirname, "../fixtures/bad-project");

describe("Naming & Consistency dimension", () => {
  it("scores consistent project highly", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreNaming(GOOD, files);
    expect(result.score).toBeGreaterThanOrEqual(50);
    expect(result.name).toBe("Naming & Consistency");
  });

  it("detects linter configuration", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreNaming(GOOD, files);
    const linterDetail = result.details.find((d) => d.label === "Linter");
    expect(linterDetail!.score).toBe(20);
  });

  it("detects formatter configuration", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreNaming(GOOD, files);
    const fmtDetail = result.details.find((d) => d.label === "Formatter");
    expect(fmtDetail!.score).toBe(20);
  });

  it("detects editorconfig", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreNaming(GOOD, files);
    const ecDetail = result.details.find((d) => d.label === "EditorConfig");
    expect(ecDetail!.score).toBe(15);
  });

  it("scores project without tooling lower", async () => {
    const files = collectFiles(BAD);
    const result = await scoreNaming(BAD, files);
    expect(result.score).toBeLessThan(50);
  });
});
