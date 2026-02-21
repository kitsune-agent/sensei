# 先生 sensei

**Is your codebase ready for AI?**

Sensei is a codebase AI-agent readiness scorer. It analyzes your project and tells you how easy it will be for AI coding agents (Claude Code, Cursor, Copilot, etc.) to work with it effectively.

Think of it as a linter for AI-agent-friendliness. Zero AI, pure static analysis, instant results.

```
  先生 sensei — AI-Agent Readiness Score
  ──────────────────────────────────────────────────

  Path:     /Users/you/my-project
  Language:  TypeScript
  Files:    47
  Tokens:   ~12.3K

  Overall Grade: B+ (82/100)

  Documentation              ████████████████░░░░ 78/100
  Type Safety                ████████████████████ 100/100
  Tests                      ██████████████░░░░░░ 70/100
  Architecture               ████████████████████ 95/100
  Naming & Consistency       ████████████████░░░░ 80/100
  Dependency Clarity         ████████████████████ 90/100
  Git Hygiene                ██████████████░░░░░░ 65/100
  Context Window             ████████████████████ 85/100

  Recommendations
  ──────────────────────────────────────────────────
   HIGH  [Documentation] No CLAUDE.md — agents work much better with explicit instructions
   MED   [Tests] Test-to-source ratio is 0.25 — aim for >0.5
   LOW   [Git Hygiene] Non-conventional commit messages
```

## Install

```sh
npm install -g @kitsune-agent/sensei
```

Or run directly:

```sh
npx @kitsune-agent/sensei
```

## Usage

```sh
sensei [path]                    # Analyze current dir or given path
sensei --json                    # JSON output
sensei --markdown                # Markdown output
sensei --verbose                 # Show per-check details
sensei --dimension docs          # Score only one dimension
sensei --explain                 # Explain what each score means
sensei --fix                     # Show detailed fix instructions
sensei compare <path1> <path2>   # Compare two codebases
```

## Dimensions

Sensei scores your codebase across 8 dimensions, each weighted 0-100:

### Documentation (0-100)

Can the agent understand what this project does?

| Check | Points | Why it matters |
|-------|--------|----------------|
| README exists with content | +20 | First thing agents read to understand the project |
| CLAUDE.md / AGENTS.md / CURSOR.md | +15 | Explicit instructions for AI agents |
| Architecture docs (ARCHITECTURE.md, docs/) | +15 | Agents need to understand system design |
| Doc comments on exports | +20 | Agents use these to understand function purpose |
| Healthy comment density (0.5-5%) | +15 | Comments explain intent, not just what |
| Contributing guide | +15 | Helps agents understand project conventions |

### Type Safety (0-100)

Can the agent trust the code's contracts?

| Check | Points | Why it matters |
|-------|--------|----------------|
| TypeScript/typed language | +30 | Agents make significantly fewer errors with types |
| Strict mode enabled | +20 | Stricter checking = fewer agent mistakes |
| No `any` usage | +20 | `any` hides information agents need |
| Interface/type definitions | +15 | Explicit types help agents understand data shapes |
| Generic types used | +15 | Generics encode relationships agents can follow |

### Tests (0-100)

Can the agent verify its changes work?

| Check | Points | Why it matters |
|-------|--------|----------------|
| Test files exist | +20 | Agents need tests to validate their changes |
| Test-to-source ratio >0.5 | +20 | Higher coverage = safer agent modifications |
| Test runner configured | +15 | Agents need to know how to run tests |
| Test scripts in package.json | +15 | Clear commands for agents to execute |
| Fixtures/mocks directory | +15 | Helps agents write better tests |
| CI references tests | +15 | Automated validation of agent changes |

### Architecture (0-100)

Can the agent navigate the codebase?

| Check | Points | Why it matters |
|-------|--------|----------------|
| Average file < 300 lines | +25 | Large files are hard for agents to navigate |
| Max file < 1000 lines | +15 | God files confuse agents and eat context |
| Clear directory structure | +20 | Agents expect conventional project layouts |
| No circular imports | +20 | Circular deps break agent module understanding |
| Separation of concerns | +20 | Organized modules are easier to navigate |

### Naming & Consistency (0-100)

Can the agent match the style?

| Check | Points | Why it matters |
|-------|--------|----------------|
| Consistent file naming | +25 | Agents may produce mismatched names |
| Consistent export patterns | +20 | Pick one pattern for consistency |
| Linter configured | +20 | Agents can follow consistent style |
| Formatter configured | +20 | Agent output will match project style |
| .editorconfig exists | +15 | Consistent editor behavior across tools |

### Dependency Clarity (0-100)

Can the agent understand the dependency graph?

| Check | Points | Why it matters |
|-------|--------|----------------|
| Lock file exists | +20 | Reproducible builds for agents |
| Reasonable dep count (<50) | +20 | Fewer APIs for agents to understand |
| No deprecated dependencies | +20 | Deprecated deps have poor documentation |
| Monorepo tools (if applicable) | +20 | Proper tooling for complex structures |
| Package manager specified | +20 | Agents may use wrong runtime version |

### Git Hygiene (0-100)

Can the agent work with the project history?

| Check | Points | Why it matters |
|-------|--------|----------------|
| Comprehensive .gitignore | +25 | Prevents agents from committing artifacts |
| Healthy commit history | +25 | Granular history helps agents understand evolution |
| PR workflow evidence | +20 | Helps agents understand contribution process |
| Conventional commits | +15 | Structured messages help agents parse history |
| No large binary files | +15 | Binaries waste context and slow operations |

### Context Window Friendliness (0-100)

Does the code fit in the agent's memory?

| Check | Points | Why it matters |
|-------|--------|----------------|
| Total tokens < 100K | +25 | Fits in a single context window |
| Average file < 500 tokens | +25 | Easy for agents to process individual files |
| Entry points identifiable | +20 | Agents need to know where to start |
| Config at root level | +15 | Standard config location |
| Key files identifiable | +15 | Conventional file organization |

## Grading Scale

| Grade | Score | Meaning |
|-------|-------|---------|
| A+ | 95-100 | Agent paradise — fully optimized |
| A | 90-94 | Excellent — agents will be highly effective |
| B+ | 80-89 | Good — agents can work well with minor gaps |
| B | 75-79 | Decent — some friction points for agents |
| C+ | 65-74 | Fair — agents will struggle in areas |
| C | 60-64 | Below average — significant agent friction |
| D | 40-59 | Poor — agents will frequently fail |
| F | <40 | Not ready — major rework needed |

## Compare Mode

Track improvement over time:

```sh
sensei compare ./v1 ./v2
```

```
  Dimension                    v1         v2         Δ
  ───────────────────────────────────────────────────────
  Documentation                45         78        +33
  Type Safety                  30        100        +70
  Tests                        20         70        +50
  OVERALL                      52 (D+)    82 (B+)  +30
```

## Philosophy

AI agents are not magic. They need context, types, and structure to be effective. Sensei tells you where your codebase falls short.

**Anti-patterns that hurt AI agents:**

- God files (1000+ lines) that blow context windows
- No types — agents guess wrong constantly
- Circular dependencies — agents can't reason about module boundaries
- No tests — agents can't verify their changes
- No README or docs — agents have no starting context
- Inconsistent naming — agents produce mismatched code

**What makes a codebase AI-ready:**

- Types everywhere, strict mode on
- Small, focused files (<300 lines)
- Clear entry points and directory structure
- Tests with a runner and CI integration
- A CLAUDE.md with project-specific instructions
- Consistent formatting with automated tools

## Technical Details

- **Zero runtime dependencies** — Node.js built-ins only
- **Fast** — completes in <2 seconds for medium projects
- **Language-agnostic** — works on any codebase (JS, TS, Python, Go, Rust, etc.)
- **Pure static analysis** — no AI, no network calls, fully deterministic
- Token estimation uses chars/4 approximation

## Part of the Kitsune Agent Collection

Sensei is part of the [kitsune-agent](https://github.com/kitsune-agent) AI-free developer tools collection:

- **hachi** — Codebase context builder
- **shinobi** — Git workflow automator
- **kaze** — Fast code search
- **muda** — Dead code detector
- **sensei** — AI-agent readiness scorer

All tools share the same philosophy: deterministic analysis, zero AI, instant results.

## License

MIT
