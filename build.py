# Builds the Misfire 1250 website into _site/.
#
# Words on each page come from the files in content/ (edited at mf1250.com/admin
# or directly on GitHub). Layout and styling live here and in static/assets/.
# static/ is copied as-is, so the Map/Event Plan (static/planner/) is untouched.
#
# Run locally with:  python3 build.py
import html, json, os, shutil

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

# (folder, nav label, content file). The nav order and labels are set here.
PAGES = [
    ('', 'Home', 'home'),
    ('about', 'About', 'about'),
    ('route', 'Route', 'route'),
    ('planner', 'Map/Event Plan', None),
    ('scoring', 'Scoring', 'scoring'),
    ('schedule', 'Schedule', 'schedule'),
    ('car', 'The car', 'car'),
    ('prize', 'Prize', 'prize'),
    ('enter', 'Entry', 'entry'),
    ('faq', 'FAQ', 'faq'),
]

def rel(frm, to):
    up = '' if frm == '' else '../'
    return up + (to + '/' if to else '')

def nav(cur):
    up = '' if cur == '' else '../'
    items = ''.join(
        f'<li><a href="{rel(cur, d) or "./"}"{" aria-current=\"page\"" if d == cur else ""}>{e(lab)}</a></li>'
        for d, lab, _ in PAGES)
    return f'''<nav class="nav" id="nav">
  <a href="{up or './'}" aria-label="Misfire 1250 home"><img class="logo" src="{up}assets/logo.webp" alt="Misfire 1250"></a>
  <span class="date">{e(SITE['nav_date'])}</span>
  <ul class="pages" id="pages">{items}</ul>
</nav>'''

def footer(cur):
    up = '' if cur == '' else '../'
    return f'''<footer class="band">
  <div class="wrap">
    <div class="closing"><h2>{e(SITE['footer_closing'])}</h2>
      <p class="mute" style="margin-top:24px">{e(SITE['footer_date'])}</p></div>
    <div class="foot" style="margin-top:72px">
      <div><p>{e(SITE['footer_credits'])}</p>
      <p>{e(SITE['footer_notice'])}</p></div>
      <img src="{up}assets/logo.webp" alt="Misfire 1250" loading="lazy">
    </div>
  </div>
</footer>'''

def head(d, title, desc):
    up = '' if d == '' else '../'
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

def entry(c):
    uc = c.get('under_construction')
    tape = '\n    <span class="tape">Under construction</span>' if uc else ''
    return f'''<main>
<section class="band{' uc' if uc else ''}" id="enter">
  <div class="wrap">{tape}
    <div class="kicker">{e(c['label'])}</div>
    <h2>{e(c['heading'])}</h2>
    <p class="mute" style="margin-top:20px">{e(c['text'])}</p>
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

BODY = {'home': home, 'about': about, 'route': route, 'scoring': scoring, 'schedule': schedule,
        'car': car, 'prize': prize, 'entry': entry, 'faq': faq}

def main():
    if os.path.exists(OUT):
        shutil.rmtree(OUT)
    shutil.copytree(os.path.join(HERE, 'static'), OUT)
    for d, _, name in PAGES:
        if name is None:
            continue
        c = load(name)
        up = '' if d == '' else '../'
        page = (head(d, c['page_title'], c['page_description']) + '\n' + nav(d) + '\n\n' + BODY[name](c)
                + '\n\n' + footer(d) + f'\n<script src="{up}assets/site.js"></script>\n</body>\n</html>\n')
        os.makedirs(os.path.join(OUT, d), exist_ok=True)
        with open(os.path.join(OUT, d, 'index.html'), 'w', encoding='utf-8') as f:
            f.write(page)
        print('built', d or 'home')

if __name__ == '__main__':
    main()
