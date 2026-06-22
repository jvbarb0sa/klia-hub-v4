import { useState, useRef, useEffect, useCallback } from "react";
import {
  FileText, Upload, CheckCircle2, XCircle,
  ArrowRight, Check, Package, Layers, Hash,
  ChevronRight, AlertCircle, UploadCloud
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
      initial={{ opacity: 0, x: -5 }}
      animate={{ opacity: state === "wait" ? 0.3 : 1, x: 0 }}
      transition={{ duration: 0.2, delay: idx * 0.05 }}
      className={cn("flex items-start gap-3 py-3 border-b border-border/30 last:border-b-0")}
    >
      <div className={cn("flex-shrink-0 h-5 w-5 rounded-sm border flex items-center justify-center mt-0.5 transition-colors duration-300",
        state === "done" ? "bg-foreground border-foreground text-background" :
        state === "active" ? "border-foreground bg-accent/10 text-foreground" : "border-border bg-muted/50 text-muted-foreground")}>
        {state === "done" && <Check className="h-3.5 w-3.5" />}
        {state === "active" && <div className="h-1.5 w-1.5 rounded-sm bg-foreground animate-pulse" />}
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
      timersRef.current.push(setTimeout(() => setStep(i + 1), 400 * (i + 1))); 
    });
    timersRef.current.push(setTimeout(() => { onEnd?.(); }, 400 * (steps.length + 1) + 150));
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

  const stageVariants = {
    initial: { opacity: 0, y: 10, filter: "blur(2px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)" },
    exit: { opacity: 0, y: -10, filter: "blur(2px)" }
  };

  return (
    <div className="absolute inset-0 flex flex-col bg-background selection:bg-primary/20">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-6 py-5 border-b border-border bg-card/80 backdrop-blur-xl sticky top-0 z-20">
        <div className="flex items-center gap-2 mb-2">
          <div className="h-1.5 w-1.5 rounded-sm bg-primary" />
          <p className="font-mono text-[10px] tracking-widest font-semibold text-muted-foreground uppercase">
            Data Ingestion
          </p>
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Importar Proposta
        </h1>
        <p className="text-[13px] text-muted-foreground mt-1 max-w-2xl">
          Faça o upload da planilha orçamentária (.xlsx). O sistema extrai todos os itens e componentes automaticamente para a estrutura de compras.
        </p>
      </div>

      {/* ── Body ──────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto p-6 flex flex-col">
        <AnimatePresence mode="wait">
          
          {/* ── Idle ──────────────────────────────────────────────────────── */}
          {stage === "idle" && (
            <motion.div
              key="idle"
              variants={stageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.25 }}
              className="flex-1 flex flex-col gap-5 w-full max-w-3xl mx-auto min-h-full justify-center pb-20"
            >
              <input ref={inputRef} type="file" accept=".xlsx" className="hidden"
                onChange={e => handleFile(e.target.files?.[0])} />

              <div
                className={cn(
                  "border border-border bg-background rounded-lg flex flex-col items-center justify-center p-12 transition-all duration-200 cursor-pointer min-h-[340px]",
                  hover ? "border-foreground bg-accent/5" : "hover:border-foreground/50 hover:bg-accent/5"
                )}
                onDragOver={e => { e.preventDefault(); setHover(true); }}
                onDragLeave={() => setHover(false)}
                onDrop={e => { e.preventDefault(); setHover(false); handleFile(e.dataTransfer.files?.[0]); }}
                onClick={() => inputRef.current?.click()}
              >
                <div className={cn("h-14 w-14 rounded-md flex items-center justify-center mb-6 transition-colors duration-200",
                  hover ? "bg-foreground text-background" : "bg-muted text-muted-foreground")}>
                  <UploadCloud className="h-7 w-7" strokeWidth={1.5} />
                </div>
                <h3 className="text-[16px] font-semibold text-foreground mb-1">
                  Solte a planilha preenchida aqui
                </h3>
                <p className="text-[13px] text-muted-foreground text-center max-w-[280px]">
                  Arquivo Excel (.xlsx) contendo a planilha orçamentária no padrão KL.
                </p>
                <Button size="sm" variant={hover ? "default" : "outline"} className="mt-8 gap-2 rounded-sm pointer-events-none border-border">
                  <Upload className="h-4 w-4" /> Selecionar arquivo
                </Button>
              </div>

              {/* Demo shortcut */}
              <div 
                className="border border-border rounded-lg p-4 flex items-center gap-4 bg-background hover:bg-accent/5 transition-colors cursor-pointer group"
                onClick={() => loadDemo()}
              >
                <div className="h-10 w-10 rounded-md bg-muted flex items-center justify-center group-hover:bg-foreground/5 transition-colors">
                  <FileText className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors" strokeWidth={1.5} />
                </div>
                <div className="flex-1">
                  <p className="text-[13px] font-medium text-foreground transition-colors">Carregar proposta de exemplo</p>
                  <p className="text-[12px] text-muted-foreground">Proposta 379 · BRASAL Incorporação · 115 itens</p>
                </div>
                <div className="flex items-center text-[12px] font-medium text-muted-foreground group-hover:text-foreground transition-colors pr-2">
                  Testar fluxo <ChevronRight className="h-4 w-4 ml-1" />
                </div>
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
              transition={{ duration: 0.25 }}
              className="max-w-xl mx-auto w-full mt-12"
            >
              <div className="border border-destructive/30 bg-destructive/5 rounded-xl p-8 flex flex-col items-center text-center">
                <AlertCircle className="h-10 w-10 text-destructive mb-4" strokeWidth={1.5} />
                <h3 className="text-[16px] font-semibold text-foreground mb-2">Falha na importação</h3>
                <p className="text-[13px] text-muted-foreground max-w-sm mb-6">
                  {errMsg}
                </p>
                
                {fileMeta && (
                  <div className="flex items-center gap-2 text-[12px] text-muted-foreground bg-background px-3 py-2 rounded-md border border-border mb-6 w-full justify-center">
                    <FileText className="h-3.5 w-3.5" />
                    <span className="font-medium truncate max-w-[200px]">{fileMeta.name}</span>
                    {fileMeta.size && <span>({fmtBytes(fileMeta.size)})</span>}
                  </div>
                )}
                
                <Button size="sm" variant="outline" onClick={reset} className="rounded-sm gap-2">
                  <Upload className="h-4 w-4" /> Tentar outro arquivo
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
              transition={{ duration: 0.25 }}
              className="max-w-xl mx-auto w-full mt-12"
            >
              <div className="border border-border rounded-lg bg-background overflow-hidden">
                <div className="h-1 w-full bg-muted">
                  <motion.div
                    className="h-full bg-foreground"
                    initial={{ width: "0%" }}
                    animate={{ width: `${Math.min(100, Math.max(0, (step / pipeline.length) * 100))}%` }}
                    transition={{ duration: 0.4 }}
                  />
                </div>
                
                {fileMeta && (
                  <div className="px-5 py-4 border-b border-border bg-muted/10 flex items-center gap-3">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <div className="flex-1 flex justify-between items-center min-w-0">
                      <span className="text-[13px] font-medium text-foreground truncate mr-2">{fileMeta.name}</span>
                      {fileMeta.size && <span className="text-[12px] font-mono text-muted-foreground flex-shrink-0">{fmtBytes(fileMeta.size)}</span>}
                    </div>
                  </div>
                )}

                <div className="p-5">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-4">Processando</p>
                  <div className="space-y-0 relative pl-1">
                    <div className="absolute left-[13px] top-3 bottom-3 w-px bg-border z-0" />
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
              transition={{ duration: 0.25 }}
              className="flex flex-col gap-6 max-w-5xl mx-auto w-full pb-10"
            >
              <div className="flex items-center justify-between gap-4 border border-border bg-muted/10 rounded-lg px-5 py-4">
                <div className="flex items-center gap-3.5">
                  <CheckCircle2 className="h-5 w-5 text-foreground" />
                  <div>
                    <p className="text-[14px] font-bold text-foreground">Leitura concluída com sucesso</p>
                    <p className="text-[13px] text-muted-foreground mt-0.5">
                      Identificamos <strong className="text-foreground">{o.totalItens} itens</strong> e <strong className="text-foreground">{o.totalSubitens} componentes</strong> prontos para importação.
                    </p>
                  </div>
                </div>
                <Button onClick={confirmImport} className="gap-2 rounded-sm bg-foreground hover:bg-foreground/90 text-background border-0 h-9 px-5">
                  <Check className="h-4 w-4" />
                  Importar
                </Button>
              </div>

              {/* Obra meta grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: "Proposta", value: o.proposta },
                  { label: "Cliente",  value: o.cliente },
                  { label: "Obra",     value: o.obra },
                  { label: "Valor",    value: o.valorTotal },
                ].map((k, i) => (
                  <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05, duration: 0.2 }}
                    key={i}
                    className="border border-border bg-background rounded-lg px-5 py-4"
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">{k.label}</p>
                    <p className="text-[14px] font-medium text-foreground truncate" title={k.value}>{k.value || "—"}</p>
                  </motion.div>
                ))}
              </div>

              {/* Table section */}
              <div className="border border-border rounded-lg bg-background overflow-hidden flex flex-col">
                <div className="px-5 py-4 border-b border-border bg-muted/10 flex items-center justify-between">
                  <h3 className="text-[14px] font-semibold text-foreground">Visão geral dos itens</h3>
                  <div className="flex items-center gap-4 text-[12px]">
                    <span className="text-muted-foreground"><strong className="text-foreground">{result.quadros.filter(q => q.detalhado).length}</strong> quadros detalhados</span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <div className="min-w-[700px]">
                    <div className="grid grid-cols-[80px_1fr_80px_120px_120px] items-center gap-4 px-5 h-11 border-b border-border bg-background text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      <span>Cód.</span>
                      <span>Descrição / Quadro</span>
                      <span className="text-right">Qtd</span>
                      <span className="text-right">Materiais</span>
                      <span className="text-right">V. Total</span>
                    </div>

                    <div className="divide-y divide-border">
                      {sample.map((q, i) => (
                        <motion.div
                          initial={{ opacity: 0, x: -5 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.02 + 0.1, duration: 0.2 }}
                          key={q.id}
                          className="grid grid-cols-[80px_1fr_80px_120px_120px] items-center gap-4 px-5 py-3 hover:bg-accent/5 transition-colors"
                        >
                          <span className="font-mono text-[12px] font-medium text-muted-foreground">{q.id}</span>
                          <span className="text-[13px] font-medium text-foreground truncate">{q.codigo}</span>
                          <span className="font-mono text-[13px] text-right text-muted-foreground">{q.qtd}</span>
                          <div className="flex justify-end">
                            {q.materiais.length > 0 ? (
                              <span className="inline-flex items-center font-mono text-[11px] font-medium px-2 py-0.5 rounded-sm bg-muted text-foreground">
                                {q.materiais.length} mtr
                              </span>
                            ) : (
                              <span className="inline-flex items-center font-mono text-[11px] font-medium px-2 py-0.5 rounded-sm border border-border bg-background text-muted-foreground">
                                0
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-[13px] text-right font-medium text-foreground">
                            {q.valorTotal != null ? fmtBRL(q.valorTotal) : "—"}
                          </span>
                        </motion.div>
                      ))}
                    </div>

                    {result.quadros.length > sample.length && (
                      <div className="px-5 py-3 text-center text-[12px] font-medium text-muted-foreground border-t border-border bg-muted/10">
                        + {result.quadros.length - sample.length} itens adicionais ocultos na visualização
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-start gap-4">
                <Button variant="ghost" size="sm" onClick={reset} className="text-muted-foreground hover:text-foreground">
                  Descartar arquivo
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
