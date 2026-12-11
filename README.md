# site-benchmarks

Витрина итогов по пяти сайтам: «было → стало» (Lighthouse, Core Web Vitals, вес, SEO, доступность), живой просмотр сайтов и открытые дизайн-системы (токены, CSS, DTCG JSON, документация).

Статическая страница без сборки: `index.html`, `assets/`, `data.json`, `shots/`, `ds/`.

- `ds/` — экспорт дизайн-систем: `python3 scripts/build-ds.py` (читает `scripts/ds-meta.json` и файлы сайтов).
- `scripts/update-content.py <lh.json>` — подмешивает свежие замеры Lighthouse в `data.json` и пересчитывает числовые пункты.
- `docs/DESIGN-SYSTEM.md` — дизайн-система самого хаба.
