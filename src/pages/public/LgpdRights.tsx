import { UserCog, Trash2, Download, AlertTriangle, ArrowRight, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

export default function LgpdRights() {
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

  const mailToUrl = "mailto:privacidade@kliahub.com?subject=LGPD%20-%20Solicitação%20do%20Titular&body=Olá,%20gostaria%20de%20exercer%20meus%20direitos%20como%20titular%20de%20dados.%0A%0AMeu%20nome:%0AMeu%20e-mail%20cadastrado:%0A%0ADesejo:%20[Descreva%20sua%20solicitação%20aqui:%20Exportar%20dados,%20Excluir%20conta,%20Corrigir%20informações,%20etc]";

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
            <ShieldCheck className="w-10 h-10 text-primary" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-6xl/tight">
            Direitos do Titular
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto font-medium">
            Você no controle absoluto das suas informações corporativas e pessoais.
          </p>
        </motion.div>

        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="space-y-8"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <motion.div variants={itemVariants} className="group bg-card/40 hover:bg-card/60 border border-border/40 hover:border-primary/20 p-8 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300 backdrop-blur-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl -mr-16 -mt-16 group-hover:bg-primary/10 transition-all duration-500" />
              <div className="relative">
                <div className="p-3 bg-primary/10 w-fit rounded-2xl group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-300 mb-6">
                  <UserCog className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-xl font-bold text-foreground mb-3">Correção de Dados</h3>
                <p className="text-sm text-muted-foreground leading-relaxed mb-6">
                  Notou algo incorreto, incompleto ou desatualizado? Você tem o direito de exigir a retificação imediata no sistema.
                </p>
                <a 
                  href={mailToUrl} 
                  className="inline-flex items-center text-sm font-semibold text-primary hover:text-primary/80 transition-colors group/btn"
                >
                  Solicitar correção
                  <ArrowRight className="w-4 h-4 ml-1 group-hover/btn:translate-x-1 transition-transform" />
                </a>
              </div>
            </motion.div>

            <motion.div variants={itemVariants} className="group bg-card/40 hover:bg-card/60 border border-border/40 hover:border-primary/20 p-8 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300 backdrop-blur-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl -mr-16 -mt-16 group-hover:bg-primary/10 transition-all duration-500" />
              <div className="relative">
                <div className="p-3 bg-primary/10 w-fit rounded-2xl group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-300 mb-6">
                  <Download className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-xl font-bold text-foreground mb-3">Portabilidade</h3>
                <p className="text-sm text-muted-foreground leading-relaxed mb-6">
                  Requisite um arquivo estruturado com todos os seus dados gerados na plataforma para levar a outro fornecedor (Art. 18, V).
                </p>
                <a 
                  href={mailToUrl} 
                  className="inline-flex items-center text-sm font-semibold text-primary hover:text-primary/80 transition-colors group/btn"
                >
                  Exportar dados
                  <ArrowRight className="w-4 h-4 ml-1 group-hover/btn:translate-x-1 transition-transform" />
                </a>
              </div>
            </motion.div>
          </div>

          <motion.div variants={itemVariants} className="group bg-card/40 hover:bg-card/60 border border-destructive/20 hover:border-destructive/40 p-8 sm:p-10 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300 backdrop-blur-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-destructive/5 rounded-full blur-3xl -mr-32 -mt-32 group-hover:bg-destructive/10 transition-all duration-500" />
            <div className="relative flex flex-col md:flex-row md:items-start gap-8">
              <div className="p-4 bg-destructive/10 w-fit rounded-2xl group-hover:bg-destructive/20 group-hover:scale-110 transition-all duration-300 shrink-0">
                <Trash2 className="w-8 h-8 text-destructive" />
              </div>
              <div className="flex-1">
                <h3 className="text-2xl font-bold text-foreground mb-4">Direito ao Esquecimento</h3>
                <div className="space-y-4 text-muted-foreground leading-relaxed text-sm sm:text-base mb-8">
                  <p>
                    Você pode solicitar a eliminação irreversível da sua conta e de todos os dados pessoais associados aos nossos servidores (Art. 18, VI).
                  </p>
                  <div className="flex items-start gap-3 p-4 bg-destructive/5 border border-destructive/20 rounded-xl">
                    <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                    <p className="text-sm font-medium text-foreground">
                      Importante: Algumas informações podem ser retidas estritamente para o cumprimento de obrigações legais ou fiscais da KLIA HUB (Art. 16, I).
                    </p>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-4">
                  <a 
                    href={mailToUrl}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-destructive text-destructive-foreground font-semibold rounded-xl hover:bg-destructive/90 transition-all shadow-lg shadow-destructive/20 hover:shadow-destructive/40 w-full sm:w-auto"
                  >
                    <Trash2 className="w-4 h-4" />
                    Solicitar Exclusão Definitiva
                  </a>
                  <Link 
                    to="/politica-de-privacidade"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-background border border-border hover:border-foreground/20 text-foreground font-medium rounded-xl transition-all w-full sm:w-auto"
                  >
                    Ler a Política Completa
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
