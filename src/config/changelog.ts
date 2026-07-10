/**
 * Notas de versão — fonte única de verdade.
 *
 * REGRA: `changelogData[0].version` DEVE ser igual ao `version` do package.json.
 * O teste em `src/test/changelog.test.ts` falha se isso for violado, tornando
 * impossível publicar uma versão sem escrever as notas dela.
 *
 * Para lançar: `npm version patch|minor --no-git-tag-version` e adicionar a
 * entrada correspondente no topo de `changelogData`.
 */

export type ChangelogCategory = 'novidades' | 'melhorias' | 'correcoes';

export interface ChangelogRelease {
  version: string;
  date: string;
  title: string;
  description?: string;
  changes: {
    category: ChangelogCategory;
    items: string[];
  }[];
}

export const changelogData: ChangelogRelease[] = [
  {
    version: '1.6.0',
    date: '10 de Julho de 2026',
    title: 'Tipografia própria e fundação religada',
    description: 'O sistema ganhou tipografia própria, números que alinham em coluna e dashboards conectados aos dados reais.',
    changes: [
      {
        category: 'novidades',
        items: [
          'O KL Control agora tem tipografia própria: Inter na interface e IBM Plex Mono nos números, para que valores e prazos alinhem em coluna e sejam comparáveis de relance.',
          'Este painel de Novidades passa a reaparecer a cada versão publicada, e o indicador de versão no rodapé virou o atalho para abri-lo.',
        ],
      },
      {
        category: 'melhorias',
        items: [
          'O dashboard interno passou a exibir a atividade recente de todas as obras, no lugar do aviso genérico que ocupava esse espaço.',
          'O cabeçalho do dashboard interno mostra quantas pessoas da equipe estão online agora.',
          'As fontes deixaram de ser carregadas de servidores do Google: a primeira tela abre mais rápido e nenhum dado de acesso sai para terceiros.',
        ],
      },
      {
        category: 'correcoes',
        items: [
          'O painel do cliente exibia mini-gráficos de tendência montados a partir de um único número, sugerindo um histórico que não existia. Foram removidos.',
          'O número da versão estava congelado e este painel nunca reaparecia depois da primeira leitura.',
        ],
      },
    ],
  },
  {
    version: '1.0.0',
    date: '21 de Junho de 2026',
    title: 'Visual Operacional Refinado',
    description: 'Trazemos nesta versão um refinamento massivo na interface de indicadores e novos controles para garantir ainda mais produtividade e clareza no dia a dia.',
    changes: [
      {
        category: 'novidades',
        items: [
          'Novo painel de Novidades (este modal) com foco em transparência operacional.',
        ],
      },
      {
        category: 'melhorias',
        items: [
          'Os cards de indicadores (CommandStrip) receberam nova tipografia mais sóbria, transmitindo mais seriedade e facilidade de leitura.',
          'Remoção de sombras artificiais e excesso de bordas coloridas nos dashboards, focando em hierarquia da informação.',
          'Cores de status refinadas (bordas em 15% a 20% de opacidade) para não gerar ruído visual nas decisões diárias.',
        ],
      },
      {
        category: 'correcoes',
        items: [
          'A versão do Build foi normalizada para evitar truncamento no PWA.',
        ],
      },
    ],
  },
];

/** A release mais recente — a que o modal exibe e contra a qual o "não lido" é medido. */
export const latestRelease = changelogData[0];

/**
 * Versão real do build, injetada pelo Vite a partir do package.json
 * (ver `define` em vite.config.ts). Sem build (testes/SSR), cai em 'dev'.
 */
export const APP_VERSION: string = import.meta.env.VITE_APP_VERSION || 'dev';
