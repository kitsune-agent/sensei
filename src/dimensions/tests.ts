import path from "node:path";
import type { DimensionResult, FileInfo, ScoreDetail } from "../types.js";
import { fileExists, readFileContent, directoryExists, listDirectory } from "../utils/files.js";
import { isSourceFile } from "../utils/language.js";

const TEST_PATTERNS = [
  /\.test\.\w+$/,
  /\.spec\.\w+$/,
  /_test\.\w+$/,
  /_spec\.\w+$/,
  /test_\w+\.\w+$/,
  /spec_\w+\.\w+$/,
];

const TEST_DIRS = ["test", "tests", "spec", "specs", "__tests__", "test_"];

export async function scoreTests(
  rootPath: string,
  files: FileInfo[]
): Promise<DimensionResult> {
  const details: ScoreDetail[] = [];

  const testFiles = files.filter(
    (f) =>
      TEST_PATTERNS.some((p) => p.test(f.relativePath)) ||
      TEST_DIRS.some((d) => f.relativePath.startsWith(d + "/"))
  );
  const sourceFiles = files.filter(
    (f) => isSourceFile(f) && !TEST_PATTERNS.some((p) => p.test(f.relativePath))
  );

  // Test files exist (+20)
  details.push({
    label: "Test Files",
    score: testFiles.length > 0 ? 20 : 0,
    maxScore: 20,
    reason:
      testFiles.length > 0
        ? `Found ${testFiles.length} test file(s)`
        : "No test files found — agents use tests to verify their changes work",
  });

  // Test-to-source ratio (+20)
  const ratio =
    sourceFiles.length > 0 ? testFiles.length / sourceFiles.length : 0;
  let ratioScore: number;
  if (ratio >= 0.5) ratioScore = 20;
  else if (ratio >= 0.3) ratioScore = 15;
  else if (ratio >= 0.1) ratioScore = 10;
  else if (testFiles.length > 0) ratioScore = 5;
  else ratioScore = 0;
  details.push({
    label: "Test Ratio",
    score: ratioScore,
    maxScore: 20,
    reason:
      ratio >= 0.5
        ? `Great test-to-source ratio (${ratio.toFixed(2)})`
        : `Test-to-source ratio is ${ratio.toFixed(2)} — aim for >0.5 so agents can verify their work`,
  });

  // Test runner configured (+15)
  const pkgJsonPath = path.join(rootPath, "package.json");
  const hasVitest = fileExists(path.join(rootPath, "vitest.config.ts")) || fileExists(path.join(rootPath, "vitest.config.js"));
  const hasJest = fileExists(path.join(rootPath, "jest.config.js")) || fileExists(path.join(rootPath, "jest.config.ts"));
  const hasMocha = fileExists(path.join(rootPath, ".mocharc.yml")) || fileExists(path.join(rootPath, ".mocharc.json"));
  const hasPytest = fileExists(path.join(rootPath, "pytest.ini")) || fileExists(path.join(rootPath, "pyproject.toml"));
  const hasRspec = fileExists(path.join(rootPath, ".rspec"));

  const hasRunner = hasVitest || hasJest || hasMocha || hasPytest || hasRspec;
  details.push({
    label: "Test Runner",
    score: hasRunner ? 15 : 0,
    maxScore: 15,
    reason: hasRunner
      ? `Test runner configured${hasVitest ? " (Vitest)" : ""}${hasJest ? " (Jest)" : ""}${hasPytest ? " (pytest)" : ""}`
      : "No test runner configured — agents need to know how to run tests",
  });

  // Test scripts in package.json/Makefile (+15)
  let hasTestScript = false;
  if (fileExists(pkgJsonPath)) {
    const pkg = readFileContent(pkgJsonPath);
    hasTestScript = pkg.includes('"test"');
  }
  if (!hasTestScript && fileExists(path.join(rootPath, "Makefile"))) {
    const makefile = readFileContent(path.join(rootPath, "Makefile"));
    hasTestScript = makefile.includes("test:");
  }
  details.push({
    label: "Test Script",
    score: hasTestScript ? 15 : 0,
    maxScore: 15,
    reason: hasTestScript
      ? "Test script defined in package.json or Makefile"
      : "No test script found — agents need a clear command to run tests",
  });

  // Fixtures/mocks directory (+15)
  const hasFixtures =
    directoryExists(path.join(rootPath, "tests/fixtures")) ||
    directoryExists(path.join(rootPath, "test/fixtures")) ||
    directoryExists(path.join(rootPath, "__fixtures__")) ||
    directoryExists(path.join(rootPath, "tests/__mocks__")) ||
    directoryExists(path.join(rootPath, "__mocks__")) ||
    directoryExists(path.join(rootPath, "spec/fixtures"));
  details.push({
    label: "Fixtures/Mocks",
    score: hasFixtures ? 15 : 0,
    maxScore: 15,
    reason: hasFixtures
      ? "Test fixtures or mocks directory found"
      : "No fixtures/mocks directory — helps agents write better tests",
  });

  // CI config references tests (+15)
  let ciRefsTests = false;
  const ciFiles = [
    ".github/workflows",
    ".gitlab-ci.yml",
    ".circleci/config.yml",
    "Jenkinsfile",
    ".travis.yml",
  ];
  for (const ci of ciFiles) {
    const ciPath = path.join(rootPath, ci);
    if (directoryExists(ciPath)) {
      const workflows = listDirectory(ciPath);
      for (const wf of workflows) {
        const content = readFileContent(path.join(ciPath, wf));
        if (content.includes("test") || content.includes("vitest") || content.includes("jest") || content.includes("pytest")) {
          ciRefsTests = true;
          break;
        }
      }
    } else if (fileExists(ciPath)) {
      const content = readFileContent(ciPath);
      if (content.includes("test")) {
        ciRefsTests = true;
      }
    }
  }
  details.push({
    label: "CI Tests",
    score: ciRefsTests ? 15 : 0,
    maxScore: 15,
    reason: ciRefsTests
      ? "CI configuration references tests"
      : "No CI test integration found — automated testing validates agent changes",
  });

  const totalScore = details.reduce((sum, d) => sum + d.score, 0);
  return { name: "Tests", score: totalScore, maxScore: 100, details };
}
