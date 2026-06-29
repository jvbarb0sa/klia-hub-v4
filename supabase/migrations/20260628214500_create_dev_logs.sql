-- Migration: Criação do Diário de Produção (Dev Logs)

CREATE TABLE IF NOT EXISTS public.dev_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    date DATE NOT NULL,
    author TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    changes JSONB,
    category TEXT CHECK (category IN ('feature', 'bugfix', 'security', 'refactor', 'other')) NOT NULL
);

-- Habilitar RLS
ALTER TABLE public.dev_logs ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS: Apenas usuários internos
CREATE POLICY "Internal users can view dev logs"
    ON public.dev_logs FOR SELECT
    TO authenticated
    USING (public.has_role(auth.uid(), 'internal'));

CREATE POLICY "Internal users can insert dev logs"
    ON public.dev_logs FOR INSERT
    TO authenticated
    WITH CHECK (public.has_role(auth.uid(), 'internal'));

CREATE POLICY "Internal users can update dev logs"
    ON public.dev_logs FOR UPDATE
    TO authenticated
    USING (public.has_role(auth.uid(), 'internal'))
    WITH CHECK (public.has_role(auth.uid(), 'internal'));

CREATE POLICY "Internal users can delete dev logs"
    ON public.dev_logs FOR DELETE
    TO authenticated
    USING (public.has_role(auth.uid(), 'internal'));
