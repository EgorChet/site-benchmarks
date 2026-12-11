#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rows = JSON.parse(readFileSync(join(__dirname, 'psi-results.json'), 'utf8'));
const by = Object.fromEntries(rows.map((r) => [`${r.url}|${r.strategy}`, r]));
const video = JSON.parse(readFileSync(join(__dirname, 'safari/redgold-video-report.json'), 'utf8'));
const schema = JSON.parse(readFileSync(join(__dirname, 'schema-results.json'), 'utf8'));

function fmtMs(v) {
  if (v == null) return '—';
  if (v >= 1000) return `${(v / 1000).toFixed(1).replace(/\.0$/, '')} s`;
  return `${Math.round(v)} ms`;
}
function fmtBytes(v) {
  if (v == null) return '—';
  if (v >= 1e6) return `${(v / 1e6).toFixed(1)} MB`;
  if (v >= 1e3) return `${(v / 1e3).toFixed(0)} KB`;
  return `${v} B`;
}
function cls(v) {
  return typeof v === 'number' ? v.toFixed(3) : v ?? '—';
}
function play(v) {
  return !v.paused && v.readyState >= 2 ? 'да' : 'нет';
}

const pairs = [
  ['Виктория', 'https://v-seafood.ru/', 'https://egorchet.github.io/v-seafood/'],
  ['ТД Камчатка', 'https://tdkamchatka.ru/', 'https://egorchet.github.io/tdkamchatka/'],
  ['Фитнес Точка', 'https://fitnes-tochka.ru/', 'https://egorchet.github.io/fitnes-tochka/'],
  ['Красное Золото', 'https://redgold.ru/', 'https://egorchet.github.io/redgold/'],
  ['Тест Качества (lab-tk)', 'https://lab-tk.ru/', 'https://egorchet.github.io/lab-tk/'],
];

let md = `# Внешние проверки (PSI / Safari / schema.org)

Дата: ${new Date().toISOString().slice(0, 10)}

## Важно про PageSpeed Insights API

Запрос к \`googleapis.com/pagespeedonline/v5/runPagespeed\` без ключа вернул **429 RESOURCE_EXHAUSTED**: дневная квота анонимного проекта Google исчерпана (\`Queries per day\`). Повтор через несколько минут и через UI pagespeed.web.dev — тот же отказ.

Поэтому цифры ниже собраны **локальным Lighthouse** (тот же движок, что у PSI): категории performance / accessibility / best-practices / seo, метрики FCP, LCP, TBT, CLS, Speed Index, total-byte-weight, число запросов. Источник в \`psi-results.json\`: \`lighthouse-local (PSI API daily quota exhausted)\`.

Чтобы повторить именно Google PSI: положить API-ключ в окружение и снова запустить \`psi/run-psi.mjs\` (или подождать сброса дневной квоты).

Сырые данные: [\`psi-results.json\`](./psi-results.json).

## Таблица: телефон (mobile), старый → новый

| Сайт | Старый (live) | Новый (GitHub Pages) |
|------|---------------|----------------------|
`;

for (const [name, oldU, newU] of pairs) {
  const o = by[`${oldU}|mobile`];
  const n = by[`${newU}|mobile`];
  md += `| ${name} | perf **${o?.scores?.performance ?? '—'}**, LCP ${o ? fmtMs(o.metrics.lcp) : '—'}, ${o ? fmtBytes(o.metrics.bytes) : '—'} | perf **${n?.scores?.performance ?? '—'}**, LCP ${n ? fmtMs(n.metrics.lcp) : '—'}, ${n ? fmtBytes(n.metrics.bytes) : '—'} |\n`;
}

md += `
### Детали mobile (все категории)

| URL | perf | a11y | bp | seo | FCP | LCP | TBT | CLS | SI | bytes | reqs |
|-----|------|------|----|-----|-----|-----|-----|-----|----|-------|------|
`;

for (const [, oldU, newU] of pairs) {
  for (const u of [oldU, newU]) {
    const r = by[`${u}|mobile`];
    if (!r?.scores) continue;
    const { scores: s, metrics: m } = r;
    md += `| ${u} | ${s.performance} | ${s.accessibility} | ${s['best-practices']} | ${s.seo} | ${fmtMs(m.fcp)} | ${fmtMs(m.lcp)} | ${fmtMs(m.tbt)} | ${cls(m.cls)} | ${fmtMs(m.si)} | ${fmtBytes(m.bytes)} | ${m.reqs} |\n`;
  }
}

md += `
## Таблица: компьютер (desktop)

| URL | perf | a11y | bp | seo | FCP | LCP | TBT | CLS | SI | bytes | reqs |
|-----|------|------|----|-----|-----|-----|-----|-----|----|-------|------|
`;

for (const [, oldU, newU] of pairs) {
  for (const u of [oldU, newU]) {
    const r = by[`${u}|desktop`];
    if (!r?.scores) continue;
    const { scores: s, metrics: m } = r;
    md += `| ${u} | ${s.performance} | ${s.accessibility} | ${s['best-practices']} | ${s.seo} | ${fmtMs(m.fcp)} | ${fmtMs(m.lcp)} | ${fmtMs(m.tbt)} | ${cls(m.cls)} | ${fmtMs(m.si)} | ${fmtBytes(m.bytes)} | ${m.reqs} |\n`;
  }
}

md += `
## Safari / WebKit (Playwright webkit)

Проверка \`https://egorchet.github.io/redgold/\`:

| Режим | Видео играет | muted | Горизонтальный скролл | Ошибки консоли | src |
|-------|--------------|-------|------------------------|----------------|-----|
| 390×844 | ${play(video.mobile.video)} | ${video.mobile.video.muted ? 'да' : 'нет'} | ${video.mobile.overflow.overflowX ? 'есть' : 'нет'} | ${video.mobile.consoleErrors.length ? video.mobile.consoleErrors.join('; ') : 'нет'} | \`${video.mobile.video.src.split('/').pop()}\` |
| 1440×900 | ${play(video.desktop.video)} | ${video.desktop.video.muted ? 'да' : 'нет'} | ${video.desktop.overflow.overflowX ? 'есть' : 'нет'} | ${video.desktop.consoleErrors.length ? video.desktop.consoleErrors.join('; ') : 'нет'} | \`${video.desktop.video.src.split('/').pop()}\` |

Скриншоты первого экрана (iPhone 390×844) в [\`safari/\`](./safari/):
- \`v-seafood-iphone-fold.png\`
- \`tdkamchatka-iphone-fold.png\`
- \`fitnes-tochka-iphone-fold.png\`
- \`redgold-iphone-fold.png\` + \`redgold-desktop-fold.png\`
- \`lab-tk-iphone-fold.png\`

Отчёт видео: [\`safari/redgold-video-report.json\`](./safari/redgold-video-report.json).

## Валидация разметки (validator.schema.org)

| Сайт | Типы | Ошибки | Предупреждения |
|------|------|--------|----------------|
`;

for (const s of schema) {
  const issues =
    (s.issues || [])
      .map((i) => `${i.errorType || ''} ${i.field || ''}`.trim())
      .filter(Boolean)
      .join('; ') || '—';
  md += `| ${s.id} | ${(s.types || []).join(', ')} | ${s.totalNumErrors ?? 0} | ${s.totalNumWarnings ?? 0}${s.totalNumWarnings ? ` (${issues})` : ''} |\n`;
}

md += `
Кратко:
- **v-seafood, tdkamchatka, fitnes-tochka, redgold** — ошибок и предупреждений нет.
- **lab-tk** — 1 предупреждение: \`UNKNOWN_FIELD\` для \`openingHours\` на \`Organization\` (лучше \`openingHoursSpecification\` / тип LocalBusiness).

Сырые сводки: [\`schema-results.json\`](./schema-results.json).
`;

writeFileSync(join(__dirname, 'README.md'), md);
console.error('wrote README.md');
