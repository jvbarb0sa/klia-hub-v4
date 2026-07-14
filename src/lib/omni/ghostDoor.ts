import { useEffect, useRef, useState } from 'react';

/**
 * Ghost Door — a porta secreta do O.M.N.I.
 *
 * ⚠️ LEIA ANTES DE CONFIAR NISTO:
 * Cheat code e rota secreta são OBSCURIDADE, não segurança. Qualquer pessoa com
 * o bundle JS em mãos lê a sequência aqui embaixo. Isso funciona contra a equipe
 * curiosa e contra quem tropeça na URL — e é só para isso que serve.
 *
 * Quem realmente protege o centro de comando é o banco: `system_flags` só aceita
 * escrita de `is_admin()` (RLS), e `log_omni_access()` recusa quem não é admin.
 * Se um engenheiro descobrir a rota e entrar, ele vê uma tela que não consegue
 * usar — nenhum switch dele será aceito pelo Postgres.
 */

/** K-L-I-A-G-O-D */
const SEQUENCE = ['k', 'l', 'i', 'a', 'g', 'o', 'd'];

/** Janela para completar a sequência; parar de digitar reseta o progresso. */
const TIMEOUT_MS = 2500;

/**
 * Escuta a sequência no teclado e dispara `onUnlock` ao completá-la.
 * Ignora digitação dentro de campos de texto — senão escrever "klia god" num
 * comentário abriria a caverna sem querer.
 */
export function useCheatCode(onUnlock: () => void, enabled = true) {
  const posRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const callbackRef = useRef(onUnlock);
  callbackRef.current = onUnlock;

  useEffect(() => {
    if (!enabled) return;

    const reset = () => {
      posRef.current = 0;
      if (timerRef.current) clearTimeout(timerRef.current);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable ||
          ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();

      if (key === SEQUENCE[posRef.current]) {
        posRef.current += 1;
        if (timerRef.current) clearTimeout(timerRef.current);

        if (posRef.current === SEQUENCE.length) {
          reset();
          callbackRef.current();
          return;
        }
        timerRef.current = setTimeout(reset, TIMEOUT_MS);
      } else {
        // recomeça a contagem se a tecla errada for o próprio início da sequência
        posRef.current = key === SEQUENCE[0] ? 1 : 0;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      reset();
    };
  }, [enabled]);
}

/** Rota do centro de comando. Não aparece em nenhum menu. */
export const OMNI_ROUTE = '/internal/hq';

/**
 * Efeito de glitch ao revelar a porta. Puramente cosmético — mas é a Batcaverna,
 * então a porta abre com estilo.
 */
export function useGlitchReveal(active: boolean, durationMs = 900) {
  const [glitching, setGlitching] = useState(false);

  useEffect(() => {
    if (!active) return;
    setGlitching(true);
    const t = setTimeout(() => setGlitching(false), durationMs);
    return () => clearTimeout(t);
  }, [active, durationMs]);

  return glitching;
}
