import { useState, useRef, useCallback } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAddDocument } from '@/hooks/useSupabaseMutations';
import { useToast } from '@/hooks/use-toast';
import type { DocumentType } from '@/types';
import { MoreVertical, FileText, Pencil, Upload, X } from 'lucide-react';
import klAiStar from '@/assets/kl-ai-star.webp';
import { KliaDocumentWizard } from '@/components/KliaDocumentWizard';

interface AddDocumentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
}

const documentModels = [
  { value: 'termos-1', label: 'Termos de consentimento - 1' },
  { value: 'contrato-1', label: 'Contrato de prestação de serviço' },
  { value: 'laudo-1', label: 'Laudo técnico' },
  { value: 'procuracao-1', label: 'Procuração' },
];

export function AddDocumentDialog({ open, onOpenChange, projectId }: AddDocumentDialogProps) {
  const [tab, setTab] = useState('use');
  const [kliaOpen, setKliaOpen] = useState(false);
  const [model, setModel] = useState('');
  const [docName, setDocName] = useState('');
  const [uploadName, setUploadName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const addDocumentMutation = useAddDocument();

  function reset() {
    setTab('use');
    setModel('');
    setDocName('');
    setUploadName('');
    setFile(null);
    setDragging(false);
  }

  function handleClose() {
    reset();
    onOpenChange(false);
  }

  function handleFileSelect(f: File) {
    if (f.size > 15 * 1024 * 1024) {
      toast({ title: 'Arquivo muito grande', description: 'O tamanho máximo é 15MB.', variant: 'destructive' });
      return;
    }
    setFile(f);
    if (!uploadName) setUploadName(f.name.replace(/\.[^/.]+$/, ''));
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) handleFileSelect(f);
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleFileSelect(f);
  }, [uploadName]);

  function handleSubmitUpload() {
    if (!file || !uploadName || !projectId) return;
    addDocumentMutation.mutate(
      { projectId, name: uploadName, type: 'technical' as DocumentType, file },
      {
        onSuccess: () => {
          toast({ title: 'Documento enviado', description: uploadName });
          handleClose();
        },
      }
    );
  }

  function handleGenerate() {
    if (tab === 'upload') {
      handleSubmitUpload();
    } else {
      toast({ title: 'Modelo selecionado', description: docName || 'Documento será gerado em breve.' });
      handleClose();
    }
  }

  const formatSize = (bytes: number) =>
    bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(0)} KB`
      : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

  return (
    <>
    <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose(); else onOpenChange(true); }}>
      <DialogContent className="sm:max-w-[560px] p-0 gap-0 overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-6 pb-0">
          <h2 className="text-[17px] font-semibold text-foreground">Adicionar documento</h2>
        </div>

        {/* Tabs */}
        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <div className="px-6 pt-4">
            <TabsList className="bg-transparent p-0 h-auto gap-6 rounded-none border-b border-border w-full justify-start">
              <TabsTrigger
                value="use"
                className="bg-transparent rounded-none px-0 pb-3 pt-0 text-[13px] font-medium data-[state=active]:bg-transparent data-[state=active]:shadow-none border-b-2 border-transparent data-[state=active]:border-[#3b82f6] data-[state=active]:text-[#3b82f6] text-muted-foreground hover:text-foreground gap-2"
              >
                <FileText className="h-4 w-4" />
                Utilizar documento
              </TabsTrigger>
              <TabsTrigger
                value="upload"
                className="bg-transparent rounded-none px-0 pb-3 pt-0 text-[13px] font-medium data-[state=active]:bg-transparent data-[state=active]:shadow-none border-b-2 border-transparent data-[state=active]:border-[#3b82f6] data-[state=active]:text-[#3b82f6] text-muted-foreground hover:text-foreground gap-2"
              >
                <Upload className="h-4 w-4" />
                Enviar documento
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Tab 1 - Utilizar documento */}
          <TabsContent value="use" className="mt-0 px-6 py-5 space-y-5">
            {/* Model select */}
            <div className="space-y-2">
              <Label className="text-[13px] font-medium text-foreground">Modelo do documento</Label>
              <Select value={model} onValueChange={setModel}>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Selecione um modelo" />
                </SelectTrigger>
                <SelectContent>
                  {documentModels.map((m) => (
                    <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Document name */}
            <div className="space-y-2">
              <Label className="text-[13px] font-medium text-foreground">Nome do documento</Label>
              <Input
                value={docName}
                onChange={(e) => setDocName(e.target.value)}
                placeholder="Insira o nome do documento"
                className="h-10"
              />
            </div>

            {/* AI Banner */}
            <div className="rounded-[6px] p-4 flex items-center justify-between gap-4"
              style={{
                background: '#e8472a',
                border: '1px solid rgba(255, 255, 255, 0.2)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-lg flex items-center justify-center shrink-0 bg-white">
                  <img src={klAiStar} alt="KLia" className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-white">Crie documentos com o KLia</p>
                  <p className="text-[11px] text-white/70 mt-0.5">Gere documentos automaticamente<br />com inteligência artificial</p>
                </div>
              </div>
              <Button size="sm" className="shrink-0 text-[12px] h-10 sm:h-8 gap-1.5 rounded-lg bg-white hover:bg-white/90 text-[#1e2a3a] font-semibold border-none"
                onClick={() => setKliaOpen(true)}
              >
                <img src={klAiStar} alt="KLia" className="h-3 w-3" />
                Criar documento
              </Button>
            </div>

            {/* Separator */}
            <div className="border-t border-border" />

            {/* Personal info section */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[13px] font-semibold text-foreground">Informações pessoais</h3>
                <button className="text-[12px] text-[#3b82f6] font-medium flex items-center gap-1 hover:underline">
                  <Pencil className="h-3 w-3" />
                  Editar informações
                </button>
              </div>
              <div className="space-y-3">
                <InfoRow label="Nome completo" value="-" />
                <InfoRow label="Nascimento" value="-" />
                <InfoRow label="CPF" value="-" />
              </div>
            </div>
          </TabsContent>

          {/* Tab 2 - Enviar documento */}
          <TabsContent value="upload" className="mt-0 px-6 py-5 space-y-5">
            {/* Document name */}
            <div className="space-y-2">
              <Label className="text-[13px] font-medium text-foreground">Nome do documento</Label>
              <Input
                value={uploadName}
                onChange={(e) => setUploadName(e.target.value)}
                placeholder="Insira o nome do documento"
                className="h-10"
              />
            </div>

            {/* Drop zone */}
            <div
              className={`relative rounded-[6px] border-2 border-dashed transition-colors cursor-pointer flex flex-col items-center justify-center py-10 ${
                dragging
                  ? 'border-[#e8472a] bg-[#e8472a]/5'
                  : 'border-[#e8472a]/40 hover:border-[#e8472a]/70 bg-[#e8472a]/5'
              }`}
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
            >
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,image/*"
                className="hidden"
                onChange={handleFileChange}
              />
              <div className="h-12 w-12 rounded-[6px] bg-[#e8472a]/10 flex items-center justify-center mb-3">
                <FileText className="h-6 w-6 text-[#e8472a]" />
              </div>
              <p className="text-[13px] font-medium text-foreground">
                Clique para enviar <span className="text-muted-foreground font-normal">ou arraste e solte</span>
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">PDF, até 15MB.</p>
            </div>

            {/* File preview */}
            {file && (
              <div className="flex items-center gap-3 p-3 rounded-[6px] border border-border bg-muted/30">
                <div className="h-10 w-10 rounded-lg bg-[#e8472a]/10 flex items-center justify-center shrink-0">
                  <FileText className="h-5 w-5 text-[#e8472a]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-foreground truncate">{file.name}</p>
                  <p className="text-[11px] text-muted-foreground">{formatSize(file.size)}</p>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); setFile(null); }}
                  className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border flex items-center justify-between">
          <Button variant="outline" onClick={handleClose} className="text-[13px]">
            Fechar
          </Button>
          <Button
            onClick={handleGenerate}
            disabled={tab === 'upload' ? (!file || !uploadName || addDocumentMutation.isPending) : !model}
            className="text-[13px] gap-1.5"
            style={{ background: '#3b82f6' }}
          >
            {addDocumentMutation.isPending ? 'Enviando...' : 'Gerar documento'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
    <KliaDocumentWizard open={kliaOpen} onOpenChange={setKliaOpen} projectId={projectId} />
    </>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-[12px] text-muted-foreground">{label}</span>
      <span className="text-[13px] font-medium text-foreground">{value}</span>
    </div>
  );
}
