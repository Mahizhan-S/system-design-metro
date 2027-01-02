// Pure simulation logic: no DOM, so it can be unit tested.
export function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function hash(text, seed = 0) { // FNV-1a with a final mix
  let h = (2166136261 ^ seed) >>> 0;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}

/** LRU cache hit rate for requests over `items` keys; skew 0 = uniform, 1+ = a few stars. */
export function cacheHitRate({ size, items = 200, skew, requests = 6000, seed = 1 }) {
  const r = rng(seed), cum = []; let sum = 0;
  for (let i = 1; i <= items; i++) cum.push(sum += 1 / i ** skew);
  const lru = new Map(); let hits = 0, counted = 0;
  for (let n = 0; n < requests; n++) {
    const x = r() * sum; let lo = 0, hi = items - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; }
    const warm = n >= requests / 4; if (warm) counted++;
    if (lru.has(lo)) { if (warm) hits++; lru.delete(lo); lru.set(lo, 1); }
    else if (size > 0) { lru.set(lo, 1); if (lru.size > size) lru.delete(lru.keys().next().value); }
  }
  return hits / counted;
}

export function ring(nodes, vnodes = 120) {
  return nodes.flatMap(n => Array.from({ length: vnodes }, (_, i) => [hash(`${n}#${i}`), n])).sort((a, b) => a[0] - b[0]);
}
export function owner(points, key) {
  const h = hash(key); let lo = 0, hi = points.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (points[m][0] <= h) lo = m + 1; else hi = m; }
  return points[lo % points.length][1];
}

/** Retry storm: the service slows between ticks 10 and 20. Returns useful answers per tick. */
export function retryStorm(mode, { load = 80, capacity = 100, ticks = 70 } = {}) {
  const due = Array.from({ length: ticks + 40 }, () => [0, 0, 0, 0]), good = [], arrivals = [];
  for (let t = 0; t < ticks; t++) {
    const cap = t >= 10 && t < 20 ? capacity * 0.4 : capacity;
    const a = [load, due[t][1], due[t][2], due[t][3]];
    if (mode === 'budget') { const extra = a[1] + a[2] + a[3], k = extra > load * 0.1 ? load * 0.1 / extra : 1; for (let i = 1; i < 4; i++) a[i] *= k; }
    const total = a.reduce((x, y) => x + y, 0);
    const ok = total <= cap ? total : cap * cap / total; // past the limit, work finishes too late to matter
    const fail = 1 - ok / total;
    good.push(ok); arrivals.push(total);
    if (mode !== 'none') for (let i = 0; i < 3; i++) {
      const f = a[i] * fail;
      if (mode === 'instant') due[t + 1][i + 1] += f;
      else { const span = 4 * 2 ** i; for (let d = 1; d <= span; d++) due[t + d][i + 1] += f / span; }
    }
  }
  return { good, arrivals };
}

export class Bucket {
  constructor(capacity, rate, now = 0) { Object.assign(this, { capacity, rate, tokens: capacity, time: now }); }
  refill(now) { this.tokens = Math.min(this.capacity, this.tokens + Math.max(0, now - this.time) * this.rate); this.time = now; }
  take(now) { this.refill(now); if (this.tokens >= 1) { this.tokens--; return true; } return false; }
}

export class Bloom {
  constructor(bits = 64, k = 3) { this.bits = new Uint8Array(bits); this.k = k; }
  slots(w) { return Array.from({ length: this.k }, (_, i) => hash(w, i * 7919 + 1) % this.bits.length); }
  add(w) { for (const s of this.slots(w)) this.bits[s] = 1; }
  has(w) { return this.slots(w).every(s => this.bits[s]); }
}

/** Requests of given lengths on `slots` GPU seats. Returns [{start, seat, len}] and total steps. */
export function batch(lengths, slots, continuous) {
  const free = Array(slots).fill(0), out = [];
  if (continuous) for (const len of lengths) { const seat = free.indexOf(Math.min(...free)); out.push({ start: free[seat], seat, len }); free[seat] += len; }
  else { let t = 0; for (let i = 0; i < lengths.length; i += slots) { const g = lengths.slice(i, i + slots); g.forEach((len, seat) => out.push({ start: t, seat, len })); t += Math.max(...g); } free[0] = t; }
  return { jobs: out, total: Math.max(...free) };
}

/** Load balancing. Server speeds are jobs per tick. Returns the longest queue seen and the average wait. */
export function pick(algo, queues, turn, r) {
  const alive = queues.map((q, i) => i).filter(i => queues[i] !== null);
  if (!alive.length) return -1;
  if (algo === 'round') return alive[turn % alive.length];
  if (algo === 'random') return alive[Math.floor(r() * alive.length)];
  if (algo === 'two') { const a = alive[Math.floor(r() * alive.length)], b = alive[Math.floor(r() * alive.length)]; return queues[a] <= queues[b] ? a : b; }
  return alive.reduce((b, i) => (queues[i] < queues[b] ? i : b), alive[0]);
}

// ---------- Launch countdown game ----------
export const SHOP = {
  app: { name: 'App server', price: 120, max: 9, what: 'Handles 100 more requests' },
  cdn: { name: 'CDN', price: 150, max: 1, what: 'Serves 90% of images and files' },
  cache: { name: 'Cache', price: 200, max: 1, what: 'Answers 80% of reads from memory' },
  replica: { name: 'Read replica', price: 180, max: 4, what: 'Adds read capacity, but must copy every write. Can replace a dead database' },
  queue: { name: 'Queue', price: 160, max: 1, what: 'Halves the peak load of writes' },
  limiter: { name: 'Rate limiter', price: 130, max: 1, what: 'Turns away 90% of bots' },
};
export const DAYS = [
  { title: 'Friends and family', news: 'A quiet opening. Your mother has signed up twice.', files: 20, reads: 30, writes: 5, bots: 0 },
  { title: 'A kind blog post', news: 'Somebody wrote about you. Lots of photos in that post.', files: 80, reads: 45, writes: 8, bots: 0 },
  { title: 'Everyone is browsing', news: 'Visitors look at everything and buy little.', files: 90, reads: 110, writes: 10, bots: 0 },
  { title: 'The scrapers arrive', news: 'A bot farm wants your whole catalogue.', files: 90, reads: 110, writes: 12, bots: 200 },
  { title: 'A server catches fire', news: 'Warning light on one app server. It will not last the day.', files: 110, reads: 140, writes: 14, bots: 60, fail: 'app' },
  { title: 'Flash sale', news: 'Marketing promised 50% off. They told you just now.', files: 120, reads: 150, writes: 42, bots: 60 },
  { title: 'Cache restart', news: 'The cache needs an urgent security update and will be empty all day.', files: 130, reads: 150, writes: 18, bots: 80, fail: 'cache' },
  { title: 'On television', news: 'You are on the evening news. Brace yourself.', files: 400, reads: 320, writes: 30, bots: 120 },
  { title: 'The main database fails', news: 'The disk is making a noise. A replica could take over, if you have one.', files: 300, reads: 260, writes: 20, bots: 100, fail: 'db' },
  { title: 'Launch day', news: 'This is it. Everybody, all at once.', files: 600, reads: 480, writes: 50, bots: 300 },
];
export const newGame = () => ({ day: 0, money: 260, happy: 70, own: { app: 1, cdn: 0, cache: 0, replica: 0, queue: 0, limiter: 0 }, log: [] });

export function runDay(own, d) {
  const apps = Math.max(0, own.app - (d.fail === 'app' ? 1 : 0));
  const files = d.files * (own.cdn ? 0.1 : 1), bots = d.bots * (own.limiter ? 0.1 : 1);
  const load = files + d.reads + d.writes + bots, appCap = apps * 100;
  const fa = Math.min(1, appCap / load);
  let replicas = own.replica, primary = 1;
  if (d.fail === 'db') { if (replicas > 0) replicas--; else primary = 0; }
  const DB = 70, cached = own.cache && d.fail !== 'cache';
  const writeCost = d.writes * fa * 2 * (own.queue ? 0.5 : 1);
  const fw = primary ? Math.min(1, DB / Math.max(1, writeCost)) : 0;
  const readNeed = (d.reads + bots) * fa * (cached ? 0.2 : 1);
  const readCap = primary ? (1 + replicas) * Math.max(0, DB - writeCost) : 0;
  const fr = Math.min(1, readCap / Math.max(1, readNeed));
  const people = d.files + d.reads + d.writes;
  const okFiles = d.files * (own.cdn ? 0.9 + 0.1 * fa : fa);
  const okReads = d.reads * fa * (cached ? 0.8 + 0.2 * fr : fr), okWrites = d.writes * fa * fw;
  const served = (okFiles + okReads + okWrites) / people;
  const problem = served >= 0.98 ? null
    : !primary ? 'db-dead' : !apps ? 'no-app' : fa < 0.999 && fa <= Math.min(fr, fw) ? (bots > load * 0.3 ? 'bots' : files > load * 0.35 && !own.cdn ? 'files' : 'app')
    : !own.queue && writeCost > DB * 0.7 ? 'writes' : d.fail === 'cache' ? 'cold-cache' : 'reads';
  return { served, problem, appUse: load / Math.max(1, appCap), dbUse: primary ? (writeCost * (1 + replicas) + readNeed) / (DB * (1 + replicas)) : 9, earned: Math.round(people * served * 0.62) + 60 };
}
export function buy(g, item) {
  const s = SHOP[item];
  if (g.money < s.price || g.own[item] >= s.max) return false;
  g.money -= s.price; g.own[item]++; return true;
}
export function play(g) {
  const d = DAYS[g.day], r = runDay(g.own, d);
  g.money += r.earned;
  g.happy = Math.max(0, Math.min(100, g.happy + (r.served >= 0.98 ? 8 : -Math.round((0.98 - r.served) * 110))));
  g.log.push(r); g.day++;
  g.over = g.happy <= 0 ? 'lost' : g.day >= DAYS.length ? 'won' : null;
  return r;
}

/** Shortest path on a w x h grid. cost[i] is the time to enter cell i (Infinity = blocked). */
export function route(w, h, cost, from, to, guided) {
  const dist = Array(w * h).fill(Infinity), prev = [], done = new Set(), open = new Set([from]); dist[from] = 0;
  const left = i => guided ? Math.abs(i % w - to % w) + Math.abs((i / w | 0) - (to / w | 0)) : 0;
  while (open.size) {
    let cur = -1; for (const i of open) if (cur < 0 || dist[i] + left(i) < dist[cur] + left(cur) || (dist[i] + left(i) === dist[cur] + left(cur) && dist[i] > dist[cur])) cur = i;
    open.delete(cur); done.add(cur); if (cur === to) break;
    const x = cur % w, y = cur / w | 0;
    for (const [nx, ny] of [[x + 1, y], [x, y + 1], [x - 1, y], [x, y - 1]]) { const n = ny * w + nx; if (nx < 0 || ny < 0 || nx >= w || ny >= h || done.has(n) || cost[n] === Infinity) continue; if (dist[cur] + cost[n] < dist[n]) { dist[n] = dist[cur] + cost[n]; prev[n] = cur; open.add(n); } }
  }
  const path = []; if (dist[to] < Infinity) for (let i = to; i !== undefined; i = prev[i]) path.unshift(i);
  return { path, time: dist[to], looked: done };
}

/** "Last write wins" with one clock ahead. A writes at 0 ms, B writes `gap` ms later. Ties go to A. */
export const lastWriteWins = (skew, gap) => ({ a: skew, b: gap, winner: gap > skew ? 'B' : 'A' });

/** What PostgreSQL does when two transactions overlap. Levels: rc, si (repeatable read), ser. */
export function collide(what, level) {
  const A = 'a', B = 'b', cancel = [B, 'B is cancelled: "could not serialize access". The app tries again.'];
  if (what === 'stock') { const open = [[A, 'A reads: 1 left'], [B, 'B reads: 1 left'], [A, 'A saves: 0 left, and commits']];
    return level === 'rc' ? { ok: false, steps: [...open, [B, 'B saves: 0 left, and commits']], why: 'A lost update. One item, two happy customers, one apology. Use UPDATE … SET stock = stock - 1 WHERE stock >= 1.' } : { ok: true, steps: [...open, cancel, [B, 'B reads: 0 left. "Sold out"']], why: 'The database saw that B was changing a row that had moved on. You must write the retry.' }; }
  if (what === 'rota') { const open = [[A, 'Ana counts: 2 on call'], [B, 'Bo counts: 2 on call'], [A, 'Ana leaves, and commits']];
    return level !== 'ser' ? { ok: false, steps: [...open, [B, 'Bo leaves, and commits'], ['x', 'On call: nobody']], why: level === 'si' ? 'Write skew. They changed different rows, so snapshot isolation saw no conflict.' : 'Write skew. Each checked the rule, and together they broke it.' } : { ok: true, steps: [...open, cancel, [B, 'Bo counts: 1 on call. He must stay']], why: 'Only serializable notices that Bo decided using a count that is no longer true.' }; }
  const open = [[A, 'Report reads account 1: $500'], [B, 'Transfer moves $100 from account 2 to account 1, and commits']];
  return level === 'rc' ? { ok: false, steps: [...open, [A, 'Report reads account 2: $400'], ['x', 'Report says $900. The truth is $1,000']], why: 'Read skew. The report saw two different moments. $100 seems to have vanished.' } : { ok: true, steps: [...open, [A, 'Report reads account 2, as it was at the start: $500'], ['x', 'Report says $1,000']], why: 'The report reads one frozen moment, however long it takes.' };
}

/** Share of pages that are slow when each of n calls is slow with chance p. Hedging asks a second copy. */
export const slowPages = (n, p, hedge) => 1 - (1 - (hedge ? p * p : p)) ** n;

/** Number events with and without Lamport's rule. Events: 'A', 'B' (local work), 'AB', 'BA' (a message). */
export function lamport(events) {
  const plain = { A: 0, B: 0 }, smart = { A: 0, B: 0 }, out = [];
  for (const e of events) {
    const a = e[0], row = { e, from: a, plain: [++plain[a]], smart: [++smart[a]] };
    if (e.length === 2) { const b = e[1]; row.to = b; row.plain.push(++plain[b]); smart[b] = Math.max(smart[b], smart[a]) + 1; row.smart.push(smart[b]); }
    row.broken = row.plain.length === 2 && row.plain[1] <= row.plain[0]; out.push(row);
  }
  return out;
}

/** Bytes a query reads. Values of 8 bytes; squeeze is how much columns shrink. */
export const scanned = (rows, cols, used, squeeze) => ({ row: rows * cols * 8, col: rows * used * 8 / squeeze });

/** Merge two offline copies of a cart. how: last (b is newer), join, crdt (remembers removals). */
export function mergeCarts(base, a, b, how) {
  if (how === 'last') return [...b];
  const all = [...new Set([...base, ...a, ...b])];
  return how === 'join' ? all.filter(x => a.includes(x) || b.includes(x)) : all.filter(x => base.includes(x) ? a.includes(x) && b.includes(x) : true);
}
