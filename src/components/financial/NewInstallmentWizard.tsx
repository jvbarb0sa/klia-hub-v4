import { useState, useMemo, useCallback } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatCurrency } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import {
  CalendarIcon, X, CreditCard, Ban, AlertTriangle, Info,
  Plus, Copy, Layers, Zap, ChevronDown, ChevronUp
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

interface ParcelRow {
  id: string;
  description: string;
  amount: string;
  due_date: Date | undefined;
  blocks_production: boolean;
  blocks_delivery: boolean;
  notes: string;
}

function createEmptyRow(index: number, totalExisting: number): ParcelRow {
  const order = totalExisting + index;
  let autoLabel = `Parcela ${order + 1}`;
  if (order === 0) autoLabel = 'Entrada';
  return {
    id: crypto.randomUUID(),
    description: autoLabel,
    amount: '',
    due_date: undefined,
    blocks_production: order === 0,
    blocks_delivery: false,
    notes: '',
  };
}

export function NewInstallmentWizard({ open, onOpenChange, existingInstallments, projectId, budget, onAdd, isAdding }: Props) {
  const [rows, setRows] = useState<ParcelRow[]>([createEmptyRow(0, existingInstallments.length)]);
  const [expandedRules, setExpandedRules] = useState<string | null>(null);
  const [mode, setMode] = useState<'single' | 'batch' | 'split'>('single');
  const [splitCount, setSplitCount] = useState('');
  const [splitTotal, setSplitTotal] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const totalExisting = useMemo(
    () => existingInstallments.reduce((s, i) => s + Number(i.amount), 0),
    [existingInstallments]
  );
  const remaining = budget - totalExisting;

  const totalNew = useMemo(
    () => rows.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0),
    [rows]
  );
  const totalAfter = totalExisting + totalNew;
  const overBudget = budget > 0 && totalAfter > budget;

  const resetAndClose = useCallback(() => {
    setRows([createEmptyRow(0, existingInstallments.length)]);
    setMode('single');
    setSplitCount('');
    setSplitTotal('');
    setExpandedRules(null);
    setSubmitting(false);
    onOpenChange(false);
  }, [existingInstallments.length, onOpenChange]);

  const updateRow = (id: string, patch: Partial<ParcelRow>) => {
    setRows(prev => prev.map(r => r.id === id ? { ...r, ...patch } : r));
  };

  const addRow = () => {
    setRows(prev => [...prev, createEmptyRow(prev.length, existingInstallments.length)]);
  };

  const removeRow = (id: string) => {
    setRows(prev => prev.length > 1 ? prev.filter(r => r.id !== id) : prev);
  };

  const duplicateLast = () => {
    const last = rows[rows.length - 1];
    if (!last) return;
    const newRow: ParcelRow = {
      ...last,
      id: crypto.randomUUID(),
      description: `Parcela ${existingInstallments.length + rows.length + 1}`,
      due_date: undefined,
    };
    setRows(prev => [...prev, newRow]);
  };

  const handleSplit = () => {
    const count = parseInt(splitCount);
    const total = parseFloat(splitTotal) || remaining;
    if (!count || count < 2 || count > 200) return;

    const perParcel = Math.floor((total / count) * 100) / 100;
    const lastParcel = Math.round((total - perParcel * (count - 1)) * 100) / 100;

    const newRows: ParcelRow[] = Array.from({ length: count }, (_, i) => {
      const order = existingInstallments.length + i;
      let label = `Parcela ${order + 1}`;
      if (order === 0) label = 'Entrada';
      if (i === count - 1 && count > 1) label = 'Parcela final';

      return {
        id: crypto.randomUUID(),
        description: label,
        amount: String(i === count - 1 ? lastParcel : perParcel),
        due_date: undefined,
        blocks_production: i === 0 && order === 0,
        blocks_delivery: i === count - 1,
        notes: '',
      };
    });

    setRows(newRows);
    setMode('batch');
  };

  const canSubmit = rows.every(r => r.amount && parseFloat(r.amount) > 0 && r.due_date);

  const handleSubmit = () => {
    if (!canSubmit || submitting) return;
    setSubmitting(true);

    rows.forEach((row, i) => {
      const desc = row.description || `Parcela ${existingInstallments.length + i + 1}`;
      onAdd({
        project_id: projectId,
        description: desc,
        amount: parseFloat(row.amount),
        due_date: format(row.due_date!, 'yyyy-MM-dd'),
        status: 'pending',
        order: existingInstallments.length + i,
        blocks_production: row.blocks_production,
        blocks_delivery: row.blocks_delivery,
        notes: row.notes || null,
      });
    });

    resetAndClose();
  };

  const quickFill = (rowId: string, pct: number) => {
    if (budget <= 0) return;
    const val = Math.round((budget * pct) / 100);
    updateRow(rowId, { amount: String(val) });
  };

  const fillRemaining = (rowId: string) => {
    const otherTotal = rows.filter(r => r.id !== rowId).reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);
    const rem = Math.max(0, Math.round((remaining - otherTotal) * 100) / 100);
    updateRow(rowId, { amount: String(rem) });
  };

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) resetAndClose(); }}>
      <DialogContent className="max-w-lg p-0 gap-0 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 pt-5 pb-4 shrink-0">
          <button
            onClick={resetAndClose}
            className="absolute top-4 right-4 h-10 w-10 sm:h-10 sm:h-7 sm:w-7 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="h-4 w-4" />
          </button>

          <h2 className="text-lg font-bold text-foreground tracking-tight">
            {rows.length > 1 ? `Criar ${rows.length} parcelas` : 'Nova parcela'}
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {rows.length > 1
              ? 'Configure cada parcela abaixo'
              : 'Defina valor, vencimento e regras'}
          </p>
        </div>

        {/* Contract context */}
        {budget > 0 && (
          <div className="px-6 pb-3 shrink-0">
            <div className="p-3 rounded-lg border border-border bg-muted/30">
              <div className="flex items-baseline justify-between">
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium">Contrato</span>
                <span className="text-[11px] font-mono text-muted-foreground">{formatCurrency(budget)}</span>
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden flex">
                <div
                  className="h-full bg-muted-foreground/20 transition-all"
                  style={{ width: `${Math.min((totalExisting / budget) * 100, 100)}%` }}
                />
                <div
                  className={cn(
                    "h-full transition-all",
                    overBudget ? "bg-destructive" : "bg-primary"
                  )}
                  style={{ width: `${Math.min((totalNew / budget) * 100, 100 - Math.min((totalExisting / budget) * 100, 100))}%` }}
                />
              </div>
              <div className="flex items-center justify-between mt-1.5 text-[10px] text-muted-foreground">
                <span>
                  {formatCurrency(totalExisting)} alocado
                  {existingInstallments.length > 0 && ` · ${existingInstallments.length} parcela${existingInstallments.length !== 1 ? 's' : ''}`}
                </span>
                {remaining > 0 && (
                  <span className="font-semibold text-foreground font-mono">{formatCurrency(remaining)} disponível</span>
                )}
              </div>
              {totalNew > 0 && (
                <div className={cn(
                  "mt-1.5 text-[10px] font-medium",
                  overBudget ? "text-destructive" : "text-primary"
                )}>
                  + {formatCurrency(totalNew)} nesta criação → {formatCurrency(totalAfter)} total
                  {overBudget && ` (excede em ${formatCurrency(totalAfter - budget)})`}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="border-t border-border" />

        {/* Quick actions bar */}
        {mode === 'single' && rows.length === 1 && (
          <div className="px-6 py-3 border-b border-border bg-muted/20 shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground font-medium shrink-0">Ações rápidas:</span>
              <button
                onClick={() => { addRow(); setMode('batch'); }}
                className="text-[11px] px-2.5 py-1 rounded-md border border-border bg-background hover:bg-accent text-foreground font-medium flex items-center gap-1 transition-colors"
              >
                <Layers className="h-3 w-3" /> Múltiplas parcelas
              </button>
              <button
                onClick={() => setMode('split')}
                className="text-[11px] px-2.5 py-1 rounded-md border border-border bg-background hover:bg-accent text-foreground font-medium flex items-center gap-1 transition-colors"
              >
                <Zap className="h-3 w-3" /> Dividir valor
              </button>
              <button
                onClick={duplicateLast}
                className="text-[11px] px-2.5 py-1 rounded-md border border-border bg-background hover:bg-accent text-foreground font-medium flex items-center gap-1 transition-colors"
              >
                <Copy className="h-3 w-3" /> Duplicar
              </button>
            </div>
          </div>
        )}

        {/* Split mode panel */}
        {mode === 'split' && (
          <div className="px-6 py-4 border-b border-border bg-muted/20 shrink-0 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-[13px] font-semibold text-foreground">Dividir valor em parcelas iguais</h4>
              <button onClick={() => setMode('single')} className="text-[11px] text-muted-foreground hover:text-foreground">
                Cancelar
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[11px]">Quantidade de parcelas *</Label>
                <Input
                  type="number"
                  value={splitCount}
                  onChange={e => setSplitCount(e.target.value)}
                  placeholder="Ex: 12"
                  className="h-9 text-[13px] mt-1"
                  min={2}
                  max={200}
                  autoFocus
                />
              </div>
              <div>
                <Label className="text-[11px]">Valor total</Label>
                <div className="relative mt-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-muted-foreground">R$</span>
                  <Input
                    type="number"
                    value={splitTotal}
                    onChange={e => setSplitTotal(e.target.value)}
                    placeholder={remaining > 0 ? String(Math.round(remaining)) : '0'}
                    className="h-9 text-[13px] pl-9"
                  />
                </div>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Deixe vazio para usar o restante ({formatCurrency(remaining)})
                </p>
              </div>
            </div>
            <Button
              size="sm"
              className="w-full text-[12px] gap-1"
              onClick={handleSplit}
              disabled={!splitCount || parseInt(splitCount) < 2}
            >
              <Zap className="h-3.5 w-3.5" />
              Gerar {splitCount ? `${splitCount} parcelas` : 'parcelas'}
            </Button>
          </div>
        )}

        {/* Parcel rows - scrollable area */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {rows.map((row, idx) => {
            const rowAmount = parseFloat(row.amount) || 0;
            const pctOfBudget = budget > 0 ? (rowAmount / budget) * 100 : 0;
            const isExpanded = expandedRules === row.id;

            return (
              <div
                key={row.id}
                className={cn(
                  "rounded-[6px] border border-border p-4 space-y-3 transition-colors",
                  rows.length > 1 && "bg-muted/10"
                )}
              >
                {/* Row header for batch mode */}
                {rows.length > 1 && (
                  <div className="flex items-center justify-between -mt-1 mb-1">
                    <span className="text-[11px] font-semibold text-muted-foreground">
                      #{existingInstallments.length + idx + 1}
                    </span>
                    {rows.length > 1 && (
                      <button
                        onClick={() => removeRow(row.id)}
                        className="text-[10px] text-muted-foreground hover:text-destructive transition-colors flex items-center gap-0.5"
                      >
                        <X className="h-3 w-3" /> Remover
                      </button>
                    )}
                  </div>
                )}

                {/* Primary: Value */}
                <div>
                  <Label className="text-[12px] font-semibold">Valor *</Label>
                  <div className="relative mt-1.5">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-muted-foreground font-medium">R$</span>
                    <Input
                      type="number"
                      value={row.amount}
                      onChange={e => updateRow(row.id, { amount: e.target.value })}
                      placeholder="0,00"
                      className="h-11 text-[15px] font-semibold pl-10 pr-20 font-mono"
                      autoFocus={idx === 0}
                    />
                    {budget > 0 && rowAmount > 0 && (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono font-semibold text-muted-foreground">
                        {pctOfBudget.toFixed(1)}%
                      </span>
                    )}
                  </div>

                  {/* Quick fill */}
                  {budget > 0 && remaining > 0 && (
                    <div className="flex items-center gap-1.5 mt-2">
                      {[10, 20, 30, 50].map(pct => {
                        const val = Math.round((budget * pct) / 100);
                        if (val > remaining + totalNew + 1) return null;
                        const isActive = row.amount === String(val);
                        return (
                          <button
                            key={pct}
                            onClick={() => quickFill(row.id, pct)}
                            className={cn(
                              "text-[10px] px-2.5 py-1 rounded-md border transition-colors font-medium",
                              isActive
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-border bg-muted/50 hover:bg-accent text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {pct}%
                          </button>
                        );
                      })}
                      <button
                        onClick={() => fillRemaining(row.id)}
                        className={cn(
                          "text-[10px] px-2.5 py-1 rounded-md border transition-colors font-medium",
                          "border-border bg-muted/50 hover:bg-accent text-muted-foreground hover:text-foreground"
                        )}
                      >
                        Restante
                      </button>
                    </div>
                  )}
                </div>

                {/* Due date */}
                <div>
                  <Label className="text-[12px] font-semibold">Vencimento *</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal h-9 text-[13px] mt-1",
                          !row.due_date && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="h-3.5 w-3.5 mr-2" />
                        {row.due_date ? format(row.due_date, "dd 'de' MMMM 'de' yyyy", { locale: ptBR }) : 'Selecionar data'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={row.due_date}
                        onSelect={(d) => updateRow(row.id, { due_date: d })}
                        disabled={(d) => d < new Date(new Date().setHours(0, 0, 0, 0))}
                        initialFocus
                        className="p-3 pointer-events-auto"
                        locale={ptBR}
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Description - auto-filled */}
                <div>
                  <Label className="text-[11px] text-muted-foreground">Descrição</Label>
                  <Input
                    value={row.description}
                    onChange={e => updateRow(row.id, { description: e.target.value })}
                    placeholder="Ex: 1ª parcela - Início de obra"
                    className="h-10 sm:h-8 text-[12px] mt-1"
                  />
                </div>

                {/* Rules - collapsible */}
                <div>
                  <button
                    onClick={() => setExpandedRules(isExpanded ? null : row.id)}
                    className="flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground transition-colors w-full"
                  >
                    {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                    <span className="font-medium">Regras e observações</span>
                    {(row.blocks_production || row.blocks_delivery) && (
                      <div className="flex items-center gap-1 ml-1">
                        {row.blocks_production && (
                          <Badge variant="outline" className="text-[9px] py-0 px-1.5 gap-0.5 bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800/50">
                            <Ban className="h-2.5 w-2.5" /> Prod
                          </Badge>
                        )}
                        {row.blocks_delivery && (
                          <Badge variant="outline" className="text-[9px] py-0 px-1.5 gap-0.5 bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-800/50">
                            <Ban className="h-2.5 w-2.5" /> Entrega
                          </Badge>
                        )}
                      </div>
                    )}
                  </button>

                  {isExpanded && (
                    <div className="mt-3 space-y-3 pl-0.5">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <Ban className="h-3.5 w-3.5 text-amber-600" />
                            <span className="text-[12px] font-medium text-foreground">Bloqueia produção</span>
                          </div>
                          <p className="text-[10px] text-muted-foreground mt-0.5 ml-5">
                            Se não paga, a produção da obra será bloqueada.
                          </p>
                        </div>
                        <Switch
                          checked={row.blocks_production}
                          onCheckedChange={v => updateRow(row.id, { blocks_production: v })}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <Ban className="h-3.5 w-3.5 text-red-600" />
                            <span className="text-[12px] font-medium text-foreground">Bloqueia entrega</span>
                          </div>
                          <p className="text-[10px] text-muted-foreground mt-0.5 ml-5">
                            Se não paga, a entrega final será impedida.
                          </p>
                        </div>
                        <Switch
                          checked={row.blocks_delivery}
                          onCheckedChange={v => updateRow(row.id, { blocks_delivery: v })}
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] text-muted-foreground">Observações</Label>
                        <Textarea
                          value={row.notes}
                          onChange={e => updateRow(row.id, { notes: e.target.value })}
                          placeholder="Condições especiais..."
                          className="text-[12px] min-h-[48px] mt-1"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Add more rows in batch mode */}
          {(mode === 'batch' || rows.length > 1) && (
            <div className="flex items-center gap-2">
              <button
                onClick={addRow}
                className="flex items-center gap-1.5 text-[11px] text-primary hover:text-primary/80 font-medium transition-colors"
              >
                <Plus className="h-3 w-3" /> Adicionar parcela
              </button>
              <span className="text-[10px] text-muted-foreground">·</span>
              <button
                onClick={duplicateLast}
                className="flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground font-medium transition-colors"
              >
                <Copy className="h-3 w-3" /> Duplicar última
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-border px-6 py-3 flex items-center justify-between shrink-0">
          <button
            onClick={resetAndClose}
            className="text-[12px] text-muted-foreground hover:text-foreground transition-colors"
          >
            Cancelar
          </button>

          <div className="flex items-center gap-3">
            {!canSubmit && rows.some(r => !r.amount || !r.due_date) && (
              <span className="text-[10px] text-muted-foreground">
                {rows.some(r => !r.amount || !(parseFloat(r.amount) > 0))
                  ? 'Informe o valor'
                  : 'Selecione o vencimento'}
              </span>
            )}
            <Button
              size="sm"
              className="text-[12px] gap-1.5"
              onClick={handleSubmit}
              disabled={!canSubmit || isAdding || submitting}
              style={{
                cursor: (!canSubmit || isAdding || submitting) ? 'not-allowed' : 'pointer',
              }}
            >
              <CreditCard className="h-3.5 w-3.5" />
              {submitting || isAdding
                ? 'Salvando...'
                : rows.length > 1
                  ? `Criar ${rows.length} parcelas`
                  : 'Criar parcela'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
