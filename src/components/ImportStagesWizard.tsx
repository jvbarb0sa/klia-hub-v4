import { useState, useRef, useCallback } from 'react';
import { format, parse, isValid } from 'date-fns';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Upload, FileSpreadsheet, CheckCircle2, AlertTriangle,
  ChevronRight, Download, Info
} from 'lucide-react';
import { getTeamMembers } from '@/stores/teamStore';
import type { Stage } from '@/types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingStages: Stage[];
  projectId: string;
  onAdd: (data: { projectId: string; name: string; leaderId: string; startDate: string; endDate: string; order: number }) => void;
  isAdding: boolean;
}

interface ParsedRow {
  rowNum: number;
  name: string;
  leaderName: string;
  leaderId: string | null;
  startDate: string;
  endDate: string;
  errors: string[];
  selected: boolean;
}

type Step = 'upload' | 'preview' | 'confirm';

function tryParseDate(raw: any): string | null {
  if (!raw) return null;
  if (typeof raw === 'number') {
    const d = new Date((raw - 25569) * 86400 * 1000);
    if (isValid(d)) return format(d, 'yyyy-MM-dd');
    return null;
  }
  const str = String(raw).trim();
  const formats = ['dd/MM/yyyy', 'yyyy-MM-dd', 'MM/dd/yyyy', 'd/M/yyyy', 'dd-MM-yyyy'];
  for (const fmt of formats) {
    const d = parse(str, fmt, new Date());
    if (isValid(d) && d.getFullYear() > 2000) return format(d, 'yyyy-MM-dd');
  }
  const d = new Date(str);
  if (isValid(d) && d.getFullYear() > 2000) return format(d, 'yyyy-MM-dd');
  return null;
}

function findColumn(headers: string[], ...candidates: string[]): number {
  const lower = headers.map(h => String(h || '').toLowerCase().trim());
  for (const c of candidates) {
    const idx = lower.findIndex(h => h.includes(c));
    if (idx !== -1) return idx;
  }
  return -1;
}

function matchLeader(name: string): { id: string; name: string } | null {
  if (!name) return null;
  const members = getTeamMembers();
  const lower = name.toLowerCase().trim();
  return members.find(m => m.name.toLowerCase().trim() === lower) || null;
}

export function ImportStagesWizard({ open, onOpenChange, existingStages, projectId, onAdd, isAdding }: Props) {
  const [step, setStep] = useState<Step>('upload');
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const reset = () => { setStep('upload'); setRows([]); setFileName(''); setImporting(false); };
  const handleClose = (v: boolean) => { if (!v) reset(); onOpenChange(v); };

  const processFile = useCallback(async (file: File) => {
    const ExcelJS = (await import('exceljs')).default;
    const buf = await file.arrayBuffer();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf);

    // Try to find sheet named "Etapas" or use first sheet
    const sheet =
      wb.worksheets.find((w) => w.name.toLowerCase().includes('etapa')) ||
      wb.worksheets[0];
    const json: any[][] = [];
    if (sheet) {
      sheet.eachRow({ includeEmpty: false }, (row) => {
        const values = row.values as any[];
        const arr = values.slice(1).map((v: any) => {
          if (v && typeof v === 'object' && 'text' in v) return v.text;
          if (v && typeof v === 'object' && 'result' in v) return v.result;
          return v;
        });
        json.push(arr);
      });
    }

    if (json.length < 2) {
      setRows([]); setFileName(file.name); setStep('preview');
      return;
    }

    const headers = (json[0] as any[]).map(h => String(h || ''));
    const nameCol = findColumn(headers, 'nome etapa', 'etapa', 'nome', 'name');
    const leaderCol = findColumn(headers, 'responsável', 'responsavel', 'líder', 'lider', 'leader');
    const startCol = findColumn(headers, 'data inicio', 'data início', 'início', 'inicio', 'start');
    const endCol = findColumn(headers, 'data entrega', 'entrega', 'data fim', 'fim', 'end', 'deadline');

    const parsed: ParsedRow[] = [];

    for (let i = 1; i < json.length; i++) {
      const row = json[i] as any[];
      if (!row || row.every(c => c === undefined || c === null || String(c).trim() === '')) continue;

      const errors: string[] = [];
      const name = nameCol >= 0 ? String(row[nameCol] || '').trim() : '';
      if (!name) errors.push('Nome vazio');

      const leaderName = leaderCol >= 0 ? String(row[leaderCol] || '').trim() : '';
      const leader = matchLeader(leaderName);
      if (leaderName && !leader) errors.push('Responsável não encontrado');
      if (!leaderName) errors.push('Responsável vazio');

      const startDate = startCol >= 0 ? tryParseDate(row[startCol]) : null;
      if (!startDate) errors.push('Data início inválida');

      const endDate = endCol >= 0 ? tryParseDate(row[endCol]) : null;
      if (!endDate) errors.push('Data entrega inválida');

      parsed.push({
        rowNum: i + 1,
        name,
        leaderName: leader?.name || leaderName,
        leaderId: leader?.id || null,
        startDate: startDate || '',
        endDate: endDate || '',
        errors,
        selected: errors.length === 0,
      });
    }

    setRows(parsed);
    setFileName(file.name);
    setStep('preview');
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith('.xlsx') || file.name.endsWith('.xls'))) processFile(file);
  };

  const toggleRow = (idx: number) => {
    setRows(prev => prev.map((r, i) => i === idx ? { ...r, selected: !r.selected } : r));
  };

  const selectedRows = rows.filter(r => r.selected);
  const validSelected = selectedRows.filter(r => r.errors.length === 0);

  const handleImport = async () => {
    setImporting(true);
    const baseOrder = existingStages.length;
    for (let i = 0; i < validSelected.length; i++) {
      const r = validSelected[i];
      onAdd({
        projectId,
        name: r.name,
        leaderId: r.leaderId!,
        startDate: r.startDate,
        endDate: r.endDate,
        order: baseOrder + i + 1,
      });
    }
    setTimeout(() => { setImporting(false); handleClose(false); }, 800);
  };

  const downloadTemplate = () => {
    import('exceljs').then(async (mod) => {
      const ExcelJS = mod.default;
      const members = getTeamMembers();
      const wb = new ExcelJS.Workbook();

      const wsPro = wb.addWorksheet('Cadastro de Profissionais');
      wsPro.columns = [{ width: 40 }];
      wsPro.addRow(['CADASTRO DE PROFISSIONAIS']);
      wsPro.addRow(['⚠️ Preencha os nomes abaixo. Eles aparecerão como opções na coluna RESPONSÁVEL da aba Etapas.']);
      wsPro.addRow(['NOME DO PROFISSIONAL']);
      members.forEach((m) => wsPro.addRow([m.name]));

      const wsStage = wb.addWorksheet('Etapas');
      wsStage.columns = [
        { header: 'NOME ETAPA', width: 22 },
        { header: 'RESPONSÁVEL', width: 25 },
        { header: 'DATA INICIO', width: 14 },
        { header: 'DATA ENTREGA', width: 14 },
      ];
      wsStage.addRow(['Fundação', members[0]?.name || 'Nome do Responsável', '01/03/2026', '15/04/2026']);
      wsStage.addRow(['Estrutura', members[1]?.name || members[0]?.name || '', '16/04/2026', '30/06/2026']);

      const out = await wb.xlsx.writeBuffer();
      const blob = new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'modelo-importar-etapas.xlsx';
      a.click();
      URL.revokeObjectURL(url);
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col gap-0 p-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
          <DialogTitle className="text-[15px] flex items-center gap-2">
            <FileSpreadsheet className="h-4.5 w-4.5 text-primary" />
            Importar Etapas
          </DialogTitle>
          <div className="flex items-center gap-2 mt-3">
            {(['upload', 'preview', 'confirm'] as Step[]).map((s, i) => (
              <div key={s} className="flex items-center gap-1.5">
                <div className={cn(
                  'w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold transition-colors',
                  step === s ? 'bg-primary text-primary-foreground'
                    : rows.length > 0 && i < ['upload', 'preview', 'confirm'].indexOf(step)
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                    : 'bg-muted text-muted-foreground'
                )}>
                  {rows.length > 0 && i < ['upload', 'preview', 'confirm'].indexOf(step) ? <CheckCircle2 className="h-3.5 w-3.5" /> : i + 1}
                </div>
                <span className={cn('text-[11px]', step === s ? 'text-foreground font-medium' : 'text-muted-foreground')}>
                  {['Arquivo', 'Preview', 'Confirmar'][i]}
                </span>
                {i < 2 && <ChevronRight className="h-3 w-3 text-muted-foreground/40" />}
              </div>
            ))}
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-auto px-6 py-5">
          {step === 'upload' && (
            <div className="space-y-4">
              <div
                className={cn(
                  'border-2 border-dashed rounded-[6px] p-10 text-center transition-colors cursor-pointer',
                  dragOver ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-muted/30'
                )}
                onClick={() => fileRef.current?.click()}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
              >
                <Upload className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 mx-auto text-muted-foreground/50 mb-3" />
                <p className="text-[13px] font-medium text-foreground">
                  Arraste um arquivo .xlsx ou clique para selecionar
                </p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Colunas esperadas: Nome Etapa, Responsável, Data Início, Data Entrega
                </p>
                <input ref={fileRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={handleFileInput} />
              </div>
              <Button variant="outline" size="sm" className="gap-1.5 text-[12px]" onClick={downloadTemplate}>
                <Download className="h-3.5 w-3.5" /> Baixar modelo de planilha
              </Button>
              <div className="bg-muted/40 rounded-lg p-4 text-[11px] text-muted-foreground space-y-1.5">
                <p className="font-medium text-foreground flex items-center gap-1.5"><Info className="h-3.5 w-3.5" /> Colunas reconhecidas</p>
                <ul className="list-disc list-inside space-y-0.5 ml-1">
                  <li><strong>Nome Etapa</strong> - nome da etapa (obrigatório)</li>
                  <li><strong>Responsável</strong> - nome do profissional cadastrado (obrigatório)</li>
                  <li><strong>Data Início</strong> - dd/mm/aaaa (obrigatório)</li>
                  <li><strong>Data Entrega</strong> - dd/mm/aaaa (obrigatório)</li>
                </ul>
              </div>
            </div>
          )}

          {step === 'preview' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="h-4 w-4 text-primary" />
                  <span className="text-[12px] font-medium">{fileName}</span>
                  <Badge variant="outline" className="text-[10px]">{rows.length} linha{rows.length !== 1 ? 's' : ''}</Badge>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  {validSelected.length > 0 && (
                    <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> {validSelected.length} válida{validSelected.length !== 1 ? 's' : ''}
                    </span>
                  )}
                  {rows.filter(r => r.errors.length > 0).length > 0 && (
                    <span className="text-destructive flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" /> {rows.filter(r => r.errors.length > 0).length} com erro
                    </span>
                  )}
                </div>
              </div>

              {rows.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-[13px]">
                  <AlertTriangle className="h-6 w-6 mx-auto mb-2 text-amber-500" />
                  Nenhuma linha encontrada na planilha
                </div>
              ) : (
                <ScrollArea className="max-h-[340px]">
                  <table className="w-full text-[11px]">
                    <thead>
                      <tr className="border-b border-border bg-muted/30 sticky top-0">
                        <th className="px-2 py-2 w-8"></th>
                        <th className="px-2 py-2 text-left text-muted-foreground font-semibold">Linha</th>
                        <th className="px-2 py-2 text-left text-muted-foreground font-semibold">Nome Etapa</th>
                        <th className="px-2 py-2 text-left text-muted-foreground font-semibold">Responsável</th>
                        <th className="px-2 py-2 text-center text-muted-foreground font-semibold">Início</th>
                        <th className="px-2 py-2 text-center text-muted-foreground font-semibold">Entrega</th>
                        <th className="px-2 py-2 text-center text-muted-foreground font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r, i) => (
                        <tr
                          key={i}
                          className={cn(
                            'border-b border-border/40 transition-colors',
                            r.errors.length > 0 ? 'bg-red-50/40 dark:bg-red-950/10' : 'hover:bg-muted/20',
                            !r.selected && 'opacity-40'
                          )}
                        >
                          <td className="px-2 py-2">
                            <Checkbox checked={r.selected} onCheckedChange={() => toggleRow(i)} disabled={r.errors.length > 0} className="h-3.5 w-3.5" />
                          </td>
                          <td className="px-2 py-2 font-mono text-muted-foreground">{r.rowNum}</td>
                          <td className="px-2 py-2 font-medium max-w-[160px] truncate">{r.name || '-'}</td>
                          <td className="px-2 py-2">
                            <span className={r.leaderId ? '' : 'text-destructive'}>{r.leaderName || '-'}</span>
                          </td>
                          <td className="px-2 py-2 text-center tabular-nums">
                            {r.startDate ? format(new Date(r.startDate + 'T12:00:00'), 'dd/MM/yyyy') : '-'}
                          </td>
                          <td className="px-2 py-2 text-center tabular-nums">
                            {r.endDate ? format(new Date(r.endDate + 'T12:00:00'), 'dd/MM/yyyy') : '-'}
                          </td>
                          <td className="px-2 py-2 text-center">
                            {r.errors.length > 0 ? (
                              <span className="text-destructive text-[10px] flex items-center justify-center gap-0.5" title={r.errors.join(', ')}>
                                <AlertTriangle className="h-3 w-3" /> {r.errors.join(', ')}
                              </span>
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 mx-auto" />
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </ScrollArea>
              )}
            </div>
          )}

          {step === 'confirm' && (
            <div className="space-y-5">
              <div className="text-center py-4">
                <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto mb-3" />
                <p className="text-[14px] font-semibold text-foreground">
                  {validSelected.length} etapa{validSelected.length !== 1 ? 's' : ''} será{validSelected.length !== 1 ? 'ão' : ''} importada{validSelected.length !== 1 ? 's' : ''}
                </p>
                <p className="text-[12px] text-muted-foreground mt-1">
                  Ordem: {existingStages.length + 1} → {existingStages.length + validSelected.length}
                </p>
              </div>
              <div className="bg-muted/30 rounded-lg divide-y divide-border/50">
                {validSelected.map((r, i) => (
                  <div key={i} className="px-4 py-2.5 flex items-center justify-between text-[12px]">
                    <div>
                      <span className="font-medium text-foreground">{r.name}</span>
                      <span className="text-muted-foreground ml-2">· {r.leaderName}</span>
                    </div>
                    <span className="text-muted-foreground tabular-nums text-[11px]">
                      {format(new Date(r.startDate + 'T12:00:00'), 'dd/MM')} → {format(new Date(r.endDate + 'T12:00:00'), 'dd/MM/yy')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="px-6 py-4 border-t border-border flex items-center justify-between">
          <button onClick={() => handleClose(false)} className="text-[12px] text-muted-foreground hover:text-foreground transition-colors">
            Cancelar
          </button>
          <div className="flex items-center gap-2">
            {step === 'preview' && (
              <Button variant="outline" size="sm" onClick={() => setStep('upload')}>Voltar</Button>
            )}
            {step === 'confirm' && (
              <Button variant="outline" size="sm" onClick={() => setStep('preview')}>Voltar</Button>
            )}
            {step === 'preview' && (
              <Button size="sm" disabled={validSelected.length === 0} onClick={() => setStep('confirm')}>
                Revisar ({validSelected.length})
              </Button>
            )}
            {step === 'confirm' && (
              <Button size="sm" disabled={importing || validSelected.length === 0} onClick={handleImport}>
                {importing ? 'Importando...' : `Importar ${validSelected.length} etapa${validSelected.length !== 1 ? 's' : ''}`}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
