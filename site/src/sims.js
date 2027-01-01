import * as c from './core.js';
const $ = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e && k !== 'list' ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids); return e; };
let uid = 0;
const range = (label, min, max, value, fmt = String, step = 1) => {
  const id = `r${++uid}`, out = $('output', { textContent: fmt(value) }), input = $('input', { type: 'range', id, min, max, step }); input.value = value;
  const el = $('div', { className: 'ctl' }, $('label', { htmlFor: id, textContent: label }), input, out);
  return { el, get v() { return +input.value; }, on(f) { input.addEventListener('input', () => { out.textContent = fmt(+input.value); f(); }); } };
};
const choice = (label, opts, on) => {
  const box = $('div', { className: 'seg', role: 'group' }); box.setAttribute('aria-label', label); let v = opts[0][0];
  const btns = opts.map(([k, t]) => { const b = $('button', { type: 'button', textContent: t }); b.onclick = () => { v = k; btns.forEach(x => x.setAttribute('aria-pressed', x === b)); on(k); }; b.setAttribute('aria-pressed', k === v); return b; });
  box.append(...btns); return { el: box, get v() { return v; } };
};
const btn = (t, f) => { const b = $('button', { type: 'button', className: 'btn', textContent: t }); b.onclick = f; return b; };
const say = () => { const e = $('p', { className: 'say' }); e.setAttribute('aria-live', 'polite'); return e; };
const num = n => n >= 1e12 ? +(n / 1e12).toPrecision(3) + ' trillion' : n >= 1e9 ? +(n / 1e9).toPrecision(3) + ' billion' : n >= 1e6 ? +(n / 1e6).toPrecision(3) + ' million' : Math.round(n).toLocaleString('en');
const bytes = b => { const u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB']; let i = 0; while (b >= 1000 && i < 6) { b /= 1000; i++; } return `${+b.toPrecision(3)} ${u[i]}`; };
const pct = x => `${Math.round(x * 100)}%`;
const bar = (label, v, text, cls = '') => $('div', { className: `bar ${cls}` }, $('span', { textContent: label }), $('i', {}, $('b', { style: `width:${Math.max(0, Math.min(100, v * 100))}%` })), $('em', { textContent: text }));
/** Run f on an interval, only while the element is visible. */
const live = (el, ms, f) => { let on = false; new IntersectionObserver(e => { on = e[0].isIntersecting; }).observe(el); setInterval(() => { if (on && !document.hidden) f(); }, ms); };
const svgEl = (t, a, ...k) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const i in a) e.setAttribute(i, a[i]); e.append(...k); return e; };

export const sims = {
  estimate: { title: 'Napkin calculator', hint: 'Move the sliders. Watch which number forces a design change.', mount(el) {
    const u = range('Daily users', 3, 9, 8, v => num(10 ** v), 0.25), w = range('Writes per user', 1, 50, 2), r = range('Reads per user', 1, 500, 50), s = range('Size of one item', 2, 7, 3, v => bytes(10 ** v), 0.25);
    const out = $('div', { className: 'facts' }), t = say();
    const go = () => {
      const U = 10 ** u.v, ws = U * w.v / 86400, rs = U * r.v / 86400, day = U * w.v * 10 ** s.v;
      out.replaceChildren(...[['Writes at peak (3×)', `${num(ws * 3)}/s`], ['Reads at peak (3×)', `${num(rs * 3)}/s`], ['New data a day', bytes(day)], ['Five years, 3 copies', bytes(day * 365 * 5 * 3)]].map(([a, b]) => $('div', {}, $('b', { textContent: b }), $('span', { textContent: a }))));
      const tips = []; if (10 ** s.v >= 1e5) tips.push('items this large belong in object storage behind a CDN'); if (rs * 3 > 10000) tips.push('reads need a cache or replicas'); if (ws * 3 > 5000 || (day * 365 > 2e13 && 10 ** s.v < 1e5)) tips.push('one database will not hold this, so plan to shard');
      t.textContent = 'Therefore: ' + (tips.length ? tips.join('; ') + '.' : 'one good database is enough. Keep it simple.');
    };
    [u, w, r, s].forEach(x => x.on(go)); el.append(u.el, w.el, r.el, s.el, out, t); go();
  } },
  index: { title: 'Race the index', hint: 'Find one row, with and without an index.', mount(el) {
    const n = range('Rows in the table', 1, 9, 7, v => num(10 ** v)), t = say(), a = $('div'), go = () => { const N = 10 ** n.v, h = Math.max(1, Math.ceil(Math.log(N) / Math.log(300))); a.replaceChildren(bar('Read every row', Math.log10(N / 2) / 9, `${num(N / 2)} rows`, 'bad'), bar('B-tree index', h / 90, `${h} page${h > 1 ? 's' : ''}`, 'good')); t.textContent = N < 1000 ? 'On a tiny table the index hardly matters. The database may ignore it.' : `On average a scan reads half the table. The tree holds about 300 keys per page, so ${h} steps cover ${num(N)} rows. (Bars use a logarithmic scale.)`; };
    n.on(go); el.append(n.el, a, t); go();
  } },
  cache: { title: 'Cache tuner', hint: '200 different products. How small can the cache be?', mount(el) {
    const s = range('Cache size (products)', 0, 200, 20), k = range('Popularity', 0, 16, 10, v => v < 3 ? 'all equal' : v < 9 ? 'some favourites' : v < 13 ? 'clear stars' : 'a few superstars'), a = $('div'), t = say();
    const go = () => { const h = c.cacheHitRate({ size: s.v, skew: k.v / 10 }); a.replaceChildren(bar('Hit rate', h, pct(h), 'good'), bar('Left for the database', 1 - h, pct(1 - h), 'bad')); t.textContent = `Average time: ${(h * 1 + (1 - h) * 50).toFixed(1)} ms, with a 1 ms cache and a 50 ms database. ` + (k.v < 3 ? 'When everything is equally popular, a small cache hardly helps.' : `Holding ${pct(s.v / 200)} of the products answers ${pct(h)} of requests.`); };
    s.on(go); k.on(go); el.append(s.el, k.el, a, t); go();
  } },
  balancer: { title: 'Load balancer duel', hint: 'Server 3 is old and slow. Click a server to switch it off.', mount(el) {
    const names = ['Server 1', 'Server 2', 'Server 3 (slow)', 'Server 4'], speed = [1, 1, 0.35, 1]; let q = [0, 0, 0, 0], turn = 0, lost = 0; const r = c.rng(7), wrap = $('div', { className: 'servers' }), t = say();
    const algo = choice('Algorithm', [['round', 'Round robin'], ['random', 'Random'], ['two', 'Two choices'], ['least', 'Least busy']], () => { q = q.map(x => x === null ? null : 0); });
    const rate = range('Requests per tick', 1, 5, 3);
    const cells = names.map((n, i) => { const b = $('button', { type: 'button' }); b.onclick = () => { q[i] = q[i] === null ? 0 : null; draw(); }; wrap.append(b); return b; });
    const draw = () => { cells.forEach((b, i) => { const d = q[i] === null; b.className = d ? 'dead' : q[i] > 15 ? 'hot' : ''; b.replaceChildren($('strong', { textContent: names[i] }), $('span', { className: 'pile', style: `--n:${Math.min(20, Math.round(q[i] || 0))}` }), $('small', { textContent: d ? 'off' : `${Math.round(q[i])} waiting` })); }); const m = Math.max(...q.map(x => x || 0)); t.textContent = q.every(x => x === null) ? 'Everything is off. This is called an outage.' : m > 15 ? 'One queue is growing without end. Its users are having a bad day.' : 'Queues are short. Try round robin and watch the slow server.'; };
    const tick = () => { for (let i = 0; i < rate.v; i++) { const j = c.pick(algo.v, q, turn++, r); if (j < 0) lost++; else q[j]++; } q = q.map((x, i) => x === null ? null : Math.min(99, Math.max(0, x - speed[i] * 1.25))); draw(); };
    el.append(algo.el, rate.el, wrap, t); draw(); live(el, 350, tick); el.tick = tick;
  } },
  queue: { title: 'Spike absorber', hint: 'Send a spike and see how long the queue needs to recover.', mount(el) {
    const p = range('Arriving per second', 0, 100, 40), w = range('Workers (20 each)', 1, 8, 3), svg = svgEl('svg', { viewBox: '0 0 600 160', class: 'chart', role: 'img', 'aria-label': 'Queue length over time' }), line = svgEl('polyline', { fill: 'none' }), t = say(); svg.append(line); let n = 0, spike = 0; const h = Array(80).fill(0);
    const tick = () => { const a = p.v + (spike > 0 ? (spike--, 200) : 0), cap = w.v * 20; n = Math.max(0, Math.min(5000, n + (a - cap) / 2)); h.push(n); h.shift(); const m = Math.max(100, ...h); line.setAttribute('points', h.map((v, i) => `${i * 600 / 79},${150 - v / m * 140}`).join(' ')); t.textContent = `${Math.round(n)} waiting, about ${Math.round(n / cap)} s delay. ` + (p.v > cap ? 'Work arrives faster than it leaves, so the queue will grow forever. It cannot save you.' : p.v === cap ? 'Exactly balanced, so there is nothing spare to clear a backlog.' : n > 0 ? 'Recovering.' : 'All clear.'); };
    el.append(p.el, w.el, btn('Send a spike', () => { spike = 8; }), svg, t); tick(); live(el, 250, tick); el.tick = tick;
  } },
  isolation: { title: 'Two at once', hint: 'Choose a situation and an isolation level, then see who gets hurt. Behaviour shown is PostgreSQL\'s.', mount(el) {
    const out = $('div'), what = choice('Situation', [['stock', 'Two buyers'], ['rota', 'Two doctors'], ['report', 'A report during a transfer']], () => draw()), lvl = choice('Isolation level', [['rc', 'Read committed'], ['si', 'Snapshot'], ['ser', 'Serializable']], () => draw());
    const draw = () => { const r = c.collide(what.v, lvl.v); out.replaceChildren($('ol', { className: 'lanes' }, ...r.steps.map(([who, t]) => $('li', { className: who, textContent: t }))), $('p', { className: `verdict2 ${r.ok ? 'good' : 'bad'}` }, $('strong', { textContent: r.ok ? 'Safe. ' : 'Broken. ' }), r.why)); };
    out.setAttribute('aria-live', 'polite'); el.append(what.el, lvl.el, out); draw();
  } },
  clocks: { title: 'Whose clock wins?', hint: 'Node A writes first. Node B writes later, and should win. Move A\'s clock ahead.', mount(el) {
    const skew = range('A\'s clock is ahead by', 0, 200, 30, v => `${v} ms`, 5), gap = range('B writes this much later', 5, 200, 80, v => `${v} ms`, 5), out = $('div'), s = say();
    const draw = () => { const r = c.lastWriteWins(skew.v, gap.v); out.replaceChildren(bar('A wrote "red"', r.a / 400, `${r.a} ms`, r.winner === 'A' ? 'bad' : ''), bar('B wrote "blue"', r.b / 400, `${r.b} ms`, r.winner === 'B' ? 'good' : '')); s.textContent = r.winner === 'B' ? 'The database keeps "blue", the newer write. Correct, by luck: the clocks were close enough.' : 'The database keeps "red", because its timestamp is not smaller. The newer write is lost, and nobody gets an error.'; };
    skew.on(draw); gap.on(draw); el.append(skew.el, gap.el, $('p', { className: 'hint', textContent: 'Timestamps on the two writes:' }), out, s); draw();
  } },
  tail: { title: 'The slowest one decides', hint: 'Each page needs many calls. Add more, and watch what rare slowness becomes.', mount(el) {
    const n = range('Calls per page', 1, 200, 1), p = range('A call is slow', 1, 50, 10, v => `${v / 10}% of the time`), out = $('div'), s = say(); let h = 'no';
    const draw = () => { const a = c.slowPages(1, p.v / 1000), b = c.slowPages(n.v, p.v / 1000, h === 'yes'); out.replaceChildren(bar('Calls that are slow', a, `${+(a * 100).toFixed(1)}%`), bar('Pages that are slow', b, `${+(b * 100).toFixed(1)}%`, b > .2 ? 'bad' : b < .05 ? 'good' : '')); s.textContent = h === 'yes' ? 'Both copies must be slow at the same moment, which is rare. This assumes that the copies fail independently.' : b > .5 ? 'Most visitors now meet a slow page, though every service looks healthy.' : n.v === 1 ? 'With one call, the page is slow exactly as often as the call.' : 'Every call you remove helps every visitor.'; };
    const ch = choice('Hedging', [['no', 'Ask once'], ['yes', 'Ask a second copy when late']], v => { h = v; draw(); }); n.on(draw); p.on(draw); el.append(n.el, p.el, ch.el, out, s); draw();
  } },
  lamport: { title: 'Number the events', hint: 'Let A work a few times, then send a message to B.', mount(el) {
    let ev = []; const list = $('ol', { className: 'log' }), s = say();
    const draw = () => { const r = c.lamport(ev), bad = r.filter(x => x.broken).length; list.replaceChildren(...r.map(x => $('li', { className: x.broken ? 'bad' : '', textContent: x.to ? `${x.from} sends to ${x.to}. Simple counters: ${x.plain[0]} → ${x.plain[1]}. Lamport: ${x.smart[0]} → ${x.smart[1]}.` : `${x.from} works. Simple counter: ${x.plain[0]}. Lamport: ${x.smart[0]}.` }))); s.textContent = !ev.length ? 'Nothing has happened yet.' : bad ? 'With simple counters, a message seems to arrive before it was sent. Lamport numbers always go up along a message.' : 'So far, both agree. Let one side work more than the other, then send.'; };
    const add = e => () => { if (ev.length < 8) ev.push(e); else s.textContent = 'The page is full. Start again.'; if (ev.length <= 8) draw(); };
    el.append($('div', { className: 'row' }, btn('A works', add('A')), btn('B works', add('B')), btn('A sends to B', add('AB')), btn('B sends to A', add('BA')), btn('Start again', () => { ev = []; draw(); })), list, s); draw();
  } },
  columns: { title: 'Rows or columns?', hint: 'A sales table with 100 columns. How much must one question read?', mount(el) {
    const n = range('Rows', 6, 11, 9, v => num(10 ** v), .5), u = range('Columns the question uses', 1, 100, 4), q = range('Sorting and compression shrink columns', 1, 10, 3, v => `${v}×`), out = $('div'), s = say();
    const t = b => b / 2e9, tm = x => x < 1 ? `${Math.round(x * 1000)} ms` : x < 120 ? `${Math.round(x)} s` : `${Math.round(x / 60)} min`;
    const draw = () => { const r = c.scanned(10 ** n.v, 100, u.v, q.v); out.replaceChildren(bar('Stored as rows', 1, `${bytes(r.row)}, ${tm(t(r.row))}`, 'bad'), bar('Stored as columns', r.col / r.row, `${bytes(r.col)}, ${tm(t(r.col))}`, 'good')); s.textContent = `Columns read ${num(r.row / r.col)} times less. Times assume one disk reading 2 GB a second. ${u.v > 80 ? 'When you need nearly everything, the advantage is only compression.' : ''}`; };
    n.on(draw); u.on(draw); q.on(draw); el.append(n.el, u.el, q.el, out, s); draw();
  } },
  cart: { title: 'Merge two carts', hint: 'Both devices are offline and start with milk and eggs. Change each, then merge.', mount(el) {
    const base = ['milk', 'eggs'], goods = [...base, 'bread', 'jam'], side = { Phone: new Set(base), Laptop: new Set(base) }, out = $('p', { className: 'result' }), s = say(); let how = 'last';
    side.Phone.add('bread'); side.Laptop.delete('eggs');
    const draw = () => { const a = [...side.Phone], b = [...side.Laptop], m = c.mergeCarts(base, a, b, how), best = c.mergeCarts(base, a, b, 'crdt'); out.textContent = `Merged cart: ${m.join(', ') || 'empty'}`; const back = m.filter(x => !best.includes(x)), lost = best.filter(x => !m.includes(x)); s.textContent = [back.length && `Removed items came back: ${back.join(', ')}.`, lost.length && `Somebody's addition was lost: ${lost.join(', ')}.`].filter(Boolean).join(' ') || 'Every change from both devices survived.'; };
    const box = Object.entries(side).map(([name, set]) => $('fieldset', {}, $('legend', { textContent: name }), ...goods.map(g => { const i = $('input', { type: 'checkbox', checked: set.has(g) }); i.onchange = () => { i.checked ? set.add(g) : set.delete(g); draw(); }; return $('label', {}, i, ` ${g}`); })));
    el.append($('div', { className: 'two' }, ...box), choice('How to merge', [['last', 'Laptop saved last, so it wins'], ['join', 'Join both lists'], ['crdt', 'Remember removals']], v => { how = v; draw(); }).el, out, s); draw();
  } },
  quorum: { title: 'Quorum playground', hint: 'Click a node to break it.', mount(el) {
    const N = 5, up = Array(N).fill(true), w = range('W: confirmations to write', 1, N, 3), r = range('R: nodes to read', 1, N, 3), box = $('div', { className: 'nodes' }), t = say();
    const go = () => { const a = up.filter(Boolean).length, line = (ok, s) => `${ok ? '✓' : '✗'} ${s}`; box.replaceChildren(...up.map((u, i) => { const b = $('button', { type: 'button', textContent: u ? `Node ${i + 1}` : 'down', className: u ? '' : 'dead' }); b.onclick = () => { up[i] = !up[i]; go(); box.children[i].focus(); }; return b; })); t.replaceChildren(...[line(a >= w.v, `Writes ${a >= w.v ? 'work' : 'fail'}: ${a} nodes up, ${w.v} needed`), line(a >= r.v, `Reads ${a >= r.v ? 'work' : 'fail'}: ${r.v} needed`), line(w.v + r.v > N, w.v + r.v > N ? `W + R = ${w.v + r.v} is more than ${N}, so every read meets the newest confirmed write` : `W + R = ${w.v + r.v} is not more than ${N}, so a read may miss the newest write`)].map(s => $('span', { textContent: s }))); };
    w.on(go); r.on(go); el.append(box, w.el, r.el, t); go();
  } },
  ring: { title: 'Hash ring', hint: '1,000 keys. Add or remove servers and see how many must move.', mount(el) {
    const all = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], keys = Array.from({ length: 1000 }, (_, i) => `user:${i}`); let n = 4; const svg = svgEl('svg', { viewBox: '-130 -130 260 260', class: 'ring', role: 'img', 'aria-label': 'Ring showing which server owns each region' }), a = $('div'), t = say();
    const go = (prev) => { const pts = c.ring(all.slice(0, n), 24); svg.replaceChildren(...pts.map((p, i) => { const s = (i ? pts[i - 1][0] : pts.at(-1)[0] - 2 ** 32) / 2 ** 32 * 2 * Math.PI, e = p[0] / 2 ** 32 * 2 * Math.PI, P = x => `${(100 * Math.sin(x)).toFixed(2)},${(-100 * Math.cos(x)).toFixed(2)}`; return svgEl('path', { d: `M${P(s)}A100,100 0 0 1 ${P(e)}`, class: `k${all.indexOf(p[1])}`, 'stroke-width': 30, fill: 'none' }); })); const tx = svgEl('text', { 'text-anchor': 'middle', y: 8 }); tx.textContent = `${n} servers`; svg.append(tx);
      if (prev) { const A = c.ring(all.slice(0, prev)), B = c.ring(all.slice(0, n)), m = keys.filter(k => c.owner(A, k) !== c.owner(B, k)).length / 1000, o = keys.filter(k => c.hash(k) % prev !== c.hash(k) % n).length / 1000; a.replaceChildren(bar('Ring: keys moved', m, pct(m), 'good'), bar('hash % N: keys moved', o, pct(o), 'bad')); t.textContent = `From ${prev} to ${n} servers. Each moved key is a cache miss, or data to copy.`; } else t.textContent = 'Each colour is a server. Many small pieces keep the load even.'; };
    el.append($('div', { className: 'row' }, btn('Add a server', () => { if (n < 8) go(n++); }), btn('Remove a server', () => { if (n > 2) go(n--); })), svg, a, t); go(); } },
  raft: { title: 'Run an election', hint: 'Click nodes to crash or revive them, and try to write.', mount(el) {
    const nodes = Array.from({ length: 5 }, () => ({ up: true, log: 0 })); let term = 1, leader = 0, committed = 0; const box = $('div', { className: 'nodes' }), log = $('ol', { className: 'log' }); log.setAttribute('aria-live', 'polite');
    const note = s => { log.prepend($('li', { textContent: s })); while (log.children.length > 5) log.lastChild.remove(); };
    const elect = () => { const up = nodes.map((n, i) => i).filter(i => nodes[i].up); if (leader !== null && nodes[leader].up && up.length >= 3) return; if (up.length < 3) { if (leader !== null) note(`Only ${up.length} of 5 nodes are up. No majority, so no leader.`); leader = null; return; } term++; const best = up.reduce((b, i) => nodes[i].log > nodes[b].log ? i : b, up[0]); leader = best; note(`Term ${term}: node ${best + 1} wins. Its log has all ${committed} committed entries.`); up.forEach(i => { nodes[i].log = nodes[best].log; }); };
    const draw = () => box.replaceChildren(...nodes.map((n, i) => { const b = $('button', { type: 'button', className: !n.up ? 'dead' : i === leader ? 'lead' : '' }, $('strong', { textContent: n.up ? `Node ${i + 1}` : 'down' }), $('small', { textContent: i === leader ? 'leader' : `log: ${n.log}` })); b.onclick = () => { n.up = !n.up; note(n.up ? `Node ${i + 1} is back.` : `Node ${i + 1} crashed.`); const before = leader; elect(); if (n.up && leader !== null && leader === before) n.log = nodes[leader].log; draw(); box.children[i].focus(); }; return b; }));
    const write = () => { if (leader === null) note('Write refused: there is no leader. Better no answer than a wrong one.'); else { nodes.forEach(n => { if (n.up) n.log++; }); nodes.forEach(n => { if (n.up) n.log = nodes[leader].log; }); committed = nodes[leader].log; note(`Entry ${committed} stored on ${nodes.filter(n => n.up).length} of 5. Committed.`); } draw(); };
    el.append(box, btn('Write something', write), log); note('Term 1: node 1 is the leader.'); draw(); } },
  retries: { title: 'Retry storm', hint: 'The service is slow between 10 s and 20 s. Then it is fixed. Does it recover?', mount(el) {
    const svg = svgEl('svg', { viewBox: '0 0 600 200', class: 'chart', role: 'img', 'aria-label': 'Successful answers over time' }), t = say(), T = { instant: 'The fault is fixed at 20 s, but the service never recovers. Retries alone keep it overloaded. This is a metastable failure.', backoff: 'Surprised? Backoff spreads retries out, but the same number still arrives, so here it does not recover either. Backoff needs a limit as well.', budget: 'Retries may add at most 10%. Recovery is immediate.', none: 'With no retries, it recovers at once. But every brief error reaches a user.' };
    const go = m => { const d = c.retryStorm(m), Y = v => 190 - Math.min(v, 300) / 300 * 180, L = a => a.map((v, i) => `${i * 600 / 69},${Y(v)}`).join(' '); svg.replaceChildren(svgEl('rect', { x: 87, y: 0, width: 87, height: 190, class: 'zone' }), svgEl('polyline', { points: L(d.arrivals), class: 'l2', fill: 'none' }), svgEl('polyline', { points: L(d.good), class: 'l1', fill: 'none' }), ...[['fault', 95, 18, ''], ['all requests', 430, Math.max(20, Y(d.arrivals.at(-1)) - 10), 'l2t'], ['useful answers', 430, Y(d.good.at(-1)) + 24, 'l1t']].map(([s, x, y, k]) => { const e = svgEl('text', { x, y: Math.min(y, 196), class: k }); e.textContent = s; return e; })); t.textContent = T[m]; };
    const s = choice('Retry policy', [['instant', 'Retry at once'], ['backoff', 'Backoff'], ['budget', 'Budget'], ['none', 'No retries']], go); el.append(s.el, svg, t); go('instant'); } },
  slo: { title: 'Error budget', hint: 'How much failure may you have?', mount(el) {
    const A = [99, 99.5, 99.9, 99.95, 99.99, 99.999], a = range('Target', 0, 5, 2, v => A[v] + '%'), n = range('Services in a row', 1, 20, 1), t = say(), o = $('div', { className: 'facts' });
    const time = m => m >= 1440 ? `${(m / 1440).toFixed(1)} days` : m >= 60 ? `${(m / 60).toFixed(1)} hours` : m >= 1 ? `${m.toFixed(1)} min` : `${(m * 60).toFixed(0)} s`;
    const go = () => { const x = (A[a.v] / 100) ** n.v, d = 1 - x; o.replaceChildren(...[['Combined', `${(x * 100).toFixed(3)}%`], ['Down per month', time(43200 * d)], ['Down per year', time(525600 * d)]].map(([k, v]) => $('div', {}, $('b', { textContent: v }), $('span', { textContent: k })))); t.textContent = n.v > 1 ? `${n.v} services that must all work, each at ${A[a.v]}%. Every one you add costs you.` : 'Now add services in a row and watch the promise shrink.'; };
    a.on(go); n.on(go); el.append(a.el, n.el, o, t); go(); } },
  bucket: { title: 'Token bucket', hint: 'The bucket holds 10 and refills 1 each second. Be impatient.', mount(el) {
    const b = new c.Bucket(10, 1, performance.now() / 1000), box = $('div', { className: 'tokens' }), log = $('div', { className: 'ticks' }), t = say(); let ok = 0, no = 0;
    const draw = () => { b.refill(performance.now() / 1000); box.replaceChildren(...Array.from({ length: 10 }, (_, i) => $('i', { className: i < Math.floor(b.tokens) ? 'on' : '' }))); t.textContent = `${Math.floor(b.tokens)} tokens. ${ok} allowed, ${no} refused with 429.`; };
    const send = k => { for (let i = 0; i < k; i++) { const y = b.take(performance.now() / 1000); y ? ok++ : no++; log.append($('i', { className: y ? 'ok' : 'no' })); if (log.children.length > 40) log.firstChild.remove(); } draw(); };
    el.append(box, $('div', { className: 'row' }, btn('Send 1', () => send(1)), btn('Send 15 at once', () => send(15))), log, t); draw(); live(el, 250, draw); } },
  bloom: { title: 'Bloom filter', hint: 'Add words, then ask about words you never added. Can you fool it?', mount(el) {
    let b = new c.Bloom(48, 3); const added = new Set(), grid = $('div', { className: 'bits' }), id = `r${++uid}`, inp = $('input', { type: 'text', id, maxLength: 24, value: 'metro' }), t = say();
    const draw = (hi = []) => grid.replaceChildren(...Array.from(b.bits, (x, i) => $('i', { className: (x ? 'on ' : '') + (hi.includes(i) ? 'hi' : '') }))), W = () => inp.value.trim().toLowerCase();
    const add = w => { b.add(w); added.add(w); };
    el.append($('div', { className: 'row' }, $('label', { htmlFor: id, textContent: 'Word' }), inp, btn('Add', () => { if (W()) { add(W()); draw(b.slots(W())); t.textContent = `"${W()}" switched on its 3 lamps.`; } }), btn('Seen it?', () => { if (!W()) return; const h = b.has(W()); draw(b.slots(W())); t.textContent = !h ? `"${W()}": definitely not. One of its lamps is off.` : added.has(W()) ? `"${W()}": probably yes. (It is.)` : `"${W()}": probably yes. But you never added it! A false positive.`; }), btn('Reset', () => { b = new c.Bloom(48, 3); added.clear(); draw(); t.textContent = 'Empty.'; })), grid, t);
    ['train', 'ticket', 'station', 'tunnel', 'platform', 'signal'].forEach(add); draw(); t.textContent = 'It already holds: train, ticket, station, tunnel, platform, signal.'; } },
  batching: { title: 'Fill the GPU', hint: 'Eight requests, four seats. Each row is a seat and each block is a request.', mount(el) {
    const L = [3, 12, 4, 5, 9, 2, 6, 3], g = $('div', { className: 'gantt' }), t = say(), go = m => { const r = c.batch(L, 4, m === 'cont'); g.replaceChildren(...r.jobs.map((j, i) => $('i', { className: `k${i}`, textContent: i + 1, style: `grid-row:${j.seat + 1};grid-column:${j.start + 1}/span ${j.len}` }))); t.textContent = m === 'cont' ? `Done in ${r.total} steps. A new request takes each seat the moment it is free.` : `Done in ${r.total} steps. Short requests wait for the longest in their group, and the seats stay empty.`; };
    const s = choice('Batching', [['static', 'Wait for the group'], ['cont', 'Continuous']], go); el.append(s.el, g, t); go('static'); } },
  route: { title: 'Cause a traffic jam', hint: 'Click a road: once for a jam, twice to close it, three times to clear it.', mount(el) {
    const W = 12, N = 84, from = 24, to = 35, cost = Array(N).fill(1); [17, 29, 41, 53, 30, 31].forEach(i => { cost[i] = 5; }); let guided = false;
    const g = $('div', { className: 'roads' }), t = say(), s = choice('Search method', [['all', 'Search everywhere (Dijkstra)'], ['aim', 'Aim for the goal (A*)']], k => { guided = k === 'aim'; go(); });
    const cells = cost.map((_, i) => { const b = $('button', { type: 'button' }); b.onclick = () => { if (i === from || i === to) return; cost[i] = cost[i] === 1 ? 5 : cost[i] === 5 ? Infinity : 1; go(); }; g.append(b); return b; });
    const go = () => { const r = c.route(W, 7, cost, from, to, guided); cells.forEach((b, i) => { const k = cost[i] === Infinity ? 'closed' : cost[i] === 5 ? 'jam' : ''; b.className = [k, r.looked.has(i) ? 'seen' : '', r.path.includes(i) ? 'way' : ''].join(' '); b.textContent = i === from ? 'A' : i === to ? 'B' : k === 'closed' ? '×' : ''; b.setAttribute('aria-label', `Row ${(i / W | 0) + 1}, column ${i % W + 1}: ${i === from ? 'start' : i === to ? 'goal' : k || 'clear'}${r.path.includes(i) ? ', on the route' : ''}`); }); t.textContent = r.path.length ? `${r.time} minutes. The search looked at ${r.looked.size} of ${N} places. Both methods find a fastest route, but one does less work.` : 'No way through. You closed the whole city.'; };
    el.append(s.el, g, t); go(); } },
  styles: { title: 'Which style fits?', hint: 'Choose up to three priorities.', mount(el) {
    const Q = ['Low cost', 'Simplicity', 'Fast, independent releases', 'Huge scale', 'Sudden spikes', 'Survives failures', 'Easy transactions', 'Custom per customer'], S = { 'Modular monolith': [5, 5, 2, 1, 1, 1, 5, 2], Microkernel: [5, 4, 3, 1, 1, 1, 5, 5], 'Service-based': [4, 4, 4, 3, 2, 4, 4, 2], 'Event-driven': [2, 1, 4, 5, 4, 5, 1, 3], 'Space-based': [1, 1, 3, 5, 5, 3, 2, 1], Microservices: [1, 1, 5, 5, 5, 5, 1, 3] };
    const on = new Set([0, 6]), box = $('div', { className: 'chips' }), a = $('div'), t = say();
    const go = () => { box.replaceChildren(...Q.map((q, i) => { const b = $('button', { type: 'button', textContent: q }); b.setAttribute('aria-pressed', on.has(i)); b.onclick = () => { if (on.has(i)) on.delete(i); else if (on.size < 3) on.add(i); else { t.textContent = 'Three is the limit. Everything is a trade-off, so drop one first.'; return; } go(); box.children[i].focus(); }; return b; })); const n = on.size || 1, r = Object.entries(S).map(([k, v]) => [k, [...on].reduce((x, i) => x + v[i], 0) / n / 5]).sort((x, y) => y[1] - x[1]); a.replaceChildren(...r.map(([k, v], i) => bar(k, v, pct(v), i ? '' : 'good'))); t.textContent = on.size ? `${r[0][0]} fits best by these rough ratings. Now argue against it.` : 'Choose something that matters.'; }; el.append(box, a, t); go(); } },
};
