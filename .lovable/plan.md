## Refino editorial — `/internal/profile` (Minha conta)

Modo: **subtração mínima**. Mantém 5 abas, mantém SectionCards, mantém fluxos. Só remove ruído anti-IA e colapsa o bloco Empresa em linha densa.

### Escopo
- `src/pages/internal/InternalProfile.tsx` (header + tabs + aba Conta + aba Preferências)
- `src/components/profile/ProfileAccountTab.tsx` (avatar + bloco empresa)
- `src/components/profile/ProfilePreferencesTab.tsx` (notificações + tiles de tema)
- `src/components/profile/ProfileSecurityTab.tsx` (pill "Dispositivo atual" + controles disabled)

Nada de mover rotas, criar componente novo, mexer em lógica de auth/upload.

### Mudanças tela a tela

**1. Header + tabs (InternalProfile.tsx)**
- H1 24/700 → **20/600**, `mb-24` → `mb-5`. Sem subtítulo (não precisa).
- Tabs: `px-5 py-3 border-b-[2.5px] text-primary font-semibold` → `px-3 h-9 text-[13px] border-b text-foreground font-medium` no ativo; inativo `text-muted-foreground border-b-transparent`. Ícone `text-muted-foreground` sempre (sem tingir de primary).
- Badge "Admin" da aba Compliance: remove (escopo já é admin pelo nome).

**2. Aba Conta — Foto de perfil (ProfileAccountTab.tsx)**
- Remove o botão "Alterar foto" lateral (redundante com avatar clicável). Mantém só o avatar 72px com overlay hover de câmera.
- Descrição de upload colapsa em 1 linha: "JPG ou PNG · máx. 1MB · 250×250px".

**3. Aba Conta — Empresa (ProfileAccountTab.tsx + InternalProfile.tsx)**
- Substitui o SectionCard "Informações da empresa" por **faixa densa read-only** no rodapé da aba:
  ```
  ┌─[KL logo 24px]  KL Engenharia Elétrica LTDA · 56.104.172/0001-60 · contato@klengenharia.com.br ─────┐
  ```
  Uma linha, `text-[12px] text-muted-foreground`, divisor sutil acima. Sem botão "Alterar logo" inline.
- Move o upload de logo para a aba **Integrações** (já é config global de organização) — adiciona linha "Logo da empresa" lá com mesmo handler. Se o usuário preferir manter na aba Conta sem upload, o upload some completamente (a refazer na etapa de aprovação se for o caso).
- Remove o botão "Editar informações" da empresa (já estava `disabled`).

**4. Aba Preferências — Notificações (ProfilePreferencesTab.tsx)**
- Remove a linha **SMS** (disabled + badge "Em breve" é ruído puro). Reentra quando existir.
- Linhas Push e E-mail ficam.

**5. Aba Preferências — Aparência (ProfilePreferencesTab.tsx)**
- Substitui os 3 tiles `border-2 border-primary bg-primary/5` por **segmented control** sóbrio:
  ```
  [ ☀ Claro · 🌙 Escuro · 🖥 Sistema ]
  ```
  `inline-flex border border-border rounded-[6px] bg-card p-0.5 h-9`. Ativo: `bg-muted text-foreground`. Sem cor primary, sem padding decorativo.

**6. Aba Preferências — botão "Salvar"**
- Mantém (o usuário pediu mínimo). Apenas alinha estilo: `variant="outline" size="sm"`.

**7. Aba Segurança (ProfileSecurityTab.tsx)**
- Remove as linhas **"Alterar E-mail"** e **"Habilitar 2FA"** (ambas `disabled`, são fantasmas). Sobra só **Senha** no card Acesso. Volta quando funcionar.
- Tabela Dispositivos: cabeçalhos `uppercase tracking-wider` → `text-[11px] font-medium normal-case text-muted-foreground`.
- Pílula "Dispositivo atual" (`bg-status-success/10 text-status-success`) → dot 6px emerald + texto `text-[12px] text-foreground`. Sessão inativa: só `text-[12px] text-muted-foreground` (sem pill).

### Detalhes técnicos
- Nenhum arquivo novo. Nenhum hook novo.
- `ClientProfile.tsx` (portal cliente) reusa `ProfileAccountTab` e `ProfilePreferencesTab` — as mudanças se propagam, o que é desejado (mesma linguagem visual). Conferir que `companyData` mockado da `ProfileAccountTab` ainda renderiza no portal cliente (fica como faixa read-only com dados do cliente — aceitável no escopo desta task).
- Imports a limpar em `ProfileAccountTab` (`Pencil` se botão sair), `ProfilePreferencesTab` (`Smartphone` se SMS sair), `ProfileSecurityTab` (`Mail`, `Shield` se aquelas linhas saírem).
- DS v3: zero `bg-primary/*`, zero pills coloridas, zero `border-b-[2.5px]`, zero `border-2 border-primary`. Border-radius 6px. `text-mono-data` mantido para CNPJ/email do header.

### Não-objetivos
- Não reorganizar abas (manter Compliance e Integrações onde estão).
- Não tocar em `ActivityHistoryDialog`, `ProfileEditDrawer`, `AuditTab`, `IntegrationsTab` (fora do escopo "ruído mínimo").
- Não trocar `SectionCard` por seção plana (densidade fica para refino futuro).
- Não mexer em mobile (rota é interna, viewport atual desktop).

### Veto Anti-IA aplicado
Pílulas coloridas removidas · tiles primary removidos · CTA duplicado removido · controles fantasmas removidos · header desinflado · tabs sóbrias.
