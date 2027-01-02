# System Design Metro

[![Deploy site](https://github.com/Mahizhan-S/system-design-metro/actions/workflows/pages.yml/badge.svg)](https://github.com/Mahizhan-S/system-design-metro/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-0b5a50.svg)](LICENSE)

A free, playful course in system design, from complete beginner to architect. Each lesson has an animated diagram you step through, and many have a simulator to break.

**Open the site: [mahizhan-s.github.io/system-design-metro](https://mahizhan-s.github.io/system-design-metro/)**

[![Home page, with a small city of servers and the map of lessons](docs/home.png)](https://mahizhan-s.github.io/system-design-metro/)

## What is inside

- **[66 lessons](https://mahizhan-s.github.io/system-design-metro/)** on six lines: foundations, building blocks, distributed systems, advanced, architect, case studies
- A **simple everyday example** at the top of every lesson, and a **short course** of thirteen stations
- **[21 simulators](https://mahizhan-s.github.io/system-design-metro/playground.html)**, such as a hash ring, a Raft election and a retry storm
- **[Launch countdown](https://mahizhan-s.github.io/system-design-metro/game.html)**, a game about keeping a site alive
- **[Fault finder](https://mahizhan-s.github.io/system-design-metro/faults.html)** and **[flashcards](https://mahizhan-s.github.io/system-design-metro/cards.html)** with spaced repetition
- No backend, accounts or tracking. Progress stays in your browser

New to all this? Start with [What system design is](https://mahizhan-s.github.io/system-design-metro/01-what-is-system-design.html).

![A lesson: requests travel through a load balancer, apps, a queue and a worker](docs/lesson.png)

## Run it on your computer

Needs Node 22 or newer, and Python 3 for the small preview server.

```bash
git clone https://github.com/Mahizhan-S/system-design-metro.git
cd system-design-metro/site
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

A new Markdown file in one of the six lesson folders in `content/` becomes a new station. It also needs a scene in `site/src/scenes.js` and a simple example in `content/examples.mjs`, or the build stops and tells you.

## Find your way around the code

Both the code and the lessons can be searched as a map with [Graphify](https://github.com/Graphify-Labs/graphify). Its skill for Claude Code is already in this repository. The map itself is not, because it takes two seconds to make:

```bash
uv tool install graphifyy     # once. Later: uv tool upgrade graphifyy
graphify update .             # again after you change something
graphify query "how are the trains drawn?"
open graphify-out/graph.html  # the map, in your browser
```

In Claude Code you can also type `/graphify`. The name on PyPI really has two y's.

## Put your own copy online

1. Fork this repository, or push a copy to the `main` branch of your own public repository.
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Open the **Actions** tab. In a fork, first press the button that enables workflows. Then run **Deploy site**.

Every later push to `main` rebuilds and publishes the site. It is made with plain JavaScript, SVG and CSS. The only package it needs is [marked](https://github.com/markedjs/marked), for building the pages.

## Contributing

Found a mistake, or a diagram that is wired wrongly? [Open an issue](https://github.com/Mahizhan-S/system-design-metro/issues) or send a pull request. Please run `npm run build` and `npm test` first.

## Sources

Each lesson links to its sources. The first three lessons of the Architect line draw on ideas from *Fundamentals of Software Architecture*, 2nd edition, by Mark Richards and Neal Ford (O'Reilly), explained in original words. Many data lessons draw on *Designing Data-Intensive Applications*, 2nd edition, by Martin Kleppmann and Chris Riccomini (O'Reilly), also in original words. Two case studies and several additions were inspired by NeetCode's system design courses, also in original words.

Do not add the books or the videos, or text, transcripts, figures or frames from them, to this repository.

## License

[MIT](LICENSE) © 2027 Mahizhan-S. You may use, change and share the code and the lessons, as long as you keep the copyright notice. The books, courses and articles that the lessons link to belong to their own authors and are not covered by this license.
