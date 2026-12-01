export type CategorySlug =
  | "numerical"
  | "verbal"
  | "abstract"
  | "spatial"
  | "mechanical"
  | "clerical"
  | "science";

export type SourceTransparencyTag =
  | "study_guide"
  | "official_cvsu"
  | "examinee_reported"
  | "ai_generated";

export interface CurriculumCategory {
  slug: CategorySlug;
  title: string;
  shortTitle: string;
  typicalItems: string;
  timeLimitMinutes: number;
  isSafetyNet: boolean;
  description: string;
  strategyName: string;
  strategySummary: string;
  subtopics: {
    id: string;
    title: string;
    summary: string;
    keyRules: string[];
    workedExample: {
      prompt: string;
      steps: string[];
      answer: string;
    };
  }[];
}

export interface StudyPhase {
  id: number;
  title: string;
  dateRangeLabel: string;
  startDate: string;
  endDate: string;
  goal: string;
}

export interface StudyPlanDay {
  dayNumber: number;
  date: string; // YYYY-MM-DD in Asia/Manila
  phaseId: number;
  title: string;
  categorySlugs: CategorySlug[];
  recommendedMinutes: number;
  objectives: string[];
  actionableDrill: string;
  isMockExamDay?: boolean;
}

export interface CohortAuditEntry {
  cohort: string;
  subtestStructure: string;
  timingAndDensity: string;
  keyInsights: string;
  sourceTag: SourceTransparencyTag;
}

export interface ResourceItem {
  id: string;
  name: string;
  format: string;
  targetSubtests: string;
  description: string;
  url: string;
  category: "official" | "practice_platform" | "concept_guide";
  sourceTag: SourceTransparencyTag;
}

export const CURRICULUM_CATEGORIES: CurriculumCategory[] = [
  {
    slug: "numerical",
    title: "Numerical Ability & Rapid Arithmetic",
    shortTitle: "Numerical",
    typicalItems: "20–30 items",
    timeLimitMinutes: 5,
    isSafetyNet: false,
    description:
      "Elementary to Junior High arithmetic performed strictly without a calculator: misaligned decimals, multi-digit mental multiplication, fractions/percentages, number series, and one-step word problems.",
    strategyName: "Zero-Calculator Decomposition & Last-Digit Filtering",
    strategySummary:
      "Split 2-digit products into friendly tens/ones (96 x 67 = 100x67 - 4x67), align decimal places mentally before subtracting, and check units digits first on multiple-choice items.",
    subtopics: [
      {
        id: "num-decimals",
        title: "Signed Integers & Misaligned Decimals",
        summary:
          "Add and subtract positive/negative decimals with unequal decimal places without misaligning columns.",
        keyRules: [
          "Pad trailing zeros mentally so both numbers have identical decimal places before adding or subtracting.",
          "When subtracting a larger decimal from a smaller one (e.g., 0.123 - 1.15), compute -(1.150 - 0.123) and keep the negative sign.",
          "Watch sign rules: subtracting a negative adds; multiplying/dividing like signs gives positive.",
        ],
        workedExample: {
          prompt: "Compute 0.123 - 1.15",
          steps: [
            "Normalize decimal places: 0.123 and 1.150.",
            "Since 1.150 > 0.123, factor out the negative sign: -(1.150 - 0.123).",
            "Subtract column by column: 1.150 - 0.123 = 1.027.",
          ],
          answer: "-1.027",
        },
      },
      {
        id: "num-mult-div",
        title: "Multi-Digit Mental Multiplication & Rapid Division",
        summary:
          "Compute two-digit products like 96 x 67 or 53 x 89 in under 10 seconds using distributive splitting and last-digit checks.",
        keyRules: [
          "Distributive split: 96 x 67 = (100 - 4) x 67 = 6700 - 268 = 6432.",
          "Last-digit elimination: 53 x 89 must end in 3 x 9 = 27 -> units digit 7.",
          "Estimate magnitude first to eliminate choices off by an order of magnitude.",
        ],
        workedExample: {
          prompt: "Compute 96 x 67 mentally",
          steps: [
            "Rewrite 96 as (100 - 4).",
            "Multiply: 100 x 67 = 6700 and 4 x 67 = 268.",
            "Subtract: 6700 - 268 = 6432.",
          ],
          answer: "6,432",
        },
      },
      {
        id: "num-fractions-pct",
        title: "Fractions, Percentages & Ratios",
        summary:
          "Convert common fractions (eighths, thirds, fifths) to decimals and percentages rapidly and solve proportions.",
        keyRules: [
          "Memorize benchmarks: 1/8 = 12.5%, 3/8 = 37.5%, 5/8 = 62.5%, 7/8 = 87.5%, 1/3 = 33.33%.",
          "Percentage shortcut: X% of Y equals Y% of X (e.g., 16% of 25 = 25% of 16 = 4).",
          "Cross-multiply ratios a:b = c:d -> ad = bc.",
        ],
        workedExample: {
          prompt: "What is 37.5% of 64?",
          steps: [
            "Convert 37.5% to its fraction benchmark: 3/8.",
            "Divide 64 by 8 = 8, then multiply by 3 = 24.",
          ],
          answer: "24",
        },
      },
      {
        id: "num-series-word",
        title: "Number Series & One-Step Word Problems",
        summary:
          "Spot arithmetic, geometric, and alternating intervals; solve discount, age, work-rate, and distance-speed-time items.",
        keyRules: [
          "Compute first differences between adjacent terms; if irregular, check alternating terms (odd vs. even positions) or x2 +/- k rules.",
          "Distance = Speed x Time; Combined work rate = 1/A + 1/B = 1/T.",
        ],
        workedExample: {
          prompt: "Find the next term: 3, 7, 15, 31, ___",
          steps: [
            "Check differences: +4, +8, +16 (each step doubles).",
            "Next difference is +32 -> 31 + 32 = 63 (or 2n + 1).",
          ],
          answer: "63",
        },
      },
    ],
  },
  {
    slug: "verbal",
    title: "Verbal Reasoning & English Proficiency",
    shortTitle: "Verbal",
    typicalItems: "30–80 items",
    timeLimitMinutes: 5,
    isSafetyNet: false,
    description:
      "High-speed vocabulary discrimination: 2-to-3-word Same/Different classification, synonyms, antonyms, verbal analogies, grammar, and brief comprehension.",
    strategyName: "First-Pair Rejection & Relationship Bridging",
    strategySummary:
      "For 3-word Same/Different clusters, check the first two words immediately—if they differ in meaning, mark Different right away. For analogies, build a tight 4-word bridge sentence.",
    subtopics: [
      {
        id: "verb-same-diff",
        title: "Word Meaning Classification (Same vs. Different)",
        summary:
          "Decide rapidly whether a cluster of 2–3 words shares the same core meaning or contains an outlier.",
        keyRules: [
          "Test the first pair immediately: e.g., Frugal ; Thrifty match, then check Lavish (opposite) -> Different.",
          "If words 1 and 2 already clash, do not spend extra seconds on word 3.",
        ],
        workedExample: {
          prompt: "Classify: Candid ; Frank ; Evasive",
          steps: [
            "Candid and Frank both mean open/honest.",
            "Evasive means avoiding directness (opposite).",
          ],
          answer: "Different",
        },
      },
      {
        id: "verb-syn-ant",
        title: "Synonyms, Antonyms & Roots/Affixes",
        summary:
          "Decode unfamiliar vocabulary using Latin/Greek prefixes, suffixes, and roots under 3-second pacing.",
        keyRules: [
          "Prefixes: bene- (good), mal- (bad), circum- (around), equi- (equal), un-/in-/im- (not).",
          "Check part-of-speech alignment—a noun prompt requires a noun synonym.",
        ],
        workedExample: {
          prompt: "Antonym of BENEVOLENT",
          steps: [
            "Prefix 'bene-' means good/well-wishing.",
            "Opposite prefix 'male-' -> Malevolent (wishing harm).",
          ],
          answer: "Malevolent",
        },
      },
      {
        id: "verb-analogies",
        title: "Verbal Analogies",
        summary:
          "Match parallel relationships across Part:Whole, Cause:Effect, Tool:Function, and Degree of Intensity.",
        keyRules: [
          "Write a strict bridge sentence: 'A [scalpel] is a tool used by a [surgeon].'",
          "Maintain exact word order (A:B must match C:D directionally).",
        ],
        workedExample: {
          prompt: "SCALPEL : SURGEON :: GAVEL : ___",
          steps: [
            "Bridge: 'A scalpel is the signature tool used by a surgeon.'",
            "A gavel is the signature tool used by a judge.",
          ],
          answer: "Judge",
        },
      },
      {
        id: "verb-grammar",
        title: "Subject-Verb Agreement, Prepositions & Short Comprehension",
        summary:
          "Identify agreement errors across prepositional phrases and extract main ideas from 3–5 sentence paragraphs.",
        keyRules: [
          "Ignore prepositional phrases between subject and verb ('The box of apples IS heavy').",
          "Collective/indefinite pronouns: 'each', 'everyone', 'neither' take singular verbs.",
        ],
        workedExample: {
          prompt: "Neither the coach nor the players (was / were) late.",
          steps: [
            "With 'neither...nor', the verb agrees with the nearer subject ('players', plural).",
          ],
          answer: "were",
        },
      },
    ],
  },
  {
    slug: "abstract",
    title: "Abstract & Non-Verbal Reasoning",
    shortTitle: "Abstract",
    typicalItems: "20–30 items",
    timeLimitMinutes: 5,
    isSafetyNet: false,
    description:
      "Pattern recognition under intense time pressure: figure series progressions, 3x3 figure matrices, and odd-one-out symmetry sets.",
    strategyName: "Single-Element Tracking",
    strategySummary:
      "Never stare at all elements at once. Isolate one visual feature (rotation angle, shading, or dot count), determine its rule across the first two panels/rows, and eliminate non-matching choices immediately.",
    subtopics: [
      {
        id: "abs-series",
        title: "Figure Series Completion",
        summary:
          "Track dual or triple simultaneous rules: 45°/90° clockwise/counter-clockwise rotation, shading alternation, and element count.",
        keyRules: [
          "Track rotation in 45° or 90° increments separately from shading flips (white <-> black).",
          "Check inner and outer shapes independently.",
        ],
        workedExample: {
          prompt: "An arrow rotates 90° clockwise each step while its tip alternates filled/hollow: Up(Filled) -> Right(Hollow) -> Down(Filled) -> ?",
          steps: [
            "90° clockwise from Down points Left.",
            "Alternating shading after Filled is Hollow.",
          ],
          answer: "Arrow pointing Left, Hollow tip",
        },
      },
      {
        id: "abs-matrices",
        title: "3x3 Figure Matrices & Odd-One-Out",
        summary:
          "Resolve missing ninth tiles via row-wise/column-wise XOR, union, or distribution rules, and spot symmetry breakers.",
        keyRules: [
          "Distribution rule: each row contains one circle, one triangle, and one square.",
          "Overlay/XOR rule: overlapping lines cancel out while non-overlapping lines stay.",
        ],
        workedExample: {
          prompt: "Row 1 has Circle-1 dot, Triangle-2 dots, Square-3 dots. Row 3 has Square-2 dots, Circle-3 dots, ___",
          steps: [
            "Missing shape in Row 3 is Triangle.",
            "Missing dot count in Row 3 (needs 1, 2, 3) is 1 dot.",
          ],
          answer: "Triangle with 1 dot",
        },
      },
    ],
  },
  {
    slug: "spatial",
    title: "Spatial Relations",
    shortTitle: "Spatial",
    typicalItems: "20–30 items (often paired with Mechanical)",
    timeLimitMinutes: 5,
    isSafetyNet: false,
    description:
      "Mental 2D-to-3D folding, opposite-face cube net elimination, and distinguishing true 2D/3D rotations from mirror reflections.",
    strategyName: "Opposite-Face Elimination",
    strategySummary:
      "On any flat cube net, faces separated by exactly one square in a straight row/column become opposite faces on the folded 3D cube and can NEVER share an edge.",
    subtopics: [
      {
        id: "spa-cubes",
        title: "2D-to-3D Cube & Net Folding",
        summary:
          "Determine which 3D cube view can be folded from a flat 6-square net without impossible adjacent faces.",
        keyRules: [
          "Skip-one rule: In a straight line A-B-C, A and C are opposite faces.",
          "Two opposite faces can never both be visible at the same time in a standard 3-face corner view.",
        ],
        workedExample: {
          prompt: "In a cross net with vertical strip 1-2-3-4 and wings L (left of 2) and R (right of 2), can faces 1 and 3 appear adjacent?",
          steps: [
            "1 and 3 are separated by one square (2) in a straight line.",
            "Therefore 1 and 3 are opposite faces and can never touch.",
          ],
          answer: "No — they are opposite faces",
        },
      },
      {
        id: "spa-rotation",
        title: "Mental Rotation vs. Mirror Reflection",
        summary:
          "Distinguish shapes rotated in the plane from mirror-flipped distractors in under 8 seconds.",
        keyRules: [
          "Pick an asymmetric landmark (e.g., an L-bend or flag) and trace clockwise from base to tip.",
          "Rotation preserves handedness (clockwise stays clockwise); reflection reverses it.",
        ],
        workedExample: {
          prompt: "If a letter 'F' is rotated 180° in the plane, which side do its arms point toward?",
          steps: [
            "Originally arms point right at the top.",
            "After 180° rotation, arms point left at the bottom (still clockwise from spine bottom to tip).",
          ],
          answer: "Upside-down with arms pointing left",
        },
      },
    ],
  },
  {
    slug: "mechanical",
    title: "Mechanical Reasoning",
    shortTitle: "Mechanical",
    typicalItems: "20–30 items",
    timeLimitMinutes: 5,
    isSafetyNet: false,
    description:
      "Visual physics intuition with zero formula memorization: meshed gear trains, pulleys, levers, water-level equilibrium, center of gravity, and If-Then logic.",
    strategyName: "Odd/Even Gear Parity & Pivot Torque",
    strategySummary:
      "In directly meshed gears, all odd-numbered gears (1st, 3rd, 5th) spin the same direction as the driver, while even-numbered gears spin opposite. On levers, Weight x Distance from Pivot must balance.",
    subtopics: [
      {
        id: "mech-gears",
        title: "Gear Systems, Pulleys & Levers",
        summary:
          "Predict gear rotation direction, pulley rope-segment mechanical advantage, and fulcrum balance weights.",
        keyRules: [
          "Meshed gears alternate direction; open belts keep the same direction; crossed belts reverse direction.",
          "Fixed pulley changes direction only (MA = 1); movable pulley splits load across supporting ropes.",
          "Lever equilibrium: W1 x D1 = W2 x D2.",
        ],
        workedExample: {
          prompt: "A 60 kg load sits 2 m left of a fulcrum. How far right must a 40 kg weight sit to balance?",
          steps: [
            "Left torque = 60 x 2 = 120.",
            "Set 40 x D = 120 -> D = 3 meters.",
          ],
          answer: "3 meters",
        },
      },
      {
        id: "mech-physics",
        title: "Fluid Equilibrium, Gravity & Applied Logic",
        summary:
          "Analyze tilted water containers, stability/center of gravity, inclined planes, and deductive If-Then rules.",
        keyRules: [
          "Free liquid surfaces always settle horizontal (parallel to the ground), even when the container tilts.",
          "Wider base + lower center of mass = higher stability.",
        ],
        workedExample: {
          prompt: "A half-full glass is tilted 30° to the right. How does the water surface align?",
          steps: [
            "Gravity pulls uniformly downward regardless of vessel tilt.",
          ],
          answer: "Remains horizontal (parallel to the floor)",
        },
      },
    ],
  },
  {
    slug: "clerical",
    title: "Perceptual Speed & Clerical Accuracy",
    shortTitle: "Clerical Speed",
    typicalItems: "80–100 items",
    timeLimitMinutes: 5,
    isSafetyNet: false,
    description:
      "Zero academic study required: rapid visual comparison of adjacent numeric and alphanumeric strings (Same vs. Different) paired with clean Scantron row alignment.",
    strategyName: "3- to 4-Character Visual Chunking & Immediate Stop",
    strategySummary:
      "Scan pairs in chunks of 3–4 characters from left to right. Stop scanning the instant you spot a single mismatched digit/letter and mark Different immediately.",
    subtopics: [
      {
        id: "cler-strings",
        title: "Numeric & Alphanumeric String Comparison (S / D)",
        summary:
          "Spot single-character swaps, omissions, or case mismatches across 6–10 character strings in ~2 seconds per item.",
        keyRules: [
          "Group visually: read 84920173 as '849 - 201 - 73'.",
          "Watch common transpositions (e.g., 713 vs 173) and lookalikes (O vs 0, I vs l, B vs 8).",
          "Use the Two-Finger Anchor Technique on physical answer sheets so row skipping never happens.",
        ],
        workedExample: {
          prompt: "Compare: 84920173 vs 84920713",
          steps: [
            "First chunk '849' matches.",
            "Second chunk '201' vs '207' mismatches on the 6th digit -> stop immediately.",
          ],
          answer: "Different (D)",
        },
      },
    ],
  },
  {
    slug: "science",
    title: "General Science & General Information",
    shortTitle: "Gen Science & Info",
    typicalItems: "20–30 items (booklet-dependent)",
    timeLimitMinutes: 5,
    isSafetyNet: true,
    description:
      "Supplementary booklet-dependent safety net covering junior high Biology, Earth Science, Chemistry, Physics, Philippine Constitution fundamentals, and general knowledge.",
    strategyName: "High-Yield Concept Recall & Safety-Net Scanning",
    strategySummary:
      "Although many Indang booklets omit General Science in favor of Mechanical/Spatial subtests, preparing core JHS science and civic facts protects against booklet variations.",
    subtopics: [
      {
        id: "sci-bio-earth",
        title: "Biology & Earth Science",
        summary:
          "Cell organelles, human organ systems, Earth layers, atmosphere layers, plate tectonics, and weather systems.",
        keyRules: [
          "Mitochondria = ATP energy; Ribosomes = protein synthesis; Chloroplasts = photosynthesis.",
          "Atmosphere order upward: Troposphere (weather), Stratosphere (ozone), Mesosphere, Thermosphere, Exosphere.",
        ],
        workedExample: {
          prompt: "Which atmospheric layer contains the ozone layer that absorbs UV radiation?",
          steps: ["Stratosphere sits directly above the Troposphere and houses the ozone layer."],
          answer: "Stratosphere",
        },
      },
      {
        id: "sci-chem-phys-civic",
        title: "Chemistry, Physics & Philippine Constitution",
        summary:
          "States of matter, atomic structure, periodic table trends, Newton's three laws, energy transformations, and 1987 Constitution basics.",
        keyRules: [
          "Atomic number = protons; Mass number = protons + neutrons.",
          "Newton's 1st (inertia), 2nd (F = ma), 3rd (action-reaction).",
          "Three co-equal branches under the 1987 Constitution: Legislative, Executive, Judicial.",
        ],
        workedExample: {
          prompt: "According to Newton's 2nd Law, if net force doubles on constant mass, what happens to acceleration?",
          steps: ["F = ma -> a = F/m; doubling F doubles acceleration."],
          answer: "Acceleration doubles",
        },
      },
    ],
  },
];

export const STUDY_PHASES: StudyPhase[] = [
  {
    id: 1,
    title: "Phase 1 — Diagnostic & Core Foundations",
    dateRangeLabel: "Dec 5 – Dec 11, 2026",
    startDate: "2026-12-05",
    endDate: "2026-12-11",
    goal: "Measure baseline speed without a calculator and master core numerical and verbal rules.",
  },
  {
    id: 2,
    title: "Phase 2 — Visual, Abstract & Spatial Conditioning",
    dateRangeLabel: "Dec 12 – Dec 18, 2026",
    startDate: "2026-12-12",
    endDate: "2026-12-18",
    goal: "Train pattern recognition and 3D spatial manipulation so visual items take under 10 seconds.",
  },
  {
    id: 3,
    title: "Phase 3 — Perceptual Speed, Mental Shortcuts & Science Safety Net",
    dateRangeLabel: "Dec 19 – Dec 25, 2026",
    startDate: "2026-12-19",
    endDate: "2026-12-25",
    goal: "Maximize clerical scanning speed and cover the booklet-dependent General Science/Info safety net.",
  },
  {
    id: 4,
    title: "Phase 4 — Full-Battery 5-Minute Sprint Simulations",
    dateRangeLabel: "Dec 26, 2026 – Jan 1, 2027",
    startDate: "2026-12-26",
    endDate: "2027-01-01",
    goal: "Replicate exact Indang testing conditions: strict 5-minute timers and 4-Minute Solve + 1-Minute Sweep execution.",
  },
  {
    id: 5,
    title: "Phase 5 — Final Taper & Exam-Readiness Peak",
    dateRangeLabel: "Jan 2 – Jan 4, 2027",
    startDate: "2027-01-02",
    endDate: "2027-01-04",
    goal: "Keep cognitive reflexes sharp without mental burnout and finalize exam-day logistics.",
  },
];

export const STUDY_PLAN_DAYS: StudyPlanDay[] = [
  // Phase 1
  {
    dayNumber: 1,
    date: "2026-12-05",
    phaseId: 1,
    title: "Baseline Diagnostic Simulation",
    categorySlugs: ["numerical", "verbal", "abstract", "spatial", "clerical"],
    recommendedMinutes: 35,
    objectives: [
      "Complete a self-timed diagnostic across all 5 core subtests (strictly 5 minutes each, no calculator).",
      "Record items attempted vs. accuracy to identify baseline strengths and bottlenecks.",
    ],
    actionableDrill: "Run a 5-section diagnostic in the Mock Simulator and log your baseline accuracy per domain.",
    isMockExamDay: true,
  },
  {
    dayNumber: 2,
    date: "2026-12-06",
    phaseId: 1,
    title: "Numerical Ability I: Arithmetic & Decimals",
    categorySlugs: ["numerical"],
    recommendedMinutes: 40,
    objectives: [
      "Practice signed integers and misaligned decimal addition/subtraction (e.g., 0.123 - 1.15).",
      "Build rapid division confidence without calculator assistance.",
    ],
    actionableDrill: "Complete 30 misaligned decimal and integer items in a 5-minute timed quiz.",
  },
  {
    dayNumber: 3,
    date: "2026-12-07",
    phaseId: 1,
    title: "Numerical Ability II: Fractions & Ratios",
    categorySlugs: ["numerical"],
    recommendedMinutes: 40,
    objectives: [
      "Master fraction-to-decimal and percentage conversions (eighths, thirds, fifths).",
      "Solve proportions and percentage increase/decrease items mentally.",
    ],
    actionableDrill: "Review flashcard benchmarks (1/8 to 7/8) then complete a 25-item Fractions & Ratios drill.",
  },
  {
    dayNumber: 4,
    date: "2026-12-08",
    phaseId: 1,
    title: "Verbal Reasoning I: Vocabulary Core",
    categorySlugs: ["verbal"],
    recommendedMinutes: 35,
    objectives: [
      "Study high-frequency entrance exam words focusing on roots, prefixes, and suffixes.",
      "Discriminate synonyms and antonyms under 3-second item pacing.",
    ],
    actionableDrill: "Review 30 Verbal flashcards and run a 5-minute Synonym/Antonym sprint.",
  },
  {
    dayNumber: 5,
    date: "2026-12-09",
    phaseId: 1,
    title: "Verbal Reasoning II: Word Comparisons & Analogies",
    categorySlugs: ["verbal"],
    recommendedMinutes: 35,
    objectives: [
      "Drill 3-word Same vs. Different classification clusters using First-Pair Rejection.",
      "Solve Verbal Analogies across Part:Whole, Cause:Effect, Tool:Function, and Degree.",
    ],
    actionableDrill: "Run a 40-item Same/Different & Analogy practice quiz in 5 minutes.",
  },
  {
    dayNumber: 6,
    date: "2026-12-10",
    phaseId: 1,
    title: "English Grammar & Rapid Comprehension",
    categorySlugs: ["verbal"],
    recommendedMinutes: 35,
    objectives: [
      "Review subject-verb agreement, verb tense consistency, and preposition usage.",
      "Practice extracting the main idea from short 3–5 sentence passages quickly.",
    ],
    actionableDrill: "Complete the Grammar & Short Comprehension practice set and save grammar rules in Saved Learnings.",
  },
  {
    dayNumber: 7,
    date: "2026-12-11",
    phaseId: 1,
    title: "Phase 1 Consolidation Sprint",
    categorySlugs: ["numerical", "verbal"],
    recommendedMinutes: 25,
    objectives: [
      "Execute a 15-minute combined sprint: 5-min Math + 5-min Verbal Same/Different + 5-min Analogies.",
      "Audit every mistake in the Mistake Notebook.",
    ],
    actionableDrill: "Run three consecutive 5-minute sprints and write a Phase 1 Reflection.",
  },

  // Phase 2
  {
    dayNumber: 8,
    date: "2026-12-12",
    phaseId: 2,
    title: "Abstract Reasoning I: Figure Series",
    categorySlugs: ["abstract"],
    recommendedMinutes: 35,
    objectives: [
      "Track dual-rule figure progressions: 45°/90° rotation, shading alternation, element addition/removal.",
      "Practice Single-Element Tracking to avoid visual overload.",
    ],
    actionableDrill: "Complete a 25-item Figure Series timed drill in 5 minutes.",
  },
  {
    dayNumber: 9,
    date: "2026-12-13",
    phaseId: 2,
    title: "Abstract Reasoning II: 3x3 Matrices & Odd-One-Out",
    categorySlugs: ["abstract"],
    recommendedMinutes: 35,
    objectives: [
      "Solve 3x3 figure matrices via row-by-row and column-by-column rule elimination.",
      "Identify Odd-One-Out figures breaking symmetry or topological rules.",
    ],
    actionableDrill: "Drill 20 Abstract Matrices and Odd-One-Out items under a 5-minute countdown.",
  },
  {
    dayNumber: 10,
    date: "2026-12-14",
    phaseId: 2,
    title: "Spatial Relations I: Cube & Net Folding",
    categorySlugs: ["spatial"],
    recommendedMinutes: 35,
    objectives: [
      "Master 2D-to-3D pattern folding using Opposite-Face Elimination.",
      "Recognize valid vs. impossible face adjacencies in cross and T-shaped nets.",
    ],
    actionableDrill: "Complete 20 Cube Folding questions and review explanations for missed nets.",
  },
  {
    dayNumber: 11,
    date: "2026-12-15",
    phaseId: 2,
    title: "Spatial Relations II: Mental Rotation & Mirrors",
    categorySlugs: ["spatial"],
    recommendedMinutes: 35,
    objectives: [
      "Distinguish rotated 2D/3D objects from mirrored/flipped distractors within 8 seconds.",
    ],
    actionableDrill: "Run a 5-minute Mental Rotation & Mirror Reflection speed drill.",
  },
  {
    dayNumber: 12,
    date: "2026-12-16",
    phaseId: 2,
    title: "Mechanical Reasoning I: Gears, Pulleys & Levers",
    categorySlugs: ["mechanical"],
    recommendedMinutes: 35,
    objectives: [
      "Apply Odd/Even Gear Parity to predict clockwise vs. counter-clockwise motion.",
      "Evaluate fixed vs. movable pulleys and calculate fulcrum torque balance.",
    ],
    actionableDrill: "Practice 25 Mechanical Reasoning items focusing on gears and levers.",
  },
  {
    dayNumber: 13,
    date: "2026-12-17",
    phaseId: 2,
    title: "Mechanical Reasoning II: Applied Physics & Logic",
    categorySlugs: ["mechanical"],
    recommendedMinutes: 35,
    objectives: [
      "Practice water-level equilibrium, center of gravity stability, inclined planes, and If-Then logic.",
    ],
    actionableDrill: "Complete Applied Physics & Logic drills and summarize key principles in AI Notebook.",
  },
  {
    dayNumber: 14,
    date: "2026-12-18",
    phaseId: 2,
    title: "Phase 2 Consolidation Sprint",
    categorySlugs: ["abstract", "spatial", "mechanical"],
    recommendedMinutes: 25,
    objectives: [
      "Execute a 15-minute combined sprint: 5-min Abstract + 5-min Spatial + 5-min Mechanical.",
      "Review weak visual domains before Phase 3.",
    ],
    actionableDrill: "Run back-to-back 5-minute visual sprints and log a Phase 2 Reflection.",
  },

  // Phase 3
  {
    dayNumber: 15,
    date: "2026-12-19",
    phaseId: 3,
    title: "Clerical Speed & Accuracy I: Numeric Strings",
    categorySlugs: ["clerical"],
    recommendedMinutes: 30,
    objectives: [
      "Train 3-to-4-digit visual chunking on 6-to-10-digit Same/Different pairs.",
      "Practice Immediate Stop as soon as a discrepancy appears.",
    ],
    actionableDrill: "Run two 80-item 5-minute Numeric Clerical Speed drills.",
  },
  {
    dayNumber: 16,
    date: "2026-12-20",
    phaseId: 3,
    title: "Clerical Speed & Accuracy II: Alphanumeric & Shading",
    categorySlugs: ["clerical"],
    recommendedMinutes: 30,
    objectives: [
      "Execute 100-item alphanumeric string drills in 5 minutes.",
      "Rehearse Two-Finger Anchor row tracking.",
    ],
    actionableDrill: "Complete a 100-item Alphanumeric Clerical Sprint targeting >= 90% accuracy.",
  },
  {
    dayNumber: 17,
    date: "2026-12-21",
    phaseId: 3,
    title: "Mental Math Speed Shortcuts",
    categorySlugs: ["numerical"],
    recommendedMinutes: 35,
    objectives: [
      "Drill distributive multiplication (96 x 67), squaring numbers ending in 5, and last-digit elimination.",
    ],
    actionableDrill: "Run a 30-item Rapid Multiplication & Percentage Tricks drill in 5 minutes.",
  },
  {
    dayNumber: 18,
    date: "2026-12-22",
    phaseId: 3,
    title: "Number Series & One-Step Word Problems",
    categorySlugs: ["numerical"],
    recommendedMinutes: 35,
    objectives: [
      "Identify arithmetic, geometric, and alternating sequences rapidly.",
      "Solve 1-step discount, age, work-rate, and distance-speed-time items.",
    ],
    actionableDrill: "Complete a 25-item Number Series & Word Problem sprint.",
  },
  {
    dayNumber: 19,
    date: "2026-12-23",
    phaseId: 3,
    title: "General Science Safety Net I: Bio & Earth Science",
    categorySlugs: ["science"],
    recommendedMinutes: 35,
    objectives: [
      "Rapid review of cell organelles, human body systems, Earth's layers, atmosphere, plate tectonics, and weather.",
    ],
    actionableDrill: "Study Bio & Earth flashcards and complete a 25-item 5-minute safety-net quiz.",
  },
  {
    dayNumber: 20,
    date: "2026-12-24",
    phaseId: 3,
    title: "General Science Safety Net II: Chem & Physics",
    categorySlugs: ["science"],
    recommendedMinutes: 35,
    objectives: [
      "Review states of matter, atomic structure, periodic table trends, Newton's three laws, and energy forms.",
    ],
    actionableDrill: "Complete a 25-item Chem & Physics quiz and save formulas to Saved Learnings.",
  },
  {
    dayNumber: 21,
    date: "2026-12-25",
    phaseId: 3,
    title: "Light Holiday Maintenance",
    categorySlugs: ["science", "clerical"],
    recommendedMinutes: 15,
    objectives: [
      "Light 15-minute review: Philippine Constitution & current events flashcards + one 5-minute Clerical sprint.",
    ],
    actionableDrill: "Complete 15 Civic/Gen-Info flashcards and one 5-minute Clerical Sprint.",
  },

  // Phase 4
  {
    dayNumber: 22,
    date: "2026-12-26",
    phaseId: 4,
    title: "Full Mock Exam #1",
    categorySlugs: ["numerical", "verbal", "abstract", "spatial", "mechanical", "clerical", "science"],
    recommendedMinutes: 35,
    objectives: [
      "Complete a full 6-subtest simulation (5 minutes per subtest, zero backtracking).",
    ],
    actionableDrill: "Launch 6-Section Mock Exam #1 in the Mock Simulator.",
    isMockExamDay: true,
  },
  {
    dayNumber: 23,
    date: "2026-12-27",
    phaseId: 4,
    title: "Weakness Patch & Error Audit",
    categorySlugs: ["numerical", "abstract", "verbal"],
    recommendedMinutes: 45,
    objectives: [
      "Audit Mock #1 results in Performance Reports.",
      "Spend 45 minutes drilling your lowest-scoring subtest and reviewing speed bottlenecks.",
    ],
    actionableDrill: "Review every item in your Mistake Notebook and run two targeted 5-minute drills.",
  },
  {
    dayNumber: 24,
    date: "2026-12-28",
    phaseId: 4,
    title: "Full Mock Exam #2",
    categorySlugs: ["numerical", "verbal", "abstract", "spatial", "mechanical", "clerical", "science"],
    recommendedMinutes: 35,
    objectives: [
      "Enforce the strict 4-Minute Solve + 1-Minute Sweep pacing protocol across all 6 subtests.",
    ],
    actionableDrill: "Complete Mock Exam #2 using the 1-minute warning sweep for any unanswered items.",
    isMockExamDay: true,
  },
  {
    dayNumber: 25,
    date: "2026-12-29",
    phaseId: 4,
    title: "Speed-Accuracy Calibration",
    categorySlugs: ["abstract", "numerical"],
    recommendedMinutes: 35,
    objectives: [
      "Run targeted 5-minute drills on Abstract Reasoning and Decimal Arithmetic.",
      "Target at least 85% accuracy on solved items.",
    ],
    actionableDrill: "Run alternating Abstract and Decimal 5-minute drills until >= 85% accuracy.",
  },
  {
    dayNumber: 26,
    date: "2026-12-30",
    phaseId: 4,
    title: "Full Mock Exam #3",
    categorySlugs: ["numerical", "verbal", "abstract", "spatial", "mechanical", "clerical", "science"],
    recommendedMinutes: 35,
    objectives: [
      "Simulate full exam discipline with zero backtracking and deliberate row verification.",
    ],
    actionableDrill: "Launch 6-Section Mock Exam #3 and compare score progression against Mock #1 & #2.",
    isMockExamDay: true,
  },
  {
    dayNumber: 27,
    date: "2026-12-31",
    phaseId: 4,
    title: "Targeted High-Yield Refresh",
    categorySlugs: ["verbal", "spatial", "mechanical"],
    recommendedMinutes: 30,
    objectives: [
      "Review high-frequency vocabulary pairs, opposite-face cube folding rules, and gear/pulley principles.",
    ],
    actionableDrill: "Review due FSRS flashcards and read your Saved Learnings summaries.",
  },
  {
    dayNumber: 28,
    date: "2027-01-01",
    phaseId: 4,
    title: "Full Mock Exam #4 (Morning Simulation)",
    categorySlugs: ["numerical", "verbal", "abstract", "spatial", "mechanical", "clerical", "science"],
    recommendedMinutes: 35,
    objectives: [
      "Complete a full 6-subtest simulation around 8:00 AM Manila time to align alertness with actual exam morning hours.",
    ],
    actionableDrill: "Complete Morning Simulation Mock Exam #4 and log final Readiness Tracker check.",
    isMockExamDay: true,
  },

  // Phase 5
  {
    dayNumber: 29,
    date: "2027-01-02",
    phaseId: 5,
    title: "Final Benchmark Sprint",
    categorySlugs: ["numerical", "verbal", "abstract", "spatial", "clerical"],
    recommendedMinutes: 25,
    objectives: [
      "Run one final 25-minute 5-section sprint focusing on calm breathing and steady pacing.",
    ],
    actionableDrill: "Run a 5-Section Core Mock Exam in the simulator.",
    isMockExamDay: true,
  },
  {
    dayNumber: 30,
    date: "2027-01-03",
    phaseId: 5,
    title: "Master Cheat-Sheet Scan",
    categorySlugs: ["numerical", "verbal", "abstract", "spatial", "mechanical"],
    recommendedMinutes: 20,
    objectives: [
      "Perform a 20-minute passive scan of mental math shortcuts, word-comparison traps, and abstract rules.",
      "Avoid heavy late-night cramming.",
    ],
    actionableDrill: "Generate or review a quick AI Lesson Presentation on your top strategy notes.",
  },
  {
    dayNumber: 31,
    date: "2027-01-04",
    phaseId: 5,
    title: "Logistics Check & Full Cognitive Rest",
    categorySlugs: [],
    recommendedMinutes: 15,
    objectives: [
      "Pack your exam kit (Permit, valid ID, 3–4 pre-dulled Mongol #2 pencils, soft eraser, sharpener, analog watch, water, snack).",
      "Confirm testing building, room assignment, and travel route to CvSU–Indang, then get full sleep.",
    ],
    actionableDrill: "Complete every item in the Exam-Day Readiness Checklist.",
  },
];

export const EXAM_DAY_CHECKLIST = [
  { id: "chk-permit", label: "Printed CvSU Admission / Examination Permit" },
  { id: "chk-id", label: "Valid School ID or Government-Issued ID" },
  { id: "chk-pencils", label: "3 to 4 Mongol #2 Pencils (tips pre-dulled on scratch paper)" },
  { id: "chk-eraser", label: "Clean Soft Eraser & Manual Sharpener" },
  { id: "chk-watch", label: "Analog Wristwatch (smartwatches are prohibited)" },
  { id: "chk-snack", label: "Clear Bottled Water & Light Non-Messy Snack" },
  { id: "chk-building", label: "Confirmed Testing Building at CvSU–Indang Main Campus" },
  { id: "chk-room", label: "Confirmed Room Assignment & Seat Number" },
  { id: "chk-route", label: "Confirmed Travel Route & Departure Time Buffer" },
  { id: "chk-rest", label: "Full Night's Cognitive Rest Before Exam Morning" },
];

export const EXAM_DAY_TACTICS = [
  {
    title: "4-Minute Solve + 1-Minute Sweep Protocol",
    sourceTag: "examinee_reported" as SourceTransparencyTag,
    details:
      "Spend minutes 0:00–4:00 solving briskly (8–12s on Math/Abstract/Mechanical, 2–3s on Verbal/Clerical). At the proctor's 1-minute warning, stop heavy calculations, eliminate impossible options, and shade every remaining blank item—there is no right-minus-wrong penalty.",
  },
  {
    title: "Pre-Dulled Mongol #2 Pencil Trick",
    sourceTag: "examinee_reported" as SourceTransparencyTag,
    details:
      "Lightly rub pencil tips on scratch paper before starting so the tip is slightly rounded rather than needle-sharp. Rounded tips do not snap under sprint pressure and fill Scantron bubbles in two fast circular strokes.",
  },
  {
    title: "Two-Finger Anchor Technique (Anti-Misalignment)",
    sourceTag: "examinee_reported" as SourceTransparencyTag,
    details:
      "Some booklets pack questions tightly or omit bold item numbers. Keep your non-writing index finger physically pinned on the active item row on the answer sheet while your writing hand shades the bubble.",
  },
];

export const COHORT_AUDIT_FINDINGS: CohortAuditEntry[] = [
  {
    cohort: "Batch 2018–2019 (Pre-Pandemic Baseline)",
    subtestStructure: "Mathematics, English, Science, General Information, Abstract Reasoning",
    timingAndDensity: "~45 mins per subject (60 items) in 2018; shifted toward rapid timed subtests in 2019",
    keyInsights: "Traditional academic format; high-demand programs like DVM required high exam scores with strict slot limits.",
    sourceTag: "examinee_reported",
  },
  {
    cohort: "Batch 2022–2023 (Post-Pandemic Return)",
    subtestStructure: "Abstract Reasoning (~30), Basic Math (~30), English Vocab & Same/Different (~80), Logic/Spatial, Clerical Dexterity",
    timingAndDensity: "Strict 5 minutes per subtest regardless of item count",
    keyInsights: "Compact booklet layout increased row misalignment risk without careful tracking.",
    sourceTag: "examinee_reported",
  },
  {
    cohort: "Batch 2023–2024 (AY 2024–2025 Intake)",
    subtestStructure: "Mechanical Reasoning, Verbal (Synonyms/Antonyms/S&D), Basic Math (MDAS + decimals), Abstract/Spatial, Clerical Speed",
    timingAndDensity: "5 minutes per subtest (20–30 items reasoning/math; 80–100 items final clerical)",
    keyInsights: "Engineering/CS passers reported zero Calculus/Trigonometry; quota slots ranked by composite score.",
    sourceTag: "examinee_reported",
  },
  {
    cohort: "Batch 2024–2025 (AY 2025–2026 Intake)",
    subtestStructure: "Abstract Reasoning, Verbal Same/Different, Basic Arithmetic & Decimals, Mechanical/Logical, Perceptual Speed",
    timingAndDensity: "5 minutes per subtest; proctor gives a 1-minute warning",
    keyInsights: "Combining 4 minutes of accurate solving with a 1-minute sweep outperformed blind guessing from second 0.",
    sourceTag: "examinee_reported",
  },
  {
    cohort: "Batch 2025–2026 (AY 2026–2027 Intake)",
    subtestStructure: "Verbal (Synonyms, S&D), Numerical (2-digit multiplication e.g. 96 x 67, decimals), Abstract/Spatial, Clerical Comparison",
    timingAndDensity: "5 minutes per subtest; ~30–40 minutes active testing total",
    keyInsights: "Confirmed ongoing 5-minute speed battery; flagship quota programs enforce secondary interviews.",
    sourceTag: "examinee_reported",
  },
];

export const RESOURCE_LIBRARY: ResourceItem[] = [
  {
    id: "res-cvsu-portal",
    name: "CvSU Official Admission Portal",
    format: "Official Web Portal",
    targetSubtests: "Application, Permits & Results",
    description: "Official online application system for freshman, transferee, and second-courser applicants across CvSU campuses. Always verify current dates and requirements here.",
    url: "https://admission.cvsu.edu.ph",
    category: "official",
    sourceTag: "official_cvsu",
  },
  {
    id: "res-cvsu-main",
    name: "Cavite State University Main Website",
    format: "Official Web Portal",
    targetSubtests: "Announcements & Academic Calendar",
    description: "Official institutional website for CvSU–Indang announcements, college program offerings, and registrar updates.",
    url: "https://cvsu.edu.ph",
    category: "official",
    sourceTag: "official_cvsu",
  },
  {
    id: "res-123test",
    name: "123test Abstract & Spatial Reasoning",
    format: "Free Website (No signup)",
    targetSubtests: "Abstract Reasoning & Spatial Relations",
    description: "Interactive figure matrix sequences, 3D cube folding, and mental rotation drills with visual explanations.",
    url: "https://www.123test.com/abstract-reasoning-test/",
    category: "practice_platform",
    sourceTag: "study_guide",
  },
  {
    id: "res-aptitude-test",
    name: "Aptitude-Test.com Trainer",
    format: "Free Website + Mobile App",
    targetSubtests: "Abstract, Spatial, Numerical, Verbal & Clerical",
    description: "Categorized aptitude questions with customizable countdown timers, clerical record-checking guides, and worked solutions.",
    url: "https://www.aptitude-test.com/",
    category: "practice_platform",
    sourceTag: "study_guide",
  },
  {
    id: "res-assessmentday",
    name: "AssessmentDay Mechanical Reasoning",
    format: "Free Website",
    targetSubtests: "Mechanical Reasoning & Spatial Logic",
    description: "Mechanical reasoning practice tests covering gears, pulleys, levers, and fluid equilibrium with step-by-step explanations.",
    url: "https://www.assessmentday.co.uk/mechanical-reasoning-test.htm",
    category: "practice_platform",
    sourceTag: "study_guide",
  },
  {
    id: "res-indiabix",
    name: "IndiaBIX Quantitative & Decimal Fractions",
    format: "Free Website",
    targetSubtests: "Numerical Ability & Number Series",
    description: "Extensive bank of arithmetic shortcuts, decimal fraction drills, ratios, and logical sequence exercises.",
    url: "https://www.indiabix.com/aptitude/questions-and-answers/",
    category: "practice_platform",
    sourceTag: "study_guide",
  },
  {
    id: "res-khan",
    name: "Khan Academy Arithmetic & Science",
    format: "Free Website + iOS/Android App",
    targetSubtests: "Decimals, Fractions, Ratios & General Science",
    description: "Structured concept walkthroughs for rebuilding speed and foundational accuracy in elementary/JHS math and science.",
    url: "https://www.khanacademy.org/math/arithmetic",
    category: "concept_guide",
    sourceTag: "study_guide",
  },
  {
    id: "res-collegereview",
    name: "CollegeReview.ph Philippine CET Reviewer",
    format: "Free Website",
    targetSubtests: "Philippine CET Math, English & Science",
    description: "Free Philippine college entrance exam platform with topic-based quizzes, explanations, and weak-area analytics.",
    url: "https://collegereview.ph/",
    category: "practice_platform",
    sourceTag: "study_guide",
  },
];

export function getDayByDate(dateKey: string): StudyPlanDay | undefined {
  return STUDY_PLAN_DAYS.find((d) => d.date === dateKey);
}

export function getPhaseById(phaseId: number): StudyPhase | undefined {
  return STUDY_PHASES.find((p) => p.id === phaseId);
}

export function getCategoryBySlug(slug: CategorySlug): CurriculumCategory | undefined {
  return CURRICULUM_CATEGORIES.find((c) => c.slug === slug);
}
