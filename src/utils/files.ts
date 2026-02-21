import fs from "node:fs";
import path from "node:path";
import type { FileInfo } from "../types.js";

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  ".svn",
  ".hg",
  "dist",
  "build",
  "out",
  ".next",
  ".nuxt",
  "__pycache__",
  ".pytest_cache",
  "coverage",
  ".nyc_output",
  "vendor",
  ".bundle",
  "target",
  "bin",
  "obj",
  ".idea",
  ".vscode",
  ".DS_Store",
  "tmp",
  ".cache",
  ".parcel-cache",
  ".turbo",
]);

const BINARY_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".bmp",
  ".ico",
  ".svg",
  ".webp",
  ".mp3",
  ".mp4",
  ".wav",
  ".avi",
  ".mov",
  ".pdf",
  ".zip",
  ".tar",
  ".gz",
  ".rar",
  ".7z",
  ".exe",
  ".dll",
  ".so",
  ".dylib",
  ".woff",
  ".woff2",
  ".ttf",
  ".eot",
  ".otf",
  ".lock",
]);

export function collectFiles(rootPath: string): FileInfo[] {
  const files: FileInfo[] = [];
  walk(rootPath, rootPath, files);
  return files;
}

function walk(dir: string, rootPath: string, files: FileInfo[]): void {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    if (entry.name.startsWith(".") && entry.name !== ".gitignore" && entry.name !== ".editorconfig" && entry.name !== ".eslintrc.json" && entry.name !== ".eslintrc.js" && entry.name !== ".eslintrc.yml" && entry.name !== ".prettierrc" && entry.name !== ".prettierrc.json") {
      if (entry.isDirectory()) continue;
    }

    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      walk(fullPath, rootPath, files);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (BINARY_EXTENSIONS.has(ext)) continue;

      try {
        const stat = fs.statSync(fullPath);
        const content = fs.readFileSync(fullPath, "utf-8");
        const lines = content.split("\n").length;
        files.push({
          path: fullPath,
          relativePath: path.relative(rootPath, fullPath),
          size: stat.size,
          lines,
          extension: ext,
        });
      } catch {
        // Skip files we can't read
      }
    }
  }
}

export function readFileContent(filePath: string): string {
  try {
    return fs.readFileSync(filePath, "utf-8");
  } catch {
    return "";
  }
}

export function fileExists(filePath: string): boolean {
  return fs.existsSync(filePath);
}

export function directoryExists(dirPath: string): boolean {
  try {
    return fs.statSync(dirPath).isDirectory();
  } catch {
    return false;
  }
}

export function listDirectory(dirPath: string): string[] {
  try {
    return fs.readdirSync(dirPath);
  } catch {
    return [];
  }
}
