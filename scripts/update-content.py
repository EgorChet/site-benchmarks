#!/usr/bin/env python3
"""Обновляет data.json: свежие замеры (lh JSON) + числовые пункты «что было не так / что стало»,
которые считаются из метрик, + проверяемые факты про дизайн-системы. Запуск: python3 scripts/update-content.py lh1.json [lh2.json ...]"""
import json, re, sys, datetime
D = json.load(open('data.json')); DS = {s['id']: s for s in json.load(open('ds/index.json'))['sites']}
for f in sys.argv[1:]:
    L = json.load(open(f))
    for s in D['sites']:
        if s['id'] in L:
            for form in ('mobile', 'desktop'):
                if form in L[s['id']]:
                    n = L[s['id']][form]; s['scores'][form]['new'] = n['scores']; s['metrics'][form]['new'] = n['metrics']; s.setdefault('runs', {})[form] = n['runs']
num = lambda v, d=1: f'{v:.{d}f}'.replace('.', ',')
sec = lambda ms: num(ms / 1000) + ' с'
pl = lambda n: 'токен' if n % 10 == 1 and n % 100 != 11 else 'токена' if n % 10 in (2, 3, 4) and n % 100 not in (12, 13, 14) else 'токенов'
mb = lambda b: num(b / 1048576) + ' МБ'
NUMERIC = re.compile(r'^(Вес главной|Главный экран на телефоне|Страница весит|Главная страница весит|(Скорость|Доступность|SEO|Лучшие практики)(: \d| на телефоне: \d))')
CAT = [('perf', 'Скорость'), ('a11y', 'Доступность'), ('seo', 'SEO'), ('bp', 'Лучшие практики')]
for s in D['sites']:
    mo, mn = s['metrics']['mobile']['old'], s['metrics']['mobile']['new']
    so, sn = s['scores']['mobile']['old'], s['scores']['mobile']['new']
    ds = DS[s['id']]; aa = [p for p in ds['pairs'] if p['aa']]
    # проблемы старой версии: числовые пересчитываем
    keep = [i for i in s['issues'] if not NUMERIC.match(i['t'])]
    num_issues = []
    if mo['bytes'] >= 1.5 * 1048576 or mo['reqs'] >= 100:
        num_issues.append(dict(t=f"Главная страница весит {mb(mo['bytes'])} и делает {round(mo['reqs'])} запросов", e=f"на телефоне; сейчас — {mb(mn['bytes'])} и {round(mn['reqs'])}"))
    if mo['lcp'] > 2500:
        num_issues.append(dict(t=f"Главный экран на телефоне появляется за {sec(mo['lcp'])}", e='Google считает хорошим результат до 2,5 с (LCP)'))
    if so['perf'] < 90:
        num_issues.append(dict(t=f"Скорость на телефоне: {so['perf']} из 100", e='Lighthouse, эмуляция мобильного 4G'))
    s['issues'] = num_issues + keep
    # результаты: числовые считаем, качественные оставляем
    g = [i for i in s['gains'] if not NUMERIC.match(i['t']) and not i['t'].startswith(('Страница весит', 'Вес главной', 'Видео в шапке'))
         and not i['t'].startswith(('Дизайн-система', 'Контраст', 'Зоны нажатия', 'Заставка'))]
    ng = []
    if mn['bytes'] < mo['bytes'] * 0.87:
        ng.append(dict(t=f"Вес главной: {mb(mo['bytes'])} → {mb(mn['bytes'])}", e=f"в {num(mo['bytes']/mn['bytes'])} раза легче, запросов {round(mo['reqs'])} → {round(mn['reqs'])}"))
    if mn['lcp'] < mo['lcp']:
        ng.append(dict(t=f"Главный экран на телефоне: {sec(mo['lcp'])} → {sec(mn['lcp'])}", e='LCP, Lighthouse'))
    for k, n in CAT:
        if sn[k] > so[k]:
            ng.append(dict(t=f"{n}: {so[k]} → {sn[k]}", e='Lighthouse, телефон'))
    if s['id'] == 'redgold':
        g.insert(0, dict(t='Видео в шапке перекодировано: 1,9 МБ на телефоне, 4,3 МБ на компьютере', e='стартует после загрузки страницы, без звука'))
    mn_r = min(p['ratio'] for p in ds['pairs'])
    ng += [
        dict(t=f"Дизайн-система: {ds['counts']['tokens']} {pl(ds['counts']['tokens'])} и документация", e='цвет, шрифты, размеры, отступы, радиусы, тени, движение; файлы открываются в этом хабе'),
        dict(t=f"Контраст: {len(aa)} из {len(ds['pairs'])} ключевых пар текст/фон проходят WCAG AA", e=f"минимум {num(mn_r, 2)}:1 (по токенам)"),
        dict(t='Зоны нажатия ≥ 44 px, текст ≥ 12 px, поля ввода ≥ 16 px', e='общий слой ds.css; проверено аудитом на ширине 390 px'),
        dict(t='Заставка полной длины — только при первом заходе за сессию', e='дальше страницы не ждут анимацию'),
    ]
    s['gains'] = ng[:0] + [i for i in ng if i['t'].startswith(('Вес', 'Главный', 'Скорость', 'Доступность', 'SEO', 'Лучшие'))] + g + [i for i in ng if not i['t'].startswith(('Вес', 'Главный', 'Скорость', 'Доступность', 'SEO', 'Лучшие'))]
D['updated'] = datetime.date.today().isoformat()
json.dump(D, open('data.json', 'w'), ensure_ascii=False, indent=1)
print('ok', D['updated'])
