import { useState, useRef, useEffect, useCallback } from "react";
import {
  FileText, Upload, CheckCircle2, XCircle,
  ArrowRight, Check, Package, Layers, Hash
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { OBRA_META, QUADROS_NEXUS710, type Quadro, type Material } from "@/data/nexus710";
import { motion, AnimatePresence } from "framer-motion";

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
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: state === "wait" ? 0.4 : 1, y: 0 }}
      transition={{ duration: 0.3, delay: idx * 0.1 }}
      className={cn("flex items-start gap-3 py-3 border-b border-border/30 last:border-b-0")}
    >
      <div className={cn("flex-shrink-0 h-6 w-6 rounded-full border-2 flex items-center justify-center mt-px transition-all duration-300 relative bg-card z-10",
        state === "done" ? "bg-[hsl(158_48%_28%)] border-[hsl(158_48%_28%)] shadow-[0_0_10px_hsl(158_48%_28%/0.4)]" :
        state === "active" ? "border-primary shadow-[0_0_10px_hsla(var(--primary)/0.4)]" : "border-border/40")}>
        {state === "done" && <Check className="h-3.5 w-3.5 text-white stroke-[3]" />}
        {state === "active" && <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />}
      </div>
      <div>
        <p className={cn("text-[13px] font-medium transition-colors", state === "wait" ? "text-muted-foreground" : "text-foreground")}>{step.label}</p>
        <p className="text-[11.5px] text-muted-foreground mt-0.5">{step.detail}</p>
      </div>
    </motion.div>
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
      timersRef.current.push(setTimeout(() => setStep(i + 1), 500 * (i + 1))); // Tempo confortável para ver animação
    });
    timersRef.current.push(setTimeout(() => { onEnd?.(); }, 500 * (steps.length + 1) + 200));
  }

  const reset = () => {
    clearTimers();
    setStage("idle"); setStep(-1); setResult(null); setErrMsg(""); setFileMeta(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  // ── Demo loader ───────────────────────────────────────────────────────────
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

    const parseKL = (window as any).parseKLProposta;
    if (!parseKL) {
      setErrMsg("Parser de proposta não disponível neste ambiente. Use a opção 'Carregar exemplo' para ver o fluxo completo.");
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

  // Variantes para as transições de estágio (AnimatePresence)
  const stageVariants = {
    initial: { opacity: 0, y: 15, filter: "blur(4px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)" },
    exit: { opacity: 0, y: -15, filter: "blur(4px)" }
  };

  return (
    <div className="absolute inset-0 flex flex-col bg-background">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-5 md:px-7 pt-6 pb-5 border-b border-border/60 bg-card/50 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }}>
            <div className="flex items-center gap-2 mb-1.5">
              <div className="h-4 w-1 rounded-full bg-primary/80" />
              <p className="font-mono text-[10px] tracking-[0.06em] font-medium text-primary uppercase">
                Pipeline de entrada
              </p>
            </div>
            <h1 className="text-[18px] md:text-[20px] font-bold tracking-tight text-foreground">
              Importar Proposta
            </h1>
            <p className="text-[13px] text-muted-foreground mt-1 max-w-xl">
              Faça o upload da planilha orçamentária (.xlsx) para que o sistema extraia todos os itens e componentes automaticamente.
            </p>
          </motion.div>
        </div>
      </div>

      {/* ── Body ──────────────────────────────────────────────────────── */}
      <div className="flex-1 h-full w-full min-h-0 overflow-hidden flex flex-col relative">
        <div className="flex-1 h-full w-full overflow-y-auto overflow-x-hidden p-5 md:p-7 flex flex-col">
        <AnimatePresence mode="wait">
          
          {/* ── Idle ──────────────────────────────────────────────────────── */}
          {stage === "idle" && (
            <motion.div
              key="idle"
              variants={stageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.3 }}
              className="flex-1 flex flex-col gap-6 w-full max-w-4xl mx-auto min-h-full"
            >
              <input ref={inputRef} type="file" accept=".xlsx" className="hidden"
                onChange={e => handleFile(e.target.files?.[0])} />

              <motion.div
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                className={cn(
                  "flex-1 border-2 border-dashed rounded-xl flex flex-col items-center justify-center gap-4 p-8 cursor-pointer transition-all duration-300 relative overflow-hidden group min-h-[300px]",
                  hover ? "border-primary bg-primary/10 shadow-[0_0_30px_hsla(var(--primary)/0.15)]" : "border-border/80 bg-muted/40 hover:border-primary/50 hover:bg-muted/60"
                )}
                onDragOver={e => { e.preventDefault(); setHover(true); }}
                onDragLeave={() => setHover(false)}
                onDrop={e => { e.preventDefault(); setHover(false); handleFile(e.dataTransfer.files?.[0]); }}
                onClick={() => inputRef.current?.click()}
              >
                {/* Background glow when hovering */}
                <div className={cn(
                  "absolute inset-0 bg-gradient-to-b from-primary/10 to-transparent opacity-0 transition-opacity duration-500",
                  hover && "opacity-100"
                )} />

                <div className={cn("h-16 w-16 rounded-2xl border flex items-center justify-center transition-all duration-300 relative z-10 shadow-sm",
                  hover ? "text-primary border-primary/50 bg-background scale-110 shadow-md" : "text-muted-foreground border-border bg-card")}>
                  <FileText className="h-8 w-8" strokeWidth={1.5} />
                </div>
                <div className="text-center relative z-10">
                  <p className="text-[16px] font-semibold text-foreground group-hover:text-primary transition-colors">Solte a proposta preenchida aqui</p>
                  <p className="text-[13px] text-muted-foreground mt-1.5">ou clique para selecionar · Excel (.xlsx) da proposta KL</p>
                </div>
                <Button size="sm" variant={hover ? "default" : "outline"} className="gap-2 mt-4 relative z-10 rounded-full px-5 pointer-events-none">
                  <Upload className="h-4 w-4" />Selecionar arquivo
                </Button>
              </motion.div>

              {/* Demo shortcut */}
              <div className="flex-shrink-0 border border-border/60 rounded-xl px-5 py-4 flex items-center gap-4 bg-card/40 hover:bg-card/80 transition-colors group cursor-pointer"
                   onClick={() => loadDemo()}>
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 group-hover:bg-primary/20 transition-colors">
                  <FileText className="h-5 w-5 text-primary" strokeWidth={1.5} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-foreground group-hover:text-primary transition-colors">Sem arquivo? Carregue o exemplo NEXUS 710</p>
                  <p className="text-[12px] text-muted-foreground">Proposta 379 · BRASAL Incorporação · 115 itens (demonstração)</p>
                </div>
                <Button size="sm" variant="ghost" className="flex-shrink-0 gap-1.5 text-[12px] rounded-full group-hover:bg-primary/10 group-hover:text-primary transition-colors"
                  onClick={e => { e.stopPropagation(); loadDemo(); }}>
                  Usar exemplo <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </motion.div>
          )}

          {/* ── Error ─────────────────────────────────────────────────────── */}
          {stage === "error" && (
            <motion.div
              key="error"
              variants={stageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.3 }}
              className="max-w-xl mx-auto w-full mt-10"
            >
              <div className="border border-destructive/20 border-dashed rounded-xl flex flex-col items-center gap-5 py-16 px-8 bg-destructive/5 shadow-sm">
                <div className="h-14 w-14 rounded-full border border-destructive/20 flex items-center justify-center text-destructive bg-background shadow-sm">
                  <XCircle className="h-7 w-7" strokeWidth={1.5} />
                </div>
                <div className="text-center">
                  <p className="text-[16px] font-semibold text-foreground">Falha na importação</p>
                  <p className="text-[13px] text-muted-foreground mt-2 max-w-[400px] leading-relaxed">{errMsg}</p>
                </div>
                {fileMeta && (
                  <div className="flex items-center gap-2 text-[12px] text-muted-foreground bg-background px-3 py-1.5 rounded-md border border-border/50 shadow-sm mt-2">
                    <FileText className="h-3.5 w-3.5" />
                    <span className="font-medium truncate max-w-[200px]">{fileMeta.name}</span>
                    {fileMeta.size && <span>({fmtBytes(fileMeta.size)})</span>}
                  </div>
                )}
                <Button size="sm" variant="outline" onClick={reset} className="gap-2 mt-4 rounded-full px-5 hover:bg-destructive hover:text-destructive-foreground hover:border-destructive transition-colors">
                  <Upload className="h-4 w-4" />Tentar outro arquivo
                </Button>
              </div>
            </motion.div>
          )}

          {/* ── Reading (pipeline) ────────────────────────────────────────── */}
          {stage === "reading" && (
            <motion.div
              key="reading"
              variants={stageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.4 }}
              className="max-w-2xl mx-auto w-full mt-6"
            >
              <div className="border border-border/60 rounded-xl bg-card shadow-sm overflow-hidden relative">
                {/* Progress bar effect at top */}
                <div className="absolute top-0 left-0 right-0 h-[3px] bg-muted">
                   <motion.div
                     className="h-full bg-primary"
                     initial={{ width: "0%" }}
                     animate={{ width: `${Math.min(100, Math.max(0, (step / pipeline.length) * 100))}%` }}
                     transition={{ duration: 0.5 }}
                   />
                </div>

                {fileMeta && (
                  <div className="flex items-center gap-3 px-6 py-4 border-b border-border/40 bg-muted/20">
                    <div className="h-8 w-8 rounded-lg bg-background border border-border/50 flex items-center justify-center flex-shrink-0 shadow-sm">
                       <FileText className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-[13px] font-semibold text-foreground">{fileMeta.name}</p>
                      {fileMeta.size && <p className="text-[11.5px] text-muted-foreground">{fmtBytes(fileMeta.size)}</p>}
                    </div>
                  </div>
                )}
                <div className="px-6 py-6">
                  <div className="flex items-center gap-2.5 mb-5">
                    <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                    <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Processando estrutura</p>
                  </div>
                  <div className="space-y-0 relative pl-1">
                     {/* Connecting line */}
                     <div className="absolute left-[12px] top-4 bottom-4 w-px bg-border/50 z-0" />
                     {pipeline.map((p, i) => (
                       <PStep key={i} step={p} idx={i} current={step} />
                     ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ── Preview ───────────────────────────────────────────────────── */}
          {stage === "preview" && o && result && (
            <motion.div
              key="preview"
              variants={stageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.4 }}
              className="flex flex-col gap-6 max-w-5xl mx-auto w-full pb-10"
            >
              {/* Success banner */}
              <div className="flex items-center justify-between gap-4 border border-[hsl(158_48%_28%/0.3)] bg-[hsl(158_48%_28%/0.08)] rounded-xl px-5 py-4 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 bottom-0 w-64 bg-gradient-to-l from-[hsl(158_48%_28%/0.15)] to-transparent pointer-events-none" />
                <div className="flex items-center gap-3.5 relative z-10">
                  <div className="h-10 w-10 rounded-full bg-[hsl(158_48%_28%/0.15)] flex items-center justify-center">
                    <CheckCircle2 className="h-5 w-5 text-[hsl(158_48%_28%)]" />
                  </div>
                  <div>
                    <p className="text-[14px] font-semibold text-[hsl(158_48%_28%)] dark:text-[hsl(158_48%_40%)]">Leitura concluída com sucesso</p>
                    <p className="text-[12.5px] text-muted-foreground mt-0.5">
                      Pronto para importar <b>{o.totalItens} itens</b> e seus subcomponentes.
                    </p>
                  </div>
                </div>
              </div>

              {/* Obra meta */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: "Proposta", value: o.proposta, icon: FileText },
                  { label: "Cliente",  value: o.cliente, icon: Hash },
                  { label: "Obra",     value: o.obra, icon: Layers },
                  { label: "Valor",    value: o.valorTotal, icon: Package },
                ].map((k, i) => (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 + 0.1, duration: 0.3 }}
                    key={i}
                    className="relative overflow-hidden border border-border/50 rounded-xl px-5 py-4 bg-card shadow-sm hover:shadow-md transition-shadow group"
                  >
                    <k.icon className="absolute -right-3 -bottom-3 h-16 w-16 text-muted-foreground/5 group-hover:text-primary/5 transition-colors transform -rotate-12" />
                    <p className="text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground relative z-10">
                      {k.label}
                    </p>
                    <p className="text-[15px] font-semibold text-foreground mt-1.5 truncate relative z-10" title={k.value}>{k.value || "—"}</p>
                  </motion.div>
                ))}
              </div>

              {/* KPIs & Table wrapper for modern look */}
              <div className="border border-border/60 rounded-xl bg-card shadow-sm overflow-hidden flex flex-col">
                {/* KPIs Header row */}
                <div className="grid grid-cols-3 border-b border-border/50 bg-muted/10 divide-x divide-border/30">
                  {[
                    { label: "Itens da proposta", value: o.totalItens },
                    { label: "Quadros detalhados", value: result.quadros.filter(q => q.detalhado).length },
                    { label: "Total de Componentes", value: o.totalSubitens },
                  ].map((k, i) => (
                    <div key={i} className="px-6 py-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{k.label}</p>
                      <p className="font-mono text-[24px] font-bold text-foreground mt-1 tabular-nums">{k.value}</p>
                    </div>
                  ))}
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                  <div className="min-w-[600px]">
                    <div className="grid items-center gap-4 px-6 h-11 border-b border-border/40 bg-card text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
                      style={{ gridTemplateColumns: "70px 1fr 70px 100px 120px" }}>
                      <span>Cód.</span><span>Quadro / Descrição</span><span className="text-right">Qtd</span>
                      <span className="text-right">Materiais</span><span className="text-right">V. Total</span>
                    </div>

                    <div className="divide-y divide-border/20">
                      {sample.map((q, i) => (
                        <motion.div
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.03 + 0.2, duration: 0.2 }}
                          key={q.id}
                          className="grid items-center gap-4 px-6 py-3.5 hover:bg-accent/10 transition-colors"
                          style={{ gridTemplateColumns: "70px 1fr 70px 100px 120px" }}
                        >
                          <span className="font-mono text-[12px] font-medium text-muted-foreground bg-muted/40 px-2 py-0.5 rounded text-center">{q.id}</span>
                          <span className="text-[13px] font-medium text-foreground truncate">{q.codigo}</span>
                          <span className="font-mono text-[13px] text-right text-muted-foreground">{q.qtd}</span>
                          <div className="flex justify-end">
                            <span className={cn("font-mono text-[12px] font-semibold px-2 py-0.5 rounded-full border",
                              q.materiais.length > 0 ? "bg-primary/10 text-primary border-primary/20" : "bg-muted text-muted-foreground border-border/50"
                            )}>
                              {q.materiais.length}
                            </span>
                          </div>
                          <span className="font-mono text-[13px] text-right font-medium text-foreground">
                            {q.valorTotal != null ? fmtBRL(q.valorTotal) : "—"}
                          </span>
                        </motion.div>
                      ))}
                    </div>

                    {result.quadros.length > sample.length && (
                      <div className="px-6 py-4 text-center text-[12.5px] font-medium text-muted-foreground bg-muted/10 border-t border-border/20 shadow-inner">
                        + {result.quadros.length - sample.length} itens não exibidos no resumo
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions Footer */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.3 }}
                className="flex items-center gap-4 pt-2"
              >
                <Button variant="ghost" size="sm" onClick={reset} className="px-4 text-muted-foreground hover:text-foreground">
                  Descartar arquivo
                </Button>
                <div className="flex-1" />
                <p className="text-[12px] text-muted-foreground hidden sm:block">
                  Confirme para carregar a obra <b className="text-foreground font-medium">{o.obra}</b> no sistema.
                </p>
                <Button onClick={confirmImport} className="gap-2 px-6 bg-primary hover:bg-primary/90 text-primary-foreground shadow-md hover:shadow-lg transition-all rounded-full h-10">
                  <Check className="h-4 w-4" strokeWidth={2.5} />
                  Importar {o.totalItens} itens
                </Button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
