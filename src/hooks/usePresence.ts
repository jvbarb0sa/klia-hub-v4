import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';

/**
 * Presença em tempo real via Supabase Realtime.
 *
 * O canal `global-presence` é único no app: todo mundo autenticado se anuncia
 * nele. Além do id, cada um publica ONDE está (rota + portal) — é isso que faz
 * o painel de presença do O.M.N.I. mostrar o que a pessoa está olhando, e não
 * apenas que ela está viva.
 *
 * A rota publicada é o `pathname` puro (ex.: /internal/projects/abc). Não vai
 * conteúdo nenhum junto — nem nome de cliente, nem valores. Saber que alguém
 * está numa tela é operação; saber o que ela lê ali seria vigilância.
 */

export interface PresenceMeta {
  user_id: string;
  online_at: string;
  /** rota atual, ex.: /client/dashboard */
  path?: string;
  portal?: 'internal' | 'client' | null;
}

/**
 * Anuncia o usuário no canal e devolve quem está online.
 *
 * @param currentUserId id do usuário logado
 * @param meta contexto opcional (rota/portal) republicado quando muda
 */
export function usePresence(
  currentUserId: string | undefined,
  meta?: { path?: string; portal?: 'internal' | 'client' | null },
) {
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const path = meta?.path;
  const portal = meta?.portal;

  useEffect(() => {
    if (!currentUserId) return;

    const channel = supabase.channel('global-presence', {
      config: { presence: { key: currentUserId } },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        setOnlineUsers(new Set(Object.keys(channel.presenceState())));
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            user_id: currentUserId,
            online_at: new Date().toISOString(),
            path,
            portal,
          } satisfies PresenceMeta);
        }
      });

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
    // `path`/`portal` ficam fora: reassinar o canal a cada navegação seria
    // desperdício. A republicação acontece no efeito abaixo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserId]);

  // Mudou de tela? Republica sem derrubar o canal.
  useEffect(() => {
    const channel = channelRef.current;
    if (!channel || !currentUserId) return;

    void channel.track({
      user_id: currentUserId,
      online_at: new Date().toISOString(),
      path,
      portal,
    } satisfies PresenceMeta);
  }, [currentUserId, path, portal]);

  return onlineUsers;
}

/**
 * Mesma presença, com o contexto de cada pessoa (rota, portal).
 * Só o O.M.N.I. usa — o resto do app só precisa saber quem está online.
 */
export function usePresenceDetails(
  currentUserId: string | undefined,
): Record<string, PresenceMeta> {
  const [presences, setPresences] = useState<Record<string, PresenceMeta>>({});

  useEffect(() => {
    if (!currentUserId) return;

    // Só observa: quem anuncia é o usePresence montado no layout.
    const channel = supabase.channel('global-presence', {
      config: { presence: { key: currentUserId } },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<PresenceMeta>();
        const flat: Record<string, PresenceMeta> = {};
        for (const [id, entries] of Object.entries(state)) {
          // Cada aba/hook do usuário gera uma entrada. Só o beacon dos layouts
          // publica `path`, então a entrada COM rota é a que descreve onde a
          // pessoa está; as outras (hooks de página) são ruído sem contexto.
          const withPath = entries.find((e) => e.path);
          const chosen =
            withPath ??
            [...entries].sort((a, b) =>
              (b.online_at ?? '').localeCompare(a.online_at ?? ''),
            )[0];
          if (chosen) flat[id] = chosen;
        }
        setPresences(flat);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUserId]);

  return presences;
}
