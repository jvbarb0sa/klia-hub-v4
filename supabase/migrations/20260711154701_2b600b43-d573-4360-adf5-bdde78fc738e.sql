
ALTER TABLE public.calendar_events ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE public.calendar_event_attendees ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
NOTIFY pgrst, 'reload schema';
