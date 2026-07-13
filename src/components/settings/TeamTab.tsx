import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Users, ArrowUpRight } from 'lucide-react';
import { useTeamStore } from '@/stores/teamStore';

export default function TeamTab() {
  const { members } = useTeamStore();

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div className="bg-card border border-border rounded-[6px] p-5 md:p-6">
        <div className="flex flex-col md:flex-row gap-6 md:items-end justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" /> Equipe e Permissões
            </h3>
            <p className="text-muted-foreground text-sm mt-1">
              <span className="font-mono-data text-foreground font-semibold">{members.length}</span>{' '}
              {members.length === 1 ? 'membro registrado' : 'membros registrados'} no HUB. A gestão completa (adicionar, editar, remover e transferir responsabilidades) fica na página Equipe.
            </p>
          </div>
          <Button asChild className="shrink-0 gap-2 h-10">
            <Link to="/internal/team">
              Abrir página Equipe <ArrowUpRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {members.length === 0 ? (
          <div className="rounded-[6px] border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
            Nenhum membro cadastrado ainda.
          </div>
        ) : (
          <div className="rounded-[6px] border border-border overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/40 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/90 border-b border-border">
                <tr>
                  <th className="px-4 py-2.5">Membro</th>
                  <th className="px-4 py-2.5">Cargo</th>
                  <th className="px-4 py-2.5">E-mail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-card">
                {members.map((m) => {
                  const initials = m.name
                    .split(/\s+/)
                    .map((p) => p[0])
                    .filter(Boolean)
                    .slice(0, 2)
                    .join('')
                    .toUpperCase();
                  return (
                    <tr key={m.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-[11px] shrink-0">
                            {initials || '—'}
                          </div>
                          <p className="font-medium text-foreground">{m.name}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{m.role}</td>
                      <td className="px-4 py-3 text-muted-foreground font-mono-data text-xs">{m.email}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
}
