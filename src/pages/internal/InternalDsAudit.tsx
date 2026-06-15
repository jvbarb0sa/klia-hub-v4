import { useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCheck,
  ChevronDown,
  Clock,
  FolderOpen,
  Plus,
  Search,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

/**
 * Internal DS Audit
 * Real samples of Buttons, Inputs, Tables and Dialogs using only existing
 * tokens from KL_CONTROL_DESIGN_SYSTEM_v3_ENTERPRISE.md.
 * Route: /internal/ds-audit
 */
export default function InternalDsAudit() {
  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden">
      <div className="flex-1 overflow-y-auto min-h-0 px-6 py-6 space-y-8 max-w-[1280px]">
        <header className="space-y-1">
          <h1 className="page-title">Auditoria do Design System</h1>
        <p className="page-subtitle">
          Amostras canônicas para comparar contra qualquer tela do produto. Tokens, componentes e estados.
        </p>
      </header>

      <ButtonsSection />
      <InputsSection />
      <TableSection />
      <DialogsSection />
      <StatusSection />
      <TokensSection />
      </div>
    </div>
  );
}

/* ───────────── Section primitive ───────────── */

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="panel p-5 space-y-4">
      <header className="space-y-1">
        <h2 className="text-[14px] font-semibold text-foreground">{title}</h2>
        {description ? (
          <p className="text-[12px] text-muted-foreground">{description}</p>
        ) : null}
      </header>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[160px_1fr] gap-4 items-start py-3 border-t border-border/60 first:border-t-0">
      <span className="section-label pt-1.5">{label}</span>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

/* ───────────── Buttons ───────────── */

function ButtonsSection() {
  return (
    <Section
      id="buttons"
      title="Botões"
      description="Hierarquia: 1 primário por tela. Demais em outline/ghost. Radius 6px, focus ring-ring/50."
    >
      <Row label="Variantes">
        <Button>Lançar custo</Button>
        <Button variant="outline">Editar</Button>
        <Button variant="secondary">Filtrar</Button>
        <Button variant="ghost">Cancelar</Button>
        <Button variant="destructive">
          <Trash2 /> Excluir
        </Button>
        <Button variant="link">Ver histórico</Button>
      </Row>
      <Row label="Tamanhos">
        <Button size="sm">Salvar</Button>
        <Button>Salvar</Button>
        <Button size="lg">Salvar</Button>
        <Button size="icon" aria-label="Adicionar">
          <Plus />
        </Button>
      </Row>
      <Row label="Estados">
        <Button>Padrão</Button>
        <Button disabled>Desabilitado</Button>
        <Button disabled>
          <Clock /> Salvando…
        </Button>
      </Row>
    </Section>
  );
}

/* ───────────── Inputs ───────────── */

function InputsSection() {
  const [valueCents, setValueCents] = useState(123456);
  const display = (valueCents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  return (
    <Section
      id="inputs"
      title="Inputs"
      description="Inputs monetários em centavos. Labels visíveis. Erros em text-destructive."
    >
      <Row label="Texto">
        <div className="space-y-1.5 w-full max-w-sm">
          <label htmlFor="ds-name" className="text-[12px] font-medium text-foreground">
            Nome do projeto
          </label>
          <Input id="ds-name" placeholder="Ex.: Subestação Cliente X" />
        </div>
      </Row>
      <Row label="Busca">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Buscar projeto" />
        </div>
      </Row>
      <Row label="Monetário (centavos)">
        <div className="space-y-1.5 w-full max-w-sm">
          <label htmlFor="ds-money" className="text-[12px] font-medium text-foreground">
            Valor do custo
          </label>
          <Input
            id="ds-money"
            inputMode="numeric"
            value={display}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "");
              setValueCents(Number(digits || 0));
            }}
            className="font-mono-data tabular-nums text-right"
          />
          <p className="text-[11px] text-muted-foreground tabular-nums">
            estado: {valueCents} centavos
          </p>
        </div>
      </Row>
      <Row label="Erro">
        <div className="space-y-1.5 w-full max-w-sm">
          <label htmlFor="ds-err" className="text-[12px] font-medium text-foreground">
            E-mail
          </label>
          <Input id="ds-err" defaultValue="invalid@" aria-invalid />
          <p className="text-[12px] text-destructive flex items-center gap-1">
            <AlertCircle className="size-3.5" /> Informe um e-mail válido.
          </p>
        </div>
      </Row>
      <Row label="Textarea">
        <Textarea
          className="max-w-lg"
          placeholder="Justificativa da rejeição (mín. 10 caracteres)"
        />
      </Row>
      <Row label="Desabilitado">
        <Input className="max-w-sm" disabled defaultValue="Somente leitura" />
      </Row>
    </Section>
  );
}

/* ───────────── Table ───────────── */

const sampleRows = [
  { id: "001", projeto: "Subestação A", cliente: "Cliente X", valor: 124500, status: "Em andamento" },
  { id: "002", projeto: "Linha 138kV", cliente: "Cliente Y", valor: 89000, status: "Em risco" },
  { id: "003", projeto: "QGBT Indústria", cliente: "Cliente Z", valor: 32000, status: "Pausado" },
  { id: "004", projeto: "Cabine Primária", cliente: "Cliente W", valor: 215000, status: "Concluído" },
];

const statusToken: Record<string, string> = {
  "Em andamento": "text-status-active",
  "Em risco": "text-status-risk",
  Pausado: "text-muted-foreground",
  Concluído: "text-status-success",
};

function TableSection() {
  return (
    <Section
      id="table"
      title="Tabela"
      description="Header bg-secondary 11px uppercase. Linhas 13px. Colunas numéricas tabular-nums à direita."
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[80px]">ID</TableHead>
            <TableHead>
              <button className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
                Projeto <ChevronDown className="size-3" />
              </button>
            </TableHead>
            <TableHead>Cliente</TableHead>
            <TableHead className="text-right">Valor</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sampleRows.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="font-mono-data tabular-nums text-muted-foreground">
                {r.id}
              </TableCell>
              <TableCell className="font-medium text-foreground">{r.projeto}</TableCell>
              <TableCell className="text-muted-foreground">{r.cliente}</TableCell>
              <TableCell className="text-right font-mono-data tabular-nums">
                {r.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </TableCell>
              <TableCell>
                <span
                  className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${statusToken[r.status]}`}
                >
                  <span className="size-1.5 rounded-[6px] bg-current" />
                  {r.status}
                </span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Section>
  );
}

/* ───────────── Dialogs ───────────── */

function DialogsSection() {
  const [confirmName, setConfirmName] = useState("");
  const projectName = "Subestação A";
  const canDelete = confirmName === projectName;

  return (
    <Section
      id="dialogs"
      title="Dialogs"
      description="Sempre Dialog (nunca Drawer). Destrutivo exige digitação exata do nome."
    >
      <Row label="Padrão">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline">Abrir dialog</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Novo lançamento de custo</DialogTitle>
              <DialogDescription>
                Custos só podem ser lançados pelo Painel Financeiro.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-foreground">Descrição</label>
                <Input placeholder="Ex.: Materiais elétricos" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-foreground">Valor</label>
                <Input
                  defaultValue="R$ 0,00"
                  className="font-mono-data tabular-nums text-right"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost">Cancelar</Button>
              <Button>Lançar custo</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Row>

      <Row label="Destrutivo">
        <Dialog
          onOpenChange={(open) => {
            if (!open) setConfirmName("");
          }}
        >
          <DialogTrigger asChild>
            <Button variant="destructive">
              <Trash2 /> Excluir projeto
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Excluir {projectName}</DialogTitle>
              <DialogDescription>
                Esta ação não pode ser desfeita. Digite{" "}
                <span className="font-mono-data text-foreground">{projectName}</span> para confirmar.
              </DialogDescription>
            </DialogHeader>
            <Input
              value={confirmName}
              onChange={(e) => setConfirmName(e.target.value)}
              placeholder={projectName}
            />
            <DialogFooter>
              <Button variant="ghost">Cancelar</Button>
              <Button variant="destructive" disabled={!canDelete}>
                Excluir definitivamente
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Row>
    </Section>
  );
}

/* ───────────── Status & Empty ───────────── */

function StatusSection() {
  return (
    <Section
      id="status"
      title="Status & Empty"
      description="Status em PT humano com tokens semânticos. Empty state factual com ícone lucide."
    >
      <Row label="Badges">
        {(
          [
            { label: "Em andamento", text: "text-status-active", dot: "bg-status-active" },
            { label: "Esfriando", text: "text-status-cooling", dot: "bg-status-cooling" },
            { label: "Em risco", text: "text-status-risk", dot: "bg-status-risk" },
            { label: "Pausado", text: "text-muted-foreground", dot: "bg-muted-foreground" },
            { label: "Concluído", text: "text-status-success", dot: "bg-status-success" },
            { label: "Atrasado", text: "text-destructive", dot: "bg-destructive" },
          ] as const
        ).map((s) => (
          <span
            key={s.label}
            className={`inline-flex items-center gap-1.5 px-2 h-6 rounded-[6px] text-[11px] font-medium border border-border bg-card ${s.text}`}
          >
            <span className={`size-1.5 rounded-[6px] ${s.dot}`} />
            {s.label}
          </span>
        ))}
      </Row>
      <Row label="Mensagem (chat)">
        <div className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums">
          14:32 <Check className="size-3" /> enviada
        </div>
        <div className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums">
          14:32 <CheckCheck className="size-3" /> entregue
        </div>
        <div className="inline-flex items-center gap-1.5 text-[11px] text-primary tabular-nums">
          14:32 <CheckCheck className="size-3" /> lida
        </div>
        <div className="inline-flex items-center gap-1.5 text-[11px] text-destructive">
          <AlertCircle className="size-3" /> falhou
        </div>
      </Row>
      <Row label="Empty state">
        <div className="w-full max-w-md border border-border rounded-[6px] p-6 flex flex-col items-center text-center gap-2">
          <FolderOpen className="size-6 text-muted-foreground" />
          <p className="text-[13px] font-medium text-foreground">Nenhum projeto cadastrado</p>
          <p className="text-[12px] text-muted-foreground">
            Projetos aparecem aqui após criação pelo administrador.
          </p>
          <Button size="sm" className="mt-2">
            <Plus /> Novo projeto
          </Button>
        </div>
      </Row>
    </Section>
  );
}

/* ───────────── Tokens visual reference ───────────── */

const tokenSwatches: Array<{ label: string; className: string; tokenName: string }> = [
  { label: "background", className: "bg-background border border-border", tokenName: "--background" },
  { label: "card", className: "bg-card border border-border", tokenName: "--card" },
  { label: "secondary", className: "bg-secondary border border-border", tokenName: "--secondary" },
  { label: "muted", className: "bg-muted border border-border", tokenName: "--muted" },
  { label: "accent", className: "bg-accent border border-border", tokenName: "--accent" },
  { label: "primary", className: "bg-primary", tokenName: "--primary" },
  { label: "destructive", className: "bg-destructive", tokenName: "--destructive" },
  { label: "border", className: "bg-border", tokenName: "--border" },
  { label: "foreground", className: "bg-foreground", tokenName: "--foreground" },
  { label: "muted-foreground", className: "bg-muted-foreground", tokenName: "--muted-foreground" },
];

function TokensSection() {
  return (
    <Section
      id="tokens"
      title="Tokens semânticos"
      description="Apenas tokens existentes do DS v3. Não inventar variáveis."
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {tokenSwatches.map((t) => (
          <div
            key={t.label}
            className="border border-border rounded-[6px] overflow-hidden bg-card"
          >
            <div className={`h-12 ${t.className}`} />
            <div className="p-2 space-y-0.5">
              <p className="text-[12px] font-medium text-foreground">{t.label}</p>
              <p className="text-[10.5px] text-muted-foreground font-mono-data">{t.tokenName}</p>
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}
