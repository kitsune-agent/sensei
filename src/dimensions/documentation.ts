import path from "node:path";
import type { DimensionResult, FileInfo, ScoreDetail } from "../types.js";
import { fileExists, readFileContent, directoryExists } from "../utils/files.js";
import { isSourceFile } from "../utils/language.js";

export async function scoreDocumentation(
  rootPath: string,
  files: FileInfo[]
): Promise<DimensionResult> {
  const details: ScoreDetail[] = [];

  // README exists and has content (+20)
  const readmePaths = ["README.md", "README", "README.txt", "readme.md"];
  let readmeFound = false;
  for (const name of readmePaths) {
    if (fileExists(path.join(rootPath, name))) {
      const content = readFileContent(path.join(rootPath, name));
      const hasContent = content.trim().length > 100;
      readmeFound = true;
      details.push({
        label: "README",
        score: hasContent ? 20 : 10,
        maxScore: 20,
        reason: hasContent
          ? "README exists with substantial content"
          : "README exists but is minimal",
      });
      break;
    }
  }
  if (!readmeFound) {
    details.push({
      label: "README",
      score: 0,
      maxScore: 20,
      reason: "No README found — AI agents rely on this for project understanding",
    });
  }

  // AI agent config files (+15)
  const agentConfigs = [
    "CLAUDE.md",
    "AGENTS.md",
    "CURSOR.md",
    ".cursorrules",
    ".github/copilot-instructions.md",
  ];
  const foundConfigs = agentConfigs.filter((name) =>
    fileExists(path.join(rootPath, name))
  );
  if (foundConfigs.length > 0) {
    details.push({
      label: "AI Agent Config",
      score: 15,
      maxScore: 15,
      reason: `AI agent config found: ${foundConfigs.join(", ")}`,
    });
  } else {
    details.push({
      label: "AI Agent Config",
      score: 0,
      maxScore: 15,
      reason:
        "No CLAUDE.md, AGENTS.md, or CURSOR.md — agents work much better with explicit instructions",
    });
  }

  // Architecture docs (+15)
  const hasArchDocs =
    fileExists(path.join(rootPath, "ARCHITECTURE.md")) ||
    directoryExists(path.join(rootPath, "docs")) ||
    fileExists(path.join(rootPath, "doc/architecture.md"));
  details.push({
    label: "Architecture Docs",
    score: hasArchDocs ? 15 : 0,
    maxScore: 15,
    reason: hasArchDocs
      ? "Architecture documentation found"
      : "No ARCHITECTURE.md or docs/ directory — agents need to understand system design",
  });

  // JSDoc/TSDoc coverage on exports (+20)
  const sourceFiles = files.filter(isSourceFile);
  if (sourceFiles.length > 0) {
    const docCoverage = calculateDocCoverage(rootPath, sourceFiles);
    const docScore = Math.round(20 * Math.min(docCoverage / 0.3, 1));
    details.push({
      label: "Doc Comments",
      score: docScore,
      maxScore: 20,
      reason:
        docCoverage > 0.3
          ? `Good doc comment coverage (~${Math.round(docCoverage * 100)}% of exports)`
          : `Low doc comment coverage (~${Math.round(docCoverage * 100)}% of exports) — agents use these to understand function purpose`,
    });
  } else {
    details.push({
      label: "Doc Comments",
      score: 0,
      maxScore: 20,
      reason: "No source files found to check doc comments",
    });
  }

  // Code comment density (+15)
  if (sourceFiles.length > 0) {
    const commentDensity = calculateCommentDensity(rootPath, sourceFiles);
    const isHealthy = commentDensity >= 0.005 && commentDensity <= 0.05;
    const commentScore = isHealthy ? 15 : commentDensity > 0 ? 8 : 0;
    details.push({
      label: "Comment Density",
      score: commentScore,
      maxScore: 15,
      reason: isHealthy
        ? `Healthy comment density (${(commentDensity * 100).toFixed(1)}%)`
        : commentDensity === 0
          ? "No comments found — some context helps agents understand intent"
          : `Comment density ${(commentDensity * 100).toFixed(1)}% is outside the ideal 0.5-5% range`,
    });
  } else {
    details.push({
      label: "Comment Density",
      score: 0,
      maxScore: 15,
      reason: "No source files to analyze",
    });
  }

  // Contributing guide (+15)
  const hasContributing =
    fileExists(path.join(rootPath, "CONTRIBUTING.md")) ||
    fileExists(path.join(rootPath, ".github/CONTRIBUTING.md"));
  details.push({
    label: "Contributing Guide",
    score: hasContributing ? 15 : 0,
    maxScore: 15,
    reason: hasContributing
      ? "Contributing guide found"
      : "No CONTRIBUTING.md — helps agents understand project conventions",
  });

  const totalScore = details.reduce((sum, d) => sum + d.score, 0);
  return { name: "Documentation", score: totalScore, maxScore: 100, details };
}

function calculateDocCoverage(
  _rootPath: string,
  sourceFiles: FileInfo[]
): number {
  let totalExports = 0;
  let documentedExports = 0;

  const sampled = sourceFiles.slice(0, 50);
  for (const file of sampled) {
    try {
      const content = readFileContent(file.path);
      const lines = content.split("\n");

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i]!;
        if (/^\s*export\s+(function|class|const|interface|type|enum)\s/.test(line)) {
          totalExports++;
          // Check if previous lines contain JSDoc/docstring
          if (i > 0) {
            const prevLine = lines[i - 1]!;
            if (prevLine.includes("*/") || prevLine.includes("//") || prevLine.includes('"""') || prevLine.includes("#")) {
              documentedExports++;
            }
          }
        }
      }
    } catch {
      // skip
    }
  }

  return totalExports > 0 ? documentedExports / totalExports : 0;
}

function calculateCommentDensity(
  _rootPath: string,
  sourceFiles: FileInfo[]
): number {
  let totalLines = 0;
  let commentLines = 0;

  const sampled = sourceFiles.slice(0, 50);
  for (const file of sampled) {
    try {
      const content = readFileContent(file.path);
      const lines = content.split("\n");
      totalLines += lines.length;

      for (const line of lines) {
        const trimmed = line.trim();
        if (
          trimmed.startsWith("//") ||
          trimmed.startsWith("#") ||
          trimmed.startsWith("/*") ||
          trimmed.startsWith("*") ||
          trimmed.startsWith("*/") ||
          trimmed.startsWith('"""') ||
          trimmed.startsWith("'''")
        ) {
          commentLines++;
        }
      }
    } catch {
      // skip
    }
  }

  return totalLines > 0 ? commentLines / totalLines : 0;
}
