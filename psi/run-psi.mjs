#!/usr/bin/env node
/** Google PageSpeed Insights v5 — 10 URLs × mobile/desktop. No API key; retry on 429. */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const BASE = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';
const CATS = ['performance', 'accessibility', 'best-practices', 'seo'];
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

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function scoreOf(lhr, id) {
  const s = lhr?.categories?.[id]?.score;
  return s == null ? null : Math.round(s * 100);
}

function auditNum(lhr, id) {
  const v = lhr?.audits?.[id]?.numericValue;
  return v == null ? null : v;
}

function requestCount(lhr) {
  const items = lhr?.audits?.['network-requests']?.details?.items;
  if (Array.isArray(items)) return items.length;
  const n = lhr?.audits?.['network-requests']?.numericValue;
  return n == null ? null : n;
}

function extract(url, strategy, data) {
  const lhr = data.lighthouseResult;
  return {
    url,
    strategy,
    fetchedAt: new Date().toISOString(),
    scores: {
      performance: scoreOf(lhr, 'performance'),
      accessibility: scoreOf(lhr, 'accessibility'),
      'best-practices': scoreOf(lhr, 'best-practices'),
      seo: scoreOf(lhr, 'seo'),
    },
    metrics: {
      fcp: auditNum(lhr, 'first-contentful-paint'),
      lcp: auditNum(lhr, 'largest-contentful-paint'),
      tbt: auditNum(lhr, 'total-blocking-time'),
      cls: auditNum(lhr, 'cumulative-layout-shift'),
      si: auditNum(lhr, 'speed-index'),
      bytes: auditNum(lhr, 'total-byte-weight'),
      reqs: requestCount(lhr),
    },
  };
}

async function runOne(url, strategy, attempt = 1) {
  const u = new URL(BASE);
  u.searchParams.set('url', url);
  u.searchParams.set('strategy', strategy);
  for (const c of CATS) u.searchParams.append('category', c);

  const res = await fetch(u);
  if (res.status === 429 || res.status === 503) {
    if (attempt > 12) throw new Error(`${res.status} after ${attempt} tries for ${strategy} ${url}`);
    const wait = Math.min(180_000, 60_000 + 15_000 * attempt);
    console.error(`rate-limit ${res.status} ${strategy} ${url} — wait ${Math.round(wait / 1000)}s (try ${attempt})`);
    await sleep(wait);
    return runOne(url, strategy, attempt + 1);
  }
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status} ${strategy} ${url}: ${body.slice(0, 400)}`);
  }
  const data = await res.json();
  return extract(url, strategy, data);
}

mkdirSync(__dirname, { recursive: true });
const outPath = join(__dirname, 'psi-results.json');

console.error('cooling down 90s before first request…');
await sleep(90_000);

const results = [];
for (const url of URLS) {
  for (const strategy of STRATEGIES) {
    process.stderr.write(`PSI ${strategy} ${url}\n`);
    try {
      const row = await runOne(url, strategy);
      results.push(row);
      console.error(
        `  perf=${row.scores.performance} a11y=${row.scores.accessibility} bp=${row.scores['best-practices']} seo=${row.scores.seo} LCP=${Math.round(row.metrics.lcp)}ms`
      );
    } catch (e) {
      console.error(`  FAIL: ${e.message}`);
      results.push({ url, strategy, error: String(e.message), fetchedAt: new Date().toISOString() });
    }
    writeFileSync(outPath, JSON.stringify(results, null, 2) + '\n');
    await sleep(20_000);
  }
}

writeFileSync(outPath, JSON.stringify(results, null, 2) + '\n');
console.error(`wrote ${outPath} (${results.length} rows)`);
