import { compareDateStamp } from './layout.mjs';
import { applyModelThinking, measuredOutputTokens } from './model-meta.mjs';
import { isShowcaseFixed } from './receipt.mjs';
import { pickCellForMonth, pickLatestCell } from './run-month.mjs';
import { staffPicksFromCells } from './staff-picks.mjs';

function playbackStatus(evaluation, outputSha256) {
  if (
    evaluation?.schemaVersion !== 2 ||
    evaluation.rubric !== 'quality-v2' ||
    !outputSha256 ||
    evaluation.artifactSha256 !== outputSha256
  ) {
    return 'unknown';
  }
  const checks = evaluation.task?.checks;
  const gates = ['loads', 'coreExperience', 'expectedBehavior', 'runtimeStability'];
  if (!gates.every((key) => typeof checks?.[key] === 'boolean')) return 'unknown';
  return gates.every((key) => checks[key]) ? 'passed' : 'failed';
}

export function glanceFromReceipt(receipt, evaluation, outputSha256) {
  return {
    outputTokens: measuredOutputTokens(receipt?.tokenUsage),
    playback: playbackStatus(evaluation, outputSha256),
    durationMs: receipt?.durationMs,
    harness: receipt?.harness || '',
    contributor: receipt?.contributor || null,
    limitations: Array.isArray(receipt?.limitations) ? receipt.limitations : [],
    showcaseFixed: isShowcaseFixed(receipt),
  };
}

export function assignPromptRevisions(cells) {
  const next = cells.map((cell) => ({
    ...cell,
    promptSha256: cell.promptSha256 || cell.receipt?.promptSha256 || '',
  }));
  const groups = new Map();
  for (const cell of next) {
    const key = `${cell.experiment}\0${cell.level}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(cell);
  }
  const promptRevisions = [];
  for (const [key, group] of groups) {
    const [experiment, level] = key.split('\0');
    const shaFirst = new Map();
    for (const cell of group) {
      const sha = cell.promptSha256 || '';
      if (!sha) continue;
      const date = cell.date || '';
      const prev = shaFirst.get(sha);
      if (prev == null || date < prev) shaFirst.set(sha, date);
    }
    const ordered = [...shaFirst.entries()].sort((a, b) => {
      const byDate = String(a[1]).localeCompare(String(b[1]));
      return byDate || String(a[0]).localeCompare(String(b[0]));
    });
    const shaToRev = new Map();
    ordered.forEach(([sha], index) => {
      const revision = index + 1;
      shaToRev.set(sha, revision);
      const sample = group.find((cell) => cell.promptSha256 === sha);
      const firstSeen = shaFirst.get(sha) || '';
      promptRevisions.push({
        experiment,
        level,
        revision,
        sha256: sha,
        prompt: sample?.prompt || '',
        firstSeen,
      });
    });
    for (const cell of group) {
      cell.promptRevision = shaToRev.get(cell.promptSha256) || 1;
    }
  }
  promptRevisions.sort((a, b) => {
    const byExp = a.experiment.localeCompare(b.experiment);
    if (byExp) return byExp;
    const byLevel = a.level.localeCompare(b.level);
    if (byLevel) return byLevel;
    return a.revision - b.revision;
  });
  return { cells: next, promptRevisions };
}

function matchesModel(cell, id) {
  return cell.model === id || cell.modelKey === id;
}

export function findCell(cells, { model, experiment, level, promptRevision, date, month } = {}) {
  const lvl = level == null ? null : String(level).toUpperCase();
  const rev = promptRevision == null ? null : Number(promptRevision);
  const pin = date == null || date === '' ? null : date;
  const matches = (cells || []).filter((cell) => {
    if (model != null && !matchesModel(cell, model)) return false;
    if (experiment != null && cell.experiment !== experiment) return false;
    if (lvl != null && cell.level !== lvl) return false;
    if (rev != null && Number(cell.promptRevision) !== rev) return false;
    if (pin != null && cell.date !== pin) return false;
    return true;
  });
  if (pin != null) return matches[0] || null;
  if (month) return pickCellForMonth(matches, month);
  return pickLatestCell(matches);
}

export function maxPromptRevision(revisions, experiment, level) {
  let max = 0;
  for (const row of revisions || []) {
    if (row.experiment === experiment && row.level === level && row.revision > max) {
      max = row.revision;
    }
  }
  return max || 1;
}

export function latestDateFor(cells, { experiment, level, promptRevision } = {}) {
  const dates = cells
    .filter((cell) => {
      if (experiment != null && cell.experiment !== experiment) return false;
      if (level != null && cell.level !== String(level).toUpperCase()) return false;
      if (promptRevision != null && Number(cell.promptRevision) !== Number(promptRevision)) {
        return false;
      }
      return Boolean(cell.date);
    })
    .map((cell) => cell.date)
    .sort(compareDateStamp);
  return dates[0] || '';
}

function countBy(cells, statusList) {
  return cells.filter((cell) => statusList.includes(cell.status)).length;
}

function modelRow(id, cells) {
  return {
    id,
    complete: countBy(cells, ['complete']),
    unavailable: countBy(cells, ['unavailable']),
    pending: countBy(cells, ['pending', 'missing']),
    failed: countBy(cells, ['failed', 'blocked']),
    playable: cells.filter((cell) => cell.src).length,
  };
}

export function viewerModels({ models, cells }) {
  const ids = models.flatMap(({ id }) => {
    const mine = cells.filter((cell) => cell.model === id);
    const keys = new Set(mine.map((cell) => cell.modelKey || id));
    return keys.size > 1 ? [...keys] : [id];
  });
  // A raw key retained for uncaptured effort still selects all its takes, like a legacy link.
  return [...new Set(ids)].map((id) =>
    modelRow(
      id,
      cells.filter((cell) => matchesModel(cell, id)),
    ),
  );
}

export function buildCatalogFromCells(cells, extras = {}) {
  const { cells: revised, promptRevisions } = assignPromptRevisions(cells);
  const keyed = applyModelThinking(revised);
  const dates = [...new Set(keyed.map((cell) => cell.date).filter(Boolean))].sort(compareDateStamp);
  const runMap = new Map();
  for (const cell of keyed) {
    const runId = cell.runId || cell.receipt?.runId;
    if (!runId) continue;
    const entry = runMap.get(runId) || {
      runId,
      date: '',
      harness: '',
      adapter: '',
      // extras describe the run being published; other runs keep their own provenance.
      label: runId === extras.runId ? extras.label || '' : '',
    };
    if (!entry.date && cell.date) entry.date = cell.date;
    if (!entry.harness && cell.receipt?.harness) entry.harness = cell.receipt.harness;
    if (!entry.adapter && cell.receipt?.adapter) entry.adapter = cell.receipt.adapter;
    runMap.set(runId, entry);
  }
  const seenExp = new Set();
  const experimentIds = [];
  for (const id of extras.experimentOrder || []) {
    if (!id || seenExp.has(id)) continue;
    seenExp.add(id);
    experimentIds.push(id);
  }
  const leftover = [];
  for (const cell of keyed) {
    if (!cell.experiment || seenExp.has(cell.experiment)) continue;
    seenExp.add(cell.experiment);
    leftover.push(cell.experiment);
  }
  leftover.sort((a, b) => a.localeCompare(b));
  experimentIds.push(...leftover);
  const titles = new Map();
  for (const [id, title] of Object.entries(extras.experimentTitles || {})) {
    if (id) titles.set(id, title || id);
  }
  for (const cell of keyed) {
    if (cell.experiment) titles.set(cell.experiment, cell.title || cell.experiment);
  }
  const experiments = experimentIds.map((id) => ({ id, title: titles.get(id) || id }));

  const modelIds = [];
  const seenModel = new Set();
  for (const cell of keyed) {
    if (seenModel.has(cell.model)) continue;
    seenModel.add(cell.model);
    modelIds.push(cell.model);
  }
  modelIds.sort((a, b) => a.localeCompare(b));
  const models = modelIds.map((id) =>
    modelRow(
      id,
      keyed.filter((cell) => cell.model === id),
    ),
  );

  return {
    generatedAt: extras.generatedAt || new Date().toISOString(),
    runId: extras.runId || keyed[0]?.runId || '',
    label: extras.label || '',
    harness: extras.harness || '',
    adapter: extras.adapter || '',
    models,
    experiments,
    promptRevisions,
    dates,
    runs: [...runMap.values()],
    cells: keyed.map((cell) => {
      const next = { ...cell };
      delete next.prompt;
      delete next.receipt;
      delete next.evaluation;
      delete next.evaluationError;
      return next;
    }),
    staffPicks: staffPicksFromCells(keyed),
  };
}
