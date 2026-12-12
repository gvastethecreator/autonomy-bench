# Commands

Use **Vite+** (`vp`) for install, lint, format, test, and npm scripts. The coordinator CLI is `scripts/bench.mjs`.

## Toolchain

```powershell
vp install --frozen-lockfile
vp check
vp test
vp run bench:doctor
vp run dev
```

VS Code tasks live in `.vscode/tasks.json`. Install the Vite Plus extension pack so format-on-save matches `vp fmt`.

## Plan and run cells

Replace `model-a,model-b` and the harness and contributor values with your own. This example plans 12 cells across two models, three levels and two attempts.

```powershell
vp run bench -- list
vp run bench -- show rollercoaster --level A
vp run bench -- show rollercoaster --level B
vp run bench -- show rollercoaster --level C
vp run bench -- plan --models model-a,model-b --benchmarks rollercoaster --levels A,B,C --attempts 2 --adapter manual --harness cursor --contributor gvastethecreator
```

1. Save the run ID printed by `plan`. Planning freezes one packet per cell without calling a model. If you omit `--levels`, the planner selects every fully populated level, currently A, B and C. Use `--levels A` for the raw prompt alone.
2. Give each worker a fresh context and only its generated `prompt.md` and file instructions. For the Prototype Lab adapter, [export the specs](#prototype-lab-export) first.
3. Save the original HTML as `output/index.html` in that cell. Fill `receipt.json` from `receipt.template.json` using the [receipt contract](../SKILLS/autonomy-bench/references/receipts.md). The template includes the contributor's GitHub login and avatar.
4. Check the status. Give every planned cell a terminal receipt, including blocked or unavailable attempts. Replace `<run-id>` in each command.

```powershell
vp run bench -- status --run <run-id>
vp run bench -- gallery --run <run-id>
vp run bench -- finalize --run <run-id>
```

Finalization writes a completion receipt and an integrity manifest. Preserve the finalized files. The gallery records playback reviews separately.

## Run mode and adapter

Choose the comparison first, then choose how to execute the cells.

Run modes:

- `single`: one benchmark, prompt level, model and attempt.
- `prompt-ladder`: A/B/C for the same benchmark and model. A is Raw, B adds exactly 20 words of autonomy permission, and C adds exactly 20 further words of showcase pressure.
- `model-shootout`: several models against the same frozen prompt.
- `matrix`: chosen benchmarks × models × attempts.
- `suite`: every live suite benchmark. The live set is Rollercoaster. Ant Colony and Fireworks are suspended in [`.archives`](../.archives/README.md).

Adapters:

- `manual`: copy packets into model UIs by hand. Fill receipts from visible facts, including generation time and token spend.
- `agent`: give each cell to a fresh worker or CLI process. Record isolation evidence, generation time, and token usage.
- `prototype-lab`: export specs and use Prototype Lab `experiment --direct-build`.

## Rebuild the gallery

Choose the command that matches your change.

| Goal                                                | Command                                                                        |
| --------------------------------------------------- | ------------------------------------------------------------------------------ |
| Copy one run into the gallery                       | `vp run bench -- gallery --run <run-id>` or `vp run gallery -- --run <run-id>` |
| Republish all runs                                  | `vp run gallery`                                                               |
| Refresh the viewer and catalog from published takes | `vp run gallery -- --viewer`                                                   |
| Preview the site                                    | `vp run dev`                                                                   |

Publishing a run copies each live take's `index.html`, `prompt.md`, `receipt.json` and any evaluation to `gallery/<model>/<benchmark>-<level>/<date>/`. The rebuild removes incomplete folders without HTML and moves retired benchmarks out of the public gallery for local restoration. It regenerates `catalog.json`, `gallery/index.html` and the helper modules and Anime.js bundle in `gallery/vendor/`.

## Deploy to Cloudflare

Pushing to `main` runs validation only. To deploy [the public site](https://benchmark.gvaste.dev), dispatch the **CI** workflow manually with `workflow_dispatch` or run `vp run deploy` locally with Cloudflare credentials. The Actions deploy job needs the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

Local votes need the D1 schema once:

```powershell
npx wrangler d1 migrations apply benchmark-votes --local
```

Production votes need the same command with `--remote` after the first deploy that binds `benchmark-votes`.

## Posters and hover videos

Use `vp run gallery:thumbs` to generate missing or stale `thumb.jpg` files with Chrome or Edge.

Run `vp run gallery:thumbs -- --previews` with Chrome or Edge and FFmpeg on PATH. It records three seconds at 480 × 300 and 15 fps into a silent `preview.mp4` beside each take. Static captures keep the poster. Use `--gallery gallery/<model>` to limit the batch or `--force` to replace existing clips. Run `vp run gallery -- --viewer` afterward to index the videos.

## Local quality review

Start `vp run dev`. In a second terminal, capture the published takes in Chrome or Edge and build review sheets with the model names hidden. Use a fresh review directory for each pass.

```powershell
$p = '.scratch/review'
vp run gallery:review:capture -- --url http://127.0.0.1:41777/ --output "$p/frames" --manifest "$p/capture.json"
vp run gallery:review:sheets -- --manifest "$p/capture.json" --output "$p/sheets"
```

Review the `browser-runtime-v2` samples before revealing the models. Create `$p/judgments.json` with `reviewer` (an object with `id` and `type`), an ISO timestamp in `reviewedAt` and a `cohorts` object. For each key such as `rollercoaster::A`, list the sheet's review IDs in order of preference, each exactly once.

```powershell
vp run gallery:review:write -- --manifest "$p/capture.json" --index "$p/sheets/index.json" --judgments "$p/judgments.json"
vp run gallery -- --viewer
```

The writer checks the IDs, separates current and historical attempts, and writes a `quality-v2` evaluation for each captured HTML hash. Machine reviews remain provisional until an independent human review. Rebuild after changing receipts or evaluations to refresh the catalog's `glance` fields.

The viewer groups frozen prompts by `promptSha256` in `promptRevisions`. A missing hash does not create a revision. See the [gallery guide](gallery.md) for filters and URL parameters.

## Prototype Lab export

`vp run bench -- export-prototype-lab --run <run-id>` emits one spec per benchmark + prompt level. That keeps the prompt invariant across models and attempts.

After export, run those specs through Prototype Lab's direct-build route. Cross-link Prototype Lab receipts from Rollercoaster Bench cells. Do not invent equivalent fields.

## Large outputs

HTML, JSON, Markdown, and small evidence images can live in Git. For large evidence videos or screenshot sets, use Git LFS or external storage. Keep SHA-256 and a stable locator in the receipt.
