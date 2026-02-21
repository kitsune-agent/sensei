import { describe, it, expect } from "vitest";
import path from "node:path";
import { scoreGitHygiene } from "../../src/dimensions/git-hygiene.js";
import { collectFiles } from "../../src/utils/files.js";

const GOOD = path.resolve(__dirname, "../fixtures/good-project");
const BAD = path.resolve(__dirname, "../fixtures/bad-project");

describe("Git Hygiene dimension", () => {
  it("detects .gitignore", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreGitHygiene(GOOD, files);
    const gitignoreDetail = result.details.find((d) => d.label === "Gitignore");
    expect(gitignoreDetail!.score).toBeGreaterThanOrEqual(15);
    expect(result.name).toBe("Git Hygiene");
  });

  it("checks comprehensive gitignore rules", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreGitHygiene(GOOD, files);
    const gitignoreDetail = result.details.find((d) => d.label === "Gitignore");
    expect(gitignoreDetail!.score).toBe(25);
  });

  it("penalizes missing gitignore", async () => {
    const files = collectFiles(BAD);
    const result = await scoreGitHygiene(BAD, files);
    const gitignoreDetail = result.details.find((d) => d.label === "Gitignore");
    expect(gitignoreDetail!.score).toBe(0);
  });

  it("handles non-git repos gracefully", async () => {
    const files = collectFiles(GOOD);
    const result = await scoreGitHygiene(GOOD, files);
    const historyDetail = result.details.find((d) => d.label === "Commit History");
    // fixture isn't a git repo, so commit history should be 0
    expect(historyDetail!.score).toBe(0);
  });
});
