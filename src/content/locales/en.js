// 第零阶段内容的英文文案覆盖层。
// 结构按 id / tier 对应 src/content 下的中文数据；界面层用 localizedConfig('en') 合并。
// 新增或修改任何内容条目时，必须在这里同步补上英文，npm test 会检查缺漏。
export const EN_CONTENT = {
  stages: {
    0: {
      label: 'Stage 0',
      name: 'The Age of Human Computation',
      blurb: 'No electricity, no steam engines. Just people, paper, pencils and ten fingers.',
    },
    1: {
      label: 'Stage 1',
      name: 'The Age of Mechanical Computation',
      blurb: 'Put levers, gears and transmissions together to lift people out of repetitive hand calculation.',
    },
  },

  subStages: {
    '0A': { title: 'Primitive Counting', blurb: 'Keep count with fingers, sticks and knots.' },
    '0B': { title: 'Age of Numerals', blurb: 'Symbols, zero and place value let numbers be written down.' },
    '0C': { title: 'Age of Arithmetic', blurb: 'Four operations, fractions and decimals — faster and more accurate.' },
    '0D': { title: 'Age of Algebra', blurb: 'Use unknowns, equations and matrices to describe more complex relations.' },
    '0E': { title: 'Human Inference Workshop', blurb: 'Break matrix operations into a pipeline and run model inference by hand.' },
    '1A': { title: 'Mechanical Awakening', blurb: 'Combine levers, gears and transmissions to build the first hand-cranked adder.' },
  },

  socialTiers: {
    1: {
      name: 'Individual & Gathering',
      blurb: 'One person, one pair of hands, and helpers starting to gather around.',
    },
    2: {
      name: 'Primitive Calculation Group',
      blurb: "Someone records, someone teaches; numbers leave one person's head for the first time.",
      story:
        "The fire pit grew crowded. Some kept count, some taught, and for the first time numbers left one person's head — the long table filled with people who could write symbols.",
    },
    3: {
      name: 'Calculation Crew',
      blurb: 'With a crew leader, workflow and apprentices, many hands start working in rhythm.',
      story:
        'With crew leaders, task boards and apprenticeships, a group of hands computed to the same beat for the first time. Mistakes got checked; slow work got nudged along.',
    },
    4: {
      name: 'Manual Calculation Workshop',
      blurb: 'Copying, proofreading, division of labor and shifts turn the workshop into a system.',
      story:
        'The workshop got a roof, roles and shifts. Copyists, proofreaders and formula writers each had a post, paper never ran out, and computation grew from scattered craft into a respectable trade.',
    },
    5: {
      name: 'Human Computation Factory',
      blurb: 'Multiple crews coordinate and split matrix operations into a chain of stations.',
      story:
        'Crews work side by side in one great workshop; tasks are split into small pieces and passed down the line station by station. Human computation reached its peak — and for the first time touched its own ceiling.',
    },
    6: {
      name: 'Mechanical Workshop',
      blurb: 'The first hand-cranked adder arrives, and the workshop starts trading hands for cranks and gears.',
      story:
        'The hand-cranked adder turns in the workshop. Someone works the crank, someone oils the gears, someone teaches new operators to read the scales. The old wooden tables remain — only now a machine sits beside them, doing some of the arithmetic for us.',
    },
  },

  discoveryNotes: {
    'note-one-to-one': {
      title: 'Notches and Sheep',
      text: 'One sheep for one notch. You do not need the total — the counts still line up one to one.',
    },
    'note-fire-pit': {
      title: 'Firelight and Shadows',
      text: 'A fresh log goes on the fire pit. Shadows sway on the wall, and the work in everyone’s hands gets a little brighter.',
    },
    'note-repeated-addition': {
      title: 'Repeated Addition',
      text: 'The same number added again and again; the ledger grows longer by the line. If something could repeat that one step for us, it might save a good deal of lamp oil.',
    },
    'note-oral-teaching': {
      title: 'Once More by Word of Mouth',
      text: 'The same mnemonic is recited a hundred times a day. After a while, even the wind at the corner sounds like it is repeating it too.',
    },
    'note-lever': {
      title: 'Lever and Fulcrum',
      text: 'A wooden pole under a stone, pressed down lightly, lifts a millstone heavier than a person. Strength does not have to come from arms alone.',
    },
    'note-flowing-water': {
      title: 'Flowing Water and the Wheel',
      text: 'Water runs down the slope, and the wheel on the bank turns without stopping. Nobody pushes it, yet it keeps on turning.',
    },
    'note-transmission': {
      title: 'Passing Motion Along',
      text: 'Two millstones sit close together; when one turns, the other turns with it. Teeth catch on teeth, and the motion passes along.',
    },
    'note-hand-at-limit': {
      title: 'The Limit of Repetition',
      text: 'The same single step, done ten thousand times by one person. Hands ache, lamps go out, yet the answer keeps waiting to be worked out again and again.',
    },
  },

  models: {
    'model-trial': { name: 'Trial Run Model' },
    'model-0.6b': { name: '0.6B Model' },
  },

  contracts: {
    'contract-trial': {
      title: 'Trial Acceptance Notice',
      text: 'Trial run accepted. Formal 0.6B model weights have been delivered. Continue meeting the TPS requirement for inference delivery.',
    },
  },

  eraTransitions: {
    'transition-0-1': {
      title: 'The One Who Connected the Discoveries',
      text: 'An old artisan in the workshop sets levers, flowing water, turning millstones and endless repetition side by side: if gears could take over that repeated step, calculation would no longer rest entirely on human hands. The research institute expands to try building mechanical devices, while human computation keeps producing Token and cash.',
    },
  },

  factorInfo: {
    N: { name: 'Hands', desc: 'Calculators actually at work' },
    Nmax: { name: 'Worker cap', desc: 'Maximum people allowed by the current social tier and workspaces' },
    P: { name: 'Output per person', desc: 'Theoretical Tokens each pair of hands can produce per second' },
    E: { name: 'Education utilization', desc: 'Share of the new method actually used; closer to 1 is better' },
    B: { name: 'Organization bonus', desc: 'Collaboration bonus from facilities, rules and welfare' },
    PWR: { name: 'Power', desc: 'Rated mechanical power; actual compute is capped by the power limit' },
  },

  technologies: {
    // ---------- 0A ----------
    'finger-counting': {
      name: 'Finger Counting',
      description:
        "Open your ten fingers: one, two, three... humanity's first computing tool, and your starting point.",
      scratchpad: {
        title: 'Counting on Fingers',
        caption: 'Count from one to ten, then start again. Ten fingers were the first counter.',
      },
    },
    'one-to-one': {
      name: 'One-to-One Matching',
      description:
        'One sheep for one notch. You can tell whether something is missing without counting the total.',
      scratchpad: {
        title: 'One-to-One Matching',
        caption: 'Pair each thing with a notch: if they match up, the counts are equal.',
        data: { leftLabel: 'Sheep', rightLabel: 'Notches' },
      },
    },
    'tally-sticks': {
      name: 'Tally Sticks',
      description:
        'Lay down a stick for each thing counted. Sticks keep the number so you do not have to hold your fingers up.',
      scratchpad: {
        title: 'Tally Sticks',
        caption: 'One stick stands for one count; bind five into a bundle to count faster.',
      },
    },
    'tally-knots': {
      name: 'Knot Tallying',
      description: 'Tie knots in a rope to count. A rope fits in your pocket, so the number travels with you.',
      scratchpad: {
        title: 'Counting with Knots',
        caption: 'One knot records one thing; knots do not come loose, so the count stays.',
        data: { label: '5 knots' },
      },
    },
    'notch-records': {
      name: 'Notch Records',
      description: 'Cut notches into bone and wood. Come back days later and the record is still there.',
      scratchpad: {
        title: 'Notch Records',
        caption: 'Notches on a bone do not fade: what you cut today can still be counted tomorrow.',
      },
    },
    'grouped-counting': {
      name: 'Grouped Counting',
      description:
        'Count in fives and bundle in tens for faster counting and checking; every 5 calculators together give the whole group another efficiency boost.',
      sideNote: 'Grouped counting: count by fives',
    },

    // ---------- 0B ----------
    'number-symbols': {
      name: 'Number Symbols',
      description: 'Use fixed symbols to stand for amounts, instead of cutting a fresh notch every time.',
      scratchpad: {
        title: 'Number Symbols',
        caption: 'Each symbol stands for a fixed amount; write it down and anyone can read it.',
        data: {
          items: [
            ['I', '1'],
            ['II', '2'],
            ['III', '3'],
            ['IV', '4'],
            ['X', '10'],
          ],
        },
      },
    },
    zero: {
      name: 'Zero',
      description: 'When a place is empty, mark it with a zero so place values do not shift.',
      scratchpad: {
        title: 'Zero: Holding an Empty Place',
        caption: 'Write 0 when the tens place is empty. Without it, 205 and 25 look alike.',
        data: { columns: ['Hundreds', 'Tens', 'Ones'] },
      },
    },
    'place-value': {
      name: 'Decimal Place Value',
      description:
        'The same symbol means a different value in each position; large numbers become short and easy to write.',
      scratchpad: {
        title: 'Decimal Place Value',
        caption: 'From right to left, each place is ten times the previous one; where a digit sits decides its value.',
        data: { columns: ['Thousands', 'Hundreds', 'Tens', 'Ones'] },
      },
    },
    'written-expressions': {
      name: 'Written Expressions',
      description: 'Write the calculation out as a row so others can check it too.',
      scratchpad: {
        title: 'Written Expressions',
        caption: 'Each step goes on one line: you can follow it, and so can anyone else.',
      },
    },
    addition: {
      name: 'Addition',
      description: 'Combine two piles into one: carry at ten, far faster than counting from scratch.',
      scratchpad: {
        title: 'Column Addition',
        caption: 'Add ones to ones and tens to tens; at ten, carry one to the next column.',
        data: { note: 'Ones: 7 + 5 = 12 — write 2, carry 1' },
      },
    },
    subtraction: {
      name: 'Subtraction',
      description: 'Take some away from a pile: if a column is too small, borrow one from the next.',
      scratchpad: {
        title: 'Column Subtraction',
        caption: 'When the ones are too small, borrow one ten from the tens place.',
        data: { note: 'Ones: 2 is less than 7 — borrow 1 ten' },
      },
    },
    'counting-rods': {
      name: 'Counting Rods',
      description:
        'Place little bamboo rods across and upright to show places; arranging beats mental math, and future research costs 6% less.',
      sideNote: 'Counting rods: place values by orientation',
    },
    'carry-rules': {
      name: 'Carry Rules',
      description:
        'Carry at ten and borrow as ten: even long numbers stay tidy. With the rule settled, researching side tracks no longer lowers education.',
      sideNote: 'Carry rules: carry at ten',
    },

    // ---------- 0C ----------
    multiplication: {
      name: 'Multiplication',
      description: 'Adding the same number several times can be done in one step.',
      scratchpad: {
        title: 'Column Multiplication',
        caption: 'Fold repeated addition together: multiply digit by digit, then add by place.',
        data: { note: '3×4=12, 3×20=60, together 72' },
      },
    },
    division: {
      name: 'Division',
      description: 'Split a pile into equal parts, or see how many parts fit inside.',
      scratchpad: {
        title: 'Long Division',
        caption: 'Start from the highest place and divide digit by digit; any remainder passes to the next digit.',
        data: { steps: ['7 ÷ 3 = 2 R 1', '18 ÷ 3 = 6'] },
      },
    },
    'integer-ops': {
      name: 'Integer Operations',
      description: 'With addition, subtraction, multiplication and division mixed, there is now a fixed order.',
      scratchpad: {
        title: 'Four Operations with Integers',
        caption: 'Parentheses first, then multiply and divide, then add and subtract: with the order fixed, the result is unique.',
      },
    },
    fractions: {
      name: 'Fractions',
      description: 'When one is not enough to share, cut the whole up: one half, one third...',
      scratchpad: {
        title: 'Fractions',
        caption: 'The denominator is how many parts, the numerator how many you take.',
      },
    },
    decimals: {
      name: 'Decimals',
      description: 'Put tenths and hundredths to the right of the decimal point — fractions get another notation.',
      scratchpad: {
        title: 'Decimals and Place Value',
        caption: 'Right of the decimal point come tenths, then hundredths, carrying at ten just the same.',
        data: { columns: ['Ones', '·', 'Tenths', 'Hundredths'] },
      },
    },
    'negative-numbers': {
      name: 'Negative Numbers',
      description:
        'Numbers below zero become useful: debts, shortfalls and below-zero cold are all written as negatives.',
      scratchpad: {
        title: 'Negative Numbers and the Number Line',
        caption: 'Keep counting left of zero: −1, −2, −3 — debts can be recorded too.',
        data: { note: 'Owe 2 = −2' },
      },
    },
    exponentiation: {
      name: 'Exponentiation',
      description:
        'Repeated multiplication of the same number can be written as a small digit up to the right.',
      scratchpad: {
        title: 'Exponentiation',
        caption: 'Big base, small exponent: four 2s multiplied together is written 2⁴.',
      },
    },
    'times-table': {
      name: 'Times Table',
      description:
        'Memorize common products and skip digit-by-digit addition; future social tier upgrades cost 10% less.',
      sideNote: 'Times table: reciting the products',
    },
    abacus: {
      name: 'Abacus',
      description:
        'Move beads instead of calculating in your head: hands are faster and make fewer mistakes. The first non-electronic computing tool arrives; future research costs 10% less.',
      sideNote: 'Abacus: moving beads to count',
    },
    'reducing-fractions': {
      name: 'Reducing Fractions',
      description:
        'Divide numerator and denominator by the same number to simplify fractions and compute faster; future education items cost 15% less.',
      sideNote: 'Reducing fractions: simplest form',
    },
    'written-rules': {
      name: 'Written Calculation Rules',
      description:
        'Align, carry and place: written calculation gets one standard method; shop price growth drops by 0.03 per purchase.',
      sideNote: 'Written rules: align the places',
    },

    // ---------- 0D ----------
    unknowns: {
      name: 'Unknowns',
      description: 'For a number not yet known, let a symbol hold its place.',
      scratchpad: {
        title: 'Unknowns',
        caption: 'Write the unknown as x and it can join the known numbers in calculation.',
        data: { note: 'Think backwards: what number plus 3 makes 7?' },
      },
    },
    'linear-equation': {
      name: 'Linear Equation in One Unknown',
      description: 'Step by step, leave the unknown alone on one side of the equals sign.',
      scratchpad: {
        title: 'Linear Equation in One Unknown',
        caption: 'Do the same to both sides, like removing equal weights from both pans of a balance.',
      },
    },
    systems: {
      name: 'Systems of Equations',
      description: 'When several unknowns constrain each other, write the conditions side by side as a system.',
      scratchpad: {
        title: 'System of Two Linear Equations',
        caption: 'Two conditions hold at once; set the equations side by side and work on them together.',
        data: { answer: 'x = 6, y = 4' },
      },
    },
    'nine-chapters': {
      name: 'The Nine Chapters on the Mathematical Art',
      description:
        'A collection of algorithms across 246 problems in nine categories: proportions, roots, equations and elimination.',
      scratchpad: {
        title: 'The Nine Chapters',
        caption: 'Nine chapters, 246 problems sorted by method: equations and elimination already form a system.',
        data: {
          chapters: [
            'Field Measurement',
            'Millet and Rice',
            'Proportional Distribution',
            'Diminishing Width',
            'Construction',
            'Fair Levies',
            'Excess and Deficit',
            'Equations',
            'Right Triangles',
          ],
        },
      },
    },
    elimination: {
      name: 'Elimination',
      description: 'Lay the equations side by side in rows and subtract to eliminate one unknown.',
      scratchpad: {
        title: 'Elimination',
        caption: 'Arrange coefficients and constants in rows; subtract the rows to remove one unknown first.',
        data: { step: 'Subtract: 2y = 8 → y = 4; substitute back to get x = 6' },
      },
    },
    vectors: {
      name: 'Vectors',
      description: 'Line up several numbers in order and treat them as one object.',
      scratchpad: {
        title: 'Vectors',
        caption: 'An ordered list of numbers can act as one whole: it has both magnitude and direction.',
        data: { note: 'Written (3, 4)' },
      },
    },
    matrices: {
      name: 'Matrices',
      description: 'Arrange numbers into a rectangular array and read them by whole rows and columns.',
      scratchpad: {
        title: 'Matrices',
        caption: 'Numbers arranged in rows and columns can be moved and computed as a batch.',
        data: { note: 'A 2-by-3 matrix' },
      },
    },
    'lookup-tables': {
      name: 'Lookup Tables',
      description:
        'List frequently needed results in advance and look them up when needed; future social tier upgrades cost 15% less.',
      sideNote: 'Lookup tables: list first, look up later',
    },
    approximation: {
      name: 'Approximation',
      description:
        'Round unwieldy numbers to a close enough value; shop price growth drops by 0.04 per purchase.',
      sideNote: 'Approximation: round and estimate',
    },
    'napier-rods': {
      name: "Napier's Bones",
      description:
        'Carve times tables onto rows of rods and line them up to read off products; workspace capacity +3.',
      sideNote: "Napier's bones: tables carved on rods",
    },
    'slide-rule': {
      name: 'Slide Rule',
      description:
        'Push and slide two graduated rules to read off products, quotients and powers; future research costs 8% less.',
      sideNote: 'Slide rule: slide to read the result',
    },

    // ---------- 0E ----------
    'matrix-multiplication': {
      name: 'Matrix Multiplication',
      description: 'Multiply rows on the left by columns on the right to form a brand-new matrix.',
      scratchpad: {
        title: 'Matrix Multiplication',
        caption: 'Each row of the left matrix meets each column of the right: multiply matching entries, then add.',
        data: { note: 'Row 1 · column 2: 2×4 + 1×5 = 13' },
      },
    },
    'dot-product': {
      name: 'Dot Product and Accumulation',
      description: 'Multiply matching positions, then add the results term by term.',
      scratchpad: {
        title: 'Dot Product and Accumulation',
        caption: 'Multiply matching positions, note each term in a column, and add them at the end.',
      },
    },
    'block-matrix': {
      name: 'Block Matrix Computation',
      description: 'Cut a large matrix into blocks and hand each block to a crew to compute in parallel.',
      scratchpad: {
        title: 'Block Matrix Computation',
        caption: 'Cut the big matrix into four blocks, compute each separately, then put them back in place.',
        data: { note: 'Cut into blocks → compute by group → reassemble' },
      },
    },
    verification: {
      name: 'Verification',
      description: 'Check after computing: recompute in another order, or spot-check key entries.',
      scratchpad: {
        title: 'Verification',
        caption: 'Compute again in a different order; tick what matches and redo what does not.',
        data: {
          lines: ['Row 1 rechecked ✓', 'Row 2 rechecked ✓', 'Spot-checked column 3 ✓'],
          note: 'Only verified work moves to the next station',
        },
      },
    },
    'task-splitting': {
      name: 'Task Splitting',
      description: 'Split one matrix operation into many small tasks and hand them to different people.',
      scratchpad: {
        title: 'Task Splitting',
        caption: 'Break the big job into small pieces and write down who owns which part.',
        data: {
          tasks: [
            ['Crew A', 'Rows 1–2'],
            ['Crew B', 'Rows 3–4'],
            ['Crew C', 'Verify and copy'],
          ],
          note: 'Clear splits make handoffs possible',
        },
      },
    },
    pipeline: {
      name: 'Pipeline Computation',
      description:
        'Fetching, multiplying, accumulating and copying each get a station; when one finishes, the work passes on.',
      scratchpad: {
        title: 'Pipeline Computation',
        caption: 'Each station does one thing; when it finishes, the result flows straight to the next.',
        data: {
          stations: ['Fetch', 'Multiply', 'Accumulate', 'Copy'],
          note: 'Work flows like water, never stopping',
        },
      },
    },
    'model-inference': {
      name: 'Human Model Inference',
      description:
        'Send Tokens through matrix layers and dot-product accumulation lines: people can run model inference too. Here, human output meets its ceiling.',
      scratchpad: {
        title: 'Human Model Inference',
        caption: 'Feed in one Token; through layer after layer of matrix multiplication and accumulation, out comes the next Token.',
        data: {
          input: 'Input Token “star”',
          layers: ['Matrix layer 1', 'Matrix layer 2', 'Dot product & sum'],
          output: 'Output Token “light”',
        },
      },
    },
    'sparse-skip': {
      name: 'Sparse Zero Skipping',
      description:
        'Skip the long stretches of zeros in a matrix instead of multiplying them; future research costs 12% less.',
      sideNote: 'Sparse skip: pass over zeros',
    },
    'result-reuse': {
      name: 'Result Reuse',
      description:
        'Jot intermediate results in the margin and copy them when they come up again; future research lowers education by 1 less level (0E mainline tech drops 2, only 1 with this).',
      sideNote: 'Result reuse: copy old results',
    },
    'batch-compute': {
      name: 'Batch Computation',
      description:
        'Line up several sets of numbers and process them in a batch, saving repeated copying; every 5 calculators together give the whole group another efficiency boost.',
      sideNote: 'Batch computation: process in batches',
    },

    // ---------- 1A ----------
    'lever-mechanics': {
      name: 'Levers and Fulcrums',
      description: 'Rest a pole on a fulcrum and a light push lifts a heavy load. Strength can be borrowed — and so can arithmetic.',
      scratchpad: {
        title: 'Levers and Fulcrums',
        caption: 'Find the fulcrum and a long pole magnifies a small force into a large one.',
        data: { stations: ['Fulcrum', 'Pole', 'Load'], note: 'Small force × long arm = large force' },
      },
    },
    'gear-teeth': {
      name: 'Meshing Gears',
      description: 'Two wheels bite tooth to tooth: when one turns, the other turns with it in proportion.',
      scratchpad: {
        title: 'Meshing Gears',
        caption: 'Different tooth counts give different speeds — a big gear turns slowly, a small one turns fast.',
        data: { stations: ['Big Gear', 'Mesh', 'Small Gear'], note: 'One turn of the big wheel turns the small one twice' },
      },
    },
    'transmission-shaft': {
      name: 'Transmission Shafts',
      description: 'Carry rotation along a long shaft: one crank turn sets several workstations moving together.',
      scratchpad: {
        title: 'Transmission Shafts',
        caption: 'One shaft links several gears so rotation travels from one room to the next.',
        data: { stations: ['Crank', 'Shaft', 'Workstation'], note: 'One turn here drives a row of workstations' },
      },
    },
    'belt-drive': {
      name: 'Belt Drives',
      description: 'Loop a belt around two wheels to pass rotation steadily across a longer distance.',
      scratchpad: {
        title: 'Belt Drives',
        caption: 'The drive wheel pulls the belt taut and the driven wheel turns; a tighter belt slips less.',
        data: { stations: ['Drive Wheel', 'Belt', 'Driven Wheel'], note: 'The belt carries rotation to distant workstations' },
      },
    },
    'mechanical-digits': {
      name: 'Mechanical Number Wheels',
      description: 'Engrave digits on wheels so one notch advances one digit; now a machine can read decimal numbers.',
      scratchpad: {
        title: 'Mechanical Number Wheels',
        caption: 'Each place has its own wheel; whichever notch it stops on is the digit it shows.',
        data: { columns: ['Thousands', 'Hundreds', 'Tens', 'Ones'], expr: '3 thousands 0 hundreds 5 tens 2' },
      },
    },
    'carry-mechanism': {
      name: 'Carry Mechanism',
      description: 'When a place reaches ten, a cam nudges the next wheel forward one notch — carrying no longer depends on memory.',
      scratchpad: {
        title: 'Carry Mechanism',
        caption: 'When the ones wheel passes nine, it nudges the tens wheel forward one step.',
        data: { note: 'Ones: 7 + 5 = 12 — write 2, nudge the tens wheel to carry 1' },
      },
    },
    'precision-manufacturing': {
      name: 'Precision Manufacturing',
      description: 'Tooth spacing, axle diameter and graduation marks must fit exactly; accurate parts keep the machine from jamming.',
      scratchpad: {
        title: 'Precision Manufacturing',
        caption: 'Measure every gear before it goes in; only matching parts fit the machine.',
        data: {
          lines: ['Tooth spacing checked ✓', 'Axle diameter checked ✓', 'Graduations checked ✓'],
          note: 'Accurate parts keep the machine turning smoothly',
        },
      },
    },
    'hand-cranked-adder': {
      name: 'Hand-Cranked Adder',
      description: 'Turn the crank and the gears add two numbers place by place — the first machine that repeats arithmetic for people.',
      scratchpad: {
        title: 'Hand-Cranked Adder',
        caption: 'One turn of the crank and the number wheels plus carry mechanism add the two numbers.',
        data: { note: 'One crank turn carries through ones, tens and hundreds in order' },
      },
    },
  },

  shopItems: {
    // ----- Tier 1 -----
    helper: {
      tag: 'Workforce',
      name: 'Recruit a Helper',
      unit: 'people',
      cta: 'Recruit',
      description: 'Post a hiring note and invite a neighbor to count on fingers and tally sticks with you.',
    },
    'labor-spot': {
      tag: 'Workspace',
      name: 'Shared Work Spot',
      unit: 'levels',
      cta: 'Expand',
      description: 'Lay out one more mat and reserve a spot so a new helper has room to work.',
    },
    'fire-pit': {
      tag: 'Organization',
      name: 'Fire Pit Talks',
      unit: 'levels',
      cta: 'Light the fire',
      description:
        'Gather around the fire pit at night to reconcile the day’s counts and fix mistakes on the spot. Up to 5 levels.',
      levels: [
        { name: 'Open-Air Fire', text: 'Sit around a fire at night and check the day’s tallies.' },
        { name: 'Night Watch Rota', text: 'Keep the fire alive; someone on night watch reconciles the books too.' },
        { name: 'Fire-Side Reconciliation', text: 'Fix mistakes on the spot; no wrong count survives the night.' },
        { name: 'Council by the Fire', text: 'Hard problems from the day get solved together by the fire at night.' },
        { name: 'Fireside School', text: 'Veterans teach new methods by firelight; everyone picks them up faster the next day.' },
      ],
    },
    shelter: {
      tag: 'Organization',
      name: 'Simple Shelter',
      unit: 'levels',
      cta: 'Build',
      description: 'Build a thatched lean-to against wind and rain so everyone can compute a little longer. Up to 5 levels.',
      levels: [
        { name: 'Thatched Lean-To', text: 'A thatched roof keeps off wind and rain so everyone can compute a little longer.' },
        { name: 'Mud-Wall Hut', text: 'With walls up, the wind drops and paper no longer blows away.' },
        { name: 'Long Timber Shed', text: 'A longer shed fits more mats side by side.' },
        { name: 'Covered Walkway', text: 'Even in rain, switching benches no longer means getting soaked.' },
        { name: 'Settlement Camp', text: 'Fire, water and a roof: people are happy to stay.' },
      ],
    },

    // ----- Tier 2 -----
    calculator: {
      tag: 'Workforce',
      name: 'Calculator',
      unit: 'people',
      cta: 'Recruit',
      description: 'Hire a calculator who can write numerals — quicker to train than a neighbor.',
    },
    'long-table': {
      tag: 'Workspace',
      name: 'Shared Long Table',
      unit: 'levels',
      cta: 'Add',
      description: 'A long table seats more people and makes recording and checking easier.',
    },
    'storage-rack': {
      tag: 'Workspace',
      name: 'Storage Rack',
      unit: 'levels',
      cta: 'Set up',
      description: 'Sort ropes, sticks and papyrus into separate slots — and a workspace opens up too.',
    },
    bookkeeping: {
      tag: 'Organization',
      name: 'Bookkeeping',
      unit: 'levels',
      cta: 'Keep books',
      description:
        'From knotted ropes and clay tokens to dedicated records: every calculation becomes an entry you can look up. Up to 5 levels.',
      levels: [
        { name: 'Knot Records', text: 'One knot for one thing; the count travels with you.' },
        { name: 'Sealed Clay Tokens', text: 'Seal tokens representing amounts inside clay balls; while the seal is unbroken, the books cannot be altered.' },
        { name: 'Dedicated Recorder', text: 'Appoint a recorder so who computed what is written down clearly.' },
        { name: 'Double-Check Pairs', text: 'Check every entry once more; mistakes drop.' },
        { name: 'Archived Ledgers', text: 'Bind ledgers by date so old accounts can be found anytime.' },
      ],
    },
    'paper-supply': {
      tag: 'Organization',
      name: 'Paper and Brushes',
      unit: 'levels',
      cta: 'Stock up',
      description: 'Keep paper and writing tools in steady supply so nobody waits a turn to write. Up to 5 levels.',
      levels: [
        { name: 'Shared Charcoal', text: 'Everyone takes turns with one charcoal stick.' },
        { name: 'A Tablet Each', text: 'Everyone gets a writing board of their own.' },
        { name: 'Plenty of Papyrus', text: 'No need to ration scratch paper; mistakes can be redone at once.' },
        { name: 'Ink Always Ready', text: 'Ink never dries and brushes never run out.' },
        { name: 'Complete Desk Kit', text: 'Paper, brushes, ink and slates — everything on hand.' },
      ],
    },
    'oral-teaching': {
      tag: 'Education',
      name: 'Oral Teaching',
      unit: 'levels',
      cta: 'Teach',
      description:
        'Veterans pass on number symbols and place-value rules by word of mouth so new methods actually get used.',
    },

    // ----- Tier 3 -----
    'apprentice-calc': {
      tag: 'Workforce',
      name: 'Apprentice Calculator',
      unit: 'people',
      cta: 'Take on',
      description: 'An apprentice trained in a crew, already smooth with the four operations.',
    },
    'workstation-expand': {
      tag: 'Workspace',
      name: 'Workstation Expansion',
      unit: 'levels',
      cta: 'Expand',
      description: 'Turn the shed into rows of workstations so a whole crew can sit down.',
    },
    'crew-management': {
      tag: 'Organization',
      name: 'Crew Management',
      unit: 'levels',
      cta: 'Manage',
      description:
        'Crew leaders, task boards and standard workflows pull a team into one rope. Up to 5 levels.',
      levels: [
        { name: 'Ad Hoc Lead', text: 'The fastest counter casually calls the shots.' },
        { name: 'Standing Crew Leader', text: 'Each crew has a leader who assigns tasks and checks progress.' },
        { name: 'Task Boards', text: 'Write tasks on wooden tags and hang them on the wall; flip each tag when done.' },
        { name: 'Standard Workflow', text: 'Write down what comes first and what follows; handoffs no longer depend on shouting.' },
        { name: 'Crew Autonomy', text: 'Scheduling, recording and sign-off are all run by the crew itself.' },
      ],
    },
    apprenticeship: {
      tag: 'Education',
      name: 'Apprenticeship',
      unit: 'levels',
      cta: 'Train',
      description: 'Novices learn by doing alongside masters, so the four operations are put to use quickly.',
    },
    'crew-welfare': {
      tag: 'Welfare',
      name: 'Crew Welfare',
      unit: 'levels',
      cta: 'Provide',
      description: 'From rest breaks to meals, take good care of the crew. Up to 5 levels.',
      levels: [
        { name: 'Dry Rations & Water', text: 'Compute, rest, and grab a bite at noon.' },
        { name: 'Hot Porridge & Pickles', text: 'Something warm keeps everyone going in the afternoon.' },
        { name: 'Hearty Grain Meals', text: 'Solid food and soup bring the strength back.' },
        { name: 'Meat and Greens', text: 'With richer meals, breaks come with a little conversation.' },
        { name: 'Three Dishes & Soup', text: 'Meat and vegetables every meal; people happily compute a little longer.' },
      ],
    },

    // ----- Tier 4 -----
    'workshop-calc': {
      tag: 'Workforce',
      name: 'Workshop Calculator',
      unit: 'people',
      cta: 'Hire',
      description:
        'A calculator who can write out formulas and solve equations independently — ready to work from day one.',
    },
    'site-expand': {
      tag: 'Workspace',
      name: 'Site Expansion',
      unit: 'levels',
      cta: 'Expand',
      description: 'Rent the whole room; more desks and shelves fit.',
    },
    'arithmetic-tutor': {
      tag: 'Education',
      name: 'Arithmetic Tutor',
      unit: 'levels',
      cta: 'Hire a tutor',
      description:
        'Bring in a dedicated tutor for fractions, equations and elimination; the whole workshop’s math level rises.',
    },
    'workshop-management': {
      tag: 'Organization',
      name: 'Workshop Management',
      unit: 'levels',
      cta: 'Roll out',
      description:
        'Copying, proofreading and division of labor link into one line; the workshop becomes a system. Up to 5 levels.',
      levels: [
        { name: 'Copying Rota', text: 'Finished work is copied out by whoever writes neatly.' },
        { name: 'Dedicated Copyist', text: 'A dedicated copyist makes results clear for the next station.' },
        { name: 'Proofreader', text: 'Proofread before passing on; mistakes stop here.' },
        { name: 'Station Specialization', text: 'Who writes formulas, computes, copies and checks — each has a clear duty.' },
        { name: 'Workshop Line', text: 'Formulas, computation, copying and proofreading line up in sequence.' },
      ],
    },
    'workshop-operations': {
      tag: 'Welfare',
      name: 'Workshop Operations',
      unit: 'levels',
      cta: 'Run shifts',
      description: 'Shifts and papermaking keep the workshop running from dawn to dusk. Up to 5 levels.',
      levels: [
        { name: 'Single Daylight Shift', text: 'When it gets too dark to see, work stops.' },
        { name: 'Shift System', text: 'People rotate; desks never sit idle.' },
        { name: 'Two Shifts', text: 'The workshop stays lit morning and night.' },
        { name: 'Hand Papermaking', text: 'Paper is no longer a luxury; scratch paper is plentiful and mistakes can be redone.' },
        { name: 'Round-the-Clock Workshop', text: 'Plenty of paper, rotating people, a workshop that never stops.' },
      ],
    },

    // ----- Tier 5 -----
    'skilled-calc': {
      tag: 'Workforce',
      name: 'Skilled Calculator',
      unit: 'people',
      cta: 'Recruit',
      description: 'A veteran familiar with matrices and pipeline stations — ready to take a post immediately.',
    },
    'multi-team-workshop': {
      tag: 'Workspace',
      name: 'Multi-Crew Workshop',
      unit: 'levels',
      cta: 'Build',
      description: 'Several crews share one great workshop, seated by task zone.',
    },
    'workshop-expand': {
      tag: 'Workspace',
      name: 'Factory Expansion',
      unit: 'levels',
      cta: 'Expand',
      description: 'One more row of long tables and a blackboard make room for more people.',
    },
    'skilled-apprentice': {
      tag: 'Education',
      name: 'Skilled Apprentice Training',
      unit: 'levels',
      cta: 'Train',
      description:
        'Apprentices rotate through matrix operations on one shared schedule; new methods spread across the workshop fast.',
    },
    'factory-management': {
      tag: 'Organization',
      name: 'Factory Management',
      unit: 'levels',
      cta: 'Oversee',
      description:
        'Unified records, task dispatch and dedicated supervisors make the whole factory run like a single machine. Up to 5 levels.',
      levels: [
        { name: 'Unified Records', text: 'Matrices, dot products and sums all use one table format, so crew results connect directly.' },
        { name: 'Numbered Archive', text: 'Every result goes into the archive by number; anyone can look it up.' },
        { name: 'Dispatch Desk', text: 'As soon as a task arrives, it is split, numbered and sent to the right crew.' },
        { name: 'Scheduler', text: 'Someone watches every crew’s progress and adds hands wherever work backs up.' },
        { name: 'Dedicated Floor Manager', text: 'One manager oversees scheduling, handoffs and sign-off so the factory runs like a single machine.' },
      ],
    },
    'crank-operator': {
      tag: 'Workforce',
      name: 'Crank Operator',
      unit: 'people',
      cta: 'Recruit',
      description: 'An operator who can turn the crank, read the gears and oil the machine along the way.',
    },
    'adder-bench': {
      tag: 'Workspace',
      name: 'Adder Bench',
      unit: 'levels',
      cta: 'Add',
      description: 'Line up hand-cranked adders and tool racks to seat more operators.',
    },
    'mechanical-training': {
      tag: 'Education',
      name: 'Mechanical Operation Training',
      unit: 'levels',
      cta: 'Train',
      description: 'Teach operators about gears, cranks and daily upkeep so the new machines actually keep turning.',
    },
    'factory-support': {
      tag: 'Welfare',
      name: 'Factory Logistics',
      unit: 'levels',
      cta: 'Provide',
      description:
        'Tea, bunks and tool repairs make the factory a place people want to stay. Up to 5 levels.',
      levels: [
        { name: 'Tea Breaks', text: 'A kettle by the desk for a dry throat.' },
        { name: 'Tool Repair Shop', text: 'Broken rods, abacuses and plates are fixed on the spot.' },
        { name: 'Night Snacks & Bunks', text: 'Late shifts get a snack, and tired workers have a bunk.' },
        { name: 'Tools Always Fresh', text: 'No broken tool lasts the night; the pipeline never jams.' },
        { name: 'A Home Workshop', text: 'Food, shelter and repairs are all handled; people choose to stay.' },
      ],
    },
  },
};
