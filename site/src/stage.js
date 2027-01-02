// The animated isometric diagram at the top of each lesson. Scene data is in scenes.js.
import { A, B, P, art, platform, tree } from './art.js';

const NS = 'http://www.w3.org/2000/svg';
const S = (t, a = {}, ...k) => { const e = document.createElementNS(NS, t); for (const i in a) e.setAttribute(i, a[i]); e.append(...k); return e; };
const raw = (html, a = {}) => { const g = S('g', a); g.innerHTML = html; return g; };
const key = (a, b) => [a, b].sort().join('|');
const CELL = 190, SIDE = 0.15;

export const parseScene = scene => {
  const nodes = {};
  for (const part of scene.n.split(/ (?=[a-z]+\d*:)/)) { const [, id, label, c, r] = part.match(/^([a-z]+\d*):(.*)@(\d),(\d)$/); nodes[id] = { id, label, c: +c, r: +r }; }
  const steps = scene.s.map(([t, x, r, o = {}]) => ({ t, x, routes: (r || '').split(';').filter(Boolean).map(s => ({ kind: s[0] === '!' ? 'fail' : s[0] === '~' ? 'slow' : 'ok', stops: s.replace(/^[!~]/, '').split('>') })), bad: (o.bad ?? '').split(' ').filter(Boolean), hot: (o.hot ?? '').split(' ').filter(Boolean), off: (o.off ?? '').split(' ').filter(Boolean), cut: (o.cut ?? '').split(' ').filter(Boolean).map(e => key(...e.split('-'))), note: o.note ?? {} }));
  return { nodes, steps };
};

/** Choose a route along the grid: short, few bends, never through another platform, and not on top of another track. */
export function findTrack(a, b, nodes, used, cols = 5, rows = 3) {
  // A track may leave a block a little beside its middle, so that two tracks on one side stay two tracks.
  const all = [], P = [0, -SIDE, SIDE], lanes = n => Array.from({ length: n + 1 }, (_, i) => i - 0.5).flatMap(v => P.map(s => v + s));
  for (const s of P) { if (a.r === b.r) all.push([[a.c, a.r + s], [b.c, b.r + s]]); if (a.c === b.c) all.push([[a.c + s, a.r], [b.c + s, b.r]]);
    for (const t of P) { if (a.c !== b.c && a.r !== b.r) all.push([[a.c, a.r + s], [b.c + t, a.r + s], [b.c + t, b.r]], [[a.c + s, a.r], [a.c + s, b.r + t], [b.c, b.r + t]]);
      for (const v of lanes(cols)) all.push([[a.c, a.r + s], [v, a.r + s], [v, b.r + t], [b.c, b.r + t]]);
      for (const v of lanes(rows)) all.push([[a.c + s, a.r], [a.c + s, v], [b.c + t, v], [b.c + t, b.r]]); } }
  const segs = p => p.slice(1).map((q, i) => [p[i], q]).filter(([p0, q]) => p0[0] !== q[0] || p0[1] !== q[1]);
  const between = (v, p, q) => v > Math.min(p, q) - 0.3 && v < Math.max(p, q) + 0.3;
  const cost = p => { let s = p.length * 0.15; for (const [u, v] of segs(p)) { const flat = u[1] === v[1], k = flat ? 1 : 0, j = 1 - k; s += Math.abs(u[j] - v[j]);
    for (const n of nodes) if (n !== a && n !== b) { const q = [n.c, n.r]; if (Math.abs(q[k] - u[k]) < 0.3 && between(q[j], u[j], v[j])) s += 20;
      // The name of a block hangs on this side of it, and would hide the track.
      else { const d = u[k] - q[k], m = q[j] + 0.3; if (d > 0.28 && d < 0.52 && m > Math.min(u[j], v[j]) && m < Math.max(u[j], v[j])) s += d < 0.45 ? 1.6 : 0.5;
        // Just behind a block, its picture would hide the track.
        if (d < -0.28 && d > -0.42 && q[j] - 0.1 > Math.min(u[j], v[j]) && q[j] - 0.1 < Math.max(u[j], v[j])) s += 1.6; } }
    s += Math.abs(u[k] * 2 - Math.round(u[k] * 2)) * 1.2;
    for (const [x, y] of used) { if ((x[1] === y[1]) === flat) { if (Math.abs(x[k] - u[k]) < 0.1) { const o = Math.min(Math.max(u[j], v[j]), Math.max(x[j], y[j])) - Math.max(Math.min(u[j], v[j]), Math.min(x[j], y[j])); if (o > 0) s += 1 + o * 5; } }
      // Crossing another track looks like a junction, so go around when that is possible.
      else if (x[j] > Math.min(u[j], v[j]) && x[j] < Math.max(u[j], v[j]) && u[k] > Math.min(x[k], y[k]) && u[k] < Math.max(x[k], y[k])) s += 4; } } return s; };
  const best = all.map(p => [cost(p), p]).sort((x, y) => x[0] - y[0])[0][1];
  used.push(...segs(best));
  return best.filter((p, i) => !i || p[0] !== best[i - 1][0] || p[1] !== best[i - 1][1]);
}

/** Lay all tracks of a scene. Each is laid again a few times, while the others stay, until they keep out of each other's way. Only tracks that are visible together can be in the way. */
export function layTracks(nodes, steps) {
  const list = Object.values(nodes), gone = replaced(steps), now = new Set(), co = {}, tracks = {}, segs = p => p.slice(1).map((q, i) => [p[i], q]);
  steps.forEach((s, i) => { gone[i].forEach(e => now.delete(e)); for (const r of s.routes) r.stops.forEach((x, j) => { if (j) now.add(key(r.stops[j - 1], x)); }); for (const a of now) for (const b of now) if (a !== b) (co[a] ??= new Set()).add(b); });
  const keys = [...new Set(steps.flatMap(s => s.routes.flatMap(r => r.stops.slice(1).map((x, j) => key(r.stops[j], x)))))];
  for (let round = 0; round < 5; round++) for (const k of keys) { const [p, q] = k.split('|'); tracks[k] = findTrack(nodes[p], nodes[q], list, Object.keys(tracks).filter(e => co[k]?.has(e)).flatMap(e => segs(tracks[e]))); }
  return tracks;
}

/** When a step puts a new block between two others, the old direct track is taken away. Background work never replaces anything. Returns those tracks for each step. */
export function replaced(steps) {
  const first = {}, last = {}; return steps.map((s, k) => {
    for (const x of [...s.routes.flatMap(r => r.stops), ...s.bad, ...s.hot, ...s.off, ...Object.keys(s.note)]) first[x] ??= k;
    const out = [...s.cut]; for (const { stops, kind } of s.routes) if (kind !== 'slow') for (let i = 0; i < stops.length; i++) for (let j = i + 2; j < stops.length; j++) { const e = key(stops[i], stops[j]), mid = stops.slice(i + 1, j); if (e in last && !mid.includes(stops[i]) && !mid.includes(stops[j]) && mid.some(m => first[m] > last[e])) out.push(e); }
    for (const e of out) delete last[e];
    for (const { stops } of s.routes) stops.forEach((x, j) => { if (j) last[key(stops[j - 1], x)] = k; }); return out; });
}

/** Build the picture. Returns the svg and functions to choose a step and to move the trains. */
export function world(scene, { tall = false, labels = true, whole = false } = {}) {
  const { nodes, steps } = parseScene(scene), list = Object.values(nodes), used = [], edges = {};
  // Close up empty rows and columns, so that the picture fills its frame.
  for (const k of ['c', 'r']) { const v = [...new Set(list.map(n => n[k]))].sort(); for (const n of list) n[k] = v.indexOf(n[k]); }
  const F = tall ? 20 : 21, wide = s => [...s].reduce((a, c) => a + (/[A-Z@%+]/.test(c) ? 0.72 : /[mw0-9]/.test(c) ? 0.64 : /[ .,:;'ijl|!]/.test(c) ? 0.34 : 0.56), 0) * F;
  const at = tall ? (c, r) => [100 + r * 190, 100 + c * 184] : (c, r) => P(c * CELL, r * CELL);
  for (const n of list) [n.x, n.y] = at(n.c, n.r);
  const cs = list.map(n => n.c), rs = list.map(n => n.r), c0 = Math.min(...cs), c1 = Math.max(...cs), r0 = Math.min(...rs), r1 = Math.max(...rs), M = whole ? 0.52 : 0.85;
  const laid = Object.entries(layTracks(nodes, steps)), bends = laid.flatMap(([, way]) => way.map(p => at(...p))), bx = bends.map(p => p[0]);
  let X0, Y0, W, T;
  if (tall) { const x0 = Math.min(...list.map(n => n.x - 100), ...bx.map(x => x - 14)), x1 = Math.max(...list.map(n => n.x + 100), ...bx.map(x => x + 14)); W = Math.max(500, x1 - x0); X0 = (x0 + x1 - W) / 2; Y0 = Math.min(...list.map(n => n.y)) - 96; T = Math.max(...list.map(n => n.y)) + 116 - Y0; }
  else { const half = n => Math.max(104, labels ? wide(n.label) / 2 + 24 : 0), x0 = Math.min(...list.map(n => n.x - half(n)), ...bx.map(x => x + 8)), x1 = Math.max(...list.map(n => n.x + half(n)), ...bx.map(x => x - 8)), y0 = Math.min(...list.map(n => n.y)) - 104, y1 = Math.max(...list.map(n => n.y)) + 116; W = Math.max(820, x1 - x0); X0 = (x0 + x1 - W) / 2; T = Math.max(540, y1 - y0); Y0 = (y0 + y1 - T) / 2; if (whole) { const q = [at(c0 - M, r1 + M), at(c1 + M, r0 - M), at(c0 - M, r0 - M), at(c1 + M, r1 + M)]; X0 = q[0][0] - 4; W = q[1][0] - X0 + 4; Y0 = Math.min(q[2][1], y0 - 10); T = q[3][1] + 26 - Y0; } }
  const svg = S('svg', { viewBox: [X0, Y0, W, T].map(Math.round).join(' '), role: 'img' }), gB = S('g', { class: 'board' }), gT = S('g'), gM = S('g'), gN = S('g'), gL = S('g');
  svg.append(gB, gT, gM, gN, gL);

  // Floor: a slab with a grid, like a model railway board.
  if (!tall) {
    const q = [[c0 - M, r0 - M], [c1 + M, r0 - M], [c1 + M, r1 + M], [c0 - M, r1 + M]].map(p => at(...p)), s = (a, d = 0) => a.map(([x, y]) => `${x},${y + d}`).join(' ');
    gB.append(S('polygon', { class: 'bl', points: s([q[3], q[2]]) + ' ' + s([q[2], q[3]], 20) }), S('polygon', { class: 'br', points: s([q[2], q[1]]) + ' ' + s([q[1], q[2]], 20) }), S('polygon', { class: 'bt', points: s(q) }));
    let d = ''; const line = (a, b) => { const p = at(...a), o = at(...b); d += `M${p}L${o}`; };
    for (let c = Math.ceil((c0 - M) * 4) / 4; c < c1 + M; c += 0.25) line([c, r0 - M], [c, r1 + M]); for (let r = Math.ceil((r0 - M) * 4) / 4; r < r1 + M; r += 0.25) line([c0 - M, r], [c1 + M, r]);
    gB.append(S('path', { class: 'grid', d }));
  } else { let d = ''; for (let y = Math.ceil(Y0 / 30) * 30; y < Y0 + T; y += 30) for (let x = Math.ceil(X0 / 30) * 30; x < X0 + W; x += 30) d += `M${x} ${y}h.01`; gB.append(S('path', { class: 'grid dotty', d })); }

  // Tracks with softened corners.
  const curve = p => { const k = 0.16; let d = `M${at(...p[0])}`; for (let i = 1; i < p.length - 1; i++) { const near = o => { const L = Math.hypot(o[0] - p[i][0], o[1] - p[i][1]), f = Math.min(k, L / 2) / L; return at(p[i][0] + (o[0] - p[i][0]) * f, p[i][1] + (o[1] - p[i][1]) * f); }; d += `L${near(p[i - 1])}Q${at(...p[i])} ${near(p[i + 1])}`; } return d + `L${at(...p.at(-1))}`; };
  for (const [k, way] of laid) { const p = k.split('|')[0], d = curve(way); used.push(...way.slice(1).map((q, i) => [way[i], q])); const bed = S('path', { class: 'bed', d }), path = S('path', { class: 'rail', d }); edges[k] = { from: p, path, g: S('g', { class: 'edge off' }, bed, path) }; gT.append(edges[k].g); }

  // Trees on empty ground.
  if (!tall) { const free = (c, r) => list.every(n => Math.hypot(n.c - c, n.r - r) > 0.8) && used.every(([u, v]) => { const x = Math.max(Math.min(u[0], v[0]), Math.min(c, Math.max(u[0], v[0]))), y = Math.max(Math.min(u[1], v[1]), Math.min(r, Math.max(u[1], v[1]))); return Math.hypot(x - c, y - r) > 0.3; });
    for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) [[0, 0, 1.1], [0.24, 0.1, 0.8], [-0.1, 0.24, 0.7]].forEach(([dc, dr, k]) => { if (free(c + dc, r + dr)) { const [x, y] = at(c + dc, r + dr); gN.append(Object.assign(raw(tree(k), { transform: `translate(${x},${y})`, class: 'tree' }), { depth: c + dc + r + dr })); } }); }

  for (const n of list) {
    n.g = raw(`${platform()}<g class="obj">${art(n.id)}</g>`, { class: 'node', transform: `translate(${n.x},${n.y})` }); n.g.depth = tall ? n.y : n.c + n.r; gN.append(n.g);
    const w = wide(n.label) + 28; n.top = S('g', { class: 'node tagged', transform: `translate(${n.x},${n.y})` }); gL.append(n.top);
    // A note hangs from the name of its own block, so that nobody reads it as part of the block behind.
    n.badge = S('g', { class: 'note' }); n.top.append(n.badge);
    if (labels) { const t = S('text', { y: 61 + F * 0.34, 'font-size': F }); t.textContent = n.label; n.top.append(S('rect', { class: 'pill', x: -w / 2, y: 61 - F * 0.78, width: w, height: F * 1.56, rx: F * 0.78 }), t); }
  }
  gN.append(...[...gN.children].sort((a, b) => a.depth - b.depth));

  // A train car is a small box, redrawn for the direction it is travelling in.
  const flat = tall ? (x, y, z) => [x, y * 0.9 - z] : P;
  const car = (g, ux, uy) => { const L = 23, D = 11, H = 17, c = [[-L, -D], [L, -D], [L, D], [-L, D]].map(([l, d]) => [ux * l - uy * d, uy * l + ux * d]), at3 = (p, z) => flat(p[0], p[1], z), lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], str = a => a.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');
    const sides = c.map((p, i) => [p, c[(i + 1) % 4], i]).sort((a, b) => at3(lerp(a[0], a[1], 0.5), 0)[1] - at3(lerp(b[0], b[1], 0.5), 0)[1]).slice(2); let h = '';
    for (const [p, q, i] of sides) { h += `<polygon class="${at3(p, 0)[0] + at3(q, 0)[0] > 0 ? 'c2' : 'c1'}" points="${str([at3(p, H), at3(q, H), at3(q, 2), at3(p, 2)])}"/>`; for (const [k0, k1] of i % 2 ? [[0.16, 0.84]] : [[0.08, 0.3], [0.39, 0.61], [0.7, 0.92]]) { const a = lerp(p, q, k0), b = lerp(p, q, k1); h += `<polygon class="cw" points="${str([at3(a, H - 3), at3(b, H - 3), at3(b, H - 9), at3(a, H - 9)])}"/>`; } }
    g.innerHTML = h + `<polygon class="ct" points="${str(c.map(p => at3(p, H)))}"/>`; };

  const gone = replaced(steps);
  let trains = [];
  const show = (i, upTo = i) => {
    const s = steps[i], seen = new Set(), seenE = new Set();
    steps.slice(0, upTo + 1).forEach((q, k) => { gone[k].forEach(e => seenE.delete(e)); q.routes.forEach(r => r.stops.forEach((x, j) => { seen.add(x); if (j) seenE.add(key(r.stops[j - 1], x)); })); [...q.bad, ...q.hot, ...q.off, ...Object.keys(q.note)].forEach(x => seen.add(x)); });
    const now = new Set([...s.routes.flatMap(r => r.stops), ...s.bad, ...s.hot, ...Object.keys(s.note)]), nowE = {}; s.routes.forEach(r => r.stops.forEach((x, j) => { if (j) { const k = key(r.stops[j - 1], x); const kind = r.kind === 'fail' && j < r.stops.length - 1 ? 'ok' : r.kind; nowE[k] = nowE[k] === 'ok' ? 'ok' : kind; } }));
    for (const k in edges) edges[k].g.setAttribute('class', `edge ${seenE.has(k) ? '' : 'off'} ${nowE[k] ? 'on ' + nowE[k] : ''}`);
    for (const n of list) {
      const c = `${seen.has(n.id) ? '' : 'off'} ${now.has(n.id) ? 'on' : ''} ${s.bad.includes(n.id) ? 'bad' : ''} ${s.hot.includes(n.id) ? 'hot' : ''} ${s.off.includes(n.id) ? 'asleep' : ''}`; n.g.setAttribute('class', 'node ' + c); n.top.setAttribute('class', 'node tagged ' + c); n.badge.replaceChildren();
const txt = s.note[n.id]; if (txt) { const w = wide(txt) + 26, x = Math.max(X0 + 6 - n.x, Math.min(-w / 2, X0 + W - 6 - n.x - w)), t = S('text', { x: x + w / 2, y: 92 + F * 0.34, 'font-size': F }); t.textContent = txt; n.badge.append(S('rect', { x, y: 62, width: w, height: 30 + F * 0.76, rx: 8 }), t); }
    }
    gM.replaceChildren();
    trains = s.routes.map(r => { const legs = r.stops.slice(1).map((b, j) => { const a = r.stops[j], e = edges[key(a, b)]; return { path: e.path, rev: e.from !== a, len: e.path.getTotalLength() }; }), g = S('g', { class: `car ${r.kind === 'fail' ? 'ok' : r.kind}` }); gM.append(g); if (r.kind === 'fail') { const l = legs.at(-1), q = l.path.getPointAtLength(l.len * (l.rev ? 0.45 : 0.55)); gM.append(S('g', { class: 'stop-x', transform: `translate(${q.x.toFixed(1)},${(q.y - 34).toFixed(1)})` }, S('circle', { r: 13 }), S('path', { d: 'M-5-5 5 5M5-5-5 5' }))); } return { g, legs, total: legs.reduce((a, l) => a + l.len, 0), kind: r.kind }; });
    // A train that starts on the same track as another waits a little. After a failure, the next attempt waits until it is over. Trains that wait for each other start again together.
    let round = 0; trains.forEach((t, n) => { t.span = (t.kind === 'fail' ? t.total - t.legs.at(-1).len * 0.45 : t.total) / (t.kind === 'slow' ? 0.14 : 0.27); t.wait = Math.max(0, ...trains.slice(0, n).map(o => o.legs[0].path === t.legs[0].path && o.legs[0].rev === t.legs[0].rev ? o.wait + (o.kind === 'fail' ? o.span + 300 : 480) : 0)); if (t.wait) round = 1; });
    if (round) round = Math.max(...trains.map(t => t.wait + t.span)) + 700; trains.forEach(t => { t.round = round || t.span + 700; });
  };
  /** Put every train where it is after so many milliseconds. Without a time, each stands still in the middle of its way. */
  const place = ms0 => {
    for (const [n, tr] of trains.entries()) {
      const { span } = tr, speed = tr.kind === 'slow' ? 0.14 : 0.27, t = ms0 === undefined ? span * 0.45 : (ms0 + (whole ? n * 1700 : 0)) % tr.round - tr.wait, end = t > span; let d = Math.max(0, Math.min(span, t) * speed), i = 0;
      while (i < tr.legs.length - 1 && d > tr.legs[i].len) d -= tr.legs[i++].len;
      const l = tr.legs[i], p = x => l.path.getPointAtLength(l.rev ? l.len - x : x), a = p(Math.max(0, d - 3)), b = p(Math.min(l.len, d + 3)), q = p(d), dx = b.x - a.x, dy = b.y - a.y;
      let ux = tall ? dx : dx / A + dy / B, uy = tall ? dy : dy / B - dx / A; const L = Math.hypot(ux, uy) || 1; ux /= L; uy /= L; const dir = ux.toFixed(2) + uy.toFixed(2); if (dir !== tr.dir) { tr.dir = dir; car(tr.g, ux, uy); }
      tr.g.setAttribute('transform', `translate(${q.x.toFixed(1)},${q.y.toFixed(1)})`); if (tr.kind === 'fail') { tr.g.classList.toggle('fail', i === tr.legs.length - 1); tr.g.classList.toggle('boom', end); } tr.g.style.opacity = t < 0 || (end && tr.kind !== 'fail') ? 0 : 1;
    }
  };
  return { svg, steps, nodes, show, place };
}
