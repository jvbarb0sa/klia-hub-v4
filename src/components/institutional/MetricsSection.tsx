export const MetricsSection = () => {
  return (
    <section id="metricas" className="py-24 bg-background border-t border-border">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          
          <div>
            <div className="mb-12">
              <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-6 text-foreground">
                Uma empresa independente e inovadora
              </h2>
              <p className="text-lg text-muted-foreground">
                A KLIA HUB transforma o caos do canteiro de obras em gestão previsível e poderosa. Aqui está uma visão do nosso alcance e solidez no mercado de engenharia:
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8">
              <div>
                <h3 className="text-4xl md:text-5xl font-extrabold text-primary mb-2">+100</h3>
                <p className="text-sm text-foreground font-medium">Obras gerenciadas em todo o Brasil</p>
              </div>
              <div>
                <h3 className="text-4xl md:text-5xl font-extrabold text-primary mb-2">+2M</h3>
                <p className="text-sm text-foreground font-medium">De dados processados com precisão diária</p>
              </div>
              <div>
                <h3 className="text-4xl md:text-5xl font-extrabold text-primary mb-2">100%</h3>
                <p className="text-sm text-foreground font-medium">Transparência para o cliente</p>
              </div>
              <div>
                <h3 className="text-4xl md:text-5xl font-extrabold text-primary mb-2">+15</h3>
                <p className="text-sm text-foreground font-medium">Anos de experiência no mercado de engenharia</p>
              </div>
            </div>
          </div>

          <div className="space-y-8 bg-card p-10 rounded-3xl border border-border">
            <div>
              <h4 className="text-xl font-bold text-foreground mb-2 flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm">1</span>
                Uma só visão
              </h4>
              <p className="text-muted-foreground ml-11">
                Não importa onde a obra esteja, somos uma equipe unida, movida pela mesma missão: entregar projetos com eficiência e confiança.
              </p>
            </div>
            
            <div>
              <h4 className="text-xl font-bold text-foreground mb-2 flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm">2</span>
                Presença abrangente
              </h4>
              <p className="text-muted-foreground ml-11">
                Atuamos em diversas regiões, integrando culturas e perspectivas, sempre abertos a formas inovadoras de resolver desafios estruturais.
              </p>
            </div>

            <div>
              <h4 className="text-xl font-bold text-foreground mb-2 flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm">3</span>
                Simplicidade e precisão
              </h4>
              <p className="text-muted-foreground ml-11">
                Onde quer que operemos, desvendamos fluxos complexos e os transformamos em soluções claras, com coragem e transparência radical.
              </p>
            </div>
            
            <div>
              <h4 className="text-xl font-bold text-foreground mb-2 flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm">4</span>
                Tecnologia e conexão
              </h4>
              <p className="text-muted-foreground ml-11">
                Valorizamos tanto a precisão da engenharia quanto a empatia no atendimento ao cliente, equilibrando inovação com entendimento humano.
              </p>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};
