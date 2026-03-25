
-- Add new onboarding columns to profiles table
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS skill_levels jsonb DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS personality_type text,
  ADD COLUMN IF NOT EXISTS social_energy text,
  ADD COLUMN IF NOT EXISTS learning_style text,
  ADD COLUMN IF NOT EXISTS collaboration_style text,
  ADD COLUMN IF NOT EXISTS group_preference text,
  ADD COLUMN IF NOT EXISTS profile_completed boolean NOT NULL DEFAULT false;
