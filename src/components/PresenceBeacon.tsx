import { useLocation } from 'react-router-dom';
import { useAuth } from '@/components/AuthProvider';
import { useAnnouncePresence } from '@/hooks/usePresence';

/**
 * Anuncia "estou aqui, nesta tela" no canal de presença.
 *
 * Vive nos dois layouts, então cobre o app inteiro — antes disso a presença só
 * era publicada em 5 páginas específicas e quem estivesse em qualquer outra tela
 * simplesmente sumia do radar.
 *
 * Publica só a ROTA (`/client/projects/abc`), nunca o conteúdo dela. Saber em que
 * tela alguém está é operação; saber o que a pessoa lê ali seria vigilância —
 * e a diferença entre as duas coisas é o que separa um centro de comando de um
 * grampo.
 */
export function PresenceBeacon() {
  const { user, activePortal } = useAuth();
  const location = useLocation();

  useAnnouncePresence(user?.id, { path: location.pathname, portal: activePortal });

  return null;
}
