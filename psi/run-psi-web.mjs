#!/usr/bin/env node
/**
 * Fallback when PSI API anonymous daily quota is exhausted:
 * drive pagespeed.web.dev UI via Chromium and scrape category scores + CWV.
 */
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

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

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function loadExisting() {
  if (!existsSync(outPath)) return [];
  try {
    return JSON.parse(readFileSync(outPath, 'utf8'));
  } catch {
    return [];
  }
}

function hasRow(rows, url, strategy) {
  return rows.some((r) => r.url === url && r.strategy === strategy && r.scores?.performance != null);
}

async function interceptPsi(page, targetUrl, strategy) {
  const form = strategy === 'mobile' ? 'mobile' : 'desktop';
  const analysisUrl = `https://pagespeed.web.dev/analysis?url=${encodeURIComponent(targetUrl)}&form_factor=${form}`;

  const apiPromise = page.waitForResponse(
    (res) =>
      res.url().includes('pagespeedonline/v5/runPagespeed') &&
      res.url().includes(encodeURIComponent(targetUrl).replace(/%2F/g, '%2F')) &&
      res.status() === 200,
    { timeout: 180_000 }
  ).catch(() => null);

  // broader catch: any successful runPagespeed
  const anyPromise = page.waitForResponse(
    (res) => res.url().includes('runPagespeed') && res.status() === 200,
    { timeout: 180_000 }
  ).catch(() => null);

  await page.goto(analysisUrl, { waitUntil: 'domcontentloaded', timeout: 90_000 });

  let res = await Promise.race([apiPromise, anyPromise]);
  if (!res) {
    // wait for UI scores
    await page.waitForTimeout(5000);
    res = await anyPromise;
  }
  if (!res) throw new Error('no runPagespeed response');

  const data = await res.json();
  const lhr = data.lighthouseResult;
  if (!lhr) throw new Error('no lighthouseResult: ' + JSON.stringify(data.error || {}).slice(0, 200));

  const score = (id) => {
    const s = lhr.categories?.[id]?.score;
    return s == null ? null : Math.round(s * 100);
  };
  const num = (id) => lhr.audits?.[id]?.numericValue ?? null;
  const reqs = lhr.audits?.['network-requests']?.details?.items?.length ?? null;

  return {
    url: targetUrl,
    strategy,
    source: 'pagespeed.web.dev (intercepted runPagespeed)',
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

const results = loadExisting().filter((r) => r.scores?.performance != null);
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
const page = await context.newPage();

try {
  for (const url of URLS) {
    for (const strategy of STRATEGIES) {
      if (hasRow(results, url, strategy)) {
        console.error(`skip existing ${strategy} ${url}`);
        continue;
      }
      console.error(`WEB PSI ${strategy} ${url}`);
      try {
        const row = await interceptPsi(page, url, strategy);
        results.push(row);
        console.error(
          `  perf=${row.scores.performance} a11y=${row.scores.accessibility} bp=${row.scores['best-practices']} seo=${row.scores.seo} LCP=${Math.round(row.metrics.lcp)}`
        );
      } catch (e) {
        console.error(`  FAIL: ${e.message}`);
        results.push({ url, strategy, error: String(e.message), fetchedAt: new Date().toISOString() });
      }
      writeFileSync(outPath, JSON.stringify(results, null, 2) + '\n');
      await sleep(8000);
    }
  }
} finally {
  await browser.close();
}

writeFileSync(outPath, JSON.stringify(results, null, 2) + '\n');
console.error(`wrote ${outPath} (${results.length} rows)`);
