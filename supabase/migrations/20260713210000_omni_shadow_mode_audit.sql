-- ============================================================================
-- O.M.N.I. Fase 2 — Shadow Mode auditado
--
-- CONTEXTO: a simulação de cliente ("MODO DEUS") já existia e funcionava, mas
-- era SILENCIOSA. Um admin podia abrir o portal de qualquer cliente, ler contratos,
-- faturas e documentos, e não sobrava nenhum registro disso em lugar nenhum.
--
-- Para uma empresa que publica política de LGPD, isso é um problema: o titular
-- tem direito de saber quem acessou os dados dele. Esta migration fecha o buraco.
--
-- O registro é feito por SECURITY DEFINER: o `user_id` é carimbado pelo Postgres
-- com `auth.uid()`, não vem do front. Um admin não consegue forjar o rastro de
-- outro nem se adulterar o bundle.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.log_simulation_access(
  target_client_id uuid,
  event text DEFAULT 'enter'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF event NOT IN ('enter', 'exit') THEN
    RAISE EXCEPTION 'event deve ser enter ou exit';
  END IF;

  -- Só faz sentido para a equipe interna: cliente vendo o próprio portal não é
  -- simulação, é uso normal, e poluiria a trilha.
  --
  -- Consulta direta em vez de `has_role(...)`: aquela função exige o enum
  -- `public.app_role`, e uma migration que depende de tipo alheio quebra inteira
  -- se o tipo não estiver lá. Aqui não há do que depender.
  IF NOT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role::text = 'internal'
  ) THEN
    RETURN;
  END IF;

  INSERT INTO public.audit_logs (user_id, action, table_name, record_id, new_value)
  VALUES (
    auth.uid(),
    CASE WHEN event = 'enter' THEN 'simulation.enter' ELSE 'simulation.exit' END,
    'clients',
    target_client_id::text,
    jsonb_build_object(
      'client_id', target_client_id,
      'at', now()
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.log_simulation_access(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.log_simulation_access(uuid, text) TO authenticated;

COMMENT ON FUNCTION public.log_simulation_access(uuid, text) IS
  'O.M.N.I. — registra entrada/saída de um interno na visão de um cliente (MODO DEUS). Carimba auth.uid() no servidor: o front não escolhe quem é o autor.';
