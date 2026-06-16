import { useState, useCallback, useEffect } from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

type Frequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

interface RecurrenceState {
  enabled: boolean;
  freq: Frequency;
  interval: number;
  byDay: string[]; // MO, TU, WE, TH, FR, SA, SU
  until: string; // ISO date or empty
  count: number | null;
}

interface RecurrenceEditorProps {
  value: string | undefined; // RRULE string
  onChange: (rrule: string | undefined) => void;
}

const WEEKDAYS = [
  { value: 'MO', label: 'S' },
  { value: 'TU', label: 'T' },
  { value: 'WE', label: 'Q' },
  { value: 'TH', label: 'Q' },
  { value: 'FR', label: 'S' },
  { value: 'SA', label: 'S' },
  { value: 'SU', label: 'D' },
] as const;

const FREQ_OPTIONS: Array<{ value: Frequency; label: string }> = [
  { value: 'DAILY', label: 'Diariamente' },
  { value: 'WEEKLY', label: 'Semanalmente' },
  { value: 'MONTHLY', label: 'Mensalmente' },
  { value: 'YEARLY', label: 'Anualmente' },
];

function parseRRule(rrule: string | undefined): RecurrenceState {
  if (!rrule) {
    return { enabled: false, freq: 'WEEKLY', interval: 1, byDay: [], until: '', count: null };
  }
  const parts = rrule.replace('RRULE:', '').split(';');
  const map: Record<string, string> = {};
  parts.forEach((p) => {
    const [k, v] = p.split('=');
    if (k && v) map[k] = v;
  });

  return {
    enabled: true,
    freq: (map.FREQ as Frequency) || 'WEEKLY',
    interval: parseInt(map.INTERVAL || '1', 10),
    byDay: map.BYDAY ? map.BYDAY.split(',') : [],
    until: map.UNTIL || '',
    count: map.COUNT ? parseInt(map.COUNT, 10) : null,
  };
}

function buildRRule(state: RecurrenceState): string | undefined {
  if (!state.enabled) return undefined;
  let rule = `FREQ=${state.freq}`;
  if (state.interval > 1) rule += `;INTERVAL=${state.interval}`;
  if (state.freq === 'WEEKLY' && state.byDay.length > 0) {
    rule += `;BYDAY=${state.byDay.join(',')}`;
  }
  if (state.count && state.count > 0) {
    rule += `;COUNT=${state.count}`;
  } else if (state.until) {
    rule += `;UNTIL=${state.until.replace(/[-:]/g, '').split('T')[0]}`;
  }
  return rule;
}

function describeRule(state: RecurrenceState): string {
  if (!state.enabled) return '';
  const freqMap: Record<Frequency, string> = {
    DAILY: 'dia',
    WEEKLY: 'semana',
    MONTHLY: 'mês',
    YEARLY: 'ano',
  };
  let desc = `A cada ${state.interval > 1 ? state.interval + ' ' : ''}${freqMap[state.freq]}${state.interval > 1 ? (state.freq === 'MONTHLY' ? 'es' : 's') : ''}`;
  if (state.freq === 'WEEKLY' && state.byDay.length > 0) {
    const dayNames: Record<string, string> = {
      MO: 'Seg', TU: 'Ter', WE: 'Qua', TH: 'Qui', FR: 'Sex', SA: 'Sáb', SU: 'Dom',
    };
    desc += ` (${state.byDay.map((d) => dayNames[d] || d).join(', ')})`;
  }
  if (state.count) desc += `, ${state.count} vezes`;
  else if (state.until) desc += `, até ${state.until}`;
  return desc;
}

export function RecurrenceEditor({ value, onChange }: RecurrenceEditorProps) {
  const [state, setState] = useState<RecurrenceState>(() => parseRRule(value));

  // Sync external value changes
  useEffect(() => {
    setState(parseRRule(value));
  }, [value]);

  const update = useCallback(
    (patch: Partial<RecurrenceState>) => {
      setState((prev) => {
        const next = { ...prev, ...patch };
        onChange(buildRRule(next));
        return next;
      });
    },
    [onChange]
  );

  return (
    <div className="space-y-3">
      {/* Toggle */}
      <div className="flex items-center justify-between">
        <Label className="text-[12px] font-medium text-foreground">Recorrência</Label>
        <Switch
          checked={state.enabled}
          onCheckedChange={(enabled) => update({ enabled })}
          aria-label="Ativar recorrência"
        />
      </div>

      {state.enabled && (
        <div className="space-y-3 pl-0.5 animate-in fade-in-0 slide-in-from-top-1 duration-200">
          {/* Frequency */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-[11px] text-muted-foreground">Frequência</Label>
              <Select value={state.freq} onValueChange={(v) => update({ freq: v as Frequency, byDay: [] })}>
                <SelectTrigger className="h-10 sm:h-8 text-[12px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FREQ_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value} className="text-[12px]">
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px] text-muted-foreground">Intervalo</Label>
              <Input
                type="number"
                min={1}
                max={99}
                value={state.interval}
                onChange={(e) => update({ interval: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                className="h-10 sm:h-8 text-[12px]"
              />
            </div>
          </div>

          {/* Weekly day picker */}
          {state.freq === 'WEEKLY' && (
            <div className="space-y-1.5">
              <Label className="text-[11px] text-muted-foreground">Dias da semana</Label>
              <ToggleGroup
                type="multiple"
                value={state.byDay}
                onValueChange={(byDay) => update({ byDay })}
                className="flex gap-1"
              >
                {WEEKDAYS.map((d) => (
                  <ToggleGroupItem
                    key={d.value}
                    value={d.value}
                    size="sm"
                    className={cn(
                      'h-10 w-10 sm:h-7 sm:w-7 rounded-md text-[11px] font-semibold p-0',
                      'data-[state=on]:bg-primary data-[state=on]:text-primary-foreground'
                    )}
                    aria-label={d.value}
                  >
                    {d.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
          )}

          {/* End condition */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-[11px] text-muted-foreground">Repetições (ou vazio)</Label>
              <Input
                type="number"
                min={1}
                max={365}
                value={state.count ?? ''}
                placeholder="∞"
                onChange={(e) => {
                  const v = e.target.value ? parseInt(e.target.value, 10) : null;
                  update({ count: v, until: '' });
                }}
                className="h-10 sm:h-8 text-[12px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px] text-muted-foreground">Até (data)</Label>
              <Input
                type="date"
                value={state.until}
                onChange={(e) => update({ until: e.target.value, count: null })}
                className="h-10 sm:h-8 text-[12px]"
              />
            </div>
          </div>

          {/* Preview */}
          <p className="text-[11px] text-muted-foreground italic">
            {describeRule(state)}
          </p>
        </div>
      )}
    </div>
  );
}
