-- Migration: Expand Soft Deletes to Cascade Tables
-- Goal: Ensure all tables targeted by frontend cascade deletions can handle the soft delete .update()

ALTER TABLE public.calls ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;
ALTER TABLE public.comments ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;
ALTER TABLE public.updates ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;
ALTER TABLE public.stages ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;
ALTER TABLE public.team_members ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;
ALTER TABLE public.message_reactions ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;
ALTER TABLE public.installments ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;
ALTER TABLE public.calendar_event_attendees ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Also apply the Batman Enforcer Trigger to these to prevent accidental hard deletes of sub-entities
CREATE TRIGGER enforce_soft_delete_calls BEFORE DELETE ON public.calls FOR EACH ROW EXECUTE FUNCTION prevent_hard_delete();
CREATE TRIGGER enforce_soft_delete_comments BEFORE DELETE ON public.comments FOR EACH ROW EXECUTE FUNCTION prevent_hard_delete();
CREATE TRIGGER enforce_soft_delete_updates BEFORE DELETE ON public.updates FOR EACH ROW EXECUTE FUNCTION prevent_hard_delete();
CREATE TRIGGER enforce_soft_delete_stages BEFORE DELETE ON public.stages FOR EACH ROW EXECUTE FUNCTION prevent_hard_delete();
CREATE TRIGGER enforce_soft_delete_team_members BEFORE DELETE ON public.team_members FOR EACH ROW EXECUTE FUNCTION prevent_hard_delete();
CREATE TRIGGER enforce_soft_delete_installments BEFORE DELETE ON public.installments FOR EACH ROW EXECUTE FUNCTION prevent_hard_delete();
-- Ignoring message_reactions and calendar_event_attendees triggers to allow some hard-deletes if truly needed for many-to-many joined rows, but column is there just in case.
