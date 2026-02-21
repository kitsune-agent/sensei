import path from "node:path";
import type { DimensionResult, FileInfo, ScoreDetail } from "../types.js";
import { fileExists, readFileContent } from "../utils/files.js";
import { estimateTokens } from "../utils/tokens.js";
import { isSourceFile } from "../utils/language.js";

export async function scoreContextWindow(
  rootPath: string,
  files: FileInfo[]
): Promise<DimensionResult> {
  const details: ScoreDetail[] = [];
  const sourceFiles = files.filter(isSourceFile);

  // Total codebase token estimate (+25)
  let totalTokens = 0;
  const fileTokenCounts: { path: string; tokens: number }[] = [];

  for (const file of files) {
    const content = readFileContent(file.path);
    const tokens = estimateTokens(content);
    totalTokens += tokens;
    fileTokenCounts.push({ path: file.relativePath, tokens });
  }

  let totalScore: number;
  if (totalTokens <= 50_000) totalScore = 25;
  else if (totalTokens <= 100_000) totalScore = 20;
  else if (totalTokens <= 500_000) totalScore = 10;
  else totalScore = 5;

  details.push({
    label: "Total Tokens",
    score: totalScore,
    maxScore: 25,
    reason:
      totalTokens <= 100_000
        ? `Codebase fits in a single context window (~${formatCount(totalTokens)} tokens)`
        : `Large codebase (~${formatCount(totalTokens)} tokens) — agents will need file-by-file navigation`,
  });

  // Average file token count (+25)
  if (sourceFiles.length > 0) {
    const avgTokens = totalTokens / sourceFiles.length;
    let avgScore: number;
    if (avgTokens <= 300) avgScore = 25;
    else if (avgTokens <= 500) avgScore = 20;
    else if (avgTokens <= 1000) avgScore = 15;
    else avgScore = 5;

    details.push({
      label: "Avg File Tokens",
      score: avgScore,
      maxScore: 25,
      reason:
        avgTokens <= 500
          ? `Average file size is ~${Math.round(avgTokens)} tokens — easy for agents to process`
          : `Average file size is ~${Math.round(avgTokens)} tokens — smaller files are easier for agents`,
    });
  } else {
    details.push({
      label: "Avg File Tokens",
      score: 0,
      maxScore: 25,
      reason: "No source files to analyze",
    });
  }

  // Entry points clearly identifiable (+20)
  const entryPoints = [
    "index.ts",
    "index.js",
    "main.ts",
    "main.js",
    "app.ts",
    "app.js",
    "server.ts",
    "server.js",
    "main.go",
    "main.py",
    "app.py",
    "main.rs",
    "lib.rs",
    "Program.cs",
  ];
  const foundEntries = files.filter((f) => {
    const base = path.basename(f.relativePath);
    return entryPoints.includes(base);
  });
  const hasEntry = foundEntries.length > 0;
  details.push({
    label: "Entry Points",
    score: hasEntry ? 20 : 0,
    maxScore: 20,
    reason: hasEntry
      ? `Clear entry point(s) found: ${foundEntries.map((f) => f.relativePath).join(", ")}`
      : "No clear entry points (index, main, app) — agents need to know where to start",
  });

  // Config files at root level (+15)
  const rootConfigs = [
    "package.json",
    "tsconfig.json",
    "Cargo.toml",
    "go.mod",
    "pyproject.toml",
    "Makefile",
    "Dockerfile",
    "docker-compose.yml",
    "docker-compose.yaml",
  ];
  const foundConfigs = rootConfigs.filter((c) =>
    fileExists(path.join(rootPath, c))
  );
  details.push({
    label: "Root Config",
    score: foundConfigs.length >= 2 ? 15 : foundConfigs.length === 1 ? 10 : 0,
    maxScore: 15,
    reason:
      foundConfigs.length >= 2
        ? `Config files at root: ${foundConfigs.join(", ")}`
        : foundConfigs.length === 1
          ? `Only one config file at root: ${foundConfigs[0]}`
          : "No standard config files at project root",
  });

  // Key files identifiable (+15)
  const keyPatterns = [
    /^src\/index\.\w+$/,
    /^src\/main\.\w+$/,
    /^src\/app\.\w+$/,
    /^lib\/\w+\.\w+$/,
    /^src\/lib\.\w+$/,
  ];
  const keyFiles = files.filter((f) =>
    keyPatterns.some((p) => p.test(f.relativePath))
  );
  details.push({
    label: "Key Files",
    score: keyFiles.length > 0 ? 15 : 0,
    maxScore: 15,
    reason:
      keyFiles.length > 0
        ? `Key files identifiable (${keyFiles.length} entry/lib files found)`
        : "No standard key files found — agents benefit from conventional file organization",
  });

  const score = details.reduce((sum, d) => sum + d.score, 0);
  return {
    name: "Context Window Friendliness",
    score,
    maxScore: 100,
    details,
    totalTokens,
  } as DimensionResult & { totalTokens: number };
}

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}
