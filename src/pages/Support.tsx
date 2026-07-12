import { useState, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, LifeBuoy, ChevronDown, Send, CheckCircle2, Mail, ShieldCheck, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { LEGAL } from "@/config/legal";

const SUPPORT_EMAIL = LEGAL.supportEmail;

const FAQ: { q: string; a: React.ReactNode }[] = [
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
    a: (
      <>
        Não. Volte para a{" "}
        <Link to="/login" className="text-primary hover:underline">tela de login</Link>{" "}
        e use "Recuperar acesso". O suporte só é necessário quando a conta está bloqueada ou suspensa.
      </>
    ),
  },
  {
    q: "Sou cliente e já consigo entrar. Onde abro chamados sobre a minha obra?",
    a: (
      <>
        Dentro do portal do cliente há uma área de <strong>Tickets</strong> com acompanhamento em tempo
        real — é o canal mais rápido para assuntos de projeto. Esta página aqui é voltada a problemas
        de acesso e dúvidas gerais.
      </>
    ),
  },
  {
    q: "Como solicito acesso, correção ou exclusão dos meus dados (LGPD)?",
    a: (
      <>
        Solicitações sobre dados pessoais são atendidas pelo nosso Encarregado (DPO). Acesse a página{" "}
        <Link to="/direitos-lgpd" className="text-primary hover:underline">Seus Direitos LGPD</Link>{" "}
        para exercer qualquer direito do Art. 18, ou escreva para{" "}
        <a href={`mailto:${LEGAL.dpoEmail}`} className="text-primary hover:underline">{LEGAL.dpoEmail}</a>.
        Respondemos em até 15 dias.
      </>
    ),
  },
  {
    q: "Encontrei um erro ou comportamento estranho na plataforma. O que faço?",
    a: "Abra um chamado descrevendo o que aconteceu: qual tela, qual ação, a mensagem exibida e, se possível, o horário. Quanto mais contexto, mais rápido conseguimos reproduzir e corrigir.",
  },
  {
    q: "Quanto tempo demora o retorno?",
    a: "Chamados de acesso são priorizados e respondidos em até 1 dia útil, no horário comercial (seg-sex, 8h-18h). Demais assuntos são respondidos em até 2 dias úteis.",
  },
];

const schema = z.object({
  email: z.string().trim().email({ message: "E-mail inválido" }).max(255),
  subject: z.string().trim().min(3, { message: "Descreva brevemente o assunto" }).max(120),
  message: z.string().trim().min(10, { message: "Descreva o problema com ao menos 10 caracteres" }).max(2000),
});

const SUBJECT_SUGGESTIONS = [
  "Acesso bloqueado",
  "Erro na plataforma",
  "Dúvida sobre uso",
  "Dados pessoais (LGPD)",
];

export default function Support() {
  const [params] = useSearchParams();
  const { toast } = useToast();
  const initialEmail = params.get("email") ?? "";
  const reason = params.get("reason");

  const [email, setEmail] = useState(initialEmail);
  const [subject, setSubject] = useState(reason === "suspended" ? `Acesso bloqueado - ${LEGAL.appName}` : "");
  const [message, setMessage] = useState("");
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [sent, setSent] = useState(false);

  const mailtoHref = useMemo(() => {
    const subj = encodeURIComponent(subject || `Suporte ${LEGAL.appName}`);
    const body = encodeURIComponent(
      `E-mail da conta: ${email || "(preencha aqui)"}\n\n${message || "(descreva o problema)"}\n\n---\nEnviado pela página de Suporte do ${LEGAL.appName}`,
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
            Como podemos ajudar?
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Problemas de acesso, erros na plataforma ou dúvidas gerais: confira as perguntas frequentes
            e, se necessário, envie um chamado. Nossa equipe responde em até 1 dia útil.
          </p>
          <div className="flex flex-wrap items-center gap-4 mt-5 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              Seg-sex, 8h-18h
            </span>
            <span className="flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5" />
              {SUPPORT_EMAIL}
            </span>
            <Link to="/direitos-lgpd" className="flex items-center gap-1.5 hover:text-foreground transition-colors">
              <ShieldCheck className="h-3.5 w-3.5" />
              Dados pessoais? Veja seus direitos LGPD
            </Link>
          </div>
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
                <div className="flex flex-wrap gap-2 pt-1">
                  {SUBJECT_SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSubject(s)}
                      className="px-2.5 py-1 text-[11px] font-medium rounded-full border border-border text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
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

        {/* Footer legal */}
        <div className="mt-14 pt-6 border-t border-border flex flex-wrap gap-4 text-xs text-muted-foreground">
          <Link to="/politica-de-privacidade" className="hover:text-foreground transition-colors">
            Política de Privacidade
          </Link>
          <Link to="/termos-de-uso" className="hover:text-foreground transition-colors">
            Termos de Uso
          </Link>
          <Link to="/direitos-lgpd" className="hover:text-foreground transition-colors">
            Seus Direitos LGPD
          </Link>
        </div>
      </main>
    </div>
  );
}
