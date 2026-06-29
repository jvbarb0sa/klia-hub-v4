-- Fase P0.4: Hardening de RLS - Onda 2 (Zero-Trust Financeiro e Anexos)

-- 1. Garantir RLS Enabled (Redundância Segura)
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.installments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- 2. Dropar as Policies Permissivas (USING true)
DROP POLICY IF EXISTS "Allow public read on comments" ON public.comments;
DROP POLICY IF EXISTS "Allow public read on documents" ON public.documents;
DROP POLICY IF EXISTS "Allow public read on calls" ON public.calls;
DROP POLICY IF EXISTS "Allow public read on costs" ON public.costs;
DROP POLICY IF EXISTS "Authenticated users can view installments" ON public.installments;
DROP POLICY IF EXISTS "Authenticated users can view payments" ON public.payments;

-- 3. Criar Policies Restritivas para Dados Compartilhados (Interno + Cliente Associado)

-- COMMENTS
CREATE POLICY "Users can view comments" ON public.comments FOR SELECT TO authenticated USING (
  public.has_role(auth.uid(), 'internal') OR
  EXISTS (
    SELECT 1 FROM public.updates u
    JOIN public.projects p ON p.id = u.project_id
    WHERE u.id = comments.update_id
    AND public.can_access_client(p.client_id)
  )
);

-- DOCUMENTS
CREATE POLICY "Users can view documents" ON public.documents FOR SELECT TO authenticated USING (
  public.has_role(auth.uid(), 'internal') OR
  EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = documents.project_id
    AND public.can_access_client(p.client_id)
  )
);

-- CALLS
CREATE POLICY "Users can view calls" ON public.calls FOR SELECT TO authenticated USING (
  public.has_role(auth.uid(), 'internal') OR
  EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = calls.project_id
    AND public.can_access_client(p.client_id)
  )
);

-- 4. Criar Policies Restritivas para Dados Estritamente Internos (Financeiro)

-- COSTS
CREATE POLICY "Internal users can view costs" ON public.costs FOR SELECT TO authenticated USING (
  public.has_role(auth.uid(), 'internal')
);

-- INSTALLMENTS
CREATE POLICY "Internal users can view installments" ON public.installments FOR SELECT TO authenticated USING (
  public.has_role(auth.uid(), 'internal')
);

-- PAYMENTS
CREATE POLICY "Internal users can view payments" ON public.payments FOR SELECT TO authenticated USING (
  public.has_role(auth.uid(), 'internal')
);
