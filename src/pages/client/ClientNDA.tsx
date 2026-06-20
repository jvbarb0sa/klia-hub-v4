import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FileText, ShieldCheck, Download, CheckCircle2, AlertTriangle, Loader2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/components/AuthProvider';
import { LoadingState } from '@/components/loading/LoadingState';
import { useNavigate } from 'react-router-dom';


const fadeUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: 'easeOut' } },
};

export default function ClientNDA() {
  const { user, profile, loading, activePortal } = useAuth();
  const [ready, setReady] = useState(false);
  const [signing, setSigning] = useState(false);
  const [signed, setSigned] = useState(false);
  const navigate = useNavigate();


  useEffect(() => {
    const t = setTimeout(() => setReady(true), 200);
    // Verifica se já assinou no localStorage (mock persistência simples)
    if (localStorage.getItem(`nda_signed_${user?.id}`)) {
      setSigned(true);
    }
    return () => clearTimeout(t);
  }, [user?.id]);

  const handleSign = () => {
    setSigning(true);
    setTimeout(() => {
      setSigning(false);
      setSigned(true);
      localStorage.setItem(`nda_signed_${user?.id}`, 'true');
    }, 1500);
  };


  if (loading || !ready) {
    return <LoadingState audience="client" />;
  }

  // Se por algum motivo cair aqui sem ser portal cliente, ignora (internal pode assinar NDA de teste ou ver o layout)



  return (
    <div className="min-h-full w-full flex flex-col bg-background">
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
        <div className="flex items-center gap-4 max-w-4xl mx-auto w-full">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 p-0 rounded-full">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <motion.header {...fadeUp}>
            <h1 className="text-[28px] font-semibold tracking-[-0.02em] leading-none text-foreground">
              Termo de Confidencialidade (NDA)
            </h1>
            <p className="text-[12px] text-muted-foreground mt-0.5">
              Por favor, revise e assine o termo para liberar o acesso total aos documentos técnicos.
            </p>
          </motion.header>
        </div>
      </div>

      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto px-5 md:px-7 py-5 gap-6 pb-24 md:pb-8">
        <div className="max-w-4xl mx-auto w-full">
          <motion.div {...fadeUp} className="overflow-hidden bg-card border border-border rounded-[6px] shadow-sm">
            <div className="bg-muted/30 px-6 py-4 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="text-[13px] font-medium">NDA_KL_ENGENHARIA_V2.pdf</span>
              </div>
              <Button variant="ghost" size="sm" className="h-10 sm:h-8 gap-1.5 text-xs">
                <Download className="h-3.5 w-3.5" />
                Baixar PDF
              </Button>
            </div>

            <div className="p-6 md:p-8 space-y-6">
              <div className="prose prose-sm max-w-none dark:prose-invert text-muted-foreground leading-relaxed">
                <h3 className="text-foreground font-semibold">1. OBJETO</h3>
                <p>
                  O presente Termo tem por objeto estabelecer as condições para a proteção de Informações Confidenciais reveladas entre a KL Engenharia e o Cliente, em razão da prestação de serviços de engenharia e gestão de obras.
                </p>

                <h3 className="text-foreground font-semibold">2. DEFINIÇÃO DE INFORMAÇÃO CONFIDENCIAL</h3>
                <p>
                  Considera-se Informação Confidencial toda e qualquer informação revelada por uma parte à outra, seja por escrito, verbalmente ou por qualquer outro meio, incluindo, mas não se limitando a: projetos técnicos, orçamentos, cronogramas, dados financeiros, segredos comerciais e especificações de materiais.
                </p>

                <h3 className="text-foreground font-semibold">3. OBRIGAÇÕES</h3>
                <p>
                  A parte receptora compromete-se a:
                  (a) utilizar a Informação Confidencial exclusivamente para os fins do projeto contratado;
                  (b) manter o mais estrito sigilo sobre tais informações;
                  (c) não revelar tais informações a terceiros sem prévia autorização por escrito.
                </p>
                
                <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 rounded-[6px] p-4 md:p-5 flex gap-3 mt-8">
                  <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
                  <p className="text-[12px] text-amber-800 dark:text-amber-400">
                    A assinatura deste termo é obrigatória conforme as normas de compliance da KL Engenharia para visualização de projetos executivos e detalhamentos técnicos.
                  </p>
                </div>
              </div>

              <div className="pt-6 border-t border-border flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-1">
                  <p className="text-[13px] font-semibold text-foreground">
                    Assinado por: <span className="font-normal">{profile?.full_name || user?.email}</span>
                  </p>
                  <p className="text-[11px] text-muted-foreground uppercase tracking-wider tabular-nums">
                    IP: 187.12.44.XXX · {new Date().toLocaleDateString('pt-BR')}
                  </p>
                </div>

                {signed ? (
                  <div className="flex items-center gap-2 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 px-4 py-3 rounded-[6px] border border-emerald-200 dark:border-emerald-900/50">
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="text-sm font-semibold">Termo Assinado</span>
                  </div>
                ) : (
                  <Button 
                    onClick={handleSign} 
                    disabled={signing}
                    className="gap-2 min-w-[160px]"
                  >
                    {signing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Assinando...
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-4 w-4" />
                        Assinar Termo
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
