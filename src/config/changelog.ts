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
    version: '1.0.0',
    date: '21 de Junho de 2026',
    title: 'Visual Operacional Refinado',
    description: 'Trazemos nesta versão um refinamento massivo na interface de indicadores e novos controles para garantir ainda mais produtividade e clareza no dia a dia.',
    changes: [
      {
        category: 'novidades',
        items: [
          'Novo painel de Novidades (este modal) com foco em transparência operacional.',
        ]
      },
      {
        category: 'melhorias',
        items: [
          'Os cards de indicadores (CommandStrip) receberam nova tipografia mais sóbria, transmitindo mais seriedade e facilidade de leitura.',
          'Remoção de sombras artificiais e excesso de bordas coloridas nos dashboards, focando em hierarquia da informação.',
          'Cores de status refinadas (bordas em 15% a 20% de opacidade) para não gerar ruído visual nas decisões diárias.'
        ]
      },
      {
        category: 'correcoes',
        items: [
          'A versão do Build foi normalizada para evitar truncamento no PWA.'
        ]
      }
    ]
  }
];
