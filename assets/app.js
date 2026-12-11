(async () => {
  const D = await (await fetch('data.json')).json()
  const $ = (s, r = document) => r.querySelector(s)
  let dev = 'mobile'
  const CATS = [['perf', 'Скорость'], ['a11y', 'Доступность'], ['bp', 'Практики'], ['seo', 'SEO']]
  const col = (v) => (v >= 90 ? 'var(--good)' : v >= 50 ? 'var(--warn)' : 'var(--bad)')
  const sec = (ms) => (ms / 1000).toFixed(1).replace('.', ',') + ' с'
  const mb = (b) => (b / 1048576).toFixed(1).replace('.', ',') + ' МБ'
  const FM = {
    fcp: ['Первый контент', 'FCP', sec], lcp: ['Главный элемент', 'LCP', sec], tbt: ['Блокировка потока', 'TBT', (v) => Math.round(v) + ' мс'],
    cls: ['Сдвиги вёрстки', 'CLS', (v) => v.toFixed(3).replace('.', ',')], si: ['Индекс скорости', 'Speed Index', sec],
    bytes: ['Вес страницы', 'загрузка', mb], reqs: ['Запросов', 'к серверу', (v) => v],
  }
  $('#lead').textContent = D.lead
  $('#method').textContent = D.method
  // top nav
  $('#nav').innerHTML = '<a href="#viewer">Сайты</a>' + D.sites.map((s) => `<a href="#${s.id}">${s.name}</a>`).join('') + (D.solo?.length ? '<a href="#solo">Без сравнения</a>' : '')

  const avg = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length
  function kpis() {
    $('#kpis').innerHTML = CATS.map(([k, n]) => {
      const o = Math.round(avg(D.sites.map((s) => s.scores[dev].old[k]))), nw = Math.round(avg(D.sites.map((s) => s.scores[dev].new[k])))
      return `<div class="kpi"><small>${n} · среднее</small><div class="v"><s>${o}</s>→<i style="color:${col(nw)}">${nw}</i></div><div class="d">${nw >= o ? '+' : ''}${nw - o} пунктов Lighthouse</div></div>`
    }).join('')
    $('#ov').innerHTML = D.sites.map((s) => {
      const o = s.metrics[dev].old, n = s.metrics[dev].new
      const mx = Math.max(o.lcp, n.lcp)
      return `<div class="ovrow"><b>${s.name}</b>
        <div class="ovcell"><div class="ovbar"><i style="background:var(--bad);width:${(o.lcp / mx) * 100}%"></i></div><span><b>${sec(o.lcp)}</b> LCP</span></div>
        <div class="ovcell"><div class="ovbar"><i style="background:var(--good);width:${(n.lcp / mx) * 100}%"></i></div><span><b>${sec(n.lcp)}</b> LCP</span></div></div>`
    }).join('')
  }
  function gauge(v) {
    const r = 34, c = 2 * Math.PI * r
    return `<svg viewBox="0 0 84 84"><circle cx="42" cy="42" r="${r}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="7"/><circle cx="42" cy="42" r="${r}" fill="none" stroke="${col(v)}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - v / 100)}" transform="rotate(-90 42 42)"/><text class="n" x="42" y="49" text-anchor="middle">${v}</text></svg>`
  }
  const delta = (o, n, lowerBetter = true, fmt = (x) => x) => {
    if (o === n) return '<span class="dd eq">без изменений</span>'
    const better = lowerBetter ? n < o : n > o
    const pct = o ? Math.round(Math.abs((n - o) / o) * 100) : 0
    return `<span class="dd ${better ? 'good' : 'bad'}">${lowerBetter ? (n < o ? '−' : '+') : (n > o ? '+' : '−')}${pct}%</span>`
  }
  const shot = (s, v, d, k = 'fold') => `shots/${s.id}-${v}-${d}-${k}.webp`

  function siteHTML(s) {
    return `<section class="site" id="${s.id}"><div class="wrap">
      <div class="sh"><div class="t"><small>${s.domain}</small><h2>${s.name}</h2><p>${s.descr}</p></div>
        <div class="links"><a class="btn old" href="${s.oldUrl}" target="_blank" rel="noopener">Старая версия ↗</a><a class="btn new" href="${s.newUrl}" target="_blank" rel="noopener">Новая версия ↗</a></div></div>
      ${s.note ? `<p class="note">${s.note}</p>` : ''}
      <div class="grid2">
        <div><div class="cmp ${dev}" data-s="${s.id}"><img src="${shot(s, 'new', dev)}" alt="Новая версия ${s.name}" loading="lazy"><div class="a"><img src="${shot(s, 'old', dev)}" alt="Старая версия ${s.name}" loading="lazy"></div><span class="tag l">Было</span><span class="tag r">Стало</span><div class="h"></div></div>
          <div class="cmpfoot"><small>Потяните ползунок. Первый экран при загрузке.</small><button class="mbtn" data-full="${s.id}">Страница целиком</button></div></div>
        <div class="panel"><h3>Lighthouse · ${dev === 'mobile' ? 'телефон' : 'компьютер'}</h3>
          ${['old', 'new'].map((v) => `<div class="gaugerow ${v === 'old' ? 'o' : 'n'}"><b>${v === 'old' ? 'Было' : 'Стало'}</b><div class="gauges">${CATS.map(([k, n]) => `<div class="g">${gauge(s.scores[dev][v][k])}<div class="lb">${n}</div>${v === 'new' ? `<div class="dl" style="color:${s.scores[dev].new[k] >= s.scores[dev].old[k] ? 'var(--good)' : 'var(--bad)'}">${s.scores[dev].new[k] - s.scores[dev].old[k] >= 0 ? '+' : ''}${s.scores[dev].new[k] - s.scores[dev].old[k]}</div>` : ''}</div>`).join('')}</div></div>`).join('')}
        </div>
      </div>
      <div class="panel full"><h3>Core Web Vitals и вес</h3><table class="m"><tr><th></th><th>Было</th><th>Стало</th><th></th></tr>
        ${Object.entries(FM).map(([k, [n, sub, f]]) => { const o = s.metrics[dev].old[k], nn = s.metrics[dev].new[k]; return `<tr><td>${n}<small>${sub}</small></td><td class="o">${f(o)}</td><td class="n">${f(nn)}</td><td>${delta(o, nn)}</td></tr>` }).join('')}</table></div>
      <div class="lists">
        <div class="panel"><h3>Что было не так</h3><ul class="list bad">${s.issues.map((i) => `<li><i>✕</i><div>${i.t}${i.e ? `<span>${i.e}</span>` : ''}</div></li>`).join('')}</ul></div>
        <div class="panel"><h3>Что стало</h3><ul class="list good">${s.gains.map((i) => `<li><i>✓</i><div>${i.t}${i.e ? `<span>${i.e}</span>` : ''}</div></li>`).join('')}</ul></div>
      </div></div></section>`
  }
  function soloHTML(s) {
    const g = s.scores[dev]
    return `<div class="panel solo"><div class="sh"><div class="t"><small>${s.domain}</small><h2>${s.name}</h2><p>${s.descr}</p></div><div class="links"><a class="btn new" href="${s.newUrl}" target="_blank" rel="noopener">Новая версия ↗</a></div></div>
      <p class="note">${s.note}</p>
      <div class="grid2"><div><img class="soloshot ${dev}" src="${shot(s, 'new', dev)}" alt="Новая версия ${s.name}" loading="lazy"><div class="cmpfoot"><small>Первый экран при загрузке.</small><button class="mbtn" data-solo="${s.id}">Страница целиком</button></div></div>
        <div><h3>Lighthouse · ${dev === 'mobile' ? 'телефон' : 'компьютер'}</h3><div class="gauges">${CATS.map(([k, n]) => `<div class="g">${gauge(g[k])}<div class="lb">${n}</div></div>`).join('')}</div>
          <table class="m"><tr><th></th><th>Новая</th></tr>${['fcp', 'lcp', 'tbt', 'cls', 'bytes', 'reqs'].map((k) => `<tr><td>${FM[k][0]}<small>${FM[k][1]}</small></td><td class="n">${FM[k][2](s.metrics[dev][k])}</td></tr>`).join('')}</table></div></div>
      <ul class="list good">${s.gains.map((i) => `<li><i>✓</i><div>${i.t}${i.e ? `<span>${i.e}</span>` : ''}</div></li>`).join('')}</ul></div>`
  }
  // ---- viewer hub ----
  const ALL = [...D.sites, ...(D.solo || [])]
  const HUB = [...ALL, { id: 'egorchet', name: 'Страница Егора', domain: 'egorchet.github.io', descr: 'Личная страница: проекты, кейсы с цифрами «до и после», стек.', newUrl: 'https://egorchet.github.io/' }]
  let cur = (location.hash.match(/view=([\w-]+)/) || [])[1] || HUB[0].id
  function viewer() {
    $('#vtabs').innerHTML = HUB.map((s) => `<button data-v="${s.id}" class="${s.id === cur ? 'on' : ''}">${s.name}</button>`).join('')
    document.querySelectorAll('#vtabs button').forEach((b) => (b.onclick = () => openView(b.dataset.v, false)))
    drawView()
  }
  function drawView() {
    const s = HUB.find((x) => x.id === cur) || HUB[0]
    const g = s.scores && s.scores[dev]
    const sc = g ? CATS.map(([k, n]) => `<span class="vchip">${n}<b style="color:${col(g.new ? g.new[k] : g[k])}">${g.new ? g.new[k] : g[k]}</b></span>`).join('') : ''
    $('#vmeta').innerHTML = `<div><h3>${s.name}</h3><p>${s.descr}</p></div><div class="vs">${sc}<a class="vopen" href="${s.newUrl}" target="_blank" rel="noopener">отдельной вкладкой ↗</a></div>`
    const st = $('#vstage'); st.className = 'vstage ' + dev
    st.innerHTML = `<iframe src="${s.newUrl}" title="${s.name}" loading="lazy" allow="autoplay; fullscreen"></iframe>`
  }
  function openView(id, scroll = true) {
    cur = id; history.replaceState(null, '', '#view=' + id)
    document.querySelectorAll('#vtabs button').forEach((b) => b.classList.toggle('on', b.dataset.v === id))
    drawView()
    if (scroll) $('#viewer').scrollIntoView({ behavior: 'smooth' })
  }
  function render() {
    kpis(); viewer()
    $('#sites').innerHTML = D.sites.map(siteHTML).join('') + (D.solo?.length ? `<section class="site" id="solo"><div class="wrap"><h2 class="solo-h">Пока сравнивать не с чем</h2><p class="solo-p">Для этих сайтов старой версии сейчас нет в открытом доступе, поэтому показана только новая.</p>${D.solo.map(soloHTML).join('')}</div></section>` : '')
    document.querySelectorAll('a.btn.new').forEach((a) => { const s = HUB.find((x) => x.newUrl === a.getAttribute('href')); if (s) { a.textContent = 'Смотреть сайт здесь ↑'; a.removeAttribute('target'); a.onclick = (e) => { e.preventDefault(); openView(s.id) } } })
    document.querySelectorAll('[data-solo]').forEach((b) => (b.onclick = () => openSolo(b.dataset.solo)))
    document.querySelectorAll('.cmp').forEach(initCmp)
    document.querySelectorAll('[data-full]').forEach((b) => (b.onclick = () => openFull(b.dataset.full)))
    document.querySelectorAll('.ovbar i').forEach((i) => { const w = i.style.width; i.style.width = 0; requestAnimationFrame(() => requestAnimationFrame(() => (i.style.width = w))) })
  }
  function initCmp(el) {
    const a = $('.a', el), h = $('.h', el)
    let drag = false
    const set = (x) => { const r = el.getBoundingClientRect(); const p = Math.max(0, Math.min(1, (x - r.left) / r.width)); a.style.clipPath = `inset(0 ${(1 - p) * 100}% 0 0)`; h.style.left = p * 100 + '%' }
    el.addEventListener('pointerdown', (e) => { drag = true; el.setPointerCapture(e.pointerId); set(e.clientX) })
    el.addEventListener('pointermove', (e) => drag && set(e.clientX))
    el.addEventListener('pointerup', () => (drag = false))
    // small intro animation
    let t = 0; const io = new IntersectionObserver((es) => { if (es[0].isIntersecting && !t) { t = 1; const r = el.getBoundingClientRect(); [0.3, 0.7, 0.5].forEach((p, i) => setTimeout(() => { a.style.transition = h.style.transition = '.7s ease'; set(r.left + r.width * p); }, 300 + i * 650)); setTimeout(() => (a.style.transition = h.style.transition = ''), 2600) } }, { threshold: 0.6 }); io.observe(el)
  }
  function openFull(id) {
    const s = D.sites.find((x) => x.id === id)
    $('#mtitle').textContent = `${s.name} · ${dev === 'mobile' ? 'телефон' : 'компьютер'} · слева было, справа стало`
    $('#msc').innerHTML = `<div class="col"><img src="${shot(s, 'old', dev, 'full')}" alt=""></div><div class="col"><img src="${shot(s, 'new', dev, 'full')}" alt=""></div>`
    $('#modal').classList.add('on'); document.body.classList.add('modal-on'); document.body.style.overflow = 'hidden'
  }
  function openSolo(id) {
    const s = D.solo.find((x) => x.id === id)
    $('#mtitle').textContent = `${s.name} · ${dev === 'mobile' ? 'телефон' : 'компьютер'} · новая версия`
    $('#msc').innerHTML = `<div class="col"><img src="${shot(s, 'new', dev, 'full')}" alt=""></div>`
    $('#modal').classList.add('on'); document.body.classList.add('modal-on'); document.body.style.overflow = 'hidden'
  }
  $('#mclose').onclick = () => { $('#modal').classList.remove('on'); document.body.classList.remove('modal-on'); document.body.style.overflow = '' }
  addEventListener('keydown', (e) => e.key === 'Escape' && $('#mclose').click())
  document.querySelectorAll('#dev button').forEach((b) => (b.onclick = () => { dev = b.dataset.d; document.querySelectorAll('#dev button').forEach((x) => x.classList.toggle('on', x === b)); render() }))
  document.querySelectorAll('#dev button').forEach((x) => x.classList.toggle('on', x.dataset.d === dev))
  render()
})()
