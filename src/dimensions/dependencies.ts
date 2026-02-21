import path from "node:path";
import type { DimensionResult, FileInfo, ScoreDetail } from "../types.js";
import { fileExists, readFileContent } from "../utils/files.js";

export async function scoreDependencies(
  rootPath: string,
  _files: FileInfo[]
): Promise<DimensionResult> {
  const details: ScoreDetail[] = [];

  // Lock file exists (+20)
  const lockFiles = [
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml",
    "bun.lockb",
    "Gemfile.lock",
    "poetry.lock",
    "Pipfile.lock",
    "go.sum",
    "Cargo.lock",
    "composer.lock",
  ];
  const hasLock = lockFiles.some((f) => fileExists(path.join(rootPath, f)));
  details.push({
    label: "Lock File",
    score: hasLock ? 20 : 0,
    maxScore: 20,
    reason: hasLock
      ? "Lock file found — ensures reproducible builds"
      : "No lock file — agents may get different dependency versions",
  });

  // Dependency count (+20)
  const depCount = getDependencyCount(rootPath);
  let depScore: number;
  if (depCount === null) {
    depScore = 10;
    details.push({
      label: "Dependency Count",
      score: depScore,
      maxScore: 20,
      reason: "Could not determine dependency count",
    });
  } else if (depCount <= 20) {
    depScore = 20;
    details.push({
      label: "Dependency Count",
      score: depScore,
      maxScore: 20,
      reason: `Lean dependency tree (${depCount} direct deps)`,
    });
  } else if (depCount <= 50) {
    depScore = 15;
    details.push({
      label: "Dependency Count",
      score: depScore,
      maxScore: 20,
      reason: `Reasonable dependency count (${depCount} direct deps)`,
    });
  } else {
    depScore = 5;
    details.push({
      label: "Dependency Count",
      score: depScore,
      maxScore: 20,
      reason: `Heavy dependency tree (${depCount} direct deps) — agents must understand more APIs`,
    });
  }

  // No deprecated deps (+20)
  // Static check: look for known deprecated package patterns
  const deprecatedScore = checkForDeprecatedDeps(rootPath);
  details.push({
    label: "Dep Health",
    score: deprecatedScore.score,
    maxScore: 20,
    reason: deprecatedScore.reason,
  });

  // Monorepo tools (+20)
  const isMonorepo = checkMonorepo(rootPath);
  if (isMonorepo.isMonorepo) {
    details.push({
      label: "Monorepo",
      score: isMonorepo.hasTools ? 20 : 5,
      maxScore: 20,
      reason: isMonorepo.hasTools
        ? `Monorepo with proper tooling (${isMonorepo.tool})`
        : "Monorepo detected but no workspace tools configured",
    });
  } else {
    details.push({
      label: "Monorepo",
      score: 20,
      maxScore: 20,
      reason: "Single-package project (no monorepo complexity)",
    });
  }

  // Package manager specified (+20)
  const pmResult = checkPackageManager(rootPath);
  details.push({
    label: "Package Manager",
    score: pmResult.score,
    maxScore: 20,
    reason: pmResult.reason,
  });

  const totalScore = details.reduce((sum, d) => sum + d.score, 0);
  return {
    name: "Dependency Clarity",
    score: totalScore,
    maxScore: 100,
    details,
  };
}

function getDependencyCount(rootPath: string): number | null {
  const pkgPath = path.join(rootPath, "package.json");
  if (fileExists(pkgPath)) {
    try {
      const pkg = JSON.parse(readFileContent(pkgPath)) as {
        dependencies?: Record<string, string>;
      };
      return Object.keys(pkg.dependencies ?? {}).length;
    } catch {
      return null;
    }
  }

  // Check Cargo.toml
  const cargoPath = path.join(rootPath, "Cargo.toml");
  if (fileExists(cargoPath)) {
    const content = readFileContent(cargoPath);
    const depsSection = content.match(
      /\[dependencies\]([\s\S]*?)(?:\[|$)/
    );
    if (depsSection?.[1]) {
      return depsSection[1].split("\n").filter((l) => l.includes("=")).length;
    }
  }

  // Check go.mod
  const goModPath = path.join(rootPath, "go.mod");
  if (fileExists(goModPath)) {
    const content = readFileContent(goModPath);
    const requireBlock = content.match(/require\s*\(([\s\S]*?)\)/);
    if (requireBlock?.[1]) {
      return requireBlock[1].split("\n").filter((l) => l.trim().length > 0).length;
    }
  }

  return null;
}

function checkForDeprecatedDeps(rootPath: string): {
  score: number;
  reason: string;
} {
  const pkgPath = path.join(rootPath, "package.json");
  if (!fileExists(pkgPath)) {
    return { score: 15, reason: "No package.json to check for deprecated deps" };
  }

  try {
    const pkg = JSON.parse(readFileContent(pkgPath)) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const allDeps = {
      ...pkg.dependencies,
      ...pkg.devDependencies,
    };

    const knownDeprecated = [
      "request",
      "node-uuid",
      "nomnom",
      "istanbul",
      "node-sass",
      "tslint",
      "popper.js",
      "uglify-js",
      "coffee-script",
    ];

    const found = Object.keys(allDeps).filter((d) =>
      knownDeprecated.includes(d)
    );
    if (found.length > 0) {
      return {
        score: 5,
        reason: `Found deprecated dependencies: ${found.join(", ")}`,
      };
    }
    return { score: 20, reason: "No known deprecated dependencies" };
  } catch {
    return { score: 10, reason: "Could not parse package.json" };
  }
}

function checkMonorepo(rootPath: string): {
  isMonorepo: boolean;
  hasTools: boolean;
  tool?: string;
} {
  const pkgPath = path.join(rootPath, "package.json");
  if (fileExists(pkgPath)) {
    const content = readFileContent(pkgPath);
    if (content.includes('"workspaces"')) {
      const hasLerna = fileExists(path.join(rootPath, "lerna.json"));
      const hasNx = fileExists(path.join(rootPath, "nx.json"));
      const hasTurbo = fileExists(path.join(rootPath, "turbo.json"));
      const hasPnpmWorkspace = fileExists(
        path.join(rootPath, "pnpm-workspace.yaml")
      );

      if (hasLerna)
        return { isMonorepo: true, hasTools: true, tool: "Lerna" };
      if (hasNx) return { isMonorepo: true, hasTools: true, tool: "Nx" };
      if (hasTurbo)
        return { isMonorepo: true, hasTools: true, tool: "Turborepo" };
      if (hasPnpmWorkspace)
        return { isMonorepo: true, hasTools: true, tool: "pnpm workspaces" };
      return { isMonorepo: true, hasTools: true, tool: "npm/yarn workspaces" };
    }
  }
  return { isMonorepo: false, hasTools: false };
}

function checkPackageManager(rootPath: string): {
  score: number;
  reason: string;
} {
  const pkgPath = path.join(rootPath, "package.json");
  if (fileExists(pkgPath)) {
    const content = readFileContent(pkgPath);
    if (content.includes('"packageManager"') || content.includes('"engines"')) {
      return {
        score: 20,
        reason: "Package manager or engines field specified",
      };
    }
    // Infer from lock file
    if (
      fileExists(path.join(rootPath, "pnpm-lock.yaml")) ||
      fileExists(path.join(rootPath, "yarn.lock")) ||
      fileExists(path.join(rootPath, "bun.lockb"))
    ) {
      return {
        score: 15,
        reason: "Package manager inferable from lock file (but not explicitly specified)",
      };
    }
    return {
      score: 5,
      reason: 'No "engines" or "packageManager" field — agents may use wrong runtime version',
    };
  }

  // Non-JS projects
  if (
    fileExists(path.join(rootPath, "go.mod")) ||
    fileExists(path.join(rootPath, "Cargo.toml")) ||
    fileExists(path.join(rootPath, "pyproject.toml")) ||
    fileExists(path.join(rootPath, "Gemfile"))
  ) {
    return {
      score: 20,
      reason: "Language-standard dependency management found",
    };
  }

  return { score: 0, reason: "No dependency management found" };
}
