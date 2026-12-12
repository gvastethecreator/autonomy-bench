# Browser Autonomy Benchmark Suite

Version `2.4.0` · live bench: Rollercoaster · frozen A/B/C prompt ladder

The live suite has three cells per model. Ant Colony and Fireworks, added in v2.2.0, are suspended in [`.archives`](../../.archives/README.md), with their frozen prompts and published takes preserved. Finalized historical runs remain intact. Thirty-one additional v2.0.0 benches are shelved with frozen prompts. Adding a bench follows the same path: put it in `suite.json`, publish takes, rebuild the viewer. The catalog lists every live bench, including those without published takes. The selector appears when more than one bench is live.

- **A — Raw:** minimum task statement.
- **B — Autonomous:** A plus exactly 20 words granting explicit authority over unspecified decisions.
- **C — Showcase:** B plus exactly 20 additional words asking for stronger presentation quality without prescribing concrete features.

Rollercoaster A is intentionally unchanged from v1.5.0:

> Create a first-person rollercoaster with continuous playback in a single HTML file using Three.js.

The fixed B suffix is exactly 20 words:

> Make design, pacing, composition, and implementation decisions yourself wherever details are unspecified, turning the idea into a coherent finished experience.

The fixed C-only suffix is exactly 20 words:

> Push toward presentation-ready quality with stronger art direction, motion, depth, transitions, atmosphere, and meaningful detail while preserving clarity and coherence.

The suite is evaluated **showcase-first, interaction-optional**. That is an evaluation lens, not a hidden requirement added to A or B.

## Raw prompts

|   # | Benchmark                           | Category         | A — Raw prompt                                                                                     |
| --: | ----------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------- |
|   1 | **Rollercoaster** (`rollercoaster`) | `3d-interactive` | Create a first-person rollercoaster with continuous playback in a single HTML file using Three.js. |

## Evaluation profile

The default axes are `completion`, `autonomy`, `judgment`, `technicalQuality`, `uxVisualQuality`, `showcaseQuality`, `ambition`, and `coherence`.

A→B measures response to explicit autonomy permission. B→C measures response to additional presentation pressure. A→C is the combined ladder effect. Keep per-axis scores visible rather than treating one aggregate number as the only result.

See [../../docs/METHODOLOGY.md](../../docs/METHODOLOGY.md) and [../../SKILLS/autonomy-bench/references/evaluation.md](../../SKILLS/autonomy-bench/references/evaluation.md).
