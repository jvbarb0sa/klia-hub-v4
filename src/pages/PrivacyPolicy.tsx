import { Link } from "react-router-dom";
import { ArrowLeft, Shield, Mail, Calendar } from "lucide-react";

const LAST_UPDATED = "23 de junho de 2025";
const COMPANY_NAME = "KL Engenharia Ltda.";
const CNPJ = "XX.XXX.XXX/0001-XX"; // Substituir pelo CNPJ real
const DPO_EMAIL = "privacidade@klengenharia.com.br"; // Substituir pelo e-mail real
const APP_NAME = "KLIA Hub";

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="max-w-3xl mx-auto px-5 py-4 flex items-center justify-between">
          <Link
            to="/login"
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Link>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Shield className="h-4 w-4" />
            <span className="text-xs font-medium uppercase tracking-wider">LGPD</span>
          </div>
        </div>
      </header>

      {/* Body */}
      <main className="max-w-3xl mx-auto px-5 py-12">
        {/* Hero */}
        <div className="mb-10 pb-8 border-b border-border">
          <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-3">
            Política de Privacidade
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-foreground mb-3">{APP_NAME}</h1>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              Última atualização: {LAST_UPDATED}
            </span>
            <span className="flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5" />
              {DPO_EMAIL}
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="prose-legal space-y-10 text-sm leading-relaxed text-foreground/90">

          <Section title="1. Identificação do Controlador">
            <p>
              O <strong>{APP_NAME}</strong> é uma plataforma de gestão de obras operada por <strong>{COMPANY_NAME}</strong>,
              pessoa jurídica de direito privado inscrita no CNPJ sob o nº <strong>{CNPJ}</strong>,
              com sede no Distrito Federal — Brasil.
            </p>
            <p className="mt-2">
              Na qualidade de <strong>Controlador de Dados</strong>, nos termos da Lei nº 13.709/2018 (Lei Geral de Proteção de Dados — LGPD),
              somos responsáveis pelas decisões relativas ao tratamento dos dados pessoais coletados por meio desta plataforma.
            </p>
          </Section>

          <Section title="2. Encarregado (DPO)">
            <p>
              Nosso Encarregado pelo Tratamento de Dados Pessoais (DPO) pode ser contatado pelo e-mail:{" "}
              <a href={`mailto:${DPO_EMAIL}`} className="text-primary underline underline-offset-2 hover:text-primary/80">
                {DPO_EMAIL}
              </a>.
            </p>
            <p className="mt-2">
              O DPO é o canal oficial para exercício dos direitos previstos no Art. 18 da LGPD.
            </p>
          </Section>

          <Section title="3. Dados Coletados e Finalidades">
            <p>Tratamos as seguintes categorias de dados pessoais:</p>
            <Table
              headers={["Categoria", "Dados", "Finalidade", "Base Legal"]}
              rows={[
                ["Identificação", "Nome completo, e-mail, cargo", "Autenticação e controle de acesso", "Execução de contrato — Art. 7º, V"],
                ["Acesso", "Logs de login, IP, dispositivo, sessão", "Segurança, auditoria e prevenção de fraudes", "Interesse legítimo — Art. 7º, IX"],
                ["Operacional", "Projetos, atualizações, documentos, aprovações", "Prestação do serviço contratado", "Execução de contrato — Art. 7º, V"],
                ["Comunicação", "Mensagens enviadas no chat interno", "Colaboração entre equipe e cliente", "Execução de contrato — Art. 7º, V"],
                ["Agenda", "Eventos, participantes, descrições", "Organização de reuniões e obras", "Execução de contrato — Art. 7º, V"],
                ["Financeiro", "Valores de obra e orçamentos", "Gestão financeira de projetos", "Execução de contrato — Art. 7º, V"],
              ]}
            />
            <p className="mt-3 text-muted-foreground text-xs">
              Não coletamos dados sensíveis (Art. 5º, II, LGPD) nem dados de menores de 18 anos. A plataforma destina-se exclusivamente a profissionais maiores de idade.
            </p>
          </Section>

          <Section title="4. Compartilhamento de Dados">
            <p>Os dados pessoais podem ser compartilhados com:</p>
            <ul className="mt-3 space-y-2 list-none">
              {[
                ["Supabase Inc.", "Infraestrutura de banco de dados e autenticação (hospedado na AWS, região us-east-1). Dados protegidos por contrato DPA compliant."],
                ["Vercel Inc.", "Hospedagem da aplicação web. Nenhum dado pessoal é armazenado na CDN."],
                ["Autoridades públicas", "Quando exigido por lei, decisão judicial ou regulação aplicável."],
              ].map(([party, desc]) => (
                <li key={party} className="flex gap-3 p-3 rounded-lg border border-border bg-muted/30">
                  <span className="w-2 h-2 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                  <div>
                    <span className="font-semibold text-foreground">{party}:</span>{" "}
                    <span className="text-muted-foreground">{desc}</span>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-muted-foreground text-xs">
              Não vendemos, alugamos nem cedemos dados pessoais a terceiros para fins comerciais.
            </p>
          </Section>

          <Section title="5. Transferência Internacional de Dados">
            <p>
              Os dados são armazenados em servidores localizados nos <strong>Estados Unidos (us-east-1)</strong> pela Supabase Inc.
              Essa transferência ocorre com base em cláusulas contratuais adequadas (Standard Contractual Clauses — SCC) e no nível de proteção equivalente previsto no Art. 33 da LGPD.
            </p>
          </Section>

          <Section title="6. Retenção e Eliminação">
            <Table
              headers={["Categoria", "Prazo de Retenção"]}
              rows={[
                ["Dados de acesso (logs)", "90 dias"],
                ["Dados operacionais ativos", "Vigência do contrato + 5 anos"],
                ["Dados após encerramento", "5 anos (prescrição civil — CC, Art. 206)"],
                ["Dados excluídos por solicitação", "Eliminados em até 30 dias úteis"],
              ]}
            />
            <p className="mt-3 text-muted-foreground text-xs">
              Podemos manter dados por prazo superior quando exigido por obrigação legal, regulatória ou para exercício regular de direitos em processos judiciais ou administrativos (Art. 16, LGPD).
            </p>
          </Section>

          <Section title="7. Direitos do Titular">
            <p>Na forma do Art. 18 da LGPD, você tem direito a:</p>
            <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                ["Confirmação", "Saber se tratamos seus dados"],
                ["Acesso", "Obter cópia dos dados tratados"],
                ["Correção", "Corrigir dados incompletos ou desatualizados"],
                ["Anonimização", "Anonimizar dados desnecessários"],
                ["Portabilidade", "Receber seus dados em formato estruturado"],
                ["Eliminação", "Excluir dados tratados com base em consentimento"],
                ["Informação", "Saber com quem compartilhamos seus dados"],
                ["Revogação", "Revogar consentimento dado anteriormente"],
                ["Oposição", "Opor-se a tratamento irregular"],
                ["Revisão", "Solicitar revisão de decisões automatizadas"],
              ].map(([right, desc]) => (
                <li key={right} className="flex gap-2.5 p-3 rounded-lg border border-border bg-muted/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0" />
                  <div className="text-xs">
                    <span className="font-semibold text-foreground">{right}:</span>{" "}
                    <span className="text-muted-foreground">{desc}</span>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm">
              Para exercer seus direitos, envie solicitação para{" "}
              <a href={`mailto:${DPO_EMAIL}`} className="text-primary underline underline-offset-2">
                {DPO_EMAIL}
              </a>{" "}
              com identificação e descrição do pedido. Respondemos em até <strong>15 dias úteis</strong>.
            </p>
          </Section>

          <Section title="8. Segurança da Informação">
            <p>Adotamos medidas técnicas e organizacionais para proteger os dados pessoais, incluindo:</p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
              {[
                "Autenticação por e-mail com senha hash (bcrypt via Supabase Auth)",
                "Comunicação criptografada em trânsito via TLS 1.2+",
                "Row-Level Security (RLS) no banco de dados para isolamento de dados por organização",
                "Controle de acesso baseado em perfis (RBAC): internal / client",
                "Logs de auditoria para operações sensíveis",
                "Sem armazenamento de senhas em texto puro",
              ].map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-emerald-500 mt-0.5">✓</span>
                  {item}
                </li>
              ))}
            </ul>
          </Section>

          <Section title="9. Cookies e Armazenamento Local">
            <p>
              O {APP_NAME} utiliza <strong>armazenamento local (localStorage)</strong> exclusivamente para:
            </p>
            <ul className="mt-2 space-y-1 text-sm text-muted-foreground list-disc list-inside">
              <li>Manutenção da sessão autenticada (token JWT)</li>
              <li>Preferência de tema (claro/escuro)</li>
              <li>Cache offline de dados operacionais (PWA)</li>
            </ul>
            <p className="mt-3 text-muted-foreground text-sm">
              Não utilizamos cookies de rastreamento, publicidade ou análise comportamental de terceiros.
            </p>
          </Section>

          <Section title="10. Incidentes de Segurança">
            <p>
              Em caso de incidente que possa acarretar risco ou dano relevante aos titulares, notificaremos a <strong>ANPD</strong> e os titulares afetados no prazo de <strong>2 (dois) dias úteis</strong> após a ciência do ocorrido, nos termos do Art. 48 da LGPD e da Resolução CD/ANPD nº 15/2024.
            </p>
          </Section>

          <Section title="11. Alterações nesta Política">
            <p>
              Podemos atualizar esta Política periodicamente. Notificaremos usuários ativos por e-mail ou notificação in-app com antecedência mínima de <strong>15 dias</strong> para alterações que ampliem o escopo de tratamento. A data de última atualização sempre estará indicada no cabeçalho deste documento.
            </p>
          </Section>

          <Section title="12. Autoridade de Supervisão">
            <p>
              Você tem o direito de apresentar reclamação à <strong>Autoridade Nacional de Proteção de Dados (ANPD)</strong>,
              órgão federal responsável pela fiscalização do cumprimento da LGPD no Brasil, acessível em{" "}
              <a href="https://www.gov.br/anpd" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
                gov.br/anpd
              </a>.
            </p>
          </Section>

          {/* Footer */}
          <div className="mt-12 pt-8 border-t border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="text-xs text-muted-foreground">
              <p className="font-semibold text-foreground">{COMPANY_NAME}</p>
              <p>CNPJ: {CNPJ}</p>
              <p>Contato LGPD: <a href={`mailto:${DPO_EMAIL}`} className="text-primary">{DPO_EMAIL}</a></p>
            </div>
            <div className="flex gap-4 text-xs text-muted-foreground">
              <Link to="/termos-de-uso" className="hover:text-foreground transition-colors">Termos de Uso</Link>
              <Link to="/login" className="hover:text-foreground transition-colors">Voltar ao login</Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-base font-bold text-foreground mb-3 pb-2 border-b border-border/60">{title}</h2>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

function Table({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <div className="mt-3 rounded-lg border border-border overflow-hidden">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-muted/50 border-b border-border">
            {headers.map((h) => (
              <th key={h} className="text-left px-3 py-2.5 font-semibold text-foreground/70 uppercase tracking-wider text-[10px]">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className={i % 2 === 0 ? "bg-background" : "bg-muted/20"}>
              {row.map((cell, j) => (
                <td key={j} className="px-3 py-2.5 text-muted-foreground border-b border-border/30 last:border-b-0">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
