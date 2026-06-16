import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/components/AuthProvider';
import {
  useClientsQuery, useTeamMembersQuery, useProjectsQuery, useStagesQuery,
  useUpdatesQuery, useCommentsQuery, useDocumentsQuery, useCallsQuery, useCostsQuery,
  usePaymentsQuery,
} from '@/hooks/useSupabaseData';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { hydrateClients } from '@/stores/clientStore';
import { hydrateTeamMembers } from '@/stores/teamStore';
import {
  hydrateProjects, hydrateStages, hydrateCalls, hydrateComments,
  hydrateDocuments, hydrateUpdates, hydrateCosts, hydratePayments,
} from '@/stores/projectStore';
import { RefreshCw } from 'lucide-react';
import { LoadingState } from '@/components/loading/LoadingState';
import { Progress } from '@/components/ui/progress';


interface DataProviderProps {
  children: React.ReactNode;
}

export function DataProvider({ children }: DataProviderProps) {
  const [hydrated, setHydrated] = useState(false);
  const { activePortal, activeClientId } = useAuth();
  useRealtimeSync();
  const isClientScope = activePortal === 'client' && !!activeClientId;
  const scopedClientId = isClientScope ? activeClientId! : null;

  const clientsQ = useClientsQuery();
  const teamQ = useTeamMembersQuery();
  const projectsQ = useProjectsQuery(scopedClientId);
  const stagesQ = useStagesQuery(scopedClientId);
  const updatesQ = useUpdatesQuery(scopedClientId);
  const commentsQ = useCommentsQuery();
  const documentsQ = useDocumentsQuery(scopedClientId);
  const callsQ = useCallsQuery(scopedClientId);
  const costsQ = useCostsQuery(scopedClientId);
  const paymentsQ = usePaymentsQuery(scopedClientId);

  const queries = [clientsQ, teamQ, projectsQ, stagesQ, updatesQ, commentsQ, documentsQ, callsQ, costsQ, paymentsQ];
  const isLoading = queries.some(q => q.isLoading);
  const isFetching = queries.some(q => q.isFetching);
  const hasError = queries.some(q => q.error);

  // Escopo do Portal do Cliente:
  // - Fase 2 (DB): projects/stages/documents/calls/updates já vêm de RPCs blindadas
  //   por assert_client_portal_access — impossível vazar dados de outro cliente.
  // - Fase 1 (UI): clients/comments ainda passam por post-filter como defesa em camadas.

  useEffect(() => {
    if (!isLoading && !isFetching && !hasError &&
        clientsQ.data && teamQ.data && projectsQ.data && stagesQ.data &&
        updatesQ.data && commentsQ.data && documentsQ.data && callsQ.data && costsQ.data && paymentsQ.data) {
      const scopedClients = isClientScope
        ? clientsQ.data.filter(c => c.id === activeClientId)
        : clientsQ.data;
      // Projects já vêm escopados pela RPC quando isClientScope.
      const scopedProjects = projectsQ.data;
      const projectIdSet = new Set(scopedProjects.map(p => p.id));
      // Defesa em camadas: mesmo com RPCs filtrando no banco, fazemos um filtro
      // local final para garantir que nada fora do escopo entre nas stores.
      const inScope = <T extends { projectId: string }>(arr: T[]) =>
        isClientScope ? arr.filter(x => projectIdSet.has(x.projectId)) : arr;

      const scopedStages = inScope(stagesQ.data);
      const scopedUpdates = inScope(updatesQ.data);
      const updateIdSet = new Set(scopedUpdates.map(u => u.id));
      const scopedComments = isClientScope
        ? commentsQ.data.filter(c => updateIdSet.has(c.updateId))
        : commentsQ.data;
      const scopedDocuments = inScope(documentsQ.data);
      const scopedCalls = inScope(callsQ.data);
      const scopedCosts = inScope(costsQ.data);
      const scopedPayments = inScope(paymentsQ.data);

      hydrateClients(scopedClients);
      hydrateTeamMembers(teamQ.data);
      hydrateProjects(scopedProjects);
      hydrateStages(scopedStages);
      hydrateUpdates(scopedUpdates);
      hydrateComments(scopedComments);
      hydrateDocuments(scopedDocuments);
      hydrateCalls(scopedCalls);
      hydrateCosts(scopedCosts);
      hydratePayments(scopedPayments);
      setHydrated(true);
    }
  }, [isLoading, isFetching, hasError, clientsQ.data, teamQ.data, projectsQ.data, stagesQ.data,
      updatesQ.data, commentsQ.data, documentsQ.data, callsQ.data, costsQ.data, paymentsQ.data,
      isClientScope, activeClientId]);

  const handleRetry = () => {
    queries.forEach(q => q.refetch());
  };

  if (isLoading || (isFetching && !hydrated)) {
    const successCount = queries.filter(q => q.isSuccess).length;
    const progress = (successCount / queries.length) * 100;
    
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <div className="fixed top-0 left-0 right-0 z-base">
          <Progress value={progress} className="h-1 rounded-none bg-transparent" />
        </div>
        <LoadingState variant="dashboard" audience={activePortal === 'client' ? 'client' : 'internal'} onRetry={handleRetry} />
      </div>
    );
  }


  if (hasError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <p className="text-destructive font-medium">Erro ao carregar dados</p>
          <p className="text-sm text-muted-foreground">Verifique sua conexão e tente novamente.</p>
          <Button variant="outline" size="sm" onClick={handleRetry} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Tentar novamente
          </Button>
        </div>
      </div>
    );
  }

  if (!hydrated) return null;

  return <>{children}</>;
}
