-- Migration: Correção de Vazamento de Comentários Internos (Zero-Trust)

-- 1) Dropar policy atual de leitura de comentários
DROP POLICY IF EXISTS "Users can view comments" ON public.comments;
DROP POLICY IF EXISTS "Users read accessible comments" ON public.comments;

-- 2) Recriar policy exigindo is_client_visible = true para clientes
CREATE POLICY "Users can view comments" ON public.comments FOR SELECT TO authenticated USING (
  public.has_role(auth.uid(), 'internal') OR
  EXISTS (
    SELECT 1 FROM public.updates u
    JOIN public.projects p ON p.id = u.project_id
    WHERE u.id = comments.update_id
    AND public.can_access_client(p.client_id)
    AND u.is_client_visible = true
  )
);
