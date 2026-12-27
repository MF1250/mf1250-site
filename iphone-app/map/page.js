/* The map itself. It runs inside a web view so it can use the Map/Event Plan's exact look
   (static/live/map-style.js). The app sends it what to draw; it sends back taps and asks the app for
   saved map pieces, so the map works with no signal. */
(() => {
  'use strict';
  const LOOK = window.MF1250_MAP;
  const tell = (m) => {
    const s = JSON.stringify(m);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(s);
    else parent.postMessage(s, '*');
  };
  const EMPTY = { type: 'FeatureCollection', features: [] };

  /* ---------- map pieces: saved on the phone first, then the internet ---------- */
  const asked = new Map();
  let n = 0;
  const saved = (key) => new Promise((done) => { const id = ++n; asked.set(id, done); tell({ type: 'piece', id, key }); });
  const bytes = (b64) => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  const unzip = async (u) => (u[0] === 0x1f && u[1] === 0x8b
    ? new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : u.buffer);
  let template = null;
  async function online(key) {
    const [kind, a, b, c] = key.split('/');
    let url;
    if (kind === 'omt') {
      template ??= fetch('https://tiles.openfreemap.org/planet').then((r) => r.json()).then((d) => d.tiles[0]).catch((e) => { template = null; throw e; });
      url = (await template).replace('{z}', a).replace('{x}', b).replace('{y}', c);
    } else if (kind === 'dem') url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${a}/${b}/${c}.png`;
    else url = `https://tiles.openfreemap.org/fonts/${a}/${b}.pbf`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${r.status}`);
    return r.arrayBuffer();
  }
  maplibregl.addProtocol('mf', async ({ url }) => {
    const key = decodeURIComponent(url.slice(5));
    const b64 = await saved(key);
    return { data: b64 ? await unzip(bytes(b64)) : await online(key) };
  });

  /* ---------- the map ---------- */
  const style = LOOK.style(maplibregl);
  style.glyphs = 'mf://font/{fontstack}/{range}';
  style.sources.omt = { type: 'vector', tiles: ['mf://omt/{z}/{x}/{y}'], minzoom: 0, maxzoom: 14, attribution: '© OpenStreetMap · OpenFreeMap' };
  style.sources.dem = { ...style.sources.dem, tiles: ['mf://dem/{z}/{x}/{y}'] };
  style.sources.trails = { type: 'geojson', data: EMPTY };
  style.sources.mine = { type: 'geojson', data: EMPTY };
  const round = { 'line-cap': 'round', 'line-join': 'round' };
  const side = ['get', 'side'], on = ['get', 'on'], dim = ['get', 'dim'];
  style.layers.push(
    { id: 'trail-case', type: 'line', source: 'trails', layout: round, paint: { 'line-color': '#fff', 'line-offset': side, 'line-width': ['case', on, 9, 6], 'line-opacity': ['case', dim, .15, .9] } },
    { id: 'trail', type: 'line', source: 'trails', layout: round, paint: { 'line-color': ['get', 'color'], 'line-offset': side, 'line-width': ['case', on, 5.5, 3.5], 'line-opacity': ['case', dim, .25, 1] } },
    { id: 'mine-case', type: 'line', source: 'mine', layout: round, paint: { 'line-color': '#fff', 'line-width': 10, 'line-opacity': ['case', dim, .3, 1] } },
    { id: 'mine', type: 'line', source: 'mine', layout: round, paint: { 'line-color': '#1257c9', 'line-width': 6, 'line-opacity': ['case', dim, .4, 1] } },
  );
  const map = new maplibregl.Map({
    container: 'map', style, bounds: [[-116.05, 44.36], [-110.6, 48.3]], maxBounds: [[-118.6, 43.2], [-101.5, 50.2]],
    minZoom: 4.5, maxZoom: 17, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false,
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new maplibregl.AttributionControl({ compact: true }), 'top-right');
  // The credits start folded behind the (i), or they cover the notes at the top.
  const credits = document.querySelector('.maplibregl-ctrl-attrib');
  const fold = new MutationObserver(() => { if (credits.classList.contains('maplibregl-compact-show')) credits.classList.remove('maplibregl-compact-show'); });
  fold.observe(credits, { attributeFilter: ['class'] });
  credits.addEventListener('pointerdown', () => fold.disconnect(), { capture: true, once: true });
  const shutCredits = () => document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');

  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const markers = new Map();
  let state = null, ready = false, me = null, tapped = false;
  const pad = () => ({ top: 74, right: 64, bottom: (state?.bottom ?? 90) + 24, left: 34 });

  function pin(id, ll, make, press, opt = {}) {
    let m = markers.get(id);
    if (!m) {
      const node = make();
      node.addEventListener('click', (e) => { e.stopPropagation(); tapped = true; press(); });
      m = new maplibregl.Marker({ element: node, ...opt }).setLngLat(ll).addTo(map);
      markers.set(id, m);
    }
    m.setLngLat(ll);
    m.keep = true;
    return m.getElement();
  }

  function draw() {
    if (!state || !ready) return;
    const { teams, places, mine, day, picked, here } = state;
    const line = (segs) => ({ type: 'MultiLineString', coordinates: segs.filter((s) => s.length > 1) });
    map.getSource('trails').setData({ type: 'FeatureCollection', features: teams.filter((t) => t.trail.length && !t.mine).map((t) => ({
      type: 'Feature', geometry: line(t.trail),
      properties: { color: t.color, side: ((t.no * 3) % 5 - 2) * 1.8, on: picked?.team === t.no, dim: !!picked?.team && picked.team !== t.no },
    })) });
    map.getSource('mine').setData(mine.length ? { type: 'Feature', geometry: line(mine), properties: { dim: !!picked?.team && !teams.some((t) => t.mine && t.no === picked.team) } } : EMPTY);
    map.getSource('wpl').setData({ type: 'FeatureCollection', features: places.filter((w) => w.kind !== 'hq').map((w) => ({ type: 'Feature', properties: { name: w.name }, geometry: { type: 'Point', coordinates: w.ll } })) });

    markers.forEach((m) => { m.keep = false; });
    for (const w of places) {
      const node = w.kind === 'hq'
        ? pin('hq', w.ll, () => el('button', { className: 'hq', textContent: 'HQ' }), () => tell({ type: 'place', code: w.code }))
        : pin(w.code, w.ll, () => el('button', { className: 'place', innerHTML: LOOK.badge(w, 34) }), () => tell({ type: 'place', code: w.code }));
      node.setAttribute('aria-label', w.name);
      node.classList.toggle('off', !!day && !!w.day && w.day !== day && !(w.kind === 'hideout' && w.day === day - 1));
      node.classList.toggle('on', picked?.place === w.code);
    }
    for (const t of teams) {
      if (!t.at) continue;
      const node = pin(`t${t.no}`, t.at, () => el('button', { className: 'team' }), () => tell({ type: 'team', no: t.no }));
      node.textContent = t.no;
      node.style.setProperty('--c', t.color);
      node.setAttribute('aria-label', `${t.name}${t.down ? ', broken down' : ''}`);
      node.classList.toggle('late', !!t.late); node.classList.toggle('down', !!t.down); node.classList.toggle('on', picked?.team === t.no);
    }
    markers.forEach((m, id) => { if (!m.keep) { m.remove(); markers.delete(id); } });
    if (here) {
      me ??= new maplibregl.Marker({ element: el('div', { className: 'me' }) }).setLngLat(here).addTo(map);
      me.setLngLat(here);
    } else { me?.remove(); me = null; }
  }

  function fit(points, animate = true) {
    if (!points.length) return;
    const b = new maplibregl.LngLatBounds();
    points.forEach((p) => b.extend(p));
    map.fitBounds(b, { padding: pad(), maxZoom: 11.5, duration: animate ? 600 : 0 });
  }

  const hear = {
    set(m) { state = m.state; draw(); },
    fit(m) { fit(m.points, m.animate); },
    go(m) { map.easeTo({ center: m.ll, zoom: Math.max(map.getZoom(), m.zoom ?? 10), padding: { ...pad(), left: 0, right: 0, top: 0 }, duration: 600 }); },
    zoom(m) { map.easeTo({ zoom: map.getZoom() + m.by, duration: 250 }); },
    piece(m) { asked.get(m.id)?.(m.data); asked.delete(m.id); },
  };
  window.fromApp = (m) => hear[m.type]?.(m);
  window.addEventListener('message', (e) => { if (e.source === parent && typeof e.data === 'string') window.fromApp(JSON.parse(e.data)); });
  map.on('click', () => { if (tapped) { tapped = false; return; } shutCredits(); tell({ type: 'ground' }); });
  map.on('dragstart', () => { shutCredits(); tell({ type: 'moved' }); });
  /* style.load, not load: teams must still show when map pieces can't be reached */
  map.on('style.load', () => { ready = true; shutCredits(); draw(); tell({ type: 'ready' }); });
  map.once('idle', () => { shutCredits(); tell({ type: 'drawn' }); });
  map.on('error', () => { /* a missing piece with no signal is normal: the map stretches the one above it */ });
})();
