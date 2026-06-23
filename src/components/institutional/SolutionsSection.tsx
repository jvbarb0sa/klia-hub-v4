import { Activity, DollarSign, Package, FileText, HeadphonesIcon, Users, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

const solutions = [
  {
    title: 'Acompanhamento em Tempo Real',
    description: 'Pare de sofrer com dados desatualizados. Acompanhe a linha do tempo e o progresso da sua obra em tempo real, garantindo precisão nas decisões.',
    icon: Activity,
    color: 'text-emerald-500',
    bg: 'bg-emerald-500/10'
  },
  {
    title: 'Gestão Financeira e Custos',
    description: 'Simplifique o ciclo financeiro do projeto. Tenha visibilidade completa de custos, orçamentos e aprovações, reduzindo riscos e desvios.',
    icon: DollarSign,
    color: 'text-blue-500',
    bg: 'bg-blue-500/10'
  },
  {
    title: 'Controle de Materiais',
    description: 'Garanta a eficiência em todas as etapas de suprimentos. Realize verificações de estoque, compras e recebimentos minimizando atrasos.',
    icon: Package,
    color: 'text-amber-500',
    bg: 'bg-amber-500/10'
  },
  {
    title: 'Documentação Centralizada',
    description: 'Acelere seu processo de aprovação e elimine a papelada. Projetos, NDA, relatórios semanais e arquivos vitais sempre seguros e acessíveis.',
    icon: FileText,
    color: 'text-indigo-500',
    bg: 'bg-indigo-500/10'
  },
  {
    title: 'Central de Atendimento',
    description: 'Transforme a comunicação com nossa central de chamados. Registre solicitações e acompanhe resoluções de forma transparente e ágil.',
    icon: HeadphonesIcon,
    color: 'text-primary',
    bg: 'bg-primary/10'
  },
  {
    title: 'Gestão de Equipes',
    description: 'Conecte profissionais, engenheiros e clientes. Desbrave novas oportunidades otimizando o fluxo de trabalho de todos os envolvidos no projeto.',
    icon: Users,
    color: 'text-purple-500',
    bg: 'bg-purple-500/10'
  }
];

export const SolutionsSection = () => {
  return (
    <section id="solucoes" className="py-24 bg-card">
      <div className="container mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-6 text-foreground">
            Ecossistema completo para a sua engenharia
          </h2>
          <p className="text-lg text-muted-foreground">
            Explore as ferramentas criadas para conectar informações e otimizar cada fase do seu projeto, reduzindo custos e aumentando a segurança.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {solutions.map((item, index) => (
            <div 
              key={index} 
              className="group rounded-2xl border border-border bg-background p-8 hover:shadow-xl hover:border-primary/30 transition-all duration-300"
            >
              <div className={`w-14 h-14 rounded-xl flex items-center justify-center mb-6 ${item.bg}`}>
                <item.icon className={`h-7 w-7 ${item.color}`} />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-3">{item.title}</h3>
              <p className="text-muted-foreground leading-relaxed mb-8">
                {item.description}
              </p>
              <Button variant="ghost" className="group-hover:text-primary p-0 h-auto font-semibold hover:bg-transparent flex items-center gap-2">
                Conheça a funcionalidade
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
