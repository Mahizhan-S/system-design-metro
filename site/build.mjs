// Turns ../content/**/*.md into a static site in ./dist. Needs only `marked`.
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, copyFileSync, existsSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';
import { scenes } from './src/scenes.js';
import { simFor } from './src/sims-index.js';
import { sims } from './src/sims.js';
import { figure } from './src/art.js';
import { examples, shortCourse } from '../content/examples.mjs';

const here = dirname(fileURLToPath(import.meta.url)), content = join(here, '../content'), dist = join(here, 'dist');
const NAME = existsSync(join(here, 'src/interviews.js')) ? 'System Design Studio' : 'System Design Metro';
// The 404 page can be shown at any depth, so it needs the address of the site.
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? '', BASE = repo && !repo.endsWith('.github.io') ? `/${repo}/` : '/';
const LINES = [
  { dir: '1-foundations', key: 'f', name: 'Foundations' },
  { dir: '2-building-blocks', key: 'b', name: 'Building blocks' },
  { dir: '3-distributed-systems', key: 'd', name: 'Distributed systems' },
  { dir: '4-advanced', key: 'a', name: 'Advanced' },
  { dir: '4b-architect', key: 'r', name: 'Architect' },
  { dir: '5-case-studies', key: 'c', name: 'Case studies' },
];
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const strip = s => s.replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const slugOf = (dir, file) => (dir === '5-case-studies' ? 'case-' : '') + basename(file, '.md');

function parse(dir, file) {
  let md = readFileSync(join(content, dir, file), 'utf8').replace(/\r\n/g, '\n');
  const raw = md.match(/^# (.+)$/m)?.[1]; if (!raw) throw new Error(`${dir}/${file} has no "# Title" line`); const title = raw.replace(/^\d+\.\s*/, '');
  md = md.replace(/^# .+\n/, '').replace(/^\*\*Next:\*\*.*$/gm, '');
  // Links between files become links between pages.
  md = md.replace(/\]\((?!https?:)([^)#]+)\.md\)/g, (_, p) => { const parts = p.split('/'), f = parts.pop(), d = parts.length ? parts.pop() : dir; return `](${slugOf(d, f)}.html)`; });
  let meta = '';
  md = md.replace(/^\*\*(?:Level|Difficulty|Use this)[^\n]*$/m, m => { meta = m; return ''; });
  // The page itself uses these ids.
  const toc = [], used = new Set(['main', 'menu', 'find', 'card', 'theme', 'search', 'q', 'hits', 'done', 'game', 'faults', 'cards', 'city', 'friends', 'train', 'progress', 'continue', 'interview', 'canvas', 'open']);
  let html = marked.parse(md).replace(/<h([23])>(.*?)<\/h\1>/g, (_, l, t) => {
    let id = strip(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 's'; while (used.has(id)) id += '-2'; used.add(id);
    if (l === '2') toc.push([id, t]); return `<h${l} id="${id}">${t}</h${l}>`;
  });
  html = html.replace(/<table>/g, '<div class="scroll" tabindex="0"><table>').replace(/<\/table>/g, '</table></div>')
    .replace(/<a href="(https?:)/g, '<a target="_blank" rel="noopener" href="$1');
  const words = strip(html).split(' ').length;
  return { dir, file, slug: slugOf(dir, file), title, meta: meta ? marked.parseInline(meta) : '', html, toc, words, minutes: Math.max(2, Math.round(words / 200)) };
}

rmSync(dist, { recursive: true, force: true }); mkdirSync(dist, { recursive: true });
const lines = LINES.map(l => ({ ...l, pages: readdirSync(join(content, l.dir)).filter(f => f.endsWith('.md')).sort().map(f => parse(l.dir, f)) }));
const lessons = lines.flatMap(l => l.pages.map(p => Object.assign(p, { line: l })));
const extra = ['study-plan', 'labs', 'reading-list', 'watch-alongside', 'read-alongside'].map(f => parse('6-practice', f + '.md'));
lessons.forEach((p, i) => { p.no = i + 1; });
const LIB = extra.map(p => p.slug + '.html');

// Two editions share this file. The study edition has lessons and exercises. The studio edition also has the interview, the canvas and a backend.
const STUDIO = existsSync(join(here, 'src/interviews.js')), API = STUDIO && !!(process.env.NETLIFY || process.env.METRO_API);
const nav = [['index.html', 'Lessons'], ...(STUDIO ? [['interview.html', 'Interview'], ['canvas.html', 'Canvas']] : []), ['practice.html', 'Practice'], ['library.html', 'Library']];
const under = { 'game.html': 'practice.html', 'playground.html': 'practice.html', 'faults.html': 'practice.html', 'cards.html': 'practice.html' };
// The course menu beside every lesson. The line you are on is open.
const side = (cur, open) => `<aside class="side" aria-label="Course">${lines.map(l => `<details class="l-${l.key}"${l === open ? ' open' : ''}><summary><span>${l.name}</span><em></em></summary><ol>${l.pages.map(p => `<li><a href="${p.slug}.html" data-slug="${p.slug}"${p === cur ? ' aria-current="page"' : ''}>${esc(p.title)}</a></li>`).join('')}</ol></details>`).join('')}</aside><div class="veil"></div>`;
const page = ({ file, title, desc, body, cls = '', menu = '', script = 'app.js' }) => writeFileSync(join(dist, file), `<!doctype html>
<html lang="en"${API ? ' data-api' : ''}><head><meta charset="utf-8">${file === '404.html' ? `<base href="${BASE}">` : ''}<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}${file === 'index.html' ? '' : ' · ' + NAME}</title><meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#fbfdfc" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#0c1f1d" media="(prefers-color-scheme: dark)">
<script>try{const t=localStorage.getItem('sdm-theme');if(t)document.documentElement.dataset.theme=t}catch{}</script>
<link rel="icon" href="icon.svg" type="image/svg+xml"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;600;700;800&family=Spline+Sans+Mono:wght@400;600&display=swap"><link rel="stylesheet" href="style.css"></head>
<body class="${cls}"><a class="skip" href="#main">Skip to content</a>
<header class="top">${menu ? '<button type="button" id="menu" aria-expanded="false">Menu</button>' : ''}<a class="logo" href="index.html"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0b5750"/><path d="M4 22h9l7-12h8" fill="none" stroke="#ffb35c" stroke-width="5"/><circle cx="13" cy="22" r="4" fill="#fff"/><circle cx="20" cy="10" r="4" fill="#fff"/></svg><span translate="no">${NAME}</span></a>
<nav aria-label="Main">${nav.map(([h, t]) => `<a href="${h}"${h === (under[file] ?? (menu && !nav.some(n => n[0] === file) ? (LIB.includes(file) ? 'library.html' : 'index.html') : file)) ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
<div class="tools"><button type="button" id="find"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.500 4a6.500 6.500 0 1 0 .01 0M15.500 15.500 21 21"/></svg><span>Search lessons</span><kbd>/</kbd></button>${API ? '<button type="button" id="card"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v12H3zM3 10h18M7 15h4"/></svg><span>Travel card</span></button>' : ''}<button type="button" id="theme" aria-label="Switch between light and dark"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/></svg></button></div></header>
${menu ? `<div class="shell">${menu}<main id="main">${body}</main></div>` : `<main id="main">${body}</main>`}
<footer><p>${NAME}. ${API ? 'Progress is saved in this browser. If you get a travel card, it is also saved on the server until you delete the card.' : 'Your progress is saved in this browser only. It is never sent anywhere.'}</p><p>The first three Architect lessons credit <em>Fundamentals of Software Architecture</em>, 2nd edition, by Mark Richards and Neal Ford. Several data lessons credit <em>Designing Data-Intensive Applications</em> by Martin Kleppmann and Chris Riccomini. Sources are linked in each lesson.</p></footer>
<dialog id="search" aria-label="Search"><input type="search" id="q" placeholder="Search all lessons" aria-label="Search all lessons" autocomplete="off"><div id="hits"></div></dialog>
<script type="module" src="app.js"></script>${script === 'app.js' ? '' : `<script type="module" src="${script}"></script>`}</body></html>`);

// ---- Metro map: six rows, drawn as a snake ----
const PER = Math.ceil(lessons.length / 6), rows = [0, 1, 2, 3, 4, 5].map(i => lessons.slice(i * PER, i * PER + PER));
const X0 = 100, X1 = 1140, DY = 128, Y0 = 50; const pos = new Map();
rows.forEach((r, i) => r.forEach((p, j) => { const f = j / (r.length - 1), x = X0 + f * (X1 - X0); pos.set(p, [Math.round(i % 2 ? X1 - (x - X0) : x), Y0 + i * DY]); }));
const wrap = (t, n) => t.split(' ').reduce((a, w) => { const l = a.at(-1); l && (l + ' ' + w).length <= n ? a[a.length - 1] = l + ' ' + w : a.push(w); return a; }, []);
const short = p => p.title.replace(/^Design (an?|the) /, '').replace(/^Design /, '').replace(/^The design method$/, 'The method').replace(/^One full answer.*/, 'One full answer').replace(/^What should it do.*/, 'Requirements').replace(/^Transactions across.*/, 'Transactions, idempotency').replace(/ for system designers$/, '').replace(/^Load balancing.*/, 'Load balancing').replace(/^Maps and.*/i, 'Maps').replace(/^NoSQL and.*/, 'Choosing a database').replace(/^A field guide.*/, 'Architecture field guide').replace(/^When trans.*/, 'Colliding transactions').replace(/^Changing data.*/, 'Changing data safely').replace(/^What can go.*/, 'What can go wrong').replace(/^Tables, doc.*/, 'Data models').replace(/^Workflows that.*/, 'Durable workflows').replace(/^Testing what.*/, 'Testing the unlikely').replace(/^Storing data.*/, 'Analytics storage').replace(/^Databases built.*/, 'Cloud databases').replace(/^Apps that.*/, 'Offline apps').replace(/^(.)/, c => c.toUpperCase());
let prev = null;
const tracks = lines.map(l => { let d = ''; const pts = l.pages.map(p => pos.get(p)), all = prev ? [prev, ...pts] : pts; prev = pts.at(-1);
  all.forEach(([x, y], i) => { if (!i) { d = `M${x} ${y}`; return; } const [px, py] = all[i - 1]; if (py === y) d += `H${x}`; else { const s = px > 600 ? 1 : -1, r = 32, ex = px + s * 68; d += `H${ex - s * r}Q${ex} ${py} ${ex} ${py + r}V${y - r}Q${ex} ${y} ${ex - s * r} ${y}H${x}`; } }); return `<path class="track l-${l.key}" d="${d}"/>`; }).join('');
const stops = lessons.map(p => { const [x, y] = pos.get(p); return `<a href="${p.slug}.html" data-slug="${p.slug}" class="stop l-${p.line.key}"><title>${esc(p.title)}</title><rect x="${x - 52}" y="${y - 20}" width="104" height="92" fill="transparent"/><circle cx="${x}" cy="${y}" r="12"/>${wrap(short(p), 13).slice(0, 3).map((t, i) => `<text x="${x}" y="${y + 33 + i * 15}">${esc(t)}</text>`).join('')}</a>`; }).join('');
const map = `<svg class="map" viewBox="0 0 1240 ${Y0 + 5 * DY + 84}" role="group" aria-label="Map of all lessons">${tracks}${stops}<g id="train" class="train" hidden><rect x="-19" y="-10" width="38" height="20" rx="6"/><path d="M-11-4h6v6h-6zM-2-4h6v6h-6zM7-4h5v6h-5z"/></g></svg>`;
const list = lines.map(l => `<section class="line l-${l.key}"><h2>${l.name}</h2><ol>${l.pages.map(p => `<li><a href="${p.slug}.html" data-slug="${p.slug}">${esc(p.title)}</a></li>`).join('')}</ol></section>`).join('');

const practice = `<div class="cols">${[['game', 'f', 'app', 'Launch countdown', 'Ten days, a small budget and a lot of visitors. Keep the site alive.'], ['playground', 'r', 'q', 'Simulators', 'Overload a queue, win an election, fool a Bloom filter.'], ['faults', 'c', 'w', 'Fault finder', 'Something is broken. Read the symptoms and choose the fix.'], ['cards', 'a', 'doc', 'Flashcards', 'Five minutes a day. Hard ones come back sooner.']].map(([f, k, o, h, d]) => `<a class="l-${k}" href="${f}.html">${figure(o)}<strong>${h}</strong><span>${d}</span></a>`).join('')}</div>`;
page({ file: 'index.html', cls: 'home', title: NAME, desc: 'A free, playful course in system design, from first request to high-level architecture. Animated diagrams, simulators and a game.', body: `
<section class="hero"><div class="pitch"><h1>Learn system design, one station at a time</h1><p>${lessons.length} lessons from complete beginner to architect. Watch requests travel, break things safely, then read why.</p>
<div class="go"><a class="btn big" id="continue" href="${lessons[0].slug}.html">Start at station 1</a><p id="progress">0 of ${lessons.length} stations visited</p></div></div>
<div id="city"><button type="button"></button></div></section>
<section class="mapwrap"><h2>Six lines, ${lessons.length} stations</h2><p class="lead">Start at the top left and follow the line, or jump in where you like.</p>${map}<div class="legend" aria-hidden="true">${lines.map(l => `<span class="l-${l.key}">${l.name}</span>`).join('')}</div><div class="lists">${list}</div><div class="short"><h2>Short on time?</h2><p class="lead">These twelve stations give you the whole picture in less than an hour.</p><ol>${shortCourse.map(s => lessons.find(p => p.slug === s)).map(p => `<li><a href="${p.slug}.html">${esc(p.title)}</a></li>`).join('')}</ol></div></section>
<section class="play">${STUDIO ? `<div class="bigplay"><a class="l-b" href="interview.html"><div><strong>Sit the interview</strong><span>A vague question, a board full of blocks, and an interviewer who changes the requirements while you draw.</span></div>${figure('user')}</a><a class="l-d" href="canvas.html"><div><strong>Test an idea</strong><span>Drop blocks on a free canvas, turn up the traffic, and see what breaks first.</span></div>${figure('mine')}</a></div>` : '<h2>Rather play?</h2>'}${practice}</section>` });

for (const [i, p] of lessons.entries()) {
  const next = lessons[i + 1], back = lessons[i - 1], l = p.line;
  page({ file: p.slug + '.html', menu: side(p, l), cls: `lesson l-${l.key}`, title: p.title, desc: `${p.title}: an animated lesson in system design.`, body: `
<div class="head"><p class="crumb"><a href="index.html">Map</a> / ${l.name}, station ${l.pages.indexOf(p) + 1} of ${l.pages.length}</p><h1>${esc(p.title)}</h1><p class="meta">${p.meta} ${p.minutes} min read.</p></div>
${scenes[p.slug] ? `<section class="stage" data-scene="${p.slug}" aria-label="Animated diagram"></section>` : ''}
${simFor[p.slug] ? `<section class="sim" data-sim="${simFor[p.slug]}"></section>` : ''}
<div class="read"><aside><nav aria-label="On this page"><strong>On this page</strong>${p.toc.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}</nav></aside><article><div class="simple"><strong>A simple example</strong><p>${esc(examples[p.slug] ?? '')}</p></div>${p.html}
<div class="done"><button type="button" class="btn big" id="done" data-slug="${p.slug}">Mark station as visited</button></div>
<nav class="pager" aria-label="Lessons">${back ? `<a href="${back.slug}.html"><small>Previous</small>${esc(back.title)}</a>` : '<span></span>'}${next ? `<a class="l-${next.line.key}" href="${next.slug}.html"><small>${next.line === l ? 'Next station' : 'Change to ' + next.line.name}</small>${esc(next.title)}</a>` : '<a href="study-plan.html"><small>End of the line</small>Study plan</a>'}</nav></article></div>` });
}
for (const p of extra) page({ file: p.slug + '.html', menu: side(null, null), cls: 'lesson l-f', title: p.title, desc: p.title, body: `<div class="head"><h1>${esc(p.title)}</h1></div><div class="read"><aside><nav aria-label="On this page"><strong>On this page</strong>${p.toc.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}</nav></aside><article>${p.html}</article></div>` });
page({ file: 'playground.html', cls: 'wide l-r', title: 'Simulators', desc: 'Interactive system design simulators.', body: `<div class="head band"><div><h1>Simulators</h1><p class="meta">Small machines to play with. Breaking them is the point.</p></div>${figure('q')}</div><div class="simgrid">${Object.entries(simFor).map(([s, k]) => `<section class="sim" id="${k}" data-sim="${k}" data-lesson="${s}"></section>`).join('')}</div>` });
page({ file: 'game.html', cls: 'wide l-f', title: 'Launch countdown', desc: 'A game: keep your website alive for ten days.', body: '<div class="head band"><div><h1>Launch countdown</h1><p class="meta">Read tomorrow\'s news, buy what you need, then open the doors. Ten days. Do not let happiness reach zero.</p></div>' + figure('app') + '</div><section id="game"></section>' });
page({ file: 'faults.html', cls: 'wide l-b', title: 'Fault finder', desc: 'Diagnose broken systems.', body: '<div class="head band"><div><h1>Fault finder</h1><p class="meta">Real kinds of failure. Read the symptoms and choose the best fix.</p></div>' + figure('w') + '</div><section id="faults"></section>' });
page({ file: 'cards.html', cls: 'wide l-a', title: 'Flashcards', desc: 'System design flashcards with spaced repetition.', body: '<div class="head band"><div><h1>Flashcards</h1><p class="meta">Answer in your head before you turn the card. Known cards return after 1, 3, 7, 16 and 35 days.</p></div>' + figure('doc') + '</div><section id="cards"></section>' });
if (STUDIO) page({ file: 'interview.html', cls: 'wide', script: 'interview-ui.js', title: 'The interview', desc: 'A system design interview with blocks: design, explain, and react when the requirements change.', body: '<div id="interview"></div>' });
if (STUDIO) page({ file: 'canvas.html', cls: 'wide', script: 'canvas-ui.js', title: 'Free canvas', desc: 'Build any system from blocks and test it with traffic.', body: '<div id="canvas"></div>' });
page({ file: 'practice.html', cls: 'wide l-f', title: 'Practice', desc: 'Games and exercises for system design.', body: `<div class="head"><h1>Practice</h1><p class="meta">Short games for when you have five minutes.</p></div>${practice}<div id="friends"></div>` });
page({ file: 'library.html', cls: 'wide', title: 'Library', desc: 'Study plan, labs, books and videos.', body: `<div class="head"><h1>Library</h1><p class="meta">Plans, hands-on labs and the sources behind the lessons.</p></div><ul class="shelf">${[['study-plan', 'What to read each week, from beginner to architect.'], ['labs', 'Build small systems on your own computer.'], ['reading-list', 'Books, papers and engineering blogs. Most are free.'], ['read-alongside', 'Which station goes with which chapter of your books.'], ['watch-alongside', 'Which station goes with which video.']].map(([f, d]) => `<li><a href="${f}.html"><strong>${esc(extra.find(p => p.slug === f).title)}</strong><span>${d}</span></a></li>`).join('')}</ul>` });
page({ file: '404.html', title: 'Wrong platform', desc: 'Page not found', body: '<div class="head"><h1>Wrong platform</h1><p class="meta">No train stops here. <a href="index.html">Back to the map</a></p></div>' });

writeFileSync(join(dist, 'search.json'), JSON.stringify([...lessons, ...extra].map(p => ({ s: p.slug, t: p.title, x: strip(p.html) }))));
writeFileSync(join(dist, 'icon.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0b5750"/><path d="M4 22h10l8-12h6" fill="none" stroke="#ffb35c" stroke-width="5"/><circle cx="14" cy="22" r="4" fill="#fff"/><circle cx="22" cy="10" r="4" fill="#fff"/></svg>');
writeFileSync(join(dist, '.nojekyll'), '');
for (const f of readdirSync(join(here, 'src'))) copyFileSync(join(here, 'src', f), join(dist, f));

// Fail the build on a broken internal link or a lesson without a scene.
const bad = [];
for (const f of readdirSync(dist).filter(f => f.endsWith('.html'))) { const t = readFileSync(join(dist, f), 'utf8'), ids = [...t.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]); for (const x of new Set(ids.filter((x, i) => ids.indexOf(x) !== i))) bad.push(`${f}: id "${x}" is used twice`); for (const [, a] of t.matchAll(/href="#([^"]+)"/g)) if (!ids.includes(a)) bad.push(`${f} -> #${a}`); }
for (const p of lessons) if (lessons.some(q => q !== p && q.slug === p.slug)) bad.push(`two lessons called ${p.slug}`);
for (const [s, k] of Object.entries(simFor)) { if (!lessons.some(p => p.slug === s)) bad.push(`simulator without lesson: ${s}`); if (!sims[k]) bad.push(`no simulator called ${k}`); }
for (const f of readdirSync(dist).filter(f => f.endsWith('.html'))) for (const [, h] of readFileSync(join(dist, f), 'utf8').matchAll(/(?<!<base )href="([^"]+)"/g)) { if (/^(https?:|#)/.test(h)) continue; if (!existsSync(join(dist, h.split('#')[0]))) bad.push(`${f} -> ${h}`); }
for (const p of lessons) { if (!scenes[p.slug]) bad.push(`no scene for ${p.slug}`); if (!examples[p.slug]) bad.push(`no example for ${p.slug}`); }
for (const s of [...Object.keys(examples), ...shortCourse]) if (!lessons.some(p => p.slug === s)) bad.push(`example without lesson: ${s}`);
for (const s of Object.keys(scenes)) if (!lessons.some(p => p.slug === s)) bad.push(`scene without lesson: ${s}`);
const slugs = new Set([...lessons, ...extra].map(p => p.slug)); if (STUDIO) for (const q of (await import('./src/interviews.js')).interviews) if (!slugs.has(q.lesson)) bad.push(`interview ${q.id} -> ${q.lesson}`);
if (STUDIO) for (const [, l] of readFileSync(join(here, 'src/design.js'), 'utf8').matchAll(/'(\d\d[a-z]?-[a-z-]+)'/g)) if (!slugs.has(l)) bad.push(`design.js -> ${l}`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`Built ${lessons.length} lessons and ${extra.length + (STUDIO ? 10 : 8)} other pages, ${lessons.reduce((a, p) => a + p.words, 0).toLocaleString()} words.`);
