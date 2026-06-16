import { TrendingUp, TrendingDown, Minus, LayoutGrid, FileText, CheckSquare, Settings } from 'lucide-react';

const kpis = [
  { label: "Orçamento Previsto", value: "R$ 2.450.000,00", trend: "up" as const, change: "+4.2%" },
  { label: "Realizado", value: "R$ 1.870.320,00", trend: "down" as const, change: "-2.1%" },
  { label: "Obras Ativas", value: "12", trend: "stable" as const, change: "0%" },
  { label: "Aprovações Pendentes", value: "7", trend: "up" as const, change: "+3" },
];

const trendIcon = {
  up: <TrendingUp className="h-4 w-4" />,
  down: <TrendingDown className="h-4 w-4" />,
  stable: <Minus className="h-4 w-4" />,
};

const trendClass = {
  up: "trend-up",
  down: "trend-down",
  stable: "trend-stable",
};

const navItems = [
  { icon: LayoutGrid, label: "Dashboard", active: true },
  { icon: LayoutGrid, label: "Pipeline" },
  { icon: FileText, label: "Contratos" },
  { icon: CheckSquare, label: "Aprovações", badge: 7 },
];

const recentProjects = [
  { name: "Ed. Aurora Tower", status: "active" as const, progress: 72, budget: "R$ 840.000,00" },
  { name: "Res. Parque Verde", status: "cooling" as const, progress: 45, budget: "R$ 620.000,00" },
  { name: "Galpão Industrial SP", status: "risk" as const, progress: 28, budget: "R$ 1.200.000,00" },
  { name: "Retrofit Cj. Comercial", status: "active" as const, progress: 91, budget: "R$ 380.000,00" },
];

const statusLabel = {
  active: "Ativo",
  cooling: "Esfriando",
  risk: "Risco",
  lost: "Perdido",
};

const Index = () => {
  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="w-[240px] flex-shrink-0 bg-sidebar border-r border-sidebar-border flex flex-col">
        {/* Logo */}
        <div className="h-14 flex items-center px-5 border-b border-sidebar-border">
          <span className="font-display text-base font-semibold tracking-[-0.02em] text-foreground">
            KL
          </span>
          <span className="mx-1.5 text-muted-foreground">|</span>
          <span className="font-display text-sm font-medium text-muted-foreground">
            Hub da Obra
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.label}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors duration-150 ${
                item.active
                  ? "bg-sidebar-accent text-foreground font-medium border-l-[3px] border-primary -ml-px"
                  : "text-sidebar-foreground hover:bg-sidebar-accent/60"
              }`}
            >
              <item.icon className="h-[18px] w-[18px]" />
              <span>{item.label}</span>
              {item.badge && (
                <span className="ml-auto font-mono-data text-xs bg-destructive text-destructive-foreground px-1.5 py-0.5 rounded-md min-w-[20px] text-center">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-3 py-3 border-t border-sidebar-border">
          <button className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm text-sidebar-foreground hover:bg-sidebar-accent/60 transition-colors duration-150">
            <Settings className="h-[18px] w-[18px]" />
            <span>Configurações</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {/* Header */}
        <header className="h-14 flex items-center justify-between px-8 border-b border-border bg-card/50">
          <div>
            <h1 className="font-display text-base font-semibold tracking-[-0.02em] text-foreground">
              Dashboard
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-md bg-primary/10 flex items-center justify-center">
              <span className="font-mono-data text-xs font-medium text-primary">KL</span>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="p-8">
          {/* KPIs */}
          <div className="grid grid-cols-4 gap-6 mb-8">
            {kpis.map((kpi, i) => (
              <div
                key={kpi.label}
                className="panel p-5 transition-all duration-150"
                style={{
                  animation: `fade-in 0.15s ease-out ${i * 0.1}s both`,
                }}
              >
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
                  {kpi.label}
                </p>
                <div className="flex items-end justify-between">
                  <span className="text-pipeline-value font-display text-foreground">
                    {kpi.value}
                  </span>
                  <div className={`flex items-center gap-1 text-xs font-mono-data ${trendClass[kpi.trend]}`}>
                    {trendIcon[kpi.trend]}
                    <span>{kpi.change}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Projects table */}
          <div className="panel">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Obras Recentes
              </h2>
            </div>
            <div className="divide-y divide-border">
              {recentProjects.map((project, i) => (
                <div
                  key={project.name}
                  className="flex items-center px-5 py-4 hover:bg-muted/40 transition-colors duration-150 cursor-pointer"
                  style={{
                    animation: `fade-in 0.15s ease-out ${(i + 4) * 0.08}s both`,
                  }}
                >
                  {/* Status indicator */}
                  <div
                    className={`w-[3px] h-8 rounded-full mr-4 bg-status-${project.status}`}
                  />

                  {/* Name */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {project.name}
                    </p>
                    <p className={`text-xs mt-0.5 status-${project.status}`}>
                      {statusLabel[project.status]}
                    </p>
                  </div>

                  {/* Progress */}
                  <div className="w-32 mx-6">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-muted-foreground">Progresso</span>
                      <span className="font-mono-data text-xs text-foreground">{project.progress}%</span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-status-${project.status} transition-all duration-500`}
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Budget */}
                  <div className="text-right">
                    <p className="font-mono-data text-sm text-foreground">{project.budget}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Orçamento</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Index;
