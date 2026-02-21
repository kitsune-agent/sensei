import { describe, it, expect } from "vitest";
import path from "node:path";
import { scoreContextWindow } from "../../src/dimensions/context-window.js";
import { collectFiles } from "../../src/utils/files.js";

const GOOD = path.resolve(__dirname, "../fixtures/good-project");
const MINIMAL = path.resolve(__dirname, "../fixtures/minimal-project");

describe("Context Window Friendliness dimension", () => {
  it("scores small codebases highly", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreContextWindow(GOOD, files);
    expect(result.score).toBeGreaterThanOrEqual(50);
    expect(result.name).toBe("Context Window Friendliness");
  });

  it("detects entry points", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreContextWindow(GOOD, files);
    const entryDetail = result.details.find((d) => d.label === "Entry Points");
    expect(entryDetail!.score).toBe(20);
  });

  it("checks root config files", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreContextWindow(GOOD, files);
    const configDetail = result.details.find((d) => d.label === "Root Config");
    expect(configDetail!.score).toBeGreaterThanOrEqual(10);
  });

  it("checks total token estimate", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreContextWindow(GOOD, files);
    const tokenDetail = result.details.find((d) => d.label === "Total Tokens");
    expect(tokenDetail!.score).toBeGreaterThanOrEqual(20);
  });

  it("handles minimal projects", async () => {
    const files = collectFiles(MINIMAL);
    const result = await scoreContextWindow(MINIMAL, files);
    expect(result.score).toBeGreaterThanOrEqual(0);
  });
});
