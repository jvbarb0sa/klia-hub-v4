import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { changelogData, latestRelease } from '@/config/changelog';

const pkg = JSON.parse(
  readFileSync(resolve(__dirname, '../../package.json'), 'utf-8'),
) as { version: string };

describe('changelog x package.json', () => {
  it('a release no topo do changelog é a versão publicada', () => {
    expect(latestRelease.version).toBe(pkg.version);
  });

  it('não há versões duplicadas', () => {
    const versions = changelogData.map((r) => r.version);
    expect(new Set(versions).size).toBe(versions.length);
  });

  it('toda release tem data, título e ao menos um item', () => {
    for (const release of changelogData) {
      expect(release.date, `release ${release.version} sem data`).toBeTruthy();
      expect(release.title, `release ${release.version} sem título`).toBeTruthy();
      expect(release.changes.length, `release ${release.version} sem seções`).toBeGreaterThan(0);
      for (const section of release.changes) {
        expect(section.items.length, `seção ${section.category} vazia`).toBeGreaterThan(0);
      }
    }
  });

  it('toda categoria é conhecida pelo modal', () => {
    const known = new Set(['novidades', 'melhorias', 'correcoes']);
    for (const release of changelogData) {
      for (const section of release.changes) {
        expect(known.has(section.category), `categoria desconhecida: ${section.category}`).toBe(true);
      }
    }
  });
});
