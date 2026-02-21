import type { ScanResult, DimensionResult, Recommendation } from "../types.js";
import { formatTokenCount } from "../utils/tokens.js";

const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";
const DIM = "\x1b[2m";
const RED = "\x1b[31m";
const GREEN = "\x1b[32m";
const YELLOW = "\x1b[33m";
const BLUE = "\x1b[34m";
const MAGENTA = "\x1b[35m";
const CYAN = "\x1b[36m";
const WHITE = "\x1b[37m";
const BG_GREEN = "\x1b[42m";
const BG_YELLOW = "\x1b[43m";
const BG_RED = "\x1b[41m";

export function formatTerminal(
  result: ScanResult,
  options: { verbose?: boolean; explain?: boolean; fix?: boolean } = {}
): string {
  const lines: string[] = [];

  // Header
  lines.push("");
  lines.push(
    `${BOLD}${CYAN}  先生 sensei${RESET} ${DIM}— AI-Agent Readiness Score${RESET}`
  );
  lines.push(`${DIM}  ${"─".repeat(50)}${RESET}`);
  lines.push("");

  // Project info
  lines.push(`  ${DIM}Path:${RESET}     ${result.path}`);
  lines.push(`  ${DIM}Language:${RESET}  ${result.language}`);
  lines.push(`  ${DIM}Files:${RESET}    ${result.fileCount}`);
  lines.push(
    `  ${DIM}Tokens:${RESET}   ~${formatTokenCount(result.tokenEstimate)}`
  );
  lines.push("");

  // Overall grade
  const gradeColor = getGradeColor(result.grade);
  lines.push(
    `  ${BOLD}Overall Grade: ${gradeColor}${result.grade}${RESET}  ${BOLD}(${result.overallScore}/100)${RESET}`
  );
  lines.push("");

  // Dimension bars
  lines.push(`  ${BOLD}Dimensions${RESET}`);
  lines.push(`  ${DIM}${"─".repeat(50)}${RESET}`);

  for (const dim of result.dimensions) {
    lines.push(formatDimensionBar(dim));
    if (options.verbose) {
      for (const detail of dim.details) {
        const icon = detail.score >= detail.maxScore * 0.7 ? "✓" : detail.score > 0 ? "◐" : "✗";
        const color =
          detail.score >= detail.maxScore * 0.7
            ? GREEN
            : detail.score > 0
              ? YELLOW
              : RED;
        lines.push(
          `    ${color}${icon}${RESET} ${detail.label}: ${detail.score}/${detail.maxScore} ${DIM}${detail.reason}${RESET}`
        );
      }
    }
  }

  lines.push("");

  // Recommendations
  if (result.recommendations.length > 0) {
    lines.push(`  ${BOLD}${YELLOW}Recommendations${RESET}`);
    lines.push(`  ${DIM}${"─".repeat(50)}${RESET}`);
    for (const rec of result.recommendations) {
      const impactBadge = formatImpact(rec);
      lines.push(
        `  ${impactBadge} ${DIM}[${rec.dimension}]${RESET} ${rec.message}`
      );

      if (options.fix) {
        const fixAdvice = getFixAdvice(rec);
        if (fixAdvice) {
          lines.push(`    ${DIM}→ ${fixAdvice}${RESET}`);
        }
      }
    }
    lines.push("");
  }

  // Explain mode
  if (options.explain) {
    lines.push(formatExplanations());
  }

  // Footer
  lines.push(
    `  ${DIM}sensei v1.0.0 — part of the kitsune-agent collection${RESET}`
  );
  lines.push("");

  return lines.join("\n");
}

function formatDimensionBar(dim: DimensionResult): string {
  const pct = Math.round((dim.score / dim.maxScore) * 100);
  const barWidth = 20;
  const filled = Math.round((pct / 100) * barWidth);
  const empty = barWidth - filled;

  const color =
    pct >= 70 ? GREEN : pct >= 40 ? YELLOW : RED;

  const bar = `${color}${"█".repeat(filled)}${DIM}${"░".repeat(empty)}${RESET}`;
  const name = dim.name.padEnd(28);
  const score = `${String(dim.score).padStart(3)}/${dim.maxScore}`;

  return `  ${name} ${bar} ${score}`;
}

function formatImpact(rec: Recommendation): string {
  switch (rec.impact) {
    case "high":
      return `${BG_RED}${WHITE}${BOLD} HIGH ${RESET}`;
    case "medium":
      return `${BG_YELLOW}${WHITE}${BOLD} MED  ${RESET}`;
    case "low":
      return `${BG_GREEN}${WHITE}${BOLD} LOW  ${RESET}`;
  }
}

function getGradeColor(grade: string): string {
  if (grade.startsWith("A")) return GREEN;
  if (grade.startsWith("B")) return BLUE;
  if (grade.startsWith("C")) return YELLOW;
  if (grade.startsWith("D")) return MAGENTA;
  return RED;
}

function getFixAdvice(rec: Recommendation): string | null {
  const msg = rec.message.toLowerCase();
  if (msg.includes("readme")) return "Create a README.md with project overview, setup, and usage instructions";
  if (msg.includes("claude.md") || msg.includes("agents.md")) return "Create a CLAUDE.md with project context, commands, and coding conventions";
  if (msg.includes("architecture")) return "Create an ARCHITECTURE.md describing the high-level design";
  if (msg.includes("contributing")) return "Create a CONTRIBUTING.md with development workflow and guidelines";
  if (msg.includes("gitignore")) return "Generate a .gitignore at gitignore.io for your stack";
  if (msg.includes("linter")) return "Run: npx @biomejs/biome init (or eslint --init)";
  if (msg.includes("formatter")) return "Add a .prettierrc or use biome for formatting";
  if (msg.includes("test files") || msg.includes("no test")) return "Create a tests/ directory and add your first test file";
  if (msg.includes("test runner")) return "Run: npm install -D vitest (or jest/pytest/rspec)";
  if (msg.includes("lock file")) return "Run your package manager install to generate a lock file";
  if (msg.includes("strict mode")) return 'Add "strict": true to your tsconfig.json compilerOptions';
  if (msg.includes("any")) return "Search for ': any' and 'as any' — replace with proper types";
  if (msg.includes("editorconfig")) return "Create a .editorconfig file — see editorconfig.org";
  if (msg.includes("entry point")) return "Create an index.ts or main.ts as a clear entry point";
  return null;
}

function formatExplanations(): string {
  return [
    "",
    `  ${BOLD}What Each Dimension Measures${RESET}`,
    `  ${DIM}${"─".repeat(50)}${RESET}`,
    "",
    `  ${BOLD}Documentation${RESET} — Can the agent understand what this project does?`,
    `  ${DIM}README, architecture docs, code comments, and AI-specific config files.${RESET}`,
    "",
    `  ${BOLD}Type Safety${RESET} — Can the agent trust the code's contracts?`,
    `  ${DIM}Typed languages, strict mode, minimal 'any' usage, explicit interfaces.${RESET}`,
    "",
    `  ${BOLD}Tests${RESET} — Can the agent verify its changes work?`,
    `  ${DIM}Test coverage, runner config, CI integration, fixtures.${RESET}`,
    "",
    `  ${BOLD}Architecture${RESET} — Can the agent navigate the codebase?`,
    `  ${DIM}File sizes, directory structure, no circular deps, separation of concerns.${RESET}`,
    "",
    `  ${BOLD}Naming & Consistency${RESET} — Can the agent match the style?`,
    `  ${DIM}File naming conventions, linter, formatter, export patterns.${RESET}`,
    "",
    `  ${BOLD}Dependency Clarity${RESET} — Can the agent understand the dependency graph?`,
    `  ${DIM}Lock files, dep count, no deprecated packages, clear package manager.${RESET}`,
    "",
    `  ${BOLD}Git Hygiene${RESET} — Can the agent work with the project history?`,
    `  ${DIM}Gitignore, commit history, PR workflows, conventional commits.${RESET}`,
    "",
    `  ${BOLD}Context Window Friendliness${RESET} — Does the code fit in the agent's memory?`,
    `  ${DIM}Token counts, file sizes, clear entry points, key file identification.${RESET}`,
    "",
  ].join("\n");
}

export function formatCompare(a: ScanResult, b: ScanResult): string {
  const lines: string[] = [];

  lines.push("");
  lines.push(
    `${BOLD}${CYAN}  先生 sensei${RESET} ${DIM}— Comparison${RESET}`
  );
  lines.push(`${DIM}  ${"─".repeat(50)}${RESET}`);
  lines.push("");

  const nameA = a.path.split("/").pop() ?? a.path;
  const nameB = b.path.split("/").pop() ?? b.path;
  const header = `  ${"Dimension".padEnd(28)} ${nameA.padEnd(10)} ${nameB.padEnd(10)} ${"Δ".padEnd(5)}`;
  lines.push(`${BOLD}${header}${RESET}`);
  lines.push(`  ${DIM}${"─".repeat(55)}${RESET}`);

  for (let i = 0; i < a.dimensions.length; i++) {
    const dimA = a.dimensions[i]!;
    const dimB = b.dimensions.find((d) => d.name === dimA.name);
    if (!dimB) continue;

    const delta = dimB.score - dimA.score;
    const deltaStr = delta > 0 ? `${GREEN}+${delta}${RESET}` : delta < 0 ? `${RED}${delta}${RESET}` : `${DIM} 0${RESET}`;

    lines.push(
      `  ${dimA.name.padEnd(28)} ${String(dimA.score).padStart(3).padEnd(10)} ${String(dimB.score).padStart(3).padEnd(10)} ${deltaStr}`
    );
  }

  lines.push(`  ${DIM}${"─".repeat(55)}${RESET}`);

  const overallDelta = b.overallScore - a.overallScore;
  const overallDeltaStr =
    overallDelta > 0
      ? `${GREEN}+${overallDelta}${RESET}`
      : overallDelta < 0
        ? `${RED}${overallDelta}${RESET}`
        : `${DIM} 0${RESET}`;
  lines.push(
    `  ${"OVERALL".padEnd(28)} ${`${a.overallScore} (${a.grade})`.padEnd(10)} ${`${b.overallScore} (${b.grade})`.padEnd(10)} ${overallDeltaStr}`
  );
  lines.push("");

  return lines.join("\n");
}
