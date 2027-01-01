// Saving in this browser, and syncing with a travel card when the site has its backend.
import { mergeProgress } from './merge.js';
const listeners = new Set(); let timer = 0;
export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('sdm-' + k)) ?? d; } catch { return d; } },
  set(k, v, quiet) { try { localStorage.setItem('sdm-' + k, JSON.stringify(v)); } catch { /* private mode: carry on without saving */ } if (!quiet && PARTS.includes(k) && store.get('card')) { clearTimeout(timer); timer = setTimeout(sync, 2500); } },
};
const PARTS = ['progress', 'cards', 'best', 'designs'];
export const online = document.documentElement.hasAttribute('data-api');
// Older visits kept a plain list of lessons and one best score.
if (!store.get('progress') && store.get('done')) store.set('progress', Object.fromEntries(store.get('done', []).map(s => [s, 1])), true);
if (typeof store.get('best') === 'number') store.set('best', { launch: store.get('best') }, true);

export async function call(method, path, body) {
  const card = store.get('card'), r = await fetch('api/' + path, { method, body: body && JSON.stringify(body), headers: card ? { authorization: 'Bearer ' + card.code } : {} }).catch(() => { throw new Error('No connection. Your work is still saved in this browser.'); });
  const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.error ?? 'The server did not answer properly. Try again.'), { status: r.status }); return d;
}
export const mine = () => ({ done: store.get('progress', {}), cards: store.get('cards', {}), best: store.get('best', {}), designs: store.get('designs', {}) });
const keep = p => { const m = mergeProgress(mine(), p); store.set('progress', m.done, true); store.set('cards', m.cards, true); store.set('best', m.best, true); store.set('designs', m.designs, true); listeners.forEach(f => f()); };
export const onSync = f => listeners.add(f);
export async function sync() { const card = store.get('card'); if (!online || !card) return; const v = await call('PUT', 'me', { p: mine() }); keep(v.p); store.set('card', { ...card, name: v.name, at: Date.now() }); }
export async function newCard(name) { const c = await call('POST', 'card', { name, p: mine() }); store.set('card', { ...c, at: Date.now() }); return c; }
export async function useCard(code) { const old = store.get('card'); store.set('card', { code: code.trim().toLowerCase() }); try { const v = await call('GET', 'me'); store.set('card', { code: code.trim().toLowerCase(), name: v.name, at: Date.now() }); keep(v.p); await sync(); } catch (e) { store.set('card', old ?? null); throw e; } }
export const best = (game, score) => { const b = store.get('best', {}); if (score > (b[game] ?? 0)) { b[game] = score; store.set('best', b); } return b[game] ?? 0; };
/** Send a result for the friends' scoreboard. The server works the score out again. */
export const sendScore = body => online && store.get('card') ? call('POST', 'score', body).catch(() => {}) : Promise.resolve();
if (online && store.get('card') && Date.now() - (store.get('card').at ?? 0) > 12e4) sync().catch(e => { if (e.status === 404) store.set('card', null); });
