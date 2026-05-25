// Screenshot helper that exercises the real (mock-backed) UI flow:
// log in, click sidebar to a section, optionally trigger acquire+execute,
// then snap. No mock interception here — the page itself talks to the
// in-process mock layer (lib/mockData.ts) when NEXT_PUBLIC_USE_MOCK=true.

import puppeteer from 'puppeteer';
import { mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const url = process.argv[2] || 'http://localhost:3002';
const section = process.argv[3] || 'nexus';
const flow = process.argv[4] || ''; // 'engage' to acquire+execute first

const outDir = '../temporary screenshots';
if (!existsSync(outDir)) await mkdir(outDir, { recursive: true });
const existing = await readdir(outDir).catch(() => []);
const nums = existing
  .map((n) => /^screenshot-(\d+)/.exec(n)?.[1])
  .filter(Boolean)
  .map(Number);
const next = (nums.length ? Math.max(...nums) : 0) + 1;
const path = join(outDir, `screenshot-${next}-mock-${section}${flow ? '-' + flow : ''}.png`);

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1.5 });
page.on('pageerror', (err) => console.log('[pageerror]', err.message));

await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });

// Login
await page.waitForSelector('#passphrase');
await page.type('#passphrase', 'admin');
await page.click('button[type="submit"]');
await page.waitForFunction(() => !document.querySelector('#passphrase'), { timeout: 15000 });
await new Promise((r) => setTimeout(r, 800));

// Optionally engage (acquire + execute) before navigating to target section.
if (flow === 'engage' || section === 'sensory' || section === 'neural') {
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('aside button'));
    const btn = buttons.find((b) => b.textContent && b.textContent.includes('Wargame'));
    if (btn) btn.click();
  });
  await new Promise((r) => setTimeout(r, 500));
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const acq = buttons.find((b) => b.textContent && b.textContent.startsWith('Acquire @'));
    if (acq) acq.click();
  });
  await new Promise((r) => setTimeout(r, 700));
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const exec = buttons.find((b) => b.textContent && b.textContent.includes('Execute Inference'));
    if (exec) exec.click();
  });
  await new Promise((r) => setTimeout(r, 1500));
}

// Navigate to section
const navMap = {
  nexus: 'Nexus',
  sensory: 'Sensory',
  wargame: 'Wargame',
  intercept: 'Intercept',
  neural: 'Neural',
  diagnostics: 'Diagnostics',
};
const navLabel = navMap[section];
if (navLabel && navLabel !== 'Nexus') {
  await page.evaluate((label) => {
    const buttons = Array.from(document.querySelectorAll('aside button'));
    const btn = buttons.find((b) => b.textContent && b.textContent.includes(label));
    if (btn) btn.click();
  }, navLabel);
  await new Promise((r) => setTimeout(r, 1500));
}

await page.screenshot({ path, fullPage: false });
await browser.close();
console.log(`saved ${path}`);
