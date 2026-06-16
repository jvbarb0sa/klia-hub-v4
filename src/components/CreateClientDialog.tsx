import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useAddClient } from '@/hooks/useSupabaseMutations';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, ArrowRight, Building2, Check, Mail, Phone, Loader2, User } from 'lucide-react';

/* ── Masks ── */
function maskCNPJ(v: string) {
  return v.replace(/\D/g, '').slice(0, 14)
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

function maskPhone(v: string) {
  return v.replace(/\D/g, '').slice(0, 11)
    .replace(/^(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d)/, '$1-$2');
}

/* ── Step indicator ── */
function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-2">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`h-1.5 rounded-full transition-all duration-300 ease-out ${
            i === current ? 'w-8 bg-primary' : i < current ? 'w-3 bg-primary/40' : 'w-3 bg-muted'
          }`}
        />
      ))}
    </div>
  );
}

/* ── Valid icon ── */
function ValidIcon({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className="absolute right-3 top-1/2 -translate-y-1/2">
      <Check className="h-4 w-4 text-primary" />
    </div>
  );
}

/* ── Schema ── */
const clientSchema = z.object({
  company: z.string().trim().min(2, 'Empresa deve ter pelo menos 2 caracteres').max(120),
  cnpj: z.string().optional().default(''),
  name: z.string().trim().min(2, 'Nome deve ter pelo menos 2 caracteres').max(100),
  email: z.string().trim().email('Email inválido').max(255),
  phone: z.string().optional().default(''),
});

type ClientFormValues = z.infer<typeof clientSchema>;

interface CreateClientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (clientId: string) => void;
}

export function CreateClientDialog({ open, onOpenChange, onCreated }: CreateClientDialogProps) {
  const { toast } = useToast();
  const addClientMutation = useAddClient();
  const [step, setStep] = useState(0);
  const [animDir, setAnimDir] = useState<'next' | 'prev'>('next');
  const [animating, setAnimating] = useState(false);
  const [success, setSuccess] = useState(false);

  const form = useForm<ClientFormValues>({
    resolver: zodResolver(clientSchema),
    defaultValues: { company: '', cnpj: '', name: '', email: '', phone: '' },
    mode: 'onChange',
  });

  const { watch, trigger } = form;
  const company = watch('company');
  const cnpj = watch('cnpj');
  const name = watch('name');
  const email = watch('email');
  const phone = watch('phone');

  const reset = () => {
    setStep(0);
    setSuccess(false);
    form.reset();
  };

  const handleOpenChange = (v: boolean) => {
    if (!v) reset();
    onOpenChange(v);
  };

  const transition = (newStep: number, dir: 'next' | 'prev') => {
    if (animating) return;
    setAnimDir(dir);
    setAnimating(true);
    setTimeout(() => {
      setStep(newStep);
      requestAnimationFrame(() => setAnimating(false));
    }, 200);
  };

  const step0Valid = (company ?? '').trim().length >= 2;
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email ?? '');
  const step1Valid = (name ?? '').trim().length >= 2 && emailValid;

  const handleNext = async () => {
    if (step === 0) {
      const valid = await trigger(['company', 'cnpj']);
      if (valid) transition(1, 'next');
    } else if (step === 1) {
      const valid = await trigger(['name', 'email', 'phone']);
      if (valid) transition(2, 'next');
    }
  };

  const handleConfirm = () => {
    const values = form.getValues();
    addClientMutation.mutate(
      {
        name: values.name.trim(),
        company: values.company.trim(),
        cnpj: (values.cnpj ?? '').replace(/\D/g, '').length === 14 ? values.cnpj : undefined,
        email: values.email.trim(),
        phone: (values.phone ?? '').replace(/\D/g, '').length >= 10 ? values.phone : undefined,
      },
      {
        onSuccess: (result) => {
          setSuccess(true);
          toast({ title: 'Empresa criada', description: `"${values.company}" foi adicionada com sucesso.` });
          setTimeout(() => {
            handleOpenChange(false);
            onCreated?.(result.id);
          }, 1800);
        },
        onError: () => {
          toast({ title: 'Erro ao criar empresa', description: 'Tente novamente.', variant: 'destructive' });
        },
      },
    );
  };

  const contentClass = `transition-all duration-300 ease-out ${
    animating
      ? animDir === 'next' ? 'opacity-0 translate-x-6' : 'opacity-0 -translate-x-6'
      : 'opacity-100 translate-x-0'
  }`;

  const stepTitles = ['Identidade', 'Contato', 'Confirmação'];
  const stepDescs = ['Dados básicos da empresa.', 'Quem será o contato principal?', 'Revise e confirme os dados.'];

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg p-0 gap-0 overflow-hidden">
        {/* Progress bar */}
        <div className="px-8 pt-8 pb-2 flex flex-col items-center gap-4">
          <StepIndicator current={step} total={3} />
          <p className="text-xs text-muted-foreground tracking-wide uppercase font-medium">
            Passo {step + 1} de 3 · {stepTitles[step]}
          </p>
        </div>

        {/* Content */}
        <div className={`px-8 pb-4 ${contentClass}`}>
          <div className="mb-6">
            <h2 className="font-display text-xl font-semibold text-foreground tracking-tight">
              {success ? 'Empresa Criada!' : stepTitles[step]}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {success ? `${company} foi adicionada ao sistema.` : stepDescs[step]}
            </p>
          </div>

          <Form {...form}>
            {!success && step === 0 && (
              <div className="space-y-4">
                <FormField control={form.control} name="company" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Empresa *</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input placeholder="Ex: Almeida Incorporações" autoFocus {...field} />
                        <ValidIcon show={(field.value ?? '').trim().length >= 2} />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="cnpj" render={({ field }) => (
                  <FormItem>
                    <FormLabel>CNPJ</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          placeholder="00.000.000/0000-00"
                          maxLength={18}
                          {...field}
                          onChange={(e) => field.onChange(maskCNPJ(e.target.value))}
                        />
                        <ValidIcon show={(field.value ?? '').replace(/\D/g, '').length === 14} />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
            )}

            {!success && step === 1 && (
              <div className="space-y-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome do contato *</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input placeholder="Ex: Ricardo Almeida" autoFocus {...field} />
                        <ValidIcon show={(field.value ?? '').trim().length >= 2} />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email *</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input type="email" placeholder="email@empresa.com" {...field} />
                        <ValidIcon show={emailValid} />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="phone" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Telefone</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          placeholder="(11) 99999-9999"
                          maxLength={15}
                          {...field}
                          onChange={(e) => field.onChange(maskPhone(e.target.value))}
                        />
                        <ValidIcon show={(field.value ?? '').replace(/\D/g, '').length >= 10} />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
            )}

            {!success && step === 2 && (
              <div className="space-y-3">
                {[
                  { icon: <Building2 className="h-4 w-4 text-primary" />, label: 'Empresa', value: company },
                  ...(cnpj ? [{ icon: <Building2 className="h-4 w-4 text-muted-foreground" />, label: 'CNPJ', value: cnpj }] : []),
                  { icon: <User className="h-4 w-4 text-primary" />, label: 'Contato', value: name },
                  { icon: <Mail className="h-4 w-4 text-primary" />, label: 'Email', value: email },
                  ...(phone ? [{ icon: <Phone className="h-4 w-4 text-muted-foreground" />, label: 'Telefone', value: phone }] : []),
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/30">
                    <div className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">{item.label}</p>
                      <p className="text-sm font-medium text-foreground truncate">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Form>
        </div>

        {/* Footer */}
        {!success && (
          <div className="px-8 pb-8 flex items-center gap-3">
            {step > 0 && (
              <Button variant="outline" size="sm" onClick={() => transition(step - 1, 'prev')} className="gap-1.5" disabled={animating}>
                <ArrowLeft className="h-4 w-4" /> Voltar
              </Button>
            )}
            <div className="flex-1" />
            {step < 2 ? (
              <Button onClick={handleNext} size="sm" className="gap-1.5" disabled={animating || (step === 0 ? !step0Valid : !step1Valid)}>
                Próximo <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={handleConfirm} size="sm" className="gap-1.5" disabled={addClientMutation.isPending}>
                {addClientMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                {addClientMutation.isPending ? 'Criando...' : 'Criar Empresa'}
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
