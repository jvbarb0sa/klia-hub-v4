-- Criação do Enum de Access Level para controles granulares da Equipe Interna
CREATE TYPE public.internal_access_level AS ENUM ('admin', 'engineer', 'viewer');

-- Adicionando a coluna à tabela de Roles mestra
ALTER TABLE public.user_roles 
ADD COLUMN IF NOT EXISTS internal_access_level public.internal_access_level;

-- Setando todos os usuários internos atuais como 'admin' preventivamente para evitar a quebra do SaaS hoje
UPDATE public.user_roles 
SET internal_access_level = 'admin' 
WHERE role = 'internal' AND internal_access_level IS NULL;

-- Função Helper para uso limpo no RLS
CREATE OR REPLACE FUNCTION public.is_admin(check_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.user_roles 
        WHERE user_id = check_user_id 
          AND role = 'internal' 
          AND internal_access_level = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Exemplo Prático: Restringindo deleção de custos (que já tinha RLS) 
-- apenas para quem for Admin. (Assumindo que costs já possua políticas, adicionamos um check superior)
DROP POLICY IF EXISTS "Admins can delete costs" ON public.costs;
CREATE POLICY "Admins can delete costs" ON public.costs
FOR DELETE TO authenticated USING ( public.is_admin(auth.uid()) );

-- Engenheiros ainda podem ler custos (ou não, dependendo da necessidade, manteremos a política original de leitura, mas bloquearemos Deleção para engenheiros).
