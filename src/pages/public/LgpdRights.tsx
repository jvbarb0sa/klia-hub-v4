import { UserCog, Trash2, Download, AlertTriangle, ArrowRight, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

export default function LgpdRights() {
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.05 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } }
  };

  const mailToUrl = "mailto:privacidade@kliahub.com?subject=LGPD%20-%20Solicitação%20do%20Titular&body=Olá,%20gostaria%20de%20exercer%20meus%20direitos%20como%20titular%20de%20dados.%0A%0AMeu%20nome:%0AMeu%20e-mail%20cadastrado:%0A%0ADesejo:%20[Descreva%20sua%20solicitação%20aqui:%20Exportar%20dados,%20Excluir%20conta,%20Corrigir%20informações,%20etc]";

  return (
    <div className="h-full w-full overflow-y-auto bg-background pt-12 pb-24 selection:bg-primary/20">
      <div className="max-w-4xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="space-y-6 text-center mb-16"
        >
          <div className="inline-flex items-center justify-center p-4 bg-primary/10 rounded-2xl mb-2">
            <ShieldCheck className="w-10 h-10 text-primary" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Direitos do Titular
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Você no controle absoluto das suas informações corporativas e pessoais.
          </p>
        </motion.div>

        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <motion.div variants={itemVariants} className="bg-card border border-border hover:border-primary/30 p-8 rounded-2xl transition-colors duration-200">
              <div className="p-3 bg-primary/10 w-fit rounded-xl mb-6">
                <UserCog className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-3">Correção de Dados</h3>
              <p className="text-sm text-muted-foreground leading-relaxed mb-6">
                Notou algo incorreto, incompleto ou desatualizado? Você tem o direito de exigir a retificação imediata no sistema.
              </p>
              <a 
                href={mailToUrl} 
                className="inline-flex items-center text-sm font-semibold text-primary hover:text-primary/80 transition-colors group"
              >
                Solicitar correção
                <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
              </a>
            </motion.div>

            <motion.div variants={itemVariants} className="bg-card border border-border hover:border-primary/30 p-8 rounded-2xl transition-colors duration-200">
              <div className="p-3 bg-primary/10 w-fit rounded-xl mb-6">
                <Download className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-3">Portabilidade</h3>
              <p className="text-sm text-muted-foreground leading-relaxed mb-6">
                Requisite um arquivo estruturado com todos os seus dados gerados na plataforma para levar a outro fornecedor (Art. 18, V).
              </p>
              <a 
                href={mailToUrl} 
                className="inline-flex items-center text-sm font-semibold text-primary hover:text-primary/80 transition-colors group"
              >
                Exportar dados
                <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
              </a>
            </motion.div>
          </div>

          <motion.div variants={itemVariants} className="bg-card border border-destructive/30 hover:border-destructive/60 p-8 sm:p-10 rounded-2xl transition-colors duration-200">
            <div className="flex flex-col md:flex-row md:items-start gap-8">
              <div className="p-4 bg-destructive/10 w-fit rounded-xl shrink-0">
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
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-destructive text-destructive-foreground font-medium rounded-lg hover:bg-destructive/90 transition-colors w-full sm:w-auto"
                  >
                    <Trash2 className="w-4 h-4" />
                    Solicitar Exclusão
                  </a>
                  <Link 
                    to="/politica-de-privacidade"
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-background border border-border hover:bg-muted text-foreground font-medium rounded-lg transition-colors w-full sm:w-auto"
                  >
                    Ler a Política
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
