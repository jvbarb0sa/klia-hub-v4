import {
  ShieldCheck,
  UserCog,
  Download,
  Trash2,
  AlertTriangle,
  ArrowLeft,
  Shield,
  FileText,
  BadgeCheck,
  EyeOff,
  Share2,
  Undo2,
  Bot,
} from "lucide-react";
import { Link } from "react-router-dom";
import { motion, useScroll, useSpring } from "framer-motion";
import { LEGAL } from "@/config/legal";

const RIGHTS = [
  {
    id: "confirmacao",
    icon: BadgeCheck,
    title: "Confirmação e Acesso",
    subtitle: "Art. 18, I e II (LGPD)",
    description:
      "Saiba se tratamos seus dados pessoais e receba uma cópia completa de tudo o que mantemos sobre você na plataforma.",
    action: "Solicitar acesso",
    subject: "LGPD - Confirmação e Acesso aos Dados",
  },
  {
    id: "correcao",
    icon: UserCog,
    title: "Correção",
    subtitle: "Art. 18, III (LGPD)",
    description:
      "Notou algo incorreto, incompleto ou desatualizado? Você tem o direito de exigir a retificação imediata dos seus dados no sistema.",
    action: "Solicitar correção",
    subject: "LGPD - Solicitação de Correção de Dados",
  },
  {
    id: "anonimizacao",
    icon: EyeOff,
    title: "Anonimização e Bloqueio",
    subtitle: "Art. 18, IV (LGPD)",
    description:
      "Solicite a anonimização, bloqueio ou eliminação de dados desnecessários, excessivos ou tratados em desconformidade com a LGPD.",
    action: "Solicitar anonimização",
    subject: "LGPD - Solicitação de Anonimização ou Bloqueio",
  },
  {
    id: "portabilidade",
    icon: Download,
    title: "Portabilidade",
    subtitle: "Art. 18, V (LGPD)",
    description:
      "Requisite um arquivo estruturado com todos os seus dados gerados na plataforma para levar a outro fornecedor de sua escolha.",
    action: "Exportar dados",
    subject: "LGPD - Solicitação de Portabilidade",
  },
  {
    id: "informacao",
    icon: Share2,
    title: "Informação sobre Compartilhamento",
    subtitle: "Art. 18, VII (LGPD)",
    description:
      "Saiba exatamente com quais entidades públicas e privadas compartilhamos os seus dados e para qual finalidade.",
    action: "Solicitar informações",
    subject: "LGPD - Informação sobre Compartilhamento de Dados",
  },
  {
    id: "revogacao",
    icon: Undo2,
    title: "Revogação do Consentimento",
    subtitle: "Art. 18, IX (LGPD)",
    description:
      "Revogue a qualquer momento o consentimento dado para analytics ou outros tratamentos — sem prejuízo ao uso da plataforma. Dica: as preferências de analytics podem ser alteradas na hora pelo ícone de escudo na tela de login.",
    action: "Revogar consentimento",
    subject: "LGPD - Revogação de Consentimento",
  },
  {
    id: "revisao",
    icon: Bot,
    title: "Revisão de Decisões Automatizadas",
    subtitle: "Art. 20 (LGPD)",
    description:
      "Solicite a revisão humana de decisões tomadas unicamente com base em tratamento automatizado que afetem seus interesses.",
    action: "Solicitar revisão",
    subject: "LGPD - Revisão de Decisão Automatizada",
  },
];

const fade = {
  hidden: { opacity: 0, y: 12 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: "easeOut", delay: i * 0.06 },
  }),
};

function buildMailTo(subject: string) {
  return `mailto:${LEGAL.dpoEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
    "Olá,\n\nGostaria de exercer meu direito como titular de dados.\n\nNome:\nE-mail cadastrado:\n\nSolicitação:\n"
  )}`;
}

export default function LgpdRights() {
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
        {/* Sidebar */}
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
                  className="flex items-center gap-2.5 px-2 py-1.5 rounded-md text-[13px] text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  Termos de Uso
                </Link>

                <Link
                  to="/direitos-lgpd"
                  className="flex items-center gap-2.5 px-2 py-1.5 rounded-md text-[13px] font-medium text-foreground bg-muted"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  Seus Direitos LGPD
                </Link>

                <div className="ml-5 pl-2 border-l border-border/50 py-2 space-y-1">
                  {[...RIGHTS, { id: "esquecimento", title: "Direito ao Esquecimento" }].map((r) => (
                    <a
                      key={r.id}
                      href={`#${r.id}`}
                      className="block px-2 py-1 text-[13px] text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {r.title}
                    </a>
                  ))}
                </div>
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
                <ShieldCheck className="w-5 h-5 text-primary" />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-primary">
                Direitos do Titular
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground leading-tight mb-4">
              Você no controle<br className="hidden sm:block" /> dos seus dados
            </h1>
            <p className="text-[15px] text-muted-foreground leading-relaxed max-w-xl">
              A LGPD garante direitos fundamentais sobre suas informações. Aqui você encontra como exercer
              cada um deles de forma direta e objetiva. Respondemos a toda solicitação em até{" "}
              <strong className="text-foreground font-semibold">15 dias</strong>, conforme o Art. 19 da LGPD.
            </p>
            <div className="flex flex-wrap items-center gap-4 mt-6 text-[12px] text-muted-foreground/70">
              <span>Lei nº <strong className="text-muted-foreground font-semibold">13.709/2018</strong> (LGPD)</span>
              <span className="w-1 h-1 rounded-full bg-muted-foreground/40" />
              <span>Arts. 18, 19 e 20 (Direitos do Titular)</span>
            </div>
          </motion.div>

          {/* Cards de direitos */}
          <motion.div
            initial="hidden"
            animate="show"
            custom={1}
            variants={fade}
            className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-12"
          >
            {RIGHTS.map((right) => (
              <div
                key={right.id}
                id={right.id}
                className="flex flex-col justify-between p-6 bg-card border border-border rounded-lg hover:border-primary/30 transition-colors scroll-mt-24"
              >
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-1.5 bg-muted rounded-md border border-border">
                      <right.icon className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-[14px] font-semibold text-foreground">{right.title}</p>
                      <p className="text-[11px] text-muted-foreground/60 font-mono">{right.subtitle}</p>
                    </div>
                  </div>
                  <p className="text-[13px] text-muted-foreground leading-relaxed mb-6">
                    {right.description}
                  </p>
                </div>
                <a
                  href={buildMailTo(right.subject)}
                  className="inline-flex items-center text-[13px] font-semibold text-primary hover:text-primary/80 transition-colors"
                >
                  {right.action} →
                </a>
              </div>
            ))}
          </motion.div>

          <div className="border-t border-border my-10" />

          {/* Direito ao Esquecimento — destaque */}
          <motion.section
            id="esquecimento"
            initial="hidden"
            animate="show"
            custom={2}
            variants={fade}
            className="scroll-mt-24"
          >
            <div className="flex items-center gap-3 mb-5">
              <div className="p-1.5 bg-destructive/10 rounded-md border border-destructive/20">
                <Trash2 className="w-4 h-4 text-destructive" />
              </div>
              <h2 className="text-[13px] font-bold uppercase tracking-widest text-muted-foreground">
                Direito ao Esquecimento · Art. 18, VI
              </h2>
            </div>

            <p className="text-[15px] text-muted-foreground leading-relaxed mb-6">
              Você pode solicitar a eliminação irreversível da sua conta e de todos os dados pessoais
              associados dos nossos servidores.
            </p>

            <div className="flex items-start gap-3 p-4 bg-card border border-destructive/25 rounded-lg mb-8">
              <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
              <p className="text-[13px] text-muted-foreground leading-relaxed">
                <strong className="text-foreground font-semibold">Atenção:</strong> Algumas informações podem
                ser retidas para cumprimento de obrigações legais, regulatórias ou fiscais da{" "}
                {LEGAL.companyName} (Art. 16, I, LGPD). A eliminação dos demais dados ocorre em até 30 dias
                após a confirmação do pedido.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href={buildMailTo("LGPD - Solicitação de Exclusão de Conta")}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-destructive text-destructive-foreground text-[13px] font-semibold rounded-md hover:bg-destructive/90 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Solicitar Exclusão
              </a>
              <Link
                to="/politica-de-privacidade"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 border border-border bg-background hover:bg-muted text-[13px] font-semibold rounded-md transition-colors"
              >
                Ler a Política de Privacidade
              </Link>
            </div>
          </motion.section>

          {/* Como funciona */}
          <div className="mt-12 p-5 bg-card border border-border rounded-lg">
            <p className="text-[13px] text-muted-foreground leading-relaxed">
              <strong className="text-foreground font-semibold">Como funciona:</strong> toda solicitação é
              enviada ao nosso Encarregado (DPO) em{" "}
              <a href={`mailto:${LEGAL.dpoEmail}`} className="text-foreground font-medium underline underline-offset-4 decoration-border hover:decoration-primary transition-colors">
                {LEGAL.dpoEmail}
              </a>. Para sua segurança, confirmamos a identidade do solicitante antes de qualquer
              alteração ou exclusão de dados. Você também pode registrar reclamação na{" "}
              <a href="https://www.gov.br/anpd" target="_blank" rel="noopener noreferrer" className="text-foreground font-medium underline underline-offset-4 decoration-border hover:decoration-primary transition-colors">
                ANPD
              </a>.
            </p>
          </div>

          {/* Footer */}
          <div className="mt-20 pt-8 border-t border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex flex-wrap gap-4 text-[12px] text-muted-foreground/60">
              <Link to="/politica-de-privacidade" className="hover:text-foreground transition-colors">Política de Privacidade</Link>
              <Link to="/termos-de-uso" className="hover:text-foreground transition-colors">Termos de Uso</Link>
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
