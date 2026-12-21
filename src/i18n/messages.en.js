// English UI copy. Keep the key set identical to messages.zh.js; npm test checks this.
export const MESSAGES_EN = {
  'doc.title': 'Tokenize · Stage 0: The Age of Human Computation',
  'topbar.update': 'New version · click to refresh',
  'topbar.community': 'Community',
  'topbar.help': 'Help',
  'lang.switchLabel': '中文',
  'lang.switchTitle': 'Switch language',
  'topbar.draftTitle': 'Current draft: {name} · click to open the notebook',
  'nav.views': 'Switch panel',
  'nav.viewsMobile': 'Switch panel (mobile)',
  'tab.bench': 'Bench',
  'tab.research': 'Research',
  'tab.shop': 'Shop',
  'tab.notebook': 'Notebook',
  'tab.notes': 'Notes',
  'tab.journey': 'Journey',

  'unit.perSec': '/s',
  'unit.tokensPerSec': 'Token/s',
  'unit.cash': 'cash',
  'unit.times': 'times',
  'list.sep': ', ',

  'core.aria': 'Core stats',
  'formula.aria': 'Production formula',
  'formula.lead': 'Output per second',
  'formula.legendN': 'Hands',
  'formula.legendP': 'Output per person',
  'formula.legendE': 'Education utilization',
  'formula.legendB': 'Organization bonus',
  'formula.legendM': 'Model burden',
  'power.label': 'Power',
  'power.note': 'Power limit = rated {rated} × output {output} × efficiency {efficiency} = {capacity}; base compute {base}',
  'power.limited': 'Power limited — build more power facilities or improve output and efficiency',
  'power.enough': 'Power sufficient',
  'power.none': 'No power supply yet',
  'ledger.aria': 'Resources and sale ratio',
  'tokens.title': 'Token stock',
  'tokens.tag': 'For research',
  'tokens.keep': 'Kept',
  'tokens.total': 'Produced total',
  'flow.title': 'Where output goes',
  'flow.source': 'Output',
  'flow.keep': 'Keep',
  'flow.sell': 'Sell',
  'flow.toTokens': 'Token stock',
  'flow.toCash': 'Cash',
  'flow.sliderAria': 'Sale ratio',
  'flow.sliderTitle':
    'Keeping or selling more than 50% triggers a focus bonus, up to +25% efficiency on the leading destination',
  'flow.ratioGroupAria': 'Sale ratio shortcuts',
  'flow.ratio0': '0% keep all',
  'flow.ratio50': '50% split',
  'flow.ratio100': '100% sell all',
  'flow.readout': 'Keep {keep}% · Sell {sell}%',
  'cash.title': 'Cash',
  'cash.tag': 'For the shop',
  'cash.income': 'Income',
  'cash.total': 'Total income',
  'ticker.aria': 'Status bar',
  'ticker.speed': 'Time speed',
  'ticker.speedAria': 'Speed',
  'mini.aria': 'Compact core stats',
  'mini.cash': 'Cash',
  'model.label': 'Current model',
  'model.meta': 'Burden ÷{burden} · Price {price} cash/Token',
  'contract.kicker': 'Alien contract',
  'contract.title': 'Contract notice',
  'contract.ack': 'Acknowledged',
  'contract.modelInfo': 'Current model: {name} ({params}) · compute burden ÷{burden} · price {price} cash/Token',
  'era.kicker': 'Era breakthrough',
  'era.title': 'A new era',
  'era.ack': 'Continue',

  'bench.aria': 'Calculator bench',
  'bench.mark': 'B',
  'bench.title': 'Bench',
  'bench.hintEmpty': 'Claim your first pair of hands and your first calculator will appear here.',
  'bench.hintHover': 'Hover a person to see their scratchpad',
  'bench.hintTap': 'Tap a person to see their scratchpad',
  'bench.count': 'N {workers} / Nmax {nmax} workers',
  'bench.countTitle': 'Tier cap C_tier = {tier}, workspace capacity C_workspace = {workspace}',
  'bench.tierChip': '{id} {name} · tier cap {cap}',
  'bench.nmaxNote': 'Nmax = min(tier cap {tier}, workspace {workspace}) = {nmax}',
  'bench.empty': 'The bench is empty. Claim your first pair of hands to seat your first calculator.',
  'bench.more': '{n} more at other benches',
  'bench.personAria': "View calculator {n}'s scratchpad",
  'bench.warningFull':
    'Workspaces are full (N {workers} / Nmax {nmax}). Expand workspaces in the shop or upgrade your social tier.',
  'complete.stamp': 'Done',
  'complete.title': 'Stage 0 · The Age of Human Computation — complete!',
  'complete.body':
    'From counting on fingers to human model inference, from one person to a whole human computation factory. Human output has hit its ceiling here.',
  'complete.next':
    'Stage 1 · The Age of Mechanical Computation is open: the research institute has expanded into mechanical awakening studies, while human computation keeps producing Token and cash.',

  'panel.close': 'Collapse ✕',
  'research.mark': 'R',
  'research.title': 'Research',
  'research.sidesLabel': 'Side tracks · optional boosts',
  'research.nextReady': 'Next mainline: {name} · ready to research!',
  'research.nextCost': 'Next mainline: {name} ({cost} Token)',
  'research.allDone': 'Mainline complete · Stage 0 graduated',
  'research.progress': 'Mainline {done}/{total}',
  'research.mainDone': 'The mainline is complete — graduation is next.',
  'shop.mark': 'S',
  'shop.title': 'Shop',
  'shop.empty': 'Everything in this tier is maxed out. Upgrade for new facilities.',
  'shop.historyShow': 'Show completed facilities ({n})',
  'shop.historyHide': 'Hide completed facilities ({n})',
  'notebook.mark': 'N',
  'notebook.title': 'Notebook',
  'notebook.newSave': '+ New draft',
  'notebook.import': 'Import notebook',
  'notebook.export': 'Export notebook',
  'notebook.reset': 'Clear this draft',
  'notebook.localStatus': 'Local save: stored automatically in this browser',
  'notebook.localStatusSaved': 'Local save: auto-saved {time}',
  'journey.mark': 'J',
  'journey.title': 'Journey',
  'notes.mark': 'N',
  'notes.title': 'Notes',
  'notes.progress': 'Discovered {found} / {total}',
  'notes.keyProgress': 'Key notes {found} / {total}',
  'notes.keyComplete': 'All key notes collected',
  'notes.keyBadge': 'Key',
  'notes.lockedTitle': '???',
  'notes.lockedHint': 'Not discovered yet',
  'notes.empty': 'No notes to record in this era yet.',
  'discovery.kicker': 'New note',
  'discovery.title': 'New notes discovered',
  'discovery.inlineTitle': 'New discoveries',

  'claim.kicker': 'Start',
  'claim.title': "You don't have a pair of hands yet.",
  'claim.body':
    'An alien civilization has sent un-inferred model weights and a purchase API. Claim your first calculator for 0 and start producing Token by counting on fingers.',
  'claim.button': 'Claim your first pair of hands for 0',
  'claim.tiny': 'One-time claim · starts producing right away',
  'reset.cancel': 'Not yet',
  'reset.confirm': 'Clear and restart',
  'work.close': 'Close',
  'work.ok': 'Got it',
  'help.title': 'Help',
  'help.close': 'Close ✕',
  'help.body': `
        <section>
          <h3>Core formula</h3>
          <p>Output per second is <code>TPS = N × P × E × B</code>.</p>
          <ul>
            <li><b>N Hands</b>: calculators at work, capped at <code>Nmax = min(tier cap, workspace capacity)</code>.</li>
            <li><b>P Output per person</b>: researching new technologies raises P.</li>
            <li><b>E Education utilization</b>: the closer to 1, the more of each new method is actually used.</li>
            <li><b>B Organization bonus</b>: collaboration bonus from organization and welfare facilities.</li>
          </ul>
          <p>Spend Tokens on research and cash in the shop to upgrade your social tier, hire people, expand workspaces, teach and furnish facilities. The first pair of hands is free.</p>
        </section>
        <section>
          <h3>Alien contracts and models</h3>
          <p>Effective TPS = base compute (N × P × E × B) ÷ the current model’s compute burden. Revenue = effective TPS × sales fraction × the model’s Token price.</p>
          <p>Alien contracts are accepted by effective TPS and do not depend on the tech tree or notes. Reaching the threshold triggers one notice and delivers a new model, which changes compute burden and Token price.</p>
        </section>
        <section>
          <h3>Output split and focus bonus</h3>
          <p>Part of the output is kept in Token stock, and part is sold for cash at 1 cash per Token. Changing the ratio only affects future output.</p>
          <p>Keeping or selling more than 50% triggers a focus bonus: efficiency on the leading destination rises linearly from 1× at 50% to 1.25× at 100%; a 50/50 split gets no bonus. The flow labels show the current bonus.</p>
        </section>
        <section>
          <h3>Research and side tracks</h3>
          <p>The mainline has 32 steps across five sub-stages (0A–0E), ending at “Human Model Inference”. Each technology costs Token and raises P while lowering the education level (usually 1 level; 0E mainline tech drops 2 levels at once).</p>
          <p>After mainline research, calculators’ work changes: the scratchpad illustration updates and a popup explains it. Hover or tap any person at the bench to see their current scratchpad at any time.</p>
          <p>Side tracks are optional and cost several times the next mainline step. Besides a small P multiplier, each carries one special effect: more P per 5 calculators, cheaper future research, cheaper tier upgrades, cheaper education items, slower shop price growth, extra workspace capacity, no education drop on side-track research, or 1 less level of education drop on research. Each card shows the exact value.</p>
        </section>
        <section>
          <h3>Education utilization E</h3>
          <p><code>E = 1 − 0.5 × 0.8^educationLevel</code>. Buying an education item gives +1 level; researching a new technology lowers it (normally −1 level, −2 for 0E mainline, never below 0). “Carry Rules” stops side-track research from lowering education, and “Result Reuse” reduces every future research drop by 1 level.</p>
          <p>Each milestone makes an old teaching method expire: after “Division”, Oral Teaching expires; after “Systems of Equations”, Apprenticeship expires; after “Matrix Multiplication”, Arithmetic Tutor expires. When one expires, the education level resets to 0 and E returns to 0.50; upgrade your social tier to switch to the new teaching method. Once the Mechanical Workshop opens, Mechanical Operation Training takes its place.</p>
        </section>
        <section>
          <h3>Mechanical production and power</h3>
          <p>Once the Mechanical Workshop opens, an operator’s price includes the person and the current machine; workspace capacity and operators are bought separately, existing people are kept and keep working, and there is no need to buy a machine for every worker. Education is rematched as equipment changes.</p>
          <p>Leaving hand cranking unlocks independent power: power limit = rated power × output factor × efficiency, and actual compute = min(base compute, power limit). Power facilities add up, the output factor is fixed with no random fluctuation, expanding power raises limited compute, and excess power never creates output out of nothing.</p>
        </section>
        <section>
          <h3>Shop and facilities</h3>
          <p>The shop only sells items for your current social tier. Upgrading retires the previous tier’s items, but B-class bonuses you already bought remain active. Upgrading requires the matching mainline milestone and cash. Items are sorted with purchasable ones first, then by workforce, workspace, education and facilities.</p>
          <p>Each B-class facility has up to 5 levels, with its own level name and text. Maxing it out triggers a bonus effect: research discount, tier upgrade discount, education discount, slower shop price growth or extra workspace. Cards show the next level’s text and name plus the max-level effect.</p>
        </section>
        <section>
          <h3>Journey and controls</h3>
          <p>The Journey records every step you have taken. Click a mainline node to see the work content and scratchpad from that time; click a side-track node for its description.</p>
          <p>Time speed can be 1×, 2×, 5× or 10×, accelerating production and income together. On desktop, Esc collapses panels or closes modals; on mobile, use the bottom tabs to switch pages.</p>
        </section>
        <section>
          <h3>Local saves</h3>
          <p>Each page in the notebook is an independent save: create, switch, rename, delete or clear them. Progress is saved automatically in this browser’s local storage and survives a refresh; clearing site data or switching browsers loses it.</p>
          <p>You can export the notebook as a JSON file and import it again: every imported page is appended as a new draft without overwriting existing progress, and corrupt or incompatible files show a clear message.</p>
          <p>The community edition has no cloud sync; add your own in a fork if you want cloud saves. All Tokens are simulated locally — no real model or API is connected.</p>
        </section>
        <section>
          <h3>Community and storylines</h3>
          <p>Research, purchases and upgrades can trigger discovery events that record observed phenomena in the Notes. All key notes must be collected to open research into the next era; completing the tech tree alone does not advance the era, and undiscovered key entries stay hidden as question marks.</p>
          <p>To write your own storyline, fork this repository, add new stages, tech, items and story in the configuration, then open a PR to list it on the community storylines page. Bug fixes, gameplay improvements and interaction PRs are welcome too.</p>
        </section>`,

  'tech.step': 'Mainline · step {step}',
  'tech.sideStep': 'Side track · optional boost',
  'tech.initialCost': 'Starting tech',
  'tech.research': 'Research',
  'tech.stampStart': 'Start',
  'tech.stampDone': 'Mastered',
  'tech.statusInitial': 'Included from the start · starting point',
  'tech.statusDone': 'Mastered · no more Token cost',
  'tech.statusReady': 'Enough Token — ready to research',
  'tech.statusShort': 'Not enough Token yet',
  'tech.effectPrefix': 'Effect: ',
  'tech.prereqNone': 'No prerequisites',
  'tech.prereqList': 'Requires: {list}',
  'tech.eduExpired':
    'A new stage begins: after this research the old teaching method ({names}) expires — education resets to 0, E returns to 0.50, and you need a higher social tier for a new teaching method',
  'tech.eduDrop': 'The new method is harder: research drops education utilization E by {drop} level(s); train more to recover',
  'tech.eduNoDrop': 'Research will not reduce education',

  'effect.pBonusPer5Workers': 'P +{pct}% per 5 calculators',
  'effect.researchDiscount': 'Future research cost −{pct}%',
  'effect.sideEduShield': 'Side-track research no longer lowers education',
  'effect.tierDiscount': 'Tier upgrade cost −{pct}%',
  'effect.eduPriceDiscount': 'Education items −{pct}%',
  'effect.shopGrowthReduce': 'Shop price growth −{n}',
  'effect.workspaceBonus': 'Workspace capacity +{n}',
  'effect.eduDropReduce': 'Education drops {n} less on research',

  'short.pBonus': 'P +{pct}%/5 workers',
  'short.research': 'Research −{pct}%',
  'short.sideEdu': 'Side: no edu drop',
  'short.tier': 'Upgrade −{pct}%',
  'short.edu': 'Edu −{pct}%',
  'short.shopGrowth': 'Growth −{n}',
  'short.workspace': 'Workspace +{n}',
  'short.eduDrop': 'Edu drop −{n}',

  'shop.impactPrefix': 'Impact: ',
  'shop.effectPower': 'Rated power +{n} per purchase',
  'shop.effectWorkers': '{factor} {name} +{n} per purchase',
  'shop.effectWorkspace': 'Workspace capacity +{n} per purchase (Nmax = min(tier cap, workspace capacity))',
  'shop.effectEducation': '{factor} {name} +{n} level(s) (closer to 1)',
  'shop.effectOrganization': '{factor} {name} +{n} per level',
  'shop.effectGeneric': 'Affects {factor}',
  'shop.maxEffect': 'Max-level effect: {text}',
  'shop.maxEffectActive': 'Max-level effect active: {text}',
  'shop.hintReady': 'Available now',
  'shop.owned': 'Owned {count} {unit}',
  'shop.ctaDefault': 'Buy',
  'shop.levelNext': 'Next Lv.{level} “{name}”: {text}',
  'shop.levelCurrent': 'Lv.{level} “{name}”: {text}',
  'shop.upgradeTo': 'Upgrade to Lv.{level} · {name}',
  'shop.hintRetired': 'From an older tier, replaced by your current organization',
  'shop.hintObsolete': 'This teaching method is obsolete; upgrade your social tier for a new one',
  'shop.hintMaxedEffect': 'Maxed out — bonus effect active',
  'shop.hintMaxed': 'Maxed out — cannot upgrade further',
  'shop.hintNoCash': 'Not enough cash yet',
  'shop.hintNoWorkspace': 'Workspaces are full — expand workspaces or upgrade your social tier',
  'shop.hintTierCap': "Reached the tier's worker cap — upgrade your social tier first",
  'shop.tierHead': 'Current tier · {count} items',
  'shop.tagWelfare': 'Welfare',

  'tier.locked': 'Locked',
  'tier.current': 'Current',
  'tier.passed': 'Passed',
  'tier.notReached': 'Not reached',
  'mystery.tier': '???',
  'tier.titleCurrent': 'Current social tier: {id} {name}',
  'tier.descMaxed': 'Highest tier reached · worker cap {n}.',
  'tier.discountNote': ' (side-track discount −{pct}%, base {cost})',
  'tier.titleNext': 'Next tier: {id} ???',
  'tier.descReady': "Upgrading unlocks this tier's organization, items and new teaching method.",
  'tier.descMissing': 'Complete mainline tech first: {names}.',
  'tier.reqReady': 'Upgrade cost {cost}',
  'tier.reqMissing': 'Milestone not met · upgrade cost {cost}',
  'tier.upgradeBtn': 'Upgrade · {cost} cash',

  'scratch.panelKicker': "Calculator's scratchpad · current method",
  'scratch.sideLabel': 'Helper tricks',
  'scratch.mathPrefix': 'Actual output per person = P × E × B = ',
  'scratch.mathUnit': ' Token/s',
  'scratch.mathTimes': ' × ',
  'scratch.perNote':
    'Theoretical output per person P = {p}; actual output per person = P × E × B; workers N = {n}; base compute {base}; model burden ÷ {burden}; effective TPS = {tps} Token/s.',
  'scratch.matchingLeft': 'Thing',
  'scratch.matchingRight': 'Notch',
  'scratch.knotsLabel': '{count} knots',
  'scratch.notchesCount': '{count} notches',
  'scratch.zeroNote': 'Write <b>0</b> in an empty tens place so <b>205</b> and 25 stay distinct.',
  'scratch.writtenNote': 'Write each step on its own line so anyone can check it.',
  'scratch.quotient': 'Quotient',
  'scratch.integerOrder': 'Order: parentheses → multiply/divide → add/subtract.',
  'scratch.powerNote': 'Big base, small exponent: {exp} copies of {base} multiplied.',
  'scratch.unknownReverse': '↓ Work backwards',
  'scratch.linearNote': 'Do the same to both sides, like removing equal weights from a balance.',
  'scratch.nineChaptersNote': 'Nine chapters · 246 problems: equations and elimination form a system.',
  'scratch.dotNote': 'Multiply matching entries and add the terms down the side.',
  'scratch.inferInput': 'Input',
  'scratch.inferOutput': 'Output',
  'scratch.empty': '(No scratchpad yet)',
  'tierScene.groupLabel': 'Long table · clay tokens · paper and brushes',
  'tierScene.teamLabel': 'Task board · crew leader · apprentices',
  'tierScene.workshopLabel': 'Copying · proofreading · division of labor · papermaking',
  'tierScene.factoryLabel': 'Crews · task dispatch · pipeline',
  'tierScene.stationFetch': 'Fetch',
  'tierScene.stationMultiply': 'Multiply',
  'tierScene.stationAccumulate': 'Accumulate',
  'tierScene.stationCopy': 'Copy',

  'save.defaultName': 'Draft {n}',
  'save.fallbackName': 'Draft 1',
  'save.active': 'Active',
  'save.lastSaved': 'Last saved {time}',
  'save.switch': 'Switch to this page',
  'save.rename': 'Rename',
  'save.delete': 'Delete',
  'save.nameInputAria': 'Draft name',
  'save.summaryNotClaimed': '{tier} · First hands not claimed yet',
  'save.summaryNotClaimedSub': 'Open this page and claim your first pair of hands for 0.',
  'save.summaryStageDone': 'Stage 0 complete',
  'save.summaryLine': '{where} · Mainline {done}/{total} · N {n}/{nmax} · TPS {tps}',
  'time.justNow': 'Just now',
  'time.today': 'Today {time}',
  'time.date': '{date} {time}',

  'toast.claimed': 'First pair of hands claimed',
  'toast.researched': 'Researched “{name}”',
  'toast.levelUp': '“{name}” upgraded to Lv.{level}',
  'toast.bought': 'Purchased “{name}”',
  'toast.ratio': 'Sell {sell}% · Keep {keep}%',
  'toast.ratioCashBonus': ' (cash +{pct}%)',
  'toast.ratioTokenBonus': ' (Token +{pct}%)',
  'toast.speed': 'Time speed {speed}×',
  'toast.renamed': 'Renamed to “{name}”',
  'toast.nameEmpty': 'Name cannot be empty',
  'toast.switched': 'Switched to “{name}”',
  'toast.created': 'Created “{name}”',
  'toast.deleted': 'Deleted “{name}”',
  'toast.reset': 'Current draft cleared',
  'toast.exported': 'Notebook exported',
  'toast.imported': 'Imported {count} draft(s)',
  'import.error.invalidJson': 'Import failed: the file is not valid JSON',
  'import.error.unsupportedFormat': 'Import failed: this is not a Tokenize notebook file',
  'import.error.unsupportedVersion': 'Import failed: the save is from a newer version and cannot be read',
  'import.error.empty': 'Import failed: the file contains no drafts',
  'import.error.noValidSaves': 'Import failed: no readable draft data found',
  'import.error.invalidFormat': 'Import failed: the notebook file is incomplete',
  'import.error.read': 'Could not read the file, please try again',
  'import.error.unknown': 'Import failed',

  'confirm.deleteTitle': 'Delete “{name}”?',
  'confirm.deleteLastDesc':
    'This is the last page in the notebook. Deleting it adds a fresh empty draft in its place.',
  'confirm.deleteDesc':
    "This page's Token, cash, tech, social tier and shop progress will be cleared permanently.",
  'confirm.deleteBtn': 'Delete',
  'confirm.resetTitle': 'Clear “{name}”?',
  'confirm.resetDesc':
    "This page's Token, cash, tech, social tier and shop progress will be cleared permanently. Other drafts are unaffected.",
  'confirm.resetBtn': 'Clear and restart',

  'error.failed': 'Action failed',
  'error.alreadyClaimed': 'Your first pair of hands has already been claimed',
  'error.alreadyResearched': 'Already researched — no need to repeat',
  'error.noTech': 'No such technology',
  'error.noItem': 'No such item',
  'error.maxTier': 'Already at the highest tier',
  'error.badRatio': 'Sale ratio must be between 0% and 100%',
  'error.badSpeed': 'Speed is not available',
  'error.cash': 'Not enough cash — short by {n}',
  'error.tokens': 'Not enough Token — short by {n}',
  'error.workspace': 'Not enough workspaces — {n} short',
  'error.tier': 'Reached the tier worker cap',
  'error.maxed': 'Already maxed out',
  'error.obsolete': 'Teaching method expired — upgrade your social tier',
  'error.locked': 'Locked — upgrade your social tier first',
  'error.retired': 'Retired with the previous tier',
  'error.prereq': 'Prerequisites not met',
  'error.missingTechs': 'Mainline milestone not met',
  'error.eraLocked': 'The new computing method is not open yet — connect the key notes of this era first',

  'work.kickerNext': 'Upcoming work · mainline step {step}',
  'work.kickerDone': 'Research complete · work changed · mainline step {step}',
  'work.kickerJourney': 'The work at that time · mainline step {step}',
  'work.kickerSide': 'Side track{stage}',
  'work.kickerSideWithStage': 'Side track · {stage}',
  'work.effectPrefix': 'Effect: ',
  'work.sideHelper': 'Scratchpad helper: {note}',
  'work.tierKicker': 'Social tier upgrade · {id}',
  'work.tierMeta': 'Worker cap {cap} · New facilities: {items}',
  'work.detailP': 'P output per person {before} → {after}',
  'work.detailExpiredWithEdu':
    'The old teaching method ({names}) expired: education {before} → 0, E returns to {after}; upgrade your social tier for a new teaching method',
  'work.detailExpiredNoEdu':
    'The old teaching method ({names}) expired; upgrade your social tier for a new teaching method',
  'work.detailEduDrop': 'The new method must be learned again: E education utilization {before} → {after}',
  'work.detailStageDone':
    'Stage 0 mainline tech is complete; research into the next era opens once the key notes are connected.',
  'work.detailSep': '; ',

  'stage.labelDone': '{stage} complete · {nextLabel}: {nextName}',
  'stage.labelCurrent': '{label} · {name}',

  'journey.rulerTitle': 'Mainline ruler',
  'journey.now': 'Now',
  'journey.stepFlag': 'Now · step {n}',
  'journey.allDone': 'All done',
  'journey.rulerReadout': 'Measured {done} / {total} steps · about {done} cm',
  'journey.tiersLabel': 'Social tiers',
  'journey.tierLine': '{id} {name} · passed {passed} / {total} tiers (now tier {current})',
  'journey.techTitle': 'Path of technology',
  'journey.techNote': 'Tap a node to see the work done then',
  'journey.stepN': 'Step {n}',
  'journey.start': 'Start',
  'journey.sideLabel': 'Side tracks',
  'journey.anchor': ' (beside “{name}”)',
  'journey.tierTitle': 'Path of social organization',
  'journey.tierNote': 'Each new tier retires old facilities and brings in new ones',
  'journey.maxEffectRow': '{desc} Max-level effect: {effect}',
  'journey.itemMaxSuffix': ' · Max: {effect}',
  'journey.lockedSide': '?',
  'journey.lockedMain': '???',
  'journey.lockedTitle': 'Not reached yet — keep going to reveal it.',
  'journey.clickMain': '{title} · click to see the work done then',
  'journey.clickSide': '{title} · click for details',
  'journey.stageLockedBlurb': 'Revealed when you get here.',
  'journey.tierLockedBlurb': 'Revealed when you upgrade to this tier.',
  'journey.itemNone': 'Not owned',
  'journey.itemOwned': 'Owned {count}{max}',
  'journey.itemExpired': ' · expired',
  'journey.itemRetired': ' · retired',
  'journey.itemMaxed': ' · maxed',
  'journey.itemNotOwnedThen': 'Not owned then',
  'journey.stageProgress': 'Mainline {done}/{total}',
  'journey.stageSideProgress': ' · Side {done}/{total}',
  'journey.summaryMain': 'Mainline {done} / {total}',
  'journey.summarySide': 'Side {done} / {total}',
  'journey.stageDone': 'Stage 0 complete',
  'journey.stageInProgress': 'Stage 0 in progress',
  'journey.unstartedTitle': '???',

  'community.title': 'Tokenize · Community Storylines',
  'community.back': '← Back to the main game',
  'community.subtitle': 'Community Storylines · Different stories built on the same engine',
  'community.headAria': 'Community links',
  'community.github': 'GitHub ↗',
  'community.submit': 'Submit a storyline',
  'community.controlsAria': 'Search and sort',
  'community.searchLabel': 'Search',
  'community.searchPlaceholder': 'Search by name, author, tag or description…',
  'community.sortLabel': 'Sort',
  'community.sortStars': 'Most stars',
  'community.sortName': 'Name A–Z',
  'community.sortAuthor': 'Author A–Z',
  'community.count': 'Storylines: {total}',
  'community.countMatch': 'Storylines: {total} · {matched} matching',
  'community.empty': 'No matching storylines. Try another keyword.',
  'community.loadError': 'Failed to load storylines: {message}',
  'community.contributeTitle': 'Want your storyline listed here?',
  'community.contributeBody1':
    'Fork this repository, keep the gameplay engine, add your stages, tech, items, story and illustrations under <code>src/content/</code> and <code>src/js/scratchpad.js</code>, then deploy the page to your own GitHub Pages. When ready, edit <code>src/community/forks.json</code> using the “Fork gallery” PR template.',
  'community.contributeBody2':
    'Review is light: complete storyline, playable on its own, working links, and it looks fun. Different story directions are all welcome.',
  'community.contributeBody3':
    'Listing rules and field notes are in <a href="https://github.com/Erix025/Tokenize/blob/main/docs/CONTRIBUTING.en.md" target="_blank" rel="noopener noreferrer">CONTRIBUTING.en.md</a>. Star counts are fetched live from the GitHub API and sorted descending; when rate-limited, the static number in the list is used.',
  'community.footerMain': 'Main game',
  'community.footerRepo': 'Source repository',
  'community.footerGuide': 'Contributing guide',
  'community.unnamed': 'Untitled storyline',
  'community.official': 'Official',
  'community.community': 'Community',
  'community.by': 'By {author}',
  'community.anonymous': 'Anonymous',
  'community.play': 'Play',
  'community.source': 'Source',
  'community.noDemoTitle': 'This storyline has no online demo link yet',
};
