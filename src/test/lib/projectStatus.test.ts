import { describe, it, expect } from 'vitest';
import { computeProjectStatus, projectStatusLabel } from '@/lib/projectStatus';
import type { ProjectStatus } from '@/types';

const ALL: ProjectStatus[] = ['active', 'cooling', 'risk', 'lost', 'completed', 'paused'];

describe('computeProjectStatus', () => {
  it('retorna label, clientLabel e tom para todos os statuses', () => {
    for (const s of ALL) {
      const info = computeProjectStatus(s);
      expect(info.key).toBe(s);
      expect(info.label.length).toBeGreaterThan(0);
      expect(info.clientLabel.length).toBeGreaterThan(0);
      expect(info.tokenClass.length).toBeGreaterThan(0);
    }
  });

  it('suaviza vocabulario para o cliente', () => {
    expect(computeProjectStatus('lost').clientLabel).toBe('Encerrado');
    expect(computeProjectStatus('completed').clientLabel).toBe('Entregue');
    expect(computeProjectStatus('risk').clientLabel).toBe('Atenção necessária');
  });

  it('projectStatusLabel respeita audience', () => {
    expect(projectStatusLabel('lost', 'internal')).toBe('Cancelado');
    expect(projectStatusLabel('lost', 'client')).toBe('Encerrado');
  });
});