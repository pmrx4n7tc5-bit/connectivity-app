ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS languages_spoken text[] DEFAULT '{}'::text[],
ADD COLUMN IF NOT EXISTS preferred_languages text[] DEFAULT '{}'::text[],
ADD COLUMN IF NOT EXISTS meeting_preference text DEFAULT 'both';