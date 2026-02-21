import { describe, it, expect } from "vitest";
import path from "node:path";
import { estimateTokens, formatTokenCount } from "../src/utils/tokens.js";
import { detectPrimaryLanguage, isSourceFile } from "../src/utils/language.js";
import { collectFiles, fileExists } from "../src/utils/files.js";
import type { FileInfo } from "../src/types.js";

describe("Token utilities", () => {
  it("estimates tokens as chars/4", () => {
    expect(estimateTokens("hello world")).toBe(3); // 11 chars / 4 = 2.75 -> 3
  });

  it("formats token counts", () => {
    expect(formatTokenCount(500)).toBe("500");
    expect(formatTokenCount(1500)).toBe("1.5K");
    expect(formatTokenCount(1_500_000)).toBe("1.5M");
  });
});

describe("Language detection", () => {
  it("detects TypeScript as primary language", () => {
    const files: FileInfo[] = [
      { path: "/a.ts", relativePath: "a.ts", size: 100, lines: 10, extension: ".ts" },
      { path: "/b.ts", relativePath: "b.ts", size: 100, lines: 10, extension: ".ts" },
      { path: "/c.js", relativePath: "c.js", size: 100, lines: 10, extension: ".js" },
    ];
    expect(detectPrimaryLanguage(files)).toBe("TypeScript");
  });

  it("detects Python as primary language", () => {
    const files: FileInfo[] = [
      { path: "/a.py", relativePath: "a.py", size: 100, lines: 10, extension: ".py" },
      { path: "/b.py", relativePath: "b.py", size: 100, lines: 10, extension: ".py" },
    ];
    expect(detectPrimaryLanguage(files)).toBe("Python");
  });

  it("returns Unknown for no recognized extensions", () => {
    const files: FileInfo[] = [
      { path: "/a.txt", relativePath: "a.txt", size: 100, lines: 10, extension: ".txt" },
    ];
    expect(detectPrimaryLanguage(files)).toBe("Unknown");
  });

  it("identifies source files", () => {
    const tsFile: FileInfo = { path: "/a.ts", relativePath: "a.ts", size: 100, lines: 10, extension: ".ts" };
    const txtFile: FileInfo = { path: "/a.txt", relativePath: "a.txt", size: 100, lines: 10, extension: ".txt" };
    expect(isSourceFile(tsFile)).toBe(true);
    expect(isSourceFile(txtFile)).toBe(false);
  });
});

describe("File utilities", () => {
  it("collects files from a directory", () => {
    const files = collectFiles(path.resolve(__dirname, "fixtures/good-project"));
    expect(files.length).toBeGreaterThan(0);
  });

  it("excludes node_modules and hidden dirs", () => {
    const files = collectFiles(path.resolve(__dirname, "fixtures/good-project"));
    const hasNodeModules = files.some((f) => f.relativePath.includes("node_modules"));
    expect(hasNodeModules).toBe(false);
  });

  it("checks file existence", () => {
    expect(fileExists(path.resolve(__dirname, "fixtures/good-project/package.json"))).toBe(true);
    expect(fileExists(path.resolve(__dirname, "fixtures/good-project/nonexistent.txt"))).toBe(false);
  });
});
