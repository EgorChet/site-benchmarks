#!/usr/bin/env node
/** WebKit (Safari engine): redgold video check + fold screenshots for 5 new sites. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { webkit, devices } from 'playwright';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, 'safari');
mkdirSync(outDir, { recursive: true });

const NEW = [
  { id: 'v-seafood', url: 'https://egorchet.github.io/v-seafood/' },
  { id: 'tdkamchatka', url: 'https://egorchet.github.io/tdkamchatka/' },
  { id: 'fitnes-tochka', url: 'https://egorchet.github.io/fitnes-tochka/' },
  { id: 'redgold', url: 'https://egorchet.github.io/redgold/' },
  { id: 'lab-tk', url: 'https://egorchet.github.io/lab-tk/' },
];

async function checkVideo(browser) {
  const report = { mobile: null, desktop: null };

  // iPhone-like 390×844
  {
    const ctx = await browser.newContext({
      ...devices['iPhone 13'],
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      hasTouch: true,
      isMobile: true,
    });
    const page = await ctx.newPage();
    const consoleErrors = [];
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text());
    });
    page.on('pageerror', (e) => consoleErrors.push(String(e)));
    await page.goto('https://egorchet.github.io/redgold/', { waitUntil: 'networkidle', timeout: 90_000 });
    await page.waitForTimeout(3500);
    const video = await page.evaluate(() => {
      const v = document.querySelector('#hvid, video');
      if (!v) return { found: false };
      return {
        found: true,
        paused: v.paused,
        muted: v.muted,
        readyState: v.readyState,
        currentTime: v.currentTime,
        videoWidth: v.videoWidth,
        videoHeight: v.videoHeight,
        src: v.currentSrc || v.getAttribute('data-src') || '',
      };
    });
    const overflow = await page.evaluate(() => {
      const doc = document.documentElement;
      return { scrollWidth: doc.scrollWidth, clientWidth: doc.clientWidth, overflowX: doc.scrollWidth > doc.clientWidth + 1 };
    });
    await page.screenshot({ path: join(outDir, 'redgold-iphone-fold.png'), fullPage: false });
    report.mobile = { video, overflow, consoleErrors };
    await ctx.close();
  }

  // Desktop 1440×900
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const consoleErrors = [];
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text());
    });
    page.on('pageerror', (e) => consoleErrors.push(String(e)));
    await page.goto('https://egorchet.github.io/redgold/', { waitUntil: 'networkidle', timeout: 90_000 });
    await page.waitForTimeout(3500);
    const video = await page.evaluate(() => {
      const v = document.querySelector('#hvid, video');
      if (!v) return { found: false };
      return {
        found: true,
        paused: v.paused,
        muted: v.muted,
        readyState: v.readyState,
        currentTime: v.currentTime,
        videoWidth: v.videoWidth,
        videoHeight: v.videoHeight,
        src: v.currentSrc || v.getAttribute('data-src') || '',
      };
    });
    const overflow = await page.evaluate(() => {
      const doc = document.documentElement;
      return { scrollWidth: doc.scrollWidth, clientWidth: doc.clientWidth, overflowX: doc.scrollWidth > doc.clientWidth + 1 };
    });
    await page.screenshot({ path: join(outDir, 'redgold-desktop-fold.png'), fullPage: false });
    report.desktop = { video, overflow, consoleErrors };
    await ctx.close();
  }

  return report;
}

async function shots(browser) {
  for (const site of NEW) {
    if (site.id === 'redgold') continue; // already taken above with both sizes
    const ctx = await browser.newContext({
      ...devices['iPhone 13'],
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      hasTouch: true,
      isMobile: true,
    });
    const page = await ctx.newPage();
    await page.goto(site.url, { waitUntil: 'networkidle', timeout: 90_000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: join(outDir, `${site.id}-iphone-fold.png`), fullPage: false });
    await ctx.close();
    console.error(`shot ${site.id}`);
  }
}

const browser = await webkit.launch();
try {
  const videoReport = await checkVideo(browser);
  writeFileSync(join(outDir, 'redgold-video-report.json'), JSON.stringify(videoReport, null, 2) + '\n');
  console.error('video report:', JSON.stringify(videoReport, null, 2));
  await shots(browser);
} finally {
  await browser.close();
}
console.error('safari done');
