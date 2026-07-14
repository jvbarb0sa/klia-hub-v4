-- Disable-Transaction: true
-- Migration to replace UNIQUE constraints with Partial Unique Indexes
-- This prevents conflicts when re-adding soft-deleted records.

-- 1. Resolver conflito na tabela 'client_users'
DO $$ 
DECLARE
    constraint_name TEXT;
BEGIN
    SELECT conname INTO constraint_name
    FROM pg_constraint
    WHERE conrelid = 'public.client_users'::regclass AND contype = 'u';
    
    IF constraint_name IS NOT NULL THEN
        EXECUTE 'ALTER TABLE public.client_users DROP CONSTRAINT IF EXISTS ' || constraint_name;
    END IF;
END $$;

CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS unique_active_client_user 
ON public.client_users (client_id, user_id) 
WHERE deleted_at IS NULL;

-- 2. Resolver conflito na tabela 'calendar_event_attendees'
DO $$ 
DECLARE
    constraint_name TEXT;
BEGIN
    SELECT conname INTO constraint_name
    FROM pg_constraint
    WHERE conrelid = 'public.calendar_event_attendees'::regclass AND contype = 'u';
    
    IF constraint_name IS NOT NULL THEN
        EXECUTE 'ALTER TABLE public.calendar_event_attendees DROP CONSTRAINT IF EXISTS ' || constraint_name;
    END IF;
END $$;

CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS unique_active_event_attendee 
ON public.calendar_event_attendees (event_id, user_id) 
WHERE deleted_at IS NULL;
