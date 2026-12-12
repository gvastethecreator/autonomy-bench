import {
  copyFileSync,
  existsSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { attemptFromDateFolder, cellId } from './cell-id.mjs';
import { buildCatalogFromCells, glanceFromReceipt } from './catalog.mjs';
import { fallbackGithubForReceipt, stampContributor } from './contributor.mjs';
import { galleryRelPath, parsePromptVersion } from './layout.mjs';
import { outputSizeFromHtml } from './output-tokens.mjs';
import { isPlayable, publishStatus } from './receipt.mjs';
import { parseArgs } from './cli-args.mjs';
import { buildAgentPack } from './agent-pack.mjs';
import { ensureDir, readJson, writeJson } from './run-io.mjs';

export const DEFAULT_EXPERIMENT_ORDER = ['rollercoaster'];

export const GALLERY_SKIP = new Set([
  'fonts',
  'icons',
  'vendor',
  'index.html',
  'catalog.json',
  'serve.json',
  'agent.json',
  'llms.txt',
  '.nojekyll',
  '.git',
]);

export function parseGalleryArgs(argv) {
  return parseArgs(argv);
}

export function galleryCommand(args) {
  if (args.viewer) return 'viewer';
  if (args.run) return 'run';
  return 'all';
}

export function supportedPromptLevels(suite) {
  return new Set(Object.keys(suite?.promptLevels || { A: true }));
}

function cellField(cell, ...keys) {
  for (const key of keys) {
    if (cell[key] != null && cell[key] !== '') return cell[key];
  }
  return '';
}

export function liveBenchmarkIds(suite) {
  return new Set((suite?.benchmarks || []).map((b) => b.id));
}

export function stripNoHtmlGalleryTakes(galleryDir) {
  if (!existsSync(galleryDir)) return 0;
  let removed = 0;
  for (const modelName of readdirSync(galleryDir)) {
    if (GALLERY_SKIP.has(modelName)) continue;
    const modelDir = join(galleryDir, modelName);
    if (!statSync(modelDir).isDirectory()) continue;
    for (const promptV of readdirSync(modelDir)) {
      const pvDir = join(modelDir, promptV);
      if (!statSync(pvDir).isDirectory()) continue;
      for (const date of readdirSync(pvDir)) {
        const cellDir = join(pvDir, date);
        if (!statSync(cellDir).isDirectory()) continue;
        if (existsSync(join(cellDir, 'index.html'))) continue;
        rmSync(cellDir, { recursive: true, force: true });
        removed++;
      }
      if (existsSync(pvDir) && readdirSync(pvDir).length === 0) {
        rmSync(pvDir, { recursive: true, force: true });
      }
    }
    if (existsSync(modelDir) && readdirSync(modelDir).length === 0) {
      rmSync(modelDir, { recursive: true, force: true });
    }
  }
  return removed;
}

export function stripRetiredGalleryBenchmarks(galleryDir, suite, archiveDir = '') {
  if (!existsSync(galleryDir)) return 0;
  const known = liveBenchmarkIds(suite);
  if (!known.size) return 0;
  let removed = 0;
  for (const modelName of readdirSync(galleryDir)) {
    if (GALLERY_SKIP.has(modelName)) continue;
    const modelDir = join(galleryDir, modelName);
    if (!statSync(modelDir).isDirectory()) continue;
    for (const promptV of readdirSync(modelDir)) {
      const src = join(modelDir, promptV);
      if (!statSync(src).isDirectory()) continue;
      const parsed = parsePromptVersion(promptV);
      const id = parsed.benchmarkId;
      if (!id || known.has(id)) continue;
      if (archiveDir) {
        const dest = join(archiveDir, modelName, promptV);
        if (existsSync(dest)) throw new Error(`Archive destination already exists: ${dest}`);
        ensureDir(join(archiveDir, modelName));
        renameSync(src, dest);
      } else {
        rmSync(src, { recursive: true, force: true });
      }
      removed++;
    }
    if (existsSync(modelDir) && readdirSync(modelDir).length === 0) {
      rmSync(modelDir, { recursive: true, force: true });
    }
  }
  return removed;
}

export function indexPublishedCells(galleryDir, suite) {
  const titles = new Map((suite?.benchmarks || []).map((b) => [b.id, b.title]));
  const levels = supportedPromptLevels(suite);
  const cells = [];
  if (!existsSync(galleryDir)) return cells;
  for (const modelName of readdirSync(galleryDir)) {
    if (GALLERY_SKIP.has(modelName)) continue;
    const modelDir = join(galleryDir, modelName);
    if (!statSync(modelDir).isDirectory()) continue;
    for (const promptV of readdirSync(modelDir)) {
      const parsed = parsePromptVersion(promptV);
      const level = String(parsed.promptLevel || '').toUpperCase();
      if (!levels.has(level)) continue;
      const pvDir = join(modelDir, promptV);
      if (!statSync(pvDir).isDirectory()) continue;
      for (const date of readdirSync(pvDir)) {
        const cellDir = join(pvDir, date);
        if (!statSync(cellDir).isDirectory()) continue;
        const htmlPath = join(cellDir, 'index.html');
        const recPath = join(cellDir, 'receipt.json');
        const promptPath = join(cellDir, 'prompt.md');
        const evaluationPath = join(cellDir, 'evaluation.json');
        let receipt = existsSync(recPath) ? readJson(recPath) : null;
        if (receipt) {
          const stamped = stampContributor(receipt, fallbackGithubForReceipt(receipt));
          if (stamped.changed) writeJson(recPath, stamped.receipt);
          receipt = stamped.receipt;
        }
        const hasHtml = existsSync(htmlPath);
        if (!hasHtml) continue;
        const html = readFileSync(htmlPath);
        const outputSha256 = createHash('sha256').update(html).digest('hex');
        let evaluation = null;
        let evaluationError = '';
        if (existsSync(evaluationPath)) {
          try {
            evaluation = readJson(evaluationPath);
          } catch {
            evaluationError = 'evaluation.json is not valid JSON.';
          }
        }
        const status = publishStatus(receipt, hasHtml);
        const rel = `${modelName}/${promptV}/${date}`;
        const experiment = receipt?.benchmarkId || parsed.benchmarkId;
        if (titles.size && experiment && !titles.has(experiment)) continue;
        const attempt = receipt?.attempt || attemptFromDateFolder(date);
        const promptSha = receipt?.promptSha256 || '';
        const size = outputSizeFromHtml(html.toString('utf8'));
        cells.push({
          cellId:
            receipt?.cellId ||
            cellId({
              benchmarkId: parsed.benchmarkId,
              promptLevel: parsed.promptLevel,
              model: modelName,
              attempt,
            }),
          model: receipt?.requestedModel || modelName,
          experiment,
          title: titles.get(experiment) || experiment,
          level: String(receipt?.promptLevel || parsed.promptLevel).toUpperCase(),
          attempt,
          status,
          date,
          runId: receipt?.runId || '',
          receipt,
          promptSha256: promptSha,
          src: isPlayable(hasHtml, status) ? `${rel}/index.html` : null,
          ...(existsSync(join(cellDir, 'preview.mp4')) ? { previewSrc: `${rel}/preview.mp4` } : {}),
          receiptSrc: receipt ? `${rel}/receipt.json` : null,
          promptSrc: existsSync(promptPath) ? `${rel}/prompt.md` : null,
          evaluationSrc: existsSync(evaluationPath) ? `${rel}/evaluation.json` : null,
          evaluation,
          evaluationError,
          outputSha256,
          glance: glanceFromReceipt(receipt, evaluation, outputSha256),
          prompt: existsSync(promptPath) ? readFileSync(promptPath, 'utf8') : '',
          outputChars: size.outputChars,
          outputTokensApprox: size.outputTokensApprox,
          outputTokensMethod: size.outputTokensMethod,
        });
      }
    }
  }
  return cells;
}

export function publishRun({ runDir, galleryDir, suite }) {
  const m = readJson(join(runDir, 'manifest.json'));
  const levels = supportedPromptLevels(suite);
  const experimentOrder = [];
  const seenExp = new Set();
  const known = liveBenchmarkIds(suite);
  let copiedHtml = 0;
  let copiedReceipts = 0;
  let copiedPrompts = 0;
  let copiedEvaluations = 0;

  for (const cell of m.cells || []) {
    const level = String(cellField(cell, 'promptLevel')).toUpperCase();
    if (!levels.has(level)) continue;
    const benchmarkId = cellField(cell, 'benchmarkId');
    const model = cellField(cell, 'requestedModel');
    if (!benchmarkId || !model) continue;
    if (known.size && !known.has(benchmarkId)) continue;
    if (!seenExp.has(benchmarkId)) {
      seenExp.add(benchmarkId);
      experimentOrder.push(benchmarkId);
    }
    const htmlPath = join(runDir, cellField(cell, 'outputPath'), 'index.html');
    const recPath = join(runDir, cellField(cell, 'receiptPath'));
    const promptPath = join(runDir, cellField(cell, 'promptPath'));
    const evaluationPath = cellField(cell, 'evaluationPath')
      ? join(runDir, cellField(cell, 'evaluationPath'))
      : join(dirname(recPath), 'evaluation.json');
    const hasHtml = existsSync(htmlPath);
    const receipt = existsSync(recPath) ? readJson(recPath) : null;
    const status = publishStatus(receipt, hasHtml);
    const destRel = galleryRelPath({
      model,
      benchmarkId,
      promptLevel: level,
      date: m.date,
      runId: m.runId,
      attempt: cell.attempt || 1,
    });
    if (!isPlayable(hasHtml, status)) continue;
    const destDir = ensureDir(join(galleryDir, destRel));
    if (isPlayable(hasHtml, status)) {
      copyFileSync(htmlPath, join(destDir, 'index.html'));
      copiedHtml++;
    }
    if (receipt) {
      writeJson(
        join(destDir, 'receipt.json'),
        stampContributor(receipt, fallbackGithubForReceipt(receipt)).receipt,
      );
      copiedReceipts++;
    }
    if (existsSync(promptPath) && (isPlayable(hasHtml, status) || receipt)) {
      copyFileSync(promptPath, join(destDir, 'prompt.md'));
      copiedPrompts++;
    }
    if (existsSync(evaluationPath)) {
      copyFileSync(evaluationPath, join(destDir, 'evaluation.json'));
      copiedEvaluations++;
    }
  }

  return {
    manifest: m,
    experimentOrder,
    copiedHtml,
    copiedReceipts,
    copiedPrompts,
    copiedEvaluations,
  };
}

export function experimentTitlesFromSuite(suite) {
  return Object.fromEntries((suite?.benchmarks || []).map((b) => [b.id, b.title || b.id]));
}

export function catalogExperimentOrder(suite, extras = {}) {
  const known = liveBenchmarkIds(suite);
  const fromSuite = (suite?.benchmarks || []).map((b) => b.id);
  const preferred = extras.experimentOrder || [];
  const order = [];
  const seen = new Set();
  for (const id of [...DEFAULT_EXPERIMENT_ORDER, ...preferred, ...fromSuite]) {
    if (!id || seen.has(id)) continue;
    if (known.size && !known.has(id)) continue;
    seen.add(id);
    order.push(id);
  }
  return order;
}

export function writeCatalogFile(galleryDir, suite, extras = {}) {
  const catalogPath = join(galleryDir, 'catalog.json');
  const prev = existsSync(catalogPath) ? readJson(catalogPath) : {};
  const catalog = buildCatalogFromCells(indexPublishedCells(galleryDir, suite), {
    generatedAt: extras.generatedAt || new Date().toISOString(),
    // prev fills in only when no run is being published (viewer rebuild);
    // a published run's own metadata must not inherit an older run's label/harness.
    runId: extras.runId || prev.runId || '',
    label: (extras.runId ? extras.label : extras.label || prev.label) || '',
    harness: (extras.runId ? extras.harness : extras.harness || prev.harness) || '',
    adapter: (extras.runId ? extras.adapter : extras.adapter || prev.adapter) || '',
    experimentOrder: catalogExperimentOrder(suite, extras),
    experimentTitles: experimentTitlesFromSuite(suite),
  });
  writeJson(catalogPath, catalog);
  return catalog;
}

export const VIEWER_MODULES = [
  'layout.mjs',
  'cell-id.mjs',
  'catalog.mjs',
  'model-meta.mjs',
  'run-month.mjs',
  'staff-picks.mjs',
  'contributor.mjs',
  'highlight-html.mjs',
  'brands.mjs',
  'scramble-span.mjs',
  'stack-panels.mjs',
  'iframe-queue.mjs',
  'receipt.mjs',
  'gallery-query.mjs',
  'webmcp.mjs',
];

export function writeGalleryViewer({ galleryDir, scriptsDir, animeBundle }) {
  const vendor = ensureDir(join(galleryDir, 'vendor'));
  if (existsSync(animeBundle)) copyFileSync(animeBundle, join(vendor, 'anime.esm.min.js'));
  else if (!existsSync(join(vendor, 'anime.esm.min.js'))) {
    throw new Error('animejs bundle missing; run pnpm install');
  }
  for (const name of VIEWER_MODULES) {
    copyFileSync(join(scriptsDir, name), join(vendor, name));
  }
  const template = readFileSync(join(scriptsDir, 'gallery-viewer.html'), 'utf8');
  writeFileSync(join(galleryDir, 'index.html'), template);
  return createHash('sha256').update(template).digest('hex').slice(0, 12);
}

export function finishGallery({
  galleryDir,
  scriptsDir,
  animeBundle,
  suite,
  archiveDir = '',
  extras = {},
}) {
  const droppedRetired = stripRetiredGalleryBenchmarks(galleryDir, suite, archiveDir);
  const droppedEmpty = stripNoHtmlGalleryTakes(galleryDir);
  const known = liveBenchmarkIds(suite);
  const experimentOrder = [...(extras.experimentOrder || [])].filter(
    (id) => !known.size || known.has(id),
  );
  const seenExp = new Set(experimentOrder);
  if (suite?.benchmarks) {
    for (const benchmark of suite.benchmarks) {
      if (!seenExp.has(benchmark.id)) experimentOrder.push(benchmark.id);
    }
  }
  const catalog = writeCatalogFile(galleryDir, suite, { ...extras, experimentOrder });
  const hash = writeGalleryViewer({
    galleryDir,
    scriptsDir,
    animeBundle,
  });
  writeFileSync(join(galleryDir, '.nojekyll'), '');
  writeFileSync(
    join(galleryDir, 'serve.json'),
    JSON.stringify({ cleanUrls: false }, null, 2) + '\n',
  );
  writeAgentPack(galleryDir, suite);
  return { catalog, hash, droppedRetired, droppedEmpty, experimentOrder };
}

export function writeAgentPack(galleryDir, suite) {
  const pack = buildAgentPack(suite);
  writeJson(join(galleryDir, 'agent.json'), pack.json);
  writeFileSync(
    join(galleryDir, 'llms.txt'),
    pack.llms.endsWith('\n') ? pack.llms : pack.llms + '\n',
  );
  return pack;
}
