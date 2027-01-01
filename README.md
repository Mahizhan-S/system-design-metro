# System Design Metro

A free, playful course in system design, from complete beginner to architect. Each lesson has an animated diagram you step through, and many have a simulator to break.

- **60 lessons** on six lines: foundations, building blocks, distributed systems, advanced, architect, case studies
- A **simple everyday example** at the top of every lesson, and a **short course** of twelve stations
- **21 simulators**, such as a hash ring, a Raft election and a retry storm
- **Launch countdown**, a game about keeping a site alive
- **Fault finder** and **flashcards** with spaced repetition
- No backend, accounts or tracking. Progress stays in your browser

## Put it online with GitHub Pages

1. Create an empty repository on GitHub and push this folder to its `main` branch.
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Open the **Actions** tab and run **Deploy site** again if the first run failed before step 2.

Every later push to `main` rebuilds and publishes the site.

GitHub Pages on a free plan needs a public repository.

## Run it on your computer

Needs Node 22 or newer, and Python 3 for the small preview server.

```bash
cd site
npm ci
npm run build
npm test
npm run serve     # then open http://localhost:4173
```

## Change something

| To change | Edit |
|---|---|
| Lesson text | `content/**/*.md` |
| Simple examples and the short course | `content/examples.mjs` |
| Animated diagrams | `site/src/scenes.js` (the format is explained at the top) |
| Simulators | `site/src/sims.js`, with the logic in `site/src/core.js` |
| Game balance | `SHOP` and `DAYS` in `site/src/core.js` |
| Flashcards and faults | `site/src/play-data.js` |
| Illustrations | `site/src/art.js` |
| Diagram engine | `site/src/stage.js` |
| Look | `site/src/style.css` |

A new Markdown file in `content/` becomes a new station. It also needs a scene, or the build stops and tells you.

## Sources

Each lesson links to its sources. The Architect line draws on ideas from *Fundamentals of Software Architecture*, 2nd edition, by Mark Richards and Neal Ford (O'Reilly), explained in original words. Many data lessons draw on *Designing Data-Intensive Applications* by Martin Kleppmann (O'Reilly), also in original words. Two case studies and several additions were inspired by NeetCode's system design courses, also in original words.

Do not add the books or the videos, or text, transcripts, figures or frames from them, to this repository.
