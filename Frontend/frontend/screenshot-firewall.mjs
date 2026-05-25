import puppeteer from 'puppeteer';
import { mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const url = process.argv[2] || 'http://localhost:3001';
const outDir = '../temporary screenshots';
if (!existsSync(outDir)) await mkdir(outDir, { recursive: true });
const existing = await readdir(outDir).catch(() => []);
const nums = existing
  .map((n) => /^screenshot-(\d+)/.exec(n)?.[1])
  .filter(Boolean)
  .map(Number);
const next = (nums.length ? Math.max(...nums) : 0) + 1;
const path = join(outDir, `screenshot-${next}-firewall.png`);

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': '*',
  'Access-Control-Allow-Headers': '*',
};
const SIGNAL = (() => {
  const I = Array.from({ length: 128 }, (_, i) => Math.sin(i * 0.18));
  const Q = Array.from({ length: 128 }, (_, i) => Math.cos(i * 0.18));
  return [I, Q];
})();

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1.5 });
await page.setRequestInterception(true);

page.on('request', (req) => {
  const u = req.url();
  if (req.method() === 'OPTIONS' && u.includes('/api/'))
    return req.respond({ status: 204, headers: CORS, body: '' });
  if (u.includes('/api/auth'))
    return req.respond({
      status: 200,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'authenticated' }),
    });
  if (u.includes('/api/system-health'))
    return req.respond({
      status: 200,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'TRIPLE-CORE ONLINE', hardware: 'CUDA', data_vault: 'SECURED' }),
    });
  if (u.includes('/api/acquire-signal'))
    return req.respond({
      status: 200,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ modulation: 'QAM16', snr: 14, signal_matrix: SIGNAL }),
    });
  if (u.includes('/api/execute-inference'))
    return req.respond({
      status: 403,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ detail: 'ROGUE TRANSMISSION DETECTED: Execution Halted.' }),
    });
  return req.continue();
});

await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
await page.waitForSelector('#passphrase');
await page.type('#passphrase', 'admin');
await page.click('button[type="submit"]');
await page.waitForFunction(() => !document.querySelector('#passphrase'), { timeout: 10000 });
await new Promise((r) => setTimeout(r, 600));

// Navigate to wargame, acquire, execute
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
await new Promise((r) => setTimeout(r, 600));
await page.evaluate(() => {
  const buttons = Array.from(document.querySelectorAll('button'));
  const exec = buttons.find((b) => b.textContent && b.textContent.includes('Execute Inference'));
  if (exec) exec.click();
});
await new Promise((r) => setTimeout(r, 1500));

await page.screenshot({ path, fullPage: false });
await browser.close();
console.log(`saved ${path}`);
