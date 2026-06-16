import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useNotifications, type DbNotification } from '@/hooks/useNotifications';
import { supabase } from '@/integrations/supabase/client';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Popover, PopoverContent, PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import {
  Bell, MessageSquare, CheckSquare, DollarSign, FileText,
  Settings, Phone, ShieldCheck, Layers, MessageCircle,
  AlertTriangle, Clock, Loader2,
} from 'lucide-react';

const typeIcon: Record<string, typeof Bell> = {
  approval_requested: ShieldCheck,
  approval_responded: ShieldCheck,
  cost_created: DollarSign,
  cost_status_changed: DollarSign,
  stage_status_changed: Layers,
  project_status_changed: AlertTriangle,
  message_received: MessageCircle,
  deadline_approaching: Clock,
  document_added: FileText,
  checklist_completed: CheckSquare,
  system: Settings,
  // Legacy types
  update: MessageSquare,
  stage: Layers,
  document: FileText,
  call: Phone,
  cost: DollarSign,
  checklist: CheckSquare,
  approval: ShieldCheck,
  message: MessageCircle,
};

const typeColor: Record<string, string> = {
  approval_requested: 'bg-status-warning/10 text-status-warning',
  approval_responded: 'bg-chart-2/10 text-chart-2',
  cost_created: 'bg-status-risk/10 text-status-risk',
  cost_status_changed: 'bg-status-active/10 text-status-active',
  stage_status_changed: 'bg-chart-2/10 text-chart-2',
  project_status_changed: 'bg-primary/10 text-primary',
  message_received: 'bg-chart-3/10 text-chart-3',
  deadline_approaching: 'bg-status-warning/10 text-status-warning',
  document_added: 'bg-status-active/10 text-status-active',
  checklist_completed: 'bg-chart-2/10 text-chart-2',
  system: 'bg-muted text-muted-foreground',
};

const priorityStyles: Record<string, string> = {
  critical: 'border-l-2 border-l-destructive',
  high: 'border-l-2 border-l-status-warning',
  normal: '',
  low: '',
};

interface NotificationDropdownProps {
  basePath: string;
}

export function NotificationDropdown({ basePath }: NotificationDropdownProps) {
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) setUserId(data.user.id);
    });
  }, []);

  const { notifications, unreadCount, isLoading, markAsRead, markAllAsRead } = useNotifications(userId);

  function resolveDeepLink(notif: DbNotification): string {
    // Use the deep_link from DB, adjusting portal prefix
    if (notif.deep_link) {
      // If basePath is /client and link starts with /internal, swap
      if (basePath === '/client' && notif.deep_link.startsWith('/internal')) {
        return notif.deep_link.replace('/internal', '/client');
      }
      if (basePath === '/internal' && notif.deep_link.startsWith('/client')) {
        return notif.deep_link.replace('/client', '/internal');
      }
      return notif.deep_link;
    }
    if (notif.type === 'message_received') return `${basePath}/chat`;
    if (notif.project_id) return `${basePath}/projects/${notif.project_id}`;
    return basePath;
  }

  function handleClick(notif: DbNotification) {
    markAsRead(notif.id);
    navigate(resolveDeepLink(notif));
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative h-9 w-9"
          aria-label={unreadCount > 0 ? `Notificações (${unreadCount} não lida${unreadCount === 1 ? '' : 's'})` : 'Notificações'}
        >
          <Bell className="h-[18px] w-[18px]" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground animate-in zoom-in-75">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 md:w-96 p-0" sideOffset={8}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <h3 className="text-sm font-semibold text-foreground">Notificações</h3>
          {unreadCount > 0 && (
            <button onClick={markAllAsRead} className="text-xs text-primary hover:underline">
              Marcar todas como lidas
            </button>
          )}
        </div>
        <ScrollArea className="max-h-80">
          {isLoading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 px-4">
              <Bell className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 text-muted-foreground/30 mb-2" />
              <p className="text-sm text-muted-foreground text-center">Nenhuma notificação ainda</p>
              <p className="text-xs text-muted-foreground/70 text-center mt-1">Atualizações em tempo real aparecerão aqui</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {notifications.map((notif) => {
                const Icon = typeIcon[notif.type] || Bell;
                const color = typeColor[notif.type] || 'bg-muted text-muted-foreground';
                const prioStyle = priorityStyles[notif.priority] || '';
                return (
                  <button
                    key={notif.id}
                    onClick={() => handleClick(notif)}
                    className={cn(
                      'w-full flex items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/40 active:bg-accent/60',
                      !notif.read && 'bg-primary/[0.03]',
                      prioStyle
                    )}
                  >
                    <div className={cn('h-10 w-10 sm:h-8 sm:w-8 rounded-md flex items-center justify-center shrink-0 mt-0.5', color)}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={cn('text-sm truncate', !notif.read ? 'font-semibold text-foreground' : 'text-foreground/80')}>
                          {notif.title}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          {(notif.priority === 'high' || notif.priority === 'critical') && (
                            <Badge variant="outline" className="text-[9px] px-1 py-0 h-4 border-status-warning text-status-warning">
                              {notif.priority === 'critical' ? 'Crítico' : 'Alta'}
                            </Badge>
                          )}
                          {!notif.read && <span className="h-2 w-2 rounded-full bg-primary shrink-0" />}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{notif.body}</p>
                      <p className="text-[10px] text-muted-foreground/70 mt-1 font-mono-data">
                        {formatDistanceToNow(new Date(notif.created_at), { addSuffix: true, locale: ptBR })}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
