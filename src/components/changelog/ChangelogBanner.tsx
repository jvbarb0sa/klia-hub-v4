import { useTheme } from 'next-themes';
import PixelBlast from '@/components/visuals/PixelBlast';

/**
 * Camada visual do hero do painel de Novidades.
 *
 * Vive em arquivo próprio, e é importado via `lazy()` pelo ChangelogModal, para que
 * `three` + `postprocessing` (~150 kB gzip) só sejam baixados quando o modal abre.
 * Um import estático aqui grudaria o three.js no chunk do portal interno, que é
 * carregado em todo acesso autenticado.
 *
 * Preenche o hero por inteiro (absolute inset-0) — a altura é do pai, que a define
 * pelo padding do conteúdo sobreposto. Os pixels desenham direto sobre o bg-card do
 * modal e a máscara os dissolve antes do título, então não existe emenda em nenhum
 * dos temas. A cor é a da marca (a mesma família do Login), um passo mais profunda
 * no claro para segurar contraste sobre o branco.
 */
export default function ChangelogBanner() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Glow radial no topo — dá profundidade ao campo de pixels nos dois temas */}
      <div className="absolute inset-0 bg-[radial-gradient(110%_70%_at_50%_0%,hsl(var(--primary)/0.09),transparent_62%)]" />

      <div
        className="absolute inset-0"
        style={{
          WebkitMaskImage: 'linear-gradient(to bottom, #000 0%, #000 40%, transparent 88%)',
          maskImage: 'linear-gradient(to bottom, #000 0%, #000 40%, transparent 88%)',
        }}
      >
        <PixelBlast
          variant="square"
          pixelSize={2}
          color={isDark ? '#e8472a' : '#cf3a1f'}
          patternScale={2.2}
          patternDensity={0.6}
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
