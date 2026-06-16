import { useState, useEffect } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { UserAvatar } from '@/components/UserAvatar';
import { supabase } from '@/integrations/supabase/client';
import { useCreateConversation } from '@/hooks/useChatData';
import { MessageCircle, Search, Loader2, X } from 'lucide-react';

interface UserProfile {
  id: string;
  full_name: string;
  title: string;
  avatar_url: string | null;
}

interface NewConversationDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: (conversationId: string) => void;
  currentUserId: string;
}

export function NewConversationDialog({ open, onClose, onCreated, currentUserId }: NewConversationDialogProps) {
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState<string | null>(null);
  const { createDirect } = useCreateConversation();

  useEffect(() => {
    if (!open) return;
    setSearch('');
    setLoading(true);

    (async () => {
      // Fetch only internal team members (exclude clients)
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'internal');

      const internalIds = (roleData || [])
        .map(r => r.user_id)
        .filter(id => id !== currentUserId);

      if (internalIds.length === 0) {
        setUsers([]);
        setLoading(false);
        return;
      }

      const { data } = await supabase
        .from('profiles')
        .select('id, full_name, title, avatar_url')
        .in('id', internalIds)
        .order('full_name');

      setUsers(data || []);
      setLoading(false);
    })();
  }, [open, currentUserId]);

  const filtered = users.filter((u) =>
    u.full_name.toLowerCase().includes(search.toLowerCase()) ||
    u.title.toLowerCase().includes(search.toLowerCase())
  );

  const handleSelect = async (userId: string) => {
    setCreating(userId);
    const convId = await createDirect(userId);
    setCreating(null);
    if (convId) {
      onCreated(convId);
      onClose();
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-overlay flex items-center justify-center bg-black/50">
      <div
        className="w-full max-w-[400px] mx-4 rounded-[6px] overflow-hidden flex flex-col bg-card shadow-xl"
        style={{ maxHeight: '70vh' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div
              className="h-9 w-9 rounded-[6px] flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #1a2b5e, #2e5096)' }}
            >
              <MessageCircle className="h-4 w-4 text-white" />
            </div>
            <div>
              <h3 className="text-[16px] font-extrabold text-foreground">Nova conversa</h3>
              <p className="text-[12px] text-muted-foreground">Selecione um membro da equipe</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-lg flex items-center justify-center transition-colors hover:bg-muted text-muted-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search */}
        <div className="px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2 rounded-[6px] px-3 py-2.5 bg-muted border-[1.5px] border-border">
            <Search className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
            <input
              type="text"
              placeholder="Buscar por nome ou cargo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-transparent border-none outline-none w-full text-[14px] text-foreground placeholder:text-muted-foreground"
              autoFocus
            />
          </div>
        </div>

        {/* User list */}
        <ScrollArea className="flex-1">
          <div className="px-2 py-1">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-[14px] font-medium text-muted-foreground">
                  {search ? 'Nenhum resultado encontrado' : 'Nenhum membro disponível'}
                </p>
              </div>
            ) : (
              filtered.map((u) => (
                <button
                  key={u.id}
                  onClick={() => handleSelect(u.id)}
                  disabled={creating === u.id}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[6px] transition-colors hover:bg-muted text-left"
                >
                  <UserAvatar
                    avatarUrl={u.avatar_url}
                    name={u.full_name}
                    className="h-10 w-10 rounded-full flex-shrink-0"
                    initialsClassName="text-[12px]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold truncate text-foreground">
                      {u.full_name}
                    </p>
                    {u.title && (
                      <p className="text-[12px] truncate text-muted-foreground">
                        {u.title}
                      </p>
                    )}
                  </div>
                  {creating === u.id ? (
                    <Loader2 className="h-4 w-4 animate-spin flex-shrink-0 text-primary" />
                  ) : (
                    <MessageCircle className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                  )}
                </button>
              ))
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
