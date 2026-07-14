import { useState, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { LifeBuoy, ChevronDown, Send, CheckCircle2, Mail, ShieldCheck, Clock, MessageSquare } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { LEGAL } from "@/config/legal";
import { LegalShell, LegalHeroBadge, LegalSectionHeader, LegalDivider } from "@/components/legal/LegalShell";

const SUPPORT_EMAIL = LEGAL.supportEmail;

const SECTIONS = [
  { id: "faq", title: "Perguntas frequentes" },
  { id: "chamado", title: "Abrir chamado" },
];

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
        Dentro do portal do cliente há uma área de <strong className="text-foreground">Tickets</strong> com
        acompanhamento em tempo real — é o canal mais rápido para assuntos de projeto. Esta página aqui é
        voltada a problemas de acesso e dúvidas gerais.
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

const fade = {
  hidden: { opacity: 0, y: 12 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: "easeOut", delay: i * 0.06 },
  }),
};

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
    <LegalShell active="support" sections={SECTIONS}>
      {/* Hero */}
      <motion.div initial="hidden" animate="show" custom={0} variants={fade} className="mb-14">
        <LegalHeroBadge icon={LifeBuoy}>Central de Suporte</LegalHeroBadge>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground leading-tight mb-4">
          Como podemos<br className="hidden sm:block" /> ajudar você?
        </h1>
        <p className="text-[15px] text-muted-foreground leading-relaxed max-w-xl">
          Problemas de acesso, erros na plataforma ou dúvidas gerais: confira as perguntas frequentes
          e, se necessário, envie um chamado. Nossa equipe responde em até 1 dia útil.
        </p>
        <div className="flex flex-wrap items-center gap-4 mt-6 font-mono-data text-[11px] uppercase tracking-wide text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-primary" />
            Seg-sex, 8h-18h
          </span>
          <span className="w-1 h-1 rounded-full bg-primary/60" />
          <span className="flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5 text-primary" />
            {SUPPORT_EMAIL}
          </span>
        </div>
      </motion.div>

      {/* FAQ */}
      <motion.section id="faq" initial="hidden" animate="show" custom={1} variants={fade} className="mb-12 scroll-mt-24">
        <LegalSectionHeader index="01" title="Perguntas Frequentes" icon={MessageSquare} />
        <div className="border border-white/[0.08] rounded-lg divide-y divide-white/[0.05] bg-white/[0.015] overflow-hidden">
          {FAQ.map((item, idx) => {
            const open = openIdx === idx;
            return (
              <div key={idx}>
                <button
                  type="button"
                  onClick={() => setOpenIdx(open ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-white/[0.03] transition-colors"
                  aria-expanded={open}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="font-mono-data text-[11px] text-primary tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="text-sm font-medium text-foreground">{item.q}</span>
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-muted-foreground transition-transform shrink-0 ${open ? "rotate-180" : ""}`}
                  />
                </button>
                {open && (
                  <div className="px-5 pb-4 pl-[52px] text-sm text-muted-foreground leading-relaxed">{item.a}</div>
                )}
              </div>
            );
          })}
        </div>
      </motion.section>

      <LegalDivider />

      {/* Form */}
      <motion.section id="chamado" initial="hidden" animate="show" custom={2} variants={fade} className="scroll-mt-24">
        <LegalSectionHeader index="02" title="Abrir Chamado" icon={Send} />
        {sent ? (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-4 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-500 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-foreground">Chamado preparado</p>
              <p className="text-muted-foreground mt-1">
                Seu cliente de e-mail foi aberto com os dados preenchidos. Se não abriu automaticamente,{" "}
                <a href={mailtoHref} className="text-primary hover:underline">
                  clique aqui
                </a>{" "}
                ou escreva para <span className="font-mono-data">{SUPPORT_EMAIL}</span>.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 max-w-2xl">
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
                    className="px-2.5 py-1 text-[11px] font-medium rounded-full border border-white/[0.12] text-muted-foreground hover:text-primary hover:border-primary/50 transition-colors"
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
              <p className="font-mono-data text-[11px] text-muted-foreground tabular-nums">{message.length}/2000</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button type="submit" className="gap-2">
                <Send className="h-4 w-4" />
                Enviar chamado
              </Button>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <Mail className="h-4 w-4" />
                {SUPPORT_EMAIL}
              </a>
            </div>
          </form>
        )}

        {/* Atalho LGPD */}
        <div className="mt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-white/[0.02] border border-white/[0.08] rounded-lg">
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-4 w-4 text-primary mt-0.5 shrink-0" />
            <p className="text-[13px] text-muted-foreground">
              Assuntos sobre <span className="text-foreground font-medium">dados pessoais</span> (acesso,
              correção, exclusão) têm canal próprio com o DPO.
            </p>
          </div>
          <Link
            to="/direitos-lgpd"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 border border-white/[0.12] bg-white/[0.02] hover:border-primary hover:text-primary text-[13px] font-semibold rounded-md transition-colors whitespace-nowrap"
          >
            Seus Direitos LGPD
          </Link>
        </div>
      </motion.section>
    </LegalShell>
  );
}
