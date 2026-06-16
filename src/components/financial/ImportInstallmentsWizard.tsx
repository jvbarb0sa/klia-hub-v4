import { useState, useRef, useCallback } from 'react';
import { format, parse, isValid } from 'date-fns';
import { formatCurrency } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Upload, FileSpreadsheet, CheckCircle2, AlertTriangle, X,
  ChevronRight, ChevronLeft, Download, Info, Trash2
} from 'lucide-react';
import type { Installment } from '@/hooks/useProjectFinancial';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingInstallments: Installment[];
  projectId: string;
  budget: number;
  onAdd: (data: any) => void;
  isAdding: boolean;
}

interface ParsedRow {
  rowNum: number;
  description: string;
  amount: number;
  due_date: string;
  blocks_production: boolean;
  blocks_delivery: boolean;
  notes: string;
  errors: string[];
  warnings: string[];
  selected: boolean;
}

type Step = 'upload' | 'preview' | 'confirm';

function tryParseDate(raw: any): string | null {
  if (!raw) return null;

  // Excel serial number
  if (typeof raw === 'number') {
    const d = new Date((raw - 25569) * 86400 * 1000);
    if (isValid(d)) return format(d, 'yyyy-MM-dd');
    return null;
  }

  const str = String(raw).trim();

  // Try common date formats
  const formats = ['dd/MM/yyyy', 'yyyy-MM-dd', 'MM/dd/yyyy', 'd/M/yyyy', 'dd-MM-yyyy'];
  for (const fmt of formats) {
    const d = parse(str, fmt, new Date());
    if (isValid(d) && d.getFullYear() > 2000) return format(d, 'yyyy-MM-dd');
  }

  // Fallback native parse
  const d = new Date(str);
  if (isValid(d) && d.getFullYear() > 2000) return format(d, 'yyyy-MM-dd');

  return null;
}

function tryParseAmount(raw: any): number | null {
  if (typeof raw === 'number') return raw > 0 ? raw : null;
  if (!raw) return null;
  const str = String(raw).replace(/[R$\s]/g, '').replace(/\./g, '').replace(',', '.');
  const n = parseFloat(str);
  return !isNaN(n) && n > 0 ? n : null;
}

function parseBool(raw: any): boolean {
  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'number') return raw === 1;
  const str = String(raw).toLowerCase().trim();
  return ['sim', 'yes', 'true', '1', 'x'].includes(str);
}

function findColumn(headers: string[], ...candidates: string[]): number {
  const lower = headers.map(h => String(h || '').toLowerCase().trim());
  for (const c of candidates) {
    const idx = lower.findIndex(h => h.includes(c));
    if (idx !== -1) return idx;
  }
  return -1;
}

export function ImportInstallmentsWizard({ open, onOpenChange, existingInstallments, projectId, budget, onAdd, isAdding }: Props) {
  const [step, setStep] = useState<Step>('upload');
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [importing, setImporting] = useState(false);
  const [acknowledgeOverBudget, setAcknowledgeOverBudget] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setStep('upload');
    setRows([]);
    setFileName('');
    setImporting(false);
    setAcknowledgeOverBudget(false);
  };

  const handleClose = (v: boolean) => {
    if (!v) reset();
    onOpenChange(v);
  };

  const processFile = useCallback(async (file: File) => {
    const ExcelJS = (await import('exceljs')).default;
    const buf = await file.arrayBuffer();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf);
    const sheet = wb.worksheets[0];
    const json: any[][] = [];
    if (sheet) {
      sheet.eachRow({ includeEmpty: false }, (row) => {
        const values = row.values as any[];
        // exceljs values are 1-indexed; strip the leading undefined
        const arr = values.slice(1).map((v: any) => {
          if (v && typeof v === 'object' && 'text' in v) return v.text;
          if (v && typeof v === 'object' && 'result' in v) return v.result;
          if (v instanceof Date) return v;
          return v;
        });
        json.push(arr);
      });
    }

    if (json.length < 2) {
      setRows([]);
      setFileName(file.name);
      setStep('preview');
      return;
    }

    const headers = (json[0] as any[]).map(h => String(h || ''));
    const descCol = findColumn(headers, 'descri', 'parcela', 'nome', 'description');
    const amtCol = findColumn(headers, 'valor', 'amount', 'montante', 'value');
    const dateCol = findColumn(headers, 'vencimento', 'due', 'data', 'date');
    const prodCol = findColumn(headers, 'produ', 'block_prod', 'blocks_prod');
    const delCol = findColumn(headers, 'entrega', 'block_del', 'blocks_del', 'delivery');
    const notesCol = findColumn(headers, 'observ', 'nota', 'notes', 'obs');

    const baseOrder = existingInstallments.length;
    const parsed: ParsedRow[] = [];
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const seenDescriptions = new Set<string>(
      existingInstallments.map(i => (i.description || '').toLowerCase().trim())
    );

    for (let i = 1; i < json.length; i++) {
      const row = json[i] as any[];
      if (!row || row.every(c => c === undefined || c === null || String(c).trim() === '')) continue;

      const errors: string[] = [];
      const warnings: string[] = [];

      const description = descCol >= 0 ? String(row[descCol] || '').trim() : '';
      if (!description) errors.push('Descrição vazia');
      else if (description.length > 200) errors.push('Descrição muito longa (>200)');

      const rawAmount = amtCol >= 0 ? row[amtCol] : null;
      const amount = tryParseAmount(rawAmount);
      if (rawAmount === null || rawAmount === undefined || String(rawAmount).trim() === '') {
        errors.push('Valor vazio');
      } else if (amount === null) {
        // try to detect zero/negative explicitly
        const numeric = typeof rawAmount === 'number' ? rawAmount : parseFloat(String(rawAmount).replace(/[R$\s]/g, '').replace(/\./g, '').replace(',', '.'));
        if (!isNaN(numeric) && numeric <= 0) errors.push('Valor zero ou negativo');
        else errors.push('Valor inválido');
      } else if (amount > 100_000_000) {
        warnings.push('Valor muito alto');
      }

      const dueDate = dateCol >= 0 ? tryParseDate(row[dateCol]) : null;
      if (!dueDate) {
        errors.push('Data inválida');
      } else {
        if (dueDate < todayStr) warnings.push('Vencimento no passado');
        const year = parseInt(dueDate.slice(0, 4), 10);
        if (year > new Date().getFullYear() + 10) warnings.push('Data muito distante');
      }

      // Duplicate description check (within file + against existing)
      const descKey = description.toLowerCase();
      if (description && seenDescriptions.has(descKey)) {
        warnings.push('Descrição duplicada');
      }
      if (description) seenDescriptions.add(descKey);

      parsed.push({
        rowNum: i + 1,
        description,
        amount: amount || 0,
        due_date: dueDate || '',
        blocks_production: prodCol >= 0 ? parseBool(row[prodCol]) : false,
        blocks_delivery: delCol >= 0 ? parseBool(row[delCol]) : false,
        notes: notesCol >= 0 ? String(row[notesCol] || '').trim() : '',
        errors,
        warnings,
        selected: errors.length === 0,
      });
    }

    setRows(parsed);
    setFileName(file.name);
    setStep('preview');
  }, [existingInstallments]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith('.xlsx') || file.name.endsWith('.xls'))) {
      processFile(file);
    }
  };

  const toggleRow = (idx: number) => {
    setRows(prev => prev.map((r, i) => i === idx ? { ...r, selected: !r.selected } : r));
  };

  const selectedRows = rows.filter(r => r.selected);
  const validSelected = selectedRows.filter(r => r.errors.length === 0);
  const errorSelected = selectedRows.filter(r => r.errors.length > 0);
  const warningSelected = validSelected.filter(r => r.warnings.length > 0);
  const errorRowsTotal = rows.filter(r => r.errors.length > 0).length;
  const warningRowsTotal = rows.filter(r => r.errors.length === 0 && r.warnings.length > 0).length;
  const totalAmount = selectedRows.reduce((s, r) => s + r.amount, 0);
  const existingTotal = existingInstallments.reduce((s, i) => s + Number(i.amount), 0);
  const projectedTotal = existingTotal + totalAmount;
  const overBudget = budget > 0 && projectedTotal > budget;
  const overBudgetAmount = overBudget ? projectedTotal - budget : 0;
  const budgetUsedPct = budget > 0 ? Math.round((projectedTotal / budget) * 100) : 0;

  const handleImport = async () => {
    setImporting(true);
    const baseOrder = existingInstallments.length;

    for (let i = 0; i < validSelected.length; i++) {
      const r = validSelected[i];
      onAdd({
        project_id: projectId,
        description: r.description,
        amount: r.amount,
        due_date: r.due_date,
        status: 'pending',
        order: baseOrder + i + 1,
        blocks_production: r.blocks_production,
        blocks_delivery: r.blocks_delivery,
        notes: r.notes || null,
      });
    }

    setTimeout(() => {
      setImporting(false);
      handleClose(false);
    }, 800);
  };

  const downloadTemplate = () => {
    import('exceljs').then(async (mod) => {
      const ExcelJS = mod.default;
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('Parcelas');
      ws.columns = [
        { header: 'Descrição', width: 20 },
        { header: 'Valor', width: 12 },
        { header: 'Vencimento', width: 14 },
        { header: 'Bloqueia Produção', width: 18 },
        { header: 'Bloqueia Entrega', width: 16 },
        { header: 'Observações', width: 25 },
      ];
      ws.addRow(['Entrada', 50000, '15/01/2026', 'Sim', 'Não', '']);
      ws.addRow(['2ª Parcela', 30000, '15/03/2026', 'Sim', 'Não', '']);
      ws.addRow(['Parcela Final', 20000, '15/06/2026', 'Não', 'Sim', 'Liberação da entrega']);
      const out = await wb.xlsx.writeBuffer();
      const blob = new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'modelo-parcelas.xlsx';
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
            Importar Parcelas
          </DialogTitle>
          {/* Step indicator */}
          <div className="flex items-center gap-2 mt-3">
            {(['upload', 'preview', 'confirm'] as Step[]).map((s, i) => (
              <div key={s} className="flex items-center gap-1.5">
                <div className={cn(
                  'w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold transition-colors',
                  step === s
                    ? 'bg-primary text-primary-foreground'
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
          {/* Step 1: Upload */}
          {step === 'upload' && (
            <div className="space-y-4">
              <div
                className={cn(
                  'border-2 border-dashed rounded-[6px] p-10 text-center transition-colors cursor-pointer',
                  dragOver
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50 hover:bg-muted/30'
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
                  Colunas esperadas: Descrição, Valor, Vencimento
                </p>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".xlsx,.xls"
                  className="hidden"
                  onChange={handleFileInput}
                />
              </div>

              <Button variant="outline" size="sm" className="gap-1.5 text-[12px]" onClick={downloadTemplate}>
                <Download className="h-3.5 w-3.5" /> Baixar modelo de planilha
              </Button>

              <div className="bg-muted/40 rounded-lg p-4 text-[11px] text-muted-foreground space-y-1.5">
                <p className="font-medium text-foreground flex items-center gap-1.5"><Info className="h-3.5 w-3.5" /> Colunas reconhecidas</p>
                <ul className="list-disc list-inside space-y-0.5 ml-1">
                  <li><strong>Descrição</strong> - nome da parcela (obrigatório)</li>
                  <li><strong>Valor</strong> - valor em R$ (obrigatório)</li>
                  <li><strong>Vencimento</strong> - data dd/mm/aaaa (obrigatório)</li>
                  <li><strong>Bloqueia Produção</strong> - Sim/Não (opcional)</li>
                  <li><strong>Bloqueia Entrega</strong> - Sim/Não (opcional)</li>
                  <li><strong>Observações</strong> - texto livre (opcional)</li>
                </ul>
              </div>
            </div>
          )}

          {/* Step 2: Preview */}
          {step === 'preview' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="h-4 w-4 text-primary" />
                  <span className="text-[12px] font-medium">{fileName}</span>
                  <Badge variant="outline" className="text-[10px]">{rows.length} linha{rows.length !== 1 ? 's' : ''}</Badge>
                </div>
              </div>

              {/* Validation summary panel */}
              {rows.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <SummaryStat
                    label="Válidas"
                    value={validSelected.length}
                    tone="success"
                    icon={CheckCircle2}
                  />
                  <SummaryStat
                    label="Com erro"
                    value={errorRowsTotal}
                    tone={errorRowsTotal > 0 ? 'danger' : 'muted'}
                    icon={AlertTriangle}
                  />
                  <SummaryStat
                    label="Com aviso"
                    value={warningRowsTotal}
                    tone={warningRowsTotal > 0 ? 'warning' : 'muted'}
                    icon={Info}
                  />
                  <SummaryStat
                    label="Total a importar"
                    value={formatCurrency(totalAmount)}
                    tone="muted"
                    icon={FileSpreadsheet}
                  />
                </div>
              )}

              {/* Budget impact */}
              {rows.length > 0 && budget > 0 && (
                <div className={cn(
                  'rounded-[6px] border p-3 space-y-2',
                  overBudget
                    ? 'bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/50'
                    : 'bg-muted/40 border-border'
                )}>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-foreground">Impacto no orçamento</span>
                    <span className={cn(
                      'font-mono tabular-nums font-semibold',
                      overBudget ? 'text-amber-700 dark:text-amber-400' : 'text-foreground'
                    )}>
                      {budgetUsedPct}% utilizado
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-background rounded-full overflow-hidden">
                    <div
                      className={cn(
                        'h-full transition-all',
                        overBudget ? 'bg-amber-500' : 'bg-emerald-500'
                      )}
                      style={{ width: `${Math.min(budgetUsedPct, 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground tabular-nums">
                    <span>
                      Existente {formatCurrency(existingTotal)} + Novo {formatCurrency(totalAmount)} = <strong className="text-foreground">{formatCurrency(projectedTotal)}</strong>
                    </span>
                    <span>Orçamento: {formatCurrency(budget)}</span>
                  </div>
                  {overBudget && (
                    <div className="flex items-start gap-2 pt-1 border-t border-amber-200/60 dark:border-amber-800/40">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-[11px] text-amber-700 dark:text-amber-400">
                          Excede o orçamento em <strong>{formatCurrency(overBudgetAmount)}</strong>.
                        </p>
                        <label className="flex items-center gap-2 mt-1.5 cursor-pointer">
                          <Checkbox
                            checked={acknowledgeOverBudget}
                            onCheckedChange={(v) => setAcknowledgeOverBudget(v === true)}
                            className="h-3.5 w-3.5"
                          />
                          <span className="text-[11px] text-amber-700 dark:text-amber-400">
                            Estou ciente e desejo prosseguir mesmo assim
                          </span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {rows.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-[13px]">
                  <AlertTriangle className="h-6 w-6 mx-auto mb-2 text-amber-500" />
                  Nenhuma linha encontrada na planilha
                </div>
              ) : (
                <ScrollArea className="max-h-[320px]">
                  <table className="w-full text-[11px]">
                    <thead>
                      <tr className="border-b border-border bg-muted/30 sticky top-0">
                        <th className="px-2 py-2 w-8"></th>
                        <th className="px-2 py-2 text-left text-muted-foreground font-semibold">Linha</th>
                        <th className="px-2 py-2 text-left text-muted-foreground font-semibold">Descrição</th>
                        <th className="px-2 py-2 text-right text-muted-foreground font-semibold">Valor</th>
                        <th className="px-2 py-2 text-center text-muted-foreground font-semibold">Vencimento</th>
                        <th className="px-2 py-2 text-center text-muted-foreground font-semibold">Regras</th>
                        <th className="px-2 py-2 text-left text-muted-foreground font-semibold">Validação</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r, i) => (
                        <tr
                          key={i}
                          className={cn(
                            'border-b border-border/40 transition-colors',
                            r.errors.length > 0
                              ? 'bg-destructive/5'
                              : r.warnings.length > 0
                                ? 'bg-amber-500/5'
                                : 'hover:bg-muted/20',
                            !r.selected && 'opacity-40'
                          )}
                        >
                          <td className="px-2 py-2">
                            <Checkbox
                              checked={r.selected}
                              onCheckedChange={() => toggleRow(i)}
                              disabled={r.errors.length > 0}
                              className="h-3.5 w-3.5"
                            />
                          </td>
                          <td className="px-2 py-2 font-mono text-muted-foreground">{r.rowNum}</td>
                          <td className="px-2 py-2 font-medium max-w-[160px] truncate">{r.description || '-'}</td>
                          <td className="px-2 py-2 text-right font-mono tabular-nums">
                            {r.amount > 0 ? formatCurrency(r.amount) : '-'}
                          </td>
                          <td className="px-2 py-2 text-center tabular-nums">
                            {r.due_date ? format(new Date(r.due_date + 'T12:00:00'), 'dd/MM/yyyy') : '-'}
                          </td>
                          <td className="px-2 py-2 text-center">
                            <div className="flex items-center justify-center gap-1">
                              {r.blocks_production && <Badge variant="outline" className="text-[9px] px-1 py-0">Prod</Badge>}
                              {r.blocks_delivery && <Badge variant="outline" className="text-[9px] px-1 py-0">Entrega</Badge>}
                              {!r.blocks_production && !r.blocks_delivery && <span className="text-muted-foreground/40">-</span>}
                            </div>
                          </td>
                          <td className="px-2 py-2">
                            {r.errors.length === 0 && r.warnings.length === 0 && (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                            )}
                            {r.errors.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {r.errors.map((e, idx) => (
                                  <span key={idx} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-destructive/10 text-destructive text-[10px]">
                                    <AlertTriangle className="h-2.5 w-2.5" /> {e}
                                  </span>
                                ))}
                              </div>
                            )}
                            {r.errors.length === 0 && r.warnings.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {r.warnings.map((w, idx) => (
                                  <span key={idx} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[10px]">
                                    <Info className="h-2.5 w-2.5" /> {w}
                                  </span>
                                ))}
                              </div>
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

          {/* Step 3: Confirm */}
          {step === 'confirm' && (
            <div className="space-y-4">
              <div className="bg-muted/30 rounded-[6px] p-5 text-center">
                <FileSpreadsheet className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 mx-auto text-primary mb-3" />
                <p className="text-[14px] font-semibold text-foreground">
                  Importar {validSelected.length} parcela{validSelected.length !== 1 ? 's' : ''}
                </p>
                <p className="text-[12px] text-muted-foreground mt-1">
                  Total: {formatCurrency(validSelected.reduce((s, r) => s + r.amount, 0))}
                </p>
              </div>

              <div className="space-y-1.5">
                {validSelected.map((r, i) => (
                  <div key={i} className="flex items-center justify-between px-3 py-2 rounded-lg bg-muted/20 text-[12px]">
                    <span className="font-medium">{r.description}</span>
                    <div className="flex items-center gap-3">
                      <span className="font-mono tabular-nums">{formatCurrency(r.amount)}</span>
                      <span className="text-muted-foreground tabular-nums">
                        {format(new Date(r.due_date + 'T12:00:00'), 'dd/MM/yyyy')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {errorSelected.length > 0 && (
                <p className="text-[11px] text-muted-foreground">
                  {errorSelected.length} linha{errorSelected.length !== 1 ? 's' : ''} com erro foram ignoradas.
                </p>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="px-6 py-4 border-t border-border">
          <div className="flex items-center justify-between w-full">
            <div>
              {step !== 'upload' && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-[12px] gap-1"
                  onClick={() => setStep(step === 'confirm' ? 'preview' : 'upload')}
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Voltar
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="text-[12px]" onClick={() => handleClose(false)}>
                Cancelar
              </Button>
              {step === 'preview' && validSelected.length > 0 && (
                <Button
                  size="sm"
                  className="text-[12px] gap-1"
                  onClick={() => setStep('confirm')}
                  disabled={overBudget && !acknowledgeOverBudget}
                  title={overBudget && !acknowledgeOverBudget ? 'Marque "Estou ciente" para prosseguir acima do orçamento' : undefined}
                >
                  Continuar <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              )}
              {step === 'confirm' && (
                <Button
                  size="sm"
                  className="text-[12px] gap-1"
                  onClick={handleImport}
                  disabled={importing || isAdding}
                >
                  {importing ? 'Importando...' : `Importar ${validSelected.length} parcelas`}
                </Button>
              )}
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SummaryStat({
  label,
  value,
  tone,
  icon: Icon,
}: {
  label: string;
  value: number | string;
  tone: 'success' | 'danger' | 'warning' | 'muted';
  icon: typeof CheckCircle2;
}) {
  const toneClass = {
    success: 'bg-emerald-500/8 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
    danger: 'bg-destructive/8 text-destructive border-destructive/20',
    warning: 'bg-amber-500/8 text-amber-700 dark:text-amber-400 border-amber-500/20',
    muted: 'bg-muted/40 text-foreground border-border',
  }[tone];
  return (
    <div className={cn('rounded-[6px] border p-2.5 flex items-center gap-2', toneClass)}>
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wider opacity-70 font-semibold">{label}</p>
        <p className="text-[13px] font-semibold font-mono-data tabular-nums truncate">{value}</p>
      </div>
    </div>
  );
}
