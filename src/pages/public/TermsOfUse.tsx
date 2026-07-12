import {
  Scale,
  FileText,
  CheckCircle,
  ArrowLeft,
  Shield,
  ShieldCheck,
  KeyRound,
  ListChecks,
  MessageSquareWarning,
  Copyright,
  Activity,
  Ban,
  History,
  Gavel,
  Mail,
} from "lucide-react";
import { Link } from "react-router-dom";
import { motion, useScroll, useSpring } from "framer-motion";
import { LEGAL } from "@/config/legal";

const SECTIONS = [
  { id: "aceitacao", title: "Objeto e Aceitação", icon: CheckCircle },
  { id: "acesso", title: "Acesso e Credenciais", icon: KeyRound },
  { id: "uso", title: "Uso Aceitável", icon: ListChecks },
  { id: "conteudo", title: "Conteúdo do Usuário", icon: MessageSquareWarning },
  { id: "propriedade", title: "Propriedade Intelectual", icon: Copyright },
  { id: "disponibilidade", title: "Disponibilidade", icon: Activity },
  { id: "responsabilidade", title: "Limitação de Responsabilidade", icon: Scale },
  { id: "lgpd", title: "Privacidade e LGPD", icon: Shield },
  { id: "suspensao", title: "Suspensão e Encerramento", icon: Ban },
  { id: "alteracoes", title: "Alterações", icon: History },
  { id: "foro", title: "Lei Aplicável e Foro", icon: Gavel },
];

const FORBIDDEN = [
  "Compartilhar credenciais de acesso com terceiros não autorizados",
  "Criar contas automatizadas, bots ou scrapers",
  "Tentar acessar contas de outros usuários ou dados de outros projetos",
  "Praticar engenharia reversa ou sobrecarregar deliberadamente a infraestrutura",
];

const ALLOWED = [
  "Gestão e acompanhamento de obras e projetos contratados junto à KL Engenharia",
  "Comunicação entre equipe interna e clientes sobre o andamento dos projetos",
  "Upload e visualização de documentos de obra",
  "Aprovação de etapas, orçamentos e decisões de projeto",
  "Consulta a cronogramas, custos e equipe",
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

export default function TermsOfUse() {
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
        {/* Sidebar índice */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-6">
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/50 mb-4 px-2">
                Menu Legal
              </p>

              <div className="space-y-0.5">
                <Link
                  to="/politica-de-privacidade"
                  className="flex items-center gap-2.5 px-2 py-1.5 rounded-md text-[13px] text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                >
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  Política de Privacidade
                </Link>

                <Link
                  to="/termos-de-uso"
                  className="flex items-center gap-2.5 px-2 py-1.5 rounded-md text-[13px] font-medium text-foreground bg-muted"
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  Termos de Uso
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

        {/* Conteúdo */}
        <main className="min-w-0">
          {/* Hero */}
          <motion.div
            initial="hidden"
            animate="show"
            custom={0}
            variants={fade}
            className="mb-14"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-primary/10 rounded-lg border border-primary/15">
                <Scale className="w-5 h-5 text-primary" />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-primary">
                Termos de Uso
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground leading-tight mb-4">
              Regras claras para<br className="hidden sm:block" /> uma relação corporativa
            </h1>
            <p className="text-[15px] text-muted-foreground leading-relaxed max-w-xl">
              Ao acessar ou utilizar o {LEGAL.appName}, você declara ter lido, compreendido e concordado
              com estes Termos e com a nossa{" "}
              <Link to="/politica-de-privacidade" className="text-foreground font-medium underline underline-offset-4 decoration-border hover:decoration-primary transition-colors">
                Política de Privacidade
              </Link>. Se não concordar, não utilize a plataforma.
            </p>
            <div className="flex flex-wrap items-center gap-4 mt-6 text-[12px] text-muted-foreground/70">
              <span>
                Última atualização:{" "}
                <strong className="text-muted-foreground font-semibold">{LEGAL.termsLastUpdated}</strong>
              </span>
              <span className="w-1 h-1 rounded-full bg-muted-foreground/40" />
              <span>B2B (Uso Corporativo)</span>
            </div>
          </motion.div>

          {/* 01. Objeto e Aceitação */}
          <motion.section id="aceitacao" initial="hidden" animate="show" custom={1} variants={fade} className="mb-12 scroll-mt-24">
            <SectionHeader index="01" title="Objeto e Aceitação" icon={CheckCircle} />
            <div className="space-y-4 text-[15px] text-muted-foreground leading-relaxed">
              <p>
                Estes Termos regulam o acesso e o uso do{" "}
                <span className="text-foreground font-medium">{LEGAL.appName}</span>, plataforma digital de gestão
                de obras desenvolvida e operada por{" "}
                <span className="text-foreground font-medium">{LEGAL.companyName}</span> ("KL Engenharia" ou "nós").
                São partes deste contrato a KL Engenharia e o usuário pessoa física ou o representante legal
                da pessoa jurídica que acessa a plataforma ("Usuário").
              </p>
              <p>
                Ao acessar e utilizar a plataforma, você concorda em cumprir e ficar formalmente vinculado a
                estes Termos. Caso não concorde com qualquer disposição, deve suspender imediatamente o uso do sistema.
              </p>
            </div>
          </motion.section>

          <Divider />

          {/* 02. Acesso e Credenciais */}
          <motion.section id="acesso" initial="hidden" animate="show" custom={2} variants={fade} className="mb-12 scroll-mt-24">
            <SectionHeader index="02" title="Acesso e Credenciais" icon={KeyRound} />
            <p className="text-[15px] text-muted-foreground leading-relaxed mb-6">
              O acesso ao {LEGAL.appName} é restrito a usuários{" "}
              <span className="text-foreground font-medium">previamente cadastrados</span> pela KL Engenharia
              ou por cliente devidamente contratado. O Usuário é responsável pela guarda e sigilo de suas
              credenciais — atividades realizadas com elas são de sua responsabilidade. É vedado:
            </p>
            <div className="border border-border rounded-lg overflow-hidden">
              <div className="divide-y divide-border">
                {FORBIDDEN.map((item, i) => (
                  <div key={item} className="flex items-start gap-5 px-5 py-4">
                    <span className="text-[11px] font-bold text-destructive/60 font-mono mt-0.5 shrink-0 w-6">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="text-[13px] text-muted-foreground leading-relaxed">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.section>

          <Divider />

          {/* 03. Uso Aceitável */}
          <motion.section id="uso" initial="hidden" animate="show" custom={3} variants={fade} className="mb-12 scroll-mt-24">
            <SectionHeader index="03" title="Uso Aceitável" icon={ListChecks} />
            <p className="text-[15px] text-muted-foreground leading-relaxed mb-6">
              A plataforma foi desenvolvida exclusivamente para{" "}
              <span className="text-foreground font-medium">aplicações corporativas (B2B)</span> e deve ser
              utilizada para:
            </p>
            <ul className="space-y-2.5">
              {ALLOWED.map((item) => (
                <li key={item} className="flex gap-3 text-[13px] text-muted-foreground leading-relaxed">
                  <span className="text-primary mt-0.5 shrink-0">✓</span>
                  {item}
                </li>
              ))}
            </ul>
          </motion.section>

          <Divider />

          {/* 04. Conteúdo do Usuário */}
          <motion.section id="conteudo" initial="hidden" animate="show" custom={4} variants={fade} className="mb-12 scroll-mt-24">
            <SectionHeader index="04" title="Conteúdo do Usuário" icon={MessageSquareWarning} />
            <div className="space-y-4 text-[15px] text-muted-foreground leading-relaxed">
              <p>
                Todo conteúdo inserido na plataforma (mensagens, documentos, comentários, aprovações) é de
                responsabilidade do Usuário que o inseriu. Ao publicar, o Usuário declara que possui autorização
                para compartilhar o conteúdo, que ele não viola direitos de terceiros e que não é ilegal,
                difamatório, discriminatório ou prejudicial.
              </p>
              <p>
                A KL Engenharia reserva-se o direito de remover conteúdo que viole estes Termos, sem aviso prévio.
              </p>
            </div>
          </motion.section>

          <Divider />

          {/* 05. Propriedade Intelectual */}
          <motion.section id="propriedade" initial="hidden" animate="show" custom={5} variants={fade} className="mb-12 scroll-mt-24">
            <SectionHeader index="05" title="Propriedade Intelectual" icon={Copyright} />
            <div className="space-y-4 text-[15px] text-muted-foreground leading-relaxed">
              <p>
                Todo o código-fonte, design, marca, logotipos, interfaces, relatórios e funcionalidades do{" "}
                {LEGAL.appName} são de propriedade exclusiva da KL Engenharia ou de parceiros devidamente
                licenciados, protegidos pela <span className="text-foreground font-medium">Lei nº 9.610/98</span>{" "}
                (Direitos Autorais) e pela <span className="text-foreground font-medium">Lei nº 9.279/96</span>{" "}
                (Propriedade Industrial).
              </p>
              <p>
                É vedado reproduzir, modificar, distribuir, sublicenciar, revender, realizar engenharia reversa
                ou criar obras derivadas sem autorização expressa e por escrito.
              </p>
            </div>
          </motion.section>

          <Divider />

          {/* 06. Disponibilidade */}
          <motion.section id="disponibilidade" initial="hidden" animate="show" custom={6} variants={fade} className="mb-12 scroll-mt-24">
            <SectionHeader index="06" title="Disponibilidade do Serviço" icon={Activity} />
            <div className="space-y-4 text-[15px] text-muted-foreground leading-relaxed">
              <p>
                Envidamos os melhores esforços para manter a plataforma disponível 24 horas por dia, 7 dias por
                semana, mas não garantimos disponibilidade ininterrupta. Podem ocorrer indisponibilidades por
                manutenções programadas (comunicadas com antecedência mínima de 24h), falhas de infraestrutura
                de terceiros (AWS, Supabase, Vercel) ou casos fortuitos e de força maior.
              </p>
            </div>
          </motion.section>

          <Divider />

          {/* 07. Limitação de Responsabilidade */}
          <motion.section id="responsabilidade" initial="hidden" animate="show" custom={7} variants={fade} className="mb-12 scroll-mt-24">
            <SectionHeader index="07" title="Limitação de Responsabilidade" icon={Scale} />
            <div className="space-y-4 text-[15px] text-muted-foreground leading-relaxed">
              <p>
                Na máxima extensão permitida pela lei brasileira, a KL Engenharia não será responsável por danos
                indiretos, incidentais, especiais ou consequentes decorrentes do uso ou da impossibilidade de uso
                da plataforma, incluindo lucros cessantes, perda de dados ou interrupção de negócios.
              </p>
              <p>
                A responsabilidade total da KL Engenharia por qualquer reclamação relacionada a estes Termos fica
                limitada ao valor pago pelo Usuário nos 12 (doze) meses anteriores ao evento.
              </p>
            </div>
          </motion.section>

          <Divider />

          {/* 08. Privacidade e LGPD */}
          <motion.section id="lgpd" initial="hidden" animate="show" custom={8} variants={fade} className="mb-12 scroll-mt-24">
            <SectionHeader index="08" title="Privacidade e Proteção de Dados" icon={Shield} />
            <p className="text-[15px] text-muted-foreground leading-relaxed mb-8">
              O tratamento de dados pessoais é regido pela nossa Política de Privacidade, incorporada a estes
              Termos por referência. Em caso de conflito, prevalece a Política de Privacidade no que concerne
              ao tratamento de dados pessoais.
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 p-6 bg-card border border-border rounded-lg">
              <div>
                <p className="text-[14px] font-semibold text-foreground mb-0.5">Proteção de Dados</p>
                <p className="text-[13px] text-muted-foreground">Entenda suas garantias e obrigações da LGPD.</p>
              </div>
              <Link
                to="/politica-de-privacidade"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 border border-border bg-background hover:border-primary hover:text-primary text-[13px] font-semibold rounded-md transition-colors whitespace-nowrap"
              >
                Ler Política de Privacidade
              </Link>
            </div>
          </motion.section>

          <Divider />

          {/* 09. Suspensão e Encerramento */}
          <motion.section id="suspensao" initial="hidden" animate="show" custom={9} variants={fade} className="mb-12 scroll-mt-24">
            <SectionHeader index="09" title="Suspensão e Encerramento" icon={Ban} />
            <div className="space-y-4 text-[15px] text-muted-foreground leading-relaxed">
              <p>
                A KL Engenharia pode suspender ou encerrar o acesso do Usuário, sem aviso prévio, em caso de
                violação destes Termos ou da Política de Privacidade, uso que coloque em risco a segurança da
                plataforma ou de outros usuários, encerramento do contrato que originou o acesso, ou por
                determinação legal ou judicial.
              </p>
              <p>
                O Usuário pode solicitar o encerramento de sua conta a qualquer momento pelo e-mail{" "}
                <a href={`mailto:${LEGAL.dpoEmail}`} className="text-foreground font-medium underline underline-offset-4 decoration-border hover:decoration-primary transition-colors">
                  {LEGAL.dpoEmail}
                </a>{" "}
                ou pela página{" "}
                <Link to="/direitos-lgpd" className="text-foreground font-medium underline underline-offset-4 decoration-border hover:decoration-primary transition-colors">
                  Seus Direitos LGPD
                </Link>.
              </p>
            </div>
          </motion.section>

          <Divider />

          {/* 10. Alterações */}
          <motion.section id="alteracoes" initial="hidden" animate="show" custom={10} variants={fade} className="mb-12 scroll-mt-24">
            <SectionHeader index="10" title="Alterações dos Termos" icon={History} />
            <div className="space-y-4 text-[15px] text-muted-foreground leading-relaxed">
              <p>
                Podemos modificar estes Termos a qualquer momento. Mudanças materiais serão comunicadas aos
                usuários ativos com <span className="text-foreground font-medium">15 dias de antecedência</span>.
                O uso continuado da plataforma após a vigência das alterações implica aceitação dos novos Termos.
              </p>
            </div>
          </motion.section>

          <Divider />

          {/* 11. Lei Aplicável e Foro */}
          <motion.section id="foro" initial="hidden" animate="show" custom={11} variants={fade} className="scroll-mt-24">
            <SectionHeader index="11" title="Lei Aplicável e Foro" icon={Gavel} />
            <p className="text-[15px] text-muted-foreground leading-relaxed mb-8">
              Estes Termos são regidos pelas leis da{" "}
              <span className="text-foreground font-medium">República Federativa do Brasil</span>. Fica eleito o
              foro da comarca de <span className="text-foreground font-medium">{LEGAL.forum}</span> para dirimir
              quaisquer controvérsias, com renúncia expressa a qualquer outro, por mais privilegiado que seja.
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 p-6 bg-card border border-border rounded-lg">
              <div>
                <p className="text-[14px] font-semibold text-foreground mb-0.5">Dúvidas sobre estes Termos?</p>
                <p className="text-[13px] text-muted-foreground">Fale com a nossa equipe pelo canal oficial.</p>
              </div>
              <a
                href={`mailto:${LEGAL.supportEmail}`}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 border border-border bg-background hover:border-primary hover:text-primary text-[13px] font-semibold rounded-md transition-colors whitespace-nowrap"
              >
                <Mail className="w-4 h-4" />
                {LEGAL.supportEmail}
              </a>
            </div>
          </motion.section>

          {/* Footer da página */}
          <div className="mt-20 pt-8 border-t border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex flex-wrap gap-4 text-[12px] text-muted-foreground/60">
              <Link to="/politica-de-privacidade" className="hover:text-foreground transition-colors">Política de Privacidade</Link>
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
