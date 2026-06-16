import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Users, Mail, UserPlus, ShieldAlert, MoreVertical } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';

const mockTeam = [
  { id: '1', name: 'João Victor', email: 'joao@klengenharia.com.br', role: 'Admin', status: 'Ativo', avatar: 'JV' },
  { id: '2', name: 'Maria Souza', email: 'maria@klengenharia.com.br', role: 'Editor', status: 'Ativo', avatar: 'MS' },
  { id: '3', name: 'Carlos Silva', email: 'carlos@klengenharia.com.br', role: 'Leitor', status: 'Pendente', avatar: 'CS' },
];

export default function TeamTab() {
  const { user } = useAuth();
  const [inviteEmail, setInviteEmail] = useState('');

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div className="bg-card border border-border rounded-[12px] p-5 md:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row gap-6 md:items-end justify-between mb-8">
          <div>
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" /> Equipe e Permissões
            </h3>
            <p className="text-muted-foreground text-sm mt-1">
              Gerencie quem tem acesso ao workspace da sua empresa. Você tem 3 de 5 assentos ocupados.
            </p>
          </div>
          
          <div className="flex items-center gap-3 w-full md:w-auto">
            <Input 
              placeholder="E-mail do novo membro" 
              value={inviteEmail} 
              onChange={(e) => setInviteEmail(e.target.value)}
              className="max-w-[240px]"
            />
            <Button className="shrink-0 gap-2">
              <UserPlus className="h-4 w-4" /> Convidar
            </Button>
          </div>
        </div>

        <div className="rounded-[8px] border border-border overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 text-muted-foreground border-b border-border">
              <tr>
                <th className="px-4 py-3 font-medium">Usuário</th>
                <th className="px-4 py-3 font-medium">Papel</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {mockTeam.map((member) => (
                <tr key={member.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-xs shrink-0">
                        {member.avatar}
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{member.name}</p>
                        <p className="text-xs text-muted-foreground">{member.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Select defaultValue={member.role}>
                      <SelectTrigger className="h-10 sm:h-8 w-[120px] bg-transparent border-transparent hover:border-border">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Admin">Admin</SelectItem>
                        <SelectItem value="Editor">Editor</SelectItem>
                        <SelectItem value="Leitor">Leitor</SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={member.status === 'Ativo' ? 'default' : 'secondary'} className={member.status === 'Ativo' ? 'bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20' : ''}>
                      {member.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="ghost" size="icon" className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 text-muted-foreground">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
