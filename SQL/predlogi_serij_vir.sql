-- Predlogi serij: več o viru (kot pri predlogih vaj). Obstoječi podatki ostanejo.
ALTER TABLE public.training_set_suggestions
  ADD COLUMN IF NOT EXISTS source_summary text CHECK (char_length(source_summary) <= 600),
  ADD COLUMN IF NOT EXISTS adaptation text CHECK (char_length(adaptation) <= 600),
  ADD COLUMN IF NOT EXISTS video_url text CHECK (video_url LIKE 'https://%');
NOTIFY pgrst, 'reload schema';
