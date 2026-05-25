import puppeteer from 'puppeteer';
import { mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const url = process.argv[2] || 'http://localhost:3001';
const section = process.argv[3] || 'nexus';
const label = process.argv[4] || section;

const outDir = '../temporary screenshots';
if (!existsSync(outDir)) await mkdir(outDir, { recursive: true });

const existing = await readdir(outDir).catch(() => []);
const nums = existing
  .map((n) => /^screenshot-(\d+)/.exec(n)?.[1])
  .filter(Boolean)
  .map(Number);
const next = (nums.length ? Math.max(...nums) : 0) + 1;
const filename = `screenshot-${next}-${label}.png`;
const path = join(outDir, filename);

// Mock payloads
const MOCK_HEALTH = {
  status: 'TRIPLE-CORE ONLINE',
  hardware: 'CUDA',
  data_vault: 'SECURED',
};
const MOCK_SIGNAL = (() => {
  const I = Array.from({ length: 128 }, (_, i) =>
    Math.sin(i * 0.18) * 0.7 + Math.sin(i * 0.05) * 0.3 + (Math.random() - 0.5) * 0.15,
  );
  const Q = Array.from({ length: 128 }, (_, i) =>
    Math.cos(i * 0.18) * 0.6 + Math.cos(i * 0.07) * 0.35 + (Math.random() - 0.5) * 0.15,
  );
  return [I, Q];
})();
const MOCK_HEATMAP = Array.from({ length: 128 }, (_, i) =>
  Math.exp(-Math.pow((i - 64) / 22, 2)) * 0.95,
);
const MOCK_INFERENCE = {
  status: 'SUCCESS',
  audio_base64:
    'UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=',
  baseline_cnn: {
    prediction: 'QPSK',
    confidence: 65.4,
    latency_ms: 6.2,
    engine_used: 'PyTorch VRAM',
    confidence_matrix: { '8PSK': 0.121, QPSK: 0.654, BPSK: 0.08, QAM16: 0.04, AM_DSB: 0.03, GFSK: 0.02 },
  },
  advanced_resnet: {
    prediction: 'QAM16',
    confidence: 98.2,
    latency_ms: 1.1,
    engine_used: 'ONNX C++ Engine',
    heatmap: MOCK_HEATMAP,
    confidence_matrix: { QAM16: 0.982, QPSK: 0.012, '8PSK': 0.005, QAM64: 0.001 },
  },
  apex_hybrid: {
    prediction: 'QAM16',
    confidence: 91.5,
    latency_ms: 14.5,
    engine_used: 'PyTorch VRAM (Self-Attention)',
    confidence_matrix: { QAM16: 0.915, QPSK: 0.04, '8PSK': 0.02, QAM64: 0.015 },
  },
};
const MOCK_ACQUIRE = {
  modulation: 'QAM16',
  snr: 14,
  signal_matrix: MOCK_SIGNAL,
};

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1.5 });

page.on('console', (msg) => console.log('[browser]', msg.type(), msg.text()));
page.on('pageerror', (err) => console.log('[pageerror]', err.message));
page.on('requestfailed', (r) => console.log('[reqfail]', r.url(), r.failure()?.errorText));

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': '*',
  'Access-Control-Allow-Headers': '*',
};
function respond(req, body) {
  return req.respond({
    status: 200,
    headers: { ...CORS, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

await page.setRequestInterception(true);
page.on('request', (req) => {
  const u = req.url();
  if (req.method() === 'OPTIONS' && u.includes('/api/')) {
    return req.respond({ status: 204, headers: CORS, body: '' });
  }
  if (u.includes('/api/auth')) return respond(req, { status: 'authenticated' });
  if (u.includes('/api/system-health')) return respond(req, MOCK_HEALTH);
  if (u.includes('/api/acquire-signal')) return respond(req, MOCK_ACQUIRE);
  if (u.includes('/api/execute-inference')) return respond(req, MOCK_INFERENCE);
  return req.continue();
});

await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });

// Login
await page.waitForSelector('#passphrase');
await page.type('#passphrase', 'admin');
await page.click('button[type="submit"]');
await page.waitForFunction(() => !document.querySelector('#passphrase'), { timeout: 10000 });
await new Promise((r) => setTimeout(r, 1200));

// Navigate to section by clicking the sidebar nav
const map = {
  nexus: 'Nexus',
  sensory: 'Sensory',
  wargame: 'Wargame',
  intercept: 'Intercept',
  neural: 'Neural',
  diagnostics: 'Diagnostics',
};
const navLabel = map[section];
if (navLabel && navLabel !== 'Nexus') {
  await page.evaluate((label) => {
    const buttons = Array.from(document.querySelectorAll('aside button'));
    const btn = buttons.find((b) => b.textContent && b.textContent.includes(label));
    if (btn) btn.click();
  }, navLabel);
  await new Promise((r) => setTimeout(r, 600));
}

// For neural / sensory we need an inference run first
if (section === 'neural' || section === 'sensory') {
  // simulate acquire + execute by clicking buttons through wargame
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('aside button'));
    const btn = buttons.find((b) => b.textContent && b.textContent.includes('Wargame'));
    if (btn) btn.click();
  });
  await new Promise((r) => setTimeout(r, 400));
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
  await new Promise((r) => setTimeout(r, 1200));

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
