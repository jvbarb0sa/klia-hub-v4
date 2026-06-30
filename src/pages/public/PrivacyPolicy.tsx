import { Shield, Mail, Lock, Server, FileText } from "lucide-react";
import { motion } from "framer-motion";

export default function PrivacyPolicy() {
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
            <Shield className="w-10 h-10 text-primary" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-6xl/tight">
            Política de Privacidade
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto font-medium">
            Transparência, segurança e respeito. Entenda como tratamos e protegemos os seus dados.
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
                <FileText className="w-6 h-6 text-primary" />
              </div>
              1. Coleta e Uso de Dados
            </h2>
            <div className="space-y-5 text-muted-foreground leading-relaxed">
              <p>
                Em conformidade com a <span className="text-foreground font-medium">Lei Geral de Proteção de Dados Pessoais (LGPD)</span>, 
                nós coletamos e processamos seus dados pessoais de forma transparente e apenas quando estritamente necessário 
                para fornecer nossos serviços ou mediante seu consentimento expresso.
              </p>
              <div className="mt-8 bg-background/50 border border-border/30 rounded-2xl p-6">
                <h3 className="text-sm font-bold text-foreground uppercase tracking-wider mb-4">Dados Coletados</h3>
                <ul className="space-y-4">
                  <li className="flex items-start gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 flex-shrink-0" />
                    <span><strong className="text-foreground">Identificação:</strong> Nome, e-mail, telefone (utilizados para criação de conta e contato B2B).</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 flex-shrink-0" />
                    <span><strong className="text-foreground">Financeiros:</strong> Informações de faturamento, processadas apenas através de gateways criptografados.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 flex-shrink-0" />
                    <span><strong className="text-foreground">Navegação:</strong> Endereço IP, cookies de sessão, utilizados exclusivamente para segurança e mitigação de ameaças.</span>
                  </li>
                </ul>
              </div>
            </div>
          </motion.section>

          <motion.section variants={itemVariants} className="group bg-card/40 hover:bg-card/60 border border-border/40 hover:border-primary/20 p-8 sm:p-10 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300 backdrop-blur-sm">
            <h2 className="text-2xl font-bold text-foreground flex items-center gap-4 mb-6">
              <div className="p-2.5 bg-primary/10 rounded-xl group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-300">
                <Server className="w-6 h-6 text-primary" />
              </div>
              2. Armazenamento Seguro
            </h2>
            <div className="space-y-5 text-muted-foreground leading-relaxed">
              <p>
                A infraestrutura da KLIA HUB é projetada com uma mentalidade <strong>Security-by-Design</strong>. Seus dados são processados 
                em servidores em nuvem de alta disponibilidade (ex: AWS, Vercel, Supabase), utilizando criptografia ponta a ponta (TLS 1.3) em trânsito e em repouso (AES-256).
              </p>
              <p>
                Transferências internacionais ocorrem exclusivamente para provedores com grau de proteção adequado, protegidas 
                pelas Cláusulas Contratuais Padrão validadas pelas autoridades.
              </p>
            </div>
          </motion.section>

          <motion.section variants={itemVariants} className="group bg-card/40 hover:bg-card/60 border border-border/40 hover:border-primary/20 p-8 sm:p-10 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300 backdrop-blur-sm">
            <h2 className="text-2xl font-bold text-foreground flex items-center gap-4 mb-6">
              <div className="p-2.5 bg-primary/10 rounded-xl group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-300">
                <Lock className="w-6 h-6 text-primary" />
              </div>
              3. Retenção de Informações
            </h2>
            <div className="space-y-5 text-muted-foreground leading-relaxed">
              <p>
                Aplicamos o princípio da <span className="text-foreground font-medium">minimização de dados</span>: após o fim do 
                seu vínculo conosco, os dados são automaticamente deletados ou irreversivelmente anonimizados, exceto quando a retenção 
                for exigida por obrigações legais (ex: registros financeiros e fiscais, armazenados pelo prazo legal de até 5 anos).
              </p>
            </div>
          </motion.section>

          <motion.section variants={itemVariants} className="group bg-card/40 hover:bg-card/60 border border-border/40 hover:border-primary/20 p-8 sm:p-10 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300 backdrop-blur-sm">
            <h2 className="text-2xl font-bold text-foreground flex items-center gap-4 mb-6">
              <div className="p-2.5 bg-primary/10 rounded-xl group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-300">
                <Mail className="w-6 h-6 text-primary" />
              </div>
              4. Contato do Encarregado (DPO)
            </h2>
            <div className="space-y-5 text-muted-foreground leading-relaxed">
              <p>
                Você tem o direito de acessar, retificar, portar e deletar seus dados a qualquer momento. 
              </p>
              
              <div className="mt-8 bg-primary/5 border border-primary/20 p-8 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div>
                  <h3 className="text-lg font-bold text-foreground mb-1">Fale de forma direta</h3>
                  <p className="text-sm">Envie uma solicitação oficial para o nosso DPO.</p>
                </div>
                <a 
                  href="mailto:privacidade@kliahub.com" 
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary text-primary-foreground font-medium rounded-xl hover:bg-primary/90 transition-all shadow-lg shadow-primary/25 hover:shadow-primary/40"
                >
                  <Mail className="w-4 h-4" />
                  privacidade@kliahub.com
                </a>
              </div>
            </div>
          </motion.section>
        </motion.div>
      </div>
    </div>
  );
}
