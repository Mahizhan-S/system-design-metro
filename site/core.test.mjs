import { test } from 'node:test';
import { scenes } from './src/scenes.js'; import { parseScene, replaced, layTracks } from './src/stage.js'; import { kinds } from './src/art.js'; import { readdirSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import * as c from './src/core.js';
test('cache: bigger and more skewed means more hits', () => {
  const small = c.cacheHitRate({ size: 10, skew: 1 }), big = c.cacheHitRate({ size: 80, skew: 1 });
  assert.ok(big > small);
  assert.ok(c.cacheHitRate({ size: 20, skew: 1.4 }) > c.cacheHitRate({ size: 20, skew: 0 }));
  assert.equal(c.cacheHitRate({ size: 0, skew: 1 }), 0);
  assert.ok(Math.abs(c.cacheHitRate({ size: 100, skew: 0 }) - 0.5) < 0.05);
});
test('ring moves about 1/N of keys, modulo moves most', () => {
  const keys = Array.from({ length: 5000 }, (_, i) => `k${i}`), a = c.ring(['A', 'B', 'C', 'D']), b = c.ring(['A', 'B', 'C', 'D', 'E']);
  const moved = keys.filter(k => c.owner(a, k) !== c.owner(b, k));
  assert.ok(moved.length / 5000 > 0.1 && moved.length / 5000 < 0.3, String(moved.length));
  assert.ok(moved.every(k => c.owner(b, k) === 'E'));
  assert.ok(keys.filter(k => c.hash(k) % 4 !== c.hash(k) % 5).length / 5000 > 0.7);
});
test('instant retries keep the service down after the fault ends; a budget recovers', () => {
  const end = m => c.retryStorm(m).good.at(-1);
  assert.ok(end('instant') < 60, String(end('instant')));
  assert.ok(end('budget') > 79); assert.ok(end('none') > 79);
});
test('token bucket allows the burst, then the steady rate', () => {
  const b = new c.Bucket(5, 1); let ok = 0;
  for (let i = 0; i < 10; i++) ok += b.take(0);
  assert.equal(ok, 5); assert.equal(b.take(0.5), false); assert.equal(b.take(1), true); assert.equal(b.take(1), false);
});
test('bloom filter never forgets', () => {
  const b = new c.Bloom(64, 3), w = ['ana', 'bo', 'cy', 'dee']; w.forEach(x => b.add(x));
  assert.ok(w.every(x => b.has(x))); assert.equal(new c.Bloom().has('ana'), false);
});
test('continuous batching finishes sooner', () => {
  const l = [2, 9, 3, 4, 8, 2, 3, 2]; assert.ok(c.batch(l, 4, true).total < c.batch(l, 4, false).total);
});
test('balancer skips dead servers', () => {
  const r = c.rng(1);
  for (const a of ['round', 'random', 'two', 'least']) for (let i = 0; i < 50; i++) assert.notEqual(c.pick(a, [0, null, 3], i, r), 1);
  assert.equal(c.pick('least', [null, null], 0, r), -1);
});
test('route: A* finds an equally fast route and looks at fewer places', () => {
  const r = c.rng(3);
  for (let n = 0; n < 60; n++) {
    const cost = Array.from({ length: 84 }, () => { const x = r(); return x < 0.12 ? Infinity : x < 0.3 ? 5 : 1; }); cost[24] = cost[35] = 1;
    const a = c.route(12, 7, cost, 24, 35, false), b = c.route(12, 7, cost, 24, 35, true);
    assert.equal(a.time, b.time); assert.ok(b.looked.size <= a.looked.size);
    if (a.time < Infinity) assert.equal(a.path.slice(1).reduce((s, i) => s + cost[i], 0), a.time); else assert.equal(a.path.length, 0);
  }
});
function greedy(seed) { // buys whatever most improves the next day, as a thoughtful player would
  const g = c.newGame(), r = c.rng(seed);
  while (!g.over) {
    for (;;) {
      const d = c.DAYS[g.day], now = c.runDay(g.own, d).served; if (now >= 0.98) break;
      const opts = Object.keys(c.SHOP).filter(k => g.money >= c.SHOP[k].price && g.own[k] < c.SHOP[k].max)
        .map(k => [k, c.runDay({ ...g.own, [k]: g.own[k] + 1 }, d).served - now + r() * 1e-6]).sort((a, b) => b[1] - a[1]);
      if (!opts.length || opts[0][1] < 1e-4) break; c.buy(g, opts[0][0]);
    }
    c.play(g);
  }
  return g;
}
test('game: doing nothing loses, thinking wins, and it is not trivial', () => {
  const idle = c.newGame(); while (!idle.over) c.play(idle);
  assert.equal(idle.over, 'lost');
  const g = greedy(1); assert.equal(g.over, 'won', JSON.stringify([g.happy, g.own]));
  let wins = 0; for (let s = 0; s < 200; s++) { const q = c.newGame(), r = c.rng(s), k = Object.keys(c.SHOP); while (!q.over) { for (let i = 0; i < 3; i++) c.buy(q, k[Math.floor(r() * k.length)]); c.play(q); } wins += q.over === 'won'; }
  console.log(`greedy happy ${g.happy}, served ${g.log.map(x => Math.round(x.served * 100))}, idle lasted ${idle.day} days, random play wins ${wins}/200`);
  assert.ok(wins < 100);
});
test('clocks and isolation levels', () => {
  assert.equal(c.lastWriteWins(30, 80).winner, 'B'); assert.equal(c.lastWriteWins(100, 80).winner, 'A');
  const ok = w => ['rc', 'si', 'ser'].map(l => c.collide(w, l).ok);
  assert.deepEqual(ok('stock'), [false, true, true]); assert.deepEqual(ok('rota'), [false, false, true]); assert.deepEqual(ok('report'), [false, true, true]);
});
test('tail latency, Lamport clocks, columns and carts', () => {
  assert.equal(Math.round(c.slowPages(100, .01) * 100), 63); assert.ok(c.slowPages(100, .01, true) < .011);
  const r = c.lamport(['A', 'A', 'AB', 'BA']); assert.ok(r[2].broken); assert.ok(r.every(x => !x.to || x.smart[1] > x.smart[0]));
  const s = c.scanned(1e9, 100, 4, 1); assert.equal(s.row / s.col, 25);
  const base = ['milk', 'eggs'], m = h => c.mergeCarts(base, ['milk', 'eggs', 'bread'], ['milk'], h).join();
  assert.deepEqual([m('last'), m('join'), m('crdt')], ['milk', 'milk,eggs,bread', 'milk,bread']);
});
test('every diagram is wired like a real system', () => {
  const bad = [];
  for (const [slug, sc] of Object.entries(scenes)) {
    const { nodes, steps } = parseScene(sc), gone = replaced(steps), into = {}, out = {}, seen = new Set(), pair = (a, b) => [a, b].sort().join('|'); let alive = new Set();
    steps.forEach((s, i) => {
      for (const x of [...s.routes.flatMap(r => r.stops), ...s.bad, ...s.hot, ...Object.keys(s.note), ...s.cut.flatMap(e => e.split('|'))]) if (!nodes[x]) bad.push(`${slug} ${i + 1}: unknown ${x}`); else seen.add(x);
      for (const e of s.cut) if (!alive.has(e)) bad.push(`${slug} ${i + 1}: nothing to cut at ${e}`);
      gone[i].forEach(e => alive.delete(e)); for (const { stops } of s.routes) stops.forEach((b, j) => { if (!j) return; const a = stops[j - 1]; (out[a] ??= new Set()).add(b); (into[b] ??= new Set()).add(a); alive.add(pair(a, b)); });
      for (const r of s.routes) { const p = r.stops; if (/^(user|phone)/.test(p[0]) && p.length > 3 && p[0] === p.at(-1) && p[1] !== p.at(-2)) bad.push(`${slug} ${i + 1}: the answer skips ${p[1]}`); }
    });
    for (const id in nodes) { const k = id.replace(/\d+$/, ''), others = x => [...(x[id] ?? [])].filter(y => !/^(user|phone|you)/.test(y));
      if (!seen.has(id)) bad.push(`${slug}: ${id} never appears`);
      if (k === 'q' && !(into[id] && out[id])) bad.push(`${slug}: queue ${id} needs someone who fills it and someone who empties it`);
      if (k === 'cdn' && !others(out).length && !others(into).length) bad.push(`${slug}: CDN ${id} has no origin`); }
    // Copies with the same name ("App 1", "App 2") must reach the same data.
    for (const kind of ['app', 'lb']) { const same = Object.values(nodes).filter(n => new RegExp(`^${kind}\\d`).test(n.id) && /^(App|Server|Gateway) \d/.test(n.label)), data = n => [...(out[n.id] ?? [])].filter(x => /^(db|cache|q|st)/.test(x)).sort().join(); if (new Set(same.map(data)).size > 1) bad.push(`${slug}: ${same.map(n => `${n.id} reaches ${data(n) || 'nothing'}`).join(', ')}`); }
  }
  assert.deepEqual(bad, []);
});
test('no diagram has tracks that cross, join or run behind a block', () => {
  const bad = [], key = (a, b) => [a, b].sort().join('|');
  for (const [slug, sc] of Object.entries(scenes)) {
    const { nodes, steps } = parseScene(sc), list = Object.values(nodes), cells = list.map(n => `${n.c},${n.r}`);
    if (new Set(cells).size < cells.length) bad.push(`${slug}: two blocks in one cell`);
    for (const n of list) { const k = n.id.replace(/\d+$/, ''); if (!kinds.includes(k)) bad.push(`${slug}: no picture for "${k}"`); }
    for (const k of ['c', 'r']) { const v = [...new Set(list.map(n => n[k]))].sort(); for (const n of list) n[k] = v.indexOf(n[k]); } // empty rows are not drawn
    const gone = replaced(steps), alive = new Set(), tracks = layTracks(nodes, steps), parts = t => t.slice(1).map((q, i) => [t[i], q]), flat = ([p, q]) => p[1] === q[1];
    const between = (x, a, b, room = 0) => x > Math.min(a, b) - room && x < Math.max(a, b) + room;
    steps.forEach((s, i) => {
      gone[i].forEach(e => alive.delete(e)); for (const r of s.routes) r.stops.forEach((x, j) => j && alive.add(key(r.stops[j - 1], x)));
      const on = [...alive];
      on.forEach((e, a) => { for (const one of parts(tracks[e])) {
        const k = flat(one) ? 1 : 0, j = 1 - k, ends = e.split('|');
        for (const n of list) if (!ends.includes(n.id) && Math.abs([n.c, n.r][k] - one[0][k]) < .3 && between([n.c, n.r][j], one[0][j], one[1][j], .3)) bad.push(`${slug} ${i + 1}: ${e} runs behind ${n.id}`);
        for (const f of on.slice(a + 1)) for (const two of parts(tracks[f])) {
          if (flat(one) === flat(two)) { const from = Math.max(Math.min(one[0][j], one[1][j]), Math.min(two[0][j], two[1][j])), to = Math.min(Math.max(one[0][j], one[1][j]), Math.max(two[0][j], two[1][j])); if (Math.abs(one[0][k] - two[0][k]) < .05 && to - from > .02) bad.push(`${slug} ${i + 1}: ${e} and ${f} join`); }
          else { const [h, v] = flat(one) ? [one, two] : [two, one], x = v[0][0], y = h[0][1]; if (between(x, h[0][0], h[1][0], 1e-6) && between(y, v[0][1], v[1][1], 1e-6) && !list.some(n => Math.hypot(n.c - x, n.r - y) < .34)) bad.push(`${slug} ${i + 1}: ${e} and ${f} cross`); }
        } } });
    });
  }
  assert.deepEqual([...new Set(bad)], []);
});
test('a track is taken away when a new block comes between its ends', () => {
  const sc = { n: 'user:U@0,0 app:A@1,0 lb:L@2,0', s: [['a', '', 'user>app'], ['b', '', 'user>lb>app'], ['c', '', 'user>lb', { cut: 'app-lb' }]] };
  const gone = replaced(parseScene(sc).steps).map(x => [...x].map(e => e.split('|').sort().join('|'))); assert.deepEqual(gone[0], []); assert.deepEqual(gone[1], ['app|user']); assert.ok(gone[2].includes('app|lb'));
});
test('old saved progress still loads', async () => {
  const kept = { 'sdm-done': '["07-caching"]', 'sdm-best': '480', 'sdm-cards': '"broken"' };
  globalThis.localStorage = { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = String(v); } }; globalThis.document = { documentElement: { hasAttribute: () => false } };
  const { store } = await import('./src/store.js');
  assert.deepEqual(store.get('progress'), { '07-caching': 1 }); assert.deepEqual(store.get('best'), { launch: 480 }); assert.deepEqual(store.get('cards', {}), {});
  delete globalThis.localStorage; delete globalThis.document;
});
test('every script can be read by the browser', () => {
  for (const f of readdirSync(new URL('./src/', import.meta.url)).filter(f => f.endsWith('.js'))) execFileSync(process.execPath, ['--check', new URL(`./src/${f}`, import.meta.url).pathname]);
});
