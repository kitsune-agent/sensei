import path from "node:path";
import type { DimensionResult, FileInfo, ScoreDetail } from "../types.js";
import { fileExists, readFileContent } from "../utils/files.js";
import { isSourceFile } from "../utils/language.js";

export async function scoreNaming(
  rootPath: string,
  files: FileInfo[]
): Promise<DimensionResult> {
  const details: ScoreDetail[] = [];
  const sourceFiles = files.filter(isSourceFile);

  // Consistent file naming convention (+25)
  const namingResult = analyzeNamingConvention(sourceFiles);
  details.push({
    label: "File Naming",
    score: namingResult.score,
    maxScore: 25,
    reason: namingResult.reason,
  });

  // Consistent export patterns (+20)
  const exportResult = analyzeExportPatterns(sourceFiles);
  details.push({
    label: "Export Patterns",
    score: exportResult.score,
    maxScore: 20,
    reason: exportResult.reason,
  });

  // Linter configured (+20)
  const linterFiles = [
    ".eslintrc.json",
    ".eslintrc.js",
    ".eslintrc.yml",
    ".eslintrc.cjs",
    "eslint.config.js",
    "eslint.config.mjs",
    "eslint.config.ts",
    "biome.json",
    "biome.jsonc",
    ".ruff.toml",
    "ruff.toml",
    ".pylintrc",
    ".rubocop.yml",
    ".golangci.yml",
  ];
  const hasLinter = linterFiles.some((f) =>
    fileExists(path.join(rootPath, f))
  );
  details.push({
    label: "Linter",
    score: hasLinter ? 20 : 0,
    maxScore: 20,
    reason: hasLinter
      ? "Linter configured — agents can follow consistent style"
      : "No linter configured — agents may produce inconsistent code style",
  });

  // Formatter configured (+20)
  const formatterFiles = [
    ".prettierrc",
    ".prettierrc.json",
    ".prettierrc.js",
    ".prettierrc.yml",
    "prettier.config.js",
    "prettier.config.mjs",
    "biome.json",
    "biome.jsonc",
    ".editorconfig",
    "rustfmt.toml",
    ".clang-format",
  ];
  const hasFormatter = formatterFiles.some((f) =>
    fileExists(path.join(rootPath, f))
  );
  details.push({
    label: "Formatter",
    score: hasFormatter ? 20 : 0,
    maxScore: 20,
    reason: hasFormatter
      ? "Formatter configured — agent output will match project style"
      : "No formatter configured — agent-written code may not match project formatting",
  });

  // Editor config (+15)
  const hasEditorConfig = fileExists(path.join(rootPath, ".editorconfig"));
  details.push({
    label: "EditorConfig",
    score: hasEditorConfig ? 15 : 0,
    maxScore: 15,
    reason: hasEditorConfig
      ? ".editorconfig found"
      : "No .editorconfig — helps ensure consistent editor behavior across tools",
  });

  const totalScore = details.reduce((sum, d) => sum + d.score, 0);
  return {
    name: "Naming & Consistency",
    score: totalScore,
    maxScore: 100,
    details,
  };
}

function analyzeNamingConvention(files: FileInfo[]): {
  score: number;
  reason: string;
} {
  if (files.length === 0) {
    return { score: 0, reason: "No source files to analyze" };
  }

  let camelCase = 0;
  let kebabCase = 0;
  let snakeCase = 0;
  let pascalCase = 0;

  for (const file of files) {
    const name = path.basename(file.relativePath, file.extension);
    if (/^[a-z][a-zA-Z0-9]*$/.test(name) && /[A-Z]/.test(name)) {
      camelCase++;
    } else if (/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) {
      kebabCase++;
    } else if (/^[a-z][a-z0-9]*(_[a-z0-9]+)*$/.test(name) && name.includes("_")) {
      snakeCase++;
    } else if (/^[A-Z][a-zA-Z0-9]*$/.test(name)) {
      pascalCase++;
    }
  }

  const total = camelCase + kebabCase + snakeCase + pascalCase;
  if (total === 0) {
    return { score: 15, reason: "Unable to determine naming convention" };
  }

  const maxConvention = Math.max(camelCase, kebabCase, snakeCase, pascalCase);
  const consistency = maxConvention / total;

  if (consistency >= 0.8) {
    return {
      score: 25,
      reason: `Consistent file naming convention (~${Math.round(consistency * 100)}% consistent)`,
    };
  } else if (consistency >= 0.6) {
    return {
      score: 15,
      reason: `Mixed naming conventions (~${Math.round(consistency * 100)}% dominant pattern)`,
    };
  }
  return {
    score: 5,
    reason: "Inconsistent file naming — agents may produce mismatched names",
  };
}

function analyzeExportPatterns(files: FileInfo[]): {
  score: number;
  reason: string;
} {
  const jstsFiles = files.filter(
    (f) =>
      f.extension === ".ts" ||
      f.extension === ".tsx" ||
      f.extension === ".js" ||
      f.extension === ".jsx"
  );
  if (jstsFiles.length === 0) {
    return { score: 20, reason: "No JS/TS files to analyze export patterns" };
  }

  let namedExports = 0;
  let defaultExports = 0;

  for (const file of jstsFiles.slice(0, 50)) {
    const content = readFileContent(file.path);
    const named = (
      content.match(
        /export\s+(const|function|class|interface|type|enum)\s/g
      ) ?? []
    ).length;
    const defaultCount = (content.match(/export\s+default\s/g) ?? []).length;
    namedExports += named;
    defaultExports += defaultCount;
  }

  const total = namedExports + defaultExports;
  if (total === 0) return { score: 10, reason: "No exports found" };

  const namedRatio = namedExports / total;
  if (namedRatio >= 0.8 || namedRatio <= 0.2) {
    return { score: 20, reason: "Consistent export pattern used" };
  }
  return {
    score: 10,
    reason:
      "Mixed named and default exports — pick one pattern for consistency",
  };
}
