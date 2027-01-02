import { scenes } from './scenes.js';
import { sims } from './sims.js';
import { world } from './stage.js';
import { faults, cards } from './play-data.js';
import { SHOP, DAYS, newGame, buy, play, runDay } from './core.js';

import { $, $$, H, calm, icon } from './dom.js';
import { store, onSync, best as record, sendScore } from './store.js';

// ---------- theme ----------
$('#theme').onclick = () => { const d = document.documentElement, dark = d.dataset.theme ? d.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; d.dataset.theme = dark ? 'light' : 'dark'; try { localStorage.setItem('sdm-theme', d.dataset.theme); } catch { /* not saved */ } };

// ---------- progress ----------
const marks = store.get('progress', {}), done = { has: k => marks[k] > 0 };
// Visited marks and the counts in the menu.
const paint = () => { for (const a of $$('a[data-slug]')) { a.classList.toggle('visited', done.has(a.dataset.slug)); $('.sr', a)?.remove(); if (done.has(a.dataset.slug) && !a.closest('svg')) a.append(H('span', { className: 'sr', textContent: ' (visited)' })); } for (const d of $$('.side details')) $('em', d).textContent = `${$$('.visited', d).length}/${$$('a', d).length}`; };
paint();
const db = $('#done');
if (db) { const show = () => { const y = done.has(db.dataset.slug); db.textContent = y ? '✓ Station visited' : 'Mark station as visited'; db.setAttribute('aria-pressed', y); }; db.onclick = () => { const m = store.get('progress', {}), k = db.dataset.slug; marks[k] = m[k] = (done.has(k) ? -1 : 1) * Date.now(); store.set('progress', m); show(); paint(); }; show(); }
if ($('#card')) import('./social.js').then(m => { m.travelCard($('#card')); $('#friends')?.replaceWith(m.scoreboard()); });
// Another device brought news: show it.
onSync(() => { Object.assign(marks, store.get('progress', {})); paint(); });
if ($('.map')) {
  // The Back button shows the page as it was. Load it again, so that the progress is right.
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  const stops = $$('.stop'), n = stops.filter(s => done.has(s.dataset.slug)).length, next = stops.find(s => !done.has(s.dataset.slug)) ?? stops[0];
  $('#progress').textContent = n === stops.length ? 'Every station visited. You know the whole network.' : `${n} of ${stops.length} stations visited`;
  if (n && n < stops.length) { const c = $('#continue'); c.href = next.getAttribute('href'); c.textContent = 'Continue: ' + $('title', next).textContent; }
  const t = $('#train'), c = $('circle', next), x = +c.getAttribute('cx'), y = +c.getAttribute('cy') - 26; t.removeAttribute('hidden'); next.classList.add('here');
  const draw = k => t.setAttribute('transform', `translate(${x},${y + k})`); draw(0);
  if (!calm) { const f = ms => { draw(Math.sin(ms / 420) * 2.5); requestAnimationFrame(f); }; requestAnimationFrame(f); }
}

// ---------- animated diagrams ----------
const PAUSE = 'M8 5v14M16 5v14', PLAY = 'M7 4l13 8-13 8z', AGAIN = 'M4 12a8 8 0 1 0 2.500-5.800M4 3v5h5';
const KIND = { ok: 'Request', slow: 'In the background', fail: 'Fails' };
function stage(el, scene) {
  const narrow = matchMedia('(max-width:600px)'); let w = world(scene, { tall: narrow.matches }); const { steps, nodes } = w;
  const num = H('p', { className: 'count' }), h = H('h2'), p = H('p', { className: 'txt' }), trip = H('ul', { className: 'trip' }), nextName = H('span');
  const back = H('button', { type: 'button', className: 'btn ghost', textContent: 'Back' }), next = H('button', { type: 'button', className: 'btn next' }, H('b', { textContent: 'Next' }), nextName);
  const tool = (label, d) => { const b = H('button', { type: 'button' }, icon(d)); b.setAttribute('aria-label', label); b.title = label; return b; }, again = tool('Replay this step', AGAIN), pause = tool('Pause', PAUSE);
  const dots = H('ol', { className: 'dots' }, ...steps.map((s, i) => { const b = H('button', { type: 'button', onclick: () => show(i) }, H('i', { textContent: i + 1 }), H('span', { textContent: s.t })); b.setAttribute('aria-label', `Step ${i + 1}: ${s.t}`); return H('li', {}, b); }));
  const words = H('div', { className: 'words' }, num, h, p, trip); words.setAttribute('aria-live', 'polite');
  const used = Object.keys(KIND).filter(k => steps.some(s => s.routes.some(r => r.kind === k)));
  const canvas = H('div', { className: 'canvas' }, w.svg, H('div', { className: 'under' }, H('ul', { className: 'key' }, ...used.map(k => H('li', { className: k, textContent: KIND[k] }))), H('div', { className: 'ctools' }, again, pause)));
  el.append(canvas, H('div', { className: 'panel' }, words, H('div', { className: 'row' }, back, next)), dots);
  let at = 0, t0 = 0, held = 0, paused = false, visible = true;
  function text(i) {
    const s = steps[i];
    num.textContent = `Step ${i + 1} of ${steps.length}`; h.textContent = s.t; p.textContent = s.x;
    // A long list would push the buttons off the screen. The picture shows it better.
    const many = s.routes.length > 5; trip.replaceChildren(...many ? [H('li', { className: 'ok', textContent: 'Every lit track is in use.' })] : s.routes.map(r => H('li', { className: r.kind }, ...(r.kind === 'ok' ? [] : [H('b', { textContent: r.kind === 'fail' ? 'Fails:' : 'In the background:' })]), ...r.stops.map(x => H('span', { textContent: nodes[x].label })))));
  }
  // Keep room for the longest step, so that the buttons stay where they are.
  const fit = () => { words.setAttribute('aria-live', 'off'); words.style.minHeight = ''; let m = 0; for (let i = 0; i < steps.length; i++) { text(i); m = Math.max(m, words.offsetHeight); } words.style.minHeight = m + 'px'; text(at); words.setAttribute('aria-live', 'polite'); };
  function show(i) {
    at = Math.max(0, Math.min(steps.length - 1, i)); const s = steps[at]; w.show(at); text(at); w.svg.setAttribute('aria-label', `${s.t}. ${s.x}`);
    back.disabled = !at; $('b', next).textContent = at === steps.length - 1 ? 'Start again' : 'Next'; nextName.textContent = steps[at + 1]?.t ?? '';
    $$('button', dots).forEach((b, j) => { b.classList.toggle('past', j < at); j === at ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
    t0 = performance.now(); held = 0; w.place(calm ? undefined : 0);
  }
  back.onclick = () => show(at - 1); next.onclick = () => show(at === steps.length - 1 ? 0 : at + 1); again.onclick = () => { if (paused) pause.click(); show(at); };
  pause.onclick = () => { paused = !paused; if (paused) held = performance.now() - t0; else t0 = performance.now() - held; pause.replaceChildren(icon(paused ? PLAY : PAUSE)); pause.title = paused ? 'Play' : 'Pause'; pause.setAttribute('aria-label', pause.title); };
  document.addEventListener('keydown', e => { if (!visible || e.metaKey || e.ctrlKey || e.altKey || $('#search').open || document.activeElement.closest('input,textarea,select,.scroll,pre')) return; if (e.key === 'ArrowRight' && at < steps.length - 1) show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });
  new IntersectionObserver(e => { visible = e.at(-1).isIntersecting; }).observe(el);
  fit(); document.fonts?.ready.then(fit); let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; fit(); } });
  narrow.onchange = () => { const old = w; w = world(scene, { tall: narrow.matches }); old.svg.replaceWith(w.svg); show(at); };
  show(0); if (calm) { pause.remove(); again.remove(); } else { const f = now => { if (visible && !paused) w.place(Math.max(0, now - t0)); requestAnimationFrame(f); }; requestAnimationFrame(f); }
}
for (const el of $$('[data-scene]')) stage(el, scenes[el.dataset.scene]);

// The home page shows one busy system, with a button to stop it.
if ($('#city')) {
  const el = $('#city'), w = world({ n: 'user:Visitors@0,1 cdn:CDN@1,0 lb:Load balancer@1,1 app:App server@2,1 q:Queue@2,2 cache:Cache@3,0 db:Database@3,1 w:Worker@3,2 st:File storage@4,2', s: [['A busy system', 'Requests travel from visitors to servers, caches, queues and databases', 'user>lb>app>db>app;app>cache>app;user>cdn>lb;~app>q>w>st']] }, { whole: true });
  w.svg.setAttribute('aria-label', 'A model railway of a web system: trains carry requests between visitors, servers, a cache, a queue and a database.'); el.prepend(w.svg); w.show(0); w.place(1500);
  const b = $('button', el); let on = !calm, seen = true, ms = 1500, last = 0; const label = () => { b.replaceChildren(icon(on ? PAUSE : PLAY)); b.setAttribute('aria-label', on ? 'Stop the trains' : 'Start the trains'); }; label(); b.onclick = () => { on = !on; label(); };
  new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; }).observe(el);
  const f = now => { if (on && seen) { ms += Math.min(50, now - last); w.place(ms); } last = now; requestAnimationFrame(f); }; requestAnimationFrame(f);
}

// ---------- course menu ----------
const side = $('.side'), mb = $('#menu');
if (side) {
  const here = $('[aria-current]', side); if (here) side.scrollTop = here.offsetTop - side.clientHeight / 2;
  const set = o => { document.body.classList.toggle('menu', o); mb.setAttribute('aria-expanded', o); $('main').inert = $('footer').inert = o; if (o) (here ?? $('summary', side)).focus(); };
  mb.onclick = () => set(!document.body.classList.contains('menu')); document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu')) { set(false); mb.focus(); } }); $('.veil').onclick = () => set(false);
}

// ---------- simulators ----------
for (const el of $$('[data-sim]')) { const s = sims[el.dataset.sim]; el.append(H('h2', { textContent: s.title }), H('p', { className: 'hint', textContent: s.hint })); const box = H('div', { className: 'box' }); el.append(box); s.mount(box); if (el.dataset.lesson) el.append(H('a', { className: 'more', href: el.dataset.lesson + '.html', textContent: 'Read the lesson' })); }

// ---------- game ----------
const WHY = {
  app: ['App servers were full.', 'More app servers would have helped.'], files: ['Images and files filled your app servers.', 'A CDN takes 90% of that work away.'], bots: ['Bots used up your servers.', 'A rate limiter turns most of them away at the door.'],
  reads: ['The database could not answer all the reads.', 'A cache or a read replica would have helped.'], writes: ['Writes used up the main database, and left little room for reads.', 'Replicas must copy every write, so they do not help here. A queue smooths the peak.'],
  'no-app': ['Your only app server caught fire, and your app went down with it.', 'Always keep a spare. A second app server would have kept you open.'],
  'cold-cache': ['No cache could help today, so every read hit the database.', 'If you cannot live without a cache, you need replicas behind it.'], 'db-dead': ['The only database died, and the site went with it.', 'A read replica could have taken over.'],
};
if ($('#game')) {
  const root = $('#game'); let g = newGame(), last = null, moves = [[]]; const best = () => store.get('best', {}).launch ?? 0;
  const meter = (l, v, t, c = '') => { const b = H('div', { className: `bar ${c}` }, H('span', { textContent: l }), H('i', {}, H('b')), H('em', { textContent: t })); $('b', b).style.width = Math.max(0, Math.min(100, v)) + '%'; return b; };
  const draw = () => {
    const d = DAYS[g.day]; root.replaceChildren();
    const side = H('div', { className: 'gside' }, H('p', { className: 'money', textContent: `$${g.money}` }), meter('Happiness', g.happy, `${g.happy}%`, g.happy < 35 ? 'bad' : 'good'), H('ol', { className: 'week' }, ...DAYS.map((x, i) => H('li', { className: g.log[i] ? (g.log[i].served >= 0.98 ? 'ok' : g.log[i].served > 0.8 ? 'meh' : 'no') : i === g.day ? 'now' : '', title: x.title, textContent: i + 1 }))));
    const main = H('div', { className: 'gmain' });
    if (last) { const w = WHY[last.problem]; main.append(H('div', { tabIndex: -1, className: `report ${last.problem ? 'no' : 'ok'}` }, H('strong', { textContent: `Day ${g.day}: ${Math.floor(last.served * 100)}% of visitors served. You earned $${last.earned}.` }), H('p', { textContent: w ? w.join(' ') : 'Everything ran on time.' }))); }
    if (g.over) { const score = g.over === 'won' ? g.happy * 10 + g.money : 0; if (score) { record('launch', score); if (moves) sendScore({ game: 'launch', moves }); moves = null; } main.append(H('h2', { textContent: g.over === 'won' ? 'You made it through launch day!' : 'Everybody left.' }), H('p', { textContent: g.over === 'won' ? `Score ${score}. Your best is ${Math.max(score, best())}. Could you do it with less?` : `You lasted ${g.day} days. Read tomorrow's news carefully, and buy for the problem that is coming.` }), H('button', { type: 'button', className: 'btn big', textContent: 'Play again', onclick: () => { g = newGame(); last = null; moves = [[]]; draw(); } })); }
    else {
      const r = runDay(g.own, d), big = Math.max(d.files, d.reads, d.writes, d.bots, 100);
      main.append(H('h2', { textContent: `Tomorrow, day ${g.day + 1}: ${d.title}` }), H('p', { textContent: d.news }), H('div', { className: 'two' },
        H('div', {}, H('h3', { textContent: 'Expected requests' }), ...[['Images and files', d.files], ['Reads', d.reads], ['Writes', d.writes], ['Bots', d.bots]].map(([l, v]) => meter(l, v / big * 100, v, l === 'Bots' ? 'bad' : ''))),
        H('div', {}, H('h3', { textContent: 'Your system' }), meter('App servers', r.appUse * 100, `${Math.min(999, Math.round(r.appUse * 100))}%`, r.appUse > 1 ? 'bad' : 'good'), meter('Database', r.dbUse * 100, d.fail === 'db' && !g.own.replica ? 'will fail' : `${Math.round(r.dbUse * 100)}%`, r.dbUse > 1 ? 'bad' : 'good'))),
      H('h3', { textContent: 'Shop' }), H('div', { className: 'shop' }, ...Object.entries(SHOP).map(([k, s]) => { const full = g.own[k] >= s.max, b = H('button', { type: 'button', disabled: full || g.money < s.price, onclick: () => { if (buy(g, k)) moves.at(-1).push(k); draw(); (root.querySelector(`[data-k=${k}]:enabled`) ?? $('#open')).focus(); } }, H('strong', { textContent: s.name + (g.own[k] ? ` ×${g.own[k]}` : '') }), H('span', { textContent: s.what }), H('em', { textContent: full ? 'Owned' : `$${s.price}` })); b.dataset.k = k; return b; })),
      H('button', { type: 'button', id: 'open', className: 'btn big', textContent: `Open the doors for day ${g.day + 1}`, onclick: () => { last = play(g); moves.push([]); draw(); $('.report', root)?.focus({ preventScroll: true }); root.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); } }));
    }
    root.append(side, main);
  }; draw();
}

// ---------- fault finder ----------
if ($('#faults')) {
  const root = $('#faults'), order = faults.map((_, i) => i).sort(() => Math.random() - 0.5); let i = 0, ok = 0;
  const draw = () => { root.replaceChildren(); if (i >= order.length) { root.append(H('h2', { tabIndex: -1, textContent: `${ok} of ${order.length} faults found` }), H('p', { textContent: ok === order.length ? 'They will call you first when it breaks at 3 a.m. Sorry.' : 'The ones you missed are the ones worth reading about.' }), H('button', { type: 'button', className: 'btn big', textContent: 'Go again', onclick: () => { i = ok = 0; order.sort(() => Math.random() - 0.5); draw(); } })); return; }
    const [q, opts, a, why] = faults[order[i]], out = H('div', { className: 'verdict' }); out.setAttribute('aria-live', 'polite');
    const bs = opts.map((o, j) => ({ o, j })).sort(() => Math.random() - 0.5).map(({ o, j }) => { const b = H('button', { type: 'button', textContent: o }); b.dataset.right = j === a ? 1 : ''; b.onclick = () => { bs.forEach(x => { x.disabled = true; if (x.dataset.right) x.classList.add('right'); }); if (j === a) ok++; else b.classList.add('wrong'); const n = H('button', { type: 'button', className: 'btn', textContent: 'Next fault', onclick: () => { i++; draw(); ($('.symptom', root) ?? $('h2', root)).focus(); } }); out.append(H('p', {}, H('strong', { textContent: j === a ? 'Fixed. ' : 'Not quite. ' }), why), n); n.focus(); }; return b; });
    root.append(H('p', { className: 'count', textContent: `Fault ${i + 1} of ${order.length}, ${ok} fixed` }), H('p', { className: 'symptom', tabIndex: -1, textContent: q }), H('div', { className: 'opts' }, ...bs), out); }; draw();
}

// ---------- flashcards ----------
if ($('#cards')) {
  const root = $('#cards'), box = store.get('cards', {}), DAY = 864e5, gap = [0, 1, 3, 7, 16, 35]; let names = { all: 'All', f: 'Foundations', b: 'Building blocks', d: 'Distributed', a: 'Advanced', r: 'Architect' }, f = 'all', queue = [];
  const fill = () => { queue = cards.map((c, i) => i).filter(i => (f === 'all' || cards[i][0] === f) && (box[cards[i][1]]?.due ?? 0) <= Date.now()).sort((x, y) => (box[cards[x][1]]?.lv ?? 9) - (box[cards[y][1]]?.lv ?? 9) || x - y); };
  const draw = () => { const seg = H('div', { className: 'seg' }, ...Object.entries(names).map(([k, n]) => { const b = H('button', { type: 'button', textContent: n, onclick: () => { f = k; fill(); draw(); $('.seg [aria-pressed=true]', root).focus(); } }); b.setAttribute('aria-pressed', f === k); return b; })); root.replaceChildren(seg);
    if (!queue.length) { root.append(H('div', { className: 'card' }, H('p', { className: 'q', tabIndex: -1, textContent: 'No cards due here. Come back tomorrow.' }))); return; }
    const i = queue[0], [l, q, a] = cards[i], c = H('div', { className: `card l-${l}` }, H('p', { className: 'q', textContent: q })), row = H('div', { className: 'row' });
    const rate = good => { const lv = good ? Math.min(5, (box[cards[i][1]]?.lv ?? 0) + 1) : 0; box[cards[i][1]] = { lv, at: Date.now(), due: good ? Date.now() + gap[lv] * DAY - 4 * 36e5 : 0 }; store.set('cards', Object.assign(store.get('cards', {}), { [cards[i][1]]: box[cards[i][1]] })); queue.shift(); if (!good) queue.splice(Math.min(4, queue.length), 0, i); draw(); ($('.row .btn', root) ?? $('.card .q', root)).focus(); };
    row.append(H('button', { type: 'button', className: 'btn big', textContent: 'Turn the card', onclick: () => { c.append(H('p', { className: 'a', textContent: a })); const k = H('button', { type: 'button', className: 'btn', textContent: 'I knew it', onclick: () => rate(true) }); row.replaceChildren(H('button', { type: 'button', className: 'btn ghost', textContent: 'Show me again', onclick: () => rate(false) }), k); k.focus(); } }));
    root.append(H('p', { className: 'count', textContent: `${queue.length} due` }), c, row); };
  fill(); draw();
}

// ---------- search ----------
const dlg = $('#search'), q = $('#q'), hits = $('#hits'); let idx = null;
const open = async () => { dlg.showModal(); q.focus(); if (!idx) try { idx = await (await fetch('search.json')).json(); look(); } catch { hits.textContent = 'Search could not load. Check your connection.'; } };
const look = () => { const w = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean); if (!idx) return; hits.replaceChildren(); if (!w.length) return;
  const r = idx.map(p => { const t = p.t.toLowerCase(), x = p.x.toLowerCase(); if (!w.every(k => t.includes(k) || x.includes(k))) return null; return [p, w.reduce((s, k) => s + (t.includes(k) ? 50 : 0) + Math.min(20, x.split(k).length - 1), 0), Math.max(0, x.indexOf(w[0]))]; }).filter(Boolean).sort((a, b) => b[1] - a[1]).slice(0, 10);
  hits.append(...(r.length ? r.map(([p, , i]) => H('a', { href: p.s + '.html' }, H('strong', { textContent: p.t }), H('span', { textContent: '…' + p.x.slice(Math.max(0, i - 40), i + 90) + '…' }))) : [H('p', { textContent: 'Nothing found. Try one word, such as "cache".' })])); };
$('#find').onclick = open; q.oninput = look; q.onkeydown = e => { if (e.key === 'Enter') $('a', hits)?.click(); }; dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
document.addEventListener('keydown', e => { if (!dlg.open && (e.key === '/' || (e.key === 'k' && (e.metaKey || e.ctrlKey))) && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); open(); } });
