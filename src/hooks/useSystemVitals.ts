import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

/**
 * Vitais do sistema — os sinais que fazem você AGIR, não os que enfeitem a tela.
 *
 * Deliberadamente fora daqui: "total de projetos", "total de usuários" e afins.
 * Isso é métrica de vaidade — o número está sempre lá, nunca muda nada. Um painel
 * de comando que mostra tudo acaba não mostrando nada.
 *
 * Cada vital abaixo tem uma resposta possível:
 * - login falhado em série → alguém tentando entrar à força
 * - deleção → algo sumiu e você quer saber o quê, agora
 * - cliente em silêncio → risco comercial esfriando sem ninguém ver
 *
 * NÃO temos: custo de servidor (Supabase/Vercel) — exige tokens de billing das
 * duas plataformas, que ninguém configurou. Inventar um número aqui seria pior
 * que não ter nenhum.
 */

export interface Vital {
  key: string;
  label: string;
  value: number;
  /** o que fazer quando o número não é zero */
  meaning: string;
  /** acima disto, o número é um problema */
  alertAbove: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function useSystemVitals(pollMs = 60_000) {
  const [vitals, setVitals] = useState<Vital[]>([]);
  /** 24 baldes de 1h com a contagem real de ações. O ritmo do negócio. */
  const [pulse, setPulse] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastSync, setLastSync] = useState<Date | null>(null);

  const load = useCallback(async () => {
    const now = Date.now();
    const since = new Date(now - DAY_MS).toISOString();

    // `head: true` + count: só o número volta, sem trafegar as linhas.
    // A última query traz os timestamps porque o PULSO precisa deles — é o único
    // caso em que vale pagar o tráfego.
    const [failures, deletes, activity, silent, stamps] = await Promise.all([
      supabase
        .from('login_failure_log')
        .select('id', { count: 'exact', head: true })
        .gte('created_at', since),
      supabase
        .from('audit_logs')
        .select('id', { count: 'exact', head: true })
        .ilike('action', '%delete%')
        .gte('created_at', since),
      supabase
        .from('audit_logs')
        .select('id', { count: 'exact', head: true })
        .gte('created_at', since),
      supabase
        .from('silence_alerts')
        .select('id', { count: 'exact', head: true })
        .gte('sent_at', since),
      supabase
        .from('audit_logs')
        .select('created_at')
        .gte('created_at', since)
        .order('created_at', { ascending: false })
        .limit(2000),
    ]);

    // Pulso: 24 baldes de 1h, do mais antigo ao agora. Contagem REAL de eventos —
    // não é tendência inventada a partir de um número só (erro que este produto
    // já cometeu uma vez, no painel do cliente, e corrigiu).
    const buckets = new Array(24).fill(0) as number[];
    for (const row of (stamps.data ?? []) as { created_at: string }[]) {
      const age = now - new Date(row.created_at).getTime();
      const idx = 23 - Math.floor(age / (60 * 60 * 1000));
      if (idx >= 0 && idx < 24) buckets[idx] += 1;
    }
    setPulse(buckets);

    setVitals([
      {
        key: 'login_failures',
        label: 'Logins falhados',
        value: failures.count ?? 0,
        meaning: 'Tentativas recusadas em 24h. Em série, é alguém forçando entrada.',
        alertAbove: 10,
      },
      {
        key: 'deletes',
        label: 'Deleções',
        value: deletes.count ?? 0,
        meaning: 'Registros apagados em 24h. Confira a trilha ao lado para ver o quê.',
        alertAbove: 5,
      },
      {
        key: 'silent_clients',
        label: 'Clientes em silêncio',
        value: silent.count ?? 0,
        meaning: 'Obras sem atividade que dispararam alerta. Risco comercial esfriando.',
        alertAbove: 0,
      },
      {
        key: 'activity',
        label: 'Ações registradas',
        value: activity.count ?? 0,
        meaning: 'Volume de operações em 24h. Zero num dia útil significa app parado.',
        alertAbove: Number.POSITIVE_INFINITY,
      },
    ]);
    setLastSync(new Date());
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
    const id = setInterval(() => void load(), pollMs);
    return () => clearInterval(id);
  }, [load, pollMs]);

  return { vitals, pulse, loading, lastSync, reload: load };
}
