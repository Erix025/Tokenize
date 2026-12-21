# Extending Guide

[中文](./EXTENDING.md) | English

You do not need to understand the engine first. Content and logic are separated:

- `src/content/` holds content data: technologies, shop items, social tiers, stages, stories and values
- `src/js/scratchpad.js` holds scratchpad illustrations and tier-upgrade scenes
- The rest of `src/js/` is the engine, saves and UI, which you usually do not need to touch

After editing, run:

```sh
npm test          # check config integrity and tests
npm run simulate  # see how the change affects pacing
npm run build && npm run serve  # open http://127.0.0.1:4173/ locally
```

## Add a technology

Open `src/content/technologies.js` and add an entry to the `TECHNOLOGIES` array (or copy an existing entry and edit it):

```js
{
  id: 'counting-song',
  name: 'Counting Song',
  stage: '0A',
  kind: 'side',
  cost: 5,
  prerequisites: ['one-to-one'],
  effect: { pMultiplier: 1.05 },
  description: 'Clap and count along; numbers stick better.',
  sideNote: 'Counting song: clap and count',
},
```

Required fields:

- `id`: unique identifier, must not collide with existing entries
- `name`: display name
- `stage`: sub-stage (`0A`–`0E`)
- `kind`: `main` or `side`
- `cost`: research cost in Tokens
- `prerequisites`: array of prerequisite tech ids
- `effect.pMultiplier`: multiplier on theoretical productivity P
- `description`: one-line description
- `sideNote`: side tracks only; the helper chip shown on the scratchpad

Mainline nodes also need a `scratchpad` template — copy an existing node's structure; template names live in `RENDERERS` in `src/js/scratchpad.js`. Optional fields (`eduDrop` and side effects such as `researchDiscount`, `tierDiscount`, `workspaceBonus`) are documented in the comment at the top of `technologies.js`; copy from an existing entry.

## Add a shop item or facility

Open `src/content/shop.js`, add an entry, and include its `id` in the matching tier's `items` array in `src/content/tiers.js`.

Minimal example (an education item):

```js
{
  id: 'evening-class',
  tier: 2,
  tag: 'Education',
  name: 'Evening Class',
  factor: 'E',
  effect: { educationLevels: 1 },
  baseCost: 50,
  costGrowth: 1.6,
  maxLevel: 10,
  expiresAtTech: 'division',
  unit: 'level',
  cta: 'Open',
  description: 'One more lesson under the lamp; new methods stick better.',
},
```

- `factor` picks the stat: `N` workers, `Nmax` workspace, `E` education, `B` organization bonus
- Use `effect.workers` for recruiting, `effect.workspace` for workspaces, `effect.bPerLevel` for organization facilities
- For a B-class facility, copy an existing facility — keep `maxLevel`, `maxLevelEffect` and per-level `levels` text, then edit names and values

## Add a tier, stage or storyline

- **New tier**: add an entry to `SOCIAL_TIERS` in `src/content/tiers.js` with milestone techs, upgrade cost, capacity, `story` (shown in the upgrade modal) and `scene` (a key in `TIER_SCENES` in `src/js/scratchpad.js`)
- **New stage**: add an entry in `src/content/stages.js` and attach tech/tiers to the matching `stage` / `id`
- **New storyline**: usually no engine changes are needed; editing stages, tech, items, tiers and copy in `src/content/` is enough
- **New illustration**: add a renderer in `src/js/scratchpad.js` following existing templates; if you cannot draw, reuse an existing template or use text first

## Prefer not to edit code?

Give this to an AI agent and describe what you want:

```text
First read README.md, docs/EXTENDING.md and docs/CONTRIBUTING.md.
I want to add a new side technology / shop item / storyline to Tokenize: ...
Please edit the matching files under src/content/ (and src/js/scratchpad.js if a new illustration is needed),
add tests, and run npm test and npm run simulate to verify.
```

## Common pitfalls

- Two entries accidentally share the same `id`
- A new shop item is not listed in `items` in `tiers.js`
- A prerequisite id does not exist or belongs to another stage
- Renaming or changing an old entry's `id` breaks old saves; prefer adding new entries over renaming

`npm test` catches most of these and tells you what to fix.
