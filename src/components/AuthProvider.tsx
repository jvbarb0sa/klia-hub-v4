import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { clear } from 'idb-keyval';
import type { User } from '@supabase/supabase-js';
import { queryClient } from '@/lib/queryClient';
import { clearProjectStore } from '@/stores/projectStore';
import { clearClientStore } from '@/stores/clientStore';
import { clearNotificationStore } from '@/stores/notificationStore';
import { clearChecklistStore } from '@/stores/checklistStore';
import { clearTeamStore } from '@/stores/teamStore';
import { logAuth } from '@/lib/authDiagnostics';
import { toast } from 'sonner';

type PortalRole = 'client' | 'internal';

/**
 * Linha bruta retornada pelo PostgREST para `user_roles`.
 * `internal_access_level` é opcional porque em ambientes antigos a coluna
 * ainda não existe (fallback executa `select('role')` apenas).
 */
export type UserRoleRow = {
  role: PortalRole;
  internal_access_level?: string | null;
};

export interface AccessPayload {
  portalRoles: PortalRole[];
  internalAccessLevel: string | null;
}

/**
 * Mapeia o payload cru de `user_roles` para o formato consumido pelo
 * AuthProvider. Centralizado para garantir consistência entre o fetch
 * inicial e o `refreshAccess` (mesma normalização, mesmo fallback).
 *
 * Regras:
 * - `internal_access_level` é trimado; string vazia vira null.
 * - Se existe a role `internal` mas sem nível definido, assume `admin`
 *   como fallback seguro para não bloquear telas que checam nível.
 * - Sem role `internal` ⇒ nível sempre null.
 */
export function mapUserRolesPayload(rows: UserRoleRow[] | null | undefined): AccessPayload {
  const data = rows ?? [];
  const portalRoles = data.map((r) => r.role);
  const internalRow = data.find((r) => r.role === 'internal');
  const raw = internalRow?.internal_access_level;
  const normalized = typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : null;
  const internalAccessLevel = internalRow ? (normalized ?? 'admin') : null;
  return { portalRoles, internalAccessLevel };
}

export interface Profile {
  id: string;
  full_name: string;
  title: string;
  phone: string;
  avatar_url: string | null;
}

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
  /** Re-consulta user_roles e atualiza portalRoles + internalAccessLevel sem exigir logout. */
  refreshAccess: () => Promise<void>;
  portalRoles: PortalRole[];
  activePortal: PortalRole | null;
  setActivePortal: (role: PortalRole) => void;
  /** Cliente atualmente ativo no Portal do Cliente. Obrigatório quando activePortal === 'client'. */
  activeClientId: string | null;
  /** IDs de cliente aos quais o usuário tem vínculo real (via client_users). Vazio para internal puro. */
  linkedClientIds: string[];
  setActiveClientId: (clientId: string | null) => void;
  loading: boolean;
  signOut: () => Promise<void>;
  /** @deprecated use activePortal */
  portalRole: PortalRole | null;
  /** Nível de acesso da equipe interna (ex: 'admin', 'engineer', 'viewer'). Nulo para clientes. */
  internalAccessLevel: string | null;
  /** Verdadeiro enquanto refreshAccess está em execução. */
  accessRefreshing: boolean;
  /** Horário da última atualização bem-sucedida das permissões. */
  accessLastRefreshAt: Date | null;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  refreshProfile: async () => {},
  refreshAccess: async () => {},
  portalRoles: [],
  activePortal: null,
  setActivePortal: () => {},
  activeClientId: null,
  linkedClientIds: [],
  setActiveClientId: () => {},
  loading: true,
  signOut: async () => {},
  portalRole: null,
  internalAccessLevel: null,
  accessRefreshing: false,
  accessLastRefreshAt: null,
});

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [portalRoles, setPortalRoles] = useState<PortalRole[]>([]);
  const [activePortal, setActivePortalState] = useState<PortalRole | null>(null);
  const [activeClientId, setActiveClientIdState] = useState<string | null>(null);
  const [linkedClientIds, setLinkedClientIds] = useState<string[]>([]);
  const [internalAccessLevel, setInternalAccessLevel] = useState<string | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [rolesLoaded, setRolesLoaded] = useState(false);
  const [accessRefreshing, setAccessRefreshing] = useState(false);
  const [accessLastRefreshAt, setAccessLastRefreshAt] = useState<Date | null>(null);
  const userIdRef = useRef<string | null>(null);
  userIdRef.current = user?.id ?? null;
  // Refs para detectar mudanças de permissões entre refreshes e disparar toast.
  const prevRolesRef = useRef<PortalRole[] | null>(null);
  const prevLevelRef = useRef<string | null | undefined>(undefined);

  const loading = !sessionReady || (!rolesLoaded && !!user);

  const setActivePortal = (role: PortalRole) => {
    if (activePortal !== role) {
      clearProjectStore();
      clearNotificationStore();
      clearTeamStore();
      queryClient.clear();
    }
    setActivePortalState(role);
    sessionStorage.setItem('active-portal', role);
    // Ao voltar para portal interno, limpa o cliente simulado.
    if (role === 'internal') {
      setActiveClientIdState(null);
      sessionStorage.removeItem('active-client-id');
    }
  };

  const setActiveClientId = (clientId: string | null) => {
    const previous = activeClientId;

    if (previous !== clientId) {
      clearProjectStore();
      clearNotificationStore();
      clearTeamStore();
      queryClient.clear();

      // Um interno abrindo a visão de um cliente lê contratos, faturas e documentos
      // dele. Isso precisa deixar rastro — o titular tem direito de saber quem
      // acessou seus dados. A função carimba auth.uid() no servidor.
      // Falha de rede aqui não pode travar a navegação: registramos e seguimos.
      if (previous) {
        void supabase
          .rpc('log_simulation_access', { target_client_id: previous, event: 'exit' })
          .then(({ error }) => {
            if (error) console.warn('[audit] falha ao registrar saída da simulação', error);
          });
      }
      if (clientId) {
        void supabase
          .rpc('log_simulation_access', { target_client_id: clientId, event: 'enter' })
          .then(({ error }) => {
            if (error) console.warn('[audit] falha ao registrar entrada na simulação', error);
          });
      }
    }

    setActiveClientIdState(clientId);
    if (clientId) {
      sessionStorage.setItem('active-client-id', clientId);
    } else {
      sessionStorage.removeItem('active-client-id');
    }
  };

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();
    setProfile(data as Profile | null);
  }, [user]);

  /** Re-lê apenas roles/nível a partir do backend, sem reset de portal ativo. */
  const refreshAccess = useCallback(async () => {
    const uid = userIdRef.current;
    if (!uid) return;
    setAccessRefreshing(true);
    try {
    type Res = { data: UserRoleRow[] | null; error: { code?: string; message?: string } | null };

    // Query com fallback para ambientes sem a coluna internal_access_level.
    const queryOnce = async (): Promise<Res> => {
      let r = (await supabase
        .from('user_roles')
        .select('role, internal_access_level')
        .eq('user_id', uid)) as unknown as Res;
      if (r.error && r.error.code === '42703') {
        r = (await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', uid)) as unknown as Res;
      }
      return r;
    };

    // Retry com backoff exponencial (300ms, 900ms, 2.7s) para falhas transientes
    // de rede ou ausência temporária de dados logo após signup/mudança de role.
    const MAX_ATTEMPTS = 3;
    let res: Res = { data: null, error: null };
    let lastErr: unknown = null;
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      try {
        res = await queryOnce();
      } catch (e) {
        // Ex.: falha de rede — supabase-js lança em vez de retornar error.
        lastErr = e;
        res = { data: null, error: { message: (e as Error)?.message } };
      }
      const transient = !!res.error || (res.data?.length ?? 0) === 0;
      if (!transient) break;
      if (attempt < MAX_ATTEMPTS - 1) {
        await new Promise(r => setTimeout(r, 300 * Math.pow(3, attempt)));
      }
    }

    if (res.error) {
      logAuth('roles_load_failed', {
        email: user?.email,
        extra: { src: 'refresh', code: res.error.code ?? 'network', err: String(lastErr ?? res.error.message ?? '') },
      });
      // Fallback: preserva estado anterior; não zera permissões por falha transitória.
      return;
    }

    const { portalRoles: nextRoles, internalAccessLevel: nextLevel } =
      mapUserRolesPayload(res.data);

    // Detecta mudança vs. estado anterior para notificar via toast (apenas após 1ª carga).
    const prevRoles = prevRolesRef.current;
    const prevLevel = prevLevelRef.current;
    const rolesChanged =
      prevRoles !== null &&
      (prevRoles.length !== nextRoles.length ||
        [...prevRoles].sort().join(',') !== [...nextRoles].sort().join(','));
    const levelChanged = prevLevel !== undefined && prevLevel !== nextLevel;

    setInternalAccessLevel(nextLevel);
    setPortalRoles(nextRoles);

    if (rolesChanged || levelChanged) {
      const parts: string[] = [];
      if (rolesChanged) parts.push(`papéis: ${nextRoles.join(', ') || 'nenhum'}`);
      if (levelChanged) parts.push(`nível: ${nextLevel ?? '—'}`);
      toast.success('Permissões atualizadas', {
        description: `Sem precisar sair — ${parts.join(' · ')}.`,
      });
    }

    prevRolesRef.current = nextRoles;
    prevLevelRef.current = nextLevel;
    setAccessLastRefreshAt(new Date());
    logAuth('roles_loaded', { email: user?.email, extra: { roles: nextRoles.join(',') || 'none', src: 'refresh' } });
    } finally {
      setAccessRefreshing(false);
    }
  }, [user?.email]);

  // 1) Auth listener
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
        if (!session?.user) {
          setPortalRoles([]);
          setProfile(null);
          setActivePortalState(null);
          setActiveClientIdState(null);
          setLinkedClientIds([]);
          setInternalAccessLevel(null);
          setRolesLoaded(false);
          sessionStorage.removeItem('active-portal');
          sessionStorage.removeItem('active-client-id');
        }
        setSessionReady(true);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setSessionReady(true);
    });

    const timeout = setTimeout(() => setSessionReady(true), 5000);

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  // 2) Fetch roles + profile whenever user changes (with retry and error safety)
  useEffect(() => {
    if (!user?.id) {
      setRolesLoaded(true);
      return;
    }

    let cancelled = false;
    setRolesLoaded(false);

    async function fetchRolesAndProfile(attempt = 0): Promise<void> {
      try {
        // 1) Tentativa com a coluna nova. Como a coluna pode não existir em
        // alguns ambientes, o payload é normalizado para UserRoleRow[] onde
        // internal_access_level é opcional/nullable.
        let roleDataResponse: { data: UserRoleRow[] | null; error: { code?: string } | null } =
          (await supabase
            .from('user_roles')
            .select('role, internal_access_level')
            .eq('user_id', user!.id)) as unknown as {
            data: UserRoleRow[] | null;
            error: { code?: string } | null;
          };

        // Fallback: coluna nova ausente (código 42703) — refaz apenas com 'role'.
        if (roleDataResponse.error && roleDataResponse.error.code === '42703') {
          console.warn('Fallback: internal_access_level column missing, fetching only roles.');
          roleDataResponse = (await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', user!.id)) as unknown as {
            data: UserRoleRow[] | null;
            error: { code?: string } | null;
          };
        }

        const [
          { data: profileData },
          { data: clientLinks },
        ] = await Promise.all([
          supabase.from('profiles').select('*').eq('id', user!.id).maybeSingle(),
          supabase.from('client_users').select('client_id').eq('user_id', user!.id),
        ]);

        if (cancelled) return;

        const roleErr = roleDataResponse.error;
        const roleData = roleDataResponse.data;

        // If the query itself errored (network/timeout), retry once
        if (roleErr && attempt < 2) {
          await new Promise((res) => setTimeout(res, 800));
          if (!cancelled) return fetchRolesAndProfile(attempt + 1);
          return;
        }

        // Mapper centralizado: mesma normalização usada em refreshAccess.
        const { portalRoles: roles, internalAccessLevel: nextLevel } =
          mapUserRolesPayload(roleData);
        setInternalAccessLevel(nextLevel);

        // Retry if roles came back empty (token might not be ready yet)
        if (roles.length === 0 && attempt < 2) {
          await new Promise((res) => setTimeout(res, 600));
          if (!cancelled) return fetchRolesAndProfile(attempt + 1);
          return;
        }

        setPortalRoles(roles);
        setProfile(profileData as Profile | null);
        logAuth(roles.length === 0 ? 'roles_empty' : 'roles_loaded', {
          email: user?.email,
          extra: { roles: roles.join(',') || 'none', attempt },
        });

        const linkedIds = (clientLinks ?? []).map((c: any) => c.client_id as string);
        setLinkedClientIds(linkedIds);

        const saved = sessionStorage.getItem('active-portal') as PortalRole | null;
        const active = saved && roles.includes(saved) ? saved : roles[0] ?? null;
        setActivePortalState(active);

        // Definir activeClientId inicial:
        // - Cliente real: usa o (único) vínculo. Se >1, mantém o salvo se ainda válido.
        // - Internal: respeita o que estava no sessionStorage (pode estar simulando algum cliente).
        const savedClientId = sessionStorage.getItem('active-client-id');
        const isInternal = roles.includes('internal');
        if (!isInternal && linkedIds.length > 0) {
          if (linkedIds.length === 1) {
            setActiveClientIdState(linkedIds[0]);
            sessionStorage.setItem('active-client-id', linkedIds[0]);
          } else if (savedClientId && linkedIds.includes(savedClientId)) {
            setActiveClientIdState(savedClientId);
          } else {
            setActiveClientIdState(linkedIds[0]);
            sessionStorage.setItem('active-client-id', linkedIds[0]);
          }
        } else if (isInternal) {
          // Só restaura se ainda estiver em portal cliente.
          if (active === 'client' && savedClientId) {
            setActiveClientIdState(savedClientId);
          } else {
            setActiveClientIdState(null);
            sessionStorage.removeItem('active-client-id');
          }
        }
      } catch {
        // Network-level failure, retry once, then give up gracefully
        if (!cancelled && attempt < 2) {
          await new Promise((res) => setTimeout(res, 800));
          if (!cancelled) return fetchRolesAndProfile(attempt + 1);
          return;
        }
        // Even on failure, mark roles as loaded to avoid infinite loading
        if (!cancelled) {
          setPortalRoles([]);
        }
      } finally {
        if (!cancelled) {
          setRolesLoaded(true);
        }
      }
    }

    fetchRolesAndProfile();
    return () => { cancelled = true; };
  }, [user?.id]);

  // 3) Auto-refresh: realtime em user_roles do próprio usuário + foco de janela.
  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel(`user-roles-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_roles', filter: `user_id=eq.${user.id}` },
        () => { refreshAccess(); }
      )
      .subscribe();

    const onFocus = () => {
      if (document.visibilityState === 'visible') refreshAccess();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);

    // Polling leve: fallback caso o realtime falhe/silencie nesta sessão.
    // Só dispara quando a aba está visível, para não gastar em segundo plano.
    const POLL_MS = 60_000;
    const pollId = window.setInterval(() => {
      if (document.visibilityState === 'visible') refreshAccess();
    }, POLL_MS);

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
      window.clearInterval(pollId);
    };
  }, [user?.id, refreshAccess]);

  const signOut = async () => {
    logAuth('signout', { email: user?.email });
    try {
      // Evita o envenenamento de cache IndexedDB (Data Leak) entre logins no mesmo tablet
      await clear();
    } catch (err) {
      console.error('Erro ao limpar base offline:', err);
    }
    
    // Limpeza em memória para sessão atual não vazar
    clearProjectStore();
    clearClientStore();
    clearNotificationStore();
    clearChecklistStore();
    clearTeamStore();
    queryClient.clear();

    await supabase.auth.signOut();
  };

  // Always render children, individual routes handle their own loading states
  return (
    <AuthContext.Provider value={{
      user,
      profile,
      refreshProfile,
      refreshAccess,
      portalRoles,
      activePortal,
      setActivePortal,
      activeClientId,
      linkedClientIds,
      setActiveClientId,
      loading,
      signOut,
      portalRole: activePortal,
      internalAccessLevel,
      accessRefreshing,
      accessLastRefreshAt,
    }}>
      {children}
    </AuthContext.Provider>
  );
}
