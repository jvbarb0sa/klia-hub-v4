import { Link } from 'react-router-dom';
import { useTheme } from 'next-themes';
import logoDark from '@/assets/logo-klia-dark.svg';
import logoWhite from '@/assets/logo-klia-white.svg';

export const Footer = () => {
  const { theme } = useTheme();

  return (
    <footer id="sobre" className="bg-card border-t border-border pt-16 pb-8">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          <div className="col-span-1 md:col-span-2 lg:col-span-1">
            <Link to="/" onClick={() => window.scrollTo(0, 0)} className="block mb-6">
              <img src={theme === 'dark' ? logoWhite : logoDark} alt="KLIA HUB" className="h-8" />
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed mb-6">
              A KLIA HUB é uma empresa com expertise singular em gestão de engenharia, ajudando negócios a transformar informações das obras em estratégias de crescimento e segurança.
            </p>
            <div className="text-sm text-muted-foreground">
              <p>(11) 3744-5393</p>
              <p className="mt-2">R. Enxovia, 472 - Vila Sao Francisco</p>
              <p>São Paulo - SP, 04711-030</p>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-foreground mb-6">Institucional</h4>
            <ul className="space-y-4 text-sm text-muted-foreground">
              <li><button onClick={() => document.getElementById('sobre')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-primary transition-colors">Quem somos</button></li>
              <li><button onClick={() => document.getElementById('solucoes')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-primary transition-colors">Soluções</button></li>
              <li><button onClick={() => document.getElementById('metricas')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-primary transition-colors">Impacto</button></li>
              <li><Link to="/login" className="hover:text-primary transition-colors">Acesso ao Portal</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-foreground mb-6">Soluções</h4>
            <ul className="space-y-4 text-sm text-muted-foreground">
              <li><span className="hover:text-primary cursor-default transition-colors">Acompanhamento em Tempo Real</span></li>
              <li><span className="hover:text-primary cursor-default transition-colors">Gestão Financeira e Custos</span></li>
              <li><span className="hover:text-primary cursor-default transition-colors">Controle de Materiais</span></li>
              <li><span className="hover:text-primary cursor-default transition-colors">Documentação Centralizada</span></li>
              <li><span className="hover:text-primary cursor-default transition-colors">Central de Atendimento</span></li>
              <li><span className="hover:text-primary cursor-default transition-colors">Gestão de Equipes</span></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-foreground mb-6">Legal & LGPD</h4>
            <ul className="space-y-4 text-sm text-muted-foreground">
              <li><Link to="/politica-de-privacidade" className="hover:text-primary transition-colors">Aviso de Privacidade</Link></li>
              <li><Link to="/termos-de-uso" className="hover:text-primary transition-colors">Termos de Uso</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-border flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} KL Engenharia. Todos os direitos reservados.</p>
          <p>
            Desenvolvido por <span className="font-semibold text-foreground">FCS-STUDIO</span>
          </p>
        </div>
      </div>
    </footer>
  );
};
