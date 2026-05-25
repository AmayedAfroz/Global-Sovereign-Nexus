import puppeteer from 'puppeteer';
import { mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const url = process.argv[2] || 'http://localhost:3001';
const label = process.argv[3] || '';
const outDir = '../temporary screenshots';
if (!existsSync(outDir)) await mkdir(outDir, { recursive: true });

const existing = await readdir(outDir).catch(() => []);
const nums = existing
  .map((n) => /^screenshot-(\d+)/.exec(n)?.[1])
  .filter(Boolean)
  .map(Number);
const next = (nums.length ? Math.max(...nums) : 0) + 1;
const filename = `screenshot-${next}${label ? '-' + label : ''}.png`;
const path = join(outDir, filename);

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1.5 });
await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise((r) => setTimeout(r, 800));
await page.screenshot({ path, fullPage: false });
await browser.close();
console.log(`saved ${path}`);
