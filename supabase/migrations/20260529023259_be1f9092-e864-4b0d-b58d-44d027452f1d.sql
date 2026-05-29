-- Defense-in-depth function: validates that the caller is allowed to operate
-- in the Client Portal scoped to a given active client.
-- Raises an exception when:
--   - _active_client_id is NULL
--   - the caller is NOT internal AND has no link to that client in client_users
-- Internal users may "simulate" any client, but MUST always pass an _active_client_id.
CREATE OR REPLACE FUNCTION public.assert_client_portal_access(_user_id uuid, _active_client_id text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _active_client_id IS NULL OR length(_active_client_id) = 0 THEN
    RAISE EXCEPTION 'active_client_id is required for client portal access';
  END IF;

  IF NOT public.has_role(_user_id, 'internal'::app_role) THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.client_users
      WHERE user_id = _user_id AND client_id = _active_client_id
    ) THEN
      RAISE EXCEPTION 'access denied: user not linked to client %', _active_client_id;
    END IF;
  END IF;

  RETURN true;
END
$$;

GRANT EXECUTE ON FUNCTION public.assert_client_portal_access(uuid, text) TO authenticated;