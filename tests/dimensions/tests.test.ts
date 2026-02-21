import { describe, it, expect } from "vitest";
import path from "node:path";
import { scoreTests } from "../../src/dimensions/tests.js";
import { collectFiles } from "../../src/utils/files.js";

const GOOD = path.resolve(__dirname, "../fixtures/good-project");
const BAD = path.resolve(__dirname, "../fixtures/bad-project");

describe("Tests dimension", () => {
  it("scores a project with tests highly", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreTests(GOOD, files);
    expect(result.score).toBeGreaterThanOrEqual(50);
    expect(result.name).toBe("Tests");
  });

  it("detects test files", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreTests(GOOD, files);
    const testDetail = result.details.find((d) => d.label === "Test Files");
    expect(testDetail!.score).toBe(20);
  });

  it("detects test runner (vitest)", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreTests(GOOD, files);
    const runnerDetail = result.details.find((d) => d.label === "Test Runner");
    expect(runnerDetail!.score).toBe(15);
  });

  it("detects test script in package.json", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreTests(GOOD, files);
    const scriptDetail = result.details.find((d) => d.label === "Test Script");
    expect(scriptDetail!.score).toBe(15);
  });

  it("detects CI test configuration", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreTests(GOOD, files);
    const ciDetail = result.details.find((d) => d.label === "CI Tests");
    expect(ciDetail!.score).toBe(15);
  });

  it("scores project without tests low", async () => {
    const files = collectFiles(BAD);
    const result = await scoreTests(BAD, files);
    expect(result.score).toBeLessThan(30);
  });
});
