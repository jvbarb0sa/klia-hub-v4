import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import PixelBlast from '@/components/visuals/PixelBlast';

export const HeroSection = () => {
  const navigate = useNavigate();

  return (
    <section className="relative min-h-[90vh] flex items-center justify-center pt-20 overflow-hidden bg-background">
      {/* Dynamic Background Effect (PixelBlast from Login) */}
      <div className="absolute inset-0 z-0 opacity-40 pointer-events-none"
        style={{
          WebkitMaskImage: 'radial-gradient(ellipse 60% 60% at 50% 50%, #000 10%, transparent 80%)',
          maskImage: 'radial-gradient(ellipse 60% 60% at 50% 50%, #000 10%, transparent 80%)',
        }}
      >
        <PixelBlast
          variant="square"
          pixelSize={3}
          color="#e8472a"
          patternScale={2.5}
          patternDensity={0.4}
          pixelSizeJitter={0}
          enableRipples
          rippleSpeed={0.3}
          rippleThickness={0.1}
          rippleIntensityScale={1.2}
          liquid={false}
          speed={0.4}
          edgeFade={0.3}
          transparent
        />
      </div>

      <div className="container relative z-10 mx-auto px-6 flex flex-col items-center text-center">
        <div className="inline-flex items-center rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-primary/20 bg-primary/10 text-primary mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <span className="flex h-2 w-2 rounded-full bg-primary mr-2 animate-pulse"></span>
          Bem-vindo ao KLIA HUB
        </div>
        
        <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight max-w-4xl mb-6 text-foreground animate-in fade-in slide-in-from-bottom-5 duration-700 delay-150">
          Centro de controle da sua <span className="text-primary">obra.</span>
        </h1>
        
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mb-10 animate-in fade-in slide-in-from-bottom-6 duration-700 delay-300">
          Acompanhe cada etapa do seu projeto. Acesse documentos, prazos, custos e atualizações diárias em um único ecossistema inteligente.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-500">
          <Button 
            size="lg" 
            onClick={() => navigate('/login')} 
            className="rounded-full px-8 h-14 text-base font-semibold group bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_20px_-5px_hsl(var(--primary)/0.4)]"
          >
            Acessar Meu Portal
            <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Button>
          <Button 
            size="lg" 
            variant="outline"
            onClick={() => {
              document.getElementById('solucoes')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="rounded-full px-8 h-14 text-base font-medium"
          >
            Conheça as Soluções
          </Button>
        </div>
      </div>
    </section>
  );
};
