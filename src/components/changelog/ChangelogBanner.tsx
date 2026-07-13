import PixelBlast from '@/components/visuals/PixelBlast';

/**
 * Banner do painel de Novidades.
 *
 * Vive em arquivo próprio, e é importado via `lazy()` pelo ChangelogModal, para que
 * `three` + `postprocessing` (~150 kB gzip) só sejam baixados quando o modal abre.
 * Um import estático aqui grudaria o three.js no chunk do portal interno, que é
 * carregado em todo acesso autenticado.
 *
 * O banner é SEMPRE preto (#020202), independente do tema — é a assinatura visual
 * do painel. O corpo do modal, abaixo dele, é que segue o light/dark. Cor fixa da
 * marca (#e8472a), a mesma do Login.
 */
export default function ChangelogBanner() {
  return (
    // eslint-disable-next-line no-restricted-syntax -- o preto fixo é a assinatura do banner: não segue o tema
    <div className="relative h-40 sm:h-48 w-full overflow-hidden bg-[#020202]">
      {/* Glow radial no topo — dá profundidade ao campo de pixels */}
      {/* eslint-disable-next-line no-restricted-syntax -- glow da cor da marca sobre o preto fixo do banner */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(110%_70%_at_50%_0%,rgba(232,71,42,0.08),transparent_62%)]" />

      {/* A máscara dissolve os pixels rumo à base, onde o chip de versão assenta */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          // eslint-disable-next-line no-restricted-syntax -- gradiente de máscara: só o canal alfa importa
          WebkitMaskImage: 'linear-gradient(to bottom, #000 30%, transparent 100%)',
          // eslint-disable-next-line no-restricted-syntax -- gradiente de máscara: só o canal alfa importa
          maskImage: 'linear-gradient(to bottom, #000 30%, transparent 100%)',
        }}
      >
        <PixelBlast
          variant="square"
          pixelSize={2}
          color="#e8472a"
          patternScale={2.2}
          patternDensity={0.65}
          enableRipples
          rippleSpeed={0.35}
          rippleThickness={0.1}
          rippleIntensityScale={1.1}
          liquid={false}
          speed={0.35}
          edgeFade={0.35}
          transparent
        />
      </div>
    </div>
  );
}
