import path from "node:path";
import { execSync } from "node:child_process";
import type { DimensionResult, FileInfo, ScoreDetail } from "../types.js";
import { fileExists, readFileContent } from "../utils/files.js";

export async function scoreGitHygiene(
  rootPath: string,
  _files: FileInfo[]
): Promise<DimensionResult> {
  const details: ScoreDetail[] = [];
  const isGitRepo = fileExists(path.join(rootPath, ".git")) ||
    fileExists(path.join(rootPath, ".git/HEAD"));

  // .gitignore exists and is comprehensive (+25)
  const gitignorePath = path.join(rootPath, ".gitignore");
  if (fileExists(gitignorePath)) {
    const content = readFileContent(gitignorePath);
    const lines = content
      .split("\n")
      .filter((l) => l.trim() && !l.startsWith("#"));
    const isComprehensive = lines.length >= 5;
    details.push({
      label: "Gitignore",
      score: isComprehensive ? 25 : 15,
      maxScore: 25,
      reason: isComprehensive
        ? `.gitignore is comprehensive (${lines.length} rules)`
        : `.gitignore exists but is minimal (${lines.length} rules)`,
    });
  } else {
    details.push({
      label: "Gitignore",
      score: 0,
      maxScore: 25,
      reason:
        "No .gitignore — agents may commit build artifacts or secrets",
    });
  }

  // Commit history (+25)
  if (isGitRepo) {
    const commitCount = getCommitCount(rootPath);
    let historyScore: number;
    if (commitCount >= 10) historyScore = 25;
    else if (commitCount >= 3) historyScore = 15;
    else if (commitCount >= 1) historyScore = 5;
    else historyScore = 0;

    details.push({
      label: "Commit History",
      score: historyScore,
      maxScore: 25,
      reason:
        commitCount >= 10
          ? `Healthy commit history (${commitCount} commits)`
          : commitCount > 0
            ? `Sparse commit history (${commitCount} commits) — more granular history helps agents understand evolution`
            : "No commits found",
    });
  } else {
    details.push({
      label: "Commit History",
      score: 0,
      maxScore: 25,
      reason: "Not a git repository",
    });
  }

  // Branch protection / PR workflow evidence (+20)
  const hasPRWorkflow =
    fileExists(path.join(rootPath, ".github/pull_request_template.md")) ||
    fileExists(path.join(rootPath, ".github/PULL_REQUEST_TEMPLATE.md")) ||
    fileExists(path.join(rootPath, "CODEOWNERS")) ||
    fileExists(path.join(rootPath, ".github/CODEOWNERS"));

  // Also check if CI workflows exist as evidence of PR workflow
  let hasCIWorkflow = false;
  const workflowDir = path.join(rootPath, ".github/workflows");
  if (fileExists(workflowDir)) {
    hasCIWorkflow = true;
  }

  details.push({
    label: "PR Workflow",
    score: hasPRWorkflow ? 20 : hasCIWorkflow ? 10 : 0,
    maxScore: 20,
    reason: hasPRWorkflow
      ? "PR workflow evidence found (templates, CODEOWNERS)"
      : hasCIWorkflow
        ? "CI workflows found but no PR templates"
        : "No PR workflow evidence — helps agents understand contribution process",
  });

  // Conventional commits (+15)
  if (isGitRepo) {
    const conventionalScore = checkConventionalCommits(rootPath);
    details.push({
      label: "Commit Style",
      score: conventionalScore.score,
      maxScore: 15,
      reason: conventionalScore.reason,
    });
  } else {
    details.push({
      label: "Commit Style",
      score: 0,
      maxScore: 15,
      reason: "Not a git repository",
    });
  }

  // No large binary files (+15)
  if (isGitRepo) {
    const binaryResult = checkLargeFiles(rootPath);
    details.push({
      label: "Large Files",
      score: binaryResult.score,
      maxScore: 15,
      reason: binaryResult.reason,
    });
  } else {
    details.push({
      label: "Large Files",
      score: 15,
      maxScore: 15,
      reason: "Not a git repository (no tracked files to check)",
    });
  }

  const totalScore = details.reduce((sum, d) => sum + d.score, 0);
  return { name: "Git Hygiene", score: totalScore, maxScore: 100, details };
}

function getCommitCount(rootPath: string): number {
  try {
    const result = execSync("git rev-list --count HEAD", {
      cwd: rootPath,
      stdio: ["pipe", "pipe", "pipe"],
      timeout: 5000,
    });
    return parseInt(result.toString().trim(), 10) || 0;
  } catch {
    return 0;
  }
}

function checkConventionalCommits(rootPath: string): {
  score: number;
  reason: string;
} {
  try {
    const result = execSync('git log --oneline -20 --format="%s"', {
      cwd: rootPath,
      stdio: ["pipe", "pipe", "pipe"],
      timeout: 5000,
    });
    const messages = result.toString().trim().split("\n");
    if (messages.length === 0) return { score: 0, reason: "No commits" };

    const conventionalPattern =
      /^(feat|fix|docs|style|refactor|perf|test|chore|ci|build|revert)(\(.+\))?!?:\s/;
    const conventional = messages.filter((m) =>
      conventionalPattern.test(m)
    ).length;
    const ratio = conventional / messages.length;

    if (ratio >= 0.7) {
      return {
        score: 15,
        reason: `Conventional commits used (${Math.round(ratio * 100)}% of recent commits)`,
      };
    } else if (ratio >= 0.3) {
      return {
        score: 8,
        reason: `Some conventional commits (${Math.round(ratio * 100)}% of recent commits)`,
      };
    }
    return {
      score: 3,
      reason:
        "Non-conventional commit messages — structured messages help agents understand change history",
    };
  } catch {
    return { score: 0, reason: "Could not read commit history" };
  }
}

function checkLargeFiles(rootPath: string): {
  score: number;
  reason: string;
} {
  try {
    const result = execSync(
      'git ls-files | head -500 | xargs -I{} git ls-files -s "{}" 2>/dev/null',
      {
        cwd: rootPath,
        stdio: ["pipe", "pipe", "pipe"],
        timeout: 10000,
      }
    );
    const lines = result.toString().trim().split("\n");
    const largeFiles = lines.filter((l) => {
      const parts = l.split(/\s+/);
      const size = parseInt(parts[3] ?? "0", 10);
      return size > 1_000_000; // 1MB
    });

    if (largeFiles.length === 0) {
      return { score: 15, reason: "No large files tracked in git" };
    }
    return {
      score: 5,
      reason: `${largeFiles.length} large file(s) tracked — consider using Git LFS`,
    };
  } catch {
    // Fallback: just check if .gitattributes with LFS exists
    if (fileExists(path.join(rootPath, ".gitattributes"))) {
      const attrs = readFileContent(path.join(rootPath, ".gitattributes"));
      if (attrs.includes("lfs")) {
        return { score: 15, reason: "Git LFS configured for large files" };
      }
    }
    return { score: 10, reason: "Could not check for large tracked files" };
  }
}
