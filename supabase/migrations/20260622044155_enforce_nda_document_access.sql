-- Migration: Enforce NDA on Document Read Access

-- 1. Atualiza a policy de RLS direta para requerer NDA ativo para usuários não-internos
DROP POLICY IF EXISTS "Users read accessible documents" ON public.documents;

CREATE POLICY "Users read accessible documents" ON public.documents
  FOR SELECT TO authenticated
  USING (
    project_id IN (SELECT public.accessible_project_ids(auth.uid()))
    AND deleted_at IS NULL
    AND (
      public.has_role(auth.uid(), 'internal') 
      OR COALESCE((SELECT nda_signed FROM public.profiles WHERE id = auth.uid()), false) = true
    )
  );

-- 2. Atualiza a função RPC do portal para falhar ativamente caso não exista NDA assinado
CREATE OR REPLACE FUNCTION public.get_client_portal_documents(_active_client_id text)
RETURNS SETOF public.documents
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Verifica permissão básica ao portal e cliente
  PERFORM public.assert_client_portal_access(auth.uid(), _active_client_id);
  
  -- Verifica status do NDA para usuários clientes
  IF NOT public.has_role(auth.uid(), 'internal') THEN
    IF NOT COALESCE((SELECT nda_signed FROM public.profiles WHERE id = auth.uid()), false) THEN
      RAISE EXCEPTION 'access denied: nda not signed';
    END IF;
  END IF;

  RETURN QUERY
    SELECT d.* FROM public.documents d
    JOIN public.projects p ON p.id = d.project_id
    WHERE p.client_id = _active_client_id
      AND d.deleted_at IS NULL;
END;
$$;
