
ALTER TABLE public.dev_logs ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.dev_logs ADD COLUMN IF NOT EXISTS changes TEXT[] NOT NULL DEFAULT '{}';
NOTIFY pgrst, 'reload schema';
