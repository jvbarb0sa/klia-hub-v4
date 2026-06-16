import { useState } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, ArrowRight, Check, FileText, Loader2 } from 'lucide-react';
import klAiStar from '@/assets/kl-ai-star.webp';

interface KliaDocumentWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
}

const documentTypes = [
  { value: 'contrato', label: 'Contrato' },
  { value: 'laudo', label: 'Laudo técnico' },
  { value: 'procuracao', label: 'Procuração' },
  { value: 'relatorio', label: 'Relatório' },
  { value: 'termo', label: 'Termo de consentimento' },
  { value: 'outro', label: 'Outro' },
];

const toneOptions = [
  { value: 'formal', label: 'Formal' },
  { value: 'tecnico', label: 'Técnico' },
  { value: 'simples', label: 'Simples / Acessível' },
];

/* ── Step indicator ── */
function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-2">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`h-1.5 rounded-full transition-all duration-300 ease-out ${
            i === current
              ? 'w-8 bg-[#e8472a]'
              : i < current
              ? 'w-3 bg-[#e8472a]/40'
              : 'w-3 bg-muted'
          }`}
        />
      ))}
    </div>
  );
}

export function KliaDocumentWizard({ open, onOpenChange, projectId }: KliaDocumentWizardProps) {
  const { toast } = useToast();
  const [step, setStep] = useState(0);
  const [animDir, setAnimDir] = useState<'next' | 'prev'>('next');
  const [animating, setAnimating] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [success, setSuccess] = useState(false);

  // Step 0: Tipo e nome
  const [docType, setDocType] = useState('');
  const [docName, setDocName] = useState('');

  // Step 1: Contexto
  const [description, setDescription] = useState('');
  const [tone, setTone] = useState('formal');
  const [additionalInfo, setAdditionalInfo] = useState('');

  const reset = () => {
    setStep(0);
    setDocType('');
    setDocName('');
    setDescription('');
    setTone('formal');
    setAdditionalInfo('');
    setSuccess(false);
    setGenerating(false);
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

  const step0Valid = !!docType && docName.trim().length >= 2;
  const step1Valid = description.trim().length >= 10;

  const handleGenerate = async () => {
    setGenerating(true);
    // Simulate AI generation
    await new Promise((r) => setTimeout(r, 2500));
    setGenerating(false);
    setSuccess(true);
    toast({
      title: 'Documento gerado com sucesso!',
      description: `"${docName}" foi criado pelo KLia.`,
    });
    setTimeout(() => handleOpenChange(false), 2000);
  };

  const contentClass = `transition-all duration-300 ease-out ${
    animating
      ? animDir === 'next' ? 'opacity-0 translate-x-6' : 'opacity-0 -translate-x-6'
      : 'opacity-100 translate-x-0'
  }`;

  const stepTitles = ['Tipo do documento', 'Contexto e detalhes', 'Revisão'];
  const stepDescs = [
    'Escolha o tipo e dê um nome ao documento.',
    'Descreva o que o documento deve conter.',
    'Revise e gere o documento com IA.',
  ];

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg p-0 gap-0 overflow-hidden">
        {/* Header with KLia branding */}
        <div className="px-8 pt-6 pb-2 flex flex-col items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 rounded-lg flex items-center justify-center bg-white border border-border">
              <img src={klAiStar} alt="KLia" className="h-4 w-4" />
            </div>
            <span className="text-[14px] font-semibold text-foreground">KLia</span>
          </div>
          <StepIndicator current={step} total={3} />
          <p className="text-xs text-muted-foreground tracking-wide uppercase font-medium">
            Passo {step + 1} de 3 · {stepTitles[step]}
          </p>
        </div>

        {/* Content */}
        <div className={`px-8 pb-4 ${contentClass}`}>
          <div className="mb-6">
            <h2 className="font-display text-xl font-semibold text-foreground tracking-tight">
              {success ? 'Documento Criado!' : stepTitles[step]}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {success ? `"${docName}" foi gerado com inteligência artificial.` : stepDescs[step]}
            </p>
          </div>

          {/* Step 0: Tipo e nome */}
          {!success && step === 0 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-[13px] font-medium">Tipo do documento *</Label>
                <Select value={docType} onValueChange={setDocType}>
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="Selecione o tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    {documentTypes.map((t) => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-[13px] font-medium">Nome do documento *</Label>
                <Input
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  placeholder="Ex: Contrato de prestação de serviço"
                  autoFocus
                  className="h-10"
                />
              </div>
            </div>
          )}

          {/* Step 1: Contexto */}
          {!success && step === 1 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-[13px] font-medium">Descreva o documento *</Label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Descreva o conteúdo que o documento deve ter. Ex: Contrato para prestação de serviço de reforma residencial com cláusulas de prazo, valor e garantia..."
                  className="min-h-[100px] resize-none"
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[13px] font-medium">Tom de escrita</Label>
                <Select value={tone} onValueChange={setTone}>
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {toneOptions.map((t) => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-[13px] font-medium">Informações adicionais</Label>
                <Textarea
                  value={additionalInfo}
                  onChange={(e) => setAdditionalInfo(e.target.value)}
                  placeholder="Dados específicos como nomes, valores, datas, etc. (opcional)"
                  className="min-h-[80px] resize-none"
                />
              </div>
            </div>
          )}

          {/* Step 2: Revisão */}
          {!success && step === 2 && (
            <div className="space-y-4">
              <div className="rounded-[6px] border border-border bg-muted/30 p-4 space-y-3">
                <SummaryRow label="Tipo" value={documentTypes.find(t => t.value === docType)?.label || '-'} />
                <SummaryRow label="Nome" value={docName} />
                <SummaryRow label="Tom" value={toneOptions.find(t => t.value === tone)?.label || '-'} />
                <div className="border-t border-border pt-3">
                  <p className="text-[12px] text-muted-foreground mb-1">Descrição</p>
                  <p className="text-[13px] text-foreground">{description}</p>
                </div>
                {additionalInfo && (
                  <div className="border-t border-border pt-3">
                    <p className="text-[12px] text-muted-foreground mb-1">Informações adicionais</p>
                    <p className="text-[13px] text-foreground">{additionalInfo}</p>
                  </div>
                )}
              </div>

              {/* AI info */}
              <div className="rounded-[6px] p-3 flex items-center gap-3"
                style={{ background: 'rgba(232, 71, 42, 0.08)', border: '1px solid rgba(232, 71, 42, 0.15)' }}
              >
                <img src={klAiStar} alt="KLia" className="h-4 w-4 shrink-0" />
                <p className="text-[12px] text-muted-foreground">
                  O KLia irá gerar o documento com base nas informações fornecidas. Você poderá editá-lo após a criação.
                </p>
              </div>
            </div>
          )}

          {/* Success */}
          {success && (
            <div className="flex flex-col items-center py-6 gap-4">
              <div className="h-16 w-16 rounded-[6px] bg-[#e8472a] flex items-center justify-center">
                <Check className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 text-white" />
              </div>
              <p className="text-[14px] text-muted-foreground text-center">
                Seu documento está sendo processado e estará disponível em instantes.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        {!success && (
          <div className="px-8 py-4 border-t border-border flex items-center justify-between">
            <Button
              variant="outline"
              onClick={() => step === 0 ? handleOpenChange(false) : transition(step - 1, 'prev')}
              className="text-[13px] gap-1.5"
            >
              {step === 0 ? 'Cancelar' : (
                <>
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Voltar
                </>
              )}
            </Button>

            {step < 2 ? (
              <Button
                onClick={() => transition(step + 1, 'next')}
                disabled={step === 0 ? !step0Valid : !step1Valid}
                className="text-[13px] gap-1.5"
                style={{ background: '#e8472a' }}
              >
                Próximo
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Button
                onClick={handleGenerate}
                disabled={generating}
                className="text-[13px] gap-1.5"
                style={{ background: '#e8472a' }}
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Gerando...
                  </>
                ) : (
                  <>
                    <img src={klAiStar} alt="" className="h-3.5 w-3.5" />
                    Gerar com KLia
                  </>
                )}
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[12px] text-muted-foreground">{label}</span>
      <span className="text-[13px] font-medium text-foreground">{value}</span>
    </div>
  );
}
