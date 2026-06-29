-- 1. Criação/Atualização da Função de Acesso de Segurança (Opção B)
CREATE OR REPLACE FUNCTION public.can_access_client(_client_id text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.has_role(auth.uid(), 'internal')
    OR EXISTS (
      SELECT 1 FROM public.client_users
      WHERE user_id = auth.uid() AND client_id = _client_id
    )
$$;

-- Revogar acesso público e garantir execução só para autenticados
REVOKE EXECUTE ON FUNCTION public.can_access_client(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_access_client(text) TO authenticated;


-- 2. Garantir RLS Ativo
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.updates ENABLE ROW LEVEL SECURITY;


-- 3. Limpeza Total de Policies Antigas e Novas (Idempotência)

-- Clients
DROP POLICY IF EXISTS "Allow public read on clients" ON public.clients;
DROP POLICY IF EXISTS "Authenticated read on clients" ON public.clients;
DROP POLICY IF EXISTS "Users read accessible clients" ON public.clients;
DROP POLICY IF EXISTS "Users can read accessible clients" ON public.clients;
DROP POLICY IF EXISTS "Internal users can read all clients" ON public.clients;
DROP POLICY IF EXISTS "Client users can read their linked clients" ON public.clients;

-- Projects
DROP POLICY IF EXISTS "Allow public read on projects" ON public.projects;
DROP POLICY IF EXISTS "Authenticated read on projects" ON public.projects;
DROP POLICY IF EXISTS "Users read accessible projects" ON public.projects;
DROP POLICY IF EXISTS "Users can read accessible projects" ON public.projects;
DROP POLICY IF EXISTS "Internal users can read all projects" ON public.projects;
DROP POLICY IF EXISTS "Client users can read their linked projects" ON public.projects;

-- Updates
DROP POLICY IF EXISTS "Allow public read on updates" ON public.updates;
DROP POLICY IF EXISTS "Authenticated read on updates" ON public.updates;
DROP POLICY IF EXISTS "Users read accessible updates" ON public.updates;
DROP POLICY IF EXISTS "Users can read accessible updates" ON public.updates;
DROP POLICY IF EXISTS "Internal users can read all updates" ON public.updates;
DROP POLICY IF EXISTS "Client users can read visible updates from their projects" ON public.updates;


-- 4. Novas Policies Restritivas

-- Clients
CREATE POLICY "Users can read accessible clients"
ON public.clients
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'internal')
  OR public.can_access_client(clients.id)
);

-- Projects
CREATE POLICY "Users can read accessible projects"
ON public.projects
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'internal')
  OR public.can_access_client(projects.client_id)
);

-- Updates
CREATE POLICY "Users can read accessible updates"
ON public.updates
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'internal')
  OR (
    updates.is_client_visible = true
    AND EXISTS (
      SELECT 1
      FROM public.projects p
      WHERE p.id = updates.project_id
        AND public.can_access_client(p.client_id)
    )
  )
);
