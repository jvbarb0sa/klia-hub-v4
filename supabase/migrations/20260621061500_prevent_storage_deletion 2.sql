-- ==============================================================================
-- MIGRATION: Proteção de Armazenamento Contra Deleção (Imutabilidade Legal)
-- Data: 2026-06-21
-- Descrição: Revoga e barra a habilidade de usuários deletarem arquivos
--            fisicamente dos buckets críticos (company-assets e payment-proofs).
--            Garante retenção jurídica. A exclusão será estritamente Lógica
--            (Soft Delete via coluna "deleted_at" da tabela documents).
-- ==============================================================================

-- 1. Removendo políticas aditivas de exclusão conhecidas que possam expor o banco
DROP POLICY IF EXISTS "Internal users can delete payment proofs" ON storage.objects;

-- 2. Garantia Forte: Política RESTRICTIVE (Bloqueio Condicional Máximo)
-- O modificador "AS RESTRICTIVE" faz com que esta política atue como uma 
-- trava de segurança que tem precedência sobre qualquer política PERMISSIVE.
-- Se o arquivo pertencer a "company-assets" ou "payment-proofs", o usuário
-- (role authenticated) será terminantemente proibido de efetuar o comando DELETE.

CREATE POLICY "prevent_hard_deletion_on_critical_buckets" 
  ON storage.objects 
  AS RESTRICTIVE
  FOR DELETE
  TO authenticated
  USING (
    bucket_id NOT IN ('company-assets', 'payment-proofs')
  );
