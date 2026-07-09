import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Calendar, MessageSquare, Hash, Zap, FolderSync, Workflow, ExternalLink, Check, Loader2, Plug, Download, FileJson, FileSpreadsheet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

const fadeUp = { hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } };
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.06 } } };

interface Integration {
  id: string;
  name: string;
  description: string;
  icon: typeof Calendar;
  status: 'available' | 'coming_soon' | 'connected';
  actionLabel?: string;
}

const integrations: Integration[] = [
  { id: 'zapier', name: 'Zapier', description: 'Webhook para automações externas', icon: Zap, status: 'available', actionLabel: 'Configurar' },
  { id: 'google-calendar', name: 'Google Calendar', description: 'Sincronizar chamadas e prazos', icon: Calendar, status: 'coming_soon' },
  { id: 'whatsapp', name: 'WhatsApp Business', description: 'Notificações via WhatsApp', icon: MessageSquare, status: 'coming_soon' },
  { id: 'slack', name: 'Slack', description: 'Alertas em canais do Slack', icon: Hash, status: 'coming_soon' },
  { id: 'google-drive', name: 'Google Drive', description: 'Sincronizar documentos', icon: FolderSync, status: 'coming_soon' },
  { id: 'n8n', name: 'n8n', description: 'Automações avançadas', icon: Workflow, status: 'coming_soon' },
];

function downloadFile(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map(h => {
      const v = row[h];
      const s = v == null ? '' : String(v);
      return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(','));
  }
  return lines.join('\n');
}

export default function IntegrationsTab() {
  const { toast } = useToast();
  const [webhookUrl, setWebhookUrl] = useState(() => localStorage.getItem('zapier_webhook') || '');
  const [saved, setSaved] = useState(() => !!localStorage.getItem('zapier_webhook'));
  const [testing, setTesting] = useState(false);
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);

  const handleSaveWebhook = () => {
    if (!webhookUrl.trim()) return;
    localStorage.setItem('zapier_webhook', webhookUrl.trim());
    setSaved(true);
    toast({ title: 'Webhook salvo', description: 'URL do Zapier armazenada com sucesso.' });
  };

  const handleTestWebhook = async () => {
    if (!webhookUrl.trim()) {
      toast({ title: 'Erro', description: 'Insira a URL do webhook antes de testar.', variant: 'destructive' });
      return;
    }
    setTesting(true);
    try {
      await fetch(webhookUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        mode: 'no-cors',
        body: JSON.stringify({ timestamp: new Date().toISOString(), triggered_from: window.location.origin, event: 'test_ping' }),
      });
      toast({ title: 'Requisição enviada', description: 'Verifique o histórico do seu Zap para confirmar o recebimento.' });
    } catch {
      toast({ title: 'Falha no envio', description: 'Verifique a URL e tente novamente.', variant: 'destructive' });
    } finally {
      setTesting(false);
    }
  };

  const handleExport = useCallback(async (format: 'json' | 'csv') => {
    setExporting(format);
    try {
      const [projectsRes, stagesRes, costsRes, installmentsRes, clientsRes] = await Promise.all([
        supabase.from('projects').select('*'),
        supabase.from('stages').select('*'),
        supabase.from('costs').select('*').is('deleted_at', null),
        supabase.from('installments').select('*').is('deleted_at', null),
        supabase.from('clients').select('*'),
      ]);

      const now = new Date().toISOString().slice(0, 10);

      if (format === 'json') {
        const payload = {
          exported_at: new Date().toISOString(),
          source: 'KL Control',
          projects: projectsRes.data || [],
          stages: stagesRes.data || [],
          costs: costsRes.data || [],
          installments: installmentsRes.data || [],
          clients: clientsRes.data || [],
        };
        downloadFile(JSON.stringify(payload, null, 2), `kl-control-export-${now}.json`, 'application/json');
      } else {
        // CSV: export each table as separate file in a single zip-like download (individual files)
        const tables = [
          { name: 'projetos', data: projectsRes.data || [] },
          { name: 'etapas', data: stagesRes.data || [] },
          { name: 'custos', data: costsRes.data || [] },
          { name: 'parcelas', data: installmentsRes.data || [] },
          { name: 'clientes', data: clientsRes.data || [] },
        ];
        for (const table of tables) {
          if (table.data.length > 0) {
            downloadFile(toCsv(table.data as Record<string, unknown>[]), `kl-${table.name}-${now}.csv`, 'text/csv');
          }
        }
      }

      toast({ title: 'Exportação concluída', description: format === 'json' ? 'Arquivo JSON gerado com sucesso.' : 'Arquivos CSV gerados com sucesso.' });
    } catch {
      toast({ title: 'Erro na exportação', description: 'Não foi possível exportar os dados.', variant: 'destructive' });
    } finally {
      setExporting(null);
    }
  }, [toast]);

  const statusBadge = (status: Integration['status']) => {
    if (status === 'coming_soon') return <Badge variant="secondary" className="text-[10px] px-2 py-0.5">Em breve</Badge>;
    if (status === 'connected') return <Badge className="bg-green-500/10 text-green-600 border-green-500/20 text-[10px] px-2 py-0.5">Conectado</Badge>;
    return null;
  };

  return (
    <div className="space-y-6">
      {/* HERO */}
      <div className="relative overflow-hidden bg-card border border-border p-6 md:p-8 rounded-[6px]">
        <div className="flex items-start gap-4">
          <div className="flex items-center justify-center w-11 h-11 rounded-[6px] bg-primary/10 shrink-0">
            <Plug className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Integrações</h2>
            <p className="text-sm text-muted-foreground mt-1">Conecte ferramentas externas para automatizar fluxos e centralizar operações.</p>
          </div>
        </div>
      </div>

      {/* EXPORT CARD */}
      <motion.div variants={fadeUp} initial="hidden" animate="visible" className="bg-card border border-border rounded-[6px] p-5 space-y-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-[6px] bg-primary/10 shrink-0">
              <Download className="h-5 w-5 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-foreground">Exportar Dados</span>
                <Badge className="bg-green-500/10 text-green-600 border-green-500/20 text-[10px] px-2 py-0.5">Disponível</Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">Exporte projetos, custos, parcelas e clientes para importar no Notion ou outras ferramentas.</p>
            </div>
          </div>
        </div>
        <div className="flex gap-2 border-t border-border pt-4">
          <Button
            size="sm"
            onClick={() => handleExport('json')}
            disabled={!!exporting}
          >
            {exporting === 'json' ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <FileJson className="h-3.5 w-3.5 mr-1.5" />}
            Exportar JSON
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleExport('csv')}
            disabled={!!exporting}
          >
            {exporting === 'csv' ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <FileSpreadsheet className="h-3.5 w-3.5 mr-1.5" />}
            Exportar CSV
          </Button>
        </div>
      </motion.div>

      {/* GRID */}
      <motion.div variants={stagger} initial="hidden" animate="visible" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {integrations.map((item) => {
          const Icon = item.icon;
          const isZapier = item.id === 'zapier';
          const isExpanded = expandedCard === item.id;
          const isComingSoon = item.status === 'coming_soon';
          const zapierConnected = isZapier && saved && webhookUrl.trim();

          return (
            <motion.div
              key={item.id}
              variants={fadeUp}
              className="bg-card border border-border rounded-[6px] p-5 flex flex-col gap-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div className={`flex items-center justify-center w-10 h-10 rounded-[6px] shrink-0 ${isComingSoon ? 'bg-muted' : 'bg-primary/10'}`}>
                    <Icon className={`h-5 w-5 ${isComingSoon ? 'text-muted-foreground' : 'text-primary'}`} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-foreground">{item.name}</span>
                      {zapierConnected ? statusBadge('connected') : statusBadge(item.status)}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>
                  </div>
                </div>

                {isZapier && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setExpandedCard(isExpanded ? null : item.id)}
                  >
                    {zapierConnected ? <Check className="h-3.5 w-3.5 mr-1.5" /> : null}
                    {zapierConnected ? 'Configurado' : 'Configurar'}
                  </Button>
                )}

                {isComingSoon && (
                  <Button variant="outline" size="sm" disabled>
                    <ExternalLink className="h-3.5 w-3.5 mr-1.5" />Indisponível
                  </Button>
                )}
              </div>

              {/* Zapier expanded config */}
              {isZapier && isExpanded && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="border-t border-border pt-4 space-y-3"
                >
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground">URL do Webhook</label>
                    <Input
                      placeholder="https://hooks.zapier.com/hooks/catch/..."
                      value={webhookUrl}
                      onChange={(e) => { setWebhookUrl(e.target.value); setSaved(false); }}
                    />
                    <p className="text-[11px] text-muted-foreground">Crie um Zap com trigger "Webhooks by Zapier" e cole a URL aqui.</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={handleSaveWebhook} disabled={!webhookUrl.trim()}>
                      Salvar
                    </Button>
                    <Button size="sm" variant="outline" onClick={handleTestWebhook} disabled={!webhookUrl.trim() || testing}>
                      {testing ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : null}
                      Testar webhook
                    </Button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}
