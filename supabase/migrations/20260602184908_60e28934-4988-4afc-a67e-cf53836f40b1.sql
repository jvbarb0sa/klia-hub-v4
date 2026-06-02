
-- ============================================================
-- FIX 1 (CRITICAL): Remove permissive policies em messages que
-- permitem qualquer authenticated ler/escrever em qualquer
-- conversa, anulando as policies de membership.
-- ============================================================
DROP POLICY IF EXISTS "Authenticated realtime read" ON public.messages;
DROP POLICY IF EXISTS "Authenticated realtime write" ON public.messages;

-- ============================================================
-- FIX 2: Revogar EXECUTE de funções SECURITY DEFINER que NÃO
-- devem ser chamadas diretamente por usuários logados.
-- (triggers + helpers internos chamados só pelo banco)
-- ============================================================

REVOKE EXECUTE ON FUNCTION public.fn_audit_log() FROM PUBLIC, authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user_profile() FROM PUBLIC, authenticated, anon;

REVOKE EXECUTE ON FUNCTION public.notify_project_users(text, notification_type, notification_priority, text, text, text, uuid, app_role, jsonb) FROM PUBLIC, authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.assert_client_portal_access(uuid, text) FROM PUBLIC, authenticated, anon;

REVOKE EXECUTE ON FUNCTION public.trg_notify_approval_requested() FROM PUBLIC, authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.trg_notify_approval_responded() FROM PUBLIC, authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.trg_notify_cost_created() FROM PUBLIC, authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.trg_notify_new_message() FROM PUBLIC, authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.trg_notify_project_status() FROM PUBLIC, authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.trg_notify_stage_status() FROM PUBLIC, authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.trg_notify_event_attendee() FROM PUBLIC, authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.trg_notify_mention() FROM PUBLIC, authenticated, anon;
REVOKE EXECUTE ON FUNCTION public.trg_notify_social_creative_waiting_approval() FROM PUBLIC, authenticated, anon;
