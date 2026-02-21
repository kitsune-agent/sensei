import { describe, it, expect } from "vitest";
import path from "node:path";
import { scan, scoreToGrade } from "../src/scanner.js";

const GOOD = path.resolve(__dirname, "fixtures/good-project");
const BAD = path.resolve(__dirname, "fixtures/bad-project");

describe("Scanner", () => {
  it("produces a complete scan result", async () => {
    const result = await scan({
      path: GOOD,
      verbose: false,
      json: false,
      markdown: false,
      explain: false,
      fix: false,
    });

    expect(result.overallScore).toBeGreaterThanOrEqual(0);
    expect(result.overallScore).toBeLessThanOrEqual(100);
    expect(result.grade).toBeTruthy();
    expect(result.dimensions).toHaveLength(8);
    expect(result.fileCount).toBeGreaterThan(0);
    expect(result.language).toBeTruthy();
  });

  it("can score a single dimension", async () => {
    const result = await scan({
      path: GOOD,
      verbose: false,
      json: false,
      markdown: false,
      explain: false,
      fix: false,
      dimension: "docs",
    });

    expect(result.dimensions).toHaveLength(1);
    expect(result.dimensions[0]!.name).toBe("Documentation");
  });

  it("generates recommendations for low-scoring areas", async () => {
    const result = await scan({
      path: BAD,
      verbose: false,
      json: false,
      markdown: false,
      explain: false,
      fix: false,
    });

    expect(result.recommendations.length).toBeGreaterThan(0);
    expect(result.recommendations[0]!.priority).toBeGreaterThan(0);
  });

  it("detects primary language", async () => {
    const result = await scan({
      path: GOOD,
      verbose: false,
      json: false,
      markdown: false,
      explain: false,
      fix: false,
    });

    expect(result.language).toBe("TypeScript");
  });
});

describe("scoreToGrade", () => {
  it("returns A+ for 95+", () => expect(scoreToGrade(95)).toBe("A+"));
  it("returns A for 90-94", () => expect(scoreToGrade(92)).toBe("A"));
  it("returns B for 75-79", () => expect(scoreToGrade(77)).toBe("B"));
  it("returns C for 60-64", () => expect(scoreToGrade(62)).toBe("C"));
  it("returns F for <40", () => expect(scoreToGrade(30)).toBe("F"));
});
