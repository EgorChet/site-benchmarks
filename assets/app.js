(async () => {
  const [D, DS] = await Promise.all([fetch('data.json').then((r) => r.json()), fetch('ds/index.json').then((r) => r.json())])
  const $ = (s, r = document) => r.querySelector(s)
  const $$ = (s, r = document) => [...r.querySelectorAll(s)]
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  let dev = matchMedia('(min-width:900px)').matches ? 'desktop' : 'mobile'
  const CATS = [['perf', 'Скорость'], ['a11y', 'Доступность'], ['bp', 'Практики'], ['seo', 'SEO']]
  const col = (v) => (v >= 90 ? 'var(--c-success)' : v >= 50 ? 'var(--c-warning)' : 'var(--c-danger)')
  const num = (v, d = 1) => v.toFixed(d).replace('.', ',')
  const sec = (ms) => num(ms / 1000) + ' с'
  const mb = (b) => num(b / 1048576) + ' МБ'
  const FM = {
    fcp: ['Первый контент', 'FCP', sec], lcp: ['Главный элемент', 'LCP', sec], tbt: ['Блокировка потока', 'TBT', (v) => Math.round(v) + ' мс'],
    cls: ['Сдвиги вёрстки', 'CLS', (v) => num(v, 3)], si: ['Индекс скорости', 'Speed Index', sec], bytes: ['Вес страницы', 'загрузка', mb], reqs: ['Запросов', 'к серверу', (v) => Math.round(v)],
  }
  const pl = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'токен' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'токена' : 'токенов')
  window.hubPl = pl
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length
  const dsOf = (id) => DS.sites.find((s) => s.id === id)
  const brandHex = (id) => dsOf(id)?.colors.find((c) => c.name === 'c-brand')?.hex || '#7c9cff'
  window.hubAccent = Object.fromEntries(DS.sites.map((s) => [s.id, brandHex(s.id)]))
  const acc = (id) => window.hubAccent[id] || '#7c9cff'
  const shot = (s, v, d, k = 'fold') => `shots/${s.id}-${v}-${d}-${k}.webp`
  const mon = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']

  // ---------- toast ----------
  let tt
  window.hubToast = (t) => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 2200) }

  // ---------- ленивая загрузка просмотрщика дизайн-систем ----------
  let dsvP
  const loadDSV = () => dsvP || (dsvP = new Promise((res, rej) => {
    for (const h of ['assets/ds-fonts.css', 'assets/dsv.css']) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = h; document.head.appendChild(l) }
    const s = document.createElement('script'); s.src = 'assets/dsv.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s)
  }))
  const openDS = async (id, tab) => { await loadDSV(); window.DSV.open(id, tab) }

  // ---------- навигация ----------
  const NAV = [['work', 'Что сделано'], ['viewer', 'Просмотр'], [D.sites[0].id, 'Было → стало'], ['designsystems', 'Дизайн-системы'], ['method', 'Метод']]
  $('#nav').innerHTML = NAV.map(([h, n]) => `<a href="#${h}">${n}</a>`).join('')
  $('#menu').innerHTML = NAV.map(([h, n]) => `<a href="#${h}">${n}</a>`).join('')
  const burger = $('#burger'), menu = $('#menu')
  const setMenu = (on) => { menu.classList.toggle('on', on); burger.setAttribute('aria-expanded', on) }
  burger.onclick = () => setMenu(!menu.classList.contains('on'))
  menu.onclick = (e) => e.target.closest('a') && setMenu(false)

  $('#lead').textContent = D.lead
  $('#methodtext').textContent = D.method
  const d = new Date(D.updated || Date.now())
  $('#stamp').textContent = `Данные и скриншоты обновлены ${d.getDate()} ${mon[d.getMonth()]} ${d.getFullYear()}. Все сайты — статические, размещены на GitHub Pages.`
  $('#limits').innerHTML = (D.limits || []).map((t) => `<li>${esc(t)}</li>`).join('')
  $('#flinks').innerHTML = [['Страница Егора', 'https://egorchet.github.io/'], ['Репозиторий хаба', 'https://github.com/EgorChet/site-benchmarks'], ...D.sites.map((s) => [s.name, 'https://github.com/EgorChet/' + (s.repo || s.id)])].map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(n)} ↗</a>`).join('')

  // ---------- шапка: KPI, телефоны, LCP ----------
  function kpis() {
    $('#kpis').innerHTML = CATS.map(([k, n]) => {
      const o = Math.round(avg(D.sites.map((s) => s.scores[dev].old[k]))), nw = Math.round(avg(D.sites.map((s) => s.scores[dev].new[k])))
      return `<div class="kpi"><small>${n} · среднее по сайтам</small><div class="v"><s>${o}</s>→<i style="color:${col(nw)}">${nw}</i></div><div class="d">${nw >= o ? '+' : '−'}${Math.abs(nw - o)} пункт. Lighthouse</div></div>`
    }).join('')
    $('#ov').innerHTML = D.sites.map((s) => {
      const o = s.metrics[dev].old, n = s.metrics[dev].new, mx = Math.max(o.lcp, n.lcp)
      return `<div class="ovrow"><b>${esc(s.name)}</b>
        <div class="ovcell"><div class="ovbar"><i style="background:var(--c-danger);width:${(o.lcp / mx) * 100}%"></i></div><span><b>${sec(o.lcp)}</b> было</span></div>
        <div class="ovcell"><div class="ovbar"><i style="background:var(--c-success);width:${(n.lcp / mx) * 100}%"></i></div><span><b>${sec(n.lcp)}</b> стало</span></div></div>`
    }).join('')
    $$('.ovbar i').forEach((i) => { const w = i.style.width; i.style.width = 0; requestAnimationFrame(() => requestAnimationFrame(() => (i.style.width = w))) })
  }
  $('#phones').innerHTML = D.sites.map((s) => `<button class="phone" type="button" data-v="${s.id}" aria-label="Открыть ${esc(s.name)}"><span class="scr"><img src="${shot(s, 'new', 'mobile')}" alt="" width="390" height="844" loading="lazy"></span><b>${esc(s.name)}</b><small>${esc(s.domain)}</small></button>`).join('')
  $$('.phone').forEach((b) => (b.onclick = () => openView(b.dataset.v)))

  // ---------- что сделано ----------
  const IC = {
    bolt: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>', box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>',
    pal: '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.2"/><circle cx="12" cy="7.5" r="1.2"/><circle cx="16" cy="10" r="1.2"/><path d="M12 21c-1.5 0-2-1-1.5-2s1-1.5 0-2.5S9 15 12 15h4"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    srch: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  }
  function work() {
    const m = (k, v) => avg(D.sites.map((s) => s.metrics.mobile[v][k])), sc = (k, v) => Math.round(avg(D.sites.map((s) => s.scores.mobile[v][k])))
    const lo = m('lcp', 'old'), ln = m('lcp', 'new'), bo = m('bytes', 'old'), bn = m('bytes', 'new'), ro = m('reqs', 'old'), rn = m('reqs', 'new')
    const pairs = DS.sites.reduce((a, s) => a + s.pairs.length, 0), aa = DS.sites.reduce((a, s) => a + s.pairs.filter((p) => p.aa).length, 0)
    const toks = DS.sites.reduce((a, s) => a + s.counts.tokens, 0)
    const chip = (t) => `<li class="chip">${esc(t)}</li>`
    const cards = [
      ['bolt', `−${Math.round((1 - ln / lo) * 100)}%`, 'время до главного элемента', 'Быстрее на телефоне', `Главный элемент страницы (LCP) в среднем ${sec(lo)} → ${sec(ln)}; скорость Lighthouse ${sc('perf', 'old')} → ${sc('perf', 'new')}. Заставка полной длины — только при первом заходе за сессию.`, D.sites.map((s) => `${s.name} ${s.scores.mobile.new.perf}`)],
      ['box', `${num(bo / bn, 1)}×`, 'легче страница', 'Меньше трафика', `Вес главной в среднем ${mb(bo)} → ${mb(bn)}, запросов ${Math.round(ro)} → ${Math.round(rn)}.`, D.sites.map((s) => `${s.name} ${mb(s.metrics.mobile.new.bytes)}`)],
      ['pal', String(DS.sites.length), 'дизайн-систем', 'Единый словарь токенов', `${toks} токенов цвета, шрифтов, размеров, отступов, радиусов, теней и движения. Один общий слой ds.css на все системы и документация к каждой.`, ['CSS', 'DTCG JSON', 'Markdown', 'аудит'], 'designsystems'],
      ['eye', `${aa}/${pairs}`, 'пар текст/фон проходят AA', 'Доступность', `Lighthouse в среднем ${sc('a11y', 'old')} → ${sc('a11y', 'new')}. Зона нажатия ≥ 44 px, текст ≥ 12 px, поля ввода ≥ 16 px — на всех сайтах.`, ['WCAG 2.1 AA', 'фокус-кольцо', 'reduced-motion']],
      ['srch', `${D.sites.length}/${D.sites.length}`, 'сайтов открыты поиску', 'Поиск и нейропоиск', `Canonical, карта сайта, robots, llms.txt и JSON-LD. SEO Lighthouse в среднем ${sc('seo', 'old')} → ${sc('seo', 'new')}.`, ['llms.txt', 'JSON-LD', 'hreflang', 'sitemap']],
      ['phone', '390 px', 'без горизонтального скролла', 'Сначала телефон', 'Страницы проверены аудитом на 390 и 1440 px: переполнение, мелкие зоны нажатия, мелкий текст, контраст, битые картинки.', ['iPhone SE+', 'планшет', 'компьютер']],
    ]
    $('#workgrid').innerHTML = cards.map(([ic, n, sm, h, p, tags, link]) => `<article class="wcard"><span class="wi"><svg viewBox="0 0 24 24" aria-hidden="true">${IC[ic]}</svg></span><div class="wm">${n}<small>${sm}</small></div><h3>${h}</h3><p>${p}</p><ul>${tags.map(chip).join('')}</ul>${link ? `<a class="btn sm" href="#${link}">Смотреть →</a>` : ''}</article>`).join('')
  }

  // ---------- просмотр ----------
  const ALL = [...D.sites, ...(D.solo || [])]
  const HUB = [...ALL, { id: 'egorchet', name: 'Страница Егора', domain: 'egorchet.github.io', descr: 'Личная страница: проекты, кейсы с цифрами «до и после», стек.', newUrl: 'https://egorchet.github.io/' }]
  let cur = (location.hash.match(/view=([\w-]+)/) || [])[1] || HUB[0].id
  const dot = (id) => `<i style="background:${acc(id)}"></i>`
  function viewer() {
    $('#vtabs').innerHTML = HUB.map((s) => `<button type="button" role="tab" data-v="${s.id}" class="${s.id === cur ? 'on' : ''}" aria-selected="${s.id === cur}" style="--sc:${acc(s.id)}">${dot(s.id)}${esc(s.name)}</button>`).join('')
    $$('#vtabs button').forEach((b) => (b.onclick = () => openView(b.dataset.v, false)))
    drawView()
  }
  function drawView() {
    const s = HUB.find((x) => x.id === cur) || HUB[0]
    const g = s.scores && s.scores[dev]
    const sc = g ? CATS.map(([k, n]) => `<span class="vchip">${n}<b style="color:${col(g.new[k])}">${g.new[k]}</b></span>`).join('') : ''
    $('#vmeta').innerHTML = `<div><h3>${esc(s.name)}</h3><p>${esc(s.descr)}</p></div><div class="vs">${sc}${dsOf(s.id) ? `<button class="btn sm" type="button" data-ds="${s.id}">Дизайн-система</button>` : ''}<a class="btn sm" href="${s.newUrl}" target="_blank" rel="noopener">Вкладкой ↗</a></div>`
    const b = $('[data-ds]', $('#vmeta')); if (b) b.onclick = () => openDS(b.dataset.ds)
    const st = $('#vstage'); st.className = 'vstage ' + dev
    st.innerHTML = `<div class="vload">Загружаю сайт…</div><iframe src="${s.newUrl}" title="${esc(s.name)}" loading="lazy" allow="autoplay; fullscreen"></iframe>`
  }
  function openView(id, scroll = true) {
    cur = id; history.replaceState(null, '', '#view=' + id)
    $$('#vtabs button').forEach((b) => { const on = b.dataset.v === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on) })
    drawView()
    if (scroll) $('#viewer').scrollIntoView({ behavior: 'smooth' })
  }

  // ---------- сайты: было → стало ----------
  function gauge(v) {
    const r = 34, c = 2 * Math.PI * r
    return `<svg viewBox="0 0 84 84" role="img" aria-label="${v} из 100"><circle cx="42" cy="42" r="${r}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="7"/><circle cx="42" cy="42" r="${r}" fill="none" stroke="${col(v)}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - v / 100)}" transform="rotate(-90 42 42)"/><text class="n" x="42" y="49" text-anchor="middle">${v}</text></svg>`
  }
  const delta = (o, n) => {
    if (o === n) return '<span class="dd eq">без изменений</span>'
    const pct = o ? Math.round(Math.abs((n - o) / o) * 100) : 0
    return `<span class="dd ${n < o ? 'good' : 'bad'}">${n < o ? '−' : '+'}${pct}%</span>`
  }
  function siteHTML(s) {
    const ds = dsOf(s.id), pal = ds ? ds.colors.filter((c) => /^c-(bg|surface|text|brand|brand-strong|inv-bg)$/.test(c.name)).map((c) => `<i style="background:${c.hex}"></i>`).join('') : ''
    return `<section class="site" id="${s.id}" style="--sc:${acc(s.id)}"><div class="wrap">
      <div class="sh"><div class="t"><small><i></i>${esc(s.domain)}</small><h2>${esc(s.name)}</h2><p>${esc(s.descr)}</p>${ds ? `<div class="tags"><span class="chip">${esc(ds.stack)}</span><span class="chip">${ds.counts.tokens} ${pl(ds.counts.tokens)}</span><span class="chip">${ds.fonts.map((f) => f.family.replace(' Variable', '')).join(' + ')}</span></div>` : ''}</div>
        <div class="links"><a class="btn old" href="${s.oldUrl}" target="_blank" rel="noopener">Старая версия ↗</a><a class="btn pri" href="${s.newUrl}" data-open="${s.id}" target="_blank" rel="noopener">Смотреть здесь ↑</a></div></div>
      ${s.note ? `<p class="note">${esc(s.note)}</p>` : ''}
      <div class="grid2">
        <div><div class="cmp ${dev}"><img src="${shot(s, 'new', dev)}" alt="Новая версия ${esc(s.name)}" loading="lazy"><div class="a"><img src="${shot(s, 'old', dev)}" alt="Старая версия ${esc(s.name)}" loading="lazy"></div><span class="tag l">Было</span><span class="tag r">Стало</span><div class="h"></div></div>
          <div class="cmpfoot"><small>Потяните ползунок. Первый экран при загрузке.</small><button class="mbtn" type="button" data-full="${s.id}">Страница целиком</button></div></div>
        <div class="panel"><h3>Lighthouse · ${dev === 'mobile' ? 'телефон' : 'компьютер'}</h3>
          ${['old', 'new'].map((v) => `<div class="gaugerow ${v === 'old' ? 'o' : 'n'}"><b>${v === 'old' ? 'Было' : 'Стало'}</b><div class="gauges">${CATS.map(([k, n]) => { const dl = s.scores[dev].new[k] - s.scores[dev].old[k]; return `<div class="g">${gauge(s.scores[dev][v][k])}<div class="lb">${n}</div>${v === 'new' ? `<div class="dl" style="color:${dl >= 0 ? 'var(--c-success)' : 'var(--c-danger)'}">${dl >= 0 ? '+' : '−'}${Math.abs(dl)}</div>` : ''}</div>` }).join('')}</div></div>`).join('')}
        </div>
      </div>
      ${ds ? `<div class="dsline"><div class="pal">${pal}</div><div><b>Дизайн-система</b><span>${ds.counts.tokens} ${pl(ds.counts.tokens)} · ${ds.counts.colors} цветов · AA ${ds.pairs.filter((p) => p.aa).length}/${ds.pairs.length}</span></div><button class="btn sm" type="button" data-ds="${s.id}">Открыть</button></div>` : ''}
      <div class="panel full"><h3>Core Web Vitals и вес</h3><table class="m"><tr><th></th><th>Было</th><th>Стало</th><th></th></tr>
        ${Object.entries(FM).map(([k, [n, sub, f]]) => { const o = s.metrics[dev].old[k], nn = s.metrics[dev].new[k]; return `<tr><td>${n}<small>${sub}</small></td><td class="o">${f(o)}</td><td class="n">${f(nn)}</td><td>${delta(o, nn)}</td></tr>` }).join('')}</table></div>
      <div class="lists">
        <div class="panel"><h3>Что было не так</h3><ul class="list bad">${s.issues.map((i) => `<li><i>✕</i><div>${esc(i.t)}${i.e ? `<span>${esc(i.e)}</span>` : ''}</div></li>`).join('')}</ul></div>
        <div class="panel"><h3>Что стало</h3><ul class="list good">${s.gains.map((i) => `<li><i>✓</i><div>${esc(i.t)}${i.e ? `<span>${esc(i.e)}</span>` : ''}</div></li>`).join('')}</ul></div>
      </div></div></section>`
  }
  function sites() {
    $('#sites').innerHTML = D.sites.map(siteHTML).join('')
    $$('#sites [data-open]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); openView(a.dataset.open) }))
    $$('#sites [data-ds]').forEach((b) => (b.onclick = () => openDS(b.dataset.ds)))
    $$('#sites .cmp').forEach(initCmp)
    $$('#sites [data-full]').forEach((b) => (b.onclick = () => openFull(b.dataset.full)))
    $('#stabs').innerHTML = D.sites.map((s) => `<a class="chipnav" href="#${s.id}" data-s="${s.id}" style="--sc:${acc(s.id)}">${dot(s.id)}${esc(s.name)}</a>`).join('')
  }
  function initCmp(el) {
    const a = $('.a', el), h = $('.h', el)
    let drag = false
    const set = (x) => { const r = el.getBoundingClientRect(), p = Math.max(0, Math.min(1, (x - r.left) / r.width)); a.style.clipPath = `inset(0 ${(1 - p) * 100}% 0 0)`; h.style.left = p * 100 + '%' }
    el.addEventListener('pointerdown', (e) => { drag = true; el.setPointerCapture(e.pointerId); set(e.clientX) })
    el.addEventListener('pointermove', (e) => drag && set(e.clientX))
    el.addEventListener('pointerup', () => (drag = false))
    let t = 0
    const io = new IntersectionObserver((es) => {
      if (es[0].isIntersecting && !t && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
        t = 1; const r = el.getBoundingClientRect();
        [0.3, 0.7, 0.5].forEach((p, i) => setTimeout(() => { a.style.transition = h.style.transition = '.7s ease'; set(r.left + r.width * p) }, 300 + i * 650))
        setTimeout(() => (a.style.transition = h.style.transition = ''), 2600)
      }
    }, { threshold: 0.6 })
    io.observe(el)
  }
  // подсветка текущего сайта в липкой панели
  const spy = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) $$('#stabs a').forEach((a) => a.classList.toggle('on', a.dataset.s === e.target.id)) }), { rootMargin: '-45% 0px -50% 0px' })
  const sbar = $('#sitebar')
  const sbObs = new IntersectionObserver((es) => es.forEach((e) => sbar.classList.toggle('show', e.isIntersecting || e.boundingClientRect.top < 0)), { threshold: 0 })

  // ---------- окно «страница целиком» ----------
  let lastFocus
  function openFull(id) {
    const s = D.sites.find((x) => x.id === id)
    $('#mtitle').textContent = `${s.name} · ${dev === 'mobile' ? 'телефон' : 'компьютер'} · слева было, справа стало`
    $('#msc').innerHTML = `<div class="col"><img src="${shot(s, 'old', dev, 'full')}" alt="Старая версия, страница целиком"></div><div class="col"><img src="${shot(s, 'new', dev, 'full')}" alt="Новая версия, страница целиком"></div>`
    lastFocus = document.activeElement
    $('#modal').classList.add('on'); document.body.classList.add('modal-on'); document.body.style.overflow = 'hidden'; $('#mclose').focus()
  }
  const closeFull = () => { if (!$('#modal').classList.contains('on')) return; $('#modal').classList.remove('on'); document.body.classList.remove('modal-on'); document.body.style.overflow = ''; lastFocus?.focus?.() }
  $('#mclose').onclick = closeFull
  addEventListener('keydown', (e) => e.key === 'Escape' && closeFull())

  // ---------- дизайн-системы ----------
  function dsSection() {
    $('#dsgrid').innerHTML = DS.sites.map((s) => {
      const pal = s.colors.filter((c) => /^c-(bg|surface|text|brand|brand-strong|inv-bg|focus)$/.test(c.name)).map((c) => `<i style="background:${c.hex}"></i>`).join('')
      const f = s.fonts[s.fonts.length > 1 ? 1 : 0]
      return `<button class="dscard" type="button" data-ds="${s.id}" style="--sc:${acc(s.id)}"><span class="pal">${pal}</span><span class="bd"><h3>${esc(s.name)}</h3><span class="spec" style="font-family:${f.stack}">Аа Вкус 123</span><span class="st"><span class="chip">${s.counts.tokens} ${pl(s.counts.tokens)}</span><span class="chip">${s.fonts.map((x) => x.family.replace(' Variable', '')).join(' + ')}</span><span class="chip">AA ${s.pairs.filter((p) => p.aa).length}/${s.pairs.length}</span></span><span class="go">Открыть систему →</span></span></button>`
    }).join('')
    $$('#dsgrid [data-ds]').forEach((b) => (b.onclick = () => openDS(b.dataset.ds)))
    $('#layers').innerHTML = [
      ['01 · tokens.css', 'Токены бренда', 'Цвет, шрифты, размеры, отступы, радиусы, тени, движение. Имена общие, значения свои у каждого сайта.'],
      ['02 · ds.css', 'Общий слой', `Фокус-кольцо, поля ≥ 16 px, зоны нажатия 44 px, reduced-motion. Файл одинаков во всех ${DS.sites.length} системах.`],
      ['03 · DESIGN-SYSTEM.md', 'Документация и аудит', 'Принципы, таблицы токенов, компоненты, проверка контраста и скрипт ds-audit.mjs для регулярных проверок.'],
    ].map(([n, h, p]) => `<div class="layer"><div class="n">${n}</div><b>${h}</b><p>${p}</p></div>`).join('')
    // матрица токенов
    const val = (s, name) => {
      const all = [...s.colors, ...s.type, ...s.space, ...s.radius, ...s.shadow, ...s.motion, ...s.layout]
      const t = all.find((x) => x.name === name); return t ? t : null
    }
    const ROWS = [['Цвета', [['c-bg', 'Фон'], ['c-text', 'Текст'], ['c-brand', 'Акцент'], ['c-brand-strong', 'Заливка кнопок'], ['c-on-brand', 'Текст на кнопке'], ['c-brand-ink', 'Акцент в тексте на светлом']]],
      ['Шрифты и форма', [['font-body', 'Основной шрифт'], ['font-display', 'Шрифт заголовков'], ['r-md', 'Радиус карточек'], ['container', 'Ширина контента']]],
      ['Общий стандарт', [['tap', 'Зона нажатия'], ['fs-2xs', 'Минимальный текст'], ['fs-base', 'Основной текст'], ['sp-4', 'Базовый отступ'], ['dur', 'Длительность'], ['ease', 'Кривая'], ['z-modal', 'Слой окон']]]]
    let h = `<table class="mx"><thead><tr><th>Токен</th>${DS.sites.map((s) => `<th>${esc(s.name.replace('Портфолио сайтов', 'Портфолио'))}</th>`).join('')}</tr></thead><tbody>`
    for (const [g, rows] of ROWS) {
      h += `<tr><td colspan="${DS.sites.length + 1}" style="background:var(--c-surface-2);font-size:var(--fs-2xs);letter-spacing:.12em;text-transform:uppercase;color:var(--c-text-muted);font-weight:800;position:static">${g}</td></tr>`
      for (const [n, label] of rows) {
        const vs = DS.sites.map((s) => { if (n.startsWith('font-')) { const f = s.fonts.find((x) => x.token === n) || s.fonts[0]; return { v: f.family.replace(' Variable', ''), hex: null } } const t = val(s, n); return t ? { v: t.hex || t.value, hex: t.hex || null } : { v: '—', hex: null } })
        const same = vs.every((x) => x.v === vs[0].v)
        h += `<tr class="${same ? 'same' : ''}"><td>${label}<br><span style="font-weight:500;color:var(--c-text-muted);font-size:var(--fs-2xs)">--${n}</span></td>${vs.map((x) => `<td>${x.hex ? `<span class="sw2"><i style="background:${x.hex}"></i><span>${x.hex}</span></span>` : esc(x.v.replace(/\s+/g, ' '))}</td>`).join('')}</tr>`
      }
    }
    $('#mxw').innerHTML = h + '</tbody></table>'
  }

  // ---------- устройство ----------
  function setDev(v) {
    dev = v
    $$('#dev button').forEach((x) => { const on = x.dataset.d === dev; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on) })
    kpis(); drawView(); sites(); observe()
  }
  $$('#dev button').forEach((b) => (b.onclick = () => setDev(b.dataset.d)))
  function observe() { $$('#sites .site').forEach((s) => spy.observe(s)); const f = $('#sites .site'); if (f) sbObs.observe(f) }

  kpis(); work(); viewer(); sites(); dsSection(); observe()
  $$('#dev button').forEach((x) => { const on = x.dataset.d === dev; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on) })
  const m = location.hash.match(/^#ds=([\w-]+)(?:\/(\w+))?/); if (m) openDS(m[1], m[2])
  if (/^#view=/.test(location.hash)) setTimeout(() => $('#viewer').scrollIntoView(), 50)
})()
