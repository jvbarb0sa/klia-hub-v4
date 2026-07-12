import {
  Shield,
  Mail,
  Lock,
  FileText,
  ArrowLeft,
  ShieldCheck,
  Cookie,
  Share2,
  Globe,
  Clock,
  AlertTriangle,
  History,
} from "lucide-react";
import { motion, useScroll, useSpring } from "framer-motion";
import { Link } from "react-router-dom";
import { LEGAL } from "@/config/legal";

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

function SectionHeader({ index, title, icon: Icon }: { index: string; title: string; icon: React.ElementType }) {
  return (
    <div className="flex items-center gap-3 mb-5">
      <div className="p-1.5 bg-muted rounded-md border border-border">
        <Icon className="w-4 h-4 text-muted-foreground" />
      </div>
      <h2 className="text-[13px] font-bold uppercase tracking-widest text-muted-foreground">
        {index}. {title}
      </h2>
    </div>
  );
}

const Divider = () => <div className="border-t border-border my-10" />;

export default function PrivacyPolicy() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  return (
    <div className="h-full w-full overflow-y-auto bg-background selection:bg-primary/20 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/[0.03] via-background to-background">
      {/* Top bar */}
      <header className="sticky top-0 z-20 bg-background/90 backdrop-blur-sm border-b border-border">
        <motion.div
          className="absolute bottom-0 left-0 right-0 h-[1px] bg-primary origin-left z-30"
          style={{ scaleX }}
        />
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-14 flex items-center justify-between">
          <Link
            to="/login"
            className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar ao login
          </Link>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/60">
            KLIA HUB · Legal
          </span>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-16 lg:py-20 lg:grid lg:grid-cols-[220px_1fr] lg:gap-16">
        {/* Sidebar índice — desktop only */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-6">
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/50 mb-4 px-2">
                Menu Legal
              </p>

              <div className="space-y-0.5">
                <Link
                  to="/politica-de-privacidade"
                  className="flex items-center gap-2.5 px-2 py-1.5 rounded-md text-[13px] font-medium text-foreground bg-muted"
                >
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  Política de Privacidade
                </Link>

                <div className="ml-5 pl-2 border-l border-border/50 py-2 space-y-1">
                  {SECTIONS.map((s) => (
                    <a
                      key={s.id}
                      href={`#${s.id}`}
                      className="block px-2 py-1 text-[13px] text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {s.title}
                    </a>
                  ))}
                </div>

                <Link
                  to="/termos-de-uso"
                  className="flex items-center gap-2.5 px-2 py-1.5 rounded-md text-[13px] text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  Termos de Uso
                </Link>

                <Link
                  to="/direitos-lgpd"
                  className="flex items-center gap-2.5 px-2 py-1.5 rounded-md text-[13px] text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  Seus Direitos LGPD
                </Link>
              </div>
            </div>
          </div>
        </aside>

        {/* Conteúdo principal */}
        <main className="min-w-0">
          {/* Hero do documento */}
          <motion.div
            initial="hidden"
            animate="show"
            custom={0}
            variants={fade}
            className="mb-14"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-primary/10 rounded-lg border border-primary/15">
                <Shield className="w-5 h-5 text-primary" />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-primary">
                Política de Privacidade
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground leading-tight mb-4">
              Como cuidamos dos<br className="hidden sm:block" /> seus dados
            </h1>
            <p className="text-[15px] text-muted-foreground leading-relaxed max-w-xl">
              Transparência total sobre o que coletamos, com qual base legal, como armazenamos
              e quais são seus direitos como titular de dados, em conformidade com a LGPD.
            </p>
            <div className="flex flex-wrap items-center gap-4 mt-6 text-[12px] text-muted-foreground/70">
              <span>
                Última atualização:{" "}
                <strong className="text-muted-foreground font-semibold">{LEGAL.privacyLastUpdated}</strong>
              </span>
              <span className="w-1 h-1 rounded-full bg-muted-foreground/40" />
              <span>Lei nº 13.709/2018 (LGPD)</span>
            </div>
          </motion.div>

          {/* 01. Controlador e DPO */}
          <motion.section id="controlador" initial="hidden" animate="show" custom={1} variants={fade} className="mb-12 scroll-mt-24">
            <SectionHeader index="01" title="Controlador e Encarregado (DPO)" icon={Shield} />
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
                <a href={`mailto:${LEGAL.dpoEmail}`} className="text-foreground font-medium underline underline-offset-4 decoration-border hover:decoration-primary transition-colors">
                  {LEGAL.dpoEmail}
                </a>.
              </p>
            </div>
          </motion.section>

          <Divider />

          {/* 02. Dados e Finalidades */}
          <motion.section id="dados" initial="hidden" animate="show" custom={2} variants={fade} className="mb-12 scroll-mt-24">
            <SectionHeader index="02" title="Dados Coletados, Finalidades e Bases Legais" icon={FileText} />
            <p className="text-[15px] text-muted-foreground leading-relaxed mb-6">
              Coletamos apenas o necessário para operar a plataforma. Cada categoria de dados tem
              finalidade específica e base legal expressa na LGPD:
            </p>

            <div className="border border-border rounded-lg overflow-hidden">
              <div className="hidden sm:grid sm:grid-cols-[110px_1.4fr_1fr_1fr] gap-4 px-5 py-3 bg-muted border-b border-border">
                {["Categoria", "Dados", "Finalidade", "Base Legal"].map((h) => (
                  <p key={h} className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/70">{h}</p>
                ))}
              </div>
              <div className="divide-y divide-border">
                {DATA_CATEGORIES.map((row) => (
                  <div key={row.label} className="grid grid-cols-1 sm:grid-cols-[110px_1.4fr_1fr_1fr] gap-2 sm:gap-4 px-5 py-4">
                    <span className="text-[13px] font-semibold text-foreground">{row.label}</span>
                    <span className="text-[13px] text-muted-foreground">{row.dados}</span>
                    <span className="text-[13px] text-muted-foreground">{row.finalidade}</span>
                    <span className="text-[13px] text-muted-foreground/80 font-mono">{row.base}</span>
                  </div>
                ))}
              </div>
            </div>

            <p className="mt-4 text-[13px] text-muted-foreground/70 leading-relaxed">
              Não tratamos dados sensíveis (Art. 5º, II, LGPD) nem dados de menores de 18 anos.
              A plataforma destina-se exclusivamente ao uso profissional (B2B) por maiores de idade.
            </p>
          </motion.section>

          <Divider />

          {/* 03. Cookies e Analytics */}
          <motion.section id="cookies" initial="hidden" animate="show" custom={3} variants={fade} className="mb-12 scroll-mt-24">
            <SectionHeader index="03" title="Cookies, Armazenamento Local e Analytics" icon={Cookie} />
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

          <Divider />

          {/* 04. Compartilhamento */}
          <motion.section id="compartilhamento" initial="hidden" animate="show" custom={4} variants={fade} className="mb-12 scroll-mt-24">
            <SectionHeader index="04" title="Compartilhamento de Dados" icon={Share2} />
            <p className="text-[15px] text-muted-foreground leading-relaxed mb-6">
              Compartilhamos dados pessoais apenas com operadores essenciais à prestação do serviço,
              todos vinculados a obrigações contratuais de proteção de dados:
            </p>
            <div className="border border-border rounded-lg overflow-hidden">
              <div className="divide-y divide-border">
                {PROCESSORS.map((p) => (
                  <div key={p.name} className="flex flex-col sm:flex-row px-5 py-4 gap-1 sm:gap-6">
                    <span className="text-[13px] font-semibold text-foreground shrink-0 sm:w-56">{p.name}</span>
                    <span className="text-[13px] text-muted-foreground">{p.role}</span>
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-4 text-[13px] text-muted-foreground/70">
              Não vendemos, alugamos nem cedemos dados pessoais a terceiros para fins comerciais.
            </p>
          </motion.section>

          <Divider />

          {/* 05. Transferência Internacional */}
          <motion.section id="transferencia" initial="hidden" animate="show" custom={5} variants={fade} className="mb-12 scroll-mt-24">
            <SectionHeader index="05" title="Transferência Internacional" icon={Globe} />
            <div className="space-y-4 text-[15px] text-muted-foreground leading-relaxed">
              <p>
                Os dados são armazenados em servidores localizados nos{" "}
                <span className="text-foreground font-medium">Estados Unidos (região us-east-1)</span>. Essas
                transferências são amparadas por cláusulas contratuais que asseguram nível de proteção
                equivalente ao exigido pela legislação brasileira, nos termos do Art. 33 da LGPD.
              </p>
            </div>
          </motion.section>

          <Divider />

          {/* 06. Retenção */}
          <motion.section id="retencao" initial="hidden" animate="show" custom={6} variants={fade} className="mb-12 scroll-mt-24">
            <SectionHeader index="06" title="Retenção e Eliminação" icon={Clock} />
            <div className="border border-border rounded-lg overflow-hidden">
              <div className="divide-y divide-border">
                {RETENTION.map((row) => (
                  <div key={row.label} className="flex flex-col sm:flex-row px-5 py-4 gap-1 sm:gap-6">
                    <span className="text-[13px] font-semibold text-foreground shrink-0 sm:w-64">{row.label}</span>
                    <span className="text-[13px] text-muted-foreground">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-4 text-[13px] text-muted-foreground/70 leading-relaxed">
              Prazos superiores podem ser aplicados quando exigidos por obrigação legal ou para o exercício
              regular de direitos em processos judiciais ou administrativos (Art. 16, LGPD).
            </p>
          </motion.section>

          <Divider />

          {/* 07. Direitos */}
          <motion.section id="direitos" initial="hidden" animate="show" custom={7} variants={fade} className="mb-12 scroll-mt-24">
            <SectionHeader index="07" title="Seus Direitos como Titular" icon={ShieldCheck} />
            <p className="text-[15px] text-muted-foreground leading-relaxed mb-6">
              O Art. 18 da LGPD garante a você, entre outros:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {RIGHTS.map(([right, desc]) => (
                <div key={right} className="flex gap-2.5 p-3 rounded-lg border border-border bg-card">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                  <p className="text-[13px] leading-relaxed">
                    <span className="font-semibold text-foreground">{right}:</span>{" "}
                    <span className="text-muted-foreground">{desc}</span>
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-card border border-border rounded-lg">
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

          <Divider />

          {/* 08. Segurança */}
          <motion.section id="seguranca" initial="hidden" animate="show" custom={8} variants={fade} className="mb-12 scroll-mt-24">
            <SectionHeader index="08" title="Segurança da Informação" icon={Lock} />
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

          <Divider />

          {/* 09. Incidentes */}
          <motion.section id="incidentes" initial="hidden" animate="show" custom={9} variants={fade} className="mb-12 scroll-mt-24">
            <SectionHeader index="09" title="Incidentes de Segurança" icon={AlertTriangle} />
            <div className="space-y-4 text-[15px] text-muted-foreground leading-relaxed">
              <p>
                Em caso de incidente de segurança que possa acarretar risco ou dano relevante aos titulares,
                comunicaremos a <span className="text-foreground font-medium">ANPD</span> e os titulares afetados
                em até <span className="text-foreground font-medium">3 (três) dias úteis</span> a contar do
                conhecimento do incidente, nos termos do Art. 48 da LGPD e da Resolução CD/ANPD nº 15/2024.
              </p>
            </div>
          </motion.section>

          <Divider />

          {/* 10. Alterações */}
          <motion.section id="alteracoes" initial="hidden" animate="show" custom={10} variants={fade} className="mb-12 scroll-mt-24">
            <SectionHeader index="10" title="Alterações nesta Política" icon={History} />
            <div className="space-y-4 text-[15px] text-muted-foreground leading-relaxed">
              <p>
                Podemos atualizar esta Política periodicamente. Alterações que ampliem o escopo de tratamento
                serão comunicadas aos usuários ativos com antecedência mínima de{" "}
                <span className="text-foreground font-medium">15 dias</span>, por e-mail ou notificação na
                plataforma. A data de vigência consta sempre no topo deste documento.
              </p>
            </div>
          </motion.section>

          <Divider />

          {/* 11. Contato e ANPD */}
          <motion.section id="contato" initial="hidden" animate="show" custom={11} variants={fade} className="scroll-mt-24">
            <SectionHeader index="11" title="Contato do Encarregado e ANPD" icon={Mail} />
            <p className="text-[15px] text-muted-foreground leading-relaxed mb-8">
              Para dúvidas ou solicitações sobre seus dados pessoais, fale diretamente com nosso DPO.
              Você também pode apresentar reclamação à{" "}
              <span className="text-foreground font-medium">Autoridade Nacional de Proteção de Dados (ANPD)</span>{" "}
              em{" "}
              <a
                href="https://www.gov.br/anpd"
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground font-medium underline underline-offset-4 decoration-border hover:decoration-primary transition-colors"
              >
                gov.br/anpd
              </a>.
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 p-6 bg-card border border-border rounded-lg">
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

          {/* Footer da página */}
          <div className="mt-20 pt-8 border-t border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex flex-wrap gap-4 text-[12px] text-muted-foreground/60">
              <Link to="/termos-de-uso" className="hover:text-foreground transition-colors">Termos de Uso</Link>
              <Link to="/direitos-lgpd" className="hover:text-foreground transition-colors">Direitos LGPD</Link>
              <Link to="/suporte" className="hover:text-foreground transition-colors">Suporte</Link>
            </div>
            <p className="text-[11px] text-muted-foreground/40">
              Desenvolvido por <a href="https://www.instagram.com/fcs_studio/" target="_blank" rel="noopener noreferrer" className="font-medium text-muted-foreground/50 hover:text-foreground transition-colors">FCS-STUDIO</a>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
