import type { CategorySlug } from "@/lib/curriculum/data";
import { validateQuestion, type AssessmentQuestion } from "./types";

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function uniqueNumberOptions(correct: number, deltas: number[], decimals = 0): string[] {
  const formatVal = (v: number) => (decimals > 0 ? v.toFixed(decimals) : String(v));
  const set = new Set<string>([formatVal(correct)]);
  for (const d of deltas) {
    if (set.size >= 4) break;
    set.add(formatVal(Number((correct + d).toFixed(decimals))));
  }
  let step = 1;
  while (set.size < 4) {
    set.add(formatVal(Number((correct + step * (decimals > 0 ? 0.1 : 1)).toFixed(decimals))));
    step += 1;
  }
  return shuffle(Array.from(set));
}

export function generateNumericalQuestions(count: number, difficulty: "easy" | "medium" | "hard" = "medium"): AssessmentQuestion[] {
  const out: AssessmentQuestion[] = [];
  for (let i = 0; i < count; i += 1) {
    const kind = i % 5;
    let q: AssessmentQuestion;

    if (kind === 0) {
      // Misaligned decimal subtraction / addition (e.g., 0.123 - 1.15)
      const a = Number((randInt(11, 95) / 1000 + randInt(0, 3)).toFixed(3));
      const b = Number((randInt(105, 450) / 100).toFixed(2));
      const isSub = i % 2 === 0;
      const ans = isSub ? Number((a - b).toFixed(3)) : Number((a + b).toFixed(3));
      const options = uniqueNumberOptions(ans, [0.1, -0.1, 0.01, -0.09, 1.0], 3);
      q = {
        id: `num-dec-${Date.now()}-${i}-${randInt(100, 999)}`,
        categorySlug: "numerical",
        topicSlug: "num-decimals",
        format: "multiple_choice",
        difficulty,
        prompt: `Compute mentally without a calculator: ${a} ${isSub ? "-" : "+"} ${b}`,
        options,
        correctOption: ans.toFixed(3),
        explanation: isSub
          ? `Normalize decimal places: ${a.toFixed(3)} - ${b.toFixed(3)}. Since ${a < b ? `${b.toFixed(3)} is larger, subtract ${b.toFixed(3)} - ${a.toFixed(3)} and keep the negative sign` : "subtract column by column"} = ${ans.toFixed(3)}.`
          : `Align decimal places: ${a.toFixed(3)} + ${b.toFixed(3)} = ${ans.toFixed(3)}.`,
        strategyHint: "Decimal Normalization: pad trailing zeros mentally before operating.",
        sourceTag: "study_guide",
      };
    } else if (kind === 1) {
      // 2-digit mental multiplication (like 96 x 67 or 53 x 89)
      const a = difficulty === "easy" ? randInt(12, 35) : randInt(42, 98);
      const b = difficulty === "easy" ? randInt(11, 29) : randInt(32, 89);
      const ans = a * b;
      const options = uniqueNumberOptions(ans, [10, -10, 100, -20, 4]);
      q = {
        id: `num-mul-${Date.now()}-${i}-${randInt(100, 999)}`,
        categorySlug: "numerical",
        topicSlug: "num-mult-div",
        format: "multiple_choice",
        difficulty,
        prompt: `Multiply mentally: ${a} × ${b}`,
        options,
        correctOption: String(ans),
        explanation: `Use distributive splitting: ${a} × ${b} = (${Math.floor(a / 10) * 10} × ${b}) + (${a % 10} × ${b}) = ${Math.floor(a / 10) * 10 * b} + ${(a % 10) * b} = ${ans}. Check units digit: (${a % 10} × ${b % 10}) ends in ${(a * b) % 10}.`,
        strategyHint: "Last-Digit Elimination & Distributive Multiplication.",
        sourceTag: "study_guide",
      };
    } else if (kind === 2) {
      // Fraction / Percentage benchmark
      const benchmarks = [
        { frac: "1/8", pct: 12.5, mult: 8 },
        { frac: "3/8", pct: 37.5, mult: 8 },
        { frac: "5/8", pct: 62.5, mult: 8 },
        { frac: "7/8", pct: 87.5, mult: 8 },
        { frac: "2/5", pct: 40, mult: 5 },
        { frac: "3/4", pct: 75, mult: 4 },
      ];
      const pick = benchmarks[randInt(0, benchmarks.length - 1)];
      const base = pick.mult * randInt(4, 15);
      const ans = Math.round((pick.pct / 100) * base);
      const options = uniqueNumberOptions(ans, [4, -4, 8, -6]);
      q = {
        id: `num-pct-${Date.now()}-${i}-${randInt(100, 999)}`,
        categorySlug: "numerical",
        topicSlug: "num-fractions-pct",
        format: "multiple_choice",
        difficulty,
        prompt: `What is ${pick.pct}% of ${base}?`,
        options,
        correctOption: String(ans),
        explanation: `Convert ${pick.pct}% to its benchmark fraction ${pick.frac}. Multiply ${base} × (${pick.frac}) = ${ans}.`,
        strategyHint: "Memorized Fraction Benchmarks (eighths, fifths, quarters).",
        sourceTag: "study_guide",
      };
    } else if (kind === 3) {
      // Number series
      const start = randInt(2, 9);
      const step = randInt(3, 7);
      const seq = [start, start + step, start + 3 * step, start + 6 * step];
      const ans = start + 10 * step;
      const options = uniqueNumberOptions(ans, [step, -step, 2 * step, -2]);
      q = {
        id: `num-ser-${Date.now()}-${i}-${randInt(100, 999)}`,
        categorySlug: "numerical",
        topicSlug: "num-series-word",
        format: "multiple_choice",
        difficulty,
        prompt: `Find the next number in the sequence: ${seq.join(", ")}, ___`,
        options,
        correctOption: String(ans),
        explanation: `Differences increase by +${step}: +${step}, +${2 * step}, +${3 * step}, so next difference is +${4 * step}. ${seq[3]} + ${4 * step} = ${ans}.`,
        strategyHint: "Compute first differences between adjacent terms immediately.",
        sourceTag: "study_guide",
      };
    } else {
      // One-step word problem (discount or speed-distance)
      const price = randInt(4, 18) * 50;
      const disc = [10, 20, 25, 30][randInt(0, 3)];
      const ans = price - (price * disc) / 100;
      const options = uniqueNumberOptions(ans, [25, -25, 50, -50]);
      q = {
        id: `num-word-${Date.now()}-${i}-${randInt(100, 999)}`,
        categorySlug: "numerical",
        topicSlug: "num-series-word",
        format: "multiple_choice",
        difficulty,
        prompt: `A textbook priced at ₱${price} is offered at a ${disc}% discount. What is the sale price?`,
        options,
        correctOption: String(ans),
        explanation: `${disc}% of ₱${price} is ₱${(price * disc) / 100}. Subtracting the discount gives ₱${price} - ₱${(price * disc) / 100} = ₱${ans}.`,
        strategyHint: "Compute 10% quickly by shifting one decimal place left.",
        sourceTag: "study_guide",
      };
    }

    if (validateQuestion(q).valid) out.push(q);
  }
  return out;
}

const VERBAL_SAME_DIFF_BANK: Array<{ words: string; answer: "Same" | "Different"; reason: string }> = [
  { words: "Happy ; Content ; Joyful", answer: "Same", reason: "All three words describe a positive state of gladness." },
  { words: "Frugal ; Thrifty ; Lavish", answer: "Different", reason: "Frugal and Thrifty mean economical, whereas Lavish means extravagant." },
  { words: "Candid ; Frank ; Evasive", answer: "Different", reason: "Candid and Frank mean honest/direct; Evasive means avoiding directness." },
  { words: "Brief ; Concise ; Succinct", answer: "Same", reason: "All three mean short and expressed clearly in few words." },
  { words: "Diligent ; Industrious ; Negligent", answer: "Different", reason: "Diligent and Industrious mean hardworking; Negligent means careless." },
  { words: "Benevolent ; Kind ; Charitable", answer: "Same", reason: "All three denote goodwill and generosity toward others." },
  { words: "Abundant ; Plentiful ; Scarce", answer: "Different", reason: "Abundant and Plentiful mean ample; Scarce means rare/insufficient." },
  { words: "Rigid ; Flexible ; Pliable", answer: "Different", reason: "First-pair check: Rigid (stiff) contrasts immediately with Flexible (bendable)." },
  { words: "Prudent ; Cautious ; Discreet", answer: "Same", reason: "All three refer to careful, wise judgment." },
  { words: "Hostile ; Amiable ; Cordial", answer: "Different", reason: "First-pair check: Hostile (unfriendly) clashes immediately with Amiable (friendly)." },
  { words: "Lucid ; Clear ; Intelligible", answer: "Same", reason: "All three mean easy to understand." },
  { words: "Obsolete ; Archaic ; Modern", answer: "Different", reason: "Obsolete and Archaic mean outdated; Modern means current." },
];

const VERBAL_MC_BANK: Array<Omit<AssessmentQuestion, "id" | "sourceTag">> = [
  {
    categorySlug: "verbal",
    topicSlug: "verb-analogies",
    format: "multiple_choice",
    difficulty: "medium",
    prompt: "SCALPEL : SURGEON :: GAVEL : ___",
    options: ["Judge", "Patient", "Witness", "Bailiff"],
    correctOption: "Judge",
    explanation: "Bridge: 'A scalpel is the signature tool used by a surgeon.' Similarly, a gavel is used by a judge.",
    strategyHint: "Relationship Bridging (Tool : User).",
  },
  {
    categorySlug: "verbal",
    topicSlug: "verb-analogies",
    format: "multiple_choice",
    difficulty: "medium",
    prompt: "THERMOMETER : TEMPERATURE :: BAROMETER : ___",
    options: ["Air pressure", "Wind speed", "Humidity", "Rainfall"],
    correctOption: "Air pressure",
    explanation: "A thermometer measures temperature; a barometer measures atmospheric (air) pressure.",
    strategyHint: "Relationship Bridging (Instrument : Measured Quantity).",
  },
  {
    categorySlug: "verbal",
    topicSlug: "verb-syn-ant",
    format: "multiple_choice",
    difficulty: "easy",
    prompt: "Select the best ANTONYM for BENEVOLENT:",
    options: ["Malevolent", "Generous", "Altruistic", "Compassionate"],
    correctOption: "Malevolent",
    explanation: "Prefix 'bene-' means good; 'male-' means bad/harmful. Malevolent is the direct opposite.",
    strategyHint: "Decode Latin prefixes (bene- vs. male-).",
  },
  {
    categorySlug: "verbal",
    topicSlug: "verb-syn-ant",
    format: "multiple_choice",
    difficulty: "medium",
    prompt: "Select the closest SYNONYM for EPHEMERAL:",
    options: ["Short-lived", "Permanent", "Ancient", "Massive"],
    correctOption: "Short-lived",
    explanation: "Ephemeral means lasting for a very brief time (short-lived).",
    strategyHint: "Contrast against 'Permanent' to isolate the temporal meaning.",
  },
  {
    categorySlug: "verbal",
    topicSlug: "verb-grammar",
    format: "multiple_choice",
    difficulty: "medium",
    prompt: "Choose the grammatically correct verb: Neither the instructor nor the students ___ notified early.",
    options: ["were", "was", "is", "has been"],
    correctOption: "were",
    explanation: "With 'neither...nor', the verb agrees with the closer subject ('students', plural -> 'were').",
    strategyHint: "Nearest-subject agreement rule for neither/nor.",
  },
  {
    categorySlug: "verbal",
    topicSlug: "verb-grammar",
    format: "multiple_choice",
    difficulty: "easy",
    prompt: "Choose the correct verb: The stack of answer sheets ___ placed on the proctor's desk.",
    options: ["was", "were", "are", "have been"],
    correctOption: "was",
    explanation: "Ignore the prepositional phrase 'of answer sheets'; the singular subject 'stack' requires 'was'.",
    strategyHint: "Strip prepositional phrases between subject and verb.",
  },
  {
    categorySlug: "verbal",
    topicSlug: "verb-grammar",
    format: "multiple_choice",
    difficulty: "medium",
    prompt: "Short Reading Comprehension: 'Unlike memory-heavy subject exams, timed cognitive aptitude batteries reward steady pacing. Examinees who solve accurately for the first four minutes and sweep remaining blanks in the final minute consistently outperform those who guess blindly from the start.' What is the main idea?",
    options: [
      "Combining accurate initial solving with a final-minute sweep maximizes timed aptitude scores.",
      "Blindly guessing from the first second produces the highest score.",
      "Aptitude batteries rely strictly on memorizing Senior High formulas.",
      "Examinees should leave unanswered rows blank rather than sweeping.",
    ],
    correctOption: "Combining accurate initial solving with a final-minute sweep maximizes timed aptitude scores.",
    explanation: "The passage contrasts steady pacing (4-minute solve + 1-minute sweep) against blind guessing from the start.",
    strategyHint: "Identify the central claim supported by all sentences in the paragraph.",
  },
  {
    categorySlug: "verbal",
    topicSlug: "verb-grammar",
    format: "multiple_choice",
    difficulty: "medium",
    prompt: "Short Reading Comprehension: 'Urban green spaces lower neighborhood surface temperatures by shading pavement and releasing moisture through transpiration. Beyond cooling benefits, accessible parks encourage daily walking and reduce community stress levels.' Which statement is best supported?",
    options: [
      "Urban parks provide both environmental cooling and community health benefits.",
      "Urban parks completely eliminate the need for public healthcare.",
      "Transpiration raises neighborhood surface temperatures during summer.",
      "Only rural forests are capable of cooling nearby ground surfaces.",
    ],
    correctOption: "Urban parks provide both environmental cooling and community health benefits.",
    explanation: "Sentence 1 states the cooling effect; sentence 2 adds walking and reduced stress (health benefits).",
    strategyHint: "Synthesize both sentences without choosing extreme or unsupported claims ('completely', 'only').",
  },
];

export function generateVerbalQuestions(count: number): AssessmentQuestion[] {
  const pool: AssessmentQuestion[] = [];
  const sdShuffled = shuffle(VERBAL_SAME_DIFF_BANK);
  sdShuffled.forEach((item, idx) => {
    pool.push({
      id: `verb-sd-${idx}-${Date.now()}`,
      categorySlug: "verbal",
      topicSlug: "verb-same-diff",
      format: "same_different",
      difficulty: "medium",
      prompt: `Classify the word cluster (Same or Different): ${item.words}`,
      options: ["Same", "Different"],
      correctOption: item.answer,
      explanation: item.reason,
      strategyHint: "First-Pair Rejection: stop if the first two words clash.",
      sourceTag: "study_guide",
    });
  });

  shuffle(VERBAL_MC_BANK).forEach((item, idx) => {
    pool.push({
      ...item,
      id: `verb-mc-${idx}-${Date.now()}`,
      sourceTag: "study_guide",
    });
  });

  const out: AssessmentQuestion[] = [];
  for (let i = 0; i < count; i += 1) {
    const base = pool[i % pool.length];
    out.push({ ...base, id: `${base.id}-copy-${i}` });
  }
  return out.filter((q) => validateQuestion(q).valid);
}

function buildArrowSeriesSvg(angles: number[], filledStates: boolean[]): string {
  const panels = angles
    .map((deg, idx) => {
      const x = 14 + idx * 66;
      const fill = filledStates[idx] ? "#14532d" : "#ffffff";
      return `<g transform="translate(${x}, 14)">
        <rect x="0" y="0" width="54" height="54" rx="4" fill="#f8faf9" stroke="#9ca8a1" stroke-width="1.5"/>
        <g transform="translate(27,27) rotate(${deg})">
          <line x1="0" y1="15" x2="0" y2="-8" stroke="#14532d" stroke-width="2.5"/>
          <polygon points="0,-18 -8,-4 8,-4" fill="${fill}" stroke="#14532d" stroke-width="2"/>
        </g>
      </g>`;
    })
    .join("");
  return `<svg viewBox="0 0 340 82" width="100%" height="82" xmlns="http://www.w3.org/2000/svg">${panels}<g transform="translate(278,14)"><rect x="0" y="0" width="54" height="54" rx="4" fill="#fbf6e8" stroke="#b4831e" stroke-dasharray="4 2" stroke-width="1.5"/><text x="27" y="33" text-anchor="middle" font-size="20" font-weight="700" fill="#b4831e">?</text></g></svg>`;
}

export function generateAbstractQuestions(count: number): AssessmentQuestion[] {
  const templates: AssessmentQuestion[] = [
    {
      id: "abs-rot-1",
      categorySlug: "abstract",
      topicSlug: "abs-series",
      format: "figure_svg",
      difficulty: "medium",
      prompt: "Observe the 4-panel sequence. What should replace the '?' panel?",
      svgMarkup: buildArrowSeriesSvg([0, 90, 180, 270], [true, false, true, false]),
      options: [
        "Arrow pointing Up with a Filled (dark) head",
        "Arrow pointing Up with a Hollow (white) head",
        "Arrow pointing Down with a Filled (dark) head",
        "Arrow pointing Left with a Hollow (white) head",
      ],
      correctOption: "Arrow pointing Up with a Filled (dark) head",
      explanation: "Rule 1 (Rotation): Arrow rotates 90° clockwise each step (Up -> Right -> Down -> Left -> Up). Rule 2 (Shading): Alternates Filled, Hollow, Filled, Hollow -> Filled.",
      strategyHint: "Single-Element Tracking: track rotation and shading separately.",
      sourceTag: "study_guide",
    },
    {
      id: "abs-rot-2",
      categorySlug: "abstract",
      topicSlug: "abs-series",
      format: "figure_svg",
      difficulty: "medium",
      prompt: "Track both direction and shading across the sequence. Which panel comes next?",
      svgMarkup: buildArrowSeriesSvg([0, 45, 90, 135], [false, false, true, true]),
      options: [
        "Arrow pointing Down (180°) with a Hollow (white) head",
        "Arrow pointing Down (180°) with a Filled (dark) head",
        "Arrow pointing Left (270°) with a Hollow (white) head",
        "Arrow pointing Bottom-Left (225°) with a Filled (dark) head",
      ],
      correctOption: "Arrow pointing Down (180°) with a Hollow (white) head",
      explanation: "Rotation advances +45° clockwise each panel: 0° -> 45° -> 90° -> 135° -> 180° (Down). Shading runs in pairs (Hollow, Hollow, Filled, Filled -> Hollow).",
      strategyHint: "Check 45° diagonal steps separately from pair-wise shading.",
      sourceTag: "study_guide",
    },
    {
      id: "abs-mat-1",
      categorySlug: "abstract",
      topicSlug: "abs-matrices",
      format: "multiple_choice",
      difficulty: "medium",
      prompt: "In a 3×3 figure matrix: Row 1 has [Circle+1 dot, Triangle+2 dots, Square+3 dots]. Row 2 has [Triangle+3 dots, Square+1 dot, Circle+2 dots]. Row 3 has [Square+2 dots, Circle+3 dots, ___]. What belongs in the bottom-right cell?",
      options: ["Triangle + 1 dot", "Triangle + 2 dots", "Square + 1 dot", "Circle + 1 dot"],
      correctOption: "Triangle + 1 dot",
      explanation: "Each row contains exactly one Circle, Triangle, and Square (missing Triangle) and one of each dot count 1, 2, 3 (missing 1 dot).",
      strategyHint: "Row-Column Distribution Rule: isolate shape first, then dot count.",
      sourceTag: "study_guide",
    },
    {
      id: "abs-odd-1",
      categorySlug: "abstract",
      topicSlug: "abs-matrices",
      format: "multiple_choice",
      difficulty: "easy",
      prompt: "Odd-One-Out: Four figures each show a regular polygon with an internal dot equal to half its side count: Square (2 dots), Hexagon (3 dots), Octagon (4 dots), Pentagon (3 dots). Which breaks the rule?",
      options: ["Pentagon (3 dots)", "Square (2 dots)", "Hexagon (3 dots)", "Octagon (4 dots)"],
      correctOption: "Pentagon (3 dots)",
      explanation: "Square (4/2=2), Hexagon (6/2=3), Octagon (8/2=4) all follow dots = sides ÷ 2. A pentagon has 5 sides (not 6).",
      strategyHint: "Test numerical side-to-element invariants.",
      sourceTag: "study_guide",
    },
  ];

  const out: AssessmentQuestion[] = [];
  for (let i = 0; i < count; i += 1) {
    const base = templates[i % templates.length];
    out.push({ ...base, id: `${base.id}-${i}-${Date.now()}`, options: shuffle(base.options) });
  }
  return out;
}

const CUBE_NET_SVG = `<svg viewBox="0 0 220 140" width="220" height="140" xmlns="http://www.w3.org/2000/svg">
  <g stroke="#14532d" stroke-width="2" font-family="system-ui" font-size="14" font-weight="700" text-anchor="middle">
    <rect x="65" y="10" width="30" height="30" fill="#f2f4f1"/><text x="80" y="30" fill="#1c2420">1</text>
    <rect x="35" y="40" width="30" height="30" fill="#f2f4f1"/><text x="50" y="60" fill="#1c2420">L</text>
    <rect x="65" y="40" width="30" height="30" fill="#ebf3ee"/><text x="80" y="60" fill="#14532d">2</text>
    <rect x="95" y="40" width="30" height="30" fill="#f2f4f1"/><text x="110" y="60" fill="#1c2420">R</text>
    <rect x="65" y="70" width="30" height="30" fill="#f2f4f1"/><text x="80" y="90" fill="#1c2420">3</text>
    <rect x="65" y="100" width="30" height="30" fill="#f2f4f1"/><text x="80" y="120" fill="#1c2420">4</text>
  </g>
</svg>`;

export function generateSpatialQuestions(count: number): AssessmentQuestion[] {
  const templates: AssessmentQuestion[] = [
    {
      id: "spa-net-1",
      categorySlug: "spatial",
      topicSlug: "spa-cubes",
      format: "spatial_svg",
      difficulty: "medium",
      prompt: "When the flat net shown is folded into a 3D cube, which pair of faces CANNOT share an edge (because they are opposite)?",
      svgMarkup: CUBE_NET_SVG,
      options: ["Faces 1 and 3", "Faces 1 and L", "Faces 2 and R", "Faces 4 and L"],
      correctOption: "Faces 1 and 3",
      explanation: "By the Opposite-Face Rule, squares separated by one square in a straight line (1-2-3) fold onto opposite sides of the cube. Likewise, L and R are opposite, and 2 and 4 are opposite.",
      strategyHint: "Opposite-Face Elimination: skip one square in a straight strip.",
      sourceTag: "study_guide",
    },
    {
      id: "spa-net-2",
      categorySlug: "spatial",
      topicSlug: "spa-cubes",
      format: "spatial_svg",
      difficulty: "medium",
      prompt: "Using the same cube net, which 3-face corner view is VALID (possible to see together at one corner)?",
      svgMarkup: CUBE_NET_SVG,
      options: ["1, 2, R", "1, 3, R", "2, 4, L", "L, R, 1"],
      correctOption: "1, 2, R",
      explanation: "1-3, 2-4, and L-R are opposite pairs and can never appear together in a 3-face corner view. Only (1, 2, R) contains zero opposite pairs.",
      strategyHint: "Eliminate any option containing an opposite pair (1&3, 2&4, or L&R).",
      sourceTag: "study_guide",
    },
    {
      id: "spa-rot-1",
      categorySlug: "spatial",
      topicSlug: "spa-rotation",
      format: "multiple_choice",
      difficulty: "medium",
      prompt: "An asymmetrical block 'L' faces Right at the bottom. You rotate it 90° clockwise in the plane of the page (without flipping it). Where does the short foot point?",
      options: ["Downward on the left", "Upward on the right", "Downward on the right", "Leftward at the top"],
      correctOption: "Downward on the left",
      explanation: "Rotating an upright 'L' (vertical spine, bottom foot pointing right) 90° clockwise places the spine horizontal at the top and the foot pointing downward on the left.",
      strategyHint: "Track the base-to-tip turn direction: rotation preserves clockwise handedness.",
      sourceTag: "study_guide",
    },
  ];

  const out: AssessmentQuestion[] = [];
  for (let i = 0; i < count; i += 1) {
    const base = templates[i % templates.length];
    out.push({ ...base, id: `${base.id}-${i}-${Date.now()}`, options: shuffle(base.options) });
  }
  return out;
}

const GEARS_SVG = `<svg viewBox="0 0 280 96" width="280" height="96" xmlns="http://www.w3.org/2000/svg">
  <circle cx="48" cy="48" r="28" fill="#ebf3ee" stroke="#14532d" stroke-width="2.5" stroke-dasharray="6 4"/>
  <text x="48" y="53" text-anchor="middle" font-size="13" font-weight="700" fill="#14532d">G1 (CW)</text>
  <circle cx="104" cy="48" r="24" fill="#f2f4f1" stroke="#14532d" stroke-width="2.5" stroke-dasharray="6 4"/>
  <text x="104" y="53" text-anchor="middle" font-size="13" font-weight="700" fill="#1c2420">G2</text>
  <circle cx="156" cy="48" r="24" fill="#f2f4f1" stroke="#14532d" stroke-width="2.5" stroke-dasharray="6 4"/>
  <text x="156" y="53" text-anchor="middle" font-size="13" font-weight="700" fill="#1c2420">G3</text>
  <circle cx="208" cy="48" r="24" fill="#fbf6e8" stroke="#b4831e" stroke-width="2.5" stroke-dasharray="6 4"/>
  <text x="208" y="53" text-anchor="middle" font-size="13" font-weight="700" fill="#b4831e">G4 (?)</text>
</svg>`;

export function generateMechanicalQuestions(count: number): AssessmentQuestion[] {
  const templates: AssessmentQuestion[] = [
    {
      id: "mech-gear-1",
      categorySlug: "mechanical",
      topicSlug: "mech-gears",
      format: "mechanical_svg",
      difficulty: "easy",
      prompt: "Four meshed gears G1 -> G2 -> G3 -> G4 are engaged in a row. If G1 turns Clockwise (CW), how does G4 turn?",
      svgMarkup: GEARS_SVG,
      options: [
        "Counter-clockwise (CCW)",
        "Clockwise (CW)",
        "It locks and cannot turn",
        "Alternates back and forth",
      ],
      correctOption: "Counter-clockwise (CCW)",
      explanation: "By Odd/Even Gear Parity, odd gears (G1, G3) turn CW while even gears (G2, G4) turn Counter-clockwise (CCW).",
      strategyHint: "Odd/Even Gear Parity: even-numbered meshed gears always turn opposite the driver.",
      sourceTag: "study_guide",
    },
    {
      id: "mech-lever-1",
      categorySlug: "mechanical",
      topicSlug: "mech-gears",
      format: "multiple_choice",
      difficulty: "medium",
      prompt: "A 60 kg load rests 2 meters left of a fulcrum. Where must a 40 kg load be placed on the right side to balance the beam?",
      options: ["3 meters right of the fulcrum", "2 meters right of the fulcrum", "1.5 meters right of the fulcrum", "4 meters right of the fulcrum"],
      correctOption: "3 meters right of the fulcrum",
      explanation: "Torque balance: W1 × D1 = W2 × D2 -> 60 × 2 = 40 × D2 -> 120 = 40 × D2 -> D2 = 3 meters.",
      strategyHint: "Pivot Torque: lighter weight sits farther from the fulcrum.",
      sourceTag: "study_guide",
    },
    {
      id: "mech-fluid-1",
      categorySlug: "mechanical",
      topicSlug: "mech-physics",
      format: "multiple_choice",
      difficulty: "easy",
      prompt: "A half-filled rectangular water tank is tilted 25° to the right on a ramp. How does the water surface align?",
      options: [
        "Horizontal (parallel to the level ground)",
        "Tilted 25° parallel to the tank bottom",
        "Tilted 25° steeper on the left wall",
        "Vertical along the right wall",
      ],
      correctOption: "Horizontal (parallel to the level ground)",
      explanation: "Gravity pulls uniformly downward, so a free liquid surface at rest always settles horizontal relative to level ground.",
      strategyHint: "Horizontal Surface Invariance.",
      sourceTag: "study_guide",
    },
    {
      id: "mech-pulley-1",
      categorySlug: "mechanical",
      topicSlug: "mech-gears",
      format: "multiple_choice",
      difficulty: "medium",
      prompt: "A single fixed pulley is attached to a ceiling beam to lift a 40 kg crate. Ignoring friction, approximately how much downward pull force is required?",
      options: ["40 kg-equivalent (changes direction only)", "20 kg-equivalent", "10 kg-equivalent", "80 kg-equivalent"],
      correctOption: "40 kg-equivalent (changes direction only)",
      explanation: "A single fixed pulley has a mechanical advantage of 1—it redirects effort downward without multiplying force.",
      strategyHint: "Count supporting rope segments attached to the moving load.",
      sourceTag: "study_guide",
    },
  ];

  const out: AssessmentQuestion[] = [];
  for (let i = 0; i < count; i += 1) {
    const base = templates[i % templates.length];
    out.push({ ...base, id: `${base.id}-${i}-${Date.now()}`, options: shuffle(base.options) });
  }
  return out;
}

const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateClericalQuestions(count: number, mode: "numeric" | "alphanumeric" | "mixed" = "mixed"): AssessmentQuestion[] {
  const out: AssessmentQuestion[] = [];
  for (let i = 0; i < count; i += 1) {
    const useAlpha = mode === "alphanumeric" || (mode === "mixed" && i % 2 === 1);
    const len = randInt(7, 9);
    let left = "";
    for (let c = 0; c < len; c += 1) {
      if (useAlpha) {
        left += c === 3 ? "-" : CHARS[randInt(0, CHARS.length - 1)];
      } else {
        left += String(randInt(0, 9));
      }
    }

    const isSame = Math.random() < 0.48;
    let right = left;
    let diffIndex = -1;

    if (!isSame) {
      const candidates = left
        .split("")
        .map((ch, idx) => (ch !== "-" ? idx : -1))
        .filter((idx) => idx >= 0);
      diffIndex = candidates[randInt(0, candidates.length - 1)];
      const chars = left.split("");
      if (diffIndex < chars.length - 1 && chars[diffIndex + 1] !== "-" && chars[diffIndex] !== chars[diffIndex + 1]) {
        // Adjacent transposition (classic clerical trap, e.g., 173 vs 713)
        [chars[diffIndex], chars[diffIndex + 1]] = [chars[diffIndex + 1], chars[diffIndex]];
      } else {
        const pool = useAlpha ? CHARS : "0123456789";
        let replacement = chars[diffIndex];
        while (replacement === chars[diffIndex]) {
          replacement = pool[randInt(0, pool.length - 1)];
        }
        chars[diffIndex] = replacement;
      }
      right = chars.join("");
    }

    const q: AssessmentQuestion = {
      id: `cler-${i}-${Date.now()}-${randInt(100, 999)}`,
      categorySlug: "clerical",
      topicSlug: "cler-strings",
      format: "clerical_pair",
      difficulty: "medium",
      prompt: `Compare both strings quickly: Same (S) or Different (D)?`,
      pairLeft: left,
      pairRight: right,
      options: ["Same", "Different"],
      correctOption: left === right ? "Same" : "Different",
      explanation:
        left === right
          ? `Both strings are identical (${left}).`
          : `Mismatch detected between ${left} and ${right} starting around character position ${diffIndex + 1}.`,
      strategyHint: "3- to 4-Character Visual Chunking & Immediate Stop.",
      sourceTag: "study_guide",
    };
    if (validateQuestion(q).valid) out.push(q);
  }
  return out;
}

const SCIENCE_BANK: Array<Omit<AssessmentQuestion, "id" | "sourceTag">> = [
  {
    categorySlug: "science",
    topicSlug: "sci-bio-earth",
    format: "multiple_choice",
    difficulty: "easy",
    prompt: "Which cell organelle is primarily responsible for producing ATP energy via cellular respiration?",
    options: ["Mitochondrion", "Ribosome", "Golgi apparatus", "Lysosome"],
    correctOption: "Mitochondrion",
    explanation: "Mitochondria convert glucose and oxygen into usable ATP energy.",
    strategyHint: "Safety-Net Biology Recall.",
  },
  {
    categorySlug: "science",
    topicSlug: "sci-bio-earth",
    format: "multiple_choice",
    difficulty: "easy",
    prompt: "Which layer of Earth's atmosphere contains the protective ozone layer?",
    options: ["Stratosphere", "Troposphere", "Mesosphere", "Thermosphere"],
    correctOption: "Stratosphere",
    explanation: "Weather occurs in the Troposphere; the ozone layer sits directly above it in the Stratosphere.",
    strategyHint: "Atmosphere order upward: Troposphere -> Stratosphere -> Mesosphere -> Thermosphere.",
  },
  {
    categorySlug: "science",
    topicSlug: "sci-chem-phys-civic",
    format: "multiple_choice",
    difficulty: "medium",
    prompt: "An atom has 11 protons, 12 neutrons, and 11 electrons. What is its atomic mass number?",
    options: ["23", "11", "22", "34"],
    correctOption: "23",
    explanation: "Mass number = protons + neutrons = 11 + 12 = 23.",
    strategyHint: "Atomic number = protons; Mass number = protons + neutrons.",
  },
  {
    categorySlug: "science",
    topicSlug: "sci-chem-phys-civic",
    format: "multiple_choice",
    difficulty: "easy",
    prompt: "Under the 1987 Philippine Constitution, which branch of government holds the power to interpret laws and settle actual legal controversies?",
    options: ["Judicial branch", "Legislative branch", "Executive branch", "Constitutional Commission"],
    correctOption: "Judicial branch",
    explanation: "The Supreme Court and lower courts exercise judicial power to interpret laws.",
    strategyHint: "Legislative makes laws, Executive enforces laws, Judicial interprets laws.",
  },
  {
    categorySlug: "science",
    topicSlug: "sci-chem-phys-civic",
    format: "multiple_choice",
    difficulty: "medium",
    prompt: "According to Newton's Second Law (F = ma), if the net force on an object doubles while mass stays constant, what happens to acceleration?",
    options: ["It doubles", "It halves", "It stays the same", "It quadruples"],
    correctOption: "It doubles",
    explanation: "Acceleration is directly proportional to net force when mass is constant.",
    strategyHint: "Use proportional reasoning directly on F = ma.",
  },
];

export function generateScienceQuestions(count: number): AssessmentQuestion[] {
  const shuffled = shuffle(SCIENCE_BANK);
  const out: AssessmentQuestion[] = [];
  for (let i = 0; i < count; i += 1) {
    const base = shuffled[i % shuffled.length];
    out.push({
      ...base,
      id: `sci-${i}-${Date.now()}`,
      options: shuffle(base.options),
      sourceTag: "study_guide",
    });
  }
  return out;
}

export function generateQuestionsForCategory(
  categorySlug: CategorySlug | "mixed",
  count: number,
  difficulty: "easy" | "medium" | "hard" = "medium"
): AssessmentQuestion[] {
  if (categorySlug === "numerical") return generateNumericalQuestions(count, difficulty);
  if (categorySlug === "verbal") return generateVerbalQuestions(count);
  if (categorySlug === "abstract") return generateAbstractQuestions(count);
  if (categorySlug === "spatial") return generateSpatialQuestions(count);
  if (categorySlug === "mechanical") return generateMechanicalQuestions(count);
  if (categorySlug === "clerical") return generateClericalQuestions(count, "mixed");
  if (categorySlug === "science") return generateScienceQuestions(count);

  // Mixed across all core domains
  const per = Math.max(1, Math.ceil(count / 6));
  const combined = shuffle([
    ...generateNumericalQuestions(per, difficulty),
    ...generateVerbalQuestions(per),
    ...generateAbstractQuestions(per),
    ...generateSpatialQuestions(per),
    ...generateMechanicalQuestions(per),
    ...generateClericalQuestions(per, "mixed"),
  ]);
  return combined.slice(0, count);
}
