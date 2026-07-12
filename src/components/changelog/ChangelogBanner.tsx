import PixelBlast from '@/components/visuals/PixelBlast';

/**
 * Banner do painel de Novidades.
 *
 * Vive em arquivo próprio, e é importado via `lazy()` pelo ChangelogModal, para que
 * `three` + `postprocessing` (~150 kB gzip) só sejam baixados quando o modal abre.
 * Um import estático aqui grudaria o three.js no chunk do portal interno, que é
 * carregado em todo acesso autenticado.
 *
 * Cor fixa da marca (#e8472a), a mesma do Login — o default do PixelBlast é violeta.
 * O gradiente inferior funde o banner com o corpo do modal (sempre dark), que
 * sobrepõe o chip de versão nesta área.
 */
export default function ChangelogBanner() {
  return (
    <div className="relative h-28 sm:h-32 w-full overflow-hidden bg-[#020202]">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          WebkitMaskImage: 'linear-gradient(to bottom, #000 35%, transparent 100%)',
          maskImage: 'linear-gradient(to bottom, #000 35%, transparent 100%)',
        }}
      >
        <PixelBlast
          variant="square"
          pixelSize={2}
          color="#e8472a"
          patternScale={2.2}
          patternDensity={0.5}
          enableRipples
          rippleSpeed={0.35}
          rippleThickness={0.1}
          rippleIntensityScale={1.1}
          liquid={false}
          speed={0.35}
          edgeFade={0.4}
          transparent
        />
      </div>

      {/* Funde o #020202 do banner com o hsl(--background) dark do corpo */}
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-16 pointer-events-none bg-gradient-to-b from-transparent to-[hsl(var(--background))]"
      />
    </div>
  );
}
