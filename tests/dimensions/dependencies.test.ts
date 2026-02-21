import { describe, it, expect } from "vitest";
import path from "node:path";
import { scoreDependencies } from "../../src/dimensions/dependencies.js";
import { collectFiles } from "../../src/utils/files.js";

const GOOD = path.resolve(__dirname, "../fixtures/good-project");
const BAD = path.resolve(__dirname, "../fixtures/bad-project");
const MINIMAL = path.resolve(__dirname, "../fixtures/minimal-project");

describe("Dependency Clarity dimension", () => {
  it("scores clean dependencies highly", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreDependencies(GOOD, files);
    expect(result.score).toBeGreaterThanOrEqual(50);
    expect(result.name).toBe("Dependency Clarity");
  });

  it("detects engines field", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreDependencies(GOOD, files);
    const pmDetail = result.details.find((d) => d.label === "Package Manager");
    expect(pmDetail!.score).toBeGreaterThanOrEqual(15);
  });

  it("detects deprecated deps (request, node-sass)", async () => {
    const files = collectFiles(BAD);
    const result = await scoreDependencies(BAD, files);
    const depDetail = result.details.find((d) => d.label === "Dep Health");
    expect(depDetail!.score).toBeLessThanOrEqual(10);
  });

  it("handles projects without package.json", async () => {
    const files = collectFiles(MINIMAL);
    const result = await scoreDependencies(MINIMAL, files);
    expect(result.score).toBeGreaterThanOrEqual(0);
  });
});
