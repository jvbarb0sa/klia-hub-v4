import { useMemo } from 'react';
import { isWithinInterval, startOfDay, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  CalendarEvent,
  TYPE_TO_CATEGORY,
} from '@/components/agenda/types';

export interface AgendaInsights {
  total: number;
  overdue: number;
  pendingDecisions: number;
  criticalDeadlines: number;
  weekRisks: number;
  peakDay: Date | null;
  peakCount: number;
  peakLabel: string | null;
}

/**
 * Agregações operacionais derivadas (Fase 4).
 * 100% client-side sobre eventos já enriquecidos (Fase 3).
 */
export function useAgendaInsights(
  events: CalendarEvent[],
  rangeStart: Date,
  rangeEnd: Date,
): AgendaInsights {
  return useMemo(() => {
    const inRange = events.filter((ev) =>
      isWithinInterval(ev.startsAt, { start: rangeStart, end: rangeEnd }),
    );

    let overdue = 0;
    let pendingDecisions = 0;
    let criticalDeadlines = 0;
    let weekRisks = 0;

    const byDay = new Map<string, number>();

    inRange.forEach((ev) => {
      const cat = TYPE_TO_CATEGORY[ev.eventType];
      const enr = ev.enrichment;
      const status = enr?.statusLabel;
      const priority = enr?.priority;

      if (priority === 'critical') overdue++;
      if (cat === 'prazo' && priority === 'critical') criticalDeadlines++;
      if (
        cat === 'cliente' &&
        (status === 'Pendente' || status === 'Hoje')
      ) {
        pendingDecisions++;
      }
      if (priority === 'critical' || priority === 'high') weekRisks++;

      const key = startOfDay(ev.startsAt).toISOString();
      byDay.set(key, (byDay.get(key) || 0) + 1);
    });

    let peakDay: Date | null = null;
    let peakCount = 0;
    byDay.forEach((count, iso) => {
      if (count > peakCount) {
        peakCount = count;
        peakDay = new Date(iso);
      }
    });

    return {
      total: inRange.length,
      overdue,
      pendingDecisions,
      criticalDeadlines,
      weekRisks,
      peakDay,
      peakCount,
      peakLabel: peakDay
        ? format(peakDay, "EEE d", { locale: ptBR })
        : null,
    };
  }, [events, rangeStart.getTime(), rangeEnd.getTime()]);
}

/**
 * Carga normalizada por dia (0..1) para o heatmap do Mês.
 * Retorna { byDayKey: Map<dateString, { count, intensity, critical }>, maxCount }
 */
export interface DayLoad {
  count: number;
  critical: number;
  intensity: number; // 0..1
}

export function computeMonthLoad(events: CalendarEvent[]): {
  byDay: Map<string, DayLoad>;
  maxCount: number;
  peakKey: string | null;
} {
  const counts = new Map<string, { count: number; critical: number }>();
  events.forEach((ev) => {
    const key = ev.startsAt.toDateString();
    const cur = counts.get(key) || { count: 0, critical: 0 };
    cur.count++;
    if (ev.enrichment?.priority === 'critical') cur.critical++;
    counts.set(key, cur);
  });

  let maxCount = 0;
  counts.forEach((v) => {
    if (v.count > maxCount) maxCount = v.count;
  });

  const byDay = new Map<string, DayLoad>();
  let peakKey: string | null = null;
  counts.forEach((v, k) => {
    byDay.set(k, {
      count: v.count,
      critical: v.critical,
      intensity: maxCount > 0 ? v.count / maxCount : 0,
    });
    if (v.count === maxCount && maxCount > 0) peakKey = k;
  });

  return { byDay, maxCount, peakKey };
}