#!/usr/bin/env node
/** Fetch JSON-LD from 5 new sites and validate via validator.schema.org */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const URLS = [
  { id: 'v-seafood', url: 'https://egorchet.github.io/v-seafood/' },
  { id: 'tdkamchatka', url: 'https://egorchet.github.io/tdkamchatka/' },
  { id: 'fitnes-tochka', url: 'https://egorchet.github.io/fitnes-tochka/' },
  { id: 'redgold', url: 'https://egorchet.github.io/redgold/' },
  { id: 'lab-tk', url: 'https://egorchet.github.io/lab-tk/' },
];

function extractJsonLd(html) {
  const blocks = [];
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    const raw = m[1].trim();
    try {
      blocks.push(JSON.parse(raw));
    } catch {
      blocks.push({ _parseError: true, raw: raw.slice(0, 200) });
    }
  }
  return blocks;
}

async function validateUrl(pageUrl) {
  // schema.org validator accepts url= form
  const body = new URLSearchParams({ url: pageUrl });
  const res = await fetch('https://validator.schema.org/validate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      Accept: 'application/json',
    },
    body,
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    // sometimes returns JSONP-ish or HTML
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        json = JSON.parse(text.slice(start, end + 1));
      } catch {
        return { ok: false, http: res.status, raw: text.slice(0, 500) };
      }
    } else {
      return { ok: false, http: res.status, raw: text.slice(0, 500) };
    }
  }
  return { ok: true, http: res.status, result: json };
}

function summarize(validation, jsonLd) {
  const errors = [];
  const warnings = [];
  const types = [];

  for (const b of jsonLd) {
    if (b?._parseError) errors.push('JSON-LD parse error');
    else if (Array.isArray(b)) b.forEach((x) => types.push(x['@type']));
    else if (b?.['@graph']) b['@graph'].forEach((x) => types.push(x['@type']));
    else if (b?.['@type']) types.push(b['@type']);
  }

  const r = validation?.result;
  // schema.org validate response shapes vary; collect common fields
  const triples = r?.tripleGroups || r?.errors || r?.messages || [];
  if (Array.isArray(r?.errors)) {
    for (const e of r.errors) errors.push(typeof e === 'string' ? e : e.message || JSON.stringify(e));
  }
  if (Array.isArray(triples)) {
    for (const g of triples) {
      const errs = g?.errors || g?.numErrors;
      if (Array.isArray(g?.errors)) {
        for (const e of g.errors) {
          const msg = e?.message || e?.args?.join?.(' ') || JSON.stringify(e);
          (e?.severity === 'WARNING' || e?.level === 'warning' ? warnings : errors).push(msg);
        }
      }
      if (typeof errs === 'number' && errs > 0 && !g.errors) errors.push(`${errs} errors in triple group`);
    }
  }
  // Also scan whole JSON for severity fields
  const blob = JSON.stringify(r || {});
  if (/severity":"ERROR"/i.test(blob) || /"ERROR"/.test(blob)) {
    // already collected above if structured
  }

  return {
    types: [...new Set(types.flat())],
    jsonLdCount: jsonLd.length,
    errors: [...new Set(errors)].slice(0, 20),
    warnings: [...new Set(warnings)].slice(0, 20),
    validationHttp: validation?.http,
    validationOk: validation?.ok,
    rawKeys: r ? Object.keys(r) : [],
  };
}

const out = [];
for (const site of URLS) {
  process.stderr.write(`schema ${site.id}\n`);
  const htmlRes = await fetch(site.url);
  const html = await htmlRes.text();
  const jsonLd = extractJsonLd(html);
  let validation;
  try {
    validation = await validateUrl(site.url);
  } catch (e) {
    validation = { ok: false, error: String(e) };
  }
  const summary = summarize(validation, jsonLd);
  out.push({
    id: site.id,
    url: site.url,
    ...summary,
    // keep a compact sample of validator payload for debugging
    sample: validation?.result
      ? JSON.parse(JSON.stringify(validation.result, (k, v) => (typeof v === 'string' && v.length > 300 ? v.slice(0, 300) + '…' : v)))
      : validation,
  });
  await new Promise((r) => setTimeout(r, 800));
}

writeFileSync(join(__dirname, 'schema-results.json'), JSON.stringify(out, null, 2) + '\n');
console.error('wrote schema-results.json');
console.log(JSON.stringify(out.map(({ id, types, errors, warnings, jsonLdCount }) => ({ id, types, errors, warnings, jsonLdCount })), null, 2));
