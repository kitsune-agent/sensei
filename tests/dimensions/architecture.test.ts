import { describe, it, expect } from "vitest";
import path from "node:path";
import { scoreArchitecture } from "../../src/dimensions/architecture.js";
import { collectFiles } from "../../src/utils/files.js";

const GOOD = path.resolve(__dirname, "../fixtures/good-project");
const MINIMAL = path.resolve(__dirname, "../fixtures/minimal-project");

describe("Architecture dimension", () => {
  it("scores well-structured project highly", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreArchitecture(GOOD, files);
    expect(result.score).toBeGreaterThanOrEqual(50);
    expect(result.name).toBe("Architecture");
  });

  it("rewards small average file size", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreArchitecture(GOOD, files);
    const sizeDetail = result.details.find((d) => d.label === "Avg File Size");
    expect(sizeDetail!.score).toBeGreaterThanOrEqual(20);
  });

  it("detects clear directory structure", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreArchitecture(GOOD, files);
    const structDetail = result.details.find((d) => d.label === "Directory Structure");
    expect(structDetail!.score).toBe(20);
  });

  it("checks for separation of concerns", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreArchitecture(GOOD, files);
    const sepDetail = result.details.find((d) => d.label === "Separation of Concerns");
    expect(sepDetail).toBeDefined();
  });

  it("scores flat structure lower on directory structure", async () => {
    const files = collectFiles(MINIMAL);
    const result = await scoreArchitecture(MINIMAL, files);
    const structDetail = result.details.find((d) => d.label === "Directory Structure");
    expect(structDetail!.score).toBeLessThan(20);
  });
});
