import { describe, it, expect } from "vitest";
import path from "node:path";
import { scoreDocumentation } from "../../src/dimensions/documentation.js";
import { collectFiles } from "../../src/utils/files.js";

const GOOD = path.resolve(__dirname, "../fixtures/good-project");
const BAD = path.resolve(__dirname, "../fixtures/bad-project");
const MINIMAL = path.resolve(__dirname, "../fixtures/minimal-project");

describe("Documentation dimension", () => {
  it("scores a well-documented project highly", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreDocumentation(GOOD, files);
    expect(result.score).toBeGreaterThanOrEqual(60);
    expect(result.name).toBe("Documentation");
  });

  it("detects README presence", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreDocumentation(GOOD, files);
    const readmeDetail = result.details.find((d) => d.label === "README");
    expect(readmeDetail).toBeDefined();
    expect(readmeDetail!.score).toBe(20);
  });

  it("detects AI agent config (CLAUDE.md)", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreDocumentation(GOOD, files);
    const agentDetail = result.details.find((d) => d.label === "AI Agent Config");
    expect(agentDetail).toBeDefined();
    expect(agentDetail!.score).toBe(15);
  });

  it("detects architecture docs", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreDocumentation(GOOD, files);
    const archDetail = result.details.find((d) => d.label === "Architecture Docs");
    expect(archDetail).toBeDefined();
    expect(archDetail!.score).toBe(15);
  });

  it("detects contributing guide", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreDocumentation(GOOD, files);
    const contribDetail = result.details.find((d) => d.label === "Contributing Guide");
    expect(contribDetail).toBeDefined();
    expect(contribDetail!.score).toBe(15);
  });

  it("scores undocumented project low", async () => {
    const files = collectFiles(BAD);
    const result = await scoreDocumentation(BAD, files);
    expect(result.score).toBeLessThan(40);
  });

  it("penalizes missing README", async () => {
    const files = collectFiles(MINIMAL);
    const result = await scoreDocumentation(MINIMAL, files);
    const readmeDetail = result.details.find((d) => d.label === "README");
    expect(readmeDetail!.score).toBe(0);
  });
});
