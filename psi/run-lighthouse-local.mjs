#!/usr/bin/env node
/**
 * Local Lighthouse (same engine as PSI) — used only if Google API daily quota is exhausted.
 * Writes/merges into psi-results.json with source: "lighthouse-local".
 */
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outPath = join(__dirname, 'psi-results.json');
mkdirSync(__dirname, { recursive: true });

const URLS = [
  'https://egorchet.github.io/v-seafood/',
  'https://egorchet.github.io/tdkamchatka/',
  'https://egorchet.github.io/fitnes-tochka/',
  'https://egorchet.github.io/redgold/',
  'https://egorchet.github.io/lab-tk/',
  'https://v-seafood.ru/',
  'https://tdkamchatka.ru/',
  'https://fitnes-tochka.ru/',
  'https://redgold.ru/',
  'https://lab-tk.ru/',
];
const STRATEGIES = ['mobile', 'desktop'];

function load() {
  if (!existsSync(outPath)) return [];
  try {
    return JSON.parse(readFileSync(outPath, 'utf8'));
  } catch {
    return [];
  }
}

function runLh(url, strategy) {
  return new Promise((resolve, reject) => {
    const out = join(tmpdir(), `lh-${strategy}-${Buffer.from(url).toString('hex').slice(0, 24)}.json`);
    const args = [
      'lighthouse',
      url,
      `--output=json`,
      `--output-path=${out}`,
      `--form-factor=${strategy}`,
      `--screenEmulation.mobile=${strategy === 'mobile'}`,
      '--only-categories=performance,accessibility,best-practices,seo',
      '--chrome-flags=--headless --no-sandbox --disable-gpu',
      '--quiet',
    ];
    if (strategy === 'desktop') {
      args.push('--screenEmulation.width=1350', '--screenEmulation.height=940', '--screenEmulation.deviceScaleFactor=1', '--emulatedUserAgent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    }
    const child = spawn('npx', ['--yes', ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
    let err = '';
    child.stderr.on('data', (d) => (err += d));
    child.on('close', (code) => {
      if (code !== 0) return reject(new Error(err.slice(0, 500) || `exit ${code}`));
      try {
        const lhr = JSON.parse(readFileSync(out, 'utf8'));
        resolve(lhr);
      } catch (e) {
        reject(e);
      }
    });
  });
}

function extract(url, strategy, lhr) {
  const score = (id) => {
    const s = lhr.categories?.[id]?.score;
    return s == null ? null : Math.round(s * 100);
  };
  const num = (id) => lhr.audits?.[id]?.numericValue ?? null;
  const reqs = lhr.audits?.['network-requests']?.details?.items?.length ?? null;
  return {
    url,
    strategy,
    source: 'lighthouse-local (PSI API daily quota exhausted)',
    fetchedAt: new Date().toISOString(),
    scores: {
      performance: score('performance'),
      accessibility: score('accessibility'),
      'best-practices': score('best-practices'),
      seo: score('seo'),
    },
    metrics: {
      fcp: num('first-contentful-paint'),
      lcp: num('largest-contentful-paint'),
      tbt: num('total-blocking-time'),
      cls: num('cumulative-layout-shift'),
      si: num('speed-index'),
      bytes: num('total-byte-weight'),
      reqs,
    },
  };
}

const results = load().filter((r) => r.scores?.performance != null);
const done = new Set(results.map((r) => `${r.url}|${r.strategy}`));

for (const url of URLS) {
  for (const strategy of STRATEGIES) {
    const key = `${url}|${strategy}`;
    if (done.has(key)) {
      console.error('skip', strategy, url);
      continue;
    }
    console.error('LH', strategy, url);
    try {
      const lhr = await runLh(url, strategy);
      const row = extract(url, strategy, lhr);
      results.push(row);
      console.error(`  perf=${row.scores.performance} LCP=${Math.round(row.metrics.lcp)}`);
    } catch (e) {
      console.error('FAIL', e.message);
      results.push({ url, strategy, error: String(e.message), fetchedAt: new Date().toISOString() });
    }
    writeFileSync(outPath, JSON.stringify(results, null, 2) + '\n');
  }
}
writeFileSync(outPath, JSON.stringify(results, null, 2) + '\n');
console.error('done', results.length);
