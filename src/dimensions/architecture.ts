import type { DimensionResult, FileInfo, ScoreDetail } from "../types.js";
import { isSourceFile } from "../utils/language.js";
import { readFileContent } from "../utils/files.js";

export async function scoreArchitecture(
  _rootPath: string,
  files: FileInfo[]
): Promise<DimensionResult> {
  const details: ScoreDetail[] = [];
  const sourceFiles = files.filter(isSourceFile);

  // Average file size < 300 lines (+25, penalize > 500)
  if (sourceFiles.length > 0) {
    const avgLines =
      sourceFiles.reduce((sum, f) => sum + f.lines, 0) / sourceFiles.length;
    let sizeScore: number;
    if (avgLines <= 200) sizeScore = 25;
    else if (avgLines <= 300) sizeScore = 20;
    else if (avgLines <= 500) sizeScore = 10;
    else sizeScore = 0;

    details.push({
      label: "Avg File Size",
      score: sizeScore,
      maxScore: 25,
      reason:
        avgLines <= 300
          ? `Average file size is ${Math.round(avgLines)} lines — fits well in context windows`
          : `Average file size is ${Math.round(avgLines)} lines — large files are hard for agents to navigate`,
    });
  } else {
    details.push({
      label: "Avg File Size",
      score: 0,
      maxScore: 25,
      reason: "No source files to analyze",
    });
  }

  // Max file size < 1000 lines (+15)
  if (sourceFiles.length > 0) {
    const maxLines = Math.max(...sourceFiles.map((f) => f.lines));
    const godFiles = sourceFiles.filter((f) => f.lines > 1000);
    let maxScore: number;
    if (maxLines <= 500) maxScore = 15;
    else if (maxLines <= 1000) maxScore = 10;
    else maxScore = 0;

    details.push({
      label: "Max File Size",
      score: maxScore,
      maxScore: 15,
      reason:
        maxLines <= 1000
          ? `Largest file is ${maxLines} lines — no god files detected`
          : `Found ${godFiles.length} file(s) over 1000 lines — god files confuse agents and eat context`,
    });
  } else {
    details.push({
      label: "Max File Size",
      score: 0,
      maxScore: 15,
      reason: "No source files to analyze",
    });
  }

  // Clear directory structure (+20)
  const topDirs = new Set<string>();
  for (const file of files) {
    const parts = file.relativePath.split("/");
    if (parts.length > 1 && parts[0]) {
      topDirs.add(parts[0]);
    }
  }
  const structureDirs = ["src", "lib", "app", "pkg", "cmd", "internal"];
  const hasStructure = structureDirs.some((d) => topDirs.has(d));
  details.push({
    label: "Directory Structure",
    score: hasStructure ? 20 : topDirs.size > 0 ? 10 : 0,
    maxScore: 20,
    reason: hasStructure
      ? "Clear directory structure (src/, lib/, etc.)"
      : "No standard directory structure — agents expect conventional project layouts",
  });

  // No circular imports (+20)
  const circularCount = detectCircularImports(sourceFiles);
  details.push({
    label: "Circular Imports",
    score: circularCount === 0 ? 20 : circularCount <= 3 ? 10 : 0,
    maxScore: 20,
    reason:
      circularCount === 0
        ? "No circular imports detected"
        : `Found ${circularCount} potential circular import(s) — circular deps break agent understanding of module boundaries`,
  });

  // Separation of concerns (+20)
  const hasSeparation = checkSeparation(files);
  details.push({
    label: "Separation of Concerns",
    score: hasSeparation ? 20 : 0,
    maxScore: 20,
    reason: hasSeparation
      ? "Code appears organized by concern (routes, services, models, etc.)"
      : "No clear separation of concerns — agents navigate better with organized modules",
  });

  const totalScore = details.reduce((sum, d) => sum + d.score, 0);
  return { name: "Architecture", score: totalScore, maxScore: 100, details };
}

function detectCircularImports(files: FileInfo[]): number {
  const importMap = new Map<string, Set<string>>();

  for (const file of files.slice(0, 100)) {
    const content = readFileContent(file.path);
    const imports = new Set<string>();

    // Match ES imports and require
    const importRegex =
      /(?:import\s+.*?from\s+['"]([^'"]+)['"]|require\(\s*['"]([^'"]+)['"]\s*\))/g;
    let match;
    while ((match = importRegex.exec(content)) !== null) {
      const importPath = match[1] ?? match[2];
      if (importPath?.startsWith(".")) {
        imports.add(importPath);
      }
    }

    importMap.set(file.relativePath, imports);
  }

  // Simple circular detection: check if A imports B and B imports A
  let circularCount = 0;
  const checked = new Set<string>();

  for (const [fileA, importsA] of importMap) {
    for (const importPath of importsA) {
      // Resolve import to file
      for (const [fileB, importsB] of importMap) {
        if (fileB === fileA) continue;
        const key = [fileA, fileB].sort().join(":");
        if (checked.has(key)) continue;

        if (
          fileB.includes(importPath.replace(/^\.\//, "")) &&
          Array.from(importsB).some((imp) =>
            fileA.includes(imp.replace(/^\.\//, ""))
          )
        ) {
          circularCount++;
          checked.add(key);
        }
      }
    }
  }

  return circularCount;
}

function checkSeparation(files: FileInfo[]): boolean {
  const dirs = new Set<string>();
  for (const file of files) {
    const parts = file.relativePath.split("/");
    if (parts.length > 1) {
      for (const part of parts.slice(0, -1)) {
        if (part) dirs.add(part.toLowerCase());
      }
    }
  }

  const concernDirs = [
    "routes",
    "controllers",
    "services",
    "models",
    "middleware",
    "handlers",
    "repositories",
    "views",
    "components",
    "hooks",
    "utils",
    "helpers",
    "types",
    "schemas",
    "api",
    "db",
    "database",
    "config",
    "core",
    "domain",
    "infrastructure",
    "presentation",
    "application",
  ];

  const found = concernDirs.filter((d) => dirs.has(d));
  return found.length >= 2;
}
