import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { playPop, playPopBack, playWelcome, playComplete } from '@/lib/tourSounds';
import { Volume2, VolumeX, X } from 'lucide-react';

interface TourStep {
  id: string;
  title: string;
  description: string;
  /** data-tour attribute value to anchor to, or null for centered welcome modal */
  anchor: string | null;
  route?: string;
  /** Position of the card relative to anchor */
  placement?: 'right' | 'bottom';
}

const STEPS: TourStep[] = [
  {
    id: 'welcome',
    title: 'Bem-vindo ao Portal',
    description: 'Acompanhe suas obras, documentos e prazos em um só lugar. Vamos mostrar o essencial.',
    anchor: null,
  },
  {
    id: 'dashboard',
    title: 'Visão geral',
    description: 'Aqui você acompanha o andamento da sua obra e os próximos compromissos.',
    anchor: 'nav-dashboard',
    route: '/client/dashboard',
    placement: 'right',
  },
  {
    id: 'projects',
    title: 'Obras',
    description: 'Nesta área você vê o status, progresso e as próximas etapas de cada projeto.',
    anchor: 'nav-projects',
    route: '/client/projects',
    placement: 'right',
  },
  {
    id: 'documents',
    title: 'Documentos',
    description: 'Aqui ficam os contratos, plantas e arquivos compartilhados pela equipe.',
    anchor: 'nav-documents',
    route: '/client/documents',
    placement: 'right',
  },
  {
    id: 'timeline',
    title: 'Atualizações',
    description: 'Acompanhe os prazos e marcos importantes de cada etapa da sua obra.',
    anchor: 'nav-timeline',
    route: '/client/timeline',
    placement: 'right',
  },
  {
    id: 'team',
    title: 'Técnicos',
    description: 'Conheça a equipe técnica responsável pela sua obra.',
    anchor: 'nav-team',
    route: '/client/team',
    placement: 'right',
  },
  {
    id: 'search',
    title: 'Busca Global',
    description: 'Pesquise rapidamente por projetos, documentos ou etapas.',
    anchor: 'header-search',
    route: '/client/dashboard',
    placement: 'bottom',
  },
  {
    id: 'notifications',
    title: 'Notificações',
    description: 'Fique por dentro das atualizações e alertas do seu projeto.',
    anchor: 'header-notifications',
    route: '/client/dashboard',
    placement: 'bottom',
  },
  {
    id: 'profile',
    title: 'Seu Perfil',
    description: 'Acesse e edite suas informações pessoais e configurações.',
    anchor: 'header-profile',
    route: '/client/dashboard',
    placement: 'bottom',
  },
];

const SPOTLIGHT_PADDING = 8;
const CARD_GAP = 16;
const CARD_WIDTH = 340;
const EDGE_MARGIN = 16;

export default function ClientTour() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const storageKey = `client-tour-done-${user?.id ?? 'unknown'}`;
  const onboardingKey = `client-onboarding-done-${user?.id ?? 'unknown'}`;

  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null);
  const [cardStyle, setCardStyle] = useState<React.CSSProperties>({});
  const cardRef = useRef<HTMLDivElement>(null);


  // Listen for manual re-trigger
  useEffect(() => {
    const handler = () => {
      setStep(0);
      setVisible(true);
    };
    window.addEventListener('restart-client-tour', handler);
    return () => window.removeEventListener('restart-client-tour', handler);
  }, []);

  // Find and measure anchor element
  const measureAnchor = useCallback(() => {
    const current = STEPS[step];
    if (!current?.anchor) {
      setAnchorRect(null);
      return;
    }
    const el = document.querySelector(`[data-tour="${current.anchor}"]`);
    if (el) {
      setAnchorRect(el.getBoundingClientRect());
    }
  }, [step]);

  useEffect(() => {
    if (!visible) return;
    // Small delay for navigation to settle
    const timer = setTimeout(measureAnchor, 150);
    window.addEventListener('resize', measureAnchor);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', measureAnchor);
    };
  }, [visible, step, measureAnchor, location.pathname]);

  // Position the card relative to anchor, clamped to viewport
  useEffect(() => {
    if (!visible) return;
    const current = STEPS[step];

    if (!current.anchor || !anchorRect) {
      const cardHeight = cardRef.current?.offsetHeight ?? 220;
      setCardStyle({
        position: 'fixed',
        top: `${Math.max(EDGE_MARGIN, (window.innerHeight - cardHeight) / 2)}px`,
        left: `${Math.max(EDGE_MARGIN, (window.innerWidth - CARD_WIDTH) / 2)}px`,
      });
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardHeight = cardRef.current?.offsetHeight ?? 220;
    const placement = current.placement || 'right';

    let top: number;
    let left: number;

    if (placement === 'bottom') {
      top = anchorRect.bottom + CARD_GAP;
      left = anchorRect.left + anchorRect.width / 2 - CARD_WIDTH / 2;
    } else {
      // Try right first
      left = anchorRect.right + CARD_GAP;
      top = anchorRect.top + anchorRect.height / 2 - cardHeight / 2;

      // Flip to left if overflows right edge
      if (left + CARD_WIDTH + EDGE_MARGIN > vw) {
        left = anchorRect.left - CARD_GAP - CARD_WIDTH;
      }
    }

    // Clamp within viewport
    left = Math.max(EDGE_MARGIN, Math.min(left, vw - CARD_WIDTH - EDGE_MARGIN));
    top = Math.max(EDGE_MARGIN, Math.min(top, vh - cardHeight - EDGE_MARGIN));

    setCardStyle({ position: 'fixed', top: `${top}px`, left: `${left}px` });
  }, [anchorRect, step, visible]);

  const dismiss = useCallback(() => {
    if (user?.id) localStorage.setItem(storageKey, 'true');
    setVisible(false);
    navigate('/client/dashboard');
  }, [storageKey, user?.id, navigate]);

  const goNext = useCallback(() => {
    if (step >= STEPS.length - 1) {
      if (soundEnabled) playComplete();
      dismiss();
      return;
    }
    const nextStep = step + 1;
    const next = STEPS[nextStep];
    if (next.route) navigate(next.route);
    if (soundEnabled) {
      if (step === 0) playWelcome();
      else playPop();
    }
    setStep(nextStep);
  }, [step, dismiss, navigate, soundEnabled]);

  const goBack = useCallback(() => {
    if (step <= 0) return;
    const prevStep = step - 1;
    const prev = STEPS[prevStep];
    if (prev.route) navigate(prev.route);
    if (soundEnabled) playPopBack();
    setStep(prevStep);
  }, [step, navigate, soundEnabled]);

  if (!visible) return null;

  const current = STEPS[step];
  const isWelcome = current.anchor === null;
  const isLast = step === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-tour">
      {/* Backdrop with spotlight cutout */}
      <motion.svg
        className="absolute inset-0 w-full h-full"
        onClick={dismiss}
        style={{ cursor: 'default' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        <defs>
          <mask id="tour-spotlight-mask">
            <rect width="100%" height="100%" fill="white" />
            {anchorRect && !isWelcome && (
              <rect
                x={anchorRect.left - SPOTLIGHT_PADDING}
                y={anchorRect.top - SPOTLIGHT_PADDING}
                width={anchorRect.width + SPOTLIGHT_PADDING * 2}
                height={anchorRect.height + SPOTLIGHT_PADDING * 2}
                rx="10"
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="rgba(0,0,0,0.55)"
          mask="url(#tour-spotlight-mask)"
        />
      </motion.svg>

      {/* Spotlight ring glow */}
      <AnimatePresence mode="wait">
        {anchorRect && !isWelcome && (
          <motion.div
            key={`ring-${step}`}
            className="absolute rounded-[10px] border border-primary/30 pointer-events-none"
            style={{
              top: anchorRect.top - SPOTLIGHT_PADDING,
              left: anchorRect.left - SPOTLIGHT_PADDING,
              width: anchorRect.width + SPOTLIGHT_PADDING * 2,
              height: anchorRect.height + SPOTLIGHT_PADDING * 2,
              boxShadow: '0 0 0 2px hsl(var(--primary) / 0.15), 0 0 20px hsl(var(--primary) / 0.08)',
            }}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          />
        )}
      </AnimatePresence>

      {/* Coachmark card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`card-${step}`}
          ref={cardRef}
          className="z-base w-[340px] bg-white dark:bg-card rounded-[6px] border border-border/60 shadow-lg"
          style={{
            ...cardStyle,
            boxShadow: '0 8px 32px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.06)',
          }}
          initial={{ opacity: 0, y: 8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.96 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Sound toggle + Close button */}
          <div className="absolute top-3 right-3 flex items-center gap-1">
            <button
              onClick={() => setSoundEnabled(s => !s)}
              className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
              title={soundEnabled ? 'Desativar som' : 'Ativar som'}
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            </button>
            <button
              onClick={dismiss}
              className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="px-6 pt-6 pb-2">
            {/* Step counter */}
            <span className="text-[11px] font-medium text-muted-foreground/70 tabular-nums">
              {step + 1} de {STEPS.length}
            </span>

            <h3 className="text-base font-semibold text-foreground mt-1.5 leading-snug tracking-tight">
              {current.title}
            </h3>
            <p className="text-[13px] text-muted-foreground leading-relaxed mt-1.5">
              {current.description}
            </p>
          </div>

          {/* Actions */}
          <div className="px-6 pb-5 pt-3 flex items-center justify-between">
            <button
              onClick={dismiss}
              className="text-[12px] text-muted-foreground/60 hover:text-muted-foreground transition-colors font-medium"
            >
              Pular tour
            </button>

            <div className="flex items-center gap-2">
              {step > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={goBack}
                  className="h-10 sm:h-8 px-3 text-xs"
                >
                  Anterior
                </Button>
              )}
              <Button
                size="sm"
                onClick={goNext}
                className="h-10 sm:h-8 px-4 text-xs"
              >
                {isWelcome ? 'Começar' : isLast ? 'Concluir' : 'Próximo'}
              </Button>
            </div>
          </div>

          {/* Subtle progress segments */}
          <div className="flex gap-1 px-6 pb-4">
            {STEPS.map((_, i) => (
              <div
                key={i}
                className={`h-[3px] flex-1 rounded-full transition-colors duration-300 ${
                  i <= step ? 'bg-primary/70' : 'bg-muted/60'
                }`}
              />
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
