import { useState, useRef, useEffect, useCallback } from "react";
import {
  FileText, Upload, CheckCircle2, AlertTriangle, XCircle,
  ChevronRight, ArrowRight, Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { OBRA_META, QUADROS_NEXUS710, type Quadro, type Material } from "@/data/nexus710";

// ─── types ───────────────────────────────────────────────────────────────────
interface ParsedProposta {
  ok: boolean;
  fileName: string;
  fileSize: number | null;
  obra: {
    proposta: string;
    cliente: string;
    obra: string;
    data: string;
    valorNum: number;
    valorTotal: string;
    totalItens: number;
    totalSubitens: number;
  };
  quadros: Array<{
    id: string;
    codigo: string;
    qtd: number;
    valorUnit: number;
    valorTotal: number;
    detalhado: boolean;
    materiais: Material[];
  }>;
}

type Stage = "idle" | "reading" | "preview" | "error";

// ─── helpers ─────────────────────────────────────────────────────────────────
function fmtBytes(n: number | null): string {
  if (n == null) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

function fmtBRL(n: number): string {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// ─── Pipeline step ───────────────────────────────────────────────────────────
interface PipelineStep { label: string; detail: string }

function PStep({ step, idx, current }: { step: PipelineStep; idx: number; current: number }) {
  const state = idx < current ? "done" : idx === current ? "active" : "wait";
  return (
    <div className={cn("flex items-start gap-3 py-3 border-b border-border/20 last:border-b-0", state === "wait" && "opacity-40")}>
      <div className={cn("flex-shrink-0 h-6 w-6 rounded-full border-2 flex items-center justify-center mt-px transition-all",
        state === "done" ? "bg-[hsl(158_48%_28%)] border-[hsl(158_48%_28%)]" :
        state === "active" ? "border-primary" : "border-border/40")}>
        {state === "done" && <Check className="h-3.5 w-3.5 text-white stroke-[3]" />}
        {state === "active" && <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />}
      </div>
      <div>
        <p className="text-[13px] font-medium text-foreground">{step.label}</p>
        <p className="text-[11.5px] text-muted-foreground mt-0.5">{step.detail}</p>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
interface Props {
  onImport?: (data: { obra: typeof OBRA_META; quadros: Quadro[] }) => void;
}

export default function InternalImportar({ onImport }: Props) {
  const [stage, setStage] = useState<Stage>("idle");
  const [step, setStep] = useState(-1);
  const [hover, setHover] = useState(false);
  const [result, setResult] = useState<ParsedProposta | null>(null);
  const [fileMeta, setFileMeta] = useState<{ name: string; size: number | null } | null>(null);
  const [errMsg, setErrMsg] = useState("");
  const [pipeline, setPipeline] = useState<PipelineStep[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const { toast } = useToast();

  const clearTimers = () => { timersRef.current.forEach(clearTimeout); timersRef.current = []; };
  useEffect(() => () => clearTimers(), []);

  function runPipeline(steps: PipelineStep[], onEnd?: () => void) {
    clearTimers();
    setStep(0);
    steps.forEach((_, i) => {
      timersRef.current.push(setTimeout(() => setStep(i + 1), 460 * (i + 1)));
    });
    timersRef.current.push(setTimeout(() => { onEnd?.(); }, 460 * (steps.length + 1)));
  }

  const reset = () => {
    clearTimers();
    setStage("idle"); setStep(-1); setResult(null); setErrMsg(""); setFileMeta(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  // ── Demo loader (uses embedded NEXUS 710 data) ───────────────────────────
  const loadDemo = useCallback(() => {
    const quadros = QUADROS_NEXUS710.map(q => ({
      id: q.id, codigo: q.codigo, qtd: q.qtd,
      valorUnit: q.valorUnit, valorTotal: q.valorTotal,
      detalhado: q.detalhado,
      materiais: q.materiais.map(m => ({ ...m })),
    }));
    const totalSub = quadros.reduce((s, q) => s + q.materiais.length, 0);
    const demo: ParsedProposta = {
      ok: true, fileName: "Proposta 379 — NEXUS 710 (exemplo)", fileSize: null,
      obra: {
        proposta: OBRA_META.proposta, cliente: OBRA_META.cliente,
        obra: OBRA_META.codigo, data: "",
        valorNum: OBRA_META.valorNum, valorTotal: OBRA_META.valorTotal,
        totalItens: quadros.length, totalSubitens: totalSub,
      },
      quadros,
    };
    setFileMeta({ name: "Proposta 379 — NEXUS 710 (exemplo)", size: null });
    const steps: PipelineStep[] = [
      { label: "Carregando exemplo embarcado",  detail: `Proposta ${OBRA_META.proposta} · ${OBRA_META.codigo}` },
      { label: "Identificando itens da proposta", detail: `${quadros.length} itens` },
      { label: "Extraindo sub-itens dos quadros", detail: `${totalSub} componentes` },
      { label: "Consolidando valores", detail: OBRA_META.valorTotal },
    ];
    setPipeline(steps); setResult(demo); setStage("reading");
    runPipeline(steps, () => setStage("preview"));
  }, []);

  // ── File handler ─────────────────────────────────────────────────────────
  const handleFile = useCallback(async (file: File | null | undefined) => {
    if (!file) return;
    setFileMeta({ name: file.name, size: file.size });

    if (/\.pdf$/i.test(file.name)) {
      setErrMsg("Este é um PDF da proposta — a leitura automática usa a planilha (.xlsx). Envie a versão Excel da mesma proposta.");
      setStage("error"); return;
    }
    if (!/\.xlsx$/i.test(file.name)) {
      setErrMsg("Formato não suportado. Envie a proposta em .xlsx (planilha orçamentária KL).");
      setStage("error"); return;
    }

    // When a real xlsx parser is available (window.parseKLProposta), call it.
    // Otherwise fall back to demo.
    const parseKL = (window as any).parseKLProposta;
    if (!parseKL) {
      setErrMsg("Parser de proposta não disponível neste ambiente. Use a opção 'Carregar exemplo' para ver o fluxo completo com a Proposta 379 (NEXUS 710).");
      setStage("error"); return;
    }

    let parsed: any;
    try { parsed = await parseKL(file); } catch (e: any) {
      setErrMsg("Não consegui ler esta planilha (" + (e?.message ?? e) + "). Confirme que é uma proposta KL no formato padrão.");
      setStage("error"); return;
    }
    if (!parsed.ok || !parsed.quadros?.length) {
      setErrMsg("Li a planilha, mas não encontrei a tabela orçamentária com itens A1, A2… Verifique se é uma proposta KL preenchida.");
      setStage("error"); return;
    }

    const o = parsed.obra;
    const steps: PipelineStep[] = [
      { label: "Descompactando e lendo a planilha", detail: `${file.name} · ${fmtBytes(file.size)}` },
      { label: "Identificando itens da proposta",   detail: `${o.totalItens} itens · QTD e valores` },
      { label: "Extraindo sub-itens dos quadros",   detail: `${o.totalSubitens} linhas de componente` },
      { label: "Lendo cabeçalho da obra",           detail: `${o.cliente ?? "—"} · ${o.obra ?? "—"}` },
      { label: "Consolidando valores",              detail: o.valorTotal },
    ];
    setPipeline(steps); setResult(parsed); setStage("reading");
    runPipeline(steps, () => setStage("preview"));
  }, []);

  // ── Confirm import ────────────────────────────────────────────────────────
  const confirmImport = () => {
    if (!result) return;
    const ds = {
      obra: { ...OBRA_META, ...result.obra } as any,
      quadros: result.quadros as unknown as Quadro[],
    };
    onImport?.(ds);
    toast({ description: `${result.quadros.length} itens importados · ${result.obra.obra ?? result.obra.proposta}` });
    reset();
  };

  const o = result?.obra;
  const sample = result?.quadros.slice(0, 10) ?? [];

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div>
            <p className="font-mono text-[10.5px] tracking-[0.04em] text-muted-foreground uppercase mb-1">
              Pipeline de entrada
            </p>
            <h1 className="text-[15px] font-semibold tracking-tight text-foreground">
              Importar Proposta
            </h1>
            <p className="text-[12px] text-muted-foreground mt-0.5">
              Solte a proposta preenchida em Excel (.xlsx). O sistema extrai itens e componentes automaticamente.
            </p>
          </div>
        </div>
      </div>

      {/* ── Body ──────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col p-5 md:p-7 gap-6 min-h-0">
          {/* ── Idle ──────────────────────────────────────────────────────── */}
          {stage === "idle" && (
            <div className="flex-1 flex flex-col gap-6 min-h-0">
              <input ref={inputRef} type="file" accept=".xlsx" className="hidden"
                onChange={e => handleFile(e.target.files?.[0])} />

              <div
                className={cn(
                  "flex-1 border border-dashed rounded-[6px] flex flex-col items-center justify-center gap-3 p-8 cursor-pointer transition-all min-h-[300px]",
                  hover ? "border-primary bg-accent/20" : "border-border hover:border-foreground/20 hover:bg-accent/10"
                )}
                onDragOver={e => { e.preventDefault(); setHover(true); }}
                onDragLeave={() => setHover(false)}
                onDrop={e => { e.preventDefault(); setHover(false); handleFile(e.dataTransfer.files?.[0]); }}
                onClick={() => inputRef.current?.click()}
              >
                <div className={cn("h-12 w-12 rounded-full border border-border bg-card flex items-center justify-center transition-colors",
                  hover ? "text-primary border-primary" : "text-muted-foreground")}>
                  <FileText className="h-6 w-6" />
                </div>
                <div className="text-center">
                  <p className="text-[15px] font-semibold text-foreground">Solte a proposta preenchida aqui</p>
                  <p className="text-[12.5px] text-muted-foreground mt-1">ou clique para selecionar · Excel (.xlsx) da proposta KL</p>
                </div>
                <Button size="sm" variant="outline" className="gap-1.5 mt-2"
                  onClick={e => { e.stopPropagation(); inputRef.current?.click(); }}>
                  <Upload className="h-3.5 w-3.5" />Selecionar arquivo
                </Button>
              </div>

              {/* Demo shortcut */}
              <div className="flex-shrink-0 border border-border rounded-[6px] px-5 py-4 flex items-center gap-4 bg-card">
                <div className="h-9 w-9 rounded-md bg-muted/40 flex items-center justify-center flex-shrink-0">
                  <FileText className="h-4.5 w-4.5 text-muted-foreground" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-semibold text-foreground">Sem arquivo? Carregue o exemplo NEXUS 710</p>
                  <p className="text-[11.5px] text-muted-foreground">Proposta 379 · BRASAL Incorporação · 115 itens (demonstração)</p>
                </div>
                <Button size="sm" variant="ghost" className="flex-shrink-0 gap-1.5 text-[12px]" onClick={e => { e.stopPropagation(); loadDemo(); }}>
                  Usar exemplo <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
              </div>
          )}

          {/* ── Error ─────────────────────────────────────────────────────── */}
          {stage === "error" && (
            <div className="border border-border border-dashed rounded-md flex flex-col items-center gap-4 py-14 px-8 bg-card">
              <div className="h-12 w-12 rounded-full border border-border flex items-center justify-center text-destructive bg-muted/20">
                <XCircle className="h-6 w-6" />
              </div>
              <div className="text-center">
                <p className="text-[15px] font-semibold text-foreground">Não foi possível importar</p>
                <p className="text-[12.5px] text-muted-foreground mt-2 max-w-[500px]">{errMsg}</p>
              </div>
              {fileMeta && (
                <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
                  <FileText className="h-4 w-4" />
                  <b>{fileMeta.name}</b>
                  {fileMeta.size && <span>{fmtBytes(fileMeta.size)}</span>}
                </div>
              )}
              <Button size="sm" variant="outline" onClick={reset} className="gap-1.5">
                <FileText className="h-3.5 w-3.5" />Tentar outro arquivo
              </Button>
            </div>
          )}

          {/* ── Reading (pipeline) ────────────────────────────────────────── */}
          {stage === "reading" && (
            <div className="border border-border/50 rounded-lg bg-card overflow-hidden">
              {fileMeta && (
                <div className="flex items-center gap-2.5 px-5 py-3 border-b border-border/30 bg-muted/20">
                  <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <b className="text-[12.5px]">{fileMeta.name}</b>
                  {fileMeta.size && <span className="text-[11.5px] text-muted-foreground">{fmtBytes(fileMeta.size)}</span>}
                </div>
              )}
              <div className="px-5 py-4">
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground mb-2">Processando proposta…</p>
                {pipeline.map((p, i) => <PStep key={i} step={p} idx={i} current={step} />)}
              </div>
            </div>
          )}

          {/* ── Preview ───────────────────────────────────────────────────── */}
          {stage === "preview" && o && result && (
            <div className="flex flex-col gap-4">
              {/* Success banner */}
              <div className="flex items-center gap-3 border border-border bg-card rounded-md px-4 py-3">
                <CheckCircle2 className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                <p className="text-[13px] text-foreground">
                  <b>Leitura concluída.</b>{" "}
                  {o.totalItens} itens identificados · {o.totalSubitens} componentes extraídos ·{" "}
                  {result.quadros.filter(q => q.detalhado).length} quadros detalhados.
                </p>
              </div>

              {/* Obra meta */}
              <div className="grid grid-cols-4 gap-3">
                {[
                  { label: "Proposta", value: o.proposta },
                  { label: "Cliente",  value: o.cliente },
                  { label: "Obra",     value: o.obra },
                  { label: "Valor",    value: o.valorTotal },
                ].map((k, i) => (
                  <div key={i} className="border border-border/50 rounded-lg px-4 py-3 bg-card">
                    <p className="text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground">{k.label}</p>
                    <p className="text-[14px] font-semibold text-foreground mt-1 truncate" title={k.value}>{k.value || "—"}</p>
                  </div>
                ))}
              </div>

              {/* KPIs */}
              <div className="flex items-stretch gap-0 border border-border/50 rounded-lg bg-card overflow-hidden">
                {[
                  { label: "Itens da proposta", value: o.totalItens },
                  { label: "Quadros detalhados", value: result.quadros.filter(q => q.detalhado).length },
                  { label: "Componentes", value: o.totalSubitens },
                ].map((k, i) => (
                  <div key={i} className="flex-1 px-5 py-3 border-l border-border/30 first:border-l-0">
                    <p className="text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground">{k.label}</p>
                    <p className="font-mono text-[22px] font-semibold text-foreground mt-0.5 tabular-nums">{k.value}</p>
                  </div>
                ))}
              </div>

              {/* Preview table */}
              <div className="border border-border/50 rounded-lg bg-card overflow-hidden">
                <div className="grid items-center gap-3 px-4 h-9 border-b border-border/30 bg-muted/20 text-[10px] font-semibold uppercase tracking-[0.04em] text-muted-foreground"
                  style={{ gridTemplateColumns: "60px 1fr 60px 100px 110px" }}>
                  <span>Item</span><span>Quadro / Descrição</span><span className="text-right">Qtd</span>
                  <span className="text-right">Componentes</span><span className="text-right">Valor</span>
                </div>

                {sample.map(q => (
                  <div key={q.id} className="grid items-center gap-3 px-4 py-2.5 border-b border-border/10 last:border-b-0 hover:bg-accent/5"
                    style={{ gridTemplateColumns: "60px 1fr 60px 100px 110px" }}>
                    <span className="font-mono text-[11px] text-muted-foreground">{q.id}</span>
                    <span className="text-[12.5px] font-medium text-foreground truncate">{q.codigo}</span>
                    <span className="font-mono text-[12px] text-right text-muted-foreground">{q.qtd}</span>
                    <span className="font-mono text-[12px] text-right font-semibold text-foreground">{q.materiais.length}</span>
                    <span className="font-mono text-[12px] text-right text-muted-foreground">
                      {q.valorTotal != null ? fmtBRL(q.valorTotal) : "—"}
                    </span>
                  </div>
                ))}

                {result.quadros.length > sample.length && (
                  <div className="px-4 py-3 text-center text-[12px] text-muted-foreground border-t border-border/10">
                    + {result.quadros.length - sample.length} itens restantes
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-3 pt-1">
                <Button variant="ghost" size="sm" onClick={reset} className="gap-1.5">
                  Descartar
                </Button>
                <div className="flex-1" />
                <p className="text-[11.5px] text-muted-foreground">
                  Ao confirmar, a obra <b>{o.obra}</b> será carregada no sistema.
                </p>
                <Button size="sm" onClick={confirmImport} className="gap-1.5 bg-primary hover:bg-primary/90">
                  <Check className="h-3.5 w-3.5" />
                  Importar {o.totalItens} itens para a obra
                </Button>
              </div>
            </div>
          )}
      </div>
    </div>
  );
}
