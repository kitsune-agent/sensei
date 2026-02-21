export interface DimensionResult {
  name: string;
  score: number;
  maxScore: number;
  details: ScoreDetail[];
}

export interface ScoreDetail {
  label: string;
  score: number;
  maxScore: number;
  reason: string;
}

export interface ScanResult {
  path: string;
  overallScore: number;
  grade: string;
  dimensions: DimensionResult[];
  recommendations: Recommendation[];
  tokenEstimate: number;
  fileCount: number;
  language: string;
}

export interface Recommendation {
  priority: number;
  dimension: string;
  message: string;
  impact: "high" | "medium" | "low";
}

export interface FileInfo {
  path: string;
  relativePath: string;
  size: number;
  lines: number;
  extension: string;
}

export interface ScanOptions {
  path: string;
  verbose: boolean;
  dimension?: string;
  json: boolean;
  markdown: boolean;
  explain: boolean;
  fix: boolean;
}

export type DimensionScorer = (
  rootPath: string,
  files: FileInfo[]
) => Promise<DimensionResult>;
