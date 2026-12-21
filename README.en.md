# Tokenize

[中文](./README.md) | English

> Turn human computation into a paper workshop that produces Tokens.

![Tokenize preview](./docs/preview.png)

## Our story

An alien civilization hands humanity a batch of un-inferred model weights and a purchase API. They do not care how we compute, only that Tokens keep flowing into the model and results keep coming out.

So humanity starts from the humblest place: ten fingers, a bundle of sticks, knots on a rope, the first notch on a bone. Then come numerals, place value and written expressions, multiplication, fractions, decimals and equations, matrices and pipelines. One person's scratchpad grows into a crew, then into a workshop with roles, teaching and shifts, and finally into a self-running workshop of human computation that feeds manual inference into the model.

That is Tokenize: an incremental game about how computation gets organized, and a scratchpad nobody has finished writing yet.

The mainline is wrapping up its first formal target, v0.1.0: **Stage 0: The Age of Human Computation** and **Stage 1: The Age of Mechanical Computation** run from finger counting to an automated mechanical workshop, with alien contracts, discovery notes, an expandable formula tree, mechanical power and local save import/export. The eras after them — steam, electrification, electronic, general-purpose and massively parallel computation — and all parallel storylines are left for the community to write together. The mainline keeps moving forward under the maintainer; anyone is also welcome to fork their own storyline and link it back through the community gallery.

## Just want to play?

- Play online (GitHub Pages): **https://erix025.github.io/Tokenize/**
- Development preview (`dev` branch): **https://erix025.github.io/Tokenize/dev/**
- Community storylines: **https://erix025.github.io/Tokenize/community/**

Open the page and click “Claim your first pair of hands for 0”. Progress is saved automatically in the current browser; clearing site data or switching browsers loses it.

> If the online link does not work yet, the repository has not been pushed or GitHub Pages has not been enabled. Follow “Deploy to GitHub Pages” below, or run it locally.

## Run locally

Requires Node.js 22. There are no third-party dependencies:

```sh
npm run build     # copy the game and community page to dist/
npm run serve     # open http://127.0.0.1:4173/
npm test          # unit tests
npm run simulate  # automated playthroughs and stress test
```

Local preview runs at `http://127.0.0.1:4173/`, and the community page is at `http://127.0.0.1:4173/community/`. Append `?debug=1` to expose `window.__tokenize` (`snapshot()`, `replaceState()`, `factors()`, `library()`, `save()`, etc.) in the console.

## Let an AI agent start it for you

Copy this prompt into any coding agent (the full version is in [AGENT_PROMPT.md](./docs/AGENT_PROMPT.md)):

```text
You are working in the Tokenize repository: a zero-dependency, front-end-only local incremental game (Node.js 22).
First run `npm test` and `npm run simulate` to confirm the baseline, then run `npm run build && npm run serve`,
and open http://127.0.0.1:4173/ in a browser. Briefly introduce the gameplay to the user in a few sentences first,
then play and check the UI.
If the user asks you to change gameplay or content, read README.md and docs/CONTRIBUTING.md, docs/ROADMAP.md first;
only edit files in this repository and content data under src/content/, keep it dependency-free,
do not add a backend or cloud sync, and do not git push.
```

## Gameplay at a glance

- You run a computation workshop that produces Tokens: keep some for research, sell some to the alien civilization for cash.
- Spend Tokens at the Research Institute to master new mathematical methods and change how your calculators work; spend cash in the shop to hire people, expand workspaces, teach and furnish the organization.
- Education, organization and social tiers determine how much of each new method actually gets used. Every mainline breakthrough and social-tier upgrade brings new changes and story.
- Alien contracts are accepted by effective TPS and deliver new models with their own normalized compute burden and Token price; research, purchases and tier upgrades trigger discovery notes, and collecting key notes opens the next era while completing the tech tree alone does not.
- Stage 1 spans hand-cranking, precision mechanics, powered mechanics and the automated workshop; after leaving hand cranking, the power limit is rated power × output factor × efficiency, and actual compute is the minimum of base compute and that limit.
- The formula area offers an expandable numerical tree for effective TPS, actual compute, model burden, education, power bottleneck and revenue sources.
- Progress is saved in your browser, and the notebook keeps multiple independent drafts with JSON export/import. The Help button in the top-right has the full rules; the Journey view lets you revisit every step and the scratchpad used at the time.
- The UI and all Stage 0–1 content are bilingual (Chinese/English): switch with the language button in the top bar, or open with `?lang=en`; the community page supports both too. All future project content is required to ship in both languages.

## How to contribute

Whether it is fixing a bug, tuning a number, or writing a whole new world, you are welcome. Pick a direction:

- **Framework & engineering**: engine, saves, build, tests, offline play, performance and accessibility
- **Interaction & UX**: layout, controls, onboarding, feedback and mobile polish
- **Gameplay & balance**: new mechanics, side tracks, value curves, economy and pacing
- **Stability**: reproduce bugs, fix edge cases, add regression tests and keep old saves compatible
- **Story & content**: new eras, technologies, shop items, copy, illustrations and worldbuilding (new content must ship in both Chinese and English)
- **Your own storyline**: fork the repository, write a complete storyline in `src/content/`, then apply to list it on the community page, where storylines are searchable and sorted by stars

If you are not sure where to start, check the near-term plan in the [Roadmap](./docs/ROADMAP.en.md). Development conventions, issue/PR templates and listing criteria live in the [Contributing Guide](./docs/CONTRIBUTING.en.md). For AI agents helping with content or storylines, point them to the prompts in [docs/AGENT_PROMPT.md](./docs/AGENT_PROMPT.md).

## Project layout

```text
docs/
├── preview.png           # README preview image
├── CONTRIBUTING.md / CONTRIBUTING.en.md  # contributing guide (conventions, issue/PR templates, gallery criteria)
├── ROADMAP.md / ROADMAP.en.md            # mainline roadmap
├── EXTENDING.md / EXTENDING.en.md        # field reference and minimal examples
└── AGENT_PROMPT.md       # prompts for AI agents
src/
├── index.html            # main game page
├── style.css
├── content/              # story, tech, items, values and rule parameters (edit here for forks, Chinese)
│   ├── locales/en.js     # English content overlay (must be updated with new content)
│   ├── economy.js        # economy and formula parameters
│   ├── stages.js         # stages and sub-stages
│   ├── tiers.js          # social tiers, upgrade stories and scene references
│   ├── technologies.js   # technology tree (mainline and side tracks)
│   ├── shop.js           # shop items and facilities
│   ├── discoveries.js    # discovery notes and action-triggered events
│   ├── models.js         # models, compute burden and alien contracts
│   ├── transitions.js    # era transitions
│   ├── power.js          # mechanical power unlock and factors
│   ├── legacy.js         # legacy facility migration table
│   └── index.js          # assembles and exports DEFAULT_CONFIG
├── community/            # standalone community storyline page
│   ├── index.html
│   ├── community.css
│   ├── community.js
│   └── forks.json        # curated storyline list
├── i18n/                 # language detection, translate helper and UI copy
│   ├── index.js
│   ├── messages.zh.js
│   └── messages.en.js
└── js/
    ├── engine.js         # pure logic: formulas, tick, purchases, research, saves
    ├── saves.js          # local notebook: multiple drafts, migration
    ├── format.js         # number formatting
    ├── formula-tree.js   # expandable numerical formula tree
    ├── scratchpad.js     # scratchpad illustrations and tier scenes
    └── ui.js             # DOM rendering and interaction
scripts/
├── build.mjs             # src/ → dist/
├── verify-dist.mjs       # verify dist output, relative refs and static serving
├── serve.mjs             # local static preview server
└── simulate.mjs          # automated playthroughs and stress test
tests/
├── engine.test.mjs
├── saves.test.mjs
├── formula-tree.test.mjs # formula tree consistency tests
├── i18n.test.mjs         # bilingual copy and content coverage tests
├── build.test.mjs        # build output verification and static smoke test
└── community.test.mjs
.github/
├── workflows/            # CI and GitHub Pages deployment
├── ISSUE_TEMPLATE/
└── PULL_REQUEST_TEMPLATE/
```

## Wanna add something new?

You do not need to understand the engine or UI code. Tech, items, stories and values live in `src/content/`, and scratchpad/tier illustrations live in `src/js/scratchpad.js`. After editing, run `npm test` and `npm run simulate`.

- Add a technology: copy an existing entry in `src/content/technologies.js`, change its name, cost, description and effect, and add the English under `technologies` in `src/content/locales/en.js`
- Add a shop item: add an entry in `src/content/shop.js`, include its `id` in the matching tier's `items` in `src/content/tiers.js`, and add the English in `locales/en.js`
- Write your own storyline: edit stages, tiers and copy in `src/content/`; add new illustrations in `src/js/scratchpad.js`
- Edit UI copy: update `src/i18n/messages.zh.js` and `src/i18n/messages.en.js` together; `npm test` checks both languages

See the [Extending Guide](./docs/EXTENDING.en.md) for the full field reference and minimal examples. If you prefer not to edit code yourself, give the [AI agent prompt](./docs/AGENT_PROMPT.md) to an agent and ask it to make the change.

## Deploy to GitHub Pages

The repository includes `.github/workflows/pages.yml`, which tests and builds on every push to `main` or `dev`, then deploys `main` to `/Tokenize/` and the `dev` preview to `/Tokenize/dev/`. Open day-to-day PRs against `dev`.

For the first deployment:

1. In **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**
2. Push to `main` (or manually run `Deploy GitHub Pages` in **Actions**)

The site will be available at `https://<your-github-username>.github.io/Tokenize/`. Fork the repository and enable Pages to deploy your own storyline. Everything uses relative paths, with no server or environment variables required.

## Local saves and cloud sync

The community edition is local-only and **does not include cloud sync**: progress is stored in your browser's `localStorage`. If you want accounts, cloud saves or analytics, implement them in your own fork; the old cloud sync code is not part of the main branch.

## Roadmap

The maintainer's plan for the main branch is in [docs/ROADMAP.en.md](./docs/ROADMAP.en.md) (Chinese: [docs/ROADMAP.md](./docs/ROADMAP.md)). It is not a contract and does not restrict forks — open an issue to discuss different ideas or build your own storyline.

## More documents

- [中文 README](./README.md)
- [Contributing guide](./docs/CONTRIBUTING.en.md) / [中文](./docs/CONTRIBUTING.md)
- [Roadmap](./docs/ROADMAP.en.md) / [中文](./docs/ROADMAP.md)
- [Extending guide](./docs/EXTENDING.en.md) / [中文](./docs/EXTENDING.md)
- [AI agent prompts](./docs/AGENT_PROMPT.md)
- [Issue templates](https://github.com/Erix025/Tokenize/issues/new/choose)
- [Community storylines](https://erix025.github.io/Tokenize/community/)
- [License](./LICENSE)

## License

This project is licensed under the [PolyForm Noncommercial License 1.0.0](./LICENSE): noncommercial use, modification and distribution are permitted, and **commercial use is prohibited**. Forks, noncommercial storylines and classroom use are welcome; for commercial licensing, contact the maintainer. The full terms in [LICENSE](./LICENSE) govern.
