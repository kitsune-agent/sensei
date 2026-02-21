import { describe, it, expect } from "vitest";
import path from "node:path";
import { scan } from "../src/scanner.js";
import { formatTerminal } from "../src/output/terminal.js";
import { formatJson } from "../src/output/json.js";
import { formatMarkdown } from "../src/output/markdown.js";

const GOOD = path.resolve(__dirname, "fixtures/good-project");

describe("Output formatters", () => {
  it("produces terminal output with ANSI codes", async () => {
    const result = await scan({
      path: GOOD,
      verbose: false,
      json: false,
      markdown: false,
      explain: false,
      fix: false,
    });
    const output = formatTerminal(result);
    expect(output).toContain("sensei");
    expect(output).toContain("Overall Grade:");
    expect(output).toContain("Documentation");
  });

  it("produces verbose terminal output", async () => {
    const result = await scan({
      path: GOOD,
      verbose: true,
      json: false,
      markdown: false,
      explain: false,
      fix: false,
    });
    const output = formatTerminal(result, { verbose: true });
    expect(output).toContain("README");
  });

  it("produces valid JSON output", async () => {
    const result = await scan({
      path: GOOD,
      verbose: false,
      json: true,
      markdown: false,
      explain: false,
      fix: false,
    });
    const output = formatJson(result);
    const parsed = JSON.parse(output);
    expect(parsed.overallScore).toBeDefined();
    expect(parsed.dimensions).toHaveLength(8);
  });

  it("produces markdown output", async () => {
    const result = await scan({
      path: GOOD,
      verbose: false,
      json: false,
      markdown: true,
      explain: false,
      fix: false,
    });
    const output = formatMarkdown(result);
    expect(output).toContain("# Sensei");
    expect(output).toContain("## Dimensions");
    expect(output).toContain("|");
  });

  it("includes explain section when requested", async () => {
    const result = await scan({
      path: GOOD,
      verbose: false,
      json: false,
      markdown: false,
      explain: true,
      fix: false,
    });
    const output = formatTerminal(result, { explain: true });
    expect(output).toContain("What Each Dimension Measures");
  });
});
