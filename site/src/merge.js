// Merging saved progress from two devices. Newest change wins for each item, and removals are remembered.
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, num = (v, hi = 9e15) => Number.isFinite(v) ? Math.max(-hi, Math.min(hi, v)) : 0;
const pick = (a, b, newer, fix, max) => { const o = {}; for (const k of new Set([...Object.keys(obj(a)), ...Object.keys(obj(b))])) { if (k.length > 200 || k === '__proto__') continue; const x = Object.hasOwn(obj(a), k) ? fix(a[k]) : null, y = Object.hasOwn(obj(b), k) ? fix(b[k]) : null; const v = x === null ? y : y === null ? x : newer(x, y); if (v !== null) o[k] = v; } const all = Object.entries(o); if (all.length <= max) return o; const age = v => Math.abs(v?.at ?? v) + (v?.gone ? -1e16 : 0); return Object.fromEntries(all.sort((x, y) => age(y[1]) - age(x[1])).slice(0, max)); };
/** done: {lesson: time}, and minus time when un-marked. cards: {question: {lv, due, at}}. best: {game: score}. designs: {id: {at, d | gone}}. */
export const mergeProgress = (a, b, cleanDesign = x => x) => ({
  done: pick(a?.done, b?.done, (x, y) => Math.abs(y) > Math.abs(x) ? y : x, v => num(v) || null, 300),
  cards: pick(a?.cards, b?.cards, (x, y) => y.at > x.at ? y : x, v => ({ lv: num(obj(v).lv, 9), due: num(obj(v).due), at: num(obj(v).at) }), 1000),
  best: pick(a?.best, b?.best, Math.max, v => num(v, 1e6), 50),
  designs: pick(a?.designs, b?.designs, (x, y) => y.at > x.at ? y : x, v => { const at = num(obj(v).at); return v?.gone ? { at, gone: true } : v?.d ? { at, d: cleanDesign(v.d) } : null; }, 60),
});
