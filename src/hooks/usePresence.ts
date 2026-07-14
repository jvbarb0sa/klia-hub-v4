import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

/**
 * Presença em tempo real via Supabase Realtime.
 *
 * ARQUITETURA: existe UM canal `global-presence` no módulo inteiro, não um por
 * componente. Antes, cada `usePresence()` abria o seu — e como cinco páginas
 * usam o hook, mais o PresenceBeacon dos layouts, vários canais disputavam o
 * mesmo tópico. O Realtime recusa join duplicado, então os canais extras
 * quebravam. Agora: um canal, N assinantes, contagem de referência.
 *
 * Quem ANUNCIA a rota é só o beacon (via `announce`). Os hooks de página apenas
 * observam. A rota publicada é o `pathname` puro — nunca o conteúdo da tela.
 * Saber que alguém está numa tela é operação; saber o que ela lê ali seria
 * vigilância.
 */

export interface PresenceMeta {
  user_id: string;
  online_at: string;
  /** rota atual, ex.: /client/dashboard */
  path?: string;
  portal?: 'internal' | 'client' | null;
}

type PresenceMap = Record<string, PresenceMeta>;

// ── Canal único do módulo ───────────────────────────────────────────────────

let presences: PresenceMap = {};
/** Referência estável: recriar o Set a cada render faria loop em quem o usa como dep. */
let onlineIds: Set<string> = new Set();
const listeners = new Set<() => void>();
let channel: ReturnType<typeof supabase.channel> | null = null;
let channelUserId: string | null = null;
let refCount = 0;
/** Último contexto anunciado; reenviado quando o canal (re)conecta. */
let announced: { path?: string; portal?: PresenceMeta['portal'] } = {};

function emit() {
  listeners.forEach((l) => l());
}

function sync() {
  if (!channel) return;
  const state = channel.presenceState<PresenceMeta>();
  const flat: PresenceMap = {};
  for (const [id, entries] of Object.entries(state)) {
    // Cada aba do usuário gera uma entrada. Só o beacon publica `path`, então a
    // entrada COM rota é a que descreve onde a pessoa está.
    const withPath = entries.find((e) => e.path);
    const chosen =
      withPath ??
      [...entries].sort((a, b) => (b.online_at ?? '').localeCompare(a.online_at ?? ''))[0];
    if (chosen) flat[id] = chosen;
  }
  presences = flat;
  onlineIds = new Set(Object.keys(flat));
  emit();
}

function track(userId: string) {
  void channel?.track({
    user_id: userId,
    online_at: new Date().toISOString(),
    ...announced,
  } satisfies PresenceMeta);
}

function connect(userId: string) {
  if (channel) return;
  channelUserId = userId;

  channel = supabase.channel('global-presence', {
    config: { presence: { key: userId } },
  });

  channel
    .on('presence', { event: 'sync' }, sync)
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') track(userId);
    });
}

function disconnect() {
  if (!channel) return;
  void supabase.removeChannel(channel);
  channel = null;
  channelUserId = null;
  presences = {};
  onlineIds = new Set();
  emit();
}

function useChannel(userId: string | undefined) {
  const [, force] = useState(0);

  useEffect(() => {
    if (!userId) return;

    const listener = () => force((n) => n + 1);
    listeners.add(listener);

    refCount += 1;
    if (refCount === 1) connect(userId);

    return () => {
      listeners.delete(listener);
      refCount -= 1;
      if (refCount === 0) disconnect();
    };
  }, [userId]);
}

/**
 * Quem está online. Só observa — não anuncia nada.
 * Quem anuncia é o PresenceBeacon, montado uma vez em cada layout.
 */
export function usePresence(currentUserId: string | undefined): Set<string> {
  useChannel(currentUserId);
  return onlineIds;
}

/**
 * Anuncia "estou aqui, nesta tela". Só o PresenceBeacon usa.
 * Republica quando a rota muda, sem derrubar o canal.
 */
export function useAnnouncePresence(
  currentUserId: string | undefined,
  meta: { path?: string; portal?: PresenceMeta['portal'] },
) {
  useChannel(currentUserId);

  const { path, portal } = meta;

  useEffect(() => {
    if (!currentUserId) return;
    announced = { path, portal };
    // Se o canal ainda não subiu, o `subscribe` publica isto ao conectar.
    if (channel && channelUserId === currentUserId) track(currentUserId);
  }, [currentUserId, path, portal]);
}

/** Presença com o contexto de cada pessoa (rota, portal). Só o O.M.N.I. usa. */
export function usePresenceDetails(currentUserId: string | undefined): PresenceMap {
  useChannel(currentUserId);
  return presences;
}
