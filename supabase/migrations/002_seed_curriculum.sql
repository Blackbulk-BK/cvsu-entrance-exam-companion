-- Seed Curriculum Categories, Topics, 5 Phases, and 31-Day Study Plan (Dec 5, 2026 - Jan 4, 2027)
-- Source: CvSU Indang Entrance Exam Master Guide & 31-Day Review Plan (Dec 5 - Jan 4) by Henrich G. Angeles

INSERT INTO public.subject_categories (slug, title, short_title, typical_items, time_limit_minutes, is_safety_net, sort_order) VALUES
  ('numerical', 'Numerical Ability & Rapid Arithmetic', 'Numerical', '20–30 items', 5, FALSE, 1),
  ('verbal', 'Verbal Reasoning & English Proficiency', 'Verbal', '30–80 items', 5, FALSE, 2),
  ('abstract', 'Abstract & Non-Verbal Reasoning', 'Abstract', '20–30 items', 5, FALSE, 3),
  ('spatial', 'Spatial Relations', 'Spatial', '20–30 items', 5, FALSE, 4),
  ('mechanical', 'Mechanical Reasoning', 'Mechanical', '20–30 items', 5, FALSE, 5),
  ('clerical', 'Perceptual Speed & Clerical Accuracy', 'Clerical Speed', '80–100 items', 5, FALSE, 6),
  ('science', 'General Science & General Information', 'Gen Science & Info', '20–30 items (booklet-dependent)', 5, TRUE, 7)
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  short_title = EXCLUDED.short_title,
  typical_items = EXCLUDED.typical_items,
  is_safety_net = EXCLUDED.is_safety_net,
  sort_order = EXCLUDED.sort_order;

INSERT INTO public.topics (category_slug, slug, title, summary, strategy_name, sort_order) VALUES
  ('numerical', 'num-decimals', 'Signed Integers & Misaligned Decimals', 'Add and subtract decimals with varying place values rapidly without a calculator.', 'Decimal Normalization', 1),
  ('numerical', 'num-mult-div', 'Multi-Digit Mental Multiplication & Rapid Division', 'Compute 2-digit products like 96 x 67 and 53 x 89 mentally.', 'Distributive Splitting & Last-Digit Elimination', 2),
  ('numerical', 'num-fractions-pct', 'Fractions, Percentages & Ratios', 'Convert common fractions to decimals/percentages and solve proportions.', 'Benchmark Conversion', 3),
  ('numerical', 'num-series-word', 'Number Series & One-Step Word Problems', 'Identify arithmetic, geometric, and alternating intervals plus 1-step word problems.', 'Interval Difference Scanning', 4),
  ('verbal', 'verb-same-diff', 'Word Meaning Classification (Same vs. Different)', 'Evaluate 2-to-3-word clusters rapidly for shared or contrasting meanings.', 'First-Pair Rejection', 5),
  ('verbal', 'verb-syn-ant', 'Synonyms, Antonyms & Roots/Affixes', 'Identify exact or opposite word meanings under strict 5-minute pacing.', 'Root & Affix Decoding', 6),
  ('verbal', 'verb-analogies', 'Verbal Analogies', 'Match parallel relationships across Part:Whole, Cause:Effect, Tool:Function, and Degree.', 'Relationship Bridging', 7),
  ('verbal', 'verb-grammar', 'Grammar & Short Reading Comprehension', 'Subject-verb agreement, prepositions, tense consistency, and 3-5 sentence main ideas.', 'Prepositional Phrase Stripping', 8),
  ('abstract', 'abs-series', 'Figure Series Completion', 'Track simultaneous rotation, shading alternation, and element count rules.', 'Single-Element Tracking', 9),
  ('abstract', 'abs-matrices', '3x3 Figure Matrices & Odd-One-Out', 'Isolate row-wise and column-wise transformations and symmetry violations.', 'Row-Column Rule Elimination', 10),
  ('spatial', 'spa-cubes', '2D-to-3D Cube & Net Folding', 'Fold unfolded flat patterns mentally to identify valid 3D cubes.', 'Opposite-Face Elimination', 11),
  ('spatial', 'spa-rotation', 'Mental Rotation vs. Mirror Reflection', 'Distinguish rotated shapes from mirror-flipped distractors.', 'Handedness Landmark Check', 12),
  ('mechanical', 'mech-gears', 'Gear Systems, Pulleys & Levers', 'Predict gear rotation direction, pulley mechanical advantage, and lever balance.', 'Odd/Even Gear Parity & Pivot Torque', 13),
  ('mechanical', 'mech-physics', 'Fluid Equilibrium, Gravity & Applied Logic', 'Analyze water levels in tilted containers, center of gravity, and If-Then logic.', 'Horizontal Surface Invariance', 14),
  ('clerical', 'cler-strings', 'Numeric & Alphanumeric String Comparison (S / D)', 'Scan adjacent digit/alphanumeric pairs rapidly and shade Same or Different.', '3-to-4-Character Visual Chunking', 15),
  ('science', 'sci-bio-earth', 'Biology & Earth Science (Safety Net)', 'Cell organelles, organ systems, Earth layers, atmosphere, and weather systems.', 'Safety-Net Concept Recall', 16),
  ('science', 'sci-chem-phys-civic', 'Chemistry, Physics & Philippine Constitution', 'States of matter, periodic table basics, Newton''s laws, and 1987 Constitution basics.', 'Safety-Net Concept Recall', 17)
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  summary = EXCLUDED.summary,
  strategy_name = EXCLUDED.strategy_name;

INSERT INTO public.study_phases (id, title, start_date, end_date, goal) VALUES
  (1, 'Phase 1 — Diagnostic & Core Foundations', DATE '2026-12-05', DATE '2026-12-11', 'Measure baseline speed without a calculator and master core numerical and verbal rules.'),
  (2, 'Phase 2 — Visual, Abstract & Spatial Conditioning', DATE '2026-12-12', DATE '2026-12-18', 'Train pattern recognition and 3D spatial manipulation so visual items take under 10 seconds.'),
  (3, 'Phase 3 — Perceptual Speed, Mental Shortcuts & Science Safety Net', DATE '2026-12-19', DATE '2026-12-25', 'Maximize clerical scanning speed and cover the booklet-dependent General Science/Info safety net.'),
  (4, 'Phase 4 — Full-Battery 5-Minute Sprint Simulations', DATE '2026-12-26', DATE '2027-01-01', 'Replicate exact Indang testing conditions: strict 5-minute timers and 4-Minute Solve + 1-Minute Sweep execution.'),
  (5, 'Phase 5 — Final Taper & Exam-Readiness Peak', DATE '2027-01-02', DATE '2027-01-04', 'Keep cognitive reflexes sharp without mental burnout and finalize exam-day logistics.')
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  start_date = EXCLUDED.start_date,
  end_date = EXCLUDED.end_date,
  goal = EXCLUDED.goal;

INSERT INTO public.study_plan_days (day_number, scheduled_date, phase_id, title, category_slugs, recommended_minutes, objectives, actionable_drill, is_mock_exam_day) VALUES
  (1, DATE '2026-12-05', 1, 'Baseline Diagnostic Simulation', ARRAY['numerical','verbal','abstract','spatial','clerical'], 35, ARRAY['Complete a self-timed diagnostic across all 5 core subtests (5 mins each, no calculator).'], 'Run a 5-section diagnostic in the Mock Simulator.', TRUE),
  (2, DATE '2026-12-06', 1, 'Numerical Ability I: Arithmetic & Decimals', ARRAY['numerical'], 40, ARRAY['Practice signed integers, misaligned decimal operations, and rapid division.'], 'Complete 30 misaligned decimal items in 5 minutes.', FALSE),
  (3, DATE '2026-12-07', 1, 'Numerical Ability II: Fractions & Ratios', ARRAY['numerical'], 40, ARRAY['Master fraction-to-decimal/percentage conversions and proportions.'], 'Drill eighths/thirds/fifths flashcards and complete a 25-item Fractions quiz.', FALSE),
  (4, DATE '2026-12-08', 1, 'Verbal Reasoning I: Vocabulary Core', ARRAY['verbal'], 35, ARRAY['Study high-frequency entrance exam words, roots, prefixes, synonyms, and antonyms.'], 'Review 30 Verbal flashcards and complete a 5-minute Synonym/Antonym sprint.', FALSE),
  (5, DATE '2026-12-09', 1, 'Verbal Reasoning II: Word Comparisons & Analogies', ARRAY['verbal'], 35, ARRAY['Drill 3-word Same/Different clusters and Verbal Analogies.'], 'Run a 40-item Same/Different & Analogy practice set in 5 minutes.', FALSE),
  (6, DATE '2026-12-10', 1, 'English Grammar & Rapid Comprehension', ARRAY['verbal'], 35, ARRAY['Review subject-verb agreement, verb tenses, prepositions, and short main-idea questions.'], 'Complete the Grammar & Comprehension quiz.', FALSE),
  (7, DATE '2026-12-11', 1, 'Phase 1 Consolidation Sprint', ARRAY['numerical','verbal'], 25, ARRAY['Execute a 15-minute combined sprint across Math, Same/Different, and Analogies.'], 'Complete three 5-minute sprints and audit mistakes.', FALSE),
  (8, DATE '2026-12-12', 2, 'Abstract Reasoning I: Figure Series', ARRAY['abstract'], 35, ARRAY['Track dual-rule figure progressions: rotation, shading alternation, element count.'], 'Complete a 25-item Figure Series timed drill.', FALSE),
  (9, DATE '2026-12-13', 2, 'Abstract Reasoning II: 3x3 Matrices & Odd-One-Out', ARRAY['abstract'], 35, ARRAY['Solve 3x3 matrices via row/column elimination plus Odd-One-Out sets.'], 'Drill 20 Matrices and Odd-One-Out items in 5 minutes.', FALSE),
  (10, DATE '2026-12-14', 2, 'Spatial Relations I: Cube & Net Folding', ARRAY['spatial'], 35, ARRAY['Master 2D-to-3D folding using Opposite-Face Elimination.'], 'Complete 20 Cube Folding questions.', FALSE),
  (11, DATE '2026-12-15', 2, 'Spatial Relations II: Mental Rotation & Mirrors', ARRAY['spatial'], 35, ARRAY['Distinguish rotated shapes from mirror distractors within 8 seconds per item.'], 'Run a 5-minute Mental Rotation speed drill.', FALSE),
  (12, DATE '2026-12-16', 2, 'Mechanical Reasoning I: Gears, Pulleys & Levers', ARRAY['mechanical'], 35, ARRAY['Review odd/even gear parity, pulley mechanical advantage, and lever balance.'], 'Practice 25 Gear, Pulley, and Lever items.', FALSE),
  (13, DATE '2026-12-17', 2, 'Mechanical Reasoning II: Applied Physics & Logic', ARRAY['mechanical'], 35, ARRAY['Practice fluid equilibrium, center of gravity, inclined planes, and If-Then logic.'], 'Complete Applied Physics & Logic drills.', FALSE),
  (14, DATE '2026-12-18', 2, 'Phase 2 Consolidation Sprint', ARRAY['abstract','spatial','mechanical'], 25, ARRAY['Execute a 15-minute combined visual sprint across Abstract, Spatial, and Mechanical.'], 'Run three back-to-back 5-minute visual sprints.', FALSE),
  (15, DATE '2026-12-19', 3, 'Clerical Speed & Accuracy I: Numeric Strings', ARRAY['clerical'], 30, ARRAY['Practice 5-minute Same/Different drills on 6-to-10-digit pairs using 3-digit chunking.'], 'Run two 80-item 5-minute Numeric Clerical drills.', FALSE),
  (16, DATE '2026-12-20', 3, 'Clerical Speed & Accuracy II: Alphanumeric & Shading', ARRAY['clerical'], 30, ARRAY['Run 100-item alphanumeric string drills in 5 minutes with row-tracking discipline.'], 'Complete a 100-item Alphanumeric Clerical Sprint.', FALSE),
  (17, DATE '2026-12-21', 3, 'Mental Math Speed Shortcuts', ARRAY['numerical'], 35, ARRAY['Drill distributive multiplication (96 x 67), squaring numbers ending in 5, and last-digit checks.'], 'Complete a 30-item Rapid Multiplication sprint.', FALSE),
  (18, DATE '2026-12-22', 3, 'Number Series & One-Step Word Problems', ARRAY['numerical'], 35, ARRAY['Practice sequences and 1-step age, discount, and distance-speed-time problems.'], 'Complete a 25-item Number Series & Word Problems sprint.', FALSE),
  (19, DATE '2026-12-23', 3, 'General Science Safety Net I: Bio & Earth Science', ARRAY['science'], 35, ARRAY['Rapid review of cell organelles, organ systems, Earth layers, atmosphere, and weather.'], 'Complete Bio & Earth flashcards and 25-item quiz.', FALSE),
  (20, DATE '2026-12-24', 3, 'General Science Safety Net II: Chem & Physics', ARRAY['science'], 35, ARRAY['Review states of matter, atomic structure, periodic table, Newton''s laws, and energy.'], 'Complete a 25-item Chem & Physics quiz.', FALSE),
  (21, DATE '2026-12-25', 3, 'Light Holiday Maintenance', ARRAY['science','clerical'], 15, ARRAY['15-minute light session: Philippine Constitution flashcards + one 5-minute Clerical sprint.'], 'Review Civic flashcards and run one Clerical Sprint.', FALSE),
  (22, DATE '2026-12-26', 4, 'Full Mock Exam #1', ARRAY['numerical','verbal','abstract','spatial','mechanical','clerical','science'], 35, ARRAY['Complete a full 6-subtest simulation (5 minutes per subtest).'], 'Launch 6-Section Mock Exam #1.', TRUE),
  (23, DATE '2026-12-27', 4, 'Weakness Patch & Error Audit', ARRAY['numerical','abstract','verbal'], 45, ARRAY['Audit Mock #1 errors and drill your lowest-scoring subtest for 45 minutes.'], 'Clear Mistake Notebook items and run targeted 5-minute drills.', FALSE),
  (24, DATE '2026-12-28', 4, 'Full Mock Exam #2', ARRAY['numerical','verbal','abstract','spatial','mechanical','clerical','science'], 35, ARRAY['Enforce the strict 4-Minute Solve + 1-Minute Sweep pacing protocol.'], 'Complete Mock Exam #2.', TRUE),
  (25, DATE '2026-12-29', 4, 'Speed-Accuracy Calibration', ARRAY['abstract','numerical'], 35, ARRAY['Run targeted 5-minute drills on Abstract Reasoning and Decimal Arithmetic (>= 85% accuracy).'], 'Drill Abstract and Decimals until >= 85% accuracy.', FALSE),
  (26, DATE '2026-12-30', 4, 'Full Mock Exam #3', ARRAY['numerical','verbal','abstract','spatial','mechanical','clerical','science'], 35, ARRAY['Complete Mock #3 with strict Two-Finger Anchor row discipline.'], 'Launch Mock Exam #3.', TRUE),
  (27, DATE '2026-12-31', 4, 'Targeted High-Yield Refresh', ARRAY['verbal','spatial','mechanical'], 30, ARRAY['Review high-frequency vocabulary pairs, cube-folding rules, and gear/pulley principles.'], 'Complete due FSRS flashcards and review Saved Learnings.', FALSE),
  (28, DATE '2027-01-01', 4, 'Full Mock Exam #4 (Morning Simulation)', ARRAY['numerical','verbal','abstract','spatial','mechanical','clerical','science'], 35, ARRAY['Complete a full 6-subtest simulation around 8:00 AM Manila time.'], 'Complete Morning Simulation Mock Exam #4.', TRUE),
  (29, DATE '2027-01-02', 5, 'Final Benchmark Sprint', ARRAY['numerical','verbal','abstract','spatial','clerical'], 25, ARRAY['Run one final 25-minute 5-section sprint focusing on steady pacing.'], 'Complete 5-Section Final Benchmark Sprint.', TRUE),
  (30, DATE '2027-01-03', 5, 'Master Cheat-Sheet Scan', ARRAY['numerical','verbal','abstract','spatial','mechanical'], 20, ARRAY['20-minute passive scan of shortcuts and rules. Avoid heavy cramming.'], 'Review Master Cheat-Sheet & Lesson Slides.', FALSE),
  (31, DATE '2027-01-04', 5, 'Logistics Check & Full Cognitive Rest', ARRAY[]::TEXT[], 15, ARRAY['Pack exam kit (Permit, valid ID, pre-dulled #2 pencils, eraser, sharpener, analog watch, water, snack) and rest well.'], 'Complete the Exam-Day Readiness Checklist.', FALSE)
ON CONFLICT (day_number) DO UPDATE SET
  title = EXCLUDED.title,
  objectives = EXCLUDED.objectives,
  actionable_drill = EXCLUDED.actionable_drill;

INSERT INTO public.ai_provider_status (provider_name, is_available) VALUES
  ('groq', TRUE),
  ('gemini', TRUE)
ON CONFLICT (provider_name) DO NOTHING;
