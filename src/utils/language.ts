import type { FileInfo } from "../types.js";

const LANGUAGE_MAP: Record<string, string> = {
  ".ts": "TypeScript",
  ".tsx": "TypeScript",
  ".js": "JavaScript",
  ".jsx": "JavaScript",
  ".mjs": "JavaScript",
  ".cjs": "JavaScript",
  ".py": "Python",
  ".rb": "Ruby",
  ".go": "Go",
  ".rs": "Rust",
  ".java": "Java",
  ".kt": "Kotlin",
  ".swift": "Swift",
  ".cs": "C#",
  ".cpp": "C++",
  ".c": "C",
  ".h": "C/C++",
  ".hpp": "C++",
  ".php": "PHP",
  ".ex": "Elixir",
  ".exs": "Elixir",
  ".erl": "Erlang",
  ".hs": "Haskell",
  ".scala": "Scala",
  ".clj": "Clojure",
  ".dart": "Dart",
  ".lua": "Lua",
  ".r": "R",
  ".R": "R",
  ".vue": "Vue",
  ".svelte": "Svelte",
};

export function detectPrimaryLanguage(files: FileInfo[]): string {
  const counts = new Map<string, number>();

  for (const file of files) {
    const lang = LANGUAGE_MAP[file.extension];
    if (lang) {
      counts.set(lang, (counts.get(lang) ?? 0) + 1);
    }
  }

  if (counts.size === 0) return "Unknown";

  let maxCount = 0;
  let primaryLang = "Unknown";

  for (const [lang, count] of counts) {
    if (count > maxCount) {
      maxCount = count;
      primaryLang = lang;
    }
  }

  return primaryLang;
}

export function isSourceFile(file: FileInfo): boolean {
  return LANGUAGE_MAP[file.extension] !== undefined;
}

export function isTypeScriptProject(files: FileInfo[]): boolean {
  return files.some(
    (f) => f.extension === ".ts" || f.extension === ".tsx"
  );
}
