#!/usr/bin/env node
import { existsSync, readdirSync, statSync } from 'node:fs';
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
  return pages.sort();
}

function thumbIsFresh(htmlPath, thumbPath) {
  if (!existsSync(thumbPath)) return false;
  const html = statSync(htmlPath);
  const thumb = statSync(thumbPath);
  return thumb.size > 800 && thumb.mtimeMs >= html.mtimeMs;
}

async function shoot(page, htmlPath, thumbPath) {
  await page.setViewportSize({ width: WIDTH, height: HEIGHT });
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load', timeout: 12000 });
  await page.waitForTimeout(700);
  await page.mouse.click(WIDTH / 2, HEIGHT / 2);
  await page.waitForTimeout(900);
  await page.screenshot({ path: thumbPath, type: 'jpeg', quality: 55, animations: 'allow' });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const root = resolve(args.root || '.');
  const galleryDir = resolve(root, args.gallery || 'gallery');
  const force = Boolean(args.force);
  const pages = takePages(galleryDir).filter(
    (htmlPath) => force || !thumbIsFresh(htmlPath, join(htmlPath, '..', 'thumb.jpg')),
  );
  if (!pages.length) {
    console.log('thumbs current');
    return;
  }
  const browser = await chromium.launch({
    executablePath: findBrowser(String(args.browser || '')),
    headless: true,
    args: ['--disable-gpu-sandbox'],
  });
  let written = 0;
  let failed = 0;
  let cursor = 0;
  const workers = Array.from({ length: 3 }, async () => {
    const page = await browser.newPage();
    try {
      while (cursor < pages.length) {
        const htmlPath = pages[cursor++];
        const thumbPath = join(htmlPath, '..', 'thumb.jpg');
        try {
          await shoot(page, htmlPath, thumbPath);
          written += 1;
        } catch (error) {
          failed += 1;
          console.error(
            'thumb failed ' + htmlPath + ' ' + (error && error.message ? error.message : error),
          );
        }
        if ((written + failed) % 10 === 0) console.log(written + failed + ' / ' + pages.length);
      }
    } finally {
      await page.close();
    }
  });
  await Promise.all(workers);
  await browser.close();
  console.log('thumbs ' + written + ' written, ' + failed + ' failed, ' + pages.length + ' queued');
  if (failed) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
