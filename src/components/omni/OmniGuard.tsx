import { type ReactNode } from 'react';
import { useAuth } from '@/components/AuthProvider';
import NotFound from '@/pages/NotFound';

/**
 * Porteiro do O.M.N.I.
 *
 * Quem não é admin recebe o MESMO 404 de uma rota inexistente — mesma tela, mesmo
 * log de console. Não há "acesso negado", porque "acesso negado" confessa que a
 * página existe. Para o resto da equipe, `/internal/hq` simplesmente não é nada.
 *
 * Isso é disfarce, não cadeado. O cadeado está no Postgres: mesmo que alguém
 * force este componente a renderizar (React DevTools, bundle adulterado), toda
 * escrita em `system_flags` é recusada pela RLS `is_admin(auth.uid())`. A tela
 * abriria vazia e inútil.
 */
export function OmniGuard({ children }: { children: ReactNode }) {
  const { internalAccessLevel, loading } = useAuth();

  // Enquanto carrega, não pisque a tela: quem tem acesso não deve ver um 404
  // relampejando, e quem não tem não ganha informação nenhuma com isso.
  if (loading) return <div className="min-h-screen bg-[#050505]" />;

  if (internalAccessLevel !== 'admin') return <NotFound />;

  return <>{children}</>;
}
