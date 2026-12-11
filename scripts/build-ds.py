#!/usr/bin/env python3
"""Собирает ds/ для хаба из репозиториев сайтов.

Для каждого сайта берёт tokens.css, ds.css и docs/DESIGN-SYSTEM.md, делает
 - ds/<id>/tokens.css, ds.css, DESIGN-SYSTEM.md  (как есть, для скачивания)
 - ds/<id>/scope.css  (те же токены, но под .dsx-<id> — чтобы показывать систему внутри хаба)
 - ds/<id>/tokens.json  (формат DTCG — подходит Tokens Studio, Style Dictionary, Figma-плагинам)
и общий ds/index.json (структурированные данные для просмотрщика).

Запуск:  python3 scripts/build-ds.py   (репозитории сайтов лежат рядом, пути в scripts/ds-meta.json)
"""
import json, os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
META = json.load(open(os.path.join(ROOT, 'scripts/ds-meta.json')))
OUT = os.path.join(ROOT, 'ds')

# ---------- цвет ----------
def parse_color(v):
    v = v.strip()
    m = re.fullmatch(r'#([0-9a-fA-F]{3,8})', v)
    if m:
        h = m.group(1)
        if len(h) == 3: h = ''.join(c * 2 for c in h)
        a = int(h[6:8], 16) / 255 if len(h) == 8 else 1
        return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)
    m = re.fullmatch(r'rgba?\(([^)]+)\)', v)
    if m:
        p = [x.strip() for x in m.group(1).split(',')]
        return (float(p[0]), float(p[1]), float(p[2]), float(p[3]) if len(p) > 3 else 1)
    return None

def over(fg, bg):
    a = fg[3]
    return tuple(fg[i] * a + bg[i] * (1 - a) for i in range(3)) + (1,)

def lum(c):
    f = lambda v: (lambda x: x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4)(v / 255)
    return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2])

def ratio(a, b):
    la, lb = lum(a), lum(b)
    return (max(la, lb) + .05) / (min(la, lb) + .05)

def to_hex(c):
    h = '#%02x%02x%02x' % tuple(round(x) for x in c[:3])
    if c[3] < 1: h += '%02x' % round(c[3] * 255)
    return h

# ---------- разбор tokens.css ----------
def parse_tokens(css):
    toks = {}
    order = []
    for line in css.splitlines():
        found = re.findall(r'--([a-z0-9-]+):\s*([^;]+);', line)
        cm = re.search(r'/\*\s*(.*?)\s*\*/\s*$', line)
        for n, v in found:
            toks[n] = dict(value=v.strip(), desc=(cm.group(1) if cm and len(found) == 1 and not line.strip().startswith('/*') else ''))
            order.append(n)
    return toks, order

def resolve(toks, name, depth=0):
    v = toks.get(name, {}).get('value', '')
    m = re.fullmatch(r'var\(--([a-z0-9-]+)\)', v)
    if m and depth < 6: return resolve(toks, m.group(1), depth + 1)
    return v

# ---------- DTCG ----------
def dur_ms(v):
    m = re.fullmatch(r'([\d.]+)(ms|s)', v)
    return (str(int(round(float(m.group(1)) * (1000 if m.group(2) == 's' else 1)))) + 'ms') if m else v

def shadow_obj(v):
    out = []
    for part in re.split(r',\s*(?![^(]*\))', v):
        m = re.match(r'\s*(inset\s+)?(-?[\d.]+)(?:px)?\s+(-?[\d.]+)(?:px)?\s+(-?[\d.]+)(?:px)?\s+(?:(-?[\d.]+)(?:px)?\s+)?(rgba?\([^)]+\)|#[0-9a-fA-F]+)', part)
        if not m: return None
        col = parse_color(m.group(6))
        out.append({'offsetX': m.group(2) + 'px', 'offsetY': m.group(3) + 'px', 'blur': m.group(4) + 'px', 'spread': (m.group(5) or '0') + 'px', 'color': to_hex(col) if col else m.group(6)})
    return out[0] if len(out) == 1 else out

def dtcg(toks):
    root = {}
    def put(path, node):
        d = root
        for p in path[:-1]: d = d.setdefault(p, {})
        d[path[-1]] = node
    def ref(v):
        m = re.fullmatch(r'var\(--([a-z0-9-]+)\)', v)
        return m.group(1) if m else None
    groups = [('c-', 'color'), ('font-', 'fontFamily'), ('fs-', 'fontSize'), ('lh-', 'lineHeight'), ('sp-', 'space'), ('r-', 'radius'), ('sh-', 'shadow'), ('dur', 'duration'), ('z-', 'zIndex')]
    singles = {'ease': ('motion', 'easing', 'cubicBezier'), 'section-y': ('space', 'section-y', 'dimension'), 'container': ('layout', 'container', 'dimension'), 'gutter': ('layout', 'gutter', 'dimension'), 'header-h': ('layout', 'header-height', 'dimension'), 'tap': ('layout', 'tap-target', 'dimension')}
    def mk(n, v, typ, desc, group, key):
        r = ref(v)
        node = {'$type': typ, '$value': v}
        if r:
            # алиас: ссылка на другой токен той же схемы
            for pre, g in groups:
                if r.startswith(pre.rstrip('-')) and (pre.endswith('-') and r.startswith(pre) or r == pre):
                    node['$value'] = '{%s.%s}' % (g, r[len(pre):] if pre.endswith('-') else r)
                    break
        else:
            if typ == 'color':
                c = parse_color(v); node['$value'] = to_hex(c) if c else v
            elif typ == 'shadow':
                so = shadow_obj(v)
                if so: node['$value'] = so
                else: node['$extensions'] = {'css': v}; node['$value'] = v
            elif typ == 'duration': node['$value'] = dur_ms(v)
            elif typ == 'cubicBezier':
                m = re.match(r'cubic-bezier\(([^)]+)\)', v)
                node['$value'] = [float(x) for x in m.group(1).split(',')] if m else v
            elif typ in ('lineHeight', 'zIndex'): node['$value'] = float(v) if re.fullmatch(r'[\d.]+', v) else v; node['$type'] = 'number'
            elif typ == 'fontFamily': node['$value'] = [x.strip().strip("'\"") for x in v.split(',')]
            elif 'clamp(' in v or 'min(' in v or 'max(' in v:
                node['$extensions'] = {'css': v}
                nums = re.findall(r'([\d.]+)(rem|px)', v)
                node['$value'] = (nums[-1][0] + nums[-1][1]) if nums else v
                node['$type'] = 'dimension'
            else: node['$type'] = 'dimension'
        if desc: node['$description'] = desc
        put([group, key], node)
    for n, t in toks.items():
        v, d = t['value'], t['desc']
        if n in singles:
            g, k, typ = singles[n]; mk(n, v, typ, d, g, k); continue
        for pre, g in groups:
            if n.startswith(pre):
                typ = {'space': 'dimension', 'radius': 'dimension', 'fontSize': 'dimension'}.get(g, g)
                mk(n, v, typ, d, g, n[len(pre):]); break
    return root

# ---------- шрифты ----------
FONT_FILES = {
    'Manrope Variable': ('manrope', 'Manrope'), 'Manrope': ('manrope', 'Manrope'),
    'Jost Variable': ('jost', 'Jost'), 'Oswald Variable': ('oswald', 'Oswald'),
    'Inter Variable': ('inter', 'Inter'), 'Source Serif 4 Variable': ('source-serif-4', 'Source Serif 4'),
}

def fonts_of(toks):
    fams = []
    for n in ('font-body', 'font-display', 'font-serif'):
        if n in toks:
            v = resolve(toks, n)
            first = v.split(',')[0].strip().strip("'\"")
            role = {'font-body': 'Основной', 'font-display': 'Заголовки', 'font-serif': 'Акцентный (с засечками)'}[n]
            if not any(f['family'] == first for f in fams):
                fams.append(dict(family=first, role=role, stack=v, token=n))
            else:
                for f in fams:
                    if f['family'] == first: f['role'] += ' + ' + role.lower()
    return fams

def main():
    if os.path.isdir(OUT): shutil.rmtree(OUT)
    os.makedirs(OUT)
    index = []
    for sid, m in META.items():
        d = os.path.join(OUT, sid); os.makedirs(d)
        sd = m['srcdir']
        pt = m.get('paths', {})
        tk, dsf, mdf = (f'{sd}/' + pt.get(k, v) for k, v in (('tokens', 'src/styles/tokens.css'), ('ds', 'src/styles/ds.css'), ('md', 'docs/DESIGN-SYSTEM.md')))
        css = open(tk).read()
        shutil.copy(tk, f'{d}/tokens.css')
        shutil.copy(dsf, f'{d}/ds.css')
        shutil.copy(mdf, f'{d}/DESIGN-SYSTEM.md')
        open(f'{d}/scope.css', 'w').write(css.replace(':root {', f'.dsx-{sid} {{', 1))
        toks, order = parse_tokens(css)
        json.dump(dtcg(toks), open(f'{d}/tokens.json', 'w'), ensure_ascii=False, indent=2)
        # цвета
        def grp(n):
            if n.startswith('c-inv-'): return 'Инверсная тема'
            if n in ('c-bg', 'c-bg-alt', 'c-surface', 'c-surface-2'): return 'Поверхности'
            if n in ('c-heading', 'c-text', 'c-text-muted', 'c-text-subtle'): return 'Текст'
            if n == 'c-line': return 'Линии'
            return 'Бренд и состояния'
        colors = []
        for n in order:
            if n.startswith('c-'):
                rv = resolve(toks, n); c = parse_color(rv)
                colors.append(dict(name=n, value=toks[n]['value'], resolved=rv, hex=to_hex(c) if c else None, desc=toks[n]['desc'], group=grp(n)))
        # контрастные пары
        cmap = {c['name']: parse_color(c['resolved']) for c in colors if c['hex']}
        pairs = []
        for fg, bg in m['pairs']:
            a, b = cmap.get(fg), cmap.get(bg)
            if a and b:
                b = over(b, (255, 255, 255, 1)) if b[3] < 1 else b
                r = ratio(over(a, b) if a[3] < 1 else a, b)
                pairs.append(dict(fg=fg, bg=bg, fgHex=to_hex(over(a, b) if a[3] < 1 else a), bgHex=to_hex(b), ratio=round(r, 2), aa=r >= 4.5, aaLarge=r >= 3))
        def sect(prefixes):
            return [dict(name=n, value=toks[n]['value'], resolved=resolve(toks, n), desc=toks[n]['desc']) for n in order if any(n == p or n.startswith(p) for p in prefixes)]
        fonts = fonts_of(toks)
        for f in fonts:
            f['files'] = FONT_FILES.get(f['family'], (None, f['family']))[0]
        index.append(dict(id=sid, name=m['name'], repo=m['repo'], url=m['url'], stack=m['stack'], theme=m['theme'], brand=m['brand'], buttons=m['buttons'], comps=m['comps'],
                          fonts=fonts, colors=colors, pairs=pairs, type=sect(['fs-', 'lh-']), space=sect(['sp-', 'section-y']), radius=sect(['r-']), shadow=sect(['sh-']),
                          motion=sect(['ease', 'dur']), layout=sect(['container', 'gutter', 'header-h', 'tap', 'z-']),
                          files=dict(tokens=f'ds/{sid}/tokens.css', ds=f'ds/{sid}/ds.css', md=f'ds/{sid}/DESIGN-SYSTEM.md', json=f'ds/{sid}/tokens.json', scope=f'ds/{sid}/scope.css'),
                          counts=dict(colors=len(colors), tokens=len(order))))
        print(sid, len(order), 'tokens', len(colors), 'colors', len(pairs), 'pairs')
    json.dump(dict(sites=index), open(f'{OUT}/index.json', 'w'), ensure_ascii=False, indent=1)

if __name__ == '__main__':
    main()
