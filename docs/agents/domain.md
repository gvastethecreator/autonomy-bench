# Domain docs

How engineering skills consume this repo's domain docs when exploring.

## Before exploring, read these

- **`CONTEXT.md`** at the repo root, or
- **`CONTEXT-MAP.md`** at the repo root if it exists. It points at one `CONTEXT.md` per context. Read each relevant to the topic.
- **`docs/adr/`**: ADRs that touch the area you are about to work in.

This repository is one context: the benchmark, the gallery, and the Worker. If any of these files do not exist, proceed silently. Do not flag absence or suggest creating them. `/grill-with-docs` creates them lazily when terms or decisions resolve.

## Public vs local

Tickets, task lists, and in-flight architecture spikes never live under `docs/`. Local tickets: `.scratch/autonomy-bench/issues/`. Operator architecture: `.scratch/architecture/`. `docs/adr/` is the published decision log only when README, CONTRIBUTING, or this contract treats it as public/contributor docs.

Published product docs stay where they are: `README.md`, `docs/commands.md`, `docs/gallery.md`, `docs/METHODOLOGY.md`, and `CONTRIBUTING.md`.

## Use the glossary's vocabulary

When output names a domain concept, use the `CONTEXT.md` term. Do not drift to synonyms the glossary avoids.

If the concept is missing from the glossary: inventing language the project does not use (reconsider), or a real gap (note it for `/grill-with-docs`).

## Flag ADR conflicts

If output contradicts an existing ADR, surface it. Do not silently override it.
