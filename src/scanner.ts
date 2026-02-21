import type { ScanResult, DimensionResult, Recommendation, ScanOptions } from "./types.js";
import { collectFiles } from "./utils/files.js";
import { detectPrimaryLanguage } from "./utils/language.js";
import { scoreDocumentation } from "./dimensions/documentation.js";
import { scoreTypeSafety } from "./dimensions/type-safety.js";
import { scoreTests } from "./dimensions/tests.js";
import { scoreArchitecture } from "./dimensions/architecture.js";
import { scoreNaming } from "./dimensions/naming.js";
import { scoreDependencies } from "./dimensions/dependencies.js";
import { scoreGitHygiene } from "./dimensions/git-hygiene.js";
import { scoreContextWindow } from "./dimensions/context-window.js";

const ALL_DIMENSIONS = [
  { key: "docs", fn: scoreDocumentation },
  { key: "type-safety", fn: scoreTypeSafety },
  { key: "tests", fn: scoreTests },
  { key: "architecture", fn: scoreArchitecture },
  { key: "naming", fn: scoreNaming },
  { key: "dependencies", fn: scoreDependencies },
  { key: "git", fn: scoreGitHygiene },
  { key: "context", fn: scoreContextWindow },
] as const;

export async function scan(options: ScanOptions): Promise<ScanResult> {
  const files = collectFiles(options.path);
  const language = detectPrimaryLanguage(files);

  const dimensionsToRun = options.dimension
    ? ALL_DIMENSIONS.filter((d) => d.key === options.dimension)
    : ALL_DIMENSIONS;

  const dimensions: DimensionResult[] = await Promise.all(
    dimensionsToRun.map((d) => d.fn(options.path, files))
  );

  const overallScore = Math.round(
    dimensions.reduce((sum, d) => sum + d.score, 0) / dimensions.length
  );

  const grade = scoreToGrade(overallScore);
  const recommendations = generateRecommendations(dimensions);

  // Extract token estimate from context window dimension
  let tokenEstimate = 0;
  const contextDim = dimensions.find(
    (d) => d.name === "Context Window Friendliness"
  );
  if (contextDim && "totalTokens" in contextDim) {
    tokenEstimate = (contextDim as DimensionResult & { totalTokens: number })
      .totalTokens;
  }

  return {
    path: options.path,
    overallScore,
    grade,
    dimensions,
    recommendations,
    tokenEstimate,
    fileCount: files.length,
    language,
  };
}

export function scoreToGrade(score: number): string {
  if (score >= 95) return "A+";
  if (score >= 90) return "A";
  if (score >= 85) return "A-";
  if (score >= 80) return "B+";
  if (score >= 75) return "B";
  if (score >= 70) return "B-";
  if (score >= 65) return "C+";
  if (score >= 60) return "C";
  if (score >= 55) return "C-";
  if (score >= 50) return "D+";
  if (score >= 45) return "D";
  if (score >= 40) return "D-";
  return "F";
}

function generateRecommendations(
  dimensions: DimensionResult[]
): Recommendation[] {
  const recommendations: Recommendation[] = [];

  for (const dim of dimensions) {
    for (const detail of dim.details) {
      if (detail.score < detail.maxScore * 0.5) {
        const impact: "high" | "medium" | "low" =
          detail.maxScore >= 25 ? "high" : detail.maxScore >= 20 ? "medium" : "low";
        recommendations.push({
          priority: detail.maxScore - detail.score,
          dimension: dim.name,
          message: detail.reason,
          impact,
        });
      }
    }
  }

  return recommendations.sort((a, b) => b.priority - a.priority).slice(0, 5);
}

export const DIMENSION_KEYS: string[] = ALL_DIMENSIONS.map((d) => d.key);
