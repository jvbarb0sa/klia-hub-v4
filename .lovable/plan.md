## Plano de Refatoração do Dashboard Interno

1. **Command Strip**: Criar um novo componente `DashboardCommandStrip` para exibir 4 indicadores compactos no topo.
2. **Missões Críticas**: Criar `CriticalMissions` que funde a lógica de `SignalsCenter` e `AIDiagnosticBlock`.
3. **Gargalos Ativos**: Criar `ActiveBottlenecks` (nova tabela operacional) para substituir `ActivityHeatmap`.
4. **Saúde Financeira**: Refinar a leitura de orçamento para mostrar tendência/burn rate.
5. **Reorganização**: Atualizar `InternalDashboard.tsx` para seguir a nova hierarquia (Command Strip -> Missões -> Gargalos -> Pendências -> Financeiro -> Feed).
6. **Limpeza**: Remover componentes legados (ActivityHeatmap, AIDiagnosticBlock isolado).

### Detalhes Técnicos
- **Command Strip**: Usar `div` flex com gap, sem cards pesados.
- **CriticalMissions**: Iterar sobre `signals` (já existentes no hook `useOperationalSignals`) e priorizar por severidade.
- **Gargalos**: Tabela simples ou lista densa com colunas (Projeto, Risco, Prazo, Bloqueio, Ação).
- **Responsividade**: Mobile com empilhamento vertical, desktop com grid denso.
