Para melhorar a UX do portal do cliente, proponho as seguintes implementações focadas em agilidade, transparência e personalização:

### 1. Busca Global (Command Palette)
Adicionar o `CommandPalette` (⌘K) também no portal do cliente. Isso permitirá que o cliente navegue instantaneamente entre diferentes obras, documentos específicos e seções de aprovação sem precisar clicar em vários menus.

### 2. Hub de "Próximas Ações" no Dashboard
Criar um card contextual no topo do dashboard que destaca a ação mais crítica para o cliente no momento (ex: "Você precisa aprovar o orçamento da etapa X" ou "Nova atualização de obra disponível").

### 3. Melhoria na Visualização de Documentos
Implementar uma pré-visualização rápida de documentos diretamente no portal (usando um modal ou lateral) para evitar downloads desnecessários de PDFs simples.

### 4. Integração de Chat/Suporte Facilitada
Adicionar um acesso rápido para falar com o responsável pela obra diretamente do dashboard ou do detalhe do projeto, reduzindo a fricção na comunicação.

### 5. Modo Escuro Refinado
Garantir que todos os componentes do portal do cliente estejam 100% otimizados para o tema escuro, oferecendo conforto visual em diferentes ambientes.

---

**Detalhes Técnicos:**
- Registro do `CommandPalette` no `ClientLayout.tsx`.
- Criação do componente `DashboardNextAction.tsx` para o "Hub de Ações".
- Atualização do `DocumentList.tsx` para incluir `QuickLook`.
- Otimização de variáveis de cor CSS para contraste no modo escuro.