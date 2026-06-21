-- Migration: Add Soft Delete to Documents
-- Goal: Prevent accidental hard deletions of NDA and contracts

-- 1. Add the deleted_at column
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- 2. Update the main read policy so lixeirados (deleted_at IS NOT NULL) stay invisible
DROP POLICY IF EXISTS "Users read accessible documents" ON public.documents;

CREATE POLICY "Users read accessible documents" ON public.documents
  FOR SELECT TO authenticated
  USING (
    project_id IN (SELECT public.accessible_project_ids(auth.uid()))
    AND deleted_at IS NULL
  );

-- We keep the existing "Internal users delete documents" as a backend fallback, 
-- but the UI will now perform an UPDATE setting deleted_at = NOW() instead of a real DELETE.

-- 3. Override the Client Portal RPC so it also filters out trashed documents
CREATE OR REPLACE FUNCTION public.get_client_portal_documents(_active_client_id text)
RETURNS SETOF public.documents
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.assert_client_portal_access(auth.uid(), _active_client_id);
  RETURN QUERY
    SELECT d.* FROM public.documents d
    JOIN public.projects p ON p.id = d.project_id
    WHERE p.client_id = _active_client_id
      AND d.deleted_at IS NULL;
END;
$$;
