import { Scale, FileText, CheckCircle, AlertCircle, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

export default function TermsOfUse() {
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-background relative pt-12 pb-24 selection:bg-primary/20">
      {/* Glow / Ambient background */}
      <div className="pointer-events-none fixed inset-0 flex justify-center z-0 overflow-hidden">
        <div className="w-[800px] h-[400px] bg-primary/10 blur-[120px] rounded-full translate-y-[-50%] opacity-50 dark:opacity-30" />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="space-y-6 text-center mb-24"
        >
          <div className="inline-flex items-center justify-center p-4 bg-primary/5 border border-primary/10 rounded-3xl mb-2 backdrop-blur-sm shadow-[0_0_40px_-10px_rgba(var(--primary),0.3)]">
            <Scale className="w-10 h-10 text-primary" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-6xl/tight">
            Termos de Uso
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto font-medium">
            Regras claras para uma relação corporativa transparente, ética e de alta performance.
          </p>
          <div className="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-muted/30 border border-border/50 text-xs font-semibold text-muted-foreground uppercase tracking-widest mt-4">
            Atualizado em: {new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
          </div>
        </motion.div>

        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="space-y-8"
        >
          <motion.section variants={itemVariants} className="group bg-card/40 hover:bg-card/60 border border-border/40 hover:border-primary/20 p-8 sm:p-10 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300 backdrop-blur-sm">
            <h2 className="text-2xl font-bold text-foreground flex items-center gap-4 mb-6">
              <div className="p-2.5 bg-primary/10 rounded-xl group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-300">
                <CheckCircle className="w-6 h-6 text-primary" />
              </div>
              1. Aceitação dos Termos
            </h2>
            <div className="space-y-5 text-muted-foreground leading-relaxed">
              <p>
                Ao acessar e utilizar a infraestrutura da plataforma <span className="text-foreground font-medium">KLIA HUB</span>, 
                você concorda em cumprir e ficar formalmente vinculado a estes Termos de Uso. Caso não concorde com qualquer disposição 
                estabelecida, recomendamos a suspensão imediata do uso do sistema.
              </p>
            </div>
          </motion.section>

          <motion.section variants={itemVariants} className="group bg-card/40 hover:bg-card/60 border border-border/40 hover:border-primary/20 p-8 sm:p-10 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300 backdrop-blur-sm">
            <h2 className="text-2xl font-bold text-foreground flex items-center gap-4 mb-6">
              <div className="p-2.5 bg-primary/10 rounded-xl group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-300">
                <FileText className="w-6 h-6 text-primary" />
              </div>
              2. Regras de Utilização
            </h2>
            <div className="space-y-5 text-muted-foreground leading-relaxed">
              <p>
                A arquitetura dos nossos serviços foi desenvolvida para <strong>aplicações corporativas (B2B)</strong>. Ao utilizar, 
                você atesta e compromete-se com as seguintes diretrizes:
              </p>
              <div className="mt-8 bg-background/50 border border-border/30 rounded-2xl p-6">
                <ul className="space-y-4">
                  <li className="flex items-start gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2.5 flex-shrink-0" />
                    <span>Manter a exatidão das informações cadastrais, essenciais para a validade dos contratos.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2.5 flex-shrink-0" />
                    <span>Zelar pelo sigilo das credenciais de acesso, atuando de forma ativa contra vazamentos.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2.5 flex-shrink-0" />
                    <span>A abstenção absoluta de práticas de engenharia reversa, scrapings massivos ou sobrecarga da infraestrutura da KLIA.</span>
                  </li>
                </ul>
              </div>
            </div>
          </motion.section>

          <motion.section variants={itemVariants} className="group bg-card/40 hover:bg-card/60 border border-border/40 hover:border-primary/20 p-8 sm:p-10 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300 backdrop-blur-sm">
            <h2 className="text-2xl font-bold text-foreground flex items-center gap-4 mb-6">
              <div className="p-2.5 bg-primary/10 rounded-xl group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-300">
                <AlertCircle className="w-6 h-6 text-primary" />
              </div>
              3. Propriedade Intelectual
            </h2>
            <div className="space-y-5 text-muted-foreground leading-relaxed">
              <p>
                Toda a matriz tecnológica, interfaces, algoritmos, logotipos e fluxos de dados pertencem exclusivamente à KLIA HUB 
                ou aos seus parceiros devidamente licenciados. É expressamente proibida a cópia, bifurcação ou revenda do serviço.
              </p>
            </div>
          </motion.section>

          <motion.section variants={itemVariants} className="group bg-card/40 hover:bg-card/60 border border-border/40 hover:border-primary/20 p-8 sm:p-10 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300 backdrop-blur-sm">
            <h2 className="text-2xl font-bold text-foreground flex items-center gap-4 mb-6">
              <div className="p-2.5 bg-primary/10 rounded-xl group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-300">
                <Scale className="w-6 h-6 text-primary" />
              </div>
              4. Limitação de Responsabilidade
            </h2>
            <div className="space-y-5 text-muted-foreground leading-relaxed">
              <p>
                Não nos responsabilizamos por danos indiretos, lucros cessantes ou interrupções acidentais 
                decorrentes de forças maiores, instabilidade global da nuvem ou intervenções governamentais.
              </p>
              
              <div className="mt-8 bg-muted/30 p-6 rounded-2xl border border-border/50 flex flex-col sm:flex-row items-center justify-between gap-6 group/link">
                <div className="text-sm">
                  <strong className="text-foreground block text-base mb-1">Proteção de Dados</strong>
                  <span className="text-muted-foreground">Entenda nossas obrigações e sua segurança na LGPD.</span>
                </div>
                <Link 
                  to="/politica-de-privacidade" 
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-background border border-border hover:border-primary hover:text-primary transition-colors text-sm font-semibold whitespace-nowrap"
                >
                  Ler Política
                  <ArrowRight className="w-4 h-4 group-hover/link:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>
          </motion.section>
        </motion.div>
      </div>
    </div>
  );
}
