import path from "node:path";
import { scan, DIMENSION_KEYS } from "./scanner.js";
import type { ScanOptions } from "./types.js";
import { formatTerminal, formatCompare } from "./output/terminal.js";
import { formatJson } from "./output/json.js";
import { formatMarkdown } from "./output/markdown.js";

function parseArgs(argv: string[]): {
  command: "scan" | "compare";
  options: ScanOptions;
  comparePath?: string;
} {
  const args = argv.slice(2);
  let command: "scan" | "compare" = "scan";
  let targetPath = ".";
  let comparePath: string | undefined;
  let json = false;
  let markdown = false;
  let verbose = false;
  let explain = false;
  let fix = false;
  let dimension: string | undefined;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    switch (arg) {
      case "compare":
        command = "compare";
        if (args[i + 1]) targetPath = args[++i]!;
        if (args[i + 1]) comparePath = args[++i]!;
        break;
      case "--json":
        json = true;
        break;
      case "--markdown":
      case "--md":
        markdown = true;
        break;
      case "--verbose":
      case "-v":
        verbose = true;
        break;
      case "--explain":
        explain = true;
        break;
      case "--fix":
        fix = true;
        break;
      case "--dimension":
      case "-d":
        dimension = args[++i];
        break;
      case "--help":
      case "-h":
        printHelp();
        process.exit(0);
        break;
      case "--version":
        console.log("sensei v1.0.0");
        process.exit(0);
        break;
      default:
        if (!arg.startsWith("-") && command !== "compare") {
          targetPath = arg;
        }
    }
  }

  if (dimension && !DIMENSION_KEYS.includes(dimension)) {
    console.error(
      `Unknown dimension: "${dimension}". Valid: ${DIMENSION_KEYS.join(", ")}`
    );
    process.exit(1);
  }

  return {
    command,
    options: {
      path: path.resolve(targetPath),
      json,
      markdown,
      verbose,
      explain,
      fix,
      dimension,
    },
    comparePath: comparePath ? path.resolve(comparePath) : undefined,
  };
}

function printHelp(): void {
  console.log(`
  先生 sensei — AI-Agent Readiness Scorer

  Usage:
    sensei [path]                    Analyze a codebase (default: current directory)
    sensei compare <path1> <path2>   Compare two codebases

  Options:
    --json                           Output as JSON
    --markdown, --md                 Output as Markdown
    --verbose, -v                    Show per-file details
    --dimension, -d <name>           Score only one dimension
    --explain                        Explain what each score means
    --fix                            Show detailed fix instructions
    --help, -h                       Show this help
    --version                        Show version

  Dimensions:
    docs         Documentation completeness
    type-safety  Type system usage
    tests        Test coverage and infrastructure
    architecture File organization and structure
    naming       Naming conventions and consistency
    dependencies Dependency management
    git          Git workflow and hygiene
    context      Context window friendliness

  Examples:
    sensei                           Score current directory
    sensei ./my-project              Score a specific project
    sensei --json > report.json      Export JSON report
    sensei -d tests --verbose        Deep-dive into test score
    sensei compare ./v1 ./v2         Compare two versions
`);
}

async function main(): Promise<void> {
  const { command, options, comparePath } = parseArgs(process.argv);

  if (command === "compare") {
    if (!comparePath) {
      console.error("Usage: sensei compare <path1> <path2>");
      process.exit(1);
    }
    const [resultA, resultB] = await Promise.all([
      scan(options),
      scan({ ...options, path: comparePath }),
    ]);

    if (options.json) {
      console.log(JSON.stringify({ a: resultA, b: resultB }, null, 2));
    } else {
      console.log(formatCompare(resultA, resultB));
    }
    return;
  }

  const result = await scan(options);

  if (options.json) {
    console.log(formatJson(result));
  } else if (options.markdown) {
    console.log(formatMarkdown(result));
  } else {
    console.log(
      formatTerminal(result, {
        verbose: options.verbose,
        explain: options.explain,
        fix: options.fix,
      })
    );
  }
}

main().catch((err: unknown) => {
  console.error("Error:", err instanceof Error ? err.message : err);
  process.exit(1);
});
