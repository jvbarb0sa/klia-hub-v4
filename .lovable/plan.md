# Blindagem do Portal Cliente — isolamento por cliente

## Diagnóstico confirmado

O que você está vendo **não é vazamento para cliente real**. A RLS em `projects` usa `can_access_client(auth.uid(), client_id)`, que bloqueia corretamente um cliente B de ver projeto do cliente A. O bug é arquitetural:

- Você está logado como `internal`. RLS libera tudo.
- O PortalSwitcher só troca a URL (`/internal/*` → `/client/*`) e um flag `activePortal` em `sessionStorage`. Não troca a role no banco, não filtra por cliente.
- O `useSupabaseData` faz `from('projects').select('*')` sem `.eq('client_id', ...)`. Resultado: o store recebe TODAS as obras, e o portal cliente renderiza todas misturadas.

Para um cliente real (sem role `internal`, com vínculo único em `client_users`), a RLS já garante isolamento. Mas o modelo atual é frágil: qualquer query nova esquecida de filtrar quebra a promessa, e o "modo Deus" no portal cliente cria risco de telas erradas vazarem em demos, prints, suporte etc.

## Princípio da blindagem

> Rota não é permissão. UI não é segurança. Switcher não é isolamento.
> Em `/client/*` o sistema **sempre** opera contra **um único `activeClientId`** — mesmo para internal. Sem cliente ativo, o portal não carrega nada.

Três camadas, todas obrigatórias:

```text
┌─────────────────────────────────────────────────────┐
│ 1. UI Guard      → /client/* exige activeClientId   │
│ 2. Data Layer    → todo store/hook filtra por ele   │
│ 3. Banco         → RPC valida vínculo no servidor   │
└─────────────────────────────────────────────────────┘
```

## Fase 1 — Hotfix (UI + Data Layer)

Resolve 95% do problema imediatamente, sem migração.

### 1.1 `AuthProvider` ganha `activeClientId`

- Novo estado `activeClientId: string | null`, persistido em `sessionStorage` (`active-client-id`).
- Novo setter `setActiveClientId(clientId)`.
- **Cliente real** (role `client`): no carregamento das roles, ler `client_users` do usuário. Se houver 1 vínculo → setar automaticamente. Se 0 → erro de acesso. Se >1 (raro) → exigir seleção.
- **Internal**: `activeClientId` começa `null`. Só é setado quando o usuário escolhe "visualizar como".
- Limpar no `signOut` e quando `activePortal` volta para `internal`.

### 1.2 `PortalSwitcher` exige escolha ao virar cliente

Quando internal clica em "Ir para Portal Cliente", abrir **Dialog** (não Drawer — regra do projeto) com lista de clientes (`useClients`). Ao confirmar:
1. `setActivePortal('client')`
2. `setActiveClientId(selectedId)`
3. `navigate('/client/projects')`

Cancelar = não troca de portal. Sem cliente escolhido nunca se entra no portal.

### 1.3 Guard global em `ClientLayout`

No topo do `ClientLayout`:
```ts
if (activePortal === 'client' && !activeClientId) {
  return <SelectClientGate />; // tela cheia, bloqueia tudo
}
```
`SelectClientGate` mostra "Selecione um cliente para visualizar" (só aparece para internal que entrou em `/client/*` direto pela URL ou perdeu o sessionStorage). Cliente real nunca cai aqui porque `activeClientId` foi populado no login.

### 1.4 Banner de simulação

Quando `activePortal === 'client'` E o usuário tem role `internal`, mostrar barra fina no topo do layout: `"Visualizando como [Nome do Cliente] — modo interno"` + botão "Sair da simulação". Visual sóbrio (sem gradiente), seguindo Anti-AI UI.

### 1.5 Data layer filtra por `activeClientId`

Único ponto de mudança real: `src/hooks/useSupabaseData.ts` e `src/stores/projectStore.ts`.

Criar helper `scopedSelect(table, query)`:
- Lê `activeClientId` do contexto.
- Se `activePortal === 'client'`: aplica filtro por `client_id` (direto ou via `project_id IN (...)` para tabelas filhas).
- Se `activePortal === 'internal'`: passa direto (comportamento atual).

Tabelas a escopar quando portal=client:

| Tabela        | Filtro                                                                 |
|---------------|------------------------------------------------------------------------|
| `clients`     | `.eq('id', activeClientId)`                                            |
| `projects`    | `.eq('client_id', activeClientId)`                                     |
| `stages`      | `.in('project_id', clientProjectIds)`                                  |
| `documents`   | `.in('project_id', clientProjectIds)`                                  |
| `installments`| `.in('project_id', clientProjectIds)`                                  |
| `payments`    | `.in('project_id', clientProjectIds)`                                  |
| `costs`       | `.in('project_id', clientProjectIds)` (já é internal-only, mas reforça)|
| `calls`       | `.in('project_id', clientProjectIds)`                                  |
| `approvals`   | `.in('project_id', clientProjectIds)`                                  |
| `project_photos` | `.in('project_id', clientProjectIds)`                               |

`clientProjectIds` derivado uma vez do fetch de projects.

### 1.6 Limpeza de cache ao trocar cliente

Ao mudar `activeClientId`, resetar `projectStore`/`checklistStore` e refazer fetch. Sem isso, dados do cliente anterior ficam visíveis por alguns ms.

## Fase 2 — Blindagem dura (banco)

A Fase 1 protege na prática, mas ainda depende do frontend lembrar de filtrar. A Fase 2 move a garantia para o banco. Recomendado fazer depois da Fase 1 estar estável.

### 2.1 Nova função de validação

```sql
CREATE FUNCTION public.assert_client_portal_access(_user_id uuid, _active_client_id text)
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _active_client_id IS NULL THEN
    RAISE EXCEPTION 'active_client_id is required for client portal access';
  END IF;
  -- Cliente real: tem que estar vinculado
  IF NOT public.has_role(_user_id, 'internal') THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.client_users
      WHERE user_id = _user_id AND client_id = _active_client_id
    ) THEN
      RAISE EXCEPTION 'access denied: user not linked to client';
    END IF;
  END IF;
  -- Internal: pode simular qualquer cliente
  RETURN true;
END $$;
```

### 2.2 RPCs específicas do portal

Substituir queries diretas do `/client/*` por RPCs que sempre exigem `_active_client_id`:

- `get_client_portal_projects(_active_client_id text)`
- `get_client_portal_documents(_active_client_id text)`
- `get_client_portal_stages(_active_client_id text)`
- `get_client_portal_approvals(_active_client_id text)`
- `get_client_portal_installments(_active_client_id text)`
- `get_client_portal_calls(_active_client_id text)`

Cada uma chama `assert_client_portal_access` no topo e retorna só rows com `client_id = _active_client_id` (ou ligadas a um projeto desse cliente).

Resultado: mesmo se o frontend esquecer um filtro, o banco recusa qualquer chamada do portal cliente sem `_active_client_id` ou para um cliente que o usuário não pode acessar.

### 2.3 Lint/regra

Adicionar comentário no topo de `useSupabaseData.ts` e regra de PR: **em código sob `/client/*`, proibido `supabase.from('projects'|'documents'|...)` direto.** Só RPCs do portal.

## Fase 3 — Testes de isolamento

Edge function de teste (ou script `tsx` rodado manualmente) que cria 2 usuários cliente fictícios e valida:

1. Cliente A logado → `get_client_portal_projects(A)` retorna só A; `(B)` → erro 403.
2. Cliente B logado → simétrico.
3. Internal sem `_active_client_id` → erro.
4. Internal com `_active_client_id = A` → só A.
5. `/internal/*` para internal → todos os clientes (comportamento atual preservado).

## Arquivos afetados

**Fase 1:**
- `src/components/AuthProvider.tsx` — `activeClientId` + carregamento de `client_users`.
- `src/components/PortalSwitcher.tsx` — dialog de seleção.
- `src/components/clients/SelectClientDialog.tsx` (novo).
- `src/layouts/ClientLayout.tsx` — guard + banner de simulação.
- `src/components/client/SelectClientGate.tsx` (novo).
- `src/components/client/SimulationBanner.tsx` (novo).
- `src/hooks/useSupabaseData.ts` — escopo por `activeClientId`.
- `src/stores/projectStore.ts` — reset ao trocar cliente.

**Fase 2 (migração):**
- Função `assert_client_portal_access`.
- 6 RPCs `get_client_portal_*`.
- Refator de páginas em `src/pages/client/` para usarem `supabase.rpc(...)`.

**Fase 3:**
- `supabase/functions/test-client-isolation/index.ts` (opcional, on-demand).

## Não-objetivos

- Mexer em `/internal/*` (continua "modo Deus" para internal — é o desejado).
- Trocar o modelo de roles ou RLS atual (continua válido, só ganha camada acima).
- Bloquear internal de acessar `/client/*` (a feature de "visualizar como" é útil — só vira segura).

## Recomendação

Fazer **Fase 1 agora** (resolve o que você acabou de ver e fecha o portão na prática) e **Fase 2 em sequência** (blindagem definitiva no banco). Posso ir direto na Fase 1 quando aprovar, ou já fazer Fase 1 + 2 num único ciclo se preferir blindagem completa de uma vez.
