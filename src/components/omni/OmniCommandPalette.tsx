import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  Lock,
  Power,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/components/AuthProvider';
import { useClientsQuery } from '@/hooks/useSupabaseData';
import type { SystemFlag } from '@/hooks/useSystemFlags';

/**
 * ⌘K — a palheta de comandos do O.M.N.I.
 *
 * O que separa um painel de um centro de comando é isto: você não CAÇA o botão,
 * você DIZ o que quer. Numa emergência, procurar o switch certo no meio de treze
 * é tempo que você não tem — digitar "estoque" e dar Enter é.
 *
 * Todo comando aqui já existe nos painéis. A palheta não inventa poder novo: ela
 * remove a distância entre a intenção e a execução.
 *
 * Os dois protocolos DEFCON são a exceção deliberada: eles NÃO executam daqui.
 * Congelar a plataforma inteira não pode estar a um Enter de distância de quem
 * digitou rápido demais — a palheta leva você ao painel, onde a confirmação
 * digitada continua obrigatória.
 */

interface OmniCommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  flags: SystemFlag[];
  onToggle: (key: string, enabled: boolean) => Promise<void>;
  /** foca o protocolo no painel — a palheta não arma DEFCON sozinha */
  onFocusProtocol: (key: 'maintenance_mode' | 'read_only_vault') => void;
}

export function OmniCommandPalette({
  open,
  onOpenChange,
  flags,
  onToggle,
  onFocusProtocol,
}: OmniCommandPaletteProps) {
  const navigate = useNavigate();
  const { setActivePortal, setActiveClientId } = useAuth();
  const { data: clients = [] } = useClientsQuery();
  const [busy, setBusy] = useState(false);

  const killSwitches = useMemo(
    () => flags.filter((f) => f.category === 'kill_switch'),
    [flags],
  );
  const protocols = useMemo(
    () => flags.filter((f) => f.category === 'protocol'),
    [flags],
  );

  async function toggle(f: SystemFlag) {
    setBusy(true);
    try {
      await onToggle(f.key, !f.enabled);
      toast.success(f.enabled ? `${f.label} desligado.` : `${f.label} religado.`);
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'O banco recusou a operação.');
    } finally {
      setBusy(false);
    }
  }

  function shadow(clientId: string) {
    setActivePortal('client');
    setActiveClientId(clientId);
    onOpenChange(false);
    navigate('/client/dashboard');
  }

  return (
    // O diálogo abre num PORTAL, fora da árvore do O.M.N.I. — sem o escopo `dark`
    // e as cores explícitas, a palheta apareceria BRANCA no meio da Batcaverna.
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={[
          'dark overflow-hidden p-0 sm:max-w-[560px]',
          'border-[#2E323A] bg-[#101114]',
          '[&>button]:text-[#A1A6AD] [&>button:hover]:text-[#E8EAED]',
          // as cores do cmdk vêm de tokens do tema; aqui elas são fixas e medidas
          '[&_[cmdk-input]]:text-[#E8EAED] [&_[cmdk-input]]:placeholder:text-[#A1A6AD]',
          '[&_[cmdk-group-heading]]:text-[#A1A6AD] [&_[cmdk-group-heading]]:font-mono-data',
          '[&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase',
          '[&_[cmdk-group-heading]]:tracking-[0.12em]',
          '[&_[cmdk-item]]:text-[#C3C7CC] [&_[cmdk-item][data-selected=true]]:bg-[#16181C]',
          '[&_[cmdk-item][data-selected=true]]:text-[#E8EAED]',
          '[&_[cmdk-separator]]:bg-[#2E323A]',
        ].join(' ')}
      >
        <DialogTitle className="sr-only">Comandos do O.M.N.I.</DialogTitle>
        <Command className="bg-transparent [&_[cmdk-input-wrapper]]:border-b [&_[cmdk-input-wrapper]]:border-[#2E323A]">
          <CommandInput placeholder="O que você quer fazer?" />
          <CommandList className="max-h-[400px]">
        <CommandEmpty>Nenhum comando encontrado.</CommandEmpty>

        {killSwitches.length > 0 && (
          <CommandGroup heading="Kill switches">
            {killSwitches.map((f) => (
              <CommandItem
                key={f.key}
                disabled={busy}
                // o valor alimenta a busca: "estoque", "cliente", "financeiro"…
                value={`${f.label} ${f.key} ${f.enabled ? 'desligar ocultar' : 'ligar religar'}`}
                onSelect={() => void toggle(f)}
              >
                {f.enabled ? (
                  <ToggleRight className="mr-2 h-4 w-4 text-[#34D399]" />
                ) : (
                  <ToggleLeft className="mr-2 h-4 w-4 text-[#FF7F63]" />
                )}
                <span>
                  {f.enabled ? 'Desligar' : 'Religar'} {f.label}
                </span>
                <CommandShortcut>{f.enabled ? 'no ar' : 'oculto'}</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {protocols.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="DEFCON — abre o painel, não executa">
              {protocols.map((f) => (
                <CommandItem
                  key={f.key}
                  value={`${f.label} ${f.key} defcon protocolo emergencia`}
                  onSelect={() => {
                    onFocusProtocol(f.key as 'maintenance_mode' | 'read_only_vault');
                    onOpenChange(false);
                  }}
                >
                  {f.key === 'maintenance_mode' ? (
                    <Power className="mr-2 h-4 w-4 text-[#FF7F63]" />
                  ) : (
                    <Lock className="mr-2 h-4 w-4 text-[#FF7F63]" />
                  )}
                  <span>{f.label}</span>
                  <CommandShortcut>
                    {f.enabled ? 'ATIVO' : 'exige confirmação'}
                  </CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {clients.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Shadow Mode — entrar como cliente">
              {clients.slice(0, 40).map((c) => (
                <CommandItem
                  key={c.id}
                  value={`${c.name} ${c.company ?? ''} simular ver como cliente`}
                  onSelect={() => shadow(c.id)}
                >
                  <Eye className="mr-2 h-4 w-4" />
                  <span className="truncate">{c.name}</span>
                  {c.company && (
                    <CommandShortcut className="truncate">{c.company}</CommandShortcut>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        <CommandSeparator />
        <CommandGroup heading="Navegação">
          <CommandItem
            value="sair voltar dashboard interno"
            onSelect={() => {
              onOpenChange(false);
              navigate('/internal/dashboard');
            }}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            <span>Sair do O.M.N.I.</span>
            <CommandShortcut>Esc</CommandShortcut>
          </CommandItem>
        </CommandGroup>
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

/** ⌘K / Ctrl+K abre a palheta. Esc fecha (o cmdk cuida disso). */
export function useCommandPaletteHotkey(onOpen: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpen();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onOpen]);
}
