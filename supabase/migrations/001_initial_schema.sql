-- DockerLearn Initial Schema, Row Level Security (RLS), and Server-Side Badge Triggers
-- Apply in Supabase SQL Editor or via `supabase db push`

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. User Profiles (never stores email publicly; defaults to private)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE,
  display_name text NOT NULL DEFAULT 'Docker Learner',
  avatar_url text,
  bio text DEFAULT '',
  is_public boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT username_format CHECK (username IS NULL OR username ~ '^[a-z0-9_-]{3,32}$')
);

CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles (username);

-- 2. Lesson Progress
CREATE TABLE IF NOT EXISTS public.lesson_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id text NOT NULL,
  completed boolean NOT NULL DEFAULT true,
  completed_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT lesson_progress_unique UNIQUE (user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_lesson_progress_user ON public.lesson_progress (user_id);

-- 3. Guide Progress
CREATE TABLE IF NOT EXISTS public.guide_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  guide_id text NOT NULL,
  module_id text NOT NULL DEFAULT 'complete',
  completed boolean NOT NULL DEFAULT true,
  completed_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT guide_progress_unique UNIQUE (user_id, guide_id, module_id)
);

CREATE INDEX IF NOT EXISTS idx_guide_progress_user ON public.guide_progress (user_id);

-- 4. Project Progress
CREATE TABLE IF NOT EXISTS public.project_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id text NOT NULL,
  current_step integer NOT NULL DEFAULT 0 CHECK (current_step >= 0),
  completed_steps integer[] NOT NULL DEFAULT '{}',
  completed boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT project_progress_unique UNIQUE (user_id, project_id)
);

CREATE INDEX IF NOT EXISTS idx_project_progress_user ON public.project_progress (user_id);

-- 5. Quiz Attempts (Lessons & Chapter Final Tests)
CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quiz_id text NOT NULL,
  score integer NOT NULL CHECK (score >= 0),
  total_questions integer NOT NULL CHECK (total_questions > 0),
  attempted_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT quiz_attempts_unique UNIQUE (user_id, quiz_id)
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user ON public.quiz_attempts (user_id);

-- 6. Badge Awards (READ-ONLY from client; awarded strictly server-side via triggers/RPC)
CREATE TABLE IF NOT EXISTS public.badge_awards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  badge_id text NOT NULL,
  awarded_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT badge_awards_unique UNIQUE (user_id, badge_id)
);

CREATE INDEX IF NOT EXISTS idx_badge_awards_user ON public.badge_awards (user_id);

-- 7. Shareable Achievement Cards Configuration
CREATE TABLE IF NOT EXISTS public.share_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  theme text NOT NULL DEFAULT 'warm-paper',
  layout text NOT NULL DEFAULT 'portfolio',
  visibility_settings jsonb NOT NULL DEFAULT '{"showAvatar": true, "showBadges": true, "showStats": true, "showProjects": true}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable Row Level Security across all user-owned tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guide_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badge_awards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.share_cards ENABLE ROW LEVEL SECURITY;

-- Profiles RLS: owners manage their own row; public can read ONLY when is_public = true
CREATE POLICY "Users can view own or public profiles"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR is_public = true);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Lesson Progress RLS
CREATE POLICY "Users manage own lesson progress"
  ON public.lesson_progress FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Allow read of progress counts on public profiles
CREATE POLICY "Public lesson progress visible when profile is public"
  ON public.lesson_progress FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = lesson_progress.user_id AND p.is_public = true
    )
  );

-- Guide Progress RLS
CREATE POLICY "Users manage own guide progress"
  ON public.guide_progress FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Public guide progress visible when profile is public"
  ON public.guide_progress FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = guide_progress.user_id AND p.is_public = true
    )
  );

-- Project Progress RLS
CREATE POLICY "Users manage own project progress"
  ON public.project_progress FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Public project progress visible when profile is public"
  ON public.project_progress FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = project_progress.user_id AND p.is_public = true
    )
  );

-- Quiz Attempts RLS (private to owner only)
CREATE POLICY "Users manage own quiz attempts"
  ON public.quiz_attempts FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Share Cards RLS
CREATE POLICY "Users manage own share card"
  ON public.share_cards FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Public share cards visible when profile is public"
  ON public.share_cards FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = share_cards.user_id AND p.is_public = true
    )
  );

-- Badge Awards RLS: READ-ONLY for client! ZERO client INSERT/UPDATE/DELETE policies so users cannot award arbitrary badges.
CREATE POLICY "Users view own badges and public profile badges"
  ON public.badge_awards FOR SELECT
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = badge_awards.user_id AND p.is_public = true
    )
  );

-- Auto-create profile row on new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  base_name text;
  fallback_username text;
BEGIN
  base_name := COALESCE(
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'name',
    NEW.raw_user_meta_data ->> 'user_name',
    split_part(COALESCE(NEW.email, 'learner'), '@', 1),
    'Docker Learner'
  );
  fallback_username := regexp_replace(lower(base_name), '[^a-z0-9_-]', '', 'g');
  IF length(fallback_username) < 3 THEN
    fallback_username := 'learner';
  END IF;
  fallback_username := left(fallback_username, 20) || '_' || substr(replace(NEW.id::text, '-', ''), 1, 6);

  INSERT INTO public.profiles (id, username, display_name, avatar_url, is_public)
  VALUES (
    NEW.id,
    fallback_username,
    base_name,
    NEW.raw_user_meta_data ->> 'avatar_url',
    false
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Server-side authoritative badge reconciliation (cannot be spoofed from browser)
CREATE OR REPLACE FUNCTION public.reconcile_user_badges(target_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  completed_lessons_count integer;
  completed_images_count integer;
  completed_containers_count integer;
  completed_networking_count integer;
  completed_storage_count integer;
  completed_compose_count integer;
  completed_guides_count integer;
  completed_projects_count integer;
  passed_troubleshoot_count integer;
BEGIN
  SELECT COUNT(*) INTO completed_lessons_count
  FROM public.lesson_progress
  WHERE user_id = target_user_id AND completed = true;

  SELECT COUNT(*) INTO completed_images_count
  FROM public.lesson_progress
  WHERE user_id = target_user_id AND completed = true
    AND lesson_id IN ('lesson-19','lesson-20','lesson-21','lesson-22','lesson-23','lesson-24','lesson-25','lesson-26','lesson-27');

  SELECT COUNT(*) INTO completed_containers_count
  FROM public.lesson_progress
  WHERE user_id = target_user_id AND completed = true
    AND lesson_id IN ('lesson-28','lesson-29','lesson-30','lesson-31','lesson-32','lesson-33','lesson-34','lesson-35');

  SELECT COUNT(*) INTO completed_networking_count
  FROM public.lesson_progress
  WHERE user_id = target_user_id AND completed = true
    AND lesson_id IN ('lesson-36','lesson-37','lesson-38','lesson-39','lesson-40','lesson-41','lesson-42','lesson-43','lesson-44');

  SELECT COUNT(*) INTO completed_storage_count
  FROM public.lesson_progress
  WHERE user_id = target_user_id AND completed = true
    AND lesson_id IN ('lesson-45','lesson-46','lesson-47','lesson-48','lesson-49','lesson-50','lesson-51','lesson-52');

  SELECT COUNT(*) INTO completed_compose_count
  FROM public.lesson_progress
  WHERE user_id = target_user_id AND completed = true
    AND lesson_id IN ('lesson-53','lesson-54','lesson-55','lesson-56','lesson-57','lesson-58','lesson-59','lesson-60');

  SELECT COUNT(*) INTO completed_guides_count
  FROM public.guide_progress
  WHERE user_id = target_user_id AND completed = true;

  SELECT COUNT(*) INTO completed_projects_count
  FROM public.project_progress
  WHERE user_id = target_user_id AND completed = true;

  SELECT COUNT(*) INTO passed_troubleshoot_count
  FROM public.quiz_attempts
  WHERE user_id = target_user_id AND score >= 1;

  IF completed_lessons_count >= 1 THEN
    INSERT INTO public.badge_awards (user_id, badge_id) VALUES (target_user_id, 'first-steps') ON CONFLICT DO NOTHING;
  END IF;
  IF completed_images_count >= 9 THEN
    INSERT INTO public.badge_awards (user_id, badge_id) VALUES (target_user_id, 'image-explorer') ON CONFLICT DO NOTHING;
  END IF;
  IF completed_containers_count >= 8 THEN
    INSERT INTO public.badge_awards (user_id, badge_id) VALUES (target_user_id, 'container-master') ON CONFLICT DO NOTHING;
  END IF;
  IF completed_networking_count >= 9 THEN
    INSERT INTO public.badge_awards (user_id, badge_id) VALUES (target_user_id, 'network-navigator') ON CONFLICT DO NOTHING;
  END IF;
  IF completed_storage_count >= 8 THEN
    INSERT INTO public.badge_awards (user_id, badge_id) VALUES (target_user_id, 'storage-specialist') ON CONFLICT DO NOTHING;
  END IF;
  IF completed_compose_count >= 8 THEN
    INSERT INTO public.badge_awards (user_id, badge_id) VALUES (target_user_id, 'compose-builder') ON CONFLICT DO NOTHING;
  END IF;
  IF completed_guides_count >= 2 AND passed_troubleshoot_count >= 1 THEN
    INSERT INTO public.badge_awards (user_id, badge_id) VALUES (target_user_id, 'troubleshooter') ON CONFLICT DO NOTHING;
  END IF;
  IF completed_projects_count >= 1 THEN
    INSERT INTO public.badge_awards (user_id, badge_id) VALUES (target_user_id, 'project-builder') ON CONFLICT DO NOTHING;
  END IF;
  IF completed_lessons_count >= 74 THEN
    INSERT INTO public.badge_awards (user_id, badge_id) VALUES (target_user_id, 'docker-graduate') ON CONFLICT DO NOTHING;
  END IF;
END;
$$;

-- Trigger wrapper firing automatically whenever progress tables update
CREATE OR REPLACE FUNCTION public.trigger_reconcile_badges()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.reconcile_user_badges(NEW.user_id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_badges_lesson_progress ON public.lesson_progress;
CREATE TRIGGER trg_badges_lesson_progress
  AFTER INSERT OR UPDATE ON public.lesson_progress
  FOR EACH ROW EXECUTE FUNCTION public.trigger_reconcile_badges();

DROP TRIGGER IF EXISTS trg_badges_guide_progress ON public.guide_progress;
CREATE TRIGGER trg_badges_guide_progress
  AFTER INSERT OR UPDATE ON public.guide_progress
  FOR EACH ROW EXECUTE FUNCTION public.trigger_reconcile_badges();

DROP TRIGGER IF EXISTS trg_badges_project_progress ON public.project_progress;
CREATE TRIGGER trg_badges_project_progress
  AFTER INSERT OR UPDATE ON public.project_progress
  FOR EACH ROW EXECUTE FUNCTION public.trigger_reconcile_badges();

DROP TRIGGER IF EXISTS trg_badges_quiz_attempts ON public.quiz_attempts;
CREATE TRIGGER trg_badges_quiz_attempts
  AFTER INSERT OR UPDATE ON public.quiz_attempts
  FOR EACH ROW EXECUTE FUNCTION public.trigger_reconcile_badges();

-- Authenticated RPC allowing signed-in user to reconcile ONLY auth.uid() badges cleanly
CREATE OR REPLACE FUNCTION public.sync_my_badges()
RETURNS SETOF public.badge_awards
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  PERFORM public.reconcile_user_badges(auth.uid());
  RETURN QUERY
    SELECT * FROM public.badge_awards WHERE user_id = auth.uid();
END;
$$;

REVOKE ALL ON FUNCTION public.reconcile_user_badges(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sync_my_badges() TO authenticated;
