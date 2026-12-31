# Builds the Misfire 1250 website into _site/.
#
# Words on each page come from the files in content/ (edited at mf1250.com/admin
# or directly on GitHub). Layout and styling live here and in static/assets/.
# static/ is copied as-is, so the Map/Event Plan (static/planner/) is untouched.
#
# Run locally with:  python3 build.py
import datetime, hashlib, html, json, math, os, re, shutil, textwrap

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '_site')

def load(name):
    with open(os.path.join(HERE, 'content', name + '.json'), encoding='utf-8') as f:
        return json.load(f)

def e(s):
    """Escape text for the page."""
    return html.escape(str(s or ''), quote=False)

def a(s):
    """Escape text for an attribute."""
    return html.escape(str(s or ''), quote=False).replace('"', '&quot;')

SITE = load('site')

def inline(t):
    """**bold** and [link text](address) inside escaped text."""
    t = e(t)
    t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t)
    def link(m):
        href = m.group(2).strip()
        if not re.match(r'^(https?://|mailto:|\.\./|/|#)', href):
            return m.group(0)
        ext = ' target="_blank" rel="noopener"' if href.startswith('http') else ''
        return f'<a href="{a(href)}"{ext}>{m.group(1)}</a>'
    return re.sub(r'\[([^\]]+)\]\(([^)\s]+)\)', link, t)

def blocks(t):
    """Paragraphs split by a blank line; lines starting with "- " become a bullet list."""
    out = []
    for chunk in re.split(r'\n\s*\n', (t or '').strip()):
        lines = [l.strip() for l in chunk.split('\n') if l.strip()]
        if not lines:
            continue
        if all(l.startswith('- ') for l in lines):
            out.append('<ul class="bul">' + ''.join(f'<li>{inline(l[2:])}</li>' for l in lines) + '</ul>')
        else:
            out.append('<p>' + '<br>'.join(inline(l) for l in lines) + '</p>')
    return ''.join(out)

# (folder, page name, content file). What the menu shows is set in MENU below.
PAGES = [
    ('', 'Home', 'home'),
    ('what-is-the-mf1250', 'What is the MF1250?', 'whatis'),
    ('route', 'Route', 'route'),
    ('schedule', 'Schedule', 'schedule'),
    ('enter', 'Enter a Team', 'entry'),
    ('competitors', 'Current Competitors', 'competitors'),
    ('rules', 'Rules and Regulations', 'rules'),
    ('shop', 'Shop', 'shop'),
    ('car-cost', 'Car Cost Calculator', 'cost'),
    ('scoring', 'Scoring Calculator', 'scoring'),
    ('car', 'Mandatory Equipment', 'car'),
    ('glovebox', 'Glovebox Guide', 'glovebox'),
    ('media', 'Media/Updates', 'media'),
    ('contact', 'Contact', 'contact'),
    ('legal', 'Legal', 'legal'),
]
# The menu: groups fill two columns, left to right. Enter a Team is the button
# beside it. Shop is built but left out until there is something to buy.
MENU = [
    ('The Event', ['what-is-the-mf1250', 'route', 'planner', 'schedule']),
    ('Rules & Scoring', ['rules', 'scoring', 'glovebox']),
    ('Build Your Car', ['car-cost', 'car']),
    ('Teams & News', ['competitors', 'media']),
]
MENU_SMALL = ['', 'contact', 'legal']
LABELS = {**{d: lab for d, lab, _ in PAGES}, 'planner': 'Map/Event Plan'}
# Built but not in the nav. The old pages stay reachable by their address until
# Hall decides to remove them. planner/ is the Map/Event Plan (static, linked from Route).
HIDDEN = [
    ('contact/thanks', 'contact_thanks'),
    ('enter/thanks', 'entry_thanks'),
    ('about', 'about'),
    ('prize', 'prize'),
    ('faq', 'faq'),
]

def upto(d):
    return '../' * (d.count('/') + 1) if d else ''

def rel(frm, to):
    return upto(frm) + (to + '/' if to else '')

def nav(cur):
    up = upto(cur)
    def link(d):
        here = ' aria-current="page"' if d == cur else ''
        return f'<a href="{rel(cur, d) or "./"}"{here}>{e(LABELS[d])}</a>'
    def group(name, ds):
        gid = 'm-' + slug(name)
        items = ''.join(f'<li>{link(d)}</li>' for d in ds)
        return f'<div><p class="gname" id="{gid}">{e(name)}</p><ul aria-labelledby="{gid}">{items}</ul></div>'
    groups = ''.join(group(*g) for g in MENU)
    here = ' aria-current="page"' if cur == 'enter' else ''
    return f'''<a class="skip" href="#main">Skip to content</a>
<nav class="nav" id="nav" aria-label="Main">
  <a href="{up or './'}" aria-label="Misfire 1250 home"><img class="logo" src="{up}assets/logo.webp" alt="Misfire 1250"></a>
  <span class="date">{e(SITE['nav_date'])}</span>
  <a class="btn enterbtn" href="{up}enter/"{here} aria-label="Enter a Team">Enter<span class="long">&nbsp;a Team</span></a>
  <a class="btn mapbtn" href="{up}planner/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/></svg><span class="long">Map/Event Plan</span><span class="short">Map</span></a>
  <button class="menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-controls="pages"><i aria-hidden="true"></i>Menu</button>
  <div class="pages" id="pages">
    <div class="pcols">{groups}</div>
    <div class="psmall">{''.join(link(d) for d in MENU_SMALL)}</div>
  </div>
</nav>'''

FOOT_LINKS = [('what-is-the-mf1250', 'What is the MF1250?'), ('route', 'Route'), ('planner', 'Map/Event Plan'), ('enter', 'Enter a Team'),
              ('rules', 'Rules'), ('car', 'Mandatory Equipment'), ('glovebox', 'Glovebox Guide'), ('contact', 'Contact'), ('legal', 'Legal')]

def footer(cur):
    up = upto(cur)
    links = ''.join(f'<a href="{up}{d}/">{e(lab)}</a>' for d, lab in FOOT_LINKS)
    fb = load('media')['fb_link']
    return f'''<footer class="band">
  <div class="wrap">
    <nav class="flinks" aria-label="Footer">{links}<a href="{a(fb)}" target="_blank" rel="noopener">Facebook group</a></nav>
    <div class="foot">
    <div>
      <p class="closing">{e(SITE['footer_closing'])}</p>
      <p>{e(SITE['footer_date'])}</p>
      <p>{e(SITE['footer_credits'])}</p>
      <p>{e(SITE['footer_notice'])}</p>
    </div>
    <img src="{up}assets/logo.webp" alt="Misfire 1250" width="900" height="450" loading="lazy">
    </div>
  </div>
</footer>'''

BASE = 'https://mf1250.com/'

def event_data():
    """Tells Google this is an event, so searches can show the date and place."""
    d = {'@context': 'https://schema.org', '@type': 'Event', 'name': 'Misfire 1250', 'startDate': '2027-05-27', 'endDate': '2027-05-31',
         'eventStatus': 'https://schema.org/EventScheduled', 'eventAttendanceMode': 'https://schema.org/OfflineEventAttendanceMode',
         'description': load('home')['page_description'], 'image': BASE + 'assets/og.jpg', 'url': BASE,
         'location': {'@type': 'Place', 'name': 'MF1250 Headquarters', 'address': {'@type': 'PostalAddress', 'addressLocality': 'Bozeman', 'addressRegion': 'MT', 'addressCountry': 'US'}},
         'organizer': {'@type': 'Organization', 'name': 'Misfire 1250', 'url': BASE},
         'offers': {'@type': 'Offer', 'price': '250', 'priceCurrency': 'USD', 'url': BASE + 'enter/', 'availability': 'https://schema.org/InStock'}}
    return '\n<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False) + '</script>'

NOINDEX = {d for d, _ in HIDDEN}

# What a page may load: only files from this site. A script that sneaks in from anywhere else won't run.
# The map and the site editor need more, so theirs are in netlify.toml.
CSP = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
       "object-src 'none'; base-uri 'self'; form-action 'self'")

def head(d, title, desc):
    up = upto(d)
    url = BASE + (d + '/' if d else '')
    search = '' if d else '\n<meta name="claude:search" content="Event website for the Misfire 1250, a four-day budget-car road rally in Montana scored on points, not speed. Pages for how it works, the route, a scoring planner, the rules, a car budget calculator, a glovebox guide, registration and the teams entered. Cinematic, dark, luxury-brand style with large type and a dusty desert poster hero.">'
    robots = '\n<meta name="robots" content="noindex">' if d in NOINDEX else ''
    share = title if d else SITE['share_title']
    text = desc if d else SITE['share_text']
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="{a(CSP)}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>{search}{robots}
<meta name="description" content="{a(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Misfire 1250">
<meta property="og:title" content="{a(share)}">
<meta property="og:description" content="{a(text)}">
<meta property="og:image" content="https://mf1250.com/assets/og.jpg">
<meta property="og:url" content="{url}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="32x32" href="{up}assets/icon-32.png">
<link rel="apple-touch-icon" href="{up}assets/icon-180.png">
<link rel="manifest" href="{up}manifest.webmanifest">
<meta name="theme-color" content="#12110f">
<link rel="preload" href="{up}assets/fonts/archivo-roman.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{up}assets/site.css">{'' if d else event_data()}
</head>
<body class="{'home' if d == '' else 'sub'}">
'''

# ---------- the terrain map ----------
# static/assets/montana-relief.webp is drawn from public elevation data by tools/montana_relief.py.
# These numbers are the edges of that picture; keep them in step with the script.
MAP_W, MAP_E, MAP_S, MAP_N, MAP_PX, MAP_PY = -116.45, -110.3, 44.2, 49.1, 1400, 1626
PLAN = json.load(open(os.path.join(HERE, 'static', 'planner', 'event-plan.json'), encoding='utf-8'))
PLACES = [('Kalispell', -114.313, 48.196, 'tl'), ('Missoula', -113.994, 46.872, 'l'), ('Butte', -112.534, 46.003, 'l'),
          ('Helena', -112.039, 46.589, 'tr'), ('Dillon', -112.638, 45.216, 'r')]

def xy(lon, lat):
    merc = lambda v: math.asinh(math.tan(math.radians(v)))
    return ((lon - MAP_W) / (MAP_E - MAP_W) * MAP_PX, (merc(MAP_N) - merc(lat)) / (merc(MAP_N) - merc(MAP_S)) * MAP_PY)

def curve(pts):
    """A smooth line through the points."""
    p = [xy(*q) for q in pts]
    out = f'M{p[0][0]:.0f} {p[0][1]:.0f}'
    for i in range(len(p) - 1):
        a0, a1, a2, a3 = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]
        c1 = (a1[0] + (a2[0] - a0[0]) / 6, a1[1] + (a2[1] - a0[1]) / 6)
        c2 = (a2[0] - (a3[0] - a1[0]) / 6, a2[1] - (a3[1] - a1[1]) / 6)
        out += f'C{c1[0]:.0f} {c1[1]:.0f} {c2[0]:.0f} {c2[1]:.0f} {a2[0]:.0f} {a2[1]:.0f}'
    return out

def terrain(up, how):
    """The terrain picture with the loose four-day loop on top. how="days" draws a day at a time
    beside the day cards, how="scroll" draws the whole loop as it passes up the screen."""
    pct = lambda lon, lat: 'left:{:.2f}%;top:{:.2f}%'.format(xy(lon, lat)[0] / MAP_PX * 100, xy(lon, lat)[1] / MAP_PY * 100)
    shape = load('route-shape')
    lines = ''.join(f'<path class="ln" data-d="{i + 1}" pathLength="1" d="{curve(d)}"/>' for i, d in enumerate(shape))
    towns = ''.join(f'<span class="tn {side}" style="{pct(lon, lat)}">{n}</span>' for n, lon, lat, side in PLACES)
    hq = shape[0][0]
    pins = f'<span class="pin hq" data-d="0" style="{pct(*hq)}"><b>HQ<em>, Bozeman</em></b></span>' + ''.join(
        f'<span class="pin{" left" if w["day"] == 1 else ""}" data-d="{w["day"]}" style="{pct(*w["ll"])}"><b>{e(w["name"])}</b></span>' for w in PLAN['waypoints'] if w['kind'] == 'hideout')
    return f'''<div class="terrain" data-draw="{how}" role="img" aria-label="Terrain map of western Montana with the rough shape of the four-day loop: from Bozeman southwest past Dillon, north to the Missoula and Kalispell area, and back past Helena">
        <img src="{up}assets/montana-relief.webp" alt="" width="{MAP_PX}" height="{MAP_PY}" loading="lazy">
        <svg viewBox="0 0 {MAP_PX} {MAP_PY}" aria-hidden="true"><g class="gh">{lines}</g><g class="on">{lines}</g><circle class="hd" r="17" cx="-99" cy="-99"/></svg>
        <div aria-hidden="true">{towns}{pins}</div>
      </div>'''

def day_name(iso):
    d = datetime.date.fromisoformat(iso)
    return f'{d:%B} {d.day}, {d.year}'

def posts(c, up, n=None):
    li = ''.join(f'''<li><time datetime="{a(p['date'])}">{day_name(p['date'])}</time><div><h3>{e(p['title'])}</h3>{blocks(p['text']).replace('href="../', f'href="{up or "./"}')}</div></li>'''
                 for p in sorted(c.get('posts') or [], key=lambda p: p['date'], reverse=True)[:n])
    return f'<ol class="posts">{li}</ol>' if li else ''

# ---------- page bodies ----------

def home(c):
    figs = ''.join(
        f'\n      <div><span class="num">{"<small>" + e(f["prefix"]) + "</small>" if f.get("prefix") else ""}{e(f["number"])}</span><span>{e(f["caption"])}</span></div>'
        for f in c['figures'])
    how = ''.join(f'<li><h3>{e(x["title"])}</h3><p>{e(x["text"])}</p></li>' for x in c['how'])
    news = posts(load('media'), '', 2)
    return f'''<header class="hero" id="top">
  <img class="bg" id="heroImg" src="assets/hero.webp" width="2200" height="1762" fetchpriority="high" alt="Two old trucks and a yellow wagon airborne over red dirt in a cloud of dust">
  <div class="copy" id="heroCopy">
    <h1>{e(c['hero_headline'])} <span class="s2">{e(c['hero_second_line'])}</span></h1>
    <div class="meta"><strong>{e(c['hero_date'])}</strong><span id="days" data-start="{a(c['countdown_date'])}" hidden></span></div>
    <p class="cta"><a class="btn" href="enter/">{e(c['hero_button'])}</a><a class="btn ghost" href="#how">{e(c['hero_button_2'])}</a></p>
  </div>
</header>

<main id="main">
<section class="band" id="concept">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <p class="statement">{e(c['statement'])} <em>{e(c['statement_highlight'])}</em></p>
    <div class="figs">{figs}
    </div>
  </div>
</section>

<section class="band tight" id="how">
  <div class="wrap">
    <h2>{e(c['how_heading'])}</h2>
    <ol class="how">{how}</ol>
  </div>
</section>

<section class="band tight" id="loop">
  <div class="wrap loop">
    <div class="txt">
      <h2>{e(c['route_heading'])}</h2>
      <p>{e(c['route_text'])}</p>
      <p><a class="btn" href="route/">{e(c['route_button'])}</a></p>
    </div>
    {terrain('', 'scroll')}
  </div>
</section>

<section class="band tight" id="points">
  <div class="wrap">
    <div class="ptop"><h2>{e(c['points_heading'])}</h2><span class="num">1,400</span></div>
    <div class="pbar grow"><div style="flex:500"><b>500</b><span>Finish the stage</span></div><div style="flex:600"><b>600</b><span>All three waypoints</span></div><div style="flex:300"><b>300</b><span>300 dirt miles</span></div></div>
    {f'<p class="mute">{e(c["points_text"])}</p>' if c.get('points_text') else ''}
    <p{'' if c.get('points_text') else ' style="margin-top:28px"'}><a class="btn ghost" href="scoring/">{e(c['points_button'])}</a></p>
  </div>
</section>

<section class="band tight" id="field">
  <div class="wrap">
    <h2>{e(c['field_heading'])}</h2>
    {team_cards('', compact=True)}
  </div>
</section>

<section class="band tight" id="news">
  <div class="wrap">
    <h2>{e(c['news_heading'])}</h2>
    {news}
    <p style="margin-top:28px"><a class="btn ghost" href="media/">All updates</a></p>
  </div>
</section>

<section class="band end">
  <div class="wrap">
    <h2>{e(c['end_heading'])}</h2>
    <p class="lead">{e(c['end_text'])}</p>
    <p class="cta"><a class="btn" href="enter/">{e(c['end_button'])}</a><a class="btn ghost" href="contact/">Ask us something</a></p>
  </div>
</section>
</main>'''

def about(c):
    return f'''<main id="main">
<section class="band" id="about">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <h1>{e(c['heading'])}</h1>
    <div class="about">
      <p>{e(c['paragraph_1'])}</p>
      <p class="mute">{e(c['paragraph_2'])}</p>
    </div>
  </div>
</section>
</main>'''

def day_cards():
    out = ''
    for d in PLAN['days']:
        n = d['day']
        pts = [w for w in PLAN['waypoints'] if w['day'] == n]
        end = next((w for w in pts if w['kind'] == 'hideout'), None)
        start = 'HQ' if n == 1 else f'Hideout {n - 1}'
        rows = ''.join(f'<li><i class="mk {w["difficulty"].lower()}"></i><span><b>{e(w["difficulty"])}</b><small>{e(w["near"])} · {w["ele_ft"]:,} ft</small></span><span class="num">{w["points"]}</span></li>'
                       for w in pts if w['kind'] == 'bonus')
        fin = (f'<li><i class="mk hide"></i><span><b>{e(end["name"])}</b><small>{e(end["near"])} · {end["ele_ft"]:,} ft</small></span><span class="num">500</span></li>' if end
               else '<li><i class="mk hide"></i><span><b>Back to HQ</b><small>Finish, in Bozeman</small></span><span class="num">500</span></li>')
        cap = ' Only 300 of them earn mileage points.' if d['est_mi'] > 300 else ''
        out += f'''
      <article class="day" data-d="{n}" id="day-{n}">
        <div class="kicker">{e(d['date'])}</div>
        <h2>Day {n}: {start.replace(' ', '&nbsp;')} to {e(end['name']).replace(' ', '&nbsp;') if end else 'HQ'}</h2>
        <p>About {round(d['est_mi'])} miles if you go for all three waypoints.{cap}</p>
        <ul class="stops">{rows}{fin}</ul>
      </article>'''
    return out

def route(c):
    return f'''<main id="main">
<section class="band" id="route">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <h1>{e(c['heading'])}</h1>
    <p class="lead">{e(c['paragraph'])}</p>
    <div class="days">
      <div class="stick">{terrain('../', 'days')}</div>
      <div class="cards">{day_cards()}
      </div>
    </div>
    <p class="note mapnote">{e(c['map_note'])}</p>
    <div class="tool">
      <p><b>{e(c['tool_title'])}</b>{e(c['tool_text'])}</p>
      <a class="btn" href="../planner/">{e(c['tool_button'])}</a>
    </div>
  </div>
</section>
</main>'''

def scoring_detail(c):
    if not c.get('sections'):
        return ''
    secs = ''.join(f'''
      <section><h3>{e(x['heading'])}</h3><div class="body">{blocks(x['text'])}</div></section>''' for x in c['sections'])
    return f'''    <div class="detail">
    <h2>{e(c.get('detail_heading') or '')}</h2>
    <div class="prose">{secs}
    </div>
    </div>'''

def scoring(c):
    rows = ''.join(
        f'\n        <tr><td>{e(r["category"])}</td><td class="r">{e(r["points"])}</td><td>{e(r["how"])}</td></tr>'
        for r in c['table'])
    # The calculator's numbers are set in static/assets/site.js, not here.
    return f'''<main id="main">
<section class="band" id="scoring">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <h1>{e(c['heading'])}</h1>
    <p class="mute" style="margin-top:20px">{e(c['intro'])}</p>
    <div class="calc" id="calc">
      <div class="ctl">
        <div class="tabs4" role="group" aria-label="Which stage">{''.join(f'<button type="button" data-day="{i}" aria-pressed="{"true" if i == 0 else "false"}"><small>{w}</small>Stage {i + 1}<b></b></button>' for i, w in enumerate(['Thu', 'Fri', 'Sat', 'Sun']))}</div>
        <div><span class="lbl">Start from a day like this</span>
          <div class="chips" id="presets"><button type="button" class="chip" data-p="best">Perfect day</button><button type="button" class="chip" data-p="solid">Solid day</button><button type="button" class="chip" data-p="road">Stayed on pavement</button><button type="button" class="chip" data-p="broke">Broke down</button></div></div>
        <div class="rng"><label for="dirt">Dirt and gravel miles <output id="dirtO"></output></label><input type="range" id="dirt" min="0" max="400" step="5" value="160"></div>
        <div class="rng"><label for="paved">Paved miles <output id="pavedO"></output></label><input type="range" id="paved" min="0" max="400" step="5" value="90"></div>
        <div><span class="lbl">Waypoints reached</span>
          <div class="chips" id="wps"><button type="button" class="chip" data-v="100" aria-pressed="true">Easy · 100</button><button type="button" class="chip" data-v="200" aria-pressed="true">Medium · 200</button><button type="button" class="chip" data-v="300" aria-pressed="false">Hard · 300</button></div></div>
        <div><span class="lbl">Finish</span>
          <div class="chips"><button type="button" class="chip" id="done" aria-pressed="true">Completed the stage · 500</button></div></div>
        <div class="chips"><button type="button" class="link" id="copyAll">Use this day for all four stages</button></div>
      </div>
      <div class="result">
        <div class="kicker" id="which">Stage 1</div>
        <span class="big num" id="total" aria-live="polite">0</span>
        <div class="sub" id="capnote">points</div>
        <div class="bar" id="bar"></div>
        <div class="rows" id="rows"></div>
        <div class="event"><span>All four stages</span><span class="num" id="four">0</span></div>
        <div class="wk" id="wk" aria-hidden="true"></div>
        <div class="sub" id="ofmax"></div>
      </div>
    </div>

    <div class="scroll">
    <table class="tbl">
      <thead><tr><th>Category</th><th class="r">Points</th><th>How it works</th></tr></thead>
      <tbody>{rows}
      </tbody>
    </table>
    </div>
    <div class="flag"><p><b>{e(c['note_lead'])}</b> {e(c['note_text'])}</p></div>
{scoring_detail(c)}
  </div>
</section>
</main>'''

def schedule(c):
    days = ''.join(
        f'<li><span class="d num">{e(s["date"])}<small>{e(s["weekday"])}, May</small></span><div><div class="kicker" style="margin:0 0 6px">{e(s["label"])}</div><h3>{e(s["title"])}</h3></div><p>{e(s["text"])}</p></li>'
        for s in c['days'])
    return f'''<main id="main">
<section class="band" id="schedule">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <h1>{e(c['heading'])}</h1>
    <ol class="sched" id="sched">{days}</ol>
    <p class="note">{e(c['note'])}</p>
  </div>
</section>
</main>'''

def car(c):
    ledger = lambda counts: ''.join(
        f'\n        <div><b>{e(r["item"])}</b><span>{e(r["detail"])}</span></div>'
        for r in c['budget'] if bool(r.get('counts')) == counts)
    gear = ''.join(f'<li>{e(g)}</li>' for g in c['gear'])
    return f'''<main id="main">
<section class="band" id="car">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <h1>{e(c['heading'])}</h1>

    <h2 class="h2b" id="gear-list">{e(c['gear_heading'])}</h2>
    <p class="mute">{e(c['gear_text'])}</p>
    <ul class="gearlist" id="gear">{gear}</ul>
    <p style="margin-top:28px"><a class="btn" href="../{CHECKLIST}" download>{e(c['checklist_button'])}</a></p>

    <h2 class="h2b" id="budget">{e(c['budget_heading'])}</h2>
    <div class="formula">{blocks(c['formula'])}</div>
    <div class="two">
      <p>{e(c['paragraph_1'])}</p>
      <div>
        <p class="mute">{e(c['paragraph_2'])}</p>
        <p><a href="../rules/#cars">Read the full car rules</a></p>
      </div>
    </div>
    <div class="two">
      <div class="ledger what free"><h3>{e(c['free_heading'])}</h3>{ledger(False)}
      </div>
      <div class="ledger what"><h3>{e(c['counts_heading'])}</h3>{ledger(True)}
      </div>
    </div>
    <div class="two">
      <div>{blocks(c['free_rule'])}</div>
      <div>{blocks(c['spares_rule'])}</div>
    </div>

    <p id="calculator" style="margin-top:36px"><a class="btn" href="../car-cost/">Open the Car Cost Calculator</a></p>
  </div>
</section>
</main>'''

def cost(c):
    # The calculator's categories follow the Cars section of the rules; they are set in static/assets/site.js.
    return f'''<main id="main">
<section class="band" id="cost">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <h1>{e(c['heading'])}</h1>
    <p class="mute" style="margin-top:20px">{e(c['text'])}</p>
    <div class="bud" id="bud">
      <div>
        <label class="price">What you paid for the car, or what it's worth<span class="dol"><input type="number" id="price" min="0" step="1" inputmode="numeric" placeholder="0"></span></label>
        <div id="items"></div>
        <button type="button" class="btn ghost" id="addItem">+ Add a part or cost</button>
      </div>
      <div class="meter">
        <span class="big num" id="left">$1,250</span>
        <div class="sub" id="leftNote">left to spend</div>
        <div class="gauge"><i id="gauge"></i></div>
        <div class="rows" id="budRows"></div>
      </div>
    </div>
    <p class="note">{e(c['note'])}</p>
    <p><a href="../car/#budget">See what's free and what counts</a></p>
  </div>
</section>
</main>'''

CHECKLIST = 'assets/MF1250-Equipment-Checklist.pdf'

def checklist_pdf():
    """The printable equipment checklist, one Letter page, made from the list in content/car.json."""
    s = lambda t: t.encode('cp1252', 'replace').replace(b'\\', b'\\\\').replace(b'(', b'\\(').replace(b')', b'\\)')
    out = []
    def text(x, y, size, t, font='F1'):
        out.append(b'BT /%s %g Tf %g %g Td (%s) Tj ET' % (font.encode(), size, x, y, s(t)))
    def line(x, y, x2):
        out.append(b'%g %g m %g %g l S' % (x, y, x2, y))
    c = load('car')
    text(54, 722, 28, 'Misfire 1250', 'F2')
    text(54, 698, 15, 'Mandatory equipment checklist', 'F2')
    text(54, 678, 11, f"{c['gear_text']} {SITE['nav_date']}")
    out.append(b'0.8 w')
    text(54, 646, 11, 'Team')
    line(86, 643, 300)
    text(316, 646, 11, 'Car')
    line(340, 643, 558)
    rows = [textwrap.wrap(g, 78) for g in c['gear']]
    step = min(36, 540 / max(1, sum(1 + .45 * (len(r) - 1) for r in rows)))
    y = 606
    for r in rows:
        out.append(b'%g %g 13 13 re S' % (54, y - 2))
        for i, t in enumerate(r):
            text(80, y - i * step * .45, 12.5, t)
        y -= step * (1 + .45 * (len(r) - 1))
    text(54, 40, 10, 'mf1250.com')
    body = b'\n'.join(out)
    objs = [b'<</Type/Catalog/Pages 2 0 R>>', b'<</Type/Pages/Kids[3 0 R]/Count 1>>',
            b'<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R/F2 6 0 R>>>>>>',
            b'<</Length %d>>stream\n%s\nendstream' % (len(body), body),
            b'<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>',
            b'<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>',
            b'<</Title(Misfire 1250 equipment checklist)>>']
    pdf, at = b'%PDF-1.4\n', []
    for n, o in enumerate(objs, 1):
        at.append(len(pdf))
        pdf += b'%d 0 obj\n%s\nendobj\n' % (n, o)
    xref = len(pdf)
    pdf += b'xref\n0 %d\n0000000000 65535 f \n' % (len(objs) + 1) + b''.join(b'%010d 00000 n \n' % p for p in at)
    pdf += b'trailer\n<</Size %d/Root 1 0 R/Info 7 0 R>>\nstartxref\n%d\n%%%%EOF\n' % (len(objs) + 1, xref)
    with open(os.path.join(OUT, CHECKLIST), 'wb') as f:
        f.write(pdf)

def glovebox(c):
    ol = lambda k: '<ol class="do">' + ''.join(f'<li>{inline(x)}</li>' for x in c[k]) + '</ol>'
    def spot(w, name, pts):
        lon, lat = w['ll']
        gps = f'{lat:.5f}, {lon:.5f}'
        where = f'{w["near"]} · {w["ele_ft"]:,} ft' if w.get('near') else 'Start and finish, in Bozeman'
        kind = 'hq' if not w.get('kind') else 'hide' if w['kind'] == 'hideout' else w['difficulty'].lower()
        return f'<li><i class="mk {kind}"></i><div><b>{e(name)}</b> <span class="p">{pts}</span><small>{e(where)}</small><span class="gps">{gps}</span></div><span class="act"><button type="button" class="mini" data-copy="{gps}">Copy</button><a class="mini" href="https://www.google.com/maps/search/?api=1&amp;query={lat}%2C{lon}" target="_blank" rel="noopener">Map</a></span></li>'
    hq = {'ll': [-111.1868, 45.72657]}
    days = f'<section class="gd"><h3>HQ</h3><ul class="spots">{spot(hq, "MF1250 Headquarters", "")}</ul></section>'
    for d in PLAN['days']:
        pts = [w for w in PLAN['waypoints'] if w['day'] == d['day']]
        li = ''.join(spot(w, w['difficulty'], f'{w["points"]} pts') if w['kind'] == 'bonus' else spot(w, w['name'], '500 pts') for w in pts)
        days += f'<section class="gd"><h3>Day {d["day"]} <small>{e(d["date"])}</small></h3><ul class="spots">{li}</ul></section>'
    blanks = ''.join(f'<li><span>{e(x)}</span></li>' for x in c['contacts'])
    return f'''<main id="main">
<section class="band" id="glovebox">
  <div class="wrap">
    {page_top(c, f'<p class="lead">{e(c["intro"])}</p>')}
    <div class="gtools"><span class="saved" id="saved" hidden></span><button type="button" class="btn ghost" id="printIt">Print it</button></div>
    <div class="gcols">
      <section class="sos"><h2>{e(c['emergency_heading'])}</h2>{ol('emergency')}</section>
      <section><h2>{e(c['breakdown_heading'])}</h2>{ol('breakdown')}</section>
      <section><h2>{e(c['routine_heading'])}</h2>{ol('routine')}</section>
      <section class="wr"><h2>{e(c['contacts_heading'])}</h2><p>{e(c['contacts_text'])}</p><ul class="blanks">{blanks}</ul></section>
    </div>
    <h2 class="h2b">{e(c['points_heading'])}</h2>
    <p class="mute">{e(c['points_text'])}</p>
    <div class="gdays">{days}</div>
    <p style="margin-top:32px"><a class="btn ghost" href="../car/#gear-list">Mandatory equipment checklist</a></p>
  </div>
</section>
</main>'''

def prize(c):
    facts = ''.join(f'\n        <li><b>{e(f["lead"])}</b> {e(f["text"])}</li>' for f in c['facts'])
    # The pot slider multiplies by $200 and splits it 60/25/15; those numbers are in static/assets/site.js.
    return f'''<main id="main">
<section class="band" id="prize">
  <div class="wrap entry">
    <img src="../assets/poster.webp" alt="Misfire 1250 poster: May 27–31 2027, $1250 budget, 1250 miles" loading="lazy">
    <div>
      <div class="kicker">{e(c['label'])}</div>
      <h1>{e(c['heading'])}</h1>
      <p class="mute" style="margin-top:20px">{e(c['intro'])}</p>
      <div class="pot">
        <div class="row"><label for="teams" style="font-weight:600">If <output id="teamsO"></output> teams enter</label><span class="num" id="potV"></span></div>
        <input type="range" id="teams" min="5" max="60" value="20">
        <ul class="split"><li>1st place, 60%<b id="pot1"></b></li><li>2nd place, 25%<b id="pot2"></b></li><li>3rd place, 15%<b id="pot3"></b></li></ul>
      </div>
      <ul class="facts">{facts}
      </ul>
    </div>
  </div>
</section>
</main>'''

def faq(c):
    qs = ''.join(
        f'<details{" open" if i == 0 else ""}><summary>{e(q["q"])}</summary><div class="a">{e(q["a"])}</div></details>'
        for i, q in enumerate(c['questions']))
    items = ''.join(f'\n      <div><b>{e(o["title"])}</b>{e(o["text"])}</div>' for o in c['open_items'])
    return f'''<main id="main">
<section class="band" id="faq">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <h1>{e(c['heading'])}</h1>
    <div class="faq" id="faqList">{qs}</div>
    <h3 style="margin-top:64px;font-size:26px;font-weight:400">{e(c['open_heading'])}</h3>
    <p class="mute" style="margin-top:8px">{e(c['open_intro'])}</p>
    <div class="open">{items}
    </div>
  </div>
</section>
</main>'''


POT = '''<div class="pot">
        <div class="row"><label for="teams" style="font-weight:600">If <output id="teamsO"></output> teams enter</label><span class="num" id="potV"></span></div>
        <input type="range" id="teams" min="5" max="60" value="20">
        <ul class="split"><li>1st place, 60%<b id="pot1"></b></li><li>2nd place, 25%<b id="pot2"></b></li><li>3rd place, 15%<b id="pot3"></b></li></ul>
      </div>'''

def page_top(c, extra=''):
    return f'''<div class="kicker">{e(c['label'])}</div>
    <h1>{e(c['heading'])}</h1>{extra}'''

def whatis(c):
    secs = ''.join(
        f'''
      <section><h2>{e(x['heading'])}</h2><div class="body">{blocks(x['text'])}{POT if x.get('show_prize_calculator') else ''}</div></section>'''
        for x in c['sections'])
    return f'''<main id="main">
<section class="band" id="whatis">
  <div class="wrap">
    {page_top(c, f'<p class="lead">{e(c["intro"])}</p>' if c.get('intro') else '')}
    <div class="prose">{secs}
    </div>
  </div>
</section>
</main>'''

def construction(c, sid):
    uc = c.get('under_construction')
    tape = '\n    <span class="tape">Under construction</span>' if uc else ''
    btn = (f'\n    <p style="margin-top:28px"><a class="btn" href="{a(c["button_link"])}">{e(c["button_text"])}</a></p>'
           if c.get('button_text') and c.get('button_link') else '')
    return f'''<main id="main">
<section class="band{' uc' if uc else ''}" id="{sid}">
  <div class="wrap">{tape}
    <div class="kicker">{e(c['label'])}</div>
    <h1>{e(c['heading'])}</h1>
    <p class="mute" style="margin-top:20px">{e(c['text'])}</p>{btn}
  </div>
</section>
</main>'''

def shop(c):
    return construction(c, 'shop')

def notfound(c):
    return f'''<main id="main">
<section class="band uc" id="notfound">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <h1>{e(c['heading'])}</h1>
    <p class="mute" style="margin-top:20px">{e(c['text'])}</p>
    <p style="margin-top:28px;display:flex;flex-wrap:wrap;gap:12px"><a class="btn" href="./">Back to home</a><a class="btn ghost" href="route/">See the route</a><a class="btn ghost" href="contact/">Contact us</a></p>
  </div>
</section>
</main>'''

def entry(c):
    # Netlify Forms reads this form at deploy time. Every field it should keep has to be
    # in the HTML, so the roster has fixed slots (rows 2-6 stay hidden until "Add teammate").
    def field(name, label, typ='text', req=True, extra='', hint=''):
        h = f'<small>{e(hint)}</small>' if hint else ''
        return f'<label>{e(label)}{h}<input type="{typ}" name="{name}"{" required" if req else ""}{extra}></label>'
    roster = ''.join(
        f'''
        <div class="row2 member"{' hidden' if i > 1 else ''}>
          {field(f'member_{i}_name', f'Teammate {i}: full name', req=False, extra=' autocomplete="off"')}
          {field(f'member_{i}_phone', 'Mobile phone', 'tel', req=False, extra=' inputmode="tel"')}
        </div>''' for i in range(1, 7))
    photos = ''.join(
        f'<label class="file">{e(lab)}<input type="file" name="{n}" accept="image/*"{" required" if req else ""}><img class="prev" alt="" hidden></label>'
        for n, lab, req in [('vehicle_photo', 'Vehicle photo', True)])
    return f'''<main id="main">
<section class="band" id="enter">
  <div class="wrap">
    {page_top(c, f'<p class="lead">{e(c["intro"])}</p>')}
    <div class="flag fee"><p>{inline(c['fee_note'])}</p></div>
    <p class="need"><b>Have these handy:</b> license plate, odometer reading, what you paid, a photo of the car, and the bill of sale or receipt.</p>
    <form class="form reg" id="regForm" name="registration" method="POST" action="/enter/thanks/" enctype="multipart/form-data" data-netlify="true" netlify-honeypot="company">
      <input type="hidden" name="form-name" value="registration">
      <p class="hp"><label>Leave this empty <input name="company" tabindex="-1" autocomplete="off"></label></p>

      <fieldset><legend><span>1</span>Team and contact</legend>
        <div class="row2">{field('team_name', 'Team name')}{field('captain_name', 'Team captain (full name)', extra=' autocomplete="name"')}</div>
        <div class="row2">{field('captain_email', 'Captain email', 'email', extra=' autocomplete="email" inputmode="email"')}{field('captain_phone', 'Captain mobile phone', 'tel', extra=' autocomplete="tel" inputmode="tel"')}</div>
        <div class="row2">{field('emergency_contact', 'Emergency contact name and relationship')}{field('emergency_phone', 'Emergency contact phone', 'tel', extra=' inputmode="tel"')}</div>
      </fieldset>

      <fieldset><legend><span>2</span>Team roster</legend>
        <p class="help">List each additional team member and their mobile number.</p>{roster}
        <button class="btn ghost add" type="button" id="addMember">+ Add teammate</button>
      </fieldset>

      <fieldset><legend><span>3</span>Vehicle and budget</legend>
        <div class="row2">{field('vehicle', 'Year, make and model')}{field('plate', 'License plate and state')}</div>
        <div class="row2">{field('odometer', 'Current odometer mileage', 'number', extra=' min="0" step="1" inputmode="numeric"')}</div>
        <div class="lbl-group"><span class="lbl">Drivetrain</span>
          <div class="seg3" role="radiogroup" aria-label="Drivetrain">
            <label><input type="radio" name="drivetrain" value="4WD" required><span>4WD</span></label>
            <label><input type="radio" name="drivetrain" value="AWD"><span>AWD</span></label>
            <label><input type="radio" name="drivetrain" value="2WD"><span>2WD</span></label>
          </div></div>
        <div class="row2">{field('purchase_price', 'Purchase price or proposed value ($)', 'number', extra=' min="0" step="1" inputmode="numeric"')}{field('parts_cost', 'Modifications, paid labor and parts not on the free list ($)', 'number', extra=' min="0" step="1" inputmode="numeric"')}</div>
        <div class="row2">{field('parts_sold', 'Aftermarket components sold off the car, total sale price ($)', 'number', req=False, extra=' min="0" step="1" inputmode="numeric"', hint='25% of this comes back to your budget, up to $750. Keep proof of the sale.')}</div>
        <div class="total"><label>Calculated competition value ($1,250 max)<input type="text" name="total_cost" id="totalCost" readonly tabindex="-1" value="$0"></label><div class="gauge"><i id="regGauge"></i></div><p class="warn" id="overBudget" hidden>That's over the $1,250 limit.</p></div>
        <p class="help">Not sure what counts? <a href="../car/#budget" target="_blank" rel="noopener">See the free list</a>.</p>
        <label>Free-list parts you've replaced (if any)<textarea name="exemptions" rows="3"></textarea></label>
      </fieldset>

      <fieldset><legend><span>4</span>Photo and proof of purchase</legend>
        <p class="help">One clear photo of the entered vehicle. The photo is resized on your phone before sending.</p>
        <div class="files">{photos}</div>
        <label class="file wide">Proof of purchase: bill of sale or receipt showing the vehicle and price<input type="file" name="proof_of_purchase" accept="image/*,application/pdf"></label>
        <label class="check"><input type="checkbox" name="owned_or_donated" value="Yes" id="ownedBox"><span>Already owned or donated (no bill of sale)</span></label>
        <label id="valueDetails" hidden>Proposed value and supporting details for rally committee approval<textarea name="value_details" rows="3"></textarea></label>
        <p class="warn" id="sizeWarn" hidden></p>
      </fieldset>

      <fieldset><legend><span>5</span>Captain acknowledgment</legend>
        <p class="ack">{e(c['acknowledgment'])}</p>
        <label class="check"><input type="checkbox" name="agree" value="Yes" required><span>I agree, on behalf of my team.</span></label>
        <div class="row2">{field('signature', 'Captain signature (type your full name)')}{field('signed_date', 'Date', 'date')}</div>
      </fieldset>

      <button class="btn" type="submit" id="regSubmit">{e(c['button'])}</button>
      <p class="warn" id="regError" role="alert" hidden></p>
      <p class="help keep" id="keep" hidden>Your answers are saved on this device until you send the form. Photos, your signature and the agreement aren't saved. <button type="button" class="link" id="wipe">Clear the form</button></p>
    </form>

  </div>
</section>
</main>'''

def team_cards(up, compact=False):
    comp = load('competitors').get('competitors') or []
    def card(i, t):
        img = f'<img src="{up}{a(t["photo"].lstrip("/"))}" alt="{a(t.get("team"))}: {a(t.get("vehicle"))}" width="1200" height="576" loading="lazy">' if t.get('photo') else ''
        crew = ''.join(f'<span>{e(n)}</span>' for n in t.get('crew') or [])
        stats = '' if compact else ''.join(f'<div><small>{e(x.get("label"))}</small><b>{e(x.get("value"))}</b></div>' for x in t.get('stats') or [])
        return f'''<article class="gcard" id="{a(slug(t.get('team') or ''))}">{img}<div class="b"><div class="no">TEAM {i:02d}</div><h3>{e(t.get('team'))}</h3><div class="car">{e(t.get('vehicle'))}</div>{'<div class="crew">' + crew + '</div>' if crew else ''}{'<div class="sg">' + stats + '</div>' if stats else ''}</div></article>'''
    n = len(comp) + 1
    free = f'''<a class="gcard free" href="{up}enter/"><div class="b"><div class="no">TEAM {n:02d}</div><h3>This spot is open.</h3><div class="car">Your car, your crew, your bad idea.</div><span class="btn">Enter a team</span></div></a>'''
    return f'<div class="gcards{" row" if compact else ""}">{"".join(card(i + 1, t) for i, t in enumerate(comp))}{free}</div>'

def competitors(c):
    return f'''<main id="main">
<section class="band" id="competitors">
  <div class="wrap">
    {page_top(c, f'<p class="lead">{e(c["intro"])}</p>' if c.get('intro') else '')}
    <div class="competitors has">{team_cards('../')}</div>
  </div>
</section>
</main>'''

def entry_thanks(c):
    return f'''<main id="main">
<section class="band uc" id="thanks">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <h1>{e(c['thanks_heading'])}</h1>
    <p class="mute" style="margin-top:20px">{e(c['thanks_text'])}</p>
    <p style="margin-top:28px;display:flex;flex-wrap:wrap;gap:12px"><a class="btn" href="../../misfire-1250.ics">Add it to your calendar</a><a class="btn ghost" href="../../car/">Check your gear</a><a class="btn ghost" href="../../">Back to home</a></p>
  </div>
</section>
</main>'''

def media(c):
    return f'''<main id="main">
<section class="band" id="media">
  <div class="wrap">
    {page_top(c)}
    <div class="fb">
      <div class="ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="#fff"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1z"/></svg></div>
      <div>
        <h3>{e(c['fb_title'])}</h3>
        <p>{e(c['fb_text'])}</p>
        <a class="btn" href="{a(c['fb_link'])}" target="_blank" rel="noopener">{e(c['fb_button'])}</a>
      </div>
    </div>
    {posts(c, '../')}
  </div>
</section>
</main>'''

def contact(c):
    # Netlify Forms picks this form up at deploy time; submissions show in Netlify under Forms.
    return f'''<main id="main">
<section class="band" id="contact">
  <div class="wrap">
    {page_top(c, f'<p class="lead">{e(c["intro"])}</p>' if c.get('intro') else '')}
    <form class="form" name="contact" method="POST" action="/contact/thanks/" data-netlify="true" netlify-honeypot="company">
      <input type="hidden" name="form-name" value="contact">
      <p class="hp"><label>Leave this empty <input name="company" tabindex="-1" autocomplete="off"></label></p>
      <label>Name<input name="name" autocomplete="name" required></label>
      <label>Email<input type="email" name="email" autocomplete="email" inputmode="email" required></label>
      <label>Phone (optional)<input type="tel" name="phone" autocomplete="tel" inputmode="tel"></label>
      <label>Message<textarea name="message" required></textarea></label>
      <button class="btn" type="submit">{e(c['button'])}</button>
    </form>
  </div>
</section>
</main>'''

def contact_thanks(c):
    return f'''<main id="main">
<section class="band uc" id="thanks">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <h1>{e(c['thanks_heading'])}</h1>
    <p class="mute" style="margin-top:20px">{e(c['thanks_text'])}</p>
    <p style="margin-top:28px"><a class="btn ghost" href="../../">Back to home</a></p>
  </div>
</section>
</main>'''

def slug(t):
    return re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')

def rules(c):
    jump = ''.join(f'<a href="#{slug(x["title"])}">{e(x["title"])}</a>' for x in c['sections'])
    secs = ''
    for x in c['sections']:
        sid = slug(x['title'])
        items = ''.join(f'<li id="{sid}-{i}"><b>{e(r["title"])}:</b> {inline(r["text"])}</li>' for i, r in enumerate(x.get('rules') or [], 1))
        secs += f'''
      <section id="{slug(x['title'])}"><h2>{e(x['title'])}</h2>{'<div class="intro">' + blocks(x['intro']) + '</div>' if x.get('intro') else ''}{'<ol>' + items + '</ol>' if items else ''}</section>'''
    return f'''<main id="main">
<section class="band" id="rules">
  <div class="wrap">
    {page_top(c, f'<p class="lead">{e(c["intro"])}</p>' if c.get('intro') else '')}
    <div class="rgrid">
    <div class="rbar"><label class="find"><span class="vh">Search the rules</span><input type="search" id="ruleQ" placeholder="Try tires, towing or ties" autocomplete="off"></label><nav class="jump" aria-label="Rule sections">{jump}</nav></div>
    <div>
    <p class="note" id="ruleN" role="status" hidden></p>
    <div class="rules">{secs}
    </div>
    </div>
    </div>
  </div>
</section>
</main>'''

BODY = {'home': home, 'about': about, 'route': route, 'scoring': scoring, 'schedule': schedule,
        'car': car, 'cost': cost, 'prize': prize, 'entry': entry, 'faq': faq, 'whatis': whatis, 'shop': shop,
        'media': media, 'contact': contact, 'legal': whatis, 'contact_thanks': contact_thanks, 'entry_thanks': entry_thanks, 'competitors': competitors, 'glovebox': glovebox, 'rules': rules, 'notfound': notfound}

def build(d, name):
    c = load({'contact_thanks': 'contact', 'entry_thanks': 'entry'}.get(name, name))
    up = upto(d)
    title = {'contact_thanks': 'Message sent · Misfire 1250', 'entry_thanks': 'Registration received · Misfire 1250'}.get(name, c['page_title'])
    page = (head(d, title, c['page_description']) + '\n' + nav(d) + '\n\n' + BODY[name](c)
            + '\n\n' + footer(d) + f'\n<script src="{up}assets/site.js"></script>\n</body>\n</html>\n')
    os.makedirs(os.path.join(OUT, d), exist_ok=True)
    with open(os.path.join(OUT, d, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(page)
    print('built', d or 'home')

def build_404():
    # Netlify serves /404.html for any missing address, at any depth, so every
    # link on it must start at the site root instead of being relative.
    c = load('notfound')
    page = (head('', c['page_title'], c['page_description']) + '\n' + nav('') + '\n\n' + notfound(c)
            + '\n\n' + footer('') + '\n<script src="assets/site.js"></script>\n</body>\n</html>\n')
    page = page.replace('<meta property="og:url" content="https://mf1250.com/">\n', '').replace('<link rel="canonical" href="https://mf1250.com/">\n', '')
    page = re.sub(r'\n<script type="application/ld\+json">.*?</script>', '', page)
    page = page.replace('initial-scale=1">\n', 'initial-scale=1">\n<meta name="robots" content="noindex">\n', 1)
    page = re.sub(r'\n<meta name="claude:search"[^>]*>', '', page)
    page = page.replace(' aria-current="page"', '').replace('<body class="home">', '<body class="sub">', 1)
    page = re.sub(r'(href|src)="(?!https?:|/|#|mailto:|tel:)([^"]*)"',
                  lambda m: f'{m[1]}="/{"" if m[2] == "./" else m[2]}"', page)
    with open(os.path.join(OUT, '404.html'), 'w', encoding='utf-8') as f:
        f.write(page)
    print('built 404')

OFFLINE = ['', 'glovebox', 'rules', 'car', 'car-cost', 'route', 'scoring', 'what-is-the-mf1250']

def write(path, text):
    with open(os.path.join(OUT, path), 'w', encoding='utf-8') as f:
        f.write(text)

def extras():
    """Search engine files, the calendar file, the phone icon settings and the offline copy."""
    write('robots.txt', f'User-agent: *\nDisallow: /admin/\nSitemap: {BASE}sitemap.xml\n')
    urls = [d for d, _, _ in PAGES] + ['planner']
    write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
          + ''.join(f'<url><loc>{BASE}{d + "/" if d else ""}</loc></url>' for d in urls) + '</urlset>\n')
    write('misfire-1250.ics', '\r\n'.join([
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Misfire 1250//mf1250.com//EN', 'BEGIN:VEVENT', 'UID:misfire-1250-2027@mf1250.com',
        'DTSTAMP:20261229T000000Z', 'SEQUENCE:1', 'DTSTART;VALUE=DATE:20270527', 'DTEND;VALUE=DATE:20270601', 'SUMMARY:Misfire 1250',
        'LOCATION:Bozeman\\, Montana', 'DESCRIPTION:Stages Thursday to Sunday. Monday is for recovery.\\nhttps://mf1250.com/glovebox/',
        'URL:https://mf1250.com/', 'END:VEVENT', 'END:VCALENDAR', '']))
    write('manifest.webmanifest', json.dumps({
        'name': 'Misfire 1250', 'short_name': 'MF1250', 'start_url': './', 'display': 'standalone', 'background_color': '#12110f', 'theme_color': '#12110f',
        'icons': [{'src': f'assets/icon-{n}.png', 'sizes': f'{n}x{n}', 'type': 'image/png'} for n in (192, 512)]}))
    checklist_pdf()
    keep = [d + '/' if d else './' for d in OFFLINE] + ['assets/' + f for f in (
        'site.css', 'site.js', 'logo.webp', 'montana-relief.webp', 'hero.webp', 'bridger-lines.svg', 'bridger-terrain.webp',
        'icon-32.png', os.path.basename(CHECKLIST), 'fonts/archivo-roman.woff2', 'fonts/archivo-italic.woff2')]
    h = hashlib.sha1()
    for k in keep:
        p = os.path.join(OUT, k)
        h.update(open(os.path.join(p, 'index.html') if k.endswith('/') else p, 'rb').read())
    with open(os.path.join(HERE, 'static', 'sw.js'), encoding='utf-8') as f:
        write('sw.js', f.read().replace('__VERSION__', h.hexdigest()[:10]).replace('__KEEP__', json.dumps(keep)))
    print('built extras')

def main():
    if os.path.exists(OUT):
        shutil.rmtree(OUT)
    shutil.copytree(os.path.join(HERE, 'static'), OUT)
    for d, _, name in PAGES:
        build(d, name)
    for d, name in HIDDEN:
        build(d, name)
    build_404()
    extras()

if __name__ == '__main__':
    main()
