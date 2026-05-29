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
import { PageSkeleton } from '@/components/PageSkeleton';

interface DataProviderProps {
  children: React.ReactNode;
}

export function DataProvider({ children }: DataProviderProps) {
  const [hydrated, setHydrated] = useState(false);
  const { activePortal, activeClientId } = useAuth();
  useRealtimeSync();
  const clientsQ = useClientsQuery();
  const teamQ = useTeamMembersQuery();
  const projectsQ = useProjectsQuery();
  const stagesQ = useStagesQuery();
  const updatesQ = useUpdatesQuery();
  const commentsQ = useCommentsQuery();
  const documentsQ = useDocumentsQuery();
  const callsQ = useCallsQuery();
  const costsQ = useCostsQuery();
  const paymentsQ = usePaymentsQuery();

  const queries = [clientsQ, teamQ, projectsQ, stagesQ, updatesQ, commentsQ, documentsQ, callsQ, costsQ, paymentsQ];
  const isLoading = queries.some(q => q.isLoading);
  const hasError = queries.some(q => q.error);

  // Escopo do Portal do Cliente: quando activePortal === 'client', tudo é filtrado por activeClientId.
  // Isso protege contra "modo Deus" do internal entrando no portal cliente e vendo várias obras.
  const isClientScope = activePortal === 'client' && !!activeClientId;

  useEffect(() => {
    if (!isLoading && !hasError &&
        clientsQ.data && teamQ.data && projectsQ.data && stagesQ.data &&
        updatesQ.data && commentsQ.data && documentsQ.data && callsQ.data && costsQ.data && paymentsQ.data) {
      const scopedClients = isClientScope
        ? clientsQ.data.filter(c => c.id === activeClientId)
        : clientsQ.data;
      const scopedProjects = isClientScope
        ? projectsQ.data.filter(p => p.clientId === activeClientId)
        : projectsQ.data;
      const projectIdSet = new Set(scopedProjects.map(p => p.id));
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
  }, [isLoading, hasError, clientsQ.data, teamQ.data, projectsQ.data, stagesQ.data,
      updatesQ.data, commentsQ.data, documentsQ.data, callsQ.data, costsQ.data, paymentsQ.data,
      isClientScope, activeClientId]);

  const handleRetry = () => {
    queries.forEach(q => q.refetch());
  };

  if (isLoading) {
    return <PageSkeleton variant="dashboard" />;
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
