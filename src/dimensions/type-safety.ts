import path from "node:path";
import type { DimensionResult, FileInfo, ScoreDetail } from "../types.js";
import { fileExists, readFileContent } from "../utils/files.js";
import { isTypeScriptProject, isSourceFile } from "../utils/language.js";

export async function scoreTypeSafety(
  rootPath: string,
  files: FileInfo[]
): Promise<DimensionResult> {
  const details: ScoreDetail[] = [];
  const sourceFiles = files.filter(isSourceFile);

  // TypeScript or typed language (+30)
  const hasTS = isTypeScriptProject(files);
  const hasTSConfig = fileExists(path.join(rootPath, "tsconfig.json"));
  const hasPyTypes =
    files.some((f) => f.relativePath.endsWith(".pyi")) ||
    fileExists(path.join(rootPath, "py.typed"));
  const hasGoMod = fileExists(path.join(rootPath, "go.mod"));
  const hasRust = fileExists(path.join(rootPath, "Cargo.toml"));

  const isTyped = hasTS || hasTSConfig || hasPyTypes || hasGoMod || hasRust;
  details.push({
    label: "Typed Language",
    score: isTyped ? 30 : 0,
    maxScore: 30,
    reason: isTyped
      ? `Typed language detected${hasTS ? " (TypeScript)" : ""}${hasGoMod ? " (Go)" : ""}${hasRust ? " (Rust)" : ""}`
      : "No typed language — AI agents make significantly fewer errors with type information",
  });

  // Strict mode (+20)
  if (hasTSConfig) {
    const tsconfig = readFileContent(path.join(rootPath, "tsconfig.json"));
    const hasStrict = tsconfig.includes('"strict": true') || tsconfig.includes('"strict":true');
    details.push({
      label: "Strict Mode",
      score: hasStrict ? 20 : 5,
      maxScore: 20,
      reason: hasStrict
        ? "TypeScript strict mode enabled"
        : "TypeScript strict mode not enabled — agents benefit from stricter type checking",
    });
  } else if (hasRust || hasGoMod) {
    details.push({
      label: "Strict Mode",
      score: 20,
      maxScore: 20,
      reason: "Language has strict typing by default",
    });
  } else {
    details.push({
      label: "Strict Mode",
      score: 0,
      maxScore: 20,
      reason: "No strict type checking configured",
    });
  }

  // No 'any' usage (+20)
  if (hasTS || hasTSConfig) {
    const anyCount = countAnyUsage(sourceFiles);
    const tsFiles = sourceFiles.filter(
      (f) => f.extension === ".ts" || f.extension === ".tsx"
    );
    const anyDensity = tsFiles.length > 0 ? anyCount / tsFiles.length : 0;

    let anyScore: number;
    if (anyCount === 0) anyScore = 20;
    else if (anyDensity < 0.5) anyScore = 15;
    else if (anyDensity < 1) anyScore = 10;
    else anyScore = 5;

    details.push({
      label: "Any Usage",
      score: anyScore,
      maxScore: 20,
      reason:
        anyCount === 0
          ? "No 'any' types found"
          : `Found ${anyCount} 'any' usages (~${anyDensity.toFixed(1)}/file) — 'any' hides information from agents`,
    });
  } else {
    details.push({
      label: "Any Usage",
      score: isTyped ? 20 : 0,
      maxScore: 20,
      reason: isTyped
        ? "Typed language without 'any' concept"
        : "Not applicable — no typed language",
    });
  }

  // Interface/type definitions (+15)
  if (hasTS || hasTSConfig) {
    const typeDefCount = countTypeDefinitions(sourceFiles);
    const hasTypes = typeDefCount > 0;
    details.push({
      label: "Type Definitions",
      score: hasTypes ? 15 : 0,
      maxScore: 15,
      reason: hasTypes
        ? `Found ${typeDefCount} interface/type definitions`
        : "No interface/type definitions — explicit types help agents understand data shapes",
    });
  } else {
    details.push({
      label: "Type Definitions",
      score: isTyped ? 15 : 0,
      maxScore: 15,
      reason: isTyped
        ? "Language uses native type definitions"
        : "Not applicable",
    });
  }

  // Generics usage (+15)
  if (hasTS || hasTSConfig) {
    const hasGenerics = checkGenericsUsage(sourceFiles);
    details.push({
      label: "Generics",
      score: hasGenerics ? 15 : 0,
      maxScore: 15,
      reason: hasGenerics
        ? "Generic types used appropriately"
        : "No generic types found — generics help agents understand relationships",
    });
  } else {
    details.push({
      label: "Generics",
      score: isTyped ? 15 : 0,
      maxScore: 15,
      reason: isTyped ? "Language supports generics natively" : "Not applicable",
    });
  }

  const totalScore = details.reduce((sum, d) => sum + d.score, 0);
  return { name: "Type Safety", score: totalScore, maxScore: 100, details };
}

function countAnyUsage(files: FileInfo[]): number {
  let count = 0;
  const tsFiles = files.filter(
    (f) => f.extension === ".ts" || f.extension === ".tsx"
  );
  for (const file of tsFiles.slice(0, 100)) {
    const content = readFileContent(file.path);
    const matches = content.match(/:\s*any[\s;,)>\]]/g);
    if (matches) count += matches.length;
    const asAny = content.match(/as\s+any/g);
    if (asAny) count += asAny.length;
  }
  return count;
}

function countTypeDefinitions(files: FileInfo[]): number {
  let count = 0;
  const tsFiles = files.filter(
    (f) => f.extension === ".ts" || f.extension === ".tsx"
  );
  for (const file of tsFiles.slice(0, 100)) {
    const content = readFileContent(file.path);
    const interfaces = content.match(/\binterface\s+\w+/g);
    const types = content.match(/\btype\s+\w+\s*=/g);
    if (interfaces) count += interfaces.length;
    if (types) count += types.length;
  }
  return count;
}

function checkGenericsUsage(files: FileInfo[]): boolean {
  const tsFiles = files.filter(
    (f) => f.extension === ".ts" || f.extension === ".tsx"
  );
  for (const file of tsFiles.slice(0, 50)) {
    const content = readFileContent(file.path);
    // Look for generic patterns like <T>, <T, U>, <T extends X>
    if (/\w+<[A-Z]\w*(,\s*[A-Z]\w*)*(\s+extends\s+\w+)?>/.test(content)) {
      return true;
    }
  }
  return false;
}
