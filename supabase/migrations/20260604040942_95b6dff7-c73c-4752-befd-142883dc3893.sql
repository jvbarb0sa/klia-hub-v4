
-- 1) installments: SELECT apenas para internos
DROP POLICY IF EXISTS "Users read accessible installments" ON public.installments;
CREATE POLICY "Internals read installments" ON public.installments
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'internal'::app_role));

-- 2) payments: SELECT apenas para internos
DROP POLICY IF EXISTS "Users read accessible payments" ON public.payments;
CREATE POLICY "Internals read payments" ON public.payments
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'internal'::app_role));

-- 3) realtime.messages: políticas escopadas
DROP POLICY IF EXISTS "Authenticated realtime read" ON realtime.messages;
DROP POLICY IF EXISTS "Authenticated realtime write" ON realtime.messages;

CREATE POLICY "Scoped realtime read" ON realtime.messages
  FOR SELECT TO authenticated
  USING (
    auth.uid() IS NOT NULL AND (
      public.has_role(auth.uid(), 'internal'::app_role)
      OR realtime.topic() = 'global-presence'
      OR realtime.topic() LIKE 'notif-' || (auth.uid())::text || '-%'
      OR EXISTS (
        SELECT 1 FROM public.conversation_members cm
        WHERE cm.user_id = auth.uid()
          AND (
            realtime.topic() = (cm.conversation_id)::text
            OR realtime.topic() = 'typing-' || (cm.conversation_id)::text
            OR realtime.topic() = 'reactions-' || (cm.conversation_id)::text
          )
      )
    )
  );

CREATE POLICY "Scoped realtime write" ON realtime.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() IS NOT NULL AND (
      public.has_role(auth.uid(), 'internal'::app_role)
      OR realtime.topic() = 'global-presence'
      OR realtime.topic() LIKE 'notif-' || (auth.uid())::text || '-%'
      OR EXISTS (
        SELECT 1 FROM public.conversation_members cm
        WHERE cm.user_id = auth.uid()
          AND (
            realtime.topic() = (cm.conversation_id)::text
            OR realtime.topic() = 'typing-' || (cm.conversation_id)::text
            OR realtime.topic() = 'reactions-' || (cm.conversation_id)::text
          )
      )
    )
  );

-- 4) ticket-attachments: exige projeto acessível ao usuário
DROP POLICY IF EXISTS "Users upload own ticket attachments" ON storage.objects;
CREATE POLICY "Users upload own ticket attachments" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'ticket-attachments'
    AND (auth.uid())::text = (storage.foldername(name))[1]
    AND (
      public.has_role(auth.uid(), 'internal'::app_role)
      OR EXISTS (SELECT 1 FROM public.accessible_project_ids(auth.uid()) LIMIT 1)
    )
  );

-- 5) search_path fixo + revoga execução pública
CREATE OR REPLACE FUNCTION public.handle_password_change_logout()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF (OLD.encrypted_password IS DISTINCT FROM NEW.encrypted_password) THEN
    NULL;
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.handle_password_change_logout() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user_profile() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.fn_audit_log() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.list_managed_users() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.notify_project_users(text, notification_type, notification_priority, text, text, text, uuid, app_role, jsonb) FROM PUBLIC, anon;
