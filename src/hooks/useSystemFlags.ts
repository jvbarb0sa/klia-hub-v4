import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

/**
 * Flags do sistema — kill switches e protocolos DEFCON do O.M.N.I.
 *
 * Uma linha de `system_flags` muda → o Realtime avisa todo browser aberto e o
 * app se reconfigura em ~1s, sem deploy. É isso que faz o botão vermelho ser
 * um botão vermelho de verdade.
 *
 * ARQUITETURA: o canal e o cache são ÚNICOS no módulo, não por componente.
 * A primeira versão abria um canal por hook — e como o hook é usado em três
 * lugares (MaintenanceGate, sidebar, O.M.N.I.), três canais disputavam o mesmo
 * tópico. O Realtime recusa join duplicado no mesmo tópico, então os canais
 * extras entravam em erro. Agora: um canal, N assinantes, contagem de referência.
 *
 * Semântica:
 * - `kill_switch` (module.*, client.*): enabled = módulo NO AR. Desligar esconde.
 * - `protocol` (maintenance_mode, read_only_vault): enabled = protocolo ATIVO.
 *
 * A escrita é barrada por RLS no banco (só `is_admin`). O front nem tenta
 * esconder o botão de quem não é admin como defesa — só como cortesia visual.
 */

export interface SystemFlag {
  key: string;
  enabled: boolean;
  category: 'kill_switch' | 'protocol';
  label: string;
  description: string | null;
  updated_at: string;
  updated_by: string | null;
}

type FlagMap = Record<string, SystemFlag>;

interface Snapshot {
  flags: FlagMap;
  loading: boolean;
  error: string | null;
}

/** Sem resposta do banco ainda: assume tudo no ar. Nunca esconda módulo por falha de rede. */
const OPTIMISTIC_DEFAULT = true;

// ── Store único do módulo ───────────────────────────────────────────────────

let snapshot: Snapshot = { flags: {}, loading: true, error: null };
const listeners = new Set<() => void>();
let channel: ReturnType<typeof supabase.channel> | null = null;
let refCount = 0;

function emit(next: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((l) => l());
}

async function fetchFlags() {
  const { data, error } = await (supabase as any)
    .from('system_flags')
    .select('key, enabled, category, label, description, updated_at, updated_by')
    .order('key');

  if (error) {
    // Tabela ausente (migration não aplicada) cai aqui. Não é fatal: o app segue
    // com o padrão otimista — tudo no ar, nada congelado.
    emit({ loading: false, error: error.message });
    return;
  }

  const map: FlagMap = {};
  for (const row of ((data ?? []) as unknown as SystemFlag[])) map[row.key] = row;
  emit({ flags: map, loading: false, error: null });
}

function connect() {
  if (channel) return;

  channel = supabase
    .channel('omni-system-flags')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'system_flags' },
      (payload) => {
        const next = { ...snapshot.flags };
        if (payload.eventType === 'DELETE') {
          const old = payload.old as Partial<SystemFlag>;
          if (old.key) delete next[old.key];
        } else {
          const row = payload.new as SystemFlag;
          next[row.key] = row;
        }
        emit({ flags: next });
      },
    )
    .subscribe();
}

function disconnect() {
  if (!channel) return;
  void supabase.removeChannel(channel);
  channel = null;
}

export function useSystemFlags() {
  const [, force] = useState(0);

  useEffect(() => {
    const listener = () => force((n) => n + 1);
    listeners.add(listener);

    refCount += 1;
    if (refCount === 1) {
      connect();
      void fetchFlags();
    }

    return () => {
      listeners.delete(listener);
      refCount -= 1;
      // Último consumidor saiu: fecha o canal para não vazar conexão.
      if (refCount === 0) disconnect();
    };
  }, []);

  const { flags, loading, error } = snapshot;

  /** Um módulo está no ar? Flag ausente = sim (módulo novo ainda não catalogado). */
  const isEnabled = useCallback(
    (key: string) => flags[key]?.enabled ?? OPTIMISTIC_DEFAULT,
    [flags],
  );

  /** Um protocolo DEFCON está ativo? Ausente = não (nunca congele por acidente). */
  const isProtocolActive = useCallback(
    (key: 'maintenance_mode' | 'read_only_vault') => flags[key]?.enabled ?? false,
    [flags],
  );

  /** Escrita: o banco recusa se quem chamou não for admin. */
  const setFlag = useCallback(async (key: string, enabled: boolean) => {
    const { error: err } = await (supabase as any)
      .from('system_flags')
      .update({ enabled })
      .eq('key', key);
    if (err) throw new Error(err.message);
  }, []);

  return {
    flags,
    list: Object.values(flags),
    loading,
    error,
    isEnabled,
    isProtocolActive,
    setFlag,
    reload: fetchFlags,
  };
}
