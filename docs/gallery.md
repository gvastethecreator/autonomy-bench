# Gallery viewer

Preview the public stage (`gallery/index.html`) with `vp run dev`. Edit the viewer in `scripts/gallery-viewer.html`; `vp run gallery -- --viewer` copies it to `gallery/index.html` and also rebuilds `catalog.json`. After you regenerate `gallery/`, commit and push to `main` so CI validates it. Production deploys are manual through the **CI** workflow's `workflow_dispatch`, or with local `vp run deploy`.

## Navigation

The gallery opens the selected take in Single. The left panel holds the four views, prompt levels and models. The stage fills the window height on the right. Clicking the brand mark returns to Single. The viewer reports playback checks so you can judge the visuals yourself. The catalog contains no scores or rankings.

The viewer has four modes: Single, Models, ABC, and Compare. It does not load voting data. The existing `/api/votes` service and stored votes remain available independently of the viewer.

## Layout

The global title uses 🎢 with `Rollercoaster Bench`. A selected benchmark uses its desaturated experiment emoji plus `{benchmark} Bench`.

Only the live suite appears in the gallery. Ant Colony and Fireworks are suspended in [`.archives`](../.archives/README.md), with their definitions and published takes preserved. Historical finalized runs remain intact.

The Astra Light variant keeps the `gpt-6-astra-light` id and records the harness reasoning level as `low`. Token details read the measured Codex session counters, including cached input, without adding cache or reasoning output twice to the total.

The left sidebar holds the A/B/C prompt-level buttons (**A Raw**, **B +Autonomy**, **C +Showcase**; the take count is in the tooltip) and models. Compact (or `[`) collapses the sidebar to an icon rail. On narrow screens it becomes a horizontal model strip above the stage. The model list shows every model with a take in the selected benchmark, in **Newest releases** order by default. **By provider** groups the models, with the newest releases first within each group and the group with the newest release at the top. The comparison selectors and model navigation follow release order. Release dates and source links live in `scripts/model-meta.mjs`; reasoning variants share their base model date, ties use the model name, and models without a confirmed date appear first. Rows show the brand and model name. Models without a take at the current level stay in the list, dimmed. The status bar shows the available A/B/C levels. The list keeps its scrollbar space reserved, and the thumb shows only on hover or focus, so rows never shift. Changing level keeps the chosen model; the stage says the take did not land instead of switching models. **Search models** (or `/`) filters the list, and Enter opens the first match. A gold **NEW** badge marks models in the list and on takes, including Compare when space permits. It appears for the first 15 days from the release date of the base model (UTC). Models with an unknown or future release date get no badge. In Models view, click a model to hide or show it; a dimmed model has nothing to show. In ABC, clicking a model shows its ladder. In Compare, clicking a model opens its playable take in Single for the active benchmark and level. Only Single and ABC mark a current model in the list, and the list scrolls to keep it in view. Above the list, a counter plus an **All / Only** button selects every model or collapses the selection to the focused model. Anime.js layout animates models that enter or leave that list.

Each take has a top toolbar: the model name, the prompt in small type, then Reload, Copy prompt, HTML, and Receipt. In a multi-take view those actions belong to that take. If the toolbar is tight, the actions show as icons. A custom tooltip names each icon. Reload refreshes that take's iframe.

When a model has takes at multiple reasoning efforts, the sidebar and comparison pickers list the variants separately. For example, `gpt-6.3-astra-low` and `gpt-6.3-astra-max` share a release date and have distinct takes. The original requested model stays in the receipt.

Single fills the stage. Read duration and output tokens together in the status bar. Measured output comes from the harness's `tokenUsage.output_tokens`. A total alone cannot establish output tokens. The HTML estimate (`chars ÷ 4`) measures file size in approximate tokens and can include bundled libraries. Open **Receipt** for the full usage breakdown.

Generation and playback are separate. A completed generation can deliver HTML that fails to play. A matching `quality-v2` evaluation checks loading, the core experience, expected behavior and runtime stability. Playback remains unverified if the evaluation is missing, incomplete or tied to different HTML. A passing check covers the captured observation window only.

In Models grid or columns, that toolbar holds the model and its actions; the prompt is not repeated on every card (it is the same for all of them and sits in the level button tooltip). In Single, when the take is narrower than 720px, the actions show as icons with tooltips. The receipt status bar sits on the bottom edge of each card. Opening **Receipt** loads `receipt.json` for that take. The panel shows the take's notes and the raw receipt. A gold **fixed** badge means the HTML was repaired after generation so it runs in the public gallery. Multi-take cards also have **Open full size**, which opens that take in Single.

Post-generation repairs use an amendment run with the original generation statistics and source hashes. The frozen source run stays intact. Publish the amendment or rebuild with `--viewer` to keep the repaired take; publishing the source run restores its raw output.

Models view shows a small still of each playable take (`thumb.jpg` beside that take's `index.html`). Hover or focus a card to loop its muted three-second video. Tap a card to start or stop the preview. In Single, hover a different model in the desktop sidebar to preview it beside the current ride. Only one clip plays at a time. Leaving stops the clip. Reduced motion disables automatic previews. Static takes keep their thumbnail. Single, ABC, and Compare still load the few takes on stage.

Open HTML or receipt panels stack on the right, one panel per take. If more than one panel is open, the stack scrolls and each panel keeps the same height.

Choose **Single**, **Models**, **ABC** or **Compare** directly in the panel. **View options** holds the GitHub link, **Filters** (prompt version only when a benchmark has more than one, optional month, and optional run; a badge counts the active month and run filters), **Layout** (Columns, Grid, or Rows, only where a view needs a layout), **Fit** (Fill or Fit), and **?** for the keyboard shortcuts. Icons are filled shapes; arrows, checks, and code marks stay as bold strokes. The benchmark selector appears above the levels when the catalog has more than one live experiment. Month defaults to all months for the selected prompt version. Pick a month to narrow. If more than one run matches, Filters also lists those runs. Omit `date` to keep runs combined.

## Compare

Compare shows two or three takes side by side. The sidebar collapses to give the previews more room. You can expand it with `[`. Fit keeps the 16:10 preview shape.

Choose a level in the shared toolbar to put every visible take on the same prompt. Use an individual column's A/B/C controls to compare different prompts. **Reload all** restarts the visible takes through the load queue. Each page controls its own playback, so the first frames may appear at different times. Each column also has its own Reload, Copy prompt, HTML and Receipt actions. A missing take shows the prompt.

If a listed model has no playable HTML for the current filters, the stage typesets the prompt instead of faking a preview.

Default experiment order follows the live suite. Rollercoaster is first. The catalog lists every live suite bench, including benches with no published takes yet.

## Motion

Title, toast, Copy/Copied, Compact/Expand, stack headings, and the experiment/Filters/View/Fit chips scramble with Anime.js when their copy changes. Shared prefix and suffix stay still. Every view change also animates the stage shell and eligible short text: headings, labels, controls, summary cards, and status items. Long prompts, source code, and receipt JSON stay still for scan speed.

The panel enters in stages. The next take’s thumbnail fades into the live ride when the frame is ready. The transition has explicit `exit`, `enter`, `loading`, and `idle` phases. New iframes are rendered with `data-src`. The load queue cannot assign `src` until the exit, title, navigation, stage, and text animations for the current transition have settled. Reload follows the same rule after its loader animation. Source and receipt stacks keep the same panel for a take (`model::level`) so scroll, highlight, and copy state survive chrome updates; they still animate open and closed. Tooltips use the same snap curve. The model list uses Anime.js `createLayout` when a benchmark, month, or run change adds or removes models. `prefers-reduced-motion` skips travel, renders text immediately, and then starts the iframe queue.

## Shortcuts

- `←` / `→` step to the previous or next model in Single and ABC
- `1` / `2` / `3` select prompt level A / B / C
- `/` searches models
- `p` copies the focused take's prompt (toast + Copied)
- `h` toggles that take's HTML panel
- `r` toggles that take's receipt panel
- `[` toggles the compact sidebar
- `?` opens the shortcut list

Shortcuts still work while a closed picker button has focus.

## Query

Shareable keys: `experiment`, `level`, `model`, `mode` (`single`, `models`, `ladder`, `compare`), `slots`, `arrange`, `scale`, `prompt`, `month`, `date`, `film` (`compact` or `open`).

A query without `mode` opens Single. Removed destinations also open Single. Compare links store up to three comma-separated `model~benchmark~level` triplets in `slots`. For example, `?mode=compare&slots=gpt-6.3-astra-low~rollercoaster~B,gpt-6.3-astra-max~rollercoaster~B` opens both efforts at level B. Single omits `mode` and `arrange`.

`date` pins a single run. Multi-take views can be columns, grid, or rows, with Fill or Fit (virtual 1280×800) scale.
