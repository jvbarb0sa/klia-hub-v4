import {
  Shield,
  Mail,
  Lock,
  FileText,
  ShieldCheck,
  Cookie,
  Share2,
  Globe,
  Clock,
  AlertTriangle,
  History,
} from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { LEGAL } from "@/config/legal";
import {
  LegalShell,
  LegalHeroBadge,
  LegalSectionHeader,
  LegalDivider,
} from "@/components/legal/LegalShell";

const SECTIONS = [
  { id: "controlador", title: "Controlador e DPO", icon: Shield },
  { id: "dados", title: "Dados e Finalidades", icon: FileText },
  { id: "cookies", title: "Cookies e Analytics", icon: Cookie },
  { id: "compartilhamento", title: "Compartilhamento", icon: Share2 },
  { id: "transferencia", title: "Transferência Internacional", icon: Globe },
  { id: "retencao", title: "Retenção e Eliminação", icon: Clock },
  { id: "direitos", title: "Seus Direitos", icon: ShieldCheck },
  { id: "seguranca", title: "Segurança", icon: Lock },
  { id: "incidentes", title: "Incidentes", icon: AlertTriangle },
  { id: "alteracoes", title: "Alterações", icon: History },
  { id: "contato", title: "Contato e ANPD", icon: Mail },
];

const DATA_CATEGORIES = [
  {
    label: "Identificação",
    dados: "Nome completo, e-mail, cargo e telefone (quando informado)",
    finalidade: "Autenticação e controle de acesso",
    base: "Execução de contrato — Art. 7º, V",
  },
  {
    label: "Acesso",
    dados: "Logs de login, endereço IP, dispositivo e sessão",
    finalidade: "Segurança, auditoria e prevenção a fraudes",
    base: "Legítimo interesse — Art. 7º, IX",
  },
  {
    label: "Operacional",
    dados: "Projetos, atualizações, documentos e aprovações",
    finalidade: "Prestação do serviço contratado",
    base: "Execução de contrato — Art. 7º, V",
  },
  {
    label: "Comunicação",
    dados: "Mensagens do chat interno e chamados de suporte",
    finalidade: "Colaboração entre equipe e cliente",
    base: "Execução de contrato — Art. 7º, V",
  },
  {
    label: "Financeiro",
    dados: "Valores de obra, orçamentos e custos de projeto",
    finalidade: "Gestão financeira dos projetos",
    base: "Execução de contrato — Art. 7º, V",
  },
  {
    label: "Diagnóstico",
    dados: "Erros de aplicação e telemetria técnica (Sentry)",
    finalidade: "Estabilidade e correção de falhas",
    base: "Legítimo interesse — Art. 7º, IX",
  },
  {
    label: "Analytics",
    dados: "Estatísticas de uso da plataforma (PostHog)",
    finalidade: "Melhoria contínua do produto",
    base: "Consentimento — Art. 7º, I",
  },
];

const PROCESSORS = [
  {
    name: "Supabase Inc.",
    role: "Banco de dados, autenticação e armazenamento de arquivos (infraestrutura AWS, região us-east-1), com contrato de processamento de dados (DPA).",
  },
  {
    name: "Vercel Inc.",
    role: "Hospedagem da aplicação web. Nenhum dado pessoal é armazenado na CDN.",
  },
  {
    name: "Functional Software, Inc. (Sentry)",
    role: "Monitoramento de erros e estabilidade. Replays de sessão têm texto mascarado e mídia bloqueada.",
  },
  {
    name: "PostHog, Inc.",
    role: "Estatísticas de uso do produto — ativado somente mediante seu consentimento no banner de privacidade.",
  },
  {
    name: "Autoridades públicas",
    role: "Quando exigido por lei, decisão judicial ou regulação aplicável.",
  },
];

const RETENTION = [
  { label: "Logs de acesso", value: "90 dias" },
  { label: "Dados operacionais ativos", value: "Vigência do contrato + 5 anos" },
  { label: "Registros fiscais e financeiros", value: "5 anos (prescrição civil — CC, Art. 206)" },
  { label: "Dados excluídos por solicitação", value: "Eliminados em até 30 dias, salvo retenção legal (Art. 16, LGPD)" },
];

const RIGHTS = [
  ["Confirmação", "Saber se tratamos seus dados"],
  ["Acesso", "Obter cópia dos dados tratados"],
  ["Correção", "Corrigir dados incompletos ou desatualizados"],
  ["Anonimização", "Anonimizar ou bloquear dados desnecessários"],
  ["Portabilidade", "Receber seus dados em formato estruturado"],
  ["Eliminação", "Excluir dados tratados com base em consentimento"],
  ["Informação", "Saber com quem compartilhamos seus dados"],
  ["Revogação", "Revogar consentimento dado anteriormente"],
  ["Oposição", "Opor-se a tratamento irregular"],
  ["Revisão", "Solicitar revisão de decisões automatizadas"],
];

const SECURITY_MEASURES = [
  "Comunicação criptografada em trânsito (TLS 1.2+)",
  "Criptografia em repouso na infraestrutura do banco de dados (AES-256, AWS)",
  "Row-Level Security (RLS) para isolamento de dados por organização e projeto",
  "Controle de acesso baseado em perfis (RBAC): equipe interna e cliente",
  "Senhas armazenadas exclusivamente com hash (bcrypt, via Supabase Auth)",
  "Logs de auditoria para operações sensíveis",
  "Replays de diagnóstico com texto mascarado e mídia bloqueada",
];

const fade = {
  hidden: { opacity: 0, y: 12 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: "easeOut", delay: i * 0.06 },
  }),
};

export default function PrivacyPolicy() {
  return (
    <LegalShell active="privacy" sections={SECTIONS}>
      {/* Hero */}
      <motion.div initial="hidden" animate="show" custom={0} variants={fade} className="mb-14">
        <LegalHeroBadge icon={Shield}>Política de Privacidade</LegalHeroBadge>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground leading-tight mb-4">
          Como cuidamos dos<br className="hidden sm:block" /> seus dados
        </h1>
        <p className="text-[15px] text-muted-foreground leading-relaxed max-w-xl">
          Transparência total sobre o que coletamos, com qual base legal, como armazenamos
          e quais são seus direitos como titular de dados, em conformidade com a LGPD.
        </p>
        <div className="flex flex-wrap items-center gap-4 mt-6 font-mono-data text-[11px] uppercase tracking-wide text-muted-foreground">
          <span>
            Vigente desde{" "}
            <strong className="text-foreground/80 font-semibold">{LEGAL.privacyLastUpdated}</strong>
          </span>
          <span className="w-1 h-1 rounded-full bg-primary/60" />
          <span>Lei nº 13.709/2018 (LGPD)</span>
        </div>
      </motion.div>

      {/* 01 */}
      <motion.section id="controlador" initial="hidden" animate="show" custom={1} variants={fade} className="mb-12 scroll-mt-24">
        <LegalSectionHeader index="01" title="Controlador e Encarregado (DPO)" icon={Shield} />
        <div className="space-y-4 text-[15px] text-muted-foreground leading-relaxed">
          <p>
            O <span className="text-foreground font-medium">{LEGAL.appName}</span> é uma plataforma de gestão de obras
            operada por <span className="text-foreground font-medium">{LEGAL.companyName}</span>, com sede no Distrito
            Federal — Brasil. Na qualidade de <span className="text-foreground font-medium">Controladora de Dados</span>,
            nos termos da Lei nº 13.709/2018, somos responsáveis pelas decisões relativas ao tratamento
            dos dados pessoais coletados por meio desta plataforma.
          </p>
          <p>
            Nosso Encarregado pelo Tratamento de Dados Pessoais (DPO) é o canal oficial para o exercício
            dos direitos previstos no Art. 18 da LGPD e pode ser contatado em{" "}
            <a href={`mailto:${LEGAL.dpoEmail}`} className="text-foreground font-medium underline underline-offset-4 decoration-primary/40 hover:decoration-primary transition-colors">
              {LEGAL.dpoEmail}
            </a>.
          </p>
        </div>
      </motion.section>

      <LegalDivider />

      {/* 02 */}
      <motion.section id="dados" initial="hidden" animate="show" custom={2} variants={fade} className="mb-12 scroll-mt-24">
        <LegalSectionHeader index="02" title="Dados Coletados, Finalidades e Bases Legais" icon={FileText} />
        <p className="text-[15px] text-muted-foreground leading-relaxed mb-6">
          Coletamos apenas o necessário para operar a plataforma. Cada categoria de dados tem
          finalidade específica e base legal expressa na LGPD:
        </p>

        <div className="border border-white/[0.08] rounded-lg overflow-hidden bg-white/[0.015]">
          <div className="hidden sm:grid sm:grid-cols-[110px_1.4fr_1fr_1fr] gap-4 px-5 py-3 bg-white/[0.03] border-b border-white/[0.08]">
            {["Categoria", "Dados", "Finalidade", "Base Legal"].map((h) => (
              <p key={h} className="font-mono-data text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{h}</p>
            ))}
          </div>
          <div className="divide-y divide-white/[0.05]">
            {DATA_CATEGORIES.map((row) => (
              <div key={row.label} className="grid grid-cols-1 sm:grid-cols-[110px_1.4fr_1fr_1fr] gap-2 sm:gap-4 px-5 py-4">
                <span className="text-[13px] font-semibold text-foreground">{row.label}</span>
                <span className="text-[13px] text-muted-foreground">{row.dados}</span>
                <span className="text-[13px] text-muted-foreground">{row.finalidade}</span>
                <span className="font-mono-data text-[12px] text-primary">{row.base}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-4 text-[13px] text-muted-foreground leading-relaxed">
          Não tratamos dados sensíveis (Art. 5º, II, LGPD) nem dados de menores de 18 anos.
          A plataforma destina-se exclusivamente ao uso profissional (B2B) por maiores de idade.
        </p>
      </motion.section>

      <LegalDivider />

      {/* 03 */}
      <motion.section id="cookies" initial="hidden" animate="show" custom={3} variants={fade} className="mb-12 scroll-mt-24">
        <LegalSectionHeader index="03" title="Cookies, Armazenamento Local e Analytics" icon={Cookie} />
        <div className="space-y-4 text-[15px] text-muted-foreground leading-relaxed">
          <p>
            Utilizamos <span className="text-foreground font-medium">armazenamento local (localStorage)</span> para
            fins estritamente necessários: manutenção da sessão autenticada, preferência de tema,
            cache offline (PWA) e registro das suas preferências de consentimento.
          </p>
          <p>
            Estatísticas de uso (PostHog) são coletadas{" "}
            <span className="text-foreground font-medium">somente com o seu consentimento</span>, concedido ou
            revogado a qualquer momento pelo painel de preferências (ícone de escudo na tela de login).
            Não utilizamos cookies de publicidade nem rastreamento comportamental de terceiros
            para fins de marketing.
          </p>
        </div>
      </motion.section>

      <LegalDivider />

      {/* 04 */}
      <motion.section id="compartilhamento" initial="hidden" animate="show" custom={4} variants={fade} className="mb-12 scroll-mt-24">
        <LegalSectionHeader index="04" title="Compartilhamento de Dados" icon={Share2} />
        <p className="text-[15px] text-muted-foreground leading-relaxed mb-6">
          Compartilhamos dados pessoais apenas com operadores essenciais à prestação do serviço,
          todos vinculados a obrigações contratuais de proteção de dados:
        </p>
        <div className="border border-white/[0.08] rounded-lg overflow-hidden bg-white/[0.015]">
          <div className="divide-y divide-white/[0.05]">
            {PROCESSORS.map((p) => (
              <div key={p.name} className="flex flex-col sm:flex-row px-5 py-4 gap-1 sm:gap-6">
                <span className="text-[13px] font-semibold text-foreground shrink-0 sm:w-56">{p.name}</span>
                <span className="text-[13px] text-muted-foreground">{p.role}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-4 text-[13px] text-muted-foreground">
          Não vendemos, alugamos nem cedemos dados pessoais a terceiros para fins comerciais.
        </p>
      </motion.section>

      <LegalDivider />

      {/* 05 */}
      <motion.section id="transferencia" initial="hidden" animate="show" custom={5} variants={fade} className="mb-12 scroll-mt-24">
        <LegalSectionHeader index="05" title="Transferência Internacional" icon={Globe} />
        <div className="space-y-4 text-[15px] text-muted-foreground leading-relaxed">
          <p>
            Os dados são armazenados em servidores localizados nos{" "}
            <span className="text-foreground font-medium">Estados Unidos (região us-east-1)</span>. Essas
            transferências são amparadas por cláusulas contratuais que asseguram nível de proteção
            equivalente ao exigido pela legislação brasileira, nos termos do Art. 33 da LGPD.
          </p>
        </div>
      </motion.section>

      <LegalDivider />

      {/* 06 */}
      <motion.section id="retencao" initial="hidden" animate="show" custom={6} variants={fade} className="mb-12 scroll-mt-24">
        <LegalSectionHeader index="06" title="Retenção e Eliminação" icon={Clock} />
        <div className="border border-white/[0.08] rounded-lg overflow-hidden bg-white/[0.015]">
          <div className="divide-y divide-white/[0.05]">
            {RETENTION.map((row) => (
              <div key={row.label} className="flex flex-col sm:flex-row px-5 py-4 gap-1 sm:gap-6">
                <span className="text-[13px] font-semibold text-foreground shrink-0 sm:w-64">{row.label}</span>
                <span className="text-[13px] text-muted-foreground">{row.value}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-4 text-[13px] text-muted-foreground leading-relaxed">
          Prazos superiores podem ser aplicados quando exigidos por obrigação legal ou para o exercício
          regular de direitos em processos judiciais ou administrativos (Art. 16, LGPD).
        </p>
      </motion.section>

      <LegalDivider />

      {/* 07 */}
      <motion.section id="direitos" initial="hidden" animate="show" custom={7} variants={fade} className="mb-12 scroll-mt-24">
        <LegalSectionHeader index="07" title="Seus Direitos como Titular" icon={ShieldCheck} />
        <p className="text-[15px] text-muted-foreground leading-relaxed mb-6">
          O Art. 18 da LGPD garante a você, entre outros:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {RIGHTS.map(([right, desc]) => (
            <div key={right} className="flex gap-2.5 p-3 rounded-lg border border-white/[0.07] bg-white/[0.02] hover:border-primary/25 transition-colors">
              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
              <p className="text-[13px] leading-relaxed">
                <span className="font-semibold text-foreground">{right}:</span>{" "}
                <span className="text-muted-foreground">{desc}</span>
              </p>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-white/[0.02] border border-white/[0.08] rounded-lg">
          <p className="text-[13px] text-muted-foreground">
            Veja como exercer cada direito, passo a passo, na página dedicada.
          </p>
          <Link
            to="/direitos-lgpd"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground text-[13px] font-semibold rounded-md hover:bg-primary/90 transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4" />
            Exercer meus direitos
          </Link>
        </div>
      </motion.section>

      <LegalDivider />

      {/* 08 */}
      <motion.section id="seguranca" initial="hidden" animate="show" custom={8} variants={fade} className="mb-12 scroll-mt-24">
        <LegalSectionHeader index="08" title="Segurança da Informação" icon={Lock} />
        <p className="text-[15px] text-muted-foreground leading-relaxed mb-6">
          Adotamos medidas técnicas e organizacionais proporcionais ao risco do tratamento:
        </p>
        <ul className="space-y-2.5">
          {SECURITY_MEASURES.map((item) => (
            <li key={item} className="flex gap-3 text-[13px] text-muted-foreground leading-relaxed">
              <span className="text-primary mt-0.5 shrink-0">✓</span>
              {item}
            </li>
          ))}
        </ul>
      </motion.section>

      <LegalDivider />

      {/* 09 */}
      <motion.section id="incidentes" initial="hidden" animate="show" custom={9} variants={fade} className="mb-12 scroll-mt-24">
        <LegalSectionHeader index="09" title="Incidentes de Segurança" icon={AlertTriangle} />
        <div className="space-y-4 text-[15px] text-muted-foreground leading-relaxed">
          <p>
            Em caso de incidente de segurança que possa acarretar risco ou dano relevante aos titulares,
            comunicaremos a <span className="text-foreground font-medium">ANPD</span> e os titulares afetados
            em até <span className="text-foreground font-medium">3 (três) dias úteis</span> a contar do
            conhecimento do incidente, nos termos do Art. 48 da LGPD e da Resolução CD/ANPD nº 15/2024.
          </p>
        </div>
      </motion.section>

      <LegalDivider />

      {/* 10 */}
      <motion.section id="alteracoes" initial="hidden" animate="show" custom={10} variants={fade} className="mb-12 scroll-mt-24">
        <LegalSectionHeader index="10" title="Alterações nesta Política" icon={History} />
        <div className="space-y-4 text-[15px] text-muted-foreground leading-relaxed">
          <p>
            Podemos atualizar esta Política periodicamente. Alterações que ampliem o escopo de tratamento
            serão comunicadas aos usuários ativos com antecedência mínima de{" "}
            <span className="text-foreground font-medium">15 dias</span>, por e-mail ou notificação na
            plataforma. A data de vigência consta sempre no topo deste documento.
          </p>
        </div>
      </motion.section>

      <LegalDivider />

      {/* 11 */}
      <motion.section id="contato" initial="hidden" animate="show" custom={11} variants={fade} className="scroll-mt-24">
        <LegalSectionHeader index="11" title="Contato do Encarregado e ANPD" icon={Mail} />
        <p className="text-[15px] text-muted-foreground leading-relaxed mb-8">
          Para dúvidas ou solicitações sobre seus dados pessoais, fale diretamente com nosso DPO.
          Você também pode apresentar reclamação à{" "}
          <span className="text-foreground font-medium">Autoridade Nacional de Proteção de Dados (ANPD)</span>{" "}
          em{" "}
          <a
            href="https://www.gov.br/anpd"
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground font-medium underline underline-offset-4 decoration-primary/40 hover:decoration-primary transition-colors"
          >
            gov.br/anpd
          </a>.
        </p>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 p-6 bg-white/[0.02] border border-white/[0.08] rounded-lg">
          <div>
            <p className="text-[14px] font-semibold text-foreground mb-0.5">Fale diretamente com o DPO</p>
            <p className="text-[13px] text-muted-foreground">Respondemos em até 15 dias, conforme o Art. 19 da LGPD.</p>
          </div>
          <a
            href={`mailto:${LEGAL.dpoEmail}`}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground text-[13px] font-semibold rounded-md hover:bg-primary/90 transition-colors whitespace-nowrap"
          >
            <Mail className="w-4 h-4" />
            {LEGAL.dpoEmail}
          </a>
        </div>
      </motion.section>
    </LegalShell>
  );
}
