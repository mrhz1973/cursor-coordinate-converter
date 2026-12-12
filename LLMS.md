# LLMS — GIS Tool

## What this project is

TMART GIS tool is a single-file HTML GIS utility. The deliverable is `coordinate_converter Claude.html`. There is no build step and no bundler.

## Where to start

| Need | Go to |
|---|---|
| Operational bootstrap (CORE BOOT) | [`README.md`](README.md) — AI-BOOT block |
| Current live state | [`docs/FRONTIER.md`](docs/FRONTIER.md) |
| Project method | [`docs/OPERATING_MEMORY.md`](docs/OPERATING_MEMORY.md) §4 |
| Execution guards (on demand) | [`docs/method-rules/`](docs/method-rules/) — not a bootstrap preload |
| Execution evidence (on demand) | [`docs/runtime/LAST_EXECUTION_REPORT.md`](docs/runtime/LAST_EXECUTION_REPORT.md) — FRONTIER prevails |
| Architecture constraints | [`docs/OPERATING_MEMORY.md`](docs/OPERATING_MEMORY.md) §2 · [`docs/roadmap.md`](docs/roadmap.md) §4 |
| Plan / backlog | [`docs/work-units/WU-0005-0009-roadmap.md`](docs/work-units/WU-0005-0009-roadmap.md) |
| Legacy history (audit only) | `docs/checkpoint.md` · `docs/session-geolocalizzazione-e-mappa.md` |

ChatGPT handles orchestration and implementation directly. Follow README AI-BOOT for `agg` and the current execution report.

Historical notes and past templates are for reference only. Historical Markdown uses neutral labels for retired tooling and updated paths. For literal quotations, original paths and attribution, consult the [original tree](https://github.com/mrhz1973/cursor-coordinate-converter/tree/da4ce7741774581cc49607d3eb913a6bc10d9112). The [obsolete context dump](https://github.com/mrhz1973/cursor-coordinate-converter/blob/da4ce7741774581cc49607d3eb913a6bc10d9112/repomix-output.xml) is archived there.

## Key constraints for implementers

- Do not split the single HTML file prematurely.
- Do not introduce a build step or bundler.
- Do not make silent network calls.
- Do not request GPS at startup.
- Run a syntax check after editing inline JS.
- Commit selectively — never `git add .` in autosync; never include the monolith in memory autosync.
- Gate any destructive or irreversible action.
