# Gallery viewer

[Open the gallery](https://benchmark.gvaste.dev) and pick a model in the left panel. Start in **Single** and choose **A Raw**, **B +Autonomy** or **C +Showcase**. The level tooltip shows how many takes are available. Switching levels keeps the model selected. If a take is missing, the stage shows its prompt.

## Choose a view

- **Single** plays one ride at full height. Click the brand mark to return here from any view.
- **Models** shows the selected level across models. Click a model in the sidebar to hide or show it. **Only** keeps the focused model and **All** restores the list. The counter tracks your selection.
- **ABC** shows one model across all three prompt levels. Choose another model to switch the whole set.
- **Compare** plays two or three takes side by side. Use the column selectors to change the pairing. Clicking a playable model in the sidebar opens it in Single.

### Find a model

Press `/` to search and Enter to open the first match. A dimmed model has no take at this level. Single and ABC highlight the current model and keep it in view. Press `[` to collapse the panel to icons. On narrow screens the models appear in a strip above the stage.

**Newest releases** is the default. Without a model in the URL, Single opens the first playable model in release order for the selected level and filters. **By provider** sorts each group by release date and puts the group with the newest release first. Keyboard navigation and comparison pickers follow release order. Models without confirmed dates come first. Ties use the model name.

Reasoning efforts such as Astra 6.3 Low and Max have separate entries and share the base model's release date. **NEW** appears for the first 15 days from that date (UTC), including in Compare where space permits. Unknown and future dates get no badge. See [model metadata](../scripts/model-meta.mjs) for dates and sources.

### Filter and arrange takes

Open **View options** for GitHub, shortcuts and display controls.

- **Filters** offers a prompt version when several exist. All months are selected by default. Narrow by month and, when multiple runs match, by run. The badge counts month and run filters.
- **Layout** offers Columns, Grid or Rows where available.
- **Fit** keeps a virtual 1280 x 800 stage. Fill uses the available space.

The benchmark selector appears above the levels when multiple experiments are live. The catalog follows suite order and includes benchmarks with no takes. Only Rollercoaster is live. See the [archive](../.archives/README.md) for Ant Colony and Fireworks.

## Preview and inspect a take

Models view shows a small still of each playable take (`thumb.jpg` beside that take's `index.html`). Hover or focus a card to loop its muted three-second video. Tap a card to start or stop the preview. In Single, hover a different model in the desktop sidebar to preview it beside the current ride. Only one clip plays at a time. Leaving stops the clip. Reduced motion disables automatic previews. Static takes keep their thumbnail. Single, ABC, and Compare still load the few takes on stage.

Use **Reload**, **Copy prompt**, **HTML** or **Receipt** on the take's own toolbar. Narrow toolbars use icons with tooltips. Models puts the shared prompt in the level tooltip. **Open full size** opens one take in Single. HTML and receipt panels stack on the right and scroll together.

The status bar shows duration and measured output from `tokenUsage.output_tokens`. Total tokens alone cannot tell you the output count. The HTML estimate (characters divided by four) can include bundled libraries. Open **Receipt** for notes, raw JSON and the full usage breakdown. Astra Light keeps its `gpt-6-astra-light` ID with `low` effort. Codex totals already include cached input and reasoning output.

Generation and playback are separate. A completed generation can deliver HTML that fails to play. A matching `quality-v2` evaluation checks loading, the core experience, expected behavior and runtime stability. Playback remains unverified if the evaluation is missing, incomplete or tied to different HTML. A passing check covers the captured observation window only.

The viewer shows no scores or rankings and does not query the separate `/api/votes` service. A gold **fixed** badge identifies HTML repaired after generation.

## Compare

Compare shows two or three takes side by side. The sidebar collapses to give the previews more room. You can expand it with `[`. Fit keeps the 16:10 preview shape.

Choose a level in the shared toolbar to put every visible take on the same prompt. Use an individual column's A/B/C controls to compare different prompts. **Reload all** restarts the visible takes through the load queue. Each page controls its own playback, so the first frames may appear at different times. Each column also has its own Reload, Copy prompt, HTML and Receipt actions. A missing take shows the prompt.

## Maintain the viewer

Edit `scripts/gallery-viewer.html`. Run `vp run gallery -- --viewer` to rebuild `gallery/index.html` and `gallery/catalog.json`, then preview with `vp run dev`. See the [command guide](commands.md) for publication and deployment.

Post-generation repairs use an amendment run with the original generation statistics and source hashes. The frozen source run stays intact. Publish the amendment or rebuild with `--viewer` to keep the repaired take; publishing the source run restores its raw output.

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

The URL can include `experiment`, `level`, `model`, `mode` (`single`, `models`, `ladder`, `compare`), `slots`, `hide` (comma-separated model IDs in Models), `arrange`, `scale`, `prompt`, `month`, `date`, `film` (`compact` or `open`).

A query without `mode` opens Single. Removed destinations also open Single. Compare links store up to three comma-separated `model~benchmark~level` triplets in `slots`. For example, `?mode=compare&slots=gpt-6.3-astra-low~rollercoaster~B,gpt-6.3-astra-max~rollercoaster~B` opens both efforts at level B. Single omits `mode` and `arrange`.

`date` pins a single run. Multi-take views can be columns, grid, or rows, with Fill or Fit (virtual 1280×800) scale.
