import { scenes } from './scenes.js';
import { sims } from './sims.js';
import { faults, cards } from './play-data.js';
import { SHOP, DAYS, newGame, buy, play, runDay } from './core.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('sdm-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('sdm-' + k, JSON.stringify(v)); } catch { /* private mode: carry on without saving */ } } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';
const S = (t, a = {}, ...k) => { const e = document.createElementNS(NS, t); for (const i in a) e.setAttribute(i, a[i]); e.append(...k); return e; };
const H = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };

// ---------- theme ----------
$('#theme').onclick = () => { const d = document.documentElement, dark = d.dataset.theme ? d.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; d.dataset.theme = dark ? 'light' : 'dark'; try { localStorage.setItem('sdm-theme', d.dataset.theme); } catch { /* not saved */ } };

// ---------- progress ----------
const done = new Set(store.get('done', []));
for (const a of $$('[data-slug]')) if (done.has(a.dataset.slug)) a.classList.add('visited');
const db = $('#done');
if (db) { const show = () => { const y = done.has(db.dataset.slug); db.textContent = y ? '✓ Station visited' : 'Mark station as visited'; db.setAttribute('aria-pressed', y); }; db.onclick = () => { done.has(db.dataset.slug) ? done.delete(db.dataset.slug) : done.add(db.dataset.slug); store.set('done', [...done]); show(); }; show(); }
if ($('.map')) {
  const stops = $$('.stop'), n = stops.filter(s => done.has(s.dataset.slug)).length, next = stops.find(s => !done.has(s.dataset.slug)) ?? stops[0];
  $('#progress').textContent = n === stops.length ? 'Every station visited. You know the whole network.' : `${n} of ${stops.length} stations visited`;
  if (n && n < stops.length) { const c = $('#continue'); c.href = next.getAttribute('href'); c.textContent = 'Continue: ' + $('title', next).textContent; }
  const t = $('#train'), c = $('circle', next), x = +c.getAttribute('cx'), y = +c.getAttribute('cy') - 26; t.removeAttribute('hidden'); next.classList.add('here');
  const draw = k => t.setAttribute('transform', `translate(${x},${y + k})`); draw(0);
  if (!calm) { const f = ms => { draw(Math.sin(ms / 420) * 2.5); requestAnimationFrame(f); }; requestAnimationFrame(f); }
}

// ---------- animated diagrams ----------
const ICON = {
  user: 'M12 4a4 4 0 1 0 .01 0M4 21c0-5 4-7 8-7s8 2 8 7', app: 'M4 4h16v7H4zM4 13h16v7H4zM8 7.5h.01M8 16.5h.01M12 7.5h5M12 16.5h5',
  db: 'M4 6c0-4 16-4 16 0v12c0 4-16 4-16 0zM4 6c0 4 16 4 16 0M4 12c0 4 16 4 16 0', cache: 'M13 2 5 14h6l-1 8 9-12h-6z',
  lb: 'M3 12h6l8-7M9 12h12M9 12l8 7M17 5h4M17 19h4', q: 'M3 7h4v10H3zM10 7h4v10h-4zM17 7h4v10h-4z', w: 'M12 8a4 4 0 1 0 .01 0M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3',
  cdn: 'M12 3a9 9 0 1 0 .01 0M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18', st: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10', se: 'M10 4a6 6 0 1 0 .01 0M15 15l6 6',
  gpu: 'M6 6h12v12H6zM10 10h4v4h-4zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4', lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2', doc: 'M5 3h9l5 5v13H5zM14 3v5h5M8 13h8M8 17h5',
  car: 'M3 16v-4l3-6h12l3 6v4zM3 12h18M7 16v3M17 16v3', bank: 'M3 9l9-6 9 6zM5 9v9M10 9v9M14 9v9M19 9v9M3 21h18', phone: 'M7 2h10v20H7zM11 18h2', dns: 'M4 4h10l6 8-6 8H4zM8 9h5M8 14h5', id: 'M9 4 7 20M17 4l-2 16M4 9h16M3 15h16', clock: 'M12 3a9 9 0 1 0 .01 0M12 7v5l4 2', net: 'M12 3a9 9 0 1 0 .01 0M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18',
};
function stage(el, scene) {
  const tall = innerWidth <= 600, nodes = {}; for (const part of scene.n.split(/ (?=[a-z]+\d*:)/)) { const [, id, label, x, y] = part.match(/^([a-z]+\d*):(.*)@(\d),(\d)$/); nodes[id] = { id, label, x: tall ? 95 + y * 185 : 110 + x * 195, y: tall ? 88 + x * 168 : 92 + y * 172, kind: ICON[id.replace(/\d+$/, '')] ?? ICON.app }; }
  const steps = scene.s.map(([t, x, r, o = {}]) => ({ t, x, routes: (r || '').split(';').filter(Boolean).map(s => ({ kind: s[0] === '!' ? 'fail' : s[0] === '~' ? 'slow' : 'ok', stops: s.replace(/^[!~]/, '').split('>') })), bad: (o.bad ?? '').split(' ').filter(Boolean), hot: (o.hot ?? '').split(' ').filter(Boolean), note: o.note ?? {} }));
  const W = tall ? 560 : 1000, T = tall ? Math.max(...Object.values(nodes).map(n => n.y)) + 90 : 540;
  const key = (a, b) => [a, b].sort().join('|'), edges = {};
  /** A metro-style track: straight, then 45 degrees, arching over any station in the way. */
  const track = (a, b) => { const A = nodes[a], B = nodes[b], dx = B.x - A.x, dy = B.y - A.y, blocked = Object.values(nodes).some(n => n !== A && n !== B && Math.abs(dx * (n.y - A.y) - dy * (n.x - A.x)) < 1500 && (n.x - A.x) * (n.x - B.x) + (n.y - A.y) * (n.y - B.y) < 0);
    if (blocked && !dy) { const u = A.y > T * 0.55 ? 70 : -70; return `M${A.x} ${A.y}l${Math.sign(dx) * 70} ${u}H${B.x - Math.sign(dx) * 70}L${B.x} ${B.y}`; }
    if (blocked && !dx) { const u = A.x > W * 0.7 ? -75 : 75; return `M${A.x} ${A.y}l${u} ${Math.sign(dy) * 75}V${B.y - Math.sign(dy) * 75}L${B.x} ${B.y}`; }
    if (!dx || !dy) return `M${A.x} ${A.y}L${B.x} ${B.y}`; const m = Math.min(Math.abs(dx), Math.abs(dy)), sx = Math.sign(dx), sy = Math.sign(dy);
    return Math.abs(dx) >= m && Math.abs(dx) > Math.abs(dy) ? `M${A.x} ${A.y}H${B.x - sx * m}L${B.x} ${B.y}` : `M${A.x} ${A.y}V${B.y - sy * m}L${B.x} ${B.y}`; };
  const svg = S('svg', { viewBox: `0 0 ${W} ${T}`, role: 'img' }), gT = S('g'), gM = S('g'), gN = S('g'); svg.append(gT, gM, gN);
  for (const s of steps) for (const r of s.routes) for (let i = 1; i < r.stops.length; i++) { const a = r.stops[i - 1], b = r.stops[i], k = key(a, b); if (!edges[k]) { const [p, q] = k.split('|'), path = S('path', { d: track(p, q), class: 'rail' }); gT.append(path); edges[k] = { path, from: p }; } }
  for (const n of Object.values(nodes)) { n.g = S('g', { class: 'node', transform: `translate(${n.x},${n.y})` }, S('circle', { r: 37 }), S('path', { d: n.kind, transform: 'translate(-18,-18) scale(1.5)' })); const t = S('text', { y: 64 }); t.textContent = n.label; n.badge = S('g', { class: 'note' }); n.g.append(t, n.badge); gN.append(n.g); }
  const num = H('p', { className: 'count' }), h = H('h2'), p = H('p', { className: 'txt' }), back = H('button', { type: 'button', className: 'btn ghost', textContent: 'Back' }), next = H('button', { type: 'button', className: 'btn' }), pause = H('button', { type: 'button', className: 'btn ghost', textContent: 'Pause' });
  const dots = H('ol', { className: 'dots' }, ...steps.map((s, i) => { const b = H('button', { type: 'button', title: s.t, onclick: () => show(i) }); b.setAttribute('aria-label', `Step ${i + 1}: ${s.t}`); return H('li', {}, b); }));
  const panel = H('div', { className: 'panel' }, num, h, p, H('div', { className: 'row' }, back, next, pause), dots); panel.setAttribute('aria-live', 'polite');
  const canvas = H('div', { className: 'canvas', tabIndex: 0 }, svg); el.append(canvas, panel);
  let at = 0, trains = [], t0 = 0, paused = false, visible = true;
  function show(i) {
    at = Math.max(0, Math.min(steps.length - 1, i)); const s = steps[at], seen = new Set(), seenE = new Set();
    steps.slice(0, at + 1).forEach(q => { q.routes.forEach(r => r.stops.forEach((x, j) => { seen.add(x); if (j) seenE.add(key(r.stops[j - 1], x)); })); [...q.bad, ...q.hot, ...Object.keys(q.note)].forEach(x => seen.add(x)); });
    const now = new Set([...s.routes.flatMap(r => r.stops), ...s.bad, ...s.hot, ...Object.keys(s.note)]), nowE = {}; s.routes.forEach(r => r.stops.forEach((x, j) => { if (j) { const k = key(r.stops[j - 1], x); nowE[k] = nowE[k] === 'ok' ? 'ok' : r.kind; } }));
    for (const k in edges) edges[k].path.setAttribute('class', `rail ${seenE.has(k) ? '' : 'off'} ${nowE[k] ? 'on ' + nowE[k] : ''}`);
    for (const n of Object.values(nodes)) { n.g.setAttribute('class', `node ${seen.has(n.id) ? '' : 'off'} ${now.has(n.id) ? 'on' : ''} ${s.bad.includes(n.id) ? 'bad' : ''} ${s.hot.includes(n.id) ? 'hot' : ''}`); n.badge.replaceChildren(); const txt = s.note[n.id]; if (txt) { const w = txt.length * 11.5 + 26, x = Math.max(8 - n.x, Math.min(-w / 2, W - 8 - n.x - w)), t = S('text', { x: x + w / 2, y: -52 }); t.textContent = txt; n.badge.append(S('rect', { x, y: -73, width: w, height: 31, rx: 6 }), t); } }
    num.textContent = `Step ${at + 1} of ${steps.length}`; h.textContent = s.t; p.textContent = s.x; svg.setAttribute('aria-label', `${s.t}. ${s.x}`);
    back.disabled = !at; next.textContent = at === steps.length - 1 ? 'Start again' : 'Next'; $$('button', dots).forEach((b, j) => { b.classList.toggle('past', j < at); j === at ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
    gM.replaceChildren(); t0 = performance.now();
    trains = s.routes.map(r => { const legs = r.stops.slice(1).map((b, j) => { const a = r.stops[j], e = edges[key(a, b)]; return { path: e.path, rev: e.from !== a, len: e.path.getTotalLength() }; }); const g = S('g', { class: `car ${r.kind}` }, S('rect', { x: -17, y: -10, width: 34, height: 20, rx: 6 }), S('path', { d: 'M-10-4h6v6h-6zM-1-4h6v6h-6z' })); gM.append(g); return { g, legs, total: legs.reduce((a, l) => a + l.len, 0), kind: r.kind }; });
    place(calm ? 900 : 0);
  }
  function place(ms) {
    for (const tr of trains) {
      const speed = tr.kind === 'slow' ? 0.15 : 0.3, stop = tr.kind === 'fail' ? tr.total - tr.legs.at(-1).len * 0.45 : tr.total, span = stop / speed, t = ms % (span + 700); let d = Math.min(stop, t * speed); const end = t > span;
      let i = 0; while (i < tr.legs.length - 1 && d > tr.legs[i].len) d -= tr.legs[i++].len;
      const l = tr.legs[i], at = x => l.path.getPointAtLength(l.rev ? l.len - x : x), a = at(Math.max(0, d - 2)), b = at(Math.min(l.len, d + 2)), q = at(d); let ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI; if (ang > 90 || ang < -90) ang += 180;
      tr.g.setAttribute('transform', `translate(${q.x},${q.y}) rotate(${ang})`); tr.g.classList.toggle('boom', end && tr.kind === 'fail'); tr.g.style.opacity = end && tr.kind !== 'fail' ? 0 : 1;
    }
  }
  back.onclick = () => show(at - 1); next.onclick = () => show(at === steps.length - 1 ? 0 : at + 1);
  let held = 0; pause.onclick = () => { paused = !paused; if (paused) held = performance.now() - t0; else t0 = performance.now() - held; pause.textContent = paused ? 'Play' : 'Pause'; };
  document.addEventListener('keydown', e => { if (!visible || e.metaKey || e.ctrlKey || e.altKey || $('#search').open || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return; if (e.key === 'ArrowRight' && at < steps.length - 1) show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });
  new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(el);
  show(0); if (calm) pause.remove(); else { const f = now => { if (visible && !paused) place(Math.max(0, now - t0)); requestAnimationFrame(f); }; requestAnimationFrame(f); }
}
for (const el of $$('[data-scene]')) stage(el, scenes[el.dataset.scene]);

// ---------- simulators ----------
for (const el of $$('[data-sim]')) { const s = sims[el.dataset.sim]; el.append(H('h2', { textContent: s.title }), H('p', { className: 'hint', textContent: s.hint })); const box = H('div', { className: 'box' }); el.append(box); s.mount(box); if (el.dataset.lesson) el.append(H('a', { className: 'more', href: el.dataset.lesson + '.html', textContent: 'Read the lesson' })); }

// ---------- game ----------
const WHY = {
  app: ['App servers were full.', 'More app servers would have helped.'], files: ['Images and files filled your app servers.', 'A CDN takes that work away completely.'], bots: ['Bots used up your servers.', 'A rate limiter turns most of them away at the door.'],
  reads: ['The database could not answer all the reads.', 'A cache or a read replica would have helped.'], writes: ['The database could not keep up with the writes.', 'Replicas do not help with writes. A queue smooths the peak.'],
  'cold-cache': ['With the cache empty, every read hit the database.', 'If you cannot live without your cache, you need replicas behind it.'], 'db-dead': ['The only database died, and the site went with it.', 'A read replica could have taken over.'],
};
if ($('#game')) {
  const root = $('#game'); let g = newGame(), last = null; const best = () => store.get('best', null);
  const meter = (l, v, t, c = '') => { const b = H('div', { className: `bar ${c}` }, H('span', { textContent: l }), H('i', {}, H('b')), H('em', { textContent: t })); $('b', b).style.width = Math.max(0, Math.min(100, v)) + '%'; return b; };
  const draw = () => {
    const d = DAYS[g.day]; root.replaceChildren();
    const side = H('div', { className: 'gside' }, H('p', { className: 'money', textContent: `$${g.money}` }), meter('Happiness', g.happy, `${g.happy}%`, g.happy < 35 ? 'bad' : 'good'), H('ol', { className: 'week' }, ...DAYS.map((x, i) => H('li', { className: g.log[i] ? (g.log[i].served >= 0.98 ? 'ok' : g.log[i].served > 0.8 ? 'meh' : 'no') : i === g.day ? 'now' : '', title: x.title, textContent: i + 1 }))));
    const main = H('div', { className: 'gmain' });
    if (last) { const w = WHY[last.problem]; main.append(H('div', { className: `report ${last.problem ? 'no' : 'ok'}` }, H('strong', { textContent: `Day ${g.day}: ${Math.floor(last.served * 100)}% of visitors served. You earned $${last.earned}.` }), H('p', { textContent: w ? w.join(' ') : 'Everything ran on time.' }))); }
    if (g.over) { const score = g.over === 'won' ? g.happy * 10 + g.money : 0; if (score > (best() ?? 0)) store.set('best', score); main.append(H('h2', { textContent: g.over === 'won' ? 'You survived launch week!' : 'Everybody left.' }), H('p', { textContent: g.over === 'won' ? `Score ${score}. Your best is ${best()}. Could you do it with less?` : `You lasted ${g.day} days. Read tomorrow's news carefully, and buy for the problem that is coming.` }), H('button', { type: 'button', className: 'btn big', textContent: 'Play again', onclick: () => { g = newGame(); last = null; draw(); } })); }
    else {
      const r = runDay(g.own, d), big = Math.max(d.files, d.reads, d.writes, d.bots, 100);
      main.append(H('h2', { textContent: `Tomorrow, day ${g.day + 1}: ${d.title}` }), H('p', { textContent: d.news }), H('div', { className: 'two' },
        H('div', {}, H('h3', { textContent: 'Expected requests' }), ...[['Images and files', d.files], ['Reads', d.reads], ['Writes', d.writes], ['Bots', d.bots]].map(([l, v]) => meter(l, v / big * 100, v, l === 'Bots' ? 'bad' : ''))),
        H('div', {}, H('h3', { textContent: 'Your system' }), meter('App servers', r.appUse * 100, `${Math.min(999, Math.round(r.appUse * 100))}%`, r.appUse > 1 ? 'bad' : 'good'), meter('Database', r.dbUse * 100, r.dbUse > 8 ? 'will fail' : `${Math.round(r.dbUse * 100)}%`, r.dbUse > 1 ? 'bad' : 'good'))),
      H('h3', { textContent: 'Shop' }), H('div', { className: 'shop' }, ...Object.entries(SHOP).map(([k, s]) => { const full = g.own[k] >= s.max, b = H('button', { type: 'button', disabled: full || g.money < s.price, onclick: () => { buy(g, k); draw(); (root.querySelector(`[data-k=${k}]:enabled`) ?? $('#open')).focus(); } }, H('strong', { textContent: s.name + (g.own[k] ? ` ×${g.own[k]}` : '') }), H('span', { textContent: s.what }), H('em', { textContent: full ? 'Owned' : `$${s.price}` })); b.dataset.k = k; return b; })),
      H('button', { type: 'button', id: 'open', className: 'btn big', textContent: `Open the doors for day ${g.day + 1}`, onclick: () => { last = play(g); draw(); root.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); } }));
    }
    root.append(side, main);
  }; draw();
}

// ---------- fault finder ----------
if ($('#faults')) {
  const root = $('#faults'), order = faults.map((_, i) => i).sort(() => Math.random() - 0.5); let i = 0, ok = 0;
  const draw = () => { root.replaceChildren(); if (i >= order.length) { root.append(H('h2', { textContent: `${ok} of ${order.length} faults found` }), H('p', { textContent: ok === order.length ? 'They will call you first when it breaks at 3 a.m. Sorry.' : 'The ones you missed are the ones worth reading about.' }), H('button', { type: 'button', className: 'btn big', textContent: 'Go again', onclick: () => { i = ok = 0; order.sort(() => Math.random() - 0.5); draw(); } })); return; }
    const [q, opts, a, why] = faults[order[i]], out = H('div', { className: 'verdict' }); out.setAttribute('aria-live', 'polite');
    const bs = opts.map((o, j) => ({ o, j })).sort(() => Math.random() - 0.5).map(({ o, j }) => { const b = H('button', { type: 'button', textContent: o }); b.dataset.right = j === a ? 1 : ''; b.onclick = () => { bs.forEach(x => { x.disabled = true; if (x.dataset.right) x.classList.add('right'); }); if (j === a) ok++; else b.classList.add('wrong'); const n = H('button', { type: 'button', className: 'btn', textContent: 'Next fault', onclick: () => { i++; draw(); } }); out.append(H('p', {}, H('strong', { textContent: j === a ? 'Fixed. ' : 'Not quite. ' }), why), n); n.focus(); }; return b; });
    root.append(H('p', { className: 'count', textContent: `Fault ${i + 1} of ${order.length}, ${ok} fixed` }), H('p', { className: 'symptom', textContent: q }), H('div', { className: 'opts' }, ...bs), out); }; draw();
}

// ---------- flashcards ----------
if ($('#cards')) {
  const root = $('#cards'), box = store.get('cards', {}), DAY = 864e5, gap = [0, 1, 3, 7, 16, 35]; let names = { all: 'All', f: 'Foundations', b: 'Building blocks', d: 'Distributed', a: 'Advanced', r: 'Architect' }, f = 'all', queue = [];
  const fill = () => { queue = cards.map((c, i) => i).filter(i => (f === 'all' || cards[i][0] === f) && (box[cards[i][1]]?.due ?? 0) <= Date.now()).sort((x, y) => (box[cards[x][1]]?.lv ?? 9) - (box[cards[y][1]]?.lv ?? 9) || x - y); };
  const draw = () => { const seg = H('div', { className: 'seg' }, ...Object.entries(names).map(([k, n]) => { const b = H('button', { type: 'button', textContent: n, onclick: () => { f = k; fill(); draw(); } }); b.setAttribute('aria-pressed', f === k); return b; })); root.replaceChildren(seg);
    if (!queue.length) { root.append(H('div', { className: 'card' }, H('p', { className: 'q', textContent: 'No cards due here. Come back tomorrow.' }))); return; }
    const i = queue[0], [l, q, a] = cards[i], c = H('div', { className: `card l-${l}` }, H('p', { className: 'q', textContent: q })), row = H('div', { className: 'row' });
    const rate = good => { const lv = good ? Math.min(5, (box[cards[i][1]]?.lv ?? 0) + 1) : 0; box[cards[i][1]] = { lv, due: good ? Date.now() + gap[lv] * DAY - 4 * 36e5 : 0 }; store.set('cards', box); queue.shift(); if (!good) queue.splice(Math.min(4, queue.length), 0, i); draw(); $('.card .btn, .row .btn', root)?.focus(); };
    row.append(H('button', { type: 'button', className: 'btn big', textContent: 'Turn the card', onclick: () => { c.append(H('p', { className: 'a', textContent: a })); const k = H('button', { type: 'button', className: 'btn', textContent: 'I knew it', onclick: () => rate(true) }); row.replaceChildren(H('button', { type: 'button', className: 'btn ghost', textContent: 'Show me again', onclick: () => rate(false) }), k); k.focus(); } }));
    root.append(H('p', { className: 'count', textContent: `${queue.length} due` }), c, row); };
  fill(); draw();
}

// ---------- search ----------
const dlg = $('#search'), q = $('#q'), hits = $('#hits'); let idx = null;
const open = async () => { dlg.showModal(); q.focus(); if (!idx) try { idx = await (await fetch('search.json')).json(); look(); } catch { hits.textContent = 'Search could not load. Check your connection.'; } };
const look = () => { const w = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean); hits.replaceChildren(); if (!w.length || !idx) return;
  const r = idx.map(p => { const t = p.t.toLowerCase(), x = p.x.toLowerCase(); if (!w.every(k => t.includes(k) || x.includes(k))) return null; return [p, w.reduce((s, k) => s + (t.includes(k) ? 50 : 0) + Math.min(20, x.split(k).length - 1), 0), Math.max(0, x.indexOf(w[0]))]; }).filter(Boolean).sort((a, b) => b[1] - a[1]).slice(0, 10);
  hits.append(...(r.length ? r.map(([p, , i]) => H('a', { href: p.s + '.html' }, H('strong', { textContent: p.t }), H('span', { textContent: '…' + p.x.slice(Math.max(0, i - 40), i + 90) + '…' }))) : [H('p', { textContent: 'Nothing found. Try one word, such as "cache".' })])); };
$('#find').onclick = open; q.oninput = look; q.onkeydown = e => { if (e.key === 'Enter') $('a', hits)?.click(); }; dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
document.addEventListener('keydown', e => { if (!dlg.open && (e.key === '/' || (e.key === 'k' && (e.metaKey || e.ctrlKey))) && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); open(); } });
