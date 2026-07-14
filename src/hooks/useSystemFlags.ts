import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

/**
 * Flags do sistema — kill switches e protocolos DEFCON do O.M.N.I.
 *
 * Uma linha de `system_flags` muda → o Realtime avisa todo browser aberto e o
 * app se reconfigura em ~1s, sem deploy. É isso que faz o botão vermelho ser
 * um botão vermelho de verdade.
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

/** Sem resposta do banco ainda: assume tudo no ar. Nunca esconda módulo por falha de rede. */
const OPTIMISTIC_DEFAULT = true;

export function useSystemFlags() {
  const [flags, setFlags] = useState<FlagMap>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error: err } = await supabase
      .from('system_flags')
      .select('key, enabled, category, label, description, updated_at, updated_by')
      .order('key');

    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }

    const map: FlagMap = {};
    for (const row of (data ?? []) as SystemFlag[]) map[row.key] = row;
    setFlags(map);
    setError(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();

    const channel = supabase
      .channel('omni-system-flags')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'system_flags' },
        (payload) => {
          setFlags((prev) => {
            const next = { ...prev };
            if (payload.eventType === 'DELETE') {
              const old = payload.old as Partial<SystemFlag>;
              if (old.key) delete next[old.key];
            } else {
              const row = payload.new as SystemFlag;
              next[row.key] = row;
            }
            return next;
          });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [load]);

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
    const { error: err } = await supabase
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
    reload: load,
  };
}
