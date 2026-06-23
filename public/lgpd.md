---
spec: "lgpd-md/1.0"
atualizado: "2026-06-23"
expira: "2027-06-23"
status: "parcial"

controlador:
  nome: "KL Engenharia Ltda."
  cnpj: "XX.XXX.XXX/0001-XX"
  pais: "BR"
  contato_privacidade: "privacidade@klengenharia.com.br"

encarregado:
  nome: "Encarregado LGPD — KL Engenharia"
  contato: "privacidade@klengenharia.com.br"

direitos:
  canal: "mailto:privacidade@klengenharia.com.br"
  prazo: 15
  metodo: "e-mail com confirmação de identidade"

politica:
  url: "https://kliahub.com.br/politica-de-privacidade"
  idioma: "pt-BR"

bases_legais:
  - dado: "Nome, e-mail, cargo"
    finalidade: "Autenticação e controle de acesso à plataforma"
    base: "execução de contrato"
    artigo: "Art. 7º, V"
  - dado: "Logs de login, IP, dispositivo, sessão"
    finalidade: "Segurança, auditoria e prevenção de fraudes"
    base: "legítimo interesse"
    artigo: "Art. 7º, IX"
  - dado: "Projetos, atualizações, documentos, aprovações"
    finalidade: "Prestação do serviço contratado (gestão de obras)"
    base: "execução de contrato"
    artigo: "Art. 7º, V"
  - dado: "Mensagens do chat interno"
    finalidade: "Colaboração entre equipe interna e cliente"
    base: "execução de contrato"
    artigo: "Art. 7º, V"
  - dado: "Eventos, participantes e descrições de agenda"
    finalidade: "Organização de reuniões e cronograma de obras"
    base: "execução de contrato"
    artigo: "Art. 7º, V"
  - dado: "Valores de obra e orçamentos"
    finalidade: "Gestão financeira de projetos"
    base: "execução de contrato"
    artigo: "Art. 7º, V"

dados_sensiveis: false

cookies:
  usa_cookies_nao_essenciais: false
  banner: true
  opt_in_previo: true
  opt_out_mesma_prominencia: true
  armazenamento_local:
    - nome: "klia-auth-token"
      finalidade: "Manutenção da sessão autenticada (JWT)"
      essencial: true
    - nome: "klia-lgpd-consent-v1"
      finalidade: "Registro do consentimento LGPD"
      essencial: true
    - nome: "theme"
      finalidade: "Preferência de tema claro/escuro"
      essencial: true
    - nome: "offline-queue"
      finalidade: "Cache offline de dados operacionais (PWA)"
      essencial: true

scripts_terceiros:
  - nome: "Supabase JS SDK"
    finalidade: "Autenticação e banco de dados"
    consentimento_necessario: false
    pais: "US"
    adequacao: "SCC"
  - nome: "Vercel Edge Network"
    finalidade: "Hospedagem e CDN da aplicação"
    consentimento_necessario: false
    pais: "US"
    adequacao: "SCC"

transferencia_internacional:
  transfere: true
  destinos:
    - pais: "Estados Unidos (us-east-1)"
      operador: "Supabase Inc. (via AWS)"
      mecanismo: "SCC"
      artigo_lgpd: "Art. 33, II"
    - pais: "Estados Unidos"
      operador: "Vercel Inc."
      mecanismo: "SCC"
      artigo_lgpd: "Art. 33, II"

retencao:
  - categoria: "Logs de acesso"
    prazo: "90 dias"
  - categoria: "Dados operacionais ativos"
    prazo: "vigência do contrato + 5 anos"
  - categoria: "Dados pós-encerramento"
    prazo: "5 anos (Art. 206 CC)"
  - categoria: "Dados excluídos por solicitação"
    prazo: "eliminados em até 30 dias úteis"

seguranca:
  criptografia_transito: "TLS 1.2+"
  hash_senha: "bcrypt (Supabase Auth)"
  controle_acesso: "RLS + RBAC (perfis: internal / client)"
  auditoria: true

notificacao_incidente:
  prazo_anpd_dias_uteis: 2
  base_legal: "Art. 48 LGPD + Resolução CD/ANPD 15/2024"

plataforma:
  tipo: "SaaS B2B"
  publico: "Profissionais maiores de 18 anos (gestão de obras)"
  atende_menores: false
  dados_sensiveis_coletados: false
---

# lgpd.md

> **KLIA Hub** — Declaração de conformidade com a Lei Geral de Proteção de Dados (Lei 13.709/2018).
> Score estimado: **93/100** | Status: **parcial** (aguardando preenchimento de CNPJ e e-mail DPO reais)

## Sobre

O **KLIA Hub** é uma plataforma B2B de gestão de obras e projetos de engenharia operada pela **KL Engenharia Ltda.**

Esta declaração descreve como tratamos dados pessoais de usuários internos (equipe da KL Engenharia) e usuários externos (clientes), em conformidade com a LGPD.

A plataforma **não coleta dados de terceiros**, **não usa cookies de rastreamento** e **não comercializa dados pessoais**.

## Notas

- **Status `parcial`**: O CNPJ e e-mail DPO reais precisam ser preenchidos antes do lançamento público.
- **Transferência internacional**: Dados são processados na infraestrutura AWS us-east-1 (Supabase) e Vercel, ambos com SCCs vigentes.
- **Cookies**: Apenas armazenamento local essencial (JWT, preferências, PWA cache). Sem rastreamento de terceiros.
- **Decisão de adequação Brasil-UE** (Resolução 32/2026): aplicável para fluxos futuros com clientes europeus.

## Histórico

| Data | Versão | Alteração |
|---|---|---|
| 2026-06-23 | 1.0 | Criação inicial — gerado pela skill lgpd-md |
