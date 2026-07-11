import { useState, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, LifeBuoy, ChevronDown, Send, CheckCircle2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

const SUPPORT_EMAIL = "suporte@klengenharia.com.br";

const FAQ: { q: string; a: string }[] = [
  {
    q: "Por que minha conta foi bloqueada ou suspensa?",
    a: "Contas podem ser suspensas pelo administrador da KL Engenharia por inatividade prolongada, desligamento, revisão de acessos ou por segurança após tentativas suspeitas de login. Somente um administrador interno pode reativar o acesso.",
  },
  {
    q: "Como reativo meu acesso?",
    a: "Envie o formulário abaixo informando seu e-mail corporativo e uma breve descrição. Nossa equipe interna valida o vínculo e responde por e-mail em até 1 dia útil.",
  },
  {
    q: "Esqueci minha senha — preciso abrir um chamado?",
    a: "Não. Volte para a tela de login e use 'Recuperar acesso'. O suporte só é necessário quando a conta está bloqueada/suspensa.",
  },
  {
    q: "Quanto tempo demora o retorno?",
    a: "Chamados de acesso são priorizados e respondidos em até 1 dia útil, no horário comercial (seg-sex, 8h-18h).",
  },
];

const schema = z.object({
  email: z.string().trim().email({ message: "E-mail inválido" }).max(255),
  subject: z.string().trim().min(3, { message: "Descreva brevemente o assunto" }).max(120),
  message: z.string().trim().min(10, { message: "Descreva o problema com ao menos 10 caracteres" }).max(2000),
});

export default function Support() {
  const [params] = useSearchParams();
  const { toast } = useToast();
  const initialEmail = params.get("email") ?? "";
  const reason = params.get("reason");

  const [email, setEmail] = useState(initialEmail);
  const [subject, setSubject] = useState(reason === "suspended" ? "Acesso bloqueado - KL Control" : "");
  const [message, setMessage] = useState("");
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [sent, setSent] = useState(false);

  const mailtoHref = useMemo(() => {
    const subj = encodeURIComponent(subject || "Suporte KL Control");
    const body = encodeURIComponent(
      `E-mail da conta: ${email || "(preencha aqui)"}\n\n${message || "(descreva o problema)"}\n\n---\nEnviado pela página de Suporte do KL Control`,
    );
    return `mailto:${SUPPORT_EMAIL}?subject=${subj}&body=${body}`;
  }, [email, subject, message]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ email, subject, message });
    if (!parsed.success) {
      toast({
        variant: "destructive",
        title: "Verifique os campos",
        description: parsed.error.issues[0]?.message ?? "Dados inválidos",
      });
      return;
    }
    // Abre o cliente de e-mail padrão do usuário com os dados preenchidos.
    window.location.href = mailtoHref;
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="max-w-3xl mx-auto px-5 py-4 flex items-center justify-between">
          <Link
            to="/login"
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao login
          </Link>
          <div className="flex items-center gap-2 text-muted-foreground">
            <LifeBuoy className="h-4 w-4" />
            <span className="text-xs font-medium uppercase tracking-wider">Suporte</span>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-5 py-12">
        <div className="mb-10 pb-8 border-b border-border">
          <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-3">
            Central de Suporte
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-foreground mb-3">
            Precisa de ajuda com o seu acesso?
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Se sua conta está bloqueada ou suspensa, confira as perguntas frequentes e, se necessário,
            envie um chamado. Nossa equipe interna responde em até 1 dia útil.
          </p>
        </div>

        {/* FAQ */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">
            Perguntas frequentes
          </h2>
          <div className="border border-border rounded-[6px] divide-y divide-border">
            {FAQ.map((item, idx) => {
              const open = openIdx === idx;
              return (
                <div key={idx}>
                  <button
                    type="button"
                    onClick={() => setOpenIdx(open ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 px-4 py-3 text-left hover:bg-muted/40 transition-colors"
                    aria-expanded={open}
                  >
                    <span className="text-sm font-medium text-foreground">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
                    />
                  </button>
                  {open && (
                    <div className="px-4 pb-4 text-sm text-muted-foreground leading-relaxed">{item.a}</div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Form */}
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">
            Abrir chamado
          </h2>
          {sent ? (
            <div className="rounded-[6px] border border-emerald-500/40 bg-emerald-500/10 px-4 py-4 flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-500 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold text-foreground">Chamado preparado</p>
                <p className="text-muted-foreground mt-1">
                  Seu cliente de e-mail foi aberto com os dados preenchidos. Se não abriu automaticamente,{" "}
                  <a href={mailtoHref} className="text-primary hover:underline">
                    clique aqui
                  </a>{" "}
                  ou escreva para <span className="font-mono">{SUPPORT_EMAIL}</span>.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="support-email">E-mail da conta</Label>
                <Input
                  id="support-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@empresa.com"
                  autoComplete="email"
                  required
                  maxLength={255}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="support-subject">Assunto</Label>
                <Input
                  id="support-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Ex.: Acesso bloqueado"
                  required
                  maxLength={120}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="support-message">Descrição</Label>
                <Textarea
                  id="support-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Explique brevemente o que aconteceu (mensagem exibida, quando começou, etc.)"
                  rows={6}
                  required
                  maxLength={2000}
                />
                <p className="text-[11px] text-muted-foreground">{message.length}/2000</p>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button type="submit" className="gap-2">
                  <Send className="h-4 w-4" />
                  Enviar chamado
                </Button>
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                >
                  <Mail className="h-4 w-4" />
                  {SUPPORT_EMAIL}
                </a>
              </div>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}