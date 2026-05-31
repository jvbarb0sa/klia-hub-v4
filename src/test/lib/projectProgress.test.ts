import { describe, it, expect, vi, beforeEach } from 'vitest';

const stagesByProject: Record<string, any[]> = {};

vi.mock('@/stores/projectStore', () => ({
  getProjectStages: (id: string) => stagesByProject[id] ?? [],
}));

vi.mock('@/stores/checklistStore', () => ({
  getProjectProgressWithChecklist: (id: string) => {
    const stages = stagesByProject[id] ?? [];
    if (!stages.length) return 0;
    return Math.round(stages.reduce((s, x) => s + (x.progress ?? 0), 0) / stages.length);
  },
  getStageProgressWithChecklist: (stage: any) => stage.progress ?? 0,
}));

import { computeProjectProgress, computeStageProgress, formatProgressLabel } from '@/lib/projectProgress';

beforeEach(() => {
  for (const k of Object.keys(stagesByProject)) delete stagesByProject[k];
});

describe('computeProjectProgress', () => {
  it('sem etapas => band empty + label "Sem etapas"', () => {
    stagesByProject.p1 = [];
    const r = computeProjectProgress('p1');
    expect(r.value).toBe(0);
    expect(r.band).toBe('empty');
    expect(r.label).toBe('Sem etapas');
  });

  it('parcial => band correto e label percentual', () => {
    stagesByProject.p1 = [{ progress: 40 }, { progress: 80 }];
    const r = computeProjectProgress('p1');
    expect(r.value).toBe(60);
    expect(r.band).toBe('mid');
    expect(r.label).toBe('60%');
  });

  it('100% => band done + label "Concluido"', () => {
    stagesByProject.p1 = [{ progress: 100 }];
    const r = computeProjectProgress('p1');
    expect(r.value).toBe(100);
    expect(r.band).toBe('done');
    expect(r.label).toBe('Concluído');
  });

  it('formatProgressLabel respeita hasStages', () => {
    expect(formatProgressLabel(0, false)).toBe('Sem etapas');
    expect(formatProgressLabel(0, true)).toBe('0%');
    expect(formatProgressLabel(100, true)).toBe('Concluído');
  });

  it('computeStageProgress retorna value cru', () => {
    expect(computeStageProgress({ progress: 33 } as any).value).toBe(33);
  });
});