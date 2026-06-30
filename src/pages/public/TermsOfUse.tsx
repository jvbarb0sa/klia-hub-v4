import { Scale, FileText, CheckCircle, AlertCircle, ArrowLeft, ExternalLink, Shield, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, useScroll, useSpring } from "framer-motion";

const SECTIONS = [
  { id: "aceitacao", title: "Aceitação dos Termos", icon: CheckCircle },
  { id: "regras", title: "Regras de Utilização", icon: FileText },
  { id: "propriedade", title: "Propriedade Intelectual", icon: AlertCircle },
  { id: "responsabilidade", title: "Limitação de Responsabilidade", icon: Scale },
];

const fade = {
  hidden: { opacity: 0, y: 12 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: "easeOut", delay: i * 0.06 },
  }),
};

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
              Ao usar a plataforma KLIA HUB, você concorda com as diretrizes abaixo. Leia com atenção, pois são curtas, objetivas e feitas para proteger todos os lados.
            </p>
            <div className="flex flex-wrap items-center gap-4 mt-6 text-[12px] text-muted-foreground/70">
              <span>
                Última atualização:{" "}
                <strong className="text-muted-foreground font-semibold">
                  {new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
                </strong>
              </span>
              <span className="w-1 h-1 rounded-full bg-muted-foreground/40" />
              <span>B2B (Uso Corporativo)</span>
            </div>
          </motion.div>

          {/* Seção 1 */}
          <motion.section
            id="aceitacao"
            initial="hidden"
            animate="show"
            custom={1}
            variants={fade}
            className="mb-12 scroll-mt-24"
          >
            <div className="flex items-center gap-3 mb-5">
              <div className="p-1.5 bg-muted rounded-md border border-border">
                <CheckCircle className="w-4 h-4 text-muted-foreground" />
              </div>
              <h2 className="text-[13px] font-bold uppercase tracking-widest text-muted-foreground">
                01. Aceitação dos Termos
              </h2>
            </div>
            <div className="text-[15px] text-muted-foreground leading-relaxed">
              <p>
                Ao acessar e utilizar a infraestrutura da plataforma{" "}
                <span className="text-foreground font-medium">KLIA HUB</span>, você concorda em cumprir e ficar formalmente vinculado a estes Termos de Uso. Caso não concorde com qualquer disposição, recomendamos a suspensão imediata do uso do sistema.
              </p>
            </div>
          </motion.section>

          <div className="border-t border-border my-10" />

          {/* Seção 2 */}
          <motion.section
            id="regras"
            initial="hidden"
            animate="show"
            custom={2}
            variants={fade}
            className="mb-12 scroll-mt-24"
          >
            <div className="flex items-center gap-3 mb-5">
              <div className="p-1.5 bg-muted rounded-md border border-border">
                <FileText className="w-4 h-4 text-muted-foreground" />
              </div>
              <h2 className="text-[13px] font-bold uppercase tracking-widest text-muted-foreground">
                02. Regras de Utilização
              </h2>
            </div>
            <p className="text-[15px] text-muted-foreground leading-relaxed mb-6">
              A arquitetura da KLIA HUB foi desenvolvida exclusivamente para{" "}
              <strong className="text-foreground font-semibold">aplicações corporativas (B2B)</strong>. Ao utilizar, você se compromete com as seguintes diretrizes:
            </p>
            <div className="border border-border rounded-lg overflow-hidden">
              <div className="divide-y divide-border">
                {[
                  {
                    n: "01",
                    text: "Manter a exatidão das informações cadastrais, essenciais para a validade dos contratos.",
                  },
                  {
                    n: "02",
                    text: "Zelar pelo sigilo das credenciais de acesso, atuando de forma ativa contra vazamentos.",
                  },
                  {
                    n: "03",
                    text: "Abster-se de práticas de engenharia reversa, scraping massivo ou sobrecarga deliberada da infraestrutura.",
                  },
                ].map((item) => (
                  <div key={item.n} className="flex items-start gap-5 px-5 py-4">
                    <span className="text-[11px] font-bold text-muted-foreground/50 font-mono mt-0.5 shrink-0 w-6">
                      {item.n}
                    </span>
                    <span className="text-[13px] text-muted-foreground leading-relaxed">{item.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.section>

          <div className="border-t border-border my-10" />

          {/* Seção 3 */}
          <motion.section
            id="propriedade"
            initial="hidden"
            animate="show"
            custom={3}
            variants={fade}
            className="mb-12 scroll-mt-24"
          >
            <div className="flex items-center gap-3 mb-5">
              <div className="p-1.5 bg-muted rounded-md border border-border">
                <AlertCircle className="w-4 h-4 text-muted-foreground" />
              </div>
              <h2 className="text-[13px] font-bold uppercase tracking-widest text-muted-foreground">
                03. Propriedade Intelectual
              </h2>
            </div>
            <div className="text-[15px] text-muted-foreground leading-relaxed">
              <p>
                Toda a matriz tecnológica, interfaces, algoritmos, logotipos e fluxos de dados pertencem exclusivamente à KLIA HUB ou a seus parceiros devidamente licenciados. É expressamente proibida a cópia, bifurcação ou revenda do serviço.
              </p>
            </div>
          </motion.section>

          <div className="border-t border-border my-10" />

          {/* Seção 4 */}
          <motion.section
            id="responsabilidade"
            initial="hidden"
            animate="show"
            custom={4}
            variants={fade}
            className="scroll-mt-24"
          >
            <div className="flex items-center gap-3 mb-5">
              <div className="p-1.5 bg-muted rounded-md border border-border">
                <Scale className="w-4 h-4 text-muted-foreground" />
              </div>
              <h2 className="text-[13px] font-bold uppercase tracking-widest text-muted-foreground">
                04. Limitação de Responsabilidade
              </h2>
            </div>
            <p className="text-[15px] text-muted-foreground leading-relaxed mb-8">
              Não nos responsabilizamos por danos indiretos, lucros cessantes ou interrupções decorrentes de força maior, instabilidade global de nuvem ou intervenções governamentais.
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

          {/* Footer da página */}
          <div className="mt-20 pt-8 border-t border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex flex-wrap gap-4 text-[12px] text-muted-foreground/60">
              <Link to="/politica-de-privacidade" className="hover:text-foreground transition-colors">Política de Privacidade</Link>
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
