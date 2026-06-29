-- Insert Batman Refactoring log into dev_logs table
INSERT INTO dev_logs (title, type, description, severity, status, author_id)
VALUES (
  'Refatoração Suprema: Diário de Produção e Padrão Visual (Modo Batman)',
  'feature',
  'Implementação do modo visual avançado no Diário de Produção (InternalDevLog) utilizando Framer Motion, separação de componentes isolados, remoção do botão de Novo Registro (sistema automatizado readonly) e padronização do Header interno. Remoção do ícone Sparkles (clichê) para Rocket/Terminal.',
  'low',
  'completed',
  (SELECT id FROM auth.users WHERE email = 'admin@kliahub.com' LIMIT 1)
)
ON CONFLICT DO NOTHING; -- Assuming there is no conflict resolution needed since it's just a log insertion, but there is no unique constraint on title.

-- Se não encontrar o admin (caso seja outro email local), faz um fallback buscando qualquer internal admin
DO $$
DECLARE
  v_admin_id UUID;
BEGIN
  -- Tenta pegar o primeiro user internal admin se não achou o admin@kliahub.com
  IF NOT EXISTS (SELECT 1 FROM dev_logs WHERE title = 'Refatoração Suprema: Diário de Produção e Padrão Visual (Modo Batman)') THEN
    SELECT id INTO v_admin_id FROM auth.users LIMIT 1;
    
    INSERT INTO dev_logs (title, type, description, severity, status, author_id)
    VALUES (
      'Refatoração Suprema: Diário de Produção e Padrão Visual (Modo Batman)',
      'feature',
      'Implementação do modo visual avançado no Diário de Produção (InternalDevLog) utilizando Framer Motion, separação de componentes isolados, remoção do botão de Novo Registro (sistema automatizado readonly) e padronização do Header interno. Remoção do ícone Sparkles (clichê) para Rocket/Terminal.',
      'low',
      'completed',
      v_admin_id
    );
  END IF;
END $$;
