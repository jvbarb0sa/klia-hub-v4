import { Link } from "react-router-dom";
import { ArrowLeft, FileText, Calendar } from "lucide-react";

const LAST_UPDATED = "23 de junho de 2025";
const COMPANY_NAME = "KL Engenharia Ltda.";
const CNPJ = "XX.XXX.XXX/0001-XX"; // Substituir pelo CNPJ real
const DPO_EMAIL = "privacidade@klengenharia.com.br"; // Substituir pelo e-mail real
const APP_NAME = "KLIA Hub";

export default function TermsOfUse() {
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
            <FileText className="h-4 w-4" />
            <span className="text-xs font-medium uppercase tracking-wider">Termos de Uso</span>
          </div>
        </div>
      </header>

      {/* Body */}
      <main className="max-w-3xl mx-auto px-5 py-12">
        {/* Hero */}
        <div className="mb-10 pb-8 border-b border-border">
          <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-3">
            Termos de Uso
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-foreground mb-3">{APP_NAME}</h1>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              Última atualização: {LAST_UPDATED}
            </span>
          </div>
        </div>

        {/* Destaque */}
        <div className="mb-8 p-4 rounded-lg border border-amber-500/30 bg-amber-500/5">
          <p className="text-sm text-foreground/90 leading-relaxed">
            <strong>Leia atentamente antes de usar.</strong> Ao acessar ou utilizar o {APP_NAME}, você declara ter lido, compreendido e concordado com estes Termos de Uso e com nossa{" "}
            <Link to="/politica-de-privacidade" className="text-primary underline underline-offset-2">Política de Privacidade</Link>.
            Se não concordar, não utilize a plataforma.
          </p>
        </div>

        <div className="prose-legal space-y-10 text-sm leading-relaxed text-foreground/90">

          <Section title="1. Objeto e Partes">
            <p>
              Estes Termos regulam o acesso e uso do <strong>{APP_NAME}</strong>, plataforma digital de gestão de obras
              desenvolvida e operada por <strong>{COMPANY_NAME}</strong> (CNPJ: {CNPJ}).
            </p>
            <p className="mt-2">
              São partes deste contrato: (i) a <strong>{COMPANY_NAME}</strong> ("KL Engenharia" ou "nós"); e (ii) o
              usuário pessoa física ou o representante legal da pessoa jurídica que acessa a plataforma ("Usuário").
            </p>
          </Section>

          <Section title="2. Acesso e Credenciais">
            <p>O acesso ao {APP_NAME} é restrito a usuários <strong>previamente cadastrados</strong> pela {COMPANY_NAME} ou por cliente devidamente contratado. Não é permitido:</p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground list-none">
              {[
                "Compartilhar credenciais de acesso com terceiros não autorizados",
                "Criar contas automatizadas, bots ou scrapers",
                "Tentar acessar contas de outros usuários ou dados de outros projetos",
                "Utilizar a plataforma para fins distintos da gestão de obras contratadas",
              ].map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-destructive mt-0.5">✕</span>
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-3">
              O Usuário é responsável pela guarda e sigilo de suas credenciais. Atividades realizadas com suas credenciais são de sua responsabilidade exclusiva.
            </p>
          </Section>

          <Section title="3. Uso Aceitável">
            <p>A plataforma deve ser utilizada exclusivamente para:</p>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground list-none">
              {[
                "Gestão e acompanhamento de obras e projetos contratados junto à KL Engenharia",
                "Comunicação entre equipe interna e clientes sobre andamento de projetos",
                "Upload e visualização de documentos de obra",
                "Aprovação de etapas, orçamentos e decisões de projeto",
                "Consulta a cronogramas, custos e equipe",
              ].map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-emerald-500 mt-0.5">✓</span>
                  {item}
                </li>
              ))}
            </ul>
          </Section>

          <Section title="4. Conteúdo do Usuário">
            <p>
              Todo conteúdo inserido na plataforma (mensagens, documentos, comentários, aprovações) é de responsabilidade
              do Usuário que o inseriu. O Usuário declara que:
            </p>
            <ul className="mt-2 space-y-1 text-sm text-muted-foreground list-disc list-inside">
              <li>Possui autorização para compartilhar o conteúdo inserido</li>
              <li>O conteúdo não viola direitos de terceiros</li>
              <li>O conteúdo não é ilegal, difamatório, discriminatório ou prejudicial</li>
            </ul>
            <p className="mt-3">
              A {COMPANY_NAME} reserva-se o direito de remover conteúdo que viole estes Termos, sem aviso prévio.
            </p>
          </Section>

          <Section title="5. Propriedade Intelectual">
            <p>
              Todo o código-fonte, design, marca, logotipos, textos, relatórios e funcionalidades do {APP_NAME} são de
              propriedade exclusiva da {COMPANY_NAME} e protegidos pela <strong>Lei nº 9.610/98</strong> (Lei de Direitos Autorais)
              e <strong>Lei nº 9.279/96</strong> (Lei de Propriedade Industrial).
            </p>
            <p className="mt-2">
              É vedado ao Usuário reproduzir, modificar, distribuir, sublicenciar, realizar engenharia reversa ou criar
              obras derivadas sem autorização expressa e por escrito da {COMPANY_NAME}.
            </p>
          </Section>

          <Section title="6. Disponibilidade e SLA">
            <p>
              A {COMPANY_NAME} envidará seus melhores esforços para manter o {APP_NAME} disponível <strong>24 horas por dia, 7 dias por semana</strong>.
              No entanto, não garantimos disponibilidade ininterrupta. Podem ocorrer indisponibilidades por:
            </p>
            <ul className="mt-2 space-y-1 text-sm text-muted-foreground list-disc list-inside">
              <li>Manutenções programadas (comunicadas com antecedência mínima de 24h)</li>
              <li>Falhas de infraestrutura de terceiros (AWS, Supabase, Vercel)</li>
              <li>Casos fortuitos ou de força maior</li>
            </ul>
          </Section>

          <Section title="7. Limitação de Responsabilidade">
            <p>
              Na máxima extensão permitida pela lei brasileira, a {COMPANY_NAME} não será responsável por danos indiretos,
              incidentais, especiais ou consequentes decorrentes do uso ou impossibilidade de uso da plataforma, incluindo
              lucros cessantes, perda de dados ou interrupção de negócios.
            </p>
            <p className="mt-2">
              A responsabilidade total da {COMPANY_NAME} por qualquer reclamação relacionada a estes Termos fica limitada
              ao valor pago pelo Usuário nos 12 (doze) meses anteriores ao evento.
            </p>
          </Section>

          <Section title="8. Privacidade e LGPD">
            <p>
              O tratamento de dados pessoais é regido pela nossa{" "}
              <Link to="/politica-de-privacidade" className="text-primary underline underline-offset-2">
                Política de Privacidade
              </Link>
              , incorporada a estes Termos por referência. Em caso de conflito, prevalece a Política de Privacidade no que
              concerne ao tratamento de dados pessoais.
            </p>
          </Section>

          <Section title="9. Suspensão e Encerramento">
            <p>
              A {COMPANY_NAME} pode suspender ou encerrar o acesso do Usuário, sem aviso prévio, nos seguintes casos:
            </p>
            <ul className="mt-2 space-y-1 text-sm text-muted-foreground list-disc list-inside">
              <li>Violação destes Termos ou da Política de Privacidade</li>
              <li>Uso que coloque em risco a segurança da plataforma ou de outros usuários</li>
              <li>Encerramento do contrato com o cliente que originou o acesso</li>
              <li>Determinação legal ou judicial</li>
            </ul>
            <p className="mt-2">
              O Usuário pode solicitar o encerramento de sua conta a qualquer momento enviando e-mail para{" "}
              <a href={`mailto:${DPO_EMAIL}`} className="text-primary underline underline-offset-2">
                {DPO_EMAIL}
              </a>.
            </p>
          </Section>

          <Section title="10. Alterações dos Termos">
            <p>
              Podemos modificar estes Termos a qualquer momento. Notificaremos os usuários ativos com <strong>15 dias de antecedência</strong> para
              mudanças materiais. O uso continuado da plataforma após a vigência das alterações implica aceitação dos novos Termos.
            </p>
          </Section>

          <Section title="11. Lei Aplicável e Foro">
            <p>
              Estes Termos são regidos pelas leis da <strong>República Federativa do Brasil</strong>. Fica eleito o foro da
              comarca de <strong>Brasília — DF</strong> para dirimir quaisquer controvérsias oriundas destes Termos, com
              renúncia expressa a qualquer outro, por mais privilegiado que seja.
            </p>
          </Section>

          <Section title="12. Contato">
            <div className="p-4 rounded-lg border border-border bg-muted/20 text-sm">
              <p className="font-semibold text-foreground mb-1">{COMPANY_NAME}</p>
              <p className="text-muted-foreground">CNPJ: {CNPJ}</p>
              <p className="text-muted-foreground">
                E-mail:{" "}
                <a href={`mailto:${DPO_EMAIL}`} className="text-primary underline underline-offset-2">
                  {DPO_EMAIL}
                </a>
              </p>
            </div>
          </Section>

          {/* Footer */}
          <div className="mt-12 pt-8 border-t border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <p className="text-xs text-muted-foreground">
              Versão vigente desde {LAST_UPDATED}.
            </p>
            <div className="flex gap-4 text-xs text-muted-foreground">
              <Link to="/politica-de-privacidade" className="hover:text-foreground transition-colors">Política de Privacidade</Link>
              <Link to="/login" className="hover:text-foreground transition-colors">Voltar ao login</Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-base font-bold text-foreground mb-3 pb-2 border-b border-border/60">{title}</h2>
      <div className="space-y-2">{children}</div>
    </section>
  );
}
