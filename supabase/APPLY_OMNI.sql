-- ============================================================================
-- O.M.N.I. — APLICAÇÃO ÚNICA
--
-- Cole este arquivo INTEIRO no SQL Editor do Supabase e rode.
--   Dashboard → SQL Editor → New query → colar → Run
--
-- Projeto correto: uonwupumqgxpynwqgkgw  (o `supabase/.temp` local aponta para
-- OUTRO projeto — não use `supabase db push` sem re-linkar antes.)
--
-- É idempotente: rodar duas vezes não quebra nada.
-- Contém as duas migrations do O.M.N.I., na ordem:
--   1) 20260713200000_omni_command_center
--   2) 20260713210000_omni_shadow_mode_audit
-- ============================================================================

BEGIN;

-- ============================================================================
-- O.M.N.I. — Operational Matrix & Nexus Intelligence
-- Centro de comando restrito aos admins (internal_access_level = 'admin').
--
-- PRINCÍPIO: a segurança do O.M.N.I. NÃO é a rota secreta nem o cheat code —
-- isso é obscuridade, útil só contra curiosos. Quem protege é esta camada:
-- RLS em system_flags e triggers no banco. Um atacante com o bundle JS em mãos
-- e o token de um engenheiro não consegue ligar/desligar nada.
-- ============================================================================

-- ── 0. Dependência: is_admin() ──────────────────────────────────────────────
-- Esta migration inteira depende de `is_admin()`. Uma migration anterior deveria
-- tê-la criado, mas a verificação contra o banco de produção mostrou que ela NÃO
-- está lá (PGRST202, e ela não aparece nos tipos gerados) — provavelmente porque
-- aquela migration existe duplicada no repo (`...roles.sql` e `...roles 2.sql`,
-- cópia de conflito de sincronização de nuvem) e nunca rodou limpa.
--
-- Em vez de assumir, garantimos aqui. `CREATE OR REPLACE` é inofensivo se ela já
-- existir com a mesma assinatura, e salva a migration de quebrar no meio se não.
CREATE OR REPLACE FUNCTION public.is_admin(check_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = check_user_id
      AND role = 'internal'
      AND internal_access_level = 'admin'
  );
$$;

COMMENT ON FUNCTION public.is_admin(uuid) IS
  'True se o usuário é da equipe interna com nível admin. Base de todo o controle de acesso do O.M.N.I.';

REVOKE ALL ON FUNCTION public.is_admin(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated;

-- ── 1. Tabela de flags do sistema ───────────────────────────────────────────
-- Kill switches, maintenance mode e read-only vault vivem aqui. Mudar uma linha
-- desta tabela reconfigura o app inteiro em ~1s, sem deploy.

CREATE TABLE IF NOT EXISTS public.system_flags (
  key           text PRIMARY KEY,
  enabled       boolean NOT NULL DEFAULT false,
  -- 'kill_switch' = módulo do app · 'protocol' = DEFCON (maintenance/read-only)
  category      text NOT NULL DEFAULT 'kill_switch',
  label         text NOT NULL,
  description   text,
  -- payload livre (ex.: mensagem exibida na tela de manutenção)
  value         jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by    uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at    timestamptz NOT NULL DEFAULT now(),
  created_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT system_flags_category_check
    CHECK (category IN ('kill_switch', 'protocol'))
);

COMMENT ON TABLE public.system_flags IS
  'O.M.N.I. — kill switches e protocolos DEFCON. Leitura para todo autenticado (o app precisa saber o que está ligado); escrita só para admin.';

ALTER TABLE public.system_flags ENABLE ROW LEVEL SECURITY;

-- Todo mundo autenticado LÊ (o app precisa ocultar módulos desligados)...
DROP POLICY IF EXISTS "system_flags_select_authenticated" ON public.system_flags;
CREATE POLICY "system_flags_select_authenticated"
  ON public.system_flags FOR SELECT
  TO authenticated
  USING (true);

-- ...mas SÓ ADMIN escreve. Este é o cadeado real do centro de comando.
DROP POLICY IF EXISTS "system_flags_write_admin_only" ON public.system_flags;
CREATE POLICY "system_flags_write_admin_only"
  ON public.system_flags FOR ALL
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- ── 2. Leitura de flag sem depender de RLS (para uso dentro de triggers) ────

CREATE OR REPLACE FUNCTION public.is_flag_enabled(flag_key text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT enabled FROM public.system_flags WHERE key = flag_key),
    false
  );
$$;

COMMENT ON FUNCTION public.is_flag_enabled(text) IS
  'O.M.N.I. — lê uma flag ignorando RLS. Usada pelos triggers do Read-Only Vault.';

-- ── 3. READ-ONLY VAULT ──────────────────────────────────────────────────────
-- Congela o banco: ninguém escreve nada enquanto a flag estiver ligada.
-- Admins passam — senão vocês não conseguiriam DESLIGAR o cofre depois de ligá-lo
-- (esse é o bug clássico que tranca o dono do lado de fora).

CREATE OR REPLACE FUNCTION public.enforce_read_only_vault()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_flag_enabled('read_only_vault') AND NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'READ_ONLY_VAULT: o sistema está congelado pelo centro de comando. Nenhuma alteração é aceita no momento.'
      USING ERRCODE = 'insufficient_privilege',
            HINT = 'Um administrador precisa liberar o cofre.';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Aplica o gatilho às tabelas de negócio (dados que doem perder).
-- Deliberadamente FORA: audit_logs, notifications, messages, presença e afins —
-- congelar a auditoria destruiria o rastro justamente durante um incidente.
DO $$
DECLARE
  t text;
  vault_tables text[] := ARRAY[
    'projects', 'costs', 'payments', 'installments', 'approvals', 'documents',
    'stages', 'updates', 'tickets', 'clients', 'client_users', 'team_members',
    'purchase_orders', 'purchase_items', 'board_materials', 'project_boards',
    'inventory_logs', 'comments', 'checklist_items', 'calls', 'project_photos',
    'calendar_events', 'user_roles', 'profiles'
  ];
BEGIN
  FOREACH t IN ARRAY vault_tables LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = t
    ) THEN
      EXECUTE format('DROP TRIGGER IF EXISTS trg_read_only_vault ON public.%I;', t);
      EXECUTE format(
        'CREATE TRIGGER trg_read_only_vault
           BEFORE INSERT OR UPDATE OR DELETE ON public.%I
           FOR EACH ROW EXECUTE FUNCTION public.enforce_read_only_vault();', t
      );
    END IF;
  END LOOP;
END $$;

-- ── 4. Auditoria própria do O.M.N.I. ────────────────────────────────────────
-- Toda entrada no centro de comando e toda alteração de flag deixa rastro.
-- Sem esta trilha, um admin poderia derrubar o sistema e negar depois.

CREATE OR REPLACE FUNCTION public.log_system_flag_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.audit_logs (user_id, action, table_name, record_id, old_value, new_value)
  VALUES (
    COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid),
    CASE
      WHEN TG_OP = 'INSERT' THEN 'omni.flag_created'
      WHEN TG_OP = 'DELETE' THEN 'omni.flag_deleted'
      WHEN COALESCE(NEW.enabled, false) IS DISTINCT FROM COALESCE(OLD.enabled, false)
        THEN CASE WHEN NEW.enabled THEN 'omni.flag_enabled' ELSE 'omni.flag_disabled' END
      ELSE 'omni.flag_updated'
    END,
    'system_flags',
    COALESCE(NEW.key, OLD.key),
    CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE to_jsonb(OLD) END,
    CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) END
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_log_system_flag_change ON public.system_flags;
CREATE TRIGGER trg_log_system_flag_change
  AFTER INSERT OR UPDATE OR DELETE ON public.system_flags
  FOR EACH ROW EXECUTE FUNCTION public.log_system_flag_change();

-- Registra acesso ao centro de comando. Chamada pelo front ao abrir o O.M.N.I.;
-- só um admin real consegue gravar (a própria função checa).
CREATE OR REPLACE FUNCTION public.log_omni_access(context jsonb DEFAULT '{}'::jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Acesso negado.' USING ERRCODE = 'insufficient_privilege';
  END IF;

  INSERT INTO public.audit_logs (user_id, action, table_name, record_id, new_value)
  VALUES (auth.uid(), 'omni.access', 'system_flags', 'omni_hq', context);
END;
$$;

REVOKE ALL ON FUNCTION public.log_omni_access(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.log_omni_access(jsonb) TO authenticated;

-- ── 5. Timestamp automático ─────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.touch_system_flag()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  NEW.updated_by := auth.uid();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_touch_system_flag ON public.system_flags;
CREATE TRIGGER trg_touch_system_flag
  BEFORE UPDATE ON public.system_flags
  FOR EACH ROW EXECUTE FUNCTION public.touch_system_flag();

-- ── 6. Realtime: uma flag mudou → todo browser aberto reage em ~1s ──────────

ALTER TABLE public.system_flags REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = 'system_flags'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.system_flags;
    END IF;
  END IF;
END $$;

-- ── 7. Estado inicial: tudo LIGADO, nada congelado ──────────────────────────
-- Semântica dos kill switches: `enabled = true` significa "módulo no ar".
-- Desligar a flag esconde o módulo. Protocolos são o inverso: ligar = agir.

INSERT INTO public.system_flags (key, enabled, category, label, description) VALUES
  ('module.materials',  true, 'kill_switch', 'Materiais',            'Módulo de materiais e suprimentos no portal interno.'),
  ('module.purchases',  true, 'kill_switch', 'Compras',              'Ordens de compra.'),
  ('module.estoque',    true, 'kill_switch', 'Estoque',              'Controle de estoque e inventário.'),
  ('module.importar',   true, 'kill_switch', 'Importar proposta',    'Importação de propostas.'),
  ('module.chat',       true, 'kill_switch', 'Chat',                 'Chat interno da equipe.'),
  ('module.analytics',  true, 'kill_switch', 'Análises',             'Painel de análises.'),
  ('module.signals',    true, 'kill_switch', 'Sinais',               'Sinais operacionais.'),
  ('module.agenda',     true, 'kill_switch', 'Agenda',               'Agenda e calendário.'),
  ('module.dev_log',    true, 'kill_switch', 'Diário de Produção',   'Dev log interno.'),
  ('client.financials', true, 'kill_switch', 'Financeiro do cliente','Valores e faturas no portal do cliente. Desligue para ocultar preços de TODOS os clientes de imediato.'),
  ('client.documents',  true, 'kill_switch', 'Documentos do cliente','Aba de documentos no portal do cliente.'),
  ('maintenance_mode',  false, 'protocol',   'Modo Manutenção',      'Derruba a plataforma para todos que não são admin e exibe a tela de manutenção.'),
  ('read_only_vault',   false, 'protocol',   'Cofre Somente-Leitura','Congela o banco: ninguém além de admin cria, edita ou apaga nada.')
ON CONFLICT (key) DO NOTHING;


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

COMMIT;
