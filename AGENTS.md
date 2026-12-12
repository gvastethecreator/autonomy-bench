# Rollercoaster Bench

Coordinator for frozen browser-autonomy cells. Workers get only their cell packet. Do not send evaluation expectations to a worker.

Root commands, suite files, and receipts: `README.md`, `docs/commands.md`, `SKILLS/autonomy-bench/SKILL.md`.
Suite additions and donated takes: `CONTRIBUTING.md`.
Code map: `docs/codemap/codemap.md`.
Gallery viewer source: `scripts/gallery-viewer.html`. `gallery/index.html` is its published copy; `vp run gallery -- --viewer` rewrites it and rebuilds `catalog.json`.
Toolchain: Vite+ (`vp`). Keep the declared package manager. Do not rewrite frozen prompts under gallery/ or runs/.

## Hard rules

- Never expand a frozen prompt before dispatch.
- One fresh context per cell. Cells do not share a conversation.
- Record only observable provenance. Unknown stays `not captured`.
- Measure generation time (`startedAt`, `completedAt`, `durationMs`) and token spend (`tokenUsage`) from the harness or CLI. Do not invent those numbers.
- Preserve unrelated dirty-tree changes.
- Models are always listed newest release first by default. A new model with no date in `scripts/model-meta.mjs` sorts on top; add its real release date there when known. Never let a new model land at the end.

## Agent skills

### Issue tracker

GitHub Issues and the linked GitHub Project hold live state. `.scratch/` holds synchronized local mirrors. See `docs/agents/issue-tracker.md`.

### Triage labels

`bug` and `enhancement` for category. `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, and `wontfix` for triage. See `docs/agents/triage-labels.md`.

### Domain docs

Single context. See `docs/agents/domain.md`.
