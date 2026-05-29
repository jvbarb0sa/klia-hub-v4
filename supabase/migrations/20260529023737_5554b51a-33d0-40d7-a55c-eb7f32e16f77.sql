-- Phase 2: Client portal hardened read RPCs.
-- Every RPC first calls assert_client_portal_access(auth.uid(), _active_client_id)
-- which throws if: (a) no active_client_id is provided, or
-- (b) caller is not internal AND not linked to that client via client_users.
-- Then returns ONLY rows where project.client_id = _active_client_id.

-- 1) Projects
CREATE OR REPLACE FUNCTION public.get_client_portal_projects(_active_client_id text)
RETURNS SETOF public.projects
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.assert_client_portal_access(auth.uid(), _active_client_id);
  RETURN QUERY
    SELECT * FROM public.projects WHERE client_id = _active_client_id;
END;
$$;

-- 2) Stages
CREATE OR REPLACE FUNCTION public.get_client_portal_stages(_active_client_id text)
RETURNS SETOF public.stages
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.assert_client_portal_access(auth.uid(), _active_client_id);
  RETURN QUERY
    SELECT s.* FROM public.stages s
    JOIN public.projects p ON p.id = s.project_id
    WHERE p.client_id = _active_client_id
    ORDER BY s."order";
END;
$$;

-- 3) Documents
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
    WHERE p.client_id = _active_client_id;
END;
$$;

-- 4) Approvals
CREATE OR REPLACE FUNCTION public.get_client_portal_approvals(_active_client_id text)
RETURNS SETOF public.approvals
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.assert_client_portal_access(auth.uid(), _active_client_id);
  RETURN QUERY
    SELECT a.* FROM public.approvals a
    JOIN public.projects p ON p.id = a.project_id
    WHERE p.client_id = _active_client_id;
END;
$$;

-- 5) Installments
CREATE OR REPLACE FUNCTION public.get_client_portal_installments(_active_client_id text)
RETURNS SETOF public.installments
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.assert_client_portal_access(auth.uid(), _active_client_id);
  RETURN QUERY
    SELECT i.* FROM public.installments i
    JOIN public.projects p ON p.id = i.project_id
    WHERE p.client_id = _active_client_id;
END;
$$;

-- 6) Calls
CREATE OR REPLACE FUNCTION public.get_client_portal_calls(_active_client_id text)
RETURNS SETOF public.calls
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.assert_client_portal_access(auth.uid(), _active_client_id);
  RETURN QUERY
    SELECT c.* FROM public.calls c
    JOIN public.projects p ON p.id = c.project_id
    WHERE p.client_id = _active_client_id;
END;
$$;

-- 7) Updates (client-visible only)
CREATE OR REPLACE FUNCTION public.get_client_portal_updates(_active_client_id text)
RETURNS TABLE(id text, project_id text, title text, created_at timestamptz)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.assert_client_portal_access(auth.uid(), _active_client_id);
  RETURN QUERY
    SELECT u.id, u.project_id, u.title, u.created_at
    FROM public.updates u
    JOIN public.projects p ON p.id = u.project_id
    WHERE p.client_id = _active_client_id
      AND u.is_client_visible = true
    ORDER BY u.created_at DESC;
END;
$$;

-- 8) Payments (read-only summary)
CREATE OR REPLACE FUNCTION public.get_client_portal_payments(_active_client_id text)
RETURNS SETOF public.payments
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.assert_client_portal_access(auth.uid(), _active_client_id);
  RETURN QUERY
    SELECT pay.* FROM public.payments pay
    JOIN public.projects p ON p.id = pay.project_id
    WHERE p.client_id = _active_client_id;
END;
$$;

-- Grants: only authenticated callers; SECURITY DEFINER + assert handles the rest.
REVOKE ALL ON FUNCTION public.get_client_portal_projects(text)     FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_client_portal_stages(text)       FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_client_portal_documents(text)    FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_client_portal_approvals(text)    FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_client_portal_installments(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_client_portal_calls(text)        FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_client_portal_updates(text)      FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_client_portal_payments(text)     FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_client_portal_projects(text)     TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_client_portal_stages(text)       TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_client_portal_documents(text)    TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_client_portal_approvals(text)    TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_client_portal_installments(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_client_portal_calls(text)        TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_client_portal_updates(text)      TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_client_portal_payments(text)     TO authenticated;