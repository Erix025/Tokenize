# Tokenize Roadmap

[中文](./ROADMAP.md) | English · [Roadmap documentation index](./roadmap/README.md)

> This is the maintainer's personal plan for the `main` branch — not a contract, and not a restriction on forks. The mainline keeps one coherent official story. If you have a different idea, fork it into your own storyline and submit it to the community gallery.

## Current state (v0.3 · Community edition)

- Complete Stage 0 prototype, “The Age of Human Computation”: 5 sub-stages (0A–0E), 32 mainline nodes, 14 optional side tracks, 5 social tiers, 26 shop items
- Local-first: pure front end, zero dependencies, progress saved in the browser; no cloud sync or backend
- GitHub Pages deployment workflow, community storyline page and fork gallery
- Typed issue/PR templates, contributing guide, and `npm run simulate`
- UI: mainline work-content popups, tier-upgrade illustrated story popups, sorted shop, clickable journey history, help modal
- Bilingual Chinese/English: all Stage 0 content, UI, Help modal and community page can switch languages (top-bar button, `?lang=en`, or browser language)

## Mainline principles

1. **Zero dependencies, static output**: after `npm run build`, `dist/` works on any static host
2. **Config-driven**: technologies, items, tiers, stories and art live in `src/content/` / `src/js/scratchpad.js`
3. **Testable balance**: add tests for rule changes and check pacing with `npm run simulate`
4. **Save compatibility**: keep existing IDs and fields meaningful; migrate on load when needed
5. **Fun before complexity**: every new system needs a one-line explanation and clear feedback
6. **Bilingual by default**: every new or edited user-facing content string and UI label must ship in both Chinese and English; `npm test` enforces it

## Near-term plan

### v0.3.x · Community setup

- [x] Remove cloud sync; local-only notebook saves
- [x] GitHub Pages deploy and CI
- [x] Bilingual README, contributing guide, roadmap, issue/PR templates
- [x] Community storyline search page sorted by stars
- [ ] First-minute onboarding and clearer early goals
- [ ] Local save import/export for moving between browsers, sharing progress and bug reports
- [ ] Mobile polish and keyboard/screen-reader accessibility
- [ ] More reusable scratchpad and tier-scene illustration templates
- [ ] More realistic player profiles and detailed balance reports in `npm run simulate`

### Continuing Stage 0

- [ ] Side-track and mainline interactions that respond to tier or facilities
- [ ] More meaningful endgame choices instead of buying everything
- [ ] Local achievements / statistics panel (no accounts)
- [x] Chinese/English bilingual UI, Stage 0 content and help copy

## Next eras (draft — still open to change)

Each era on the main branch should introduce a new central metaphor of computation and a new growth rhythm, rather than multiplying numbers by 10.

### Era 1 · Mechanical computation

Gears, levers and punch cards. Theme: replacing human hands with machines that must be designed, maintained and organized. Possible systems: machine capacity replacing workers, cards/gear inventory, maintenance and breakdowns, industrial organization tiers.

### Era 2 · Electronic computation

Relays to transistors. Theme: explosive speed constrained by power, heat and storage. Possible systems: instruction sets and pipelining, cache and bandwidth, clock speed, engineers and programmers.

### Era 3 · Networked and parallel computation

Many machines working together. Theme: latency, bandwidth, distributed consistency and scheduling. Possible systems: task splitting and load balancing, network topology, fault tolerance and retries.

### Era 4 · Model inference

A return to Tokenize's roots: manual inference pipelines finally connect with real model inference. Theme: parameters, context, batch inference, compute and energy trade-offs.

These are the maintainer's current thoughts. Eras, order and systems are all open for discussion in “Content discussion” issues — and are great starting points for your own fork.

## Writing your own storyline?

- Fork this repository and keep the core engine and loop
- Add your stages, tech, items, copy and stories in `src/content/`; add illustrations in `src/js/scratchpad.js`
- Deploy to your own GitHub Pages
- Submit it to the community gallery using the process in [CONTRIBUTING.en.md](./CONTRIBUTING.en.md)

The mainline does not need to absorb every good idea; if your storyline is complete, playable and fun, it deserves to be seen.

## Improving the mainline?

- Bugs and stability: use the Bug issue template or a `bugfix.md` PR
- Balance and interaction: include simulation results or play data with a `gameplay.md` / `interaction.md` PR
- New tech, items or story: open a Content discussion issue first to align on narrative, then send a `content.md` PR
