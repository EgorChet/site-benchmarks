/* Просмотрщик дизайн-систем. Грузится по требованию (assets/dsv.css + этот файл).
   Данные: ds/index.json; файлы: ds/<id>/{tokens.css,ds.css,tokens.json,DESIGN-SYSTEM.md,scope.css}. */
(() => {
  const TABS = [['over', 'Обзор'], ['color', 'Цвет'], ['type', 'Типографика'], ['form', 'Форма и ритм'], ['comp', 'Компоненты'], ['files', 'Файлы']]
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const inl = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
  const $ = (s, r = document) => r.querySelector(s)
  let IDX, root, cur = { id: null, tab: 'over' }, file = 'md', returnFocus = null
  const cache = {}
  const loaded = new Set()

  const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] }
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
  const rem = (v) => (/rem$/.test(v) ? parseFloat(v) * 16 : /px$/.test(v) ? parseFloat(v) : null)
  const toast = (t) => (window.hubToast ? window.hubToast(t) : null)
  async function copy(t, label) {
    try { await navigator.clipboard.writeText(t); toast(label || 'Скопировано: ' + t) } catch { toast('Не удалось скопировать') }
  }
  const text = async (u) => cache[u] || (cache[u] = await (await fetch(u)).text())

  function ensureScope(s) {
    if (loaded.has(s.id)) return
    loaded.add(s.id)
    fetch(s.files.scope).then((r) => r.text()).then((css) => {
      const st = document.createElement('style'); st.dataset.dsx = s.id; st.textContent = css; document.head.appendChild(st)
    })
  }

  /* ---------- вкладки ---------- */
  const TAB = {
    over(s) {
      const aa = s.pairs.filter((p) => p.aa).length
      const groups = [...new Set(s.colors.map((c) => c.group))]
      return `<div class="dsm-in">
        <p class="lead"><b>${esc(s.name)}</b> · ${esc(s.stack)}.<br>${inl(s.theme)}</p>
        <div class="gcards">
          <div class="stat"><b>${s.counts.tokens}</b><span>${(window.hubPl||(()=>'токенов'))(s.counts.tokens)} в словаре</span></div>
          <div class="stat"><b>${s.counts.colors}</b><span>цветов в ${groups.length} группах</span></div>
          <div class="stat"><b>${aa}/${s.pairs.length}</b><span>пар текст/фон проходят AA</span></div>
          <div class="stat"><b>${s.fonts.length}</b><span>${s.fonts.length === 1 ? 'семейство шрифта' : 'семейства шрифтов'}</span></div>
          <div class="stat"><b>${esc(s.layout.find((l) => l.name === 'tap')?.value || '44px')}</b><span>минимальная зона нажатия</span></div>
        </div>
        <div><h4>Палитра</h4><div class="palstrip">${s.colors.filter((c) => /^c-(bg|surface|text|heading|brand|brand-strong|inv-bg|focus|danger)$/.test(c.name)).map((c) => `<i style="background:${c.hex}" title="${c.name} ${c.hex}"></i>`).join('')}</div></div>
        <div><h4>Акцент</h4><p class="help">${inl(s.brand)}</p></div>
        <div><h4>Шрифты</h4><div class="files">${s.fonts.map((f) => `<div class="fam"><div class="nm"><b>${esc(f.family)}</b><span>${esc(f.role)} · <code>--${f.token}</code></span></div><div class="big" style="font-family:${f.stack}">Аа Фф 123</div></div>`).join('')}</div></div>
        <div class="dx-grid c2"><div><h4>Кнопки</h4>${s.buttons.map(([a, b]) => `<p class="help"><code>${esc(a)}</code> — ${inl(b)}</p>`).join('')}</div>
        <div><h4>Компоненты</h4>${s.comps.map(([a, b]) => `<p class="help"><code>${esc(a)}</code> — ${inl(b)}</p>`).join('')}</div></div>
      </div>`
    },
    color(s) {
      const groups = [...new Set(s.colors.map((c) => c.group))]
      const sw = groups.map((g) => `<div><h4>${esc(g)}</h4><div class="swg">${s.colors.filter((c) => c.group === g).map((c) => `<button type="button" class="sw" data-copy="${c.hex}" aria-label="Скопировать ${c.hex}"><span class="c" style="--v:${c.value.startsWith('#') || c.value.startsWith('rgb') ? c.value : c.hex}"></span><span class="i"><b>--${c.name}</b><span>${c.hex}</span>${c.desc ? `<em>${esc(c.desc)}</em>` : ''}</span></button>`).join('')}</div></div>`).join('')
      const pairs = s.pairs.map((p) => {
        const r = p.ratio, cls = r >= 4.5 ? 'ok' : r >= 3 ? 'big' : 'no', lbl = r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'только крупный' : 'не проходит'
        return `<div class="crr"><div class="aa" style="background:${p.bgHex};color:${p.fgHex}">Аа</div><div class="tx"><b>--${p.fg}</b> на <b>--${p.bg}</b><br>${p.fgHex} / ${p.bgHex}</div><div class="rt">${r.toFixed(2).replace('.', ',')}:1<small class="${cls}">${lbl}</small></div></div>`
      }).join('')
      return `<div class="dsm-in"><p class="lead">Нажмите на цвет — скопируется HEX. Имена токенов одинаковы на всех сайтах, значения — брендовые.</p>${sw}<div><h4>Контраст ключевых пар (WCAG 2.1)</h4><div class="cr">${pairs}</div></div></div>`
    },
    type(s) {
      const fam = s.fonts.map((f) => `<div class="fam"><div class="nm"><b>${esc(f.family)}</b><span>${esc(f.role)} · <code>--${f.token}</code></span></div>
        <div class="big" style="font-family:${f.stack}">Свежее с Камчатки</div>
        <div class="sm1" style="font-family:${f.stack}">Съешь ещё этих мягких французских булок, да выпей чаю. 0123456789 ₽ № %</div>
        <div class="wts" style="font-family:${f.stack}">${[400, 500, 600, 700, 800].map((w) => `<span style="font-weight:${w}">${w}</span>`).join('')}</div></div>`).join('')
      const f0 = s.fonts[0].stack
      const fs = s.type.filter((t) => t.name.startsWith('fs-')), lh = s.type.filter((t) => t.name.startsWith('lh-'))
      const rows = fs.map((t) => `<div class="r"><code>--${t.name}</code><code>${esc(t.value.length > 28 ? t.value.replace(/\s+/g, '') : t.value)}</code><div class="s" style="font-family:${f0};font-size:${t.name === 'fs-2xl' ? 'clamp(1.6rem,6vw,3.4rem)' : t.resolved || t.value}">Вкус моря</div>${t.desc ? `<small>${esc(t.desc)}</small>` : ''}</div>`).join('')
      return `<div class="dsm-in"><div><h4>Семейства</h4><div class="files">${fam}</div></div>
        <div><h4>Шкала размеров</h4><div class="scale">${rows}</div></div>
        <div><h4>Межстрочный интервал</h4><div class="lay">${lh.map((t) => `<div class="b"><code>--${t.name}</code><span>${esc(t.value)}</span></div>`).join('')}</div></div></div>`
    },
    form(s) {
      const sp = s.space.filter((t) => t.name.startsWith('sp-')), sy = s.space.find((t) => t.name === 'section-y')
      const spRows = sp.map((t) => { const px = rem(t.resolved || t.value); return `<div class="r"><code>--${t.name}</code><i style="width:${Math.min(px || 8, 260)}px"></i><span>${esc(t.value)}${px ? ' · ' + px + 'px' : ''}</span></div>` }).join('')
      const rad = s.radius.map((t) => `<div class="b"><i style="border-radius:${t.value}"></i><code>--${t.name}</code>${esc(t.value)}</div>`).join('')
      const shd = s.shadow.map((t) => `<div class="b" style="box-shadow:${t.value}">--${t.name}</div>`).join('')
      const mot = s.motion.filter((t) => t.name.startsWith('dur')).map((t) => `<div class="r"><code>--${t.name} · ${esc(t.value)}</code><div class="trk"><i style="transition-duration:${t.value};--e:${s.motion.find((m) => m.name === 'ease')?.value}"></i></div><button type="button" data-play>Повторить</button></div>`).join('')
      const ease = s.motion.find((m) => m.name === 'ease')
      return `<div class="dsm-in"><div><h4>Отступы</h4><div class="spc">${spRows}</div>${sy ? `<p class="help" style="margin-top:12px"><code>--section-y</code> — вертикальный ритм секций: <code>${esc(sy.value)}</code></p>` : ''}</div>
        <div><h4>Радиусы</h4><div class="rad">${rad}</div></div>
        <div><h4>Тени</h4><div class="shd">${shd}</div></div>
        <div><h4>Движение</h4><p class="help">Кривая <code>--ease</code>: <code>${esc(ease?.value || '')}</code>. Для <code>prefers-reduced-motion</code> анимации отключаются общим слоем <code>ds.css</code>.</p><div class="mot">${mot}</div></div>
        <div><h4>Сетка и слои</h4><div class="lay">${s.layout.map((t) => `<div class="b"><code>--${t.name}</code><span>${esc(t.value)}</span></div>`).join('')}</div><div class="tapdemo" title="--tap">44</div> <span class="help">минимальная зона нажатия</span></div></div>`
    },
    comp(s) {
      const sk = s.id === 'fitnes-tochka' ? 'skew' : ''
      const btns = (inv) => `<div class="dx-lbl">Кнопки</div><div class="row"><span class="dx-btn">Основная</span><span class="dx-btn hv">Наведение</span><span class="dx-btn foc">Фокус</span><span class="dx-btn ghost">Контурная</span><span class="dx-btn dis">Недоступна</span><span class="dx-btn sm">Компактная</span></div>`
      const fields = `<div class="dx-lbl">Поля формы</div><div class="dx-grid c2"><div class="dx-field"><label>Телефон</label><input class="dx-in" value="+7 900 000-00-00" aria-label="Телефон" readonly><span class="dx-hint">Текст в поле — от 16px, иначе iOS приближает страницу</span></div>
        <div class="dx-field"><label>Имя</label><input class="dx-in foc" value="Анна" aria-label="Имя" readonly><span class="dx-hint">Фокус: кольцо <code>--c-focus</code></span></div>
        <div class="dx-field"><label>Почта</label><input class="dx-in err" value="anna@" aria-label="Почта" readonly><span class="dx-hint err">Ошибка — цвет <code>--c-danger</code></span></div>
        <div class="dx-check"><i>✓</i><span>Согласие на обработку данных — чекбокс внутри label, вся строка нажимается</span></div></div>`
      const card = `<div class="dx-lbl">Карточка</div><div class="dx-card"><div class="im"></div><div class="bd"><span class="dx-chip br">Новинка</span><h5>Название карточки</h5><p>Короткое описание в токенах сайта.</p><span class="dx-btn sm link">Подробнее →</span></div></div>`
      const hero = (cls, t) => `<div class="demo ${cls} dsx-${s.id}" data-shape="${sk}"><span class="eb">${esc(s.name)}</span><div class="dh" style="margin-top:8px">${t}</div><p class="dp">Заголовок, текст и кнопки собраны только из токенов — смена бренда не требует правок компонентов.</p><div class="row"><span class="dx-btn">Оставить заявку</span><span class="dx-btn ghost">Подробнее</span><span class="dx-chip">12 лет на рынке</span></div></div>`
      return `<div class="dsm-in"><p class="lead">Живые примеры, собранные из токенов этого сайта: цвета, шрифты, радиусы и тени подставляются из его <code>tokens.css</code>. Это референс, а не скриншоты.</p>
        <div><h4>Первый экран</h4><div class="dx-grid c2">${hero('', 'Заголовок на основном фоне')}${hero('inv', 'Заголовок на инверсной теме')}</div></div>
        <div><h4>Элементы</h4><div class="demo dsx-${s.id}" data-shape="${sk}">${btns()}${fields}${card}</div></div>
        <div><h4>Состав</h4><p class="help">${s.buttons.map(([a, b]) => `<code>${esc(a)}</code> — ${inl(b)}`).join('<br>')}</p></div></div>`
    },
    files(s) {
      const F = [
        ['md', 'MD', 'DESIGN-SYSTEM.md', 'Документация: принципы, токены, компоненты, чек-лист, правила развития.', 'DESIGN-SYSTEM.md'],
        ['tokens', 'CSS', 'tokens.css', 'Токены бренда: цвет, шрифты, размеры, отступы, радиусы, тени, движение.', 'tokens.css'],
        ['ds', 'CSS', 'ds.css', 'Общий слой: фокус, поля ≥16px, зоны нажатия 44px, reduced-motion.', 'ds.css'],
        ['json', 'JSON', 'tokens.json', 'Те же токены в формате DTCG — для Figma, Style Dictionary, Tokens Studio.', 'tokens.json'],
      ]
      return `<div class="dsm-in"><p class="lead">Файлы лежат в репозитории сайта (<code>src/styles/</code>, <code>docs/</code>) и зеркалом — здесь. Откройте, скопируйте или скачайте.</p>
        <div class="files">${F.map(([k, ic, n, d, p]) => `<div class="file ${k === file ? 'on' : ''}"><div class="fh"><span class="ic">${ic}</span><div><b>${n}</b><small>${esc(d)}</small></div></div><div class="ac"><button class="btn sm lite" data-open="${k}">Открыть</button><button class="btn sm lite" data-cp="${k}">Копировать</button><a class="btn sm old" href="${s.files[k]}" download="${s.id}-${n}">Скачать</a></div></div>`).join('')}</div>
        <div class="viewer2" id="fview"><div class="vh2"><b id="fname"></b><span class="help" id="fmeta"></span></div><div id="fbody"></div></div>
        <p class="help">Репозиторий сайта: <a class="u" href="https://github.com/EgorChet/${s.repo}" target="_blank" rel="noopener">EgorChet/${s.repo}</a></p></div>`
    },
  }

  /* ---------- файлы ---------- */
  function hl(src, kind) {
    let h = esc(src)
    if (kind === 'css') {
      h = h.replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="c">$1</span>').replace(/(--[\w-]+)(\s*:)/g, '<span class="t">$1</span>$2').replace(/(#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b)/g, '<span class="hx" style="background:$1"></span>$1')
    } else if (kind === 'json') {
      h = h.replace(/(&quot;[^&]*?&quot;)(\s*:)/g, '<span class="t">$1</span>$2').replace(/(#[0-9a-fA-F]{6}\b)/g, '<span class="hx" style="background:$1"></span>$1')
    }
    return h
  }
  function md(src) {
    const lines = src.split('\n'); let o = '', i = 0
    while (i < lines.length) {
      const l = lines[i]
      if (/^```/.test(l)) { let b = ''; i++; while (i < lines.length && !/^```/.test(lines[i])) b += lines[i++] + '\n'; i++; o += `<pre>${esc(b)}</pre>`; continue }
      if (/^\|/.test(l) && /^\|[\s:|-]+\|?$/.test(lines[i + 1] || '')) {
        const row = (x) => x.replace(/^\||\|$/g, '').split('|').map((c) => c.trim())
        const head = row(l); i += 2; let body = ''
        while (i < lines.length && /^\|/.test(lines[i])) { body += '<tr>' + row(lines[i]).map((c) => `<td>${inl(c)}</td>`).join('') + '</tr>'; i++ }
        o += `<div class="tw"><table><thead><tr>${head.map((c) => `<th>${inl(c)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`; continue
      }
      let m
      if ((m = l.match(/^(#{1,3})\s+(.*)/))) { o += `<h${m[1].length}>${inl(m[2])}</h${m[1].length}>`; i++; continue }
      if (/^>\s?/.test(l)) { let b = ''; while (i < lines.length && /^>\s?/.test(lines[i])) b += lines[i++].replace(/^>\s?/, '') + ' '; o += `<blockquote><p>${inl(b)}</p></blockquote>`; continue }
      if (/^\s*[-*]\s+/.test(l)) { let b = ''; while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) b += `<li>${inl(lines[i++].replace(/^\s*[-*]\s+/, ''))}</li>`; o += `<ul>${b}</ul>`; continue }
      if (/^\s*\d+\.\s+/.test(l)) { let b = ''; while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) b += `<li>${inl(lines[i++].replace(/^\s*\d+\.\s+/, ''))}</li>`; o += `<ol>${b}</ol>`; continue }
      if (!l.trim()) { i++; continue }
      let b = ''; while (i < lines.length && lines[i].trim() && !/^(#|>|\||```|\s*[-*]\s|\s*\d+\.\s)/.test(lines[i])) b += lines[i++] + ' '
      o += `<p>${inl(b)}</p>`
    }
    return o
  }
  async function showFile(s, k) {
    file = k
    const names = { md: 'DESIGN-SYSTEM.md', tokens: 'tokens.css', ds: 'ds.css', json: 'tokens.json' }
    const host = $('#fview', root); if (!host) return
    root.querySelectorAll('.file').forEach((f) => f.classList.toggle('on', f.querySelector(`[data-open="${k}"]`) !== null))
    $('#fname', host).textContent = `${s.repo}/${k === 'md' ? 'docs' : k === 'json' ? 'ds' : s.id === 'hub' ? 'assets' : 'src/styles'}/${names[k]}`
    const body = $('#fbody', host); body.innerHTML = '<div class="md"><p>Загрузка…</p></div>'
    const t = await text(s.files[k])
    if (cur.id !== s.id || file !== k) return
    $('#fmeta', host).textContent = `${t.split('\n').length} строк · ${(t.length / 1024).toFixed(1).replace('.', ',')} КБ`
    body.innerHTML = k === 'md' ? `<div class="md">${md(t)}</div>` : `<pre>${hl(t, k === 'json' ? 'json' : 'css')}</pre>`
  }

  /* ---------- окно ---------- */
  function build() {
    root = document.createElement('div'); root.className = 'dsm'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Дизайн-система')
    root.innerHTML = '<div class="dsm-top"><div class="dsm-title"><i></i><span><small></small><b></b></span></div><button class="dsm-x" type="button" aria-label="Закрыть">×</button></div><div class="dsm-sites" role="tablist"></div><div class="dsm-tabs" role="tablist"></div><div class="dsm-body"></div>'
    document.body.appendChild(root)
    root.addEventListener('click', async (e) => {
      const t = e.target.closest('button,a'); if (!t) return
      const s = IDX.sites.find((x) => x.id === cur.id)
      if (t.classList.contains('dsm-x')) close()
      else if (t.dataset.site) open(t.dataset.site, cur.tab)
      else if (t.dataset.tab) open(cur.id, t.dataset.tab)
      else if (t.dataset.copy) copy(t.dataset.copy)
      else if (t.dataset.open) showFile(s, t.dataset.open)
      else if (t.dataset.cp) { await showFile(s, t.dataset.cp); copy(await text(s.files[t.dataset.cp]), 'Файл скопирован') }
      else if (t.dataset.play !== undefined) { const trk = t.parentElement.querySelector('.trk'); trk.classList.remove('go'); void trk.offsetWidth; trk.classList.add('go') }
    })
    root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close()
      if (e.key === 'Tab') { // ловушка фокуса
        const f = [...root.querySelectorAll('button,a[href],[tabindex="0"]')].filter((x) => x.offsetParent !== null)
        if (!f.length) return
        const a = f[0], z = f[f.length - 1]
        if (e.shiftKey && document.activeElement === a) { z.focus(); e.preventDefault() } else if (!e.shiftKey && document.activeElement === z) { a.focus(); e.preventDefault() }
      }
      if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && e.target.closest('.dsm-tabs')) {
        const i = TABS.findIndex((t) => t[0] === cur.tab), n = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length][0]
        open(cur.id, n); root.querySelector(`.dsm-tabs [data-tab="${n}"]`)?.focus()
      }
    })
  }
  function render() {
    const s = IDX.sites.find((x) => x.id === cur.id)
    ensureScope(s)
    root.style.setProperty('--sc', window.hubAccent?.[s.id] || s.colors.find((c) => c.name === 'c-brand')?.hex || '#7c9cff')
    $('.dsm-title b', root).textContent = s.name
    $('.dsm-title small', root).textContent = `Дизайн-система · ${s.counts.tokens} ${(window.hubPl||(()=>'токенов'))(s.counts.tokens)}`
    $('.dsm-sites', root).innerHTML = IDX.sites.map((x) => `<button type="button" data-site="${x.id}" class="${x.id === cur.id ? 'on' : ''}" style="--sc:${window.hubAccent?.[x.id] || x.colors.find((c) => c.name === 'c-brand')?.hex}" aria-pressed="${x.id === cur.id}"><i></i>${esc(x.name)}</button>`).join('')
    $('.dsm-tabs', root).innerHTML = TABS.map(([k, n]) => `<button type="button" role="tab" data-tab="${k}" class="${k === cur.tab ? 'on' : ''}" aria-selected="${k === cur.tab}" tabindex="${k === cur.tab ? 0 : -1}">${n}</button>`).join('')
    const body = $('.dsm-body', root); body.innerHTML = TAB[cur.tab](s); body.scrollTop = 0
    if (cur.tab === 'files') showFile(s, file)
  }
  async function open(id, tab = 'over') {
    if (!IDX) IDX = await (await fetch('ds/index.json')).json()
    if (!root) build()
    if (!cur.id) returnFocus = document.activeElement
    cur = { id, tab: TABS.some((t) => t[0] === tab) ? tab : 'over' }
    render()
    root.classList.add('on'); document.documentElement.style.overflow = 'hidden'
    root.tabIndex = -1; if (!root.contains(document.activeElement)) root.focus({ preventScroll: true })
    const h = `#ds=${id}/${cur.tab}`; if (location.hash !== h) history.replaceState(null, '', h)
  }
  function close() {
    if (!root) return
    root.classList.remove('on'); document.documentElement.style.overflow = ''
    cur.id = null
    if (/^#ds=/.test(location.hash)) history.replaceState(null, '', '#designsystems')
    returnFocus?.focus?.({ preventScroll: true })
  }
  window.DSV = { open, close, data: async () => IDX || (IDX = await (await fetch('ds/index.json')).json()) }
  addEventListener('hashchange', () => { const m = location.hash.match(/^#ds=([\w-]+)(?:\/(\w+))?/); if (m) open(m[1], m[2]) })
})()
