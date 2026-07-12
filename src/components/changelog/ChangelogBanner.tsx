import { lazy, Suspense } from 'react';

const PixelBlast = lazy(() => import('@/components/visuals/PixelBlast'));

/**
 * Banner do painel de Novidades.
 *
 * Vive em arquivo próprio, e é importado via `lazy()` pelo ChangelogModal, para que
 * `three` + `postprocessing` (~150 kB gzip) só sejam baixados quando o modal abre.
 * Um import estático aqui grudaria o three.js no chunk do portal interno, que é
 * carregado em todo acesso autenticado.
 *
 * Cor fixa da marca (#e8472a), a mesma do Login — o default do PixelBlast é violeta.
 */
export default function ChangelogBanner() {
  return (
    <div className="relative h-40 w-full overflow-hidden bg-[#020202]">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          WebkitMaskImage: 'linear-gradient(to bottom, #000 55%, transparent 100%)',
          maskImage: 'linear-gradient(to bottom, #000 55%, transparent 100%)',
        }}
      >
        <Suspense fallback={null}>
          <PixelBlast
            variant="square"
            pixelSize={2}
            color="#e8472a"
            patternScale={2}
            patternDensity={0.7}
            enableRipples
            rippleSpeed={0.4}
            rippleThickness={0.12}
            rippleIntensityScale={1.4}
            liquid={false}
            speed={0.45}
            edgeFade={0.3}
            transparent
          />
        </Suspense>
      </div>
    </div>
  );
}
