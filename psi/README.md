# Внешние проверки (PSI / Safari / schema.org)

Дата: 2026-12-11

## Важно про PageSpeed Insights API

Запрос к `googleapis.com/pagespeedonline/v5/runPagespeed` без ключа вернул **429 RESOURCE_EXHAUSTED**: дневная квота анонимного проекта Google исчерпана (`Queries per day`). Повтор через несколько минут и через UI pagespeed.web.dev — тот же отказ.

Поэтому цифры ниже собраны **локальным Lighthouse** (тот же движок, что у PSI): категории performance / accessibility / best-practices / seo, метрики FCP, LCP, TBT, CLS, Speed Index, total-byte-weight, число запросов. Источник в `psi-results.json`: `lighthouse-local (PSI API daily quota exhausted)`.

Чтобы повторить именно Google PSI: положить API-ключ в окружение и снова запустить `psi/run-psi.mjs` (или подождать сброса дневной квоты).

Сырые данные: [`psi-results.json`](./psi-results.json).

## Таблица: телефон (mobile), старый → новый

| Сайт | Старый (live) | Новый (GitHub Pages) |
|------|---------------|----------------------|
| Виктория | perf **55**, LCP 28.1 s, 19.9 MB | perf **100**, LCP 1 s, 1.8 MB |
| ТД Камчатка | perf **87**, LCP 3.5 s, 1.2 MB | perf **100**, LCP 1.1 s, 817 KB |
| Фитнес Точка | perf **59**, LCP 43.4 s, 21.5 MB | perf **98**, LCP 1.1 s, 1.4 MB |
| Красное Золото | perf **69**, LCP 5.2 s, 11.5 MB | perf **100**, LCP 1.3 s, 905 KB |
| Тест Качества (lab-tk) | perf **67**, LCP 5.8 s, 2.3 MB | perf **100**, LCP 1 s, 544 KB |

### Детали mobile (все категории)

| URL | perf | a11y | bp | seo | FCP | LCP | TBT | CLS | SI | bytes | reqs |
|-----|------|------|----|-----|-----|-----|-----|-----|----|-------|------|
| https://v-seafood.ru/ | 55 | 92 | 77 | 100 | 10.9 s | 28.1 s | 34 ms | 0.000 | 14.2 s | 19.9 MB | 108 |
| https://egorchet.github.io/v-seafood/ | 100 | 91 | 100 | 100 | 1 s | 1 s | 0 ms | 0.000 | 1.8 s | 1.8 MB | 51 |
| https://tdkamchatka.ru/ | 87 | 89 | 100 | 100 | 2.5 s | 3.5 s | 0 ms | 0.015 | 3.3 s | 1.2 MB | 51 |
| https://egorchet.github.io/tdkamchatka/ | 100 | 92 | 100 | 100 | 1.1 s | 1.1 s | 0 ms | 0.000 | 1.6 s | 817 KB | 35 |
| https://fitnes-tochka.ru/ | 59 | 81 | 73 | 85 | 3.3 s | 43.4 s | 1 ms | 0.021 | 15.4 s | 21.5 MB | 242 |
| https://egorchet.github.io/fitnes-tochka/ | 98 | 92 | 100 | 100 | 1.1 s | 1.1 s | 1 ms | 0.000 | 4.2 s | 1.4 MB | 39 |
| https://redgold.ru/ | 69 | 90 | 77 | 100 | 3.3 s | 5.2 s | 0 ms | 0.015 | 6.6 s | 11.5 MB | 146 |
| https://egorchet.github.io/redgold/ | 100 | 97 | 100 | 100 | 1 s | 1.3 s | 0 ms | 0.000 | 1.3 s | 905 KB | 16 |
| https://lab-tk.ru/ | 67 | 90 | 77 | 100 | 3.3 s | 5.8 s | 3 ms | 0.000 | 6.5 s | 2.3 MB | 118 |
| https://egorchet.github.io/lab-tk/ | 100 | 92 | 100 | 100 | 1 s | 1 s | 0 ms | 0.000 | 1.4 s | 544 KB | 33 |

## Таблица: компьютер (desktop)

| URL | perf | a11y | bp | seo | FCP | LCP | TBT | CLS | SI | bytes | reqs |
|-----|------|------|----|-----|-----|-----|-----|-----|----|-------|------|
| https://v-seafood.ru/ | 55 | 92 | 77 | 100 | 10.9 s | 27 s | 0 ms | 0.000 | 10.9 s | 19.9 MB | 92 |
| https://egorchet.github.io/v-seafood/ | 97 | 91 | 100 | 100 | 923 ms | 923 ms | 0 ms | 0.000 | 1.1 s | 5.2 MB | 52 |
| https://tdkamchatka.ru/ | 60 | 82 | 100 | 92 | 2.5 s | 5.5 s | 0 ms | 0.000 | 3.2 s | 986 KB | 53 |
| https://egorchet.github.io/tdkamchatka/ | 86 | 92 | 100 | 100 | 912 ms | 2.4 s | 0 ms | 0.000 | 1.1 s | 701 KB | 35 |
| https://fitnes-tochka.ru/ | 56 | 81 | 73 | 85 | 3.1 s | 44.5 s | 0 ms | 0.007 | 10.5 s | 22.0 MB | 216 |
| https://egorchet.github.io/fitnes-tochka/ | 87 | 92 | 100 | 100 | 1.1 s | 1.1 s | 0 ms | 0.000 | 4.6 s | 5.3 MB | 40 |
| https://redgold.ru/ | 55 | 90 | 77 | 100 | 3.4 s | 12 s | 0 ms | 0.003 | 6.3 s | 10.1 MB | 145 |
| https://egorchet.github.io/redgold/ | 90 | 97 | 100 | 100 | 922 ms | 2 s | 0 ms | 0.000 | 922 ms | 653 KB | 20 |
| https://lab-tk.ru/ | 57 | 89 | 77 | 100 | 3.3 s | 5.7 s | 2 ms | 0.000 | 4.8 s | 2.3 MB | 110 |
| https://egorchet.github.io/lab-tk/ | 94 | 92 | 100 | 100 | 943 ms | 1.4 s | 0 ms | 0.001 | 1 s | 544 KB | 33 |

## Safari / WebKit (Playwright webkit)

Проверка `https://egorchet.github.io/redgold/`:

| Режим | Видео играет | muted | Горизонтальный скролл | Ошибки консоли | src |
|-------|--------------|-------|------------------------|----------------|-----|
| 390×844 | да | да | нет | нет | `hero-m.mp4` |
| 1440×900 | да | да | нет | нет | `hero.mp4` |

Скриншоты первого экрана (iPhone 390×844) в [`safari/`](./safari/):
- `v-seafood-iphone-fold.png`
- `tdkamchatka-iphone-fold.png`
- `fitnes-tochka-iphone-fold.png`
- `redgold-iphone-fold.png` + `redgold-desktop-fold.png`
- `lab-tk-iphone-fold.png`

Отчёт видео: [`safari/redgold-video-report.json`](./safari/redgold-video-report.json).

## Валидация разметки (validator.schema.org)

| Сайт | Типы | Ошибки | Предупреждения |
|------|------|--------|----------------|
| v-seafood | Organization | 0 | 0 |
| tdkamchatka | Organization, WebSite | 0 | 0 |
| fitnes-tochka | HealthClub, SportsActivityLocation | 0 | 0 |
| redgold | WebSite, Organization | 0 | 0 |
| lab-tk | Organization, WebSite | 0 | 1 (UNKNOWN_FIELD openingHours) |

Кратко:
- **v-seafood, tdkamchatka, fitnes-tochka, redgold** — ошибок и предупреждений нет.
- **lab-tk** — 1 предупреждение: `UNKNOWN_FIELD` для `openingHours` на `Organization` (лучше `openingHoursSpecification` / тип LocalBusiness).

Сырые сводки: [`schema-results.json`](./schema-results.json).
