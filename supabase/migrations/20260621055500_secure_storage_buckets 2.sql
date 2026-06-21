-- ==============================================================================
-- MIGRATION: Bloqueio de Buckets Públicos de Documentos e Comprovantes
-- Data: 2026-06-21
-- Descrição: Converte os buckets 'company-assets' e 'payment-proofs' 
--            para privados. Assim, as Signed URLs criadas no front-end 
--            passarão a ser a única forma de ler os arquivos.
-- ==============================================================================

-- 1. Desabilita o acesso público a nível de configuração de bucket.
-- A partir desse momento, as antigas URLs de 'getPublicUrl()' 
-- do Supabase falharão imediatamente com erro 403 / 400.
UPDATE storage.buckets
SET public = false
WHERE id IN ('company-assets', 'payment-proofs');

-- 2. Assegure que as políticas da tabela 'storage.objects' permitam
-- SELECT, INSERT, UPDATE, DELETE apenas para usuários do Auth.
-- Se já existem, elas farão efeito automaticamente para as Signed URLs (se configuradas para respeitar RLS)
-- ou o download funcionará mediante o hash gerado pelo servidor em chamadas createSignedUrl().
