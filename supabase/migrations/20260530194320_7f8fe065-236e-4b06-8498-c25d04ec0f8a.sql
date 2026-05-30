
-- 1) Fix messages RLS bypass
DROP POLICY IF EXISTS "Authenticated realtime read" ON public.messages;
DROP POLICY IF EXISTS "Authenticated realtime write" ON public.messages;

-- 2) Revoke EXECUTE from anon on SECURITY DEFINER functions that should not be callable anonymously
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.is_conversation_member(uuid, uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.can_access_client(uuid, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.accessible_project_ids(uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.assert_client_portal_access(uuid, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_client_portal_projects(text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_client_portal_documents(text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_client_portal_approvals(text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_client_portal_installments(text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_client_portal_calls(text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_client_portal_payments(text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_client_portal_stages(text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_client_portal_updates(text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_user_calendar(uuid, timestamptz, timestamptz) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.list_managed_users() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.has_social_hub_access(uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.notify_project_users(text, notification_type, notification_priority, text, text, text, uuid, app_role, jsonb) FROM anon, public;

GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_conversation_member(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_client(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accessible_project_ids(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.assert_client_portal_access(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_client_portal_projects(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_client_portal_documents(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_client_portal_approvals(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_client_portal_installments(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_client_portal_calls(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_client_portal_payments(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_client_portal_stages(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_client_portal_updates(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_calendar(uuid, timestamptz, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_managed_users() TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_social_hub_access(uuid) TO authenticated;
