import { Shield, Mail, Lock, Server, FileText, ArrowLeft, ExternalLink, ShieldCheck } from "lucide-react";
import { motion, useScroll, useSpring } from "framer-motion";
import { Link } from "react-router-dom";

const SECTIONS = [
  { id: "coleta", title: "Coleta e Uso de Dados", icon: FileText },
  { id: "armazenamento", title: "Armazenamento Seguro", icon: Server },
  { id: "retencao", title: "Retenção de Informações", icon: Lock },
  { id: "contato", title: "Contato do Encarregado", icon: Mail },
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
              Transparência total sobre o que coletamos, como armazenamos e quais são seus direitos como titular de dados, em conformidade com a LGPD.
            </p>
            <div className="flex flex-wrap items-center gap-4 mt-6 text-[12px] text-muted-foreground/70">
              <span>
                Última atualização:{" "}
                <strong className="text-muted-foreground font-semibold">
                  {new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
                </strong>
              </span>
              <span className="w-1 h-1 rounded-full bg-muted-foreground/40" />
              <span>Lei nº 13.709/2018 (LGPD)</span>
            </div>
          </motion.div>

          {/* Seção 1 */}
          <motion.section
            id="coleta"
            initial="hidden"
            animate="show"
            custom={1}
            variants={fade}
            className="mb-12 scroll-mt-24"
          >
            <div className="flex items-center gap-3 mb-5">
              <div className="p-1.5 bg-muted rounded-md border border-border">
                <FileText className="w-4 h-4 text-muted-foreground" />
              </div>
              <h2 className="text-[13px] font-bold uppercase tracking-widest text-muted-foreground">
                01. Coleta e Uso de Dados
              </h2>
            </div>
            <div className="space-y-4 text-[15px] text-muted-foreground leading-relaxed">
              <p>
                Em conformidade com a{" "}
                <span className="text-foreground font-medium">
                  Lei Geral de Proteção de Dados Pessoais (LGPD)
                </span>
                , coletamos e processamos seus dados pessoais de forma transparente e apenas quando estritamente necessário para fornecer nossos serviços, ou mediante seu consentimento expresso.
              </p>
            </div>

            <div className="mt-6 border border-border rounded-lg overflow-hidden">
              <div className="px-5 py-3 bg-muted border-b border-border">
                <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/70">
                  Dados Coletados
                </p>
              </div>
              <div className="divide-y divide-border">
                {[
                  {
                    label: "Identificação",
                    value: "Nome, e-mail e telefone, utilizados para criação de conta e contato B2B.",
                  },
                  {
                    label: "Financeiros",
                    value: "Dados de faturamento, processados apenas via gateways criptografados.",
                  },
                  {
                    label: "Navegação",
                    value: "Endereço IP e cookies de sessão, usados exclusivamente para segurança.",
                  },
                ].map((row) => (
                  <div key={row.label} className="flex flex-col sm:flex-row px-5 py-4 gap-2 sm:gap-6">
                    <span className="text-[13px] font-semibold text-foreground shrink-0 w-28">
                      {row.label}
                    </span>
                    <span className="text-[13px] text-muted-foreground">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.section>

          <div className="border-t border-border my-10" />

          {/* Seção 2 */}
          <motion.section
            id="armazenamento"
            initial="hidden"
            animate="show"
            custom={2}
            variants={fade}
            className="mb-12 scroll-mt-24"
          >
            <div className="flex items-center gap-3 mb-5">
              <div className="p-1.5 bg-muted rounded-md border border-border">
                <Server className="w-4 h-4 text-muted-foreground" />
              </div>
              <h2 className="text-[13px] font-bold uppercase tracking-widest text-muted-foreground">
                02. Armazenamento Seguro
              </h2>
            </div>
            <div className="space-y-4 text-[15px] text-muted-foreground leading-relaxed">
              <p>
                A infraestrutura da KLIA HUB é projetada com mentalidade{" "}
                <strong className="text-foreground font-semibold">Security-by-Design</strong>. Seus dados são processados em servidores de alta disponibilidade (AWS, Vercel, Supabase), com criptografia ponta a ponta, com TLS 1.3 em trânsito e AES-256 em repouso.
              </p>
              <p>
                Transferências internacionais ocorrem exclusivamente com provedores de proteção adequada, amparadas pelas Cláusulas Contratuais Padrão reconhecidas pelas autoridades.
              </p>
            </div>
          </motion.section>

          <div className="border-t border-border my-10" />

          {/* Seção 3 */}
          <motion.section
            id="retencao"
            initial="hidden"
            animate="show"
            custom={3}
            variants={fade}
            className="mb-12 scroll-mt-24"
          >
            <div className="flex items-center gap-3 mb-5">
              <div className="p-1.5 bg-muted rounded-md border border-border">
                <Lock className="w-4 h-4 text-muted-foreground" />
              </div>
              <h2 className="text-[13px] font-bold uppercase tracking-widest text-muted-foreground">
                03. Retenção de Informações
              </h2>
            </div>
            <div className="space-y-4 text-[15px] text-muted-foreground leading-relaxed">
              <p>
                Aplicamos o princípio da{" "}
                <span className="text-foreground font-medium">minimização de dados</span>: ao encerrar seu vínculo conosco, os dados são automaticamente deletados ou irreversivelmente anonimizados, exceto quando a retenção for exigida por obrigações legais (registros financeiros e fiscais: até 5 anos).
              </p>
            </div>
          </motion.section>

          <div className="border-t border-border my-10" />

          {/* Seção 4 — CTA */}
          <motion.section
            id="contato"
            initial="hidden"
            animate="show"
            custom={4}
            variants={fade}
            className="scroll-mt-24"
          >
            <div className="flex items-center gap-3 mb-5">
              <div className="p-1.5 bg-muted rounded-md border border-border">
                <Mail className="w-4 h-4 text-muted-foreground" />
              </div>
              <h2 className="text-[13px] font-bold uppercase tracking-widest text-muted-foreground">
                04. Contato do Encarregado (DPO)
              </h2>
            </div>
            <p className="text-[15px] text-muted-foreground leading-relaxed mb-8">
              Você tem o direito de acessar, retificar, portar e deletar seus dados a qualquer momento. Para exercer qualquer direito previsto na LGPD, entre em contato diretamente com nosso DPO.
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 p-6 bg-card border border-border rounded-lg">
              <div>
                <p className="text-[14px] font-semibold text-foreground mb-0.5">Fale diretamente com o DPO</p>
                <p className="text-[13px] text-muted-foreground">Respondemos em até 15 dias úteis conforme a LGPD.</p>
              </div>
              <a
                href="mailto:privacidade@kliahub.com"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground text-[13px] font-semibold rounded-md hover:bg-primary/90 transition-colors whitespace-nowrap"
              >
                <Mail className="w-4 h-4" />
                privacidade@kliahub.com
              </a>
            </div>
          </motion.section>

          {/* Footer da página */}
          <div className="mt-20 pt-8 border-t border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex flex-wrap gap-4 text-[12px] text-muted-foreground/60">
              <Link to="/termos-de-uso" className="hover:text-foreground transition-colors">Termos de Uso</Link>
              <Link to="/direitos-lgpd" className="hover:text-foreground transition-colors">Direitos LGPD</Link>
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
