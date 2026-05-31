import { describe, it, expect } from 'vitest';
import { computeDeadline } from '@/lib/projectDeadline';

const NOW = new Date('2026-05-31T12:00:00Z');

function dPlus(days: number): string {
  const d = new Date(NOW);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
}

describe('computeDeadline', () => {
  it('classifica buckets nas bordas', () => {
    expect(computeDeadline({ deadline: dPlus(-1), now: NOW }).bucket).toBe('late');
    expect(computeDeadline({ deadline: dPlus(0), now: NOW }).bucket).toBe('urgent');
    expect(computeDeadline({ deadline: dPlus(6), now: NOW }).bucket).toBe('urgent');
    expect(computeDeadline({ deadline: dPlus(7), now: NOW }).bucket).toBe('near');
    expect(computeDeadline({ deadline: dPlus(29), now: NOW }).bucket).toBe('near');
    expect(computeDeadline({ deadline: dPlus(30), now: NOW }).bucket).toBe('ok');
  });

  it('forca done quando isCompleted', () => {
    const info = computeDeadline({ deadline: dPlus(-5), isCompleted: true, now: NOW });
    expect(info.bucket).toBe('done');
    expect(info.tone).toBe('success');
  });

  it('rotula em PT-BR e suaviza para o cliente', () => {
    const late = computeDeadline({ deadline: dPlus(-3), now: NOW });
    expect(late.shortLabel).toBe('3d atrasado');
    expect(late.clientLabel).toBe('3d acima do prazo');
    expect(late.contextLabel).toBe('Prazo ultrapassado');

    const today = computeDeadline({ deadline: dPlus(0), now: NOW });
    expect(today.shortLabel).toBe('Hoje');
    expect(today.clientLabel).toBe('Hoje');

    const ok = computeDeadline({ deadline: dPlus(45), now: NOW });
    expect(ok.shortLabel).toBe('45d');
    expect(ok.clientLabel).toBe('45d para o prazo');
    expect(ok.contextLabel).toBe('Dentro do prazo');
  });

  it('mapeia tom semantico por bucket', () => {
    expect(computeDeadline({ deadline: dPlus(-1), now: NOW }).tone).toBe('risk');
    expect(computeDeadline({ deadline: dPlus(3), now: NOW }).tone).toBe('warning');
    expect(computeDeadline({ deadline: dPlus(15), now: NOW }).tone).toBe('warning');
    expect(computeDeadline({ deadline: dPlus(60), now: NOW }).tone).toBe('neutral');
  });
});