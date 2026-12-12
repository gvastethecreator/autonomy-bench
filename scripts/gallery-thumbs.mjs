#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { parseArgs } from './cli-args.mjs';

const WIDTH = 480;
const HEIGHT = 300;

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

function findBrowser(explicitPath = '') {
  const executable = browserCandidates(explicitPath).find((candidate) => existsSync(candidate));
  if (!executable) {
    throw new Error('Chrome or Edge was not found. Pass --browser with an executable path.');
  }
  return executable;
}

function takePages(galleryDir) {
  const pages = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'vendor' || entry.name === 'fonts') continue;
        walk(path);
      } else if (entry.name === 'index.html' && dir !== galleryDir) {
        pages.push(path);
      }
    }
  };
  walk(galleryDir);
  return pages.sort((a, b) => a.localeCompare(b));
}

function assetIsFresh(htmlPath, assetPath) {
  if (!existsSync(assetPath)) return false;
  const html = statSync(htmlPath);
  const thumb = statSync(assetPath);
  return thumb.size > 800 && thumb.mtimeMs >= html.mtimeMs;
}

async function shoot(page, htmlPath, assetPath) {
  await page.setViewportSize({ width: WIDTH, height: HEIGHT });
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load', timeout: 12000 });
  await page.waitForTimeout(700);
  await page.mouse.click(WIDTH / 2, HEIGHT / 2);
  await page.waitForTimeout(900);
  await page.screenshot({ path: assetPath, type: 'jpeg', quality: 55, animations: 'allow' });
}

async function recordPreview(page, htmlPath, output) {
  await page.setViewportSize({ width: WIDTH, height: HEIGHT });
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load', timeout: 15000 });
  await page.waitForTimeout(700);
  const start = page
    .getByRole('button', { name: /\b(start|play|launch|begin|enter|iniciar|comenzar)\b/i })
    .first();
  if (await start.isVisible()) await start.click({ timeout: 1500 });
  else if (!(await page.getByRole('button', { name: /pause/i }).first().isVisible())) {
    await page.mouse.click(WIDTH / 2, HEIGHT / 2);
  }
  await page.waitForTimeout(450);
  const frames = [];
  const fps = 15;
  const epoch = performance.now();
  for (let i = 0; i < fps * 3; i++) {
    const delay = epoch + (i * 1000) / fps - performance.now();
    if (delay > 0) await page.waitForTimeout(delay);
    frames.push(await page.screenshot({ type: 'jpeg', quality: 85, timeout: 5000 }));
  }
  if (frames.every((frame) => frame.equals(frames[0]))) return false;
  const result = spawnSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-i',
      'pipe:0',
      '-an',
      '-c:v',
      'libx264',
      '-threads',
      '2',
      '-preset',
      'veryfast',
      '-crf',
      '26',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      'frag_keyframe+empty_moov+default_base_moof',
      '-f',
      'mp4',
      'pipe:1',
    ],
    { input: Buffer.concat(frames), maxBuffer: 8 * 1024 * 1024, windowsHide: true, timeout: 20000 },
  );
  if (result.error) throw result.error;
  if (result.status !== 0 || !result.stdout.length) throw new Error(result.stderr.toString());
  writeFileSync(output, result.stdout);
  return true;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const root = resolve(args.root || '.');
  const galleryDir = resolve(root, args.gallery || 'gallery');
  const preview = Boolean(args.previews);
  const filename = preview ? 'preview.mp4' : 'thumb.jpg';
  const force = Boolean(args.force);
  const pages = takePages(galleryDir).filter(
    (htmlPath) => force || !assetIsFresh(htmlPath, join(htmlPath, '..', filename)),
  );
  if (!pages.length) {
    console.log(filename + ' current');
    return;
  }
  const browser = await chromium.launch({
    executablePath: findBrowser(String(args.browser || '')),
    headless: true,
    args: ['--disable-gpu-sandbox'],
  });
  let written = 0;
  let failed = 0;
  let still = 0;
  let cursor = 0;
  const workers = Array.from({ length: preview ? 2 : 3 }, async () => {
    const page = await browser.newPage();
    try {
      while (cursor < pages.length) {
        const htmlPath = pages[cursor++];
        const assetPath = join(htmlPath, '..', filename);
        try {
          if (preview) {
            if (!(await recordPreview(page, htmlPath, assetPath))) {
              console.log('Static take, keeping poster: ' + htmlPath);
              still++;
              continue;
            }
          } else {
            await shoot(page, htmlPath, assetPath);
          }
          written += 1;
        } catch (error) {
          failed += 1;
          console.error(
            filename +
              ' failed ' +
              htmlPath +
              ' ' +
              (error && error.message ? error.message : error),
          );
        }
        if ((written + still + failed) % 10 === 0)
          console.log(written + still + failed + ' / ' + pages.length);
      }
    } finally {
      await page.close();
    }
  });
  await Promise.all(workers);
  await browser.close();
  console.log(
    filename +
      ' ' +
      written +
      ' written, ' +
      still +
      ' static, ' +
      failed +
      ' failed, ' +
      pages.length +
      ' queued',
  );
  if (failed) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
