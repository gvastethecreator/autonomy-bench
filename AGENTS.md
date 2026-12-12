# Rollercoaster Bench

Coordinator for frozen browser-autonomy cells. Workers get only their cell packet. Do not send evaluation expectations to a worker.

Use Vite+ (`vp`) and keep the declared package manager. Start with [commands](docs/commands.md) and the [cell workflow](SKILLS/autonomy-bench/SKILL.md). See [contributions](CONTRIBUTING.md) for new benchmarks or donated takes and the [code map](docs/codemap/codemap.md) for implementation boundaries.

Edit `scripts/gallery-viewer.html` and run `vp run gallery -- --viewer` to regenerate `gallery/index.html` and `gallery/catalog.json`. Preserve frozen prompts under `gallery/` and `runs/`.

## Hard rules

- Never expand a frozen prompt before dispatch.
- One fresh context per cell. Cells do not share a conversation.
- Record only observable provenance. Unknown stays `not captured`.
- Measure generation time (`startedAt`, `completedAt`, `durationMs`) and token spend (`tokenUsage`) from the harness or CLI. Do not invent those numbers.
- Preserve unrelated dirty-tree changes.
- Models are always listed newest release first by default. A new model with no date in `scripts/model-meta.mjs` sorts on top; add its real release date there when known. Never let a new model land at the end.

## Project references

GitHub Issues and the linked GitHub Project hold live state. Keep synchronized mirrors in `.scratch/`. See [tracker workflow](docs/agents/issue-tracker.md), [triage labels](docs/agents/triage-labels.md) and [domain terms](docs/agents/domain.md).
