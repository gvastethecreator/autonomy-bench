import { existsSync } from 'node:fs';
import { join } from 'node:path';

function browserCandidates(explicitPath = '') {
  return [
    explicitPath,
    process.env.LOCALAPPDATA
      ? join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe')
      : '',
    process.env.PROGRAMFILES
      ? join(process.env.PROGRAMFILES, 'Google', 'Chrome', 'Application', 'chrome.exe')
      : '',
    process.env['PROGRAMFILES(X86)']
      ? join(process.env['PROGRAMFILES(X86)'], 'Microsoft', 'Edge', 'Application', 'msedge.exe')
      : '',
  ].filter(Boolean);
}

export function findBrowser(explicitPath = '') {
  const executable = browserCandidates(explicitPath).find((candidate) => existsSync(candidate));
  if (!executable) {
    throw new Error('Chrome or Edge was not found. Pass --browser with an executable path.');
  }
  return executable;
}

export function latestCurrentSources(cells) {
  const latest = new Map();
  for (const cell of cells) {
    const scope = cell.experiment + '::' + cell.level;
    const key = scope + '::' + (cell.modelKey || cell.model);
    const current = latest.get(key);
    if (
      !current ||
      Number(cell.promptRevision || 1) > Number(current.promptRevision || 1) ||
      (Number(cell.promptRevision || 1) === Number(current.promptRevision || 1) &&
        (String(cell.date || '').localeCompare(String(current.date || '')) > 0 ||
          (cell.date === current.date && Number(cell.attempt || 1) > Number(current.attempt || 1))))
    ) {
      latest.set(key, cell);
    }
  }
  return new Set([...latest.values()].map((cell) => cell.src));
}
