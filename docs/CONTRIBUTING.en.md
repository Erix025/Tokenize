# Contributing

[中文](./CONTRIBUTING.md) | English

Thanks for playing — and for helping make Tokenize better. The project deliberately stays **dependency-free, local-first and configuration-driven**, so changing a number, adding copy or building an entire storyline is accessible.

## Get started

Node.js 22 is required:

```sh
npm run build     # src/ → dist/
npm run serve     # http://127.0.0.1:4173/
npm test          # 31 unit tests
npm run simulate  # five automated playthroughs + fuzz test
```

Before opening a PR, make sure `npm test` passes. If you changed values, rules or content, also run `npm run simulate`.

## Ways to contribute

You can start from any of these directions:

- **Framework & engineering**: engine, saves, build, tests, offline play, performance and accessibility
- **Interaction & UX**: layout, controls, onboarding, feedback and mobile polish
- **Gameplay & balance**: new mechanics, side tracks, value curves, economy and pacing
- **Stability**: reproduce bugs, fix edge cases, add regression tests and keep old saves compatible
- **Story & content**: new eras, technologies, shop items, copy, illustrations and worldbuilding
- **Your own storyline**: fork the repository, write a complete storyline in `src/content/`, then apply to list it on the community page

### Report a bug

Use the [Bug report template](https://github.com/Erix025/Tokenize/issues/new?template=bug_report.md). Include reproduction steps, browser/OS and your current draft progress if possible. A screenshot or a state snapshot from `?debug=1` helps a lot.

### Discuss game content

Use the [Content discussion template](https://github.com/Erix025/Tokenize/issues/new?template=content_discussion.md) for new eras, technologies, items, copy or worldbuilding. If you want to turn an idea into your own fork, you are welcome to do that without merging into the mainline.

### Suggest gameplay or UX changes

Use the [Gameplay & UX template](https://github.com/Erix025/Tokenize/issues/new?template=gameplay_feedback.md).

### Send a PR to the mainline

Fork the repository, branch from `dev`, open the PR against `dev`, and pick a PR template based on the change:

| Change type | Template | Append to PR URL |
| --- | --- | --- |
| Game interaction / UI / copy | `interaction.md` | `?template=interaction.md` |
| Core gameplay / balance | `gameplay.md` | `?template=gameplay.md` |
| Content / story / art | `content.md` | `?template=content.md` |
| Stability / bug fix | `bugfix.md` | `?template=bugfix.md` |
| Fork gallery entry | `fork-gallery.md` | `?template=fork-gallery.md` |

For example:
`https://github.com/Erix025/Tokenize/compare/dev...your-branch?expand=1&template=gameplay.md`

The default template is `.github/pull_request_template.md`.

## Bilingual Chinese/English requirement

Since the Stage 0 bilingual release, **every new or edited piece of project content must ship in both Chinese and English**: game content (stages, tiers, tech, items, facility levels, scratchpad text), UI copy, the Help modal and the community page. `npm test` fails on missing translations, key mismatches or Chinese left in English.

- Content data: Chinese lives in `src/content/`; English lives in `src/content/locales/en.js`, keyed by the same entry `id` (`tier` for social tiers)
- UI copy: paired in `src/i18n/messages.zh.js` and `src/i18n/messages.en.js` with identical keys and placeholders
- Community listing entries: `name`, `description` and `tags` are best written as `{ "zh": "…", "en": "…" }` objects; the official mainline entry must provide both

## Build your own storyline (fork)

For fields and minimal examples, see the shorter [Extending Guide](./EXTENDING.en.md).

The mainline keeps one coherent official story; parallel eras, alternate worlds, translations and classroom editions are welcome as forks.

1. Fork this repository
2. Keep the core loop and `src/js/engine.js` (extend them if you want)
3. Add stages, tech, items, stories and values in `src/content/`; add scratchpad or tier illustrations in `src/js/scratchpad.js`
4. Run `npm test`, `npm run simulate`, then `npm run build && npm run serve` locally
5. In your fork's **Settings → Pages**, set **Source** to **GitHub Actions**
6. Submit your storyline to the community gallery as described below

Mainline principles:

- New entries must be data-driven (`src/content/` / `src/js/scratchpad.js`), not hard-coded in the UI
- Every new user-facing content string and UI label must ship in both Chinese and English (see “Bilingual Chinese/English requirement” above)
- Add tests for new rules or balance changes, and update affected help copy in both languages
- Keep old saves readable: do not casually change IDs or save field meanings; add migration in `sanitizeState` when needed

## Fork gallery: get your fork listed

The community page at `https://erix025.github.io/Tokenize/community/` reads `src/community/forks.json`, supports search and sorts by GitHub stars (fetched live).

Process:

1. Add one entry to `src/community/forks.json` in your fork
2. Open a PR using the [Fork gallery template](https://github.com/Erix025/Tokenize/compare/dev...your-branch?expand=1&template=fork-gallery.md)
3. The maintainer does a light review

Entry fields:

| Field | Required | Notes |
| --- | --- | --- |
| `name` | yes | Storyline name; `{ "zh": "…", "en": "…" }` is recommended, a plain string also works |
| `author` | yes | GitHub username |
| `repo` | yes | Repository URL, e.g. `https://github.com/you/tokenize-xxx` |
| `demo` | recommended | Playable URL (usually GitHub Pages); use `""` if none |
| `description` | yes | One or two sentences about the story and gameplay; `{ "zh": "…", "en": "…" }` is recommended |
| `tags` | no | Array of strings; each item may also be a bilingual object |
| `language` | no | Primary language, e.g. `zh` or `en`; use `zh / en` for bilingual storylines |
| `stars` | no | Initial star count; the page refreshes it from the GitHub API |
| `official` | no | Only for the official mainline; leave out for community forks |

Listing criteria:

- Forked from Tokenize and keeps the core loop, or clearly documents gameplay differences
- Has a complete, playable story arc or stage — not an empty shell
- Demo link works, or the repo explains how to run locally
- Clearly identifies itself as a fork and does not impersonate the mainline
- Accurate description, tags and links
- It looks fun to play

Stars are only used for sorting on the community page and do not affect listing.

## Development conventions

- **Branch model**: `main` is the stable release branch and `dev` is the integration branch; cut feature branches from `dev` and open PRs against `dev`, with required `test` and `build` checks. Both `main` and `dev` are protected and must not be pushed to directly
- **Bilingual Chinese/English (required)**: every user-facing content string and UI label must exist in both Chinese and English. Chinese content lives in `src/content/`; English lives in `src/content/locales/en.js` (keyed by entry `id`, `tier` for social tiers). UI copy is paired in `src/i18n/messages.zh.js` and `src/i18n/messages.en.js` with identical keys and `{placeholders}`. New content entries, copy edits, the Help modal and the community page must update both languages together; `npm test` catches missing translations, key mismatches and Chinese left in English
- **Zero dependencies**: do not add npm packages, build tools or external CDN assets; everything uses relative paths so it works on GitHub Pages and a plain static server
- **Local-first**: the main branch does not include cloud sync, accounts or a backend; add those in your own fork
- **Config-driven**: new tech, items, tiers, stories and values live in `src/content/`; illustration templates live in `src/js/scratchpad.js`
- **Engine/UI split**: `engine.js` and `saves.js` do not touch the DOM and are unit-tested; rendering lives in `ui.js`
- **Save compatibility**: keep existing draft saves readable and add migration when necessary
- **Tests**: `npm test` covers engine rules, config invariants, saves and migration; add tests for new rules
- **Balance**: run `npm run simulate` before and after balance edits
- **Copy**: keep UI copy concise in both Chinese and English with matching meaning; detailed explanations belong in the Help modal rather than long paragraphs on the page
- **Commits**: keep each PR focused; do not commit `dist/`, `node_modules/` or temporary files

## Review process

- Issues and PRs are usually reviewed within a week
- Interaction PRs are checked on desktop and mobile; gameplay PRs are checked against tests and simulations; content PRs are checked for narrative fit, save compatibility and bilingual completeness
- Fork gallery PRs only get a light review against the criteria above
- For large changes or mainline story shifts, open a Content discussion issue first

## Need help?

Open an issue describing what you want to do, or check [ROADMAP.en.md](./ROADMAP.en.md) for directions the maintainer is currently exploring.
