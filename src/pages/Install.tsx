import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import LogoWhite from '@/assets/logo-klia-white.svg';
import LogoDark from '@/assets/logo-klia-dark.svg';
import {
  Download, Smartphone, Share, MoreVertical, PlusSquare,
  CheckCircle2, WifiOff, Bell, Shield, ChevronRight,
  Monitor, Zap, ArrowRight, ExternalLink,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1, delayChildren: 0.15 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94] } },
};

type Platform = 'ios' | 'android' | 'desktop';

export default function InstallPage() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [platform, setPlatform] = useState<Platform>('android');

  useEffect(() => {
    const ua = navigator.userAgent.toLowerCase();
    if (/iphone|ipad|ipod/.test(ua)) setPlatform('ios');
    else if (/android/.test(ua)) setPlatform('android');
    else setPlatform('desktop');

    if (window.matchMedia('(display-mode: standalone)').matches) setIsInstalled(true);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', () => setIsInstalled(true));
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  async function handleInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') setIsInstalled(true);
    setDeferredPrompt(null);
  }

  const benefits = [
    { icon: Zap, label: 'Acesso direto', desc: 'Abre da tela inicial sem navegar' },
    { icon: WifiOff, label: 'Modo offline', desc: 'Consulte dados no canteiro sem internet' },
    { icon: Bell, label: 'Alertas em tempo real', desc: 'Aprovações, prazos e custos' },
    { icon: Shield, label: 'Dados protegidos', desc: 'Autenticação e criptografia' },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ── Hero ── */}
      <header className="relative overflow-hidden bg-[hsl(var(--navy))]">
        {/* Subtle grid pattern */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: 'linear-gradient(hsl(0 0% 100% / 0.1) 1px, transparent 1px), linear-gradient(90deg, hsl(0 0% 100% / 0.1) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }} />
        {/* Gradient accent */}
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

        <motion.div
          initial="hidden"
          animate="visible"
          variants={stagger}
          className="relative max-w-lg mx-auto px-6 pt-12 pb-14 md:pt-16 md:pb-20"
        >
          {/* Logo */}
          <motion.div variants={fadeUp} className="flex justify-center mb-8">
            <img
              src={LogoWhite}
              alt="KL Engenharia Elétrica"
              className="h-10 md:h-12 w-auto"
            />
          </motion.div>

          <motion.h1
            variants={fadeUp}
            className="text-2xl md:text-3xl font-bold text-white text-center leading-tight mb-3"
          >
            Hub da Obra no seu bolso
          </motion.h1>

          <motion.p
            variants={fadeUp}
            className="text-sm md:text-base text-white/60 text-center max-w-sm mx-auto mb-8 leading-relaxed"
          >
            Instale o KL Control direto na tela inicial.
            Funciona como um app nativo — sem App Store, sem Play Store.
          </motion.p>

          {/* CTA */}
          {isInstalled ? (
            <motion.div variants={fadeUp} className="flex justify-center">
              <div className="inline-flex items-center gap-2 bg-chart-2/15 text-chart-2 px-5 py-2.5 rounded-md text-sm font-semibold border border-chart-2/20">
                <CheckCircle2 className="h-4 w-4" />
                App já instalado
              </div>
            </motion.div>
          ) : deferredPrompt ? (
            <motion.div variants={fadeUp} className="flex justify-center">
              <Button
                onClick={handleInstall}
                size="lg"
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-lg shadow-primary/20 px-8"
              >
                <Download className="h-4 w-4 mr-2" />
                Instalar agora
              </Button>
            </motion.div>
          ) : (
            <motion.div variants={fadeUp} className="flex justify-center">
              <Badge variant="outline" className="border-white/20 text-white/70 px-4 py-1.5 text-xs font-medium">
                Siga os passos abaixo
              </Badge>
            </motion.div>
          )}
        </motion.div>
      </header>

      {/* ── Content ── */}
      <main className="flex-1 max-w-lg mx-auto w-full px-6 py-10 space-y-10">

        {/* Benefits strip */}
        <motion.section
          aria-labelledby="install-benefits-heading"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={stagger}
        >
          <h2 id="install-benefits-heading" className="sr-only">Por que instalar</h2>
          <div className="grid grid-cols-2 gap-2.5">
          {benefits.map((b) => (
            <motion.div key={b.label} variants={fadeUp}>
              <div className="flex items-start gap-3 p-3 rounded-md bg-muted/50 border border-border/50">
                <b.icon className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-foreground">{b.label}</p>
                  <p className="text-[11px] text-muted-foreground leading-snug">{b.desc}</p>
                </div>
              </div>
            </motion.div>
          ))}
          </div>
        </motion.section>

        {/* Platform selector */}
        <motion.section
          aria-labelledby="install-platform-heading"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={stagger}
        >
          <h2 id="install-platform-heading" className="sr-only">Escolha sua plataforma</h2>
          <motion.div variants={fadeUp} className="flex items-center gap-1.5 p-1 bg-muted rounded-md mb-6">
            {([
              { key: 'ios' as Platform, label: 'iPhone', icon: '🍎' },
              { key: 'android' as Platform, label: 'Android', icon: '🤖' },
              { key: 'desktop' as Platform, label: 'Desktop', icon: '💻' },
            ]).map((p) => (
              <button
                key={p.key}
                onClick={() => setPlatform(p.key)}
                className={cn(
                  'flex-1 flex items-center justify-center gap-1.5 py-2 rounded-[4px] text-xs font-medium transition-all',
                  platform === p.key
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <span>{p.icon}</span>
                {p.label}
              </button>
            ))}
          </motion.div>

          {/* Instructions */}
          <AnimatePresence mode="wait">
            <motion.div
              key={platform}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="space-y-3"
            >
              {/* Quick install button for Android/Desktop */}
              {deferredPrompt && platform !== 'ios' && (
                <Card className="p-5 border-primary/20 bg-primary/[0.02]">
                  <div className="flex items-center gap-4">
                    <div className="h-11 w-11 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Download className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-foreground">Instalação rápida</p>
                      <p className="text-xs text-muted-foreground">Clique para instalar direto</p>
                    </div>
                    <Button onClick={handleInstall} size="sm" className="bg-primary hover:bg-primary/90 shrink-0">
                      Instalar
                    </Button>
                  </div>
                </Card>
              )}

              {/* Step-by-step */}
              {platform === 'ios' && (
                <>
                  <StepCard
                    step={1}
                    icon={<ExternalLink className="h-4 w-4" />}
                    title="Abra no Safari"
                    desc="O Chrome e outros navegadores não suportam instalação no iOS. Use o Safari."
                    accent
                  />
                  <StepCard
                    step={2}
                    icon={<Share className="h-4 w-4" />}
                    title="Toque em Compartilhar"
                    desc="Na barra inferior, toque no ícone de compartilhar (quadrado com seta para cima)."
                  />
                  <StepCard
                    step={3}
                    icon={<PlusSquare className="h-4 w-4" />}
                    title='"Adicionar à Tela de Início"'
                    desc="Role para baixo nas opções e selecione esta opção."
                  />
                  <StepCard
                    step={4}
                    icon={<CheckCircle2 className="h-4 w-4" />}
                    title="Confirme"
                    desc='Toque em "Adicionar". O KL Control aparecerá como um app na sua tela inicial.'
                  />
                </>
              )}

              {platform === 'android' && !deferredPrompt && (
                <>
                  <StepCard
                    step={1}
                    icon={<MoreVertical className="h-4 w-4" />}
                    title="Menu do Chrome"
                    desc='Toque nos três pontos (⋮) no canto superior direito.'
                  />
                  <StepCard
                    step={2}
                    icon={<PlusSquare className="h-4 w-4" />}
                    title='"Instalar aplicativo"'
                    desc='Ou "Adicionar à tela inicial" — o texto varia por versão.'
                  />
                  <StepCard
                    step={3}
                    icon={<CheckCircle2 className="h-4 w-4" />}
                    title="Pronto!"
                    desc='Toque em "Instalar". O app abre em tela cheia, como um app nativo.'
                  />
                </>
              )}

              {platform === 'desktop' && !deferredPrompt && (
                <>
                  <StepCard
                    step={1}
                    icon={<Monitor className="h-4 w-4" />}
                    title="Ícone na barra de endereço"
                    desc="No Chrome, procure o ícone de instalar (⊕) ao lado da URL."
                  />
                  <StepCard
                    step={2}
                    icon={<Download className="h-4 w-4" />}
                    title='Clique em "Instalar"'
                    desc="Confirme no popup. O app abrirá em sua própria janela."
                  />
                  <StepCard
                    step={3}
                    icon={<CheckCircle2 className="h-4 w-4" />}
                    title="Fixe na barra de tarefas"
                    desc="O KL Control ficará nos seus aplicativos para acesso rápido."
                  />
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </motion.section>

        {/* Offline section */}
        <motion.section
          aria-labelledby="install-offline-heading"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={fadeUp}
        >
          <h2 id="install-offline-heading" className="sr-only">Modo offline</h2>
          <div className="rounded-md border border-border/60 bg-muted/30 p-5">
            <div className="flex items-start gap-3">
              <WifiOff className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-foreground mb-1">Sobre o modo offline</p>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  O app armazena automaticamente os dados mais recentes quando você está conectado.
                  No canteiro de obras, mesmo sem sinal, você consulta projetos, etapas e custos normalmente.
                  Quando a conexão voltar, tudo sincroniza automaticamente.
                </p>
              </div>
            </div>
          </div>
        </motion.section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/50 py-6 px-6">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <img src={LogoDark} alt="KL Engenharia" className="h-6 w-auto opacity-40" />
          <a
            href="/login"
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium"
          >
            Ir para o app
            <ArrowRight className="h-3 w-3" />
          </a>
        </div>
      </footer>
    </div>
  );
}

function StepCard({ step, icon, title, desc, accent }: {
  step: number;
  icon: React.ReactNode;
  title: string;
  desc: string;
  accent?: boolean;
}) {
  return (
    <div className={cn(
      'flex items-start gap-3.5 p-4 rounded-md border transition-colors',
      accent ? 'border-status-warning/30 bg-status-warning/[0.03]' : 'border-border/50 bg-background'
    )}>
      <div className="relative shrink-0">
        <div className={cn(
          'h-10 w-10 sm:h-8 sm:w-8 rounded-md flex items-center justify-center',
          accent ? 'bg-status-warning/10 text-status-warning' : 'bg-primary/8 text-primary'
        )}>
          {icon}
        </div>
        <span className="absolute -top-1 -left-1 h-4 w-4 rounded-full bg-foreground text-background text-[9px] font-bold flex items-center justify-center">
          {step}
        </span>
      </div>
      <div className="flex-1 min-w-0 pt-0.5">
        <p className="text-sm font-semibold text-foreground leading-tight">{title}</p>
        <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}
