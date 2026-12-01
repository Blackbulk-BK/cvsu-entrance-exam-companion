-- CvSU Entrance Exam Companion — Initial Database Schema & Row Level Security
-- Planned by Henrich G. Angeles
-- Timezone default: Asia/Manila

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Profiles (mapped 1:1 to auth.users; exactly Chen & Yoni in private setup)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL UNIQUE CHECK (username IN ('Chen', 'Yoni')),
  display_name TEXT NOT NULL,
  avatar_color TEXT NOT NULL DEFAULT '#14532d',
  must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
  target_program TEXT DEFAULT '',
  exam_date DATE DEFAULT DATE '2027-01-05',
  share_progress_with_partner BOOLEAN NOT NULL DEFAULT FALSE,
  share_streak_with_partner BOOLEAN NOT NULL DEFAULT FALSE,
  share_hours_with_partner BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Reference Curriculum Tables (read-only for authenticated learners)
CREATE TABLE IF NOT EXISTS public.subject_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  short_title TEXT NOT NULL,
  typical_items TEXT NOT NULL,
  time_limit_minutes INTEGER NOT NULL DEFAULT 5,
  is_safety_net BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_slug TEXT NOT NULL REFERENCES public.subject_categories(slug) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  strategy_name TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.study_phases (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  goal TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.study_plan_days (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  day_number INTEGER NOT NULL UNIQUE CHECK (day_number >= 1),
  scheduled_date DATE NOT NULL UNIQUE,
  phase_id INTEGER NOT NULL REFERENCES public.study_phases(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category_slugs TEXT[] NOT NULL DEFAULT '{}',
  recommended_minutes INTEGER NOT NULL DEFAULT 30,
  objectives TEXT[] NOT NULL DEFAULT '{}',
  actionable_drill TEXT NOT NULL,
  is_mock_exam_day BOOLEAN NOT NULL DEFAULT FALSE
);

-- 3. User-Owned Progress, Calendar & Tasks
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  theme TEXT NOT NULL DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  timezone TEXT NOT NULL DEFAULT 'Asia/Manila',
  cycle_start_date DATE NOT NULL DEFAULT DATE '2026-12-05',
  cycle_end_date DATE NOT NULL DEFAULT DATE '2027-01-04',
  notifications_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  daily_goal_minutes INTEGER NOT NULL DEFAULT 35,
  weekly_goal_questions INTEGER NOT NULL DEFAULT 150,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.study_day_statuses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_day_id UUID REFERENCES public.study_plan_days(id) ON DELETE CASCADE,
  scheduled_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'rescheduled')),
  rescheduled_to DATE,
  checklist_state JSONB NOT NULL DEFAULT '{}'::jsonb,
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, scheduled_date)
);

CREATE TABLE IF NOT EXISTS public.study_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category_slug TEXT REFERENCES public.subject_categories(slug) ON DELETE SET NULL,
  target_date DATE NOT NULL,
  is_recovery_task BOOLEAN NOT NULL DEFAULT FALSE,
  original_missed_date DATE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.topic_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_slug TEXT NOT NULL REFERENCES public.subject_categories(slug) ON DELETE CASCADE,
  topic_slug TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'mastered')),
  mastery_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  last_studied_at TIMESTAMPTZ,
  UNIQUE (user_id, topic_slug)
);

CREATE TABLE IF NOT EXISTS public.study_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mode TEXT NOT NULL CHECK (mode IN ('stopwatch', 'countdown', 'pomodoro', 'exam_5min', 'custom')),
  category_slug TEXT,
  topic_slug TEXT,
  scheduled_date DATE,
  active_seconds INTEGER NOT NULL CHECK (active_seconds >= 0),
  paused_seconds INTEGER NOT NULL DEFAULT 0,
  notes TEXT DEFAULT '',
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Assessments: Quizzes, Mistake Notebook, Mock Simulator
CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_slug TEXT NOT NULL,
  topic_slug TEXT,
  mode TEXT NOT NULL DEFAULT 'practice' CHECK (mode IN ('practice', 'timed_5min', 'clerical_sprint', 'mixed')),
  total_questions INTEGER NOT NULL CHECK (total_questions > 0),
  correct_count INTEGER NOT NULL CHECK (correct_count >= 0),
  incorrect_count INTEGER NOT NULL CHECK (incorrect_count >= 0),
  unanswered_count INTEGER NOT NULL DEFAULT 0,
  score_percent NUMERIC(5,2) NOT NULL,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  avg_response_ms INTEGER NOT NULL DEFAULT 0,
  weak_topics TEXT[] NOT NULL DEFAULT '{}',
  items_payload JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.mistake_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_slug TEXT NOT NULL,
  topic_slug TEXT,
  question_prompt TEXT NOT NULL,
  selected_answer TEXT,
  correct_answer TEXT NOT NULL,
  explanation TEXT NOT NULL,
  source_attempt_id UUID,
  resolved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.exam_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  config_type TEXT NOT NULL DEFAULT '6_section' CHECK (config_type IN ('5_section', '6_section')),
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'abandoned')),
  total_questions INTEGER NOT NULL DEFAULT 0,
  total_correct INTEGER NOT NULL DEFAULT 0,
  overall_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.exam_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_attempt_id UUID NOT NULL REFERENCES public.exam_attempts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  section_order INTEGER NOT NULL,
  category_slug TEXT NOT NULL,
  title TEXT NOT NULL,
  time_limit_seconds INTEGER NOT NULL DEFAULT 300,
  started_at TIMESTAMPTZ,
  locked_at TIMESTAMPTZ,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  total_questions INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  questions_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
  UNIQUE (exam_attempt_id, section_order)
);

CREATE TABLE IF NOT EXISTS public.exam_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_section_id UUID NOT NULL REFERENCES public.exam_sections(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  selected_option TEXT,
  is_correct BOOLEAN,
  answered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (exam_section_id, question_id)
);

-- 5. Flashcards & FSRS Spaced Repetition
CREATE TABLE IF NOT EXISTS public.flashcard_decks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category_slug TEXT NOT NULL,
  description TEXT DEFAULT '',
  is_shared BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.flashcards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deck_id UUID NOT NULL REFERENCES public.flashcard_decks(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  front TEXT NOT NULL,
  back TEXT NOT NULL,
  hint TEXT DEFAULT '',
  difficulty_tag TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty_tag IN ('easy', 'medium', 'hard')),
  bookmarked BOOLEAN NOT NULL DEFAULT FALSE,
  stability NUMERIC(8,2) NOT NULL DEFAULT 0,
  difficulty NUMERIC(5,2) NOT NULL DEFAULT 5.0,
  reps INTEGER NOT NULL DEFAULT 0,
  lapses INTEGER NOT NULL DEFAULT 0,
  last_review_at TIMESTAMPTZ,
  due_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  source_type TEXT NOT NULL DEFAULT 'manual' CHECK (source_type IN ('manual', 'ai_generated', 'curriculum')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.flashcard_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  flashcard_id UUID NOT NULL REFERENCES public.flashcards(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating TEXT NOT NULL CHECK (rating IN ('again', 'hard', 'good', 'easy')),
  interval_days NUMERIC(8,2) NOT NULL,
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Notes, OCR Uploads, AI Notebooks, Saved Learnings & Reflections
CREATE TABLE IF NOT EXISTS public.notebooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category_slug TEXT,
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notebook_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notebook_id UUID NOT NULL REFERENCES public.notebooks(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  source_kind TEXT NOT NULL DEFAULT 'note' CHECK (source_kind IN ('note', 'document', 'image_ocr', 'highlight')),
  content_text TEXT NOT NULL,
  storage_path TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  bookmarked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category_slug TEXT,
  content_markdown TEXT NOT NULL DEFAULT '',
  tags TEXT[] NOT NULL DEFAULT '{}',
  highlights TEXT[] NOT NULL DEFAULT '{}',
  is_shared BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.note_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id UUID NOT NULL REFERENCES public.notes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL,
  storage_path TEXT NOT NULL,
  ocr_raw_text TEXT,
  ocr_verified_text TEXT,
  ai_summary TEXT,
  key_terms TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.saved_learnings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category_slug TEXT NOT NULL,
  topic_slug TEXT,
  content TEXT NOT NULL,
  ai_summary TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  importance TEXT NOT NULL DEFAULT 'medium' CHECK (importance IN ('low', 'medium', 'high')),
  linked_session_id UUID REFERENCES public.study_sessions(id) ON DELETE SET NULL,
  attachment_path TEXT,
  saved_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.learning_reflections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_slug TEXT,
  topic_slug TEXT,
  session_id UUID REFERENCES public.study_sessions(id) ON DELETE SET NULL,
  learned_today TEXT NOT NULL,
  easy_part TEXT DEFAULT '',
  difficult_part TEXT DEFAULT '',
  mistakes_made TEXT DEFAULT '',
  review_again TEXT DEFAULT '',
  confidence_level INTEGER NOT NULL CHECK (confidence_level BETWEEN 1 AND 5),
  ai_feedback TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.lesson_presentations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  topic_prompt TEXT NOT NULL,
  category_slug TEXT,
  slides_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Goals, Achievements, Reminders & Private Partner Sharing
CREATE TABLE IF NOT EXISTS public.user_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  target_value NUMERIC(8,2) NOT NULL DEFAULT 1,
  current_value NUMERIC(8,2) NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'items',
  due_date DATE,
  is_shared BOOLEAN NOT NULL DEFAULT FALSE,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  achievement_key TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, achievement_key)
);

CREATE TABLE IF NOT EXISTS public.shared_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  shared_with_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('note', 'flashcard_deck', 'saved_learning', 'goal', 'calendar_event', 'study_invite', 'encouragement', 'resource_link')),
  resource_id UUID,
  title TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  permission TEXT NOT NULL DEFAULT 'read' CHECK (permission IN ('read', 'collaborate')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.study_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  scheduled_for TIMESTAMPTZ NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. AI Logs & Provider Health (Server-managed; users can read aggregate health safely)
CREATE TABLE IF NOT EXISTS public.ai_provider_status (
  provider_name TEXT PRIMARY KEY,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  last_success_at TIMESTAMPTZ,
  last_error_at TIMESTAMPTZ,
  last_error_code TEXT,
  consecutive_failures INTEGER NOT NULL DEFAULT 0,
  circuit_open_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  feature TEXT NOT NULL,
  provider_name TEXT NOT NULL,
  model_name TEXT NOT NULL,
  prompt_tokens INTEGER DEFAULT 0,
  completion_tokens INTEGER DEFAULT 0,
  latency_ms INTEGER DEFAULT 0,
  success BOOLEAN NOT NULL DEFAULT TRUE,
  error_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for core queries
CREATE INDEX IF NOT EXISTS idx_study_sessions_user_date ON public.study_sessions(user_id, ended_at DESC);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_cat ON public.quiz_attempts(user_id, category_slug, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_flashcards_user_due ON public.flashcards(user_id, due_at);
CREATE INDEX IF NOT EXISTS idx_notes_user_updated ON public.notes(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_saved_learnings_user_date ON public.saved_learnings(user_id, saved_date DESC);
CREATE INDEX IF NOT EXISTS idx_shared_resources_target ON public.shared_resources(shared_with_user_id, created_at DESC);

-- Enable Row Level Security on ALL tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subject_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_phases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_plan_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_day_statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topic_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mistake_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcard_decks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcard_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notebooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notebook_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.note_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_learnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_reflections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_presentations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shared_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_provider_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;

-- Reference Curriculum Policies (authenticated users can read)
CREATE POLICY "Authenticated read categories" ON public.subject_categories FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read topics" ON public.topics FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read phases" ON public.study_phases FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read plan days" ON public.study_plan_days FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read AI status" ON public.ai_provider_status FOR SELECT TO authenticated USING (true);

-- Profiles: read own profile, or read limited partner profile for Chen/Yoni collaboration lookup; update only own
CREATE POLICY "Read own or partner profile" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- Strict private ownership policies
CREATE POLICY "Own preferences" ON public.user_preferences FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own day statuses" ON public.study_day_statuses FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own tasks" ON public.study_tasks FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own topic progress" ON public.topic_progress FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own study sessions" ON public.study_sessions FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own quiz attempts" ON public.quiz_attempts FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own mistakes" ON public.mistake_entries FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own exam attempts" ON public.exam_attempts FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own exam sections" ON public.exam_sections FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own exam answers" ON public.exam_answers FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own flashcard reviews" ON public.flashcard_reviews FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own notebooks" ON public.notebooks FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own notebook sources" ON public.notebook_sources FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own note attachments" ON public.note_attachments FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own saved learnings" ON public.saved_learnings FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own reflections" ON public.learning_reflections FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own presentations" ON public.lesson_presentations FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own goals" ON public.user_goals FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own achievements" ON public.user_achievements FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own reminders" ON public.study_reminders FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Own AI usage logs" ON public.ai_usage_logs FOR SELECT TO authenticated USING (user_id = auth.uid());

-- Explicitly shareable resources: owner full access, partner read access ONLY when explicitly shared
CREATE POLICY "Own notes full access" ON public.notes FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Read explicitly shared notes" ON public.notes FOR SELECT TO authenticated USING (
  is_shared = TRUE AND EXISTS (
    SELECT 1 FROM public.shared_resources sr
    WHERE sr.resource_type = 'note' AND sr.resource_id = notes.id AND sr.shared_with_user_id = auth.uid()
  )
);

CREATE POLICY "Own decks full access" ON public.flashcard_decks FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Read explicitly shared decks" ON public.flashcard_decks FOR SELECT TO authenticated USING (
  is_shared = TRUE AND EXISTS (
    SELECT 1 FROM public.shared_resources sr
    WHERE sr.resource_type = 'flashcard_deck' AND sr.resource_id = flashcard_decks.id AND sr.shared_with_user_id = auth.uid()
  )
);

CREATE POLICY "Own flashcards full access" ON public.flashcards FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Read flashcards in shared decks" ON public.flashcards FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.shared_resources sr
    WHERE sr.resource_type = 'flashcard_deck' AND sr.resource_id = flashcards.deck_id AND sr.shared_with_user_id = auth.uid()
  )
);

CREATE POLICY "Shared resources owner manage" ON public.shared_resources FOR ALL TO authenticated
  USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Shared resources recipient read" ON public.shared_resources FOR SELECT TO authenticated
  USING (shared_with_user_id = auth.uid());

-- Private Storage Bucket for note scans & notebook uploads
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'study-uploads',
  'study-uploads',
  FALSE,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'text/plain', 'text/markdown']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users manage own study uploads" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'study-uploads' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'study-uploads' AND (storage.foldername(name))[1] = auth.uid()::text);
