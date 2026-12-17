# CodeBase — SQL Learning Studio

An interactive SQL learning site built from the *SQL Complete Notes*. It covers PostgreSQL, SQL Server and Oracle, with banking and enterprise examples throughout.

- **50 lessons in 10 modules**, from SQL basics to the questions asked in 2–4 year interviews
- **Capstone project: a bank's credit card system** (7 lessons). It covers design, schema scripts for all three databases, utilisation and spend queries, missed-payment streaks, fraud detection, a locking authorisation procedure, an audit trigger, and query plans. Every query runs on the `bank` practice database (`content/datasets/bank.sql`).
- **12 interactive visuals**:
  - DB architecture, logical query order, joins (Venn and row-by-row)
  - set operators, GROUP BY / HAVING, NULL three-valued logic, window frames
  - COMMIT / ROLLBACK, ER diagram, normalization, full scan vs B-tree seek
- **Real SQL in the browser.** SQLite runs as WebAssembly through sql.js. Every result shown is produced by actually running the query; nothing is faked.
- **Practice centre**:
  - 14 SQL challenges, checked automatically against the expected result
  - 35 MCQs grouped by module
  - 4 project assignments with self-review checklists
- **Glossary** of 73 linked terms, plus global search (`Ctrl/⌘ K` or `/`)
- **Saved in this browser** with localStorage: progress, bookmarks, recently viewed, reading position and dark/light theme. No backend and no login.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build → dist/
npm run preview    # serve dist/ locally
npm run validate   # check all content; exits non-zero on problems
```

Requires Node 20 or newer.

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository (branch `main`).
2. Open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push again. `.github/workflows/deploy.yml` validates the content, builds the site and publishes it.

The site works at `https://<user>.github.io/<repo>/` with no configuration:

- `vite.config.ts` uses `base: './'`.
- Routing uses hash URLs (`#/learn/...`), so a page refresh never hits a 404.
- The SQLite `.wasm` file is loaded relative to the deployed folder.

## Project structure

```
content/                    ← all learning content (edit here, not in src/)
  categories.json
  sql/<NN-module>/_module.json
  sql/<NN-module>/<NN-topic>.md
  glossary.json
  practice/challenges.json · quizzes.json · assignments.json
  datasets/company.sql      ← seed for the general practice database
  datasets/bank.sql         ← CodeBase Bank: credit card project database (use dataset=bank)
scripts/build-content.ts    ← parses + validates content → src/generated/*.json
src/
  components/content/       ← Blocks renderer, CodeBlock, CodeTabs, SqlRunner, DataTable
  components/diagrams/      ← the interactive visuals (lazy-loaded)
  components/layout/        ← AppShell, SearchPalette
  pages/                    ← Home, Library, TopicPage, Practice, Glossary, NotFound
  lib/                      ← content access, progress (localStorage), sqlEngine, theme
```

Content is kept separate from the UI. The build script validates every file with zod. A topic with invalid frontmatter is **skipped and reported**, so it cannot break the site. `npm run validate` turns those reports into a failing exit code for CI.

## Writing a lesson

Create `content/sql/<module-folder>/<NN-slug>.md`:

```markdown
---
title: Window Functions
order: 3
summary: Ranking, LAG/LEAD and running totals without collapsing rows.
difficulty: advanced          # beginner | intermediate | advanced
minutes: 8
tags: [window, rank, lag]
takeaways:
  - ROW_NUMBER never ties; RANK skips after ties; DENSE_RANK does not.
related: [sql/advanced-sql/common-table-expressions-cte]
---

## Ranking functions
Normal **markdown**, tables and lists.
```

### Extra syntax

| What | Syntax |
|---|---|
| Callout | `:::tip Optional title` … `:::` (also `note`, `warning`, `important`, `definition`, `example`) |
| Expected output table | wrap a markdown table in `:::output` … `:::` |
| Interview Q&A (accordion) | `:::qa Your question?` … answer … `:::` |
| Expandable deep dive | `:::advanced Title` … `:::` |
| Per-database tabs | consecutive fences ```` ```sql db=postgres ````, ```` ```sql db=sqlserver ````, ```` ```sql db=oracle ```` |
| Runnable example | ```` ```sql runnable title="Try it" dataset=company ```` |
| Interactive visual | ```` ```diagram ```` containing `{"name":"join-visualizer","props":{}}` |

Valid diagram names are listed in `src/content/diagram-names.ts`. Runnable examples run on SQLite, so use syntax that SQLite understands (window functions, CTEs, RIGHT/FULL JOIN and JSON all work).

### Adding practice

- **Challenge** (`content/practice/challenges.json`): `solution` is run in the browser and its result is compared with the learner's result, by values only. Set `orderMatters: true` when the prompt asks for a specific order.
- **Quiz**: `answer` is the zero-based index of the correct option.
- **Dataset**: add a `.sql` file under `content/datasets/` and register it in `src/lib/sqlEngine.ts`.

## Tech

React 19, TypeScript, Vite, Tailwind CSS v4, Motion, sql.js (SQLite WASM), highlight.js, Fuse.js, zod and lucide icons.
