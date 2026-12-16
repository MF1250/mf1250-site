# Builds the Misfire 1250 website into _site/.
#
# Words on each page come from the files in content/ (edited at mf1250.com/admin
# or directly on GitHub). Layout and styling live here and in static/assets/.
# static/ is copied as-is, so the Map/Event Plan (static/planner/) is untouched.
#
# Run locally with:  python3 build.py
import html, json, os, re, shutil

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

# (folder, nav label, content file). The nav order and labels are set here.
PAGES = [
    ('', 'Home', 'home'),
    ('what-is-the-mf1250', 'What is the MF1250?', 'whatis'),
    ('shop', 'Shop', 'shop'),
    ('route', 'Route', 'route'),
    ('scoring', 'Scoring Calculator', 'scoring'),
    ('rules', 'Rules and Regulations', 'rules'),
    ('enter', 'Enter a Team', 'entry'),
    ('competitors', 'Current Competitors', 'competitors'),
    ('media', 'Media/Updates', 'media'),
    ('contact', 'Contact', 'contact'),
    ('legal', 'Legal', 'legal'),
]
# Built but not in the nav. The old pages stay reachable by their address until
# Hall decides to remove them. planner/ is the Map/Event Plan (static, linked from Route).
HIDDEN = [
    ('contact/thanks', 'contact_thanks'),
    ('enter/thanks', 'entry_thanks'),
    ('about', 'about'),
    ('schedule', 'schedule'),
    ('car', 'car'),
    ('prize', 'prize'),
    ('faq', 'faq'),
]

def upto(d):
    return '../' * (d.count('/') + 1) if d else ''

def rel(frm, to):
    return upto(frm) + (to + '/' if to else '')

def nav(cur):
    up = upto(cur)
    items = ''.join(
        f'<li><a href="{rel(cur, d) or "./"}"{" aria-current=\"page\"" if d == cur else ""}>{e(lab)}</a></li>'
        for d, lab, _ in PAGES)
    return f'''<nav class="nav" id="nav">
  <a href="{up or './'}" aria-label="Misfire 1250 home"><img class="logo" src="{up}assets/logo.webp" alt="Misfire 1250"></a>
  <span class="date">{e(SITE['nav_date'])}</span>
  <a class="btn mapbtn" href="{up}planner/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/></svg><span class="long">Map/Event Plan</span><span class="short">Map</span></a>
  <button class="menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-controls="pages"><i aria-hidden="true"></i>Menu</button>
  <ul class="pages" id="pages">{items}</ul>
</nav>'''

def footer(cur):
    up = upto(cur)
    return f'''<footer class="band">
  <div class="wrap foot">
    <div>
      <p class="closing">{e(SITE['footer_closing'])}</p>
      <p>{e(SITE['footer_date'])}</p>
      <p>{e(SITE['footer_credits'])}</p>
      <p>{e(SITE['footer_notice'])}</p>
    </div>
    <img src="{up}assets/logo.webp" alt="Misfire 1250" loading="lazy">
  </div>
</footer>'''

def head(d, title, desc):
    up = upto(d)
    search = '' if d else '\n<meta name="claude:search" content="Event website for the Misfire 1250, a four-day budget-car road rally in Montana scored on points, not speed. Separate pages for about, route, Map/Event Plan, scoring calculator, schedule, the car and gear, prize, entry and FAQ, reached from one row of navigation buttons. Cinematic, dark, luxury-brand style with large type and a dusty desert poster hero.">'
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>{search}
<meta name="description" content="{a(desc)}">
<meta property="og:title" content="{a(SITE['share_title'])}">
<meta property="og:description" content="{a(SITE['share_text'])}">
<meta property="og:image" content="https://mf1250.com/assets/og.jpg">
<meta property="og:url" content="https://mf1250.com/{d + '/' if d else ''}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="32x32" href="{up}assets/icon-32.png">
<link rel="apple-touch-icon" href="{up}assets/icon-180.png">
<meta name="theme-color" content="#12110f">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:ital,wdth,wght@0,62..125,200..900;1,62..125,200..900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{up}assets/site.css">
</head>
<body class="{'home' if d == '' else 'sub'}">
'''

# ---------- page bodies ----------

def home(c):
    figs = ''.join(
        f'\n      <div><span class="num">{"<small>" + e(f["prefix"]) + "</small>" if f.get("prefix") else ""}{e(f["number"])}</span><span>{e(f["caption"])}</span></div>'
        for f in c['figures'])
    return f'''<header class="hero" id="top">
  <img class="bg" id="heroImg" src="assets/hero.webp" alt="Three old trucks and a yellow wagon airborne over red dirt in a cloud of dust">
  <div class="veil"></div>
  <div class="copy" id="heroCopy">
    <h1>{e(c['hero_headline'])} <span class="s2">{e(c['hero_second_line'])}</span></h1>
    <div class="meta"><strong>{e(c['hero_date'])}</strong></div>
  </div>
  <a class="cue" href="#concept">Scroll<i></i></a>
</header>

<main>
<section class="band" id="concept">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <p class="statement">{e(c['statement'])} <em>{e(c['statement_highlight'])}</em></p>
    <div class="figs">{figs}
    </div>
  </div>
</section>
</main>'''

def about(c):
    return f'''<main>
<section class="band" id="about">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <h2>{e(c['heading'])}</h2>
    <div class="about">
      <p>{e(c['paragraph_1'])}</p>
      <p class="mute">{e(c['paragraph_2'])}</p>
    </div>
  </div>
</section>
</main>'''

def route(c):
    return f'''<main>
<section class="band" id="route" style="background:var(--night2)">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <h2>{e(c['heading'])}</h2>
    <div class="tool">
      <p><b>{e(c['tool_title'])}</b>{e(c['tool_text'])}</p>
      <a class="btn" href="../planner/">{e(c['tool_button'])}</a>
    </div>
    <p class="mute" style="margin-top:28px">{e(c['paragraph'])}</p>
    <div class="vmap"><svg id="vmap" role="img" aria-label="Sketch map of western Montana showing the general shape of the four-day loop from the start near Bozeman and back"></svg></div>
    <p class="note">{e(c['map_note'])}</p>
  </div>
</section>
</main>'''

def scoring_detail(c):
    if not c.get('sections') and not c.get('tips'):
        return ''
    secs = ''.join(f'''
      <section><h3>{e(x['heading'])}</h3><div class="body">{blocks(x['text'])}</div></section>''' for x in c.get('sections') or [])
    tips = ''
    if c.get('tips'):
        lis = ''.join(f'<li>{inline(t)}</li>' for t in c['tips'])
        tips = f'''
      <section><h3>{e(c.get('tips_heading') or '')}</h3><div class="body"><ul class="bul">{lis}</ul></div></section>'''
    return f'''    <div class="detail">
    <h2>{e(c.get('detail_heading') or '')}</h2>
    <div class="prose">{secs}{tips}
    </div>
    </div>'''

def scoring(c):
    rows = ''.join(
        f'\n        <tr><td>{e(r["category"])}</td><td class="r">{e(r["four_wd"])}</td><td class="r">{e(r["two_wd"])}</td><td>{e(r["how"])}</td></tr>'
        for r in c['table'])
    # The calculator's numbers are set in static/assets/site.js, not here.
    return f'''<main>
<section class="band" id="scoring">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <h2>{e(c['heading'])}</h2>
    <p class="mute" style="margin-top:20px">{e(c['intro'])}</p>
    <div class="calc">
      <div class="ctl">
        <div><span class="lbl">Drivetrain</span>
          <div class="seg" role="group" aria-label="Drivetrain"><button id="d4" aria-pressed="true">4WD / AWD</button><button id="d2" aria-pressed="false">2WD</button></div></div>
        <div class="rng"><label for="paved">Paved miles <output id="pavedO"></output></label><input type="range" id="paved" min="0" max="300" step="5" value="90"></div>
        <div class="rng"><label for="dirt">Dirt and gravel miles <output id="dirtO"></output></label><input type="range" id="dirt" min="0" max="300" step="5" value="160"></div>
        <div><span class="lbl">Optional waypoints reached</span>
          <div class="chips" id="wps"><button class="chip" data-v="100" aria-pressed="true">Easy · 100</button><button class="chip" data-v="200" aria-pressed="true">Medium · 200</button><button class="chip" data-v="300" aria-pressed="false">Hard · 300</button></div></div>
        <div><span class="lbl">Stage</span>
          <div class="chips"><button class="chip" id="done" aria-pressed="true">Reached camp · 500</button></div></div>
      </div>
      <div class="result" aria-live="polite">
        <div class="kicker" style="color:var(--dust)">One stage</div>
        <span class="big num" id="total">0</span>
        <div class="sub" id="capnote">points</div>
        <div class="bar" id="bar"></div>
        <div class="rows" id="rows"></div>
        <div class="event"><span class="mute" style="font-size:15px">Four stages like this</span><span class="num" id="four">0</span></div>
      </div>
    </div>

    <div class="scroll">
    <table class="tbl">
      <thead><tr><th>Category</th><th class="r">4WD / AWD</th><th class="r">2WD</th><th>How it works</th></tr></thead>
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
    return f'''<main>
<section class="band" id="schedule">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <h2>{e(c['heading'])}</h2>
    <ol class="sched" id="sched">{days}</ol>
    <p class="note">{e(c['note'])}</p>
  </div>
</section>
</main>'''

def car(c):
    ledger = ''.join(
        f'\n        <div class="{"y" if r.get("counts") else "n"}"><span>{e(r["item"])}</span><span>{e(r["status"])}</span></div>'
        for r in c['budget'])
    gear = ''.join(f'<li>{e(g)}</li>' for g in c['gear'])
    return f'''<main>
<section class="band" id="car">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <h2>{e(c['heading'])}</h2>
    <div class="two">
      <div>
        <p>{e(c['paragraph_1'])}</p>
        <p class="mute">{e(c['paragraph_2'])}</p>
      </div>
      <div class="ledger">{ledger}
      </div>
    </div>
    <h3 style="font-size:28px;font-weight:400;margin-top:80px">{e(c['gear_heading'])}</h3>
    <ul class="gearlist" id="gear">{gear}</ul>
  </div>
</section>
</main>'''

def prize(c):
    facts = ''.join(f'\n        <li><b>{e(f["lead"])}</b> {e(f["text"])}</li>' for f in c['facts'])
    # The pot slider multiplies by $200; that number is in static/assets/site.js.
    return f'''<main>
<section class="band" id="prize">
  <div class="wrap entry">
    <img src="../assets/poster.webp" alt="Misfire 1250 poster: May 12–16 2027, $1250 budget, 1250 miles" loading="lazy">
    <div>
      <div class="kicker">{e(c['label'])}</div>
      <h2>{e(c['heading'])}</h2>
      <p class="mute" style="margin-top:20px">{e(c['intro'])}</p>
      <div class="pot">
        <div class="row"><label for="teams" style="font-weight:600">If <output id="teamsO"></output> teams enter</label><span class="num" id="potV"></span></div>
        <input type="range" id="teams" min="5" max="60" value="20">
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
    return f'''<main>
<section class="band" id="faq">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <h2>{e(c['heading'])}</h2>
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
      </div>'''

def page_top(c, extra=''):
    return f'''<div class="kicker">{e(c['label'])}</div>
    <h2>{e(c['heading'])}</h2>{extra}'''

def whatis(c):
    secs = ''.join(
        f'''
      <section><h3>{e(x['heading'])}</h3><div class="body">{blocks(x['text'])}{POT if x.get('show_prize_calculator') else ''}</div></section>'''
        for x in c['sections'])
    return f'''<main>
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
    return f'''<main>
<section class="band{' uc' if uc else ''}" id="{sid}">
  <div class="wrap">{tape}
    <div class="kicker">{e(c['label'])}</div>
    <h2>{e(c['heading'])}</h2>
    <p class="mute" style="margin-top:20px">{e(c['text'])}</p>{btn}
  </div>
</section>
</main>'''

def shop(c):
    return construction(c, 'shop')

def notfound(c):
    return f'''<main>
<section class="band uc" id="notfound">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <h2>{e(c['heading'])}</h2>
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
        f'<label class="file">{e(lab)}<input type="file" name="{n}" accept="image/*"{" required" if req else ""}></label>'
        for n, lab, req in [('vehicle_photo', 'Vehicle photo', True)])
    return f'''<main>
<section class="band" id="enter">
  <div class="wrap">
    {page_top(c, f'<p class="lead">{e(c["intro"])}</p>')}
    <div class="flag fee"><p>{inline(c['fee_note'])}</p></div>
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
            <label><input type="radio" name="drivetrain" value="2WD" required><span>2WD</span></label>
            <label><input type="radio" name="drivetrain" value="4WD"><span>4WD</span></label>
            <label><input type="radio" name="drivetrain" value="AWD"><span>AWD</span></label>
          </div></div>
        <div class="row2">{field('purchase_price', 'Purchase price or proposed value ($)', 'number', extra=' min="0" step="1" inputmode="numeric"')}{field('parts_cost', 'Counted parts, modifications and paid labor ($)', 'number', extra=' min="0" step="1" inputmode="numeric"')}</div>
        <div class="total"><label>Total counted build cost ($1,250 max)<input type="text" name="total_cost" id="totalCost" readonly tabindex="-1" value="$0"></label><p class="warn" id="overBudget" hidden>That's over the $1,250 limit.</p></div>
        <label>Requested safety-repair exemptions or drivetrain approvals (if any)<textarea name="exemptions" rows="3"></textarea></label>
      </fieldset>

      <fieldset><legend><span>4</span>Photo and proof of purchase</legend>
        <p class="help">One clear photo of the entered vehicle. The photo is resized on your phone before sending.</p>
        <div class="files">{photos}</div>
        <label class="file wide">Proof of purchase: bill of sale or receipt showing the vehicle and price<input type="file" name="proof_of_purchase" accept="image/*,application/pdf"></label>
        <label class="check"><input type="checkbox" name="owned_or_donated" value="Yes" id="ownedBox"><span>Already owned or donated (no bill of sale)</span></label>
        <label id="valueDetails" hidden>Proposed value and supporting details for committee approval<textarea name="value_details" rows="3"></textarea></label>
        <p class="warn" id="sizeWarn" hidden></p>
      </fieldset>

      <fieldset><legend><span>5</span>Captain acknowledgment</legend>
        <p class="ack">{e(c['acknowledgment'])}</p>
        <label class="check"><input type="checkbox" name="agree" value="Yes" required><span>I agree, on behalf of my team.</span></label>
        <div class="row2">{field('signature', 'Captain signature (type your full name)')}{field('signed_date', 'Date', 'date')}</div>
      </fieldset>

      <button class="btn" type="submit" id="regSubmit">{e(c['button'])}</button>
      <p class="warn" id="regError" hidden></p>
    </form>

  </div>
</section>
</main>'''

def competitors(c):
    comp = c.get('competitors') or []
    def card(i, t):
        img = f'<img src="{a(t["photo"])}" alt="{a(t.get("team"))}: {a(t.get("vehicle"))}" loading="lazy">' if t.get('photo') else ''
        crew = ''.join(f'<span>{e(n)}</span>' for n in t.get('crew') or [])
        stats = ''.join(f'<div><small>{e(x.get("label"))}</small><b>{e(x.get("value"))}</b></div>' for x in t.get('stats') or [])
        return f'''<article class="gcard">{img}<div class="b"><div class="no">TEAM {i:02d}</div><h3>{e(t.get('team'))}</h3><div class="car">{e(t.get('vehicle'))}</div>{'<div class="crew">' + crew + '</div>' if crew else ''}{'<div class="sg">' + stats + '</div>' if stats else ''}</div></article>'''
    body = f'<div class="gcards">{"".join(card(i + 1, t) for i, t in enumerate(comp))}</div>' if comp else f'<p class="mute">{e(c.get("empty_text"))}</p>'
    return f'''<main>
<section class="band" id="competitors">
  <div class="wrap">
    {page_top(c, f'<p class="lead">{e(c["intro"])}</p>' if c.get('intro') else '')}
    <div class="competitors{" has" if comp else ""}">{body}</div>
    <p style="margin-top:36px"><a class="btn" href="../enter/">Enter a team</a></p>
  </div>
</section>
</main>'''

def entry_thanks(c):
    return f'''<main>
<section class="band uc" id="thanks">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <h2>{e(c['thanks_heading'])}</h2>
    <p class="mute" style="margin-top:20px">{e(c['thanks_text'])}</p>
    <p style="margin-top:28px"><a class="btn ghost" href="../../">Back to home</a></p>
  </div>
</section>
</main>'''

def media(c):
    return f'''<main>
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
  </div>
</section>
</main>'''

def contact(c):
    # Netlify Forms picks this form up at deploy time; submissions show in Netlify under Forms.
    return f'''<main>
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
    return f'''<main>
<section class="band uc" id="thanks">
  <div class="wrap">
    <div class="kicker">{e(c['label'])}</div>
    <h2>{e(c['thanks_heading'])}</h2>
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
        items = ''.join(f'<li><b>{e(r["title"])}:</b> {inline(r["text"])}</li>' for r in x.get('rules') or [])
        secs += f'''
      <section id="{slug(x['title'])}"><h3>{e(x['title'])}</h3>{'<div class="intro">' + blocks(x['intro']) + '</div>' if x.get('intro') else ''}{'<ol>' + items + '</ol>' if items else ''}</section>'''
    return f'''<main>
<section class="band" id="rules">
  <div class="wrap">
    {page_top(c, f'<p class="lead">{e(c["intro"])}</p>' if c.get('intro') else '')}
    <div class="pdf">
      <p><b>{e(c['pdf_title'])}</b>{e(c['pdf_text'])}</p>
      <a class="btn" href="{a(c['pdf_file'])}" download>{e(c['pdf_button'])}</a>
    </div>
    <nav class="jump" aria-label="Rule sections">{jump}</nav>
    <div class="rules">{secs}
    </div>
  </div>
</section>
</main>'''

BODY = {'home': home, 'about': about, 'route': route, 'scoring': scoring, 'schedule': schedule,
        'car': car, 'prize': prize, 'entry': entry, 'faq': faq, 'whatis': whatis, 'shop': shop,
        'media': media, 'contact': contact, 'legal': whatis, 'contact_thanks': contact_thanks, 'entry_thanks': entry_thanks, 'competitors': competitors, 'rules': rules, 'notfound': notfound}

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
    page = page.replace('<meta property="og:url" content="https://mf1250.com/">\n', '')
    page = page.replace('initial-scale=1">\n', 'initial-scale=1">\n<meta name="robots" content="noindex">\n', 1)
    page = re.sub(r'\n<meta name="claude:search"[^>]*>', '', page)
    page = page.replace(' aria-current="page"', '').replace('<body class="home">', '<body class="sub">', 1)
    page = re.sub(r'(href|src)="(?!https?:|/|#|mailto:|tel:)([^"]*)"',
                  lambda m: f'{m[1]}="/{"" if m[2] == "./" else m[2]}"', page)
    with open(os.path.join(OUT, '404.html'), 'w', encoding='utf-8') as f:
        f.write(page)
    print('built 404')

def main():
    if os.path.exists(OUT):
        shutil.rmtree(OUT)
    shutil.copytree(os.path.join(HERE, 'static'), OUT)
    for d, _, name in PAGES:
        build(d, name)
    for d, name in HIDDEN:
        build(d, name)
    build_404()

if __name__ == '__main__':
    main()
