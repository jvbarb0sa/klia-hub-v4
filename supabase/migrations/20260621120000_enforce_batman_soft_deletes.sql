-- Migration: Enforce Batman Mode Soft Deletes
-- Goal: Blanket ban on hard deletes for critical business entities

-- 1. Add deleted_at columns
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;
ALTER TABLE public.checklist_items ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;
ALTER TABLE public.costs ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;
ALTER TABLE public.purchase_orders ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- 2. Create the Enforcer Function
CREATE OR REPLACE FUNCTION prevent_hard_delete()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION '⛔ HARD DELETES BLOCKED (Batman Mode): This table is mission-critical. You must perform an UPDATE setting deleted_at = NOW() instead of a DELETE.';
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- 3. Attach Triggers to Critical Tables
DROP TRIGGER IF EXISTS enforce_soft_delete_projects ON public.projects;
CREATE TRIGGER enforce_soft_delete_projects
BEFORE DELETE ON public.projects
FOR EACH ROW EXECUTE FUNCTION prevent_hard_delete();

DROP TRIGGER IF EXISTS enforce_soft_delete_clients ON public.clients;
CREATE TRIGGER enforce_soft_delete_clients
BEFORE DELETE ON public.clients
FOR EACH ROW EXECUTE FUNCTION prevent_hard_delete();

DROP TRIGGER IF EXISTS enforce_soft_delete_checklist_items ON public.checklist_items;
CREATE TRIGGER enforce_soft_delete_checklist_items
BEFORE DELETE ON public.checklist_items
FOR EACH ROW EXECUTE FUNCTION prevent_hard_delete();

DROP TRIGGER IF EXISTS enforce_soft_delete_costs ON public.costs;
CREATE TRIGGER enforce_soft_delete_costs
BEFORE DELETE ON public.costs
FOR EACH ROW EXECUTE FUNCTION prevent_hard_delete();

DROP TRIGGER IF EXISTS enforce_soft_delete_purchase_orders ON public.purchase_orders;
CREATE TRIGGER enforce_soft_delete_purchase_orders
BEFORE DELETE ON public.purchase_orders
FOR EACH ROW EXECUTE FUNCTION prevent_hard_delete();

-- 4. Create an Index on deleted_at for Performance (since we will filter by it constantly)
CREATE INDEX IF NOT EXISTS idx_projects_deleted_at ON public.projects(deleted_at);
CREATE INDEX IF NOT EXISTS idx_clients_deleted_at ON public.clients(deleted_at);
CREATE INDEX IF NOT EXISTS idx_checklist_items_deleted_at ON public.checklist_items(deleted_at);
CREATE INDEX IF NOT EXISTS idx_costs_deleted_at ON public.costs(deleted_at);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_deleted_at ON public.purchase_orders(deleted_at);

-- Note: Developers must update UI queries to include `.is('deleted_at', null)`
