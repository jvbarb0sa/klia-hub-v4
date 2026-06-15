# KLIA Hub - KL Control V3 Enterprise

![React](https://img.shields.io/badge/React-18-blue?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-38B2AC?logo=tailwind-css&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Backend-3ECF8E?logo=supabase&logoColor=white)

O **KLIA Hub (KL Control v3)** é a plataforma operacional de altíssima densidade de dados e gerenciamento corporativo. Projetado com a filosofia de interface *Anti-AI* (focado estritamente na produtividade industrial e operacional, em oposição a interfaces limpas ou minimalistas irreais), o sistema atua como o cérebro das operações de suprimentos, logística de estoque, custos e progresso de obra.

---

## 🏭 Principais Módulos

- **Gestão de Suprimentos (Supply Chain)**
  - **Materiais:** Catálogo mestre dos componentes com rastreabilidade total.
  - **Estoque & Ciclo de Vida:** Ledger Físico de movimentação, garantindo visibilidade precisa de almoxarifado em 100vh.
  - **Compras Consolidadas:** Consolidação de múltiplas necessidades para emissão inteligente de SCs.
  - **Importar Proposta:** Pipeline autônomo (via planilhas KL `.xlsx`) que automatiza a entrada de componentes, subitens e valores no sistema sem intervenção manual.
- **Gestão de Projetos e Equipes**
  - **Projetos:** Visão densa com orçamentos, status de risco e prazos de cada obra no portfólio.
  - **Equipe (Workload):** Análise em tempo real (online presence) e gráfico de sobrecarga de colaboradores por etapa da obra.
- **Analytics Financeiro**
  - Integração de relatórios, acompanhamento orçamentário (`InternalProjectFinancial`) e controle de custo efetivo (`InternalCosts`).

---

## 🎨 O Design System (KL Control v3)

Este projeto obedece rigorosamente às diretrizes do manifesto `KL_CONTROL_DS_v3_AUDIT_CLIENT_PORTAL.md`. O layout não deve ser subvertido em prol de componentes genéricos de mercado.

- **Filosofia 100vh:** Todo o portal funciona com preenchimento total de tela (`h-full overflow-hidden`). Apenas as áreas centrais das tabelas realizam a rolagem (`overflow-y-auto min-h-0`). O usuário nunca rola a "página web" inteira.
- **Anti-Glassmorphism:** Efeitos translúcidos, ícones enormes em fundos pastéis e sombras decorativas são estritamente banidos. A UI favorece `bg-card`, cores densas (como `text-status-risk`) e bordas sólidas.
- **Tipografia Data-Driven:** Números e KPIs essenciais (`total de unidades`, `estoque`) devem ser renderizados usando fontes `font-mono-data` (com `tabular-nums`) para rastreamento visual rápido.

---

## 🛠️ Tecnologias Utilizadas

- **Frontend:** React.js, TypeScript, Vite.
- **Estilização e UI:** Tailwind CSS, Radix UI (fundação acessível via shadcn/ui), Framer Motion (para transições estritas e rápidas).
- **Backend & BaaS:** Supabase (Banco de Dados PostgreSQL, Autenticação e Row Level Security).
- **Ícones:** Lucide React.
- **Gerenciamento de Estado:** Zustand.

---

## 🚀 Como Rodar o Projeto Localmente

1. **Clone o repositório:**
   ```bash
   git clone git@github.com:jvbarb0sa/klia-hub-v4.git
   cd "KLIA HUB"
   ```

2. **Instale as dependências:**
   ```bash
   npm install
   ```

3. **Configure as Variáveis de Ambiente:**
   Crie um arquivo `.env` (ou `.env.local`) na raiz do projeto contendo as credenciais do Supabase:
   ```env
   VITE_SUPABASE_URL=https://seu-projeto.supabase.co
   VITE_SUPABASE_ANON_KEY=sua-anon-key-aqui
   ```

4. **Inicie o Servidor de Desenvolvimento:**
   ```bash
   npm run dev
   ```
   A aplicação ficará disponível em `http://localhost:8080` (ou na porta mostrada pelo terminal).

---

## 📂 Estrutura do Projeto

```text
├── src/
│   ├── components/      # Componentes reutilizáveis (botões, inputs, modais)
│   ├── data/            # Dados mockados de demonstração e lógica do NEXUS 710
│   ├── hooks/           # Custom React hooks (autenticação, Supabase Mutations)
│   ├── layouts/         # Layouts base (InternalLayout 100vh com Sidebar)
│   ├── pages/           # Telas completas roteáveis (Analytics, Projetos, Materiais, etc)
│   ├── stores/          # Zustand states (gerenciamento global de equipes, checklists)
│   └── types/           # Definições de tipos TypeScript
├── supabase/
│   └── migrations/      # Controle de versão das tabelas SQL, Triggers e RLS Policies
├── KL_CONTROL_*.md      # Manifestos rigorosos da arquitetura visual do projeto
└── tailwind.config.ts   # Definição e restrição dos tokens de design aprovados
```

---

## 🌐 Deploy (Vercel)

A plataforma está otimizada para deploy contínuo (CI/CD) em ambientes corporativos através da Vercel.

1. Conecte sua conta do GitHub na plataforma da Vercel.
2. Importe o projeto apontando para o repositório `klia-hub-v4`.
3. Na área **Environment Variables**, não esqueça de inserir as chaves `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` de produção.
4. Clique em **Deploy**. A Vercel executará o `npm run build` e publicará a aplicação sem atrito.

---

_Documentação estruturada por Antigravity IDE._
