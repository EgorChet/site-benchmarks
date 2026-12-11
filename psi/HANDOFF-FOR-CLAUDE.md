# Handoff for Claude — external site checks (2026-12-11)

Self-contained report from Cursor agent. Repo: `EgorChet/site-benchmarks`, commit `b934cb1` on `main`.  
Artifacts only under `~/Developer/site-benchmarks/psi/` (pushed). Other benchmark files (`data.json`, shots, etc.) were not modified in this pass.

---

## Context / what was done

1. Synced local clones in `~/Developer` (`git pull --ff-only`): `v-seafood`, `tdkamchatka`, `fitnes-tochka`, `redgold` (renamed from `redgold-concept`), `lab-tk`, `egorchet.github.io`, `site-benchmarks`. All clean `main...origin/main`.
2. Tried Google PageSpeed Insights API for 10 URLs × mobile/desktop.
3. Safari/WebKit checks via Playwright webkit (redgold hero video + fold screenshots for 5 new sites).
4. JSON-LD validation via `validator.schema.org` for 5 new sites.
5. Committed/pushed **only** `psi/` to `site-benchmarks` main.

---

## Caveat: Google PSI API

Anonymous calls to  
`https://www.googleapis.com/pagespeedonline/v5/runPagespeed`  
returned **429 RESOURCE_EXHAUSTED** — daily Queries quota on Google’s shared project.  
pagespeed.web.dev UI scrape hit the same wall.

**Numbers below are from local Lighthouse** (same engine as PSI), tagged in JSON as  
`source: "lighthouse-local (PSI API daily quota exhausted)"`.

Raw: `psi/psi-results.json`  
Tables: `psi/README.md`  
To get real Google PSI later: API key in env + `node psi/run-psi.mjs`, or wait for daily quota reset.

---

## URLs measured

**New (GitHub Pages):**
- https://egorchet.github.io/v-seafood/
- https://egorchet.github.io/tdkamchatka/
- https://egorchet.github.io/fitnes-tochka/
- https://egorchet.github.io/redgold/
- https://egorchet.github.io/lab-tk/

**Old (live):**
- https://v-seafood.ru/
- https://tdkamchatka.ru/
- https://fitnes-tochka.ru/
- https://redgold.ru/
- https://lab-tk.ru/

---

## Mobile Lighthouse — old → new (headline)

| Site | Old perf / LCP / weight | New perf / LCP / weight |
|------|-------------------------|-------------------------|
| Victoria (v-seafood) | **55** / 28.1 s / 19.9 MB | **100** / 1.0 s / 1.8 MB |
| TD Kamchatka | **87** / 3.5 s / 1.2 MB | **100** / 1.1 s / 817 KB |
| Fitness Tochka | **59** / 43.4 s / 21.5 MB | **98** / 1.1 s / 1.4 MB |
| Red Gold | **69** / 5.2 s / 11.5 MB | **100** / 1.3 s / 905 KB |
| Lab TK | **67** / 5.8 s / 2.3 MB | **100** / 1.0 s / 544 KB |

### Mobile — full scores (new sites)

| URL | perf | a11y | bp | seo | FCP | LCP | TBT | CLS | SI | bytes | reqs |
|-----|------|------|----|-----|-----|-----|-----|-----|----|-------|------|
| …/v-seafood/ | 100 | 91 | 100 | 100 | 1 s | 1 s | 0 | 0 | 1.8 s | 1.8 MB | 51 |
| …/tdkamchatka/ | 100 | 92 | 100 | 100 | 1.1 s | 1.1 s | 0 | 0 | 1.6 s | 817 KB | 35 |
| …/fitnes-tochka/ | 98 | 92 | 100 | 100 | 1.1 s | 1.1 s | 1 ms | 0 | 4.2 s | 1.4 MB | 39 |
| …/redgold/ | 100 | 97 | 100 | 100 | 1 s | 1.3 s | 0 | 0 | 1.3 s | 905 KB | 16 |
| …/lab-tk/ | 100 | 92 | 100 | 100 | 1 s | 1 s | 0 | 0 | 1.4 s | 544 KB | 33 |

### Desktop — new sites (perf)

| Site | new perf | new LCP | old perf | old LCP |
|------|----------|---------|----------|---------|
| v-seafood | 97 | 923 ms | 55 | 27 s |
| tdkamchatka | 86 | 2.4 s | 60 | 5.5 s |
| fitnes-tochka | 87 | 1.1 s | 56 | 44.5 s |
| redgold | 90 | 2 s | 55 | 12 s |
| lab-tk | 94 | 1.4 s | 57 | 5.7 s |

---

## Safari / WebKit (Playwright)

Target: https://egorchet.github.io/redgold/

| Viewport | Video playing | muted | horizontal overflow | console errors | file |
|----------|---------------|-------|---------------------|----------------|------|
| 390×844 | yes | yes | no | none | `hero-m.mp4` |
| 1440×900 | yes | yes | no | none | `hero.mp4` |

Screenshots (iPhone fold) in `psi/safari/`:
`v-seafood`, `tdkamchatka`, `fitnes-tochka`, `redgold` (+ desktop fold), `lab-tk`.  
Machine report: `psi/safari/redgold-video-report.json`.

---

## schema.org (validator.schema.org)

| Site | Types | Errors | Warnings |
|------|-------|--------|----------|
| v-seafood | Organization | 0 | 0 |
| tdkamchatka | Organization, WebSite | 0 | 0 |
| fitnes-tochka | HealthClub, SportsActivityLocation | 0 | 0 |
| redgold | WebSite, Organization | 0 | 0 |
| lab-tk | Organization, WebSite | 0 | **1** — `UNKNOWN_FIELD` `openingHours` on Organization (prefer `openingHoursSpecification` / LocalBusiness) |

---

## Related recent infra (same day, other commits)

- GitHub repo rename: `EgorChet/redgold-concept` → `EgorChet/redgold`
- Local: old non-git `~/Developer/redgold` → `redgold-old`; clone is `~/Developer/redgold`
- Live: https://egorchet.github.io/redgold/ (old `/redgold-concept/` → 404)
- Benchmark hub already knows redgold + lab-tk (earlier commits); this pass only added `psi/`

---

## Files Claude may want

| Path | Purpose |
|------|---------|
| `psi/README.md` | Human tables |
| `psi/psi-results.json` | All 20 runs (scores + metrics) |
| `psi/schema-results.json` | Markup validation summary |
| `psi/safari/*` | WebKit screenshots + video JSON |
| `psi/run-*.mjs` | Repro scripts (PSI / web / local LH / safari / schema) |

GitHub: https://github.com/EgorChet/site-benchmarks/tree/main/psi  
Commit: https://github.com/EgorChet/site-benchmarks/commit/b934cb1

---

## Suggested next steps for Claude (optional)

1. Re-run true Google PSI when API key available or quota resets; replace `lighthouse-local` rows.
2. Fix lab-tk JSON-LD `openingHours` warning.
3. If desired: fold `psi-results.json` into main `data.json` hub (user previously asked to keep this pass isolated in `psi/`).
4. Desktop tdkamchatka new LCP 2.4 s / perf 86 — worth a look if chasing desktop parity.
