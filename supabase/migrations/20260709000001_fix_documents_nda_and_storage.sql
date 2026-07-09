-- Migration: Correção de Bypass de NDA e IDOR no Storage (Zero-Trust)

-- 1) Tabela documents: Restaurar verificação de soft-delete e obrigatoriedade de NDA para clientes
DROP POLICY IF EXISTS "Users can view documents" ON public.documents;
DROP POLICY IF EXISTS "Users read accessible documents" ON public.documents;

CREATE POLICY "Users can view documents" ON public.documents FOR SELECT TO authenticated USING (
  deleted_at IS NULL AND (
    public.has_role(auth.uid(), 'internal') OR
    (
      EXISTS (
        SELECT 1 FROM public.projects p
        WHERE p.id = documents.project_id
        AND public.can_access_client(p.client_id)
      )
      AND COALESCE((SELECT nda_signed FROM public.profiles WHERE id = auth.uid()), false) = true
    )
  )
);

-- 2) Bucket company-assets: Fechar brecha de IDOR restringindo leitura pelo project_id e validando NDA
DROP POLICY IF EXISTS "Authenticated can list company assets" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated can read company assets" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can read company assets" ON storage.objects;

CREATE POLICY "Authenticated can read company assets" ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'company-assets' AND (
    public.has_role(auth.uid(), 'internal')
    OR (storage.foldername(name))[1] = 'logos'
    OR (
      EXISTS (
        SELECT 1 FROM public.projects p
        WHERE p.id::text = (storage.foldername(name))[1]
        AND public.can_access_client(p.client_id)
      )
      AND COALESCE((SELECT nda_signed FROM public.profiles WHERE id = auth.uid()), false) = true
    )
  )
);
