import { useState, useCallback, useRef, useEffect } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useAddProject, useAddClient } from '@/hooks/mutations';
import { useToast } from '@/hooks/use-toast';
import { CreateClientDialog } from '@/components/CreateClientDialog';
import { formatCurrency } from '@/lib/utils';
import type { Client, Project, TeamMember } from '@/types';
import {
  ArrowLeft, ArrowRight, Building2, CalendarDays, Check, CheckCircle,
  AlertCircle, AlertTriangle, Info, Loader2, MapPin, Search, ShieldAlert, X,
} from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCguLookup } from '@/hooks/useCguLookup';

/* ─── props ─── */
interface CreateProjectWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clients: Client[];
  existingProjects?: Project[];
  teamMembers?: TeamMember[];
  onCreated?: (projectId: string) => void;
}

/* ─── helpers ─── */
function maskCNPJ(v: string) {
  return v.replace(/\D/g, '').slice(0, 14)
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

function normalizeName(name: string) {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

const STATUS_LABELS: Record<string, string> = {
  active: 'Em andamento',
  cooling: 'Aguardando',
  risk: 'Atenção necessária',
  paused: 'Pausado',
};


/* ─── CNPJ result derived from unified hook ─── */
interface CnpjResult {
  razao_social: string;
  nome_fantasia: string;
  cnpj: string;
  descricao_situacao_cadastral: string;
  data_inicio_atividade?: string;
  porte?: string;
  cnae_fiscal_descricao?: string;
  natureza_juridica?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  municipio?: string;
  uf?: string;
  cep?: string;
  email?: string;
  ddd_telefone_1?: string;
}

/* ─── Styled input ─── */
const inputClass = 'w-full rounded-[10px] border-[1.5px] border-[hsl(214,32%,91%)] bg-[#f7f8fa] px-[14px] py-[11px] text-sm text-[#0d1829] placeholder:text-[#a0aec0] outline-none transition-all focus:border-[#0f1f3d] focus:bg-white focus:shadow-[0_0_0_3px_rgba(15,31,61,0.08)]';
const labelClass = 'block text-[13px] font-semibold text-[#0d1829] mb-[5px]';
const hintClass = 'text-[11px] text-[#a0aec0] mt-1';

/* ─── Component ─── */
export function CreateProjectWizard({
  open, onOpenChange, clients, existingProjects = [], teamMembers = [], onCreated,
}: CreateProjectWizardProps) {
  const { toast } = useToast();
  const addProjectMutation = useAddProject();
  const addClientMutation = useAddClient();
  const cgu = useCguLookup();

  const [step, setStep] = useState(0);
  const [animDir, setAnimDir] = useState<'next' | 'prev'>('next');
  const [animating, setAnimating] = useState(false);
  const [createClientOpen, setCreateClientOpen] = useState(false);
  const [nameError, setNameError] = useState('');

  // Step 0 - Cliente
  const [cnpjInput, setCnpjInput] = useState('');
  const [cnpjLoading, setCnpjLoading] = useState(false);
  const [cnpjNotFound, setCnpjNotFound] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [manualRazao, setManualRazao] = useState('');
  const [manualFantasia, setManualFantasia] = useState('');
  const [clientId, setClientId] = useState('');
  const [useExistingClient, setUseExistingClient] = useState(false);
  const [existingClientMatch, setExistingClientMatch] = useState<Client | null>(null);

  // Step 1 - Obra
  const [name, setName] = useState('');
  const [cep, setCep] = useState('');
  const [cepLoading, setCepLoading] = useState(false);
  const [address, setAddress] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [description, setDescription] = useState('');

  // Step 2 - Planejamento
  const [startDate, setStartDate] = useState('');
  const [deadline, setDeadline] = useState('');
  const [budget, setBudget] = useState('');
  const [status, setStatus] = useState<string>('active');

  const reset = () => {
    setStep(0); setAnimDir('next'); setAnimating(false);
    setCnpjInput(''); setCnpjLoading(false);
    setCnpjNotFound(false); setManualMode(false); setManualRazao('');
    setManualFantasia(''); setClientId(''); setUseExistingClient(false);
    setExistingClientMatch(null);
    setName(''); setCep(''); setCepLoading(false);
    setAddress(''); setNeighborhood(''); setCity(''); setState('');
    setLatitude(null); setLongitude(null);
    setDescription('');
    setStartDate(''); setDeadline(''); setBudget('');
    setStatus('active'); setNameError('');
    cgu.reset();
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

  /* ── Derive cnpjResult from unified hook data ── */
  const cnpjResult: CnpjResult | null = cgu.data?.brasilApi ? {
    razao_social: cgu.data.brasilApi.razao_social || '',
    nome_fantasia: cgu.data.brasilApi.nome_fantasia || '',
    cnpj: cgu.data.brasilApi.cnpj || '',
    descricao_situacao_cadastral: cgu.data.brasilApi.descricao_situacao_cadastral || '',
    data_inicio_atividade: cgu.data.brasilApi.data_inicio_atividade || undefined,
    porte: cgu.data.brasilApi.porte || undefined,
    cnae_fiscal_descricao: cgu.data.brasilApi.cnae_fiscal_descricao || undefined,
    natureza_juridica: cgu.data.brasilApi.natureza_juridica || undefined,
    logradouro: cgu.data.brasilApi.logradouro || undefined,
    numero: cgu.data.brasilApi.numero || undefined,
    complemento: cgu.data.brasilApi.complemento || undefined,
    bairro: cgu.data.brasilApi.bairro || undefined,
    municipio: cgu.data.brasilApi.municipio || undefined,
    uf: cgu.data.brasilApi.uf || undefined,
    cep: cgu.data.brasilApi.cep || undefined,
    email: cgu.data.brasilApi.email || undefined,
    ddd_telefone_1: cgu.data.brasilApi.ddd_telefone_1 || undefined,
  } : null;

  /* ── Auto-fill address when data arrives ── */
  useEffect(() => {
    if (cnpjResult && cnpjResult.logradouro) {
      const fullAddr = `${cnpjResult.logradouro || ''}${cnpjResult.numero ? ', ' + cnpjResult.numero : ''}${cnpjResult.complemento ? ' ' + cnpjResult.complemento : ''}${cnpjResult.bairro ? ' - ' + cnpjResult.bairro : ''}${cnpjResult.municipio ? ', ' + cnpjResult.municipio : ''}${cnpjResult.uf ? '/' + cnpjResult.uf : ''}${cnpjResult.cep ? ' - CEP ' + cnpjResult.cep : ''}`;
      setAddress(fullAddr.trim());
    }
  }, [cgu.data?.brasilApi]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Check if not found after lookup completes ── */
  useEffect(() => {
    if (!cgu.loading && cnpjLoading) {
      setCnpjLoading(false);
      if (!cgu.data?.brasilApi && !cgu.error) {
        setCnpjNotFound(true);
      }
    }
  }, [cgu.loading, cgu.data, cgu.error]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── CNPJ search - single unified call ── */
  const handleCnpjSearch = async () => {
    const raw = cnpjInput.replace(/\D/g, '');
    if (raw.length !== 14) return;
    setCnpjLoading(true);
    setCnpjNotFound(false);
    setManualMode(false);

    // Check existing clients first
    const match = clients.find(c => c.cnpj?.replace(/\D/g, '') === raw);
    if (match) {
      setExistingClientMatch(match);
      setClientId(match.id);
      setUseExistingClient(true);
    } else {
      setExistingClientMatch(null);
      setUseExistingClient(false);
    }

    // Single unified call via edge function (BrasilAPI + CGU)
    cgu.lookup(raw);
  };

  /* ── CEP lookup via ViaCEP ── */
  const handleCepSearch = async (rawCep: string) => {
    const clean = rawCep.replace(/\D/g, '');
    if (clean.length !== 8) return;
    setCepLoading(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${clean}/json/`);
      const data = await res.json();
      if (!data.erro) {
        setAddress(data.logradouro || '');
        setNeighborhood(data.bairro || '');
        setCity(data.localidade || '');
        setState(data.uf || '');
        // Geocode via Nominatim (free)
        try {
          const geoQuery = encodeURIComponent(`${data.logradouro || ''}, ${data.bairro || ''}, ${data.localidade || ''}, ${data.uf || ''}, Brasil`);
          const geoRes = await fetch(`https://nominatim.openstreetmap.org/search?q=${geoQuery}&format=json&limit=1`, {
            headers: { 'User-Agent': 'KLControl/1.0' },
          });
          const geoData = await geoRes.json();
          if (geoData.length > 0) {
            setLatitude(parseFloat(geoData[0].lat));
            setLongitude(parseFloat(geoData[0].lon));
          }
        } catch { /* geocoding is best-effort */ }
      }
    } catch { /* silently fail */ }
    setCepLoading(false);
  };

  const maskCep = (v: string) => {
    const clean = v.replace(/\D/g, '').slice(0, 8);
    if (clean.length > 5) return clean.slice(0, 5) + '-' + clean.slice(5);
    return clean;
  };

  const handleClearCnpj = () => {
    setCnpjInput('');
    cgu.reset();
    setCnpjNotFound(false);
    setManualMode(false);
    setExistingClientMatch(null);
    setUseExistingClient(false);
    setClientId('');
  };

  /* ── Client resolution ── */
  const clientName = useExistingClient && existingClientMatch
    ? existingClientMatch.company
    : cnpjResult?.razao_social || manualRazao;

  const step0Valid = !!(
    (useExistingClient && clientId) ||
    cnpjResult?.razao_social ||
    (manualMode && manualRazao.trim().length >= 2)
  );

  /* ── Step 1 validation ── */
  const checkDuplicate = useCallback(() => {
    const normalized = normalizeName(name);
    if (!normalized) return false;
    const isDuplicate = existingProjects.some(p => normalizeName(p.name) === normalized);
    if (isDuplicate) {
      setNameError('Já existe um projeto com este nome.');
      return true;
    }
    setNameError('');
    return false;
  }, [name, existingProjects]);

  const step1Valid = name.trim().length >= 2 && !nameError;
  const step2Valid = !!deadline;

  /* ── Create client if needed, then project ── */
  const handleConfirm = async () => {
    if (addProjectMutation.isPending) return;

    let finalClientId = clientId;

    // If not using existing client, create one
    if (!useExistingClient || !finalClientId) {
      const company = cnpjResult?.razao_social || manualRazao.trim();
      const fantasia = cnpjResult?.nome_fantasia || manualFantasia.trim();
      const cnpjClean = cnpjInput.replace(/\D/g, '');

      try {
        const result = await addClientMutation.mutateAsync({
          name: fantasia || company,
          company,
          cnpj: cnpjClean.length === 14 ? maskCNPJ(cnpjClean) : undefined,
          email: cnpjResult?.email || '',
          phone: cnpjResult?.ddd_telefone_1 || undefined,
        });
        finalClientId = result.id;
      } catch {
        toast({ title: 'Erro ao criar cliente', variant: 'destructive' });
        return;
      }
    }

    const fullAddress = [address.trim(), neighborhood.trim(), city.trim(), state.trim()].filter(Boolean).join(', ');

    // Auto-geocode if coordinates missing but address exists
    let finalLat = latitude;
    let finalLng = longitude;
    if ((finalLat == null || finalLng == null) && (address.trim() || city.trim())) {
      try {
        const q = encodeURIComponent([address, neighborhood, city, state].filter(Boolean).join(', ') + ', Brasil');
        const geoRes = await fetch(`https://nominatim.openstreetmap.org/search?q=${q}&format=json&limit=1`, {
          headers: { 'Accept': 'application/json' },
        });
        const geoData = await geoRes.json();
        if (geoData.length > 0) {
          finalLat = parseFloat(geoData[0].lat);
          finalLng = parseFloat(geoData[0].lon);
        }
      } catch { /* best-effort */ }
    }

    addProjectMutation.mutate({
      name: name.trim(),
      clientId: finalClientId,
      description: description.trim(),
      address: fullAddress,
      startDate: startDate || new Date().toISOString().slice(0, 10),
      deadline,
      budget: Math.round(Number(budget) / 100) || 0,
      status: status as Project['status'],
      cep: cep.replace(/\D/g, '') || undefined,
      city: city.trim() || undefined,
      state: state.trim() || undefined,
      neighborhood: neighborhood.trim() || undefined,
      latitude: finalLat ?? undefined,
      longitude: finalLng ?? undefined,
    }, {
      onSuccess: (projectId) => {
        toast({ title: 'Projeto criado', description: `"${name}" foi adicionado com sucesso.` });
        handleOpenChange(false);
        onCreated?.(projectId || '');
      },
    });
  };

  const handleNextFromStep1 = () => {
    if (checkDuplicate()) return;
    transition(2, 'next');
  };

  /* ── Animation class ── */
  const contentClass = `transition-all duration-200 ease-out ${
    animating
      ? animDir === 'next' ? 'opacity-0 translate-x-5' : 'opacity-0 -translate-x-5'
      : 'opacity-100 translate-x-0'
  }`;

  const stepLabels = ['CLIENTE', 'A OBRA', 'PLANEJAMENTO'];
  const stepTitles = ['Quem é o cliente?', 'Dados da obra', 'Planejamento'];
  const stepDescs = [
    'Informe o CNPJ para buscar os dados automaticamente.',
    'Identifique o projeto com nome e localização.',
    'Defina prazos, orçamento e responsável.',
  ];

  const selectedClient = clients.find(c => c.id === clientId);

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          className="p-0 gap-0 overflow-hidden border-0"
          style={{
            maxWidth: 520,
            maxHeight: '90vh',
            borderRadius: 16,
            boxShadow: '0 24px 48px rgba(0,0,0,0.18)',
          }}
        >
          {/* ── HEADER ── */}
          <div style={{ padding: '28px 32px 0' }}>
            {/* Step dots */}
            <div className="flex items-center justify-center gap-1.5 mb-5">
              {[0, 1, 2].map(i => (
                <div
                  key={i}
                  className="rounded-full transition-all duration-200"
                  style={{
                    height: 4,
                    width: i === step ? 28 : 14,
                    background: i === step ? '#e8472a' : i < step ? '#fca5a5' : '#e2e8f0',
                  }}
                />
              ))}
            </div>

            {/* Step label */}
            <p className="text-center mb-2.5" style={{ fontSize: 10, fontWeight: 700, color: '#a0aec0', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              PASSO {step + 1} DE 3 · {stepLabels[step]}
            </p>

            <div className={contentClass}>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: '#0d1829', letterSpacing: -0.3, marginBottom: 4 }}>
                {stepTitles[step]}
              </h2>
              <p style={{ fontSize: 13, color: '#718096', marginBottom: 24 }}>
                {stepDescs[step]}
              </p>
            </div>

            {/* Separator */}
            <div style={{ height: 1, background: '#f1f5f9', margin: '0 -32px' }} />
          </div>

          {/* ── BODY ── */}
          <div className={contentClass} style={{ padding: '24px 32px', overflowY: 'auto', maxHeight: 'calc(90vh - 220px)' }}>

            {/* ════ STEP 0: CLIENTE ════ */}
            {step === 0 && (
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>CNPJ <span style={{ color: '#e8472a', marginLeft: 2 }}>*</span></label>
                  <div className="flex gap-2 items-end">
                    <input
                      className={`${inputClass} flex-1`}
                      value={cnpjInput}
                      onChange={e => setCnpjInput(maskCNPJ(e.target.value))}
                      placeholder="00.000.000/0000-00"
                      maxLength={18}
                    />
                    <button
                      onClick={handleCnpjSearch}
                      disabled={cnpjInput.replace(/\D/g, '').length !== 14 || cnpjLoading}
                      className="flex items-center gap-1.5 shrink-0 rounded-lg px-4 py-[11px] text-[13px] font-semibold text-white transition-colors disabled:opacity-50"
                      style={{ background: '#0f1f3d' }}
                      onMouseEnter={e => { if (!cnpjLoading) (e.target as HTMLElement).style.background = '#1a2b5e'; }}
                      onMouseLeave={e => (e.target as HTMLElement).style.background = '#0f1f3d'}
                    >
                      {cnpjLoading ? (
                        <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Buscando...</>
                      ) : (
                        <><Search className="h-3.5 w-3.5" /> Buscar</>
                      )}
                    </button>
                  </div>
                </div>

                {/* Loading skeleton */}
                {cnpjLoading && (
                  <div className="space-y-2 mt-3">
                    <div className="h-3.5 w-3/4 rounded bg-[#f0f2f5] animate-pulse" />
                    <div className="h-3.5 w-1/2 rounded bg-[#f0f2f5] animate-pulse" />
                  </div>
                )}

                {/* Existing client banner */}
                {existingClientMatch && !cnpjLoading && (
                  <div className="rounded-[10px] border border-[#bfdbfe] bg-[#eff6ff] p-3 flex items-start gap-3 mt-3">
                    <Info className="h-4 w-4 text-[#3b82f6] shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium text-[#1d4ed8]">Este cliente já está cadastrado.</p>
                      <p className="text-[12px] text-[#3b82f6] mt-1">{existingClientMatch.company}</p>
                      <label className="flex items-center gap-2 mt-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={useExistingClient}
                          onChange={e => {
                            setUseExistingClient(e.target.checked);
                            if (e.target.checked) setClientId(existingClientMatch.id);
                          }}
                          className="rounded border-[#bfdbfe]"
                        />
                        <span className="text-[12px] text-[#3b82f6]">Vincular a este cliente existente</span>
                      </label>
                    </div>
                  </div>
                )}

                {/* CNPJ found - Cartão CNPJ completo */}
                {cnpjResult && !cnpjLoading && (
                  <div className="rounded-[10px] border border-[#bbf7d0] bg-[#f0fdf4] p-4 mt-3 relative">
                    <button
                      onClick={handleClearCnpj}
                      className="text-[11px] text-[#6b7280] hover:text-[#0d1829] transition-colors absolute top-3 right-3"
                    >
                      Corrigir
                    </button>

                    <div className="flex items-start gap-2.5 mb-3">
                      <CheckCircle className="h-[18px] w-[18px] text-[#10b981] shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p style={{ fontSize: 14, fontWeight: 700, color: '#0d1829', lineHeight: 1.3 }}>{cnpjResult.razao_social}</p>
                        {cnpjResult.nome_fantasia && cnpjResult.nome_fantasia !== cnpjResult.razao_social && (
                          <p style={{ fontSize: 12, color: '#718096', marginTop: 2 }}>{cnpjResult.nome_fantasia}</p>
                        )}
                      </div>
                    </div>

                    {/* CNPJ + Situação */}
                    <div className="flex items-center gap-2 mb-3">
                      <span style={{ fontSize: 12, color: '#374151', fontWeight: 500 }}>{maskCNPJ(cnpjResult.cnpj)}</span>
                      <span
                        className="inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold"
                        style={{
                          background: cnpjResult.descricao_situacao_cadastral === 'ATIVA' ? '#dcfce7' : '#fee2e2',
                          color: cnpjResult.descricao_situacao_cadastral === 'ATIVA' ? '#16a34a' : '#dc2626',
                        }}
                      >
                        {cnpjResult.descricao_situacao_cadastral || 'Ativa'}
                      </span>
                    </div>

                    <div style={{ height: 1, background: '#bbf7d0', margin: '0 -16px', marginBottom: 12 }} />

                    {/* Grid de dados */}
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                      {cnpjResult.data_inicio_atividade && (
                        <div>
                          <p style={{ fontSize: 10, textTransform: 'uppercase', color: '#6b7280', fontWeight: 600, letterSpacing: '0.04em' }}>Abertura</p>
                          <p style={{ fontSize: 12, color: '#0d1829' }}>
                            {new Date(cnpjResult.data_inicio_atividade + 'T12:00:00').toLocaleDateString('pt-BR')}
                          </p>
                        </div>
                      )}
                      {cnpjResult.porte && (
                        <div>
                          <p style={{ fontSize: 10, textTransform: 'uppercase', color: '#6b7280', fontWeight: 600, letterSpacing: '0.04em' }}>Porte</p>
                          <p style={{ fontSize: 12, color: '#0d1829' }}>{cnpjResult.porte}</p>
                        </div>
                      )}
                    </div>

                    {cnpjResult.cnae_fiscal_descricao && (
                      <div className="mt-2.5">
                        <p style={{ fontSize: 10, textTransform: 'uppercase', color: '#6b7280', fontWeight: 600, letterSpacing: '0.04em' }}>Atividade principal</p>
                        <p style={{ fontSize: 12, color: '#0d1829' }}>{cnpjResult.cnae_fiscal_descricao}</p>
                      </div>
                    )}

                    {cnpjResult.natureza_juridica && (
                      <div className="mt-2.5">
                        <p style={{ fontSize: 10, textTransform: 'uppercase', color: '#6b7280', fontWeight: 600, letterSpacing: '0.04em' }}>Natureza jurídica</p>
                        <p style={{ fontSize: 12, color: '#0d1829' }}>{cnpjResult.natureza_juridica}</p>
                      </div>
                    )}

                    {(cnpjResult.logradouro || cnpjResult.municipio) && (
                      <div className="mt-2.5">
                        <p style={{ fontSize: 10, textTransform: 'uppercase', color: '#6b7280', fontWeight: 600, letterSpacing: '0.04em' }}>Endereço</p>
                        <p style={{ fontSize: 12, color: '#0d1829' }}>
                          {[cnpjResult.logradouro, cnpjResult.numero, cnpjResult.complemento, cnpjResult.bairro].filter(Boolean).join(', ')}
                          {cnpjResult.municipio ? ` - ${cnpjResult.municipio}` : ''}{cnpjResult.uf ? `/${cnpjResult.uf}` : ''}
                          {cnpjResult.cep ? ` · CEP ${cnpjResult.cep}` : ''}
                        </p>
                      </div>
                    )}

                    {(cnpjResult.email || cnpjResult.ddd_telefone_1) && (
                      <div className="grid grid-cols-2 gap-x-4 mt-2.5">
                        {cnpjResult.email && (
                          <div>
                            <p style={{ fontSize: 10, textTransform: 'uppercase', color: '#6b7280', fontWeight: 600, letterSpacing: '0.04em' }}>Email</p>
                            <p style={{ fontSize: 12, color: '#0d1829' }}>{cnpjResult.email}</p>
                          </div>
                        )}
                        {cnpjResult.ddd_telefone_1 && (
                          <div>
                            <p style={{ fontSize: 10, textTransform: 'uppercase', color: '#6b7280', fontWeight: 600, letterSpacing: '0.04em' }}>Telefone</p>
                            <p style={{ fontSize: 12, color: '#0d1829' }}>{cnpjResult.ddd_telefone_1}</p>
                          </div>
                        )}
                      </div>
                    )}

                    <p className="text-[10px] text-[#10b981] font-medium mt-3 flex items-center gap-1">
                      <Check className="h-3 w-3" /> Dados preenchidos automaticamente via CNPJ
                    </p>
                  </div>
                )}

                {/* Cross-validation badge */}
                {cnpjResult && !cnpjLoading && cgu.data?.crossValidation && (
                  <div className={`rounded-[10px] border p-2.5 flex items-center gap-2 mt-3 ${
                    cgu.data.crossValidation.validated
                      ? 'border-[#bbf7d0] bg-[#f0fdf4]'
                      : cgu.data.crossValidation.divergences.length > 0
                        ? 'border-[#fbbf24] bg-[#fffbeb]'
                        : 'border-[#e2e8f0] bg-[#f7f8fa]'
                  }`}>
                    {cgu.data.crossValidation.validated ? (
                      <>
                        <CheckCircle className="h-3.5 w-3.5 text-[#10b981] shrink-0" />
                        <p className="text-[11px] text-[#047857] font-medium">
                          ✓ Dados validados - BrasilAPI e CGU concordam
                        </p>
                      </>
                    ) : cgu.data.crossValidation.divergences.length > 0 ? (
                      <>
                        <AlertTriangle className="h-3.5 w-3.5 text-[#d97706] shrink-0" />
                        <div>
                          <p className="text-[11px] text-[#92400e] font-medium">Divergência entre fontes</p>
                          {cgu.data.crossValidation.divergences.map((d, i) => (
                            <p key={i} className="text-[10px] text-[#b45309]">{d}</p>
                          ))}
                        </div>
                      </>
                    ) : (
                      <>
                        <Info className="h-3.5 w-3.5 text-[#718096] shrink-0" />
                        <p className="text-[11px] text-[#718096]">Validação cruzada parcial - uma das fontes indisponível</p>
                      </>
                    )}
                  </div>
                )}

                {/* CGU Sanctions Alert */}
                {cnpjResult && !cnpjLoading && cgu.data && cgu.data.hasSanctions && (
                  <div className="rounded-[10px] border border-[#fbbf24] bg-[#fffbeb] p-3 flex items-start gap-3 mt-3">
                    <ShieldAlert className="h-4 w-4 text-[#d97706] shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium text-[#92400e]">⚠ Empresa com sanções no Portal da Transparência</p>
                      <div className="mt-1.5 space-y-1">
                        {cgu.data.sanctions.ceis.length > 0 && (
                          <p className="text-[11px] text-[#b45309]">
                            <span className="font-semibold">CEIS</span> - {cgu.data.sanctions.ceis.length} registro(s) de inidoneidade/suspensão
                          </p>
                        )}
                        {cgu.data.sanctions.cnep.length > 0 && (
                          <p className="text-[11px] text-[#b45309]">
                            <span className="font-semibold">CNEP</span> - {cgu.data.sanctions.cnep.length} registro(s) de punição
                          </p>
                        )}
                        {cgu.data.sanctions.cepim.length > 0 && (
                          <p className="text-[11px] text-[#b45309]">
                            <span className="font-semibold">CEPIM</span> - {cgu.data.sanctions.cepim.length} registro(s) de impedimento
                          </p>
                        )}
                      </div>
                      <p className="text-[10px] text-[#d97706] mt-2">Recomenda-se verificar antes de prosseguir</p>
                    </div>
                  </div>
                )}

                {/* CGU Clean badge */}
                {cnpjResult && !cnpjLoading && cgu.data && !cgu.data.hasSanctions && (
                  <div className="rounded-[10px] border border-[#bbf7d0] bg-[#f0fdf4] p-2.5 flex items-center gap-2 mt-3">
                    <CheckCircle className="h-3.5 w-3.5 text-[#10b981] shrink-0" />
                    <p className="text-[11px] text-[#047857] font-medium">
                      Nenhuma sanção encontrada no Portal da Transparência
                      {cgu.data.contratos.length > 0 && ` · ${cgu.data.contratos.length} contrato(s) federal(is)`}
                    </p>
                  </div>
                )}

                {/* Loading */}
                {cnpjLoading && !cnpjResult && (
                  <div className="flex items-center gap-2 mt-3 py-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#718096]" />
                    <span className="text-[11px] text-[#718096]">Consultando BrasilAPI + Portal da Transparência...</span>
                  </div>
                )}

                {/* CNPJ not found */}
                {cnpjNotFound && !cnpjLoading && (
                  <div className="rounded-[10px] border border-[#fecaca] bg-[#fef2f2] p-3 flex items-start gap-3 mt-3">
                    <AlertCircle className="h-4 w-4 text-[#ef4444] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[13px] text-[#dc2626] font-medium">CNPJ não encontrado na SEFAZ</p>
                      <button
                        onClick={() => { setManualMode(true); setCnpjNotFound(false); }}
                        className="text-[12px] text-[#718096] hover:text-[#0d1829] cursor-pointer mt-1 transition-colors"
                      >
                        Verifique o número ou cadastre manualmente →
                      </button>
                    </div>
                  </div>
                )}

                {/* Manual mode */}
                {manualMode && (
                  <div className="space-y-4 mt-2 pt-4 border-t border-[#f1f5f9]">
                    <div>
                      <label className={labelClass}>Razão Social <span style={{ color: '#e8472a' }}>*</span></label>
                      <input
                        className={inputClass}
                        value={manualRazao}
                        onChange={e => setManualRazao(e.target.value)}
                        placeholder="Nome completo da empresa"
                        autoFocus
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Nome fantasia</label>
                      <input
                        className={inputClass}
                        value={manualFantasia}
                        onChange={e => setManualFantasia(e.target.value)}
                        placeholder="Nome comercial (opcional)"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ════ STEP 1: OBRA ════ */}
            {step === 1 && (
              <div className="space-y-4">
                {/* Client context banner */}
                {clientName && (
                  <div
                    className="flex items-center gap-2 rounded-lg mb-5"
                    style={{ background: '#f7f8fa', border: '1px solid #e2e8f0', padding: '9px 14px' }}
                  >
                    <Building2 className="h-3.5 w-3.5 text-[#718096]" />
                    <span className="text-[13px] font-medium text-[#4a5568]">Para: {clientName}</span>
                    <button
                      onClick={() => transition(0, 'prev')}
                      className="ml-auto text-[11px] text-[#a0aec0] hover:text-[#0d1829] transition-colors"
                    >
                      Alterar
                    </button>
                  </div>
                )}

                <div>
                  <label className={labelClass}>Nome do projeto <span style={{ color: '#e8472a' }}>*</span></label>
                  <input
                    className={`${inputClass} ${nameError ? '!border-[#ef4444] !shadow-[0_0_0_3px_rgba(239,68,68,0.10)]' : ''}`}
                    value={name}
                    onChange={e => { setName(e.target.value); if (nameError) setNameError(''); }}
                    placeholder="Ex: Ed. Aurora Tower - Quadro Geral"
                    autoFocus
                  />
                  {nameError ? (
                    <p className="text-[11px] text-[#ef4444] mt-1">{nameError}</p>
                  ) : (
                    <p className={hintClass}>Use um nome descritivo que identifique a obra</p>
                  )}
                </div>

                {/* CEP + Address auto-fill */}
                <div>
                  <label className={labelClass}>CEP</label>
                  <div className="flex gap-2 items-end">
                    <input
                      className={`${inputClass} flex-1`}
                      value={cep}
                      onChange={e => {
                        const masked = maskCep(e.target.value);
                        setCep(masked);
                        if (masked.replace(/\D/g, '').length === 8) handleCepSearch(masked);
                      }}
                      placeholder="00000-000"
                      maxLength={9}
                    />
                    {cepLoading && <Loader2 className="h-4 w-4 animate-spin text-[#718096] shrink-0 mb-3" />}
                  </div>
                  <p className={hintClass}>Informe o CEP para preencher endereço automaticamente</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Logradouro</label>
                    <input
                      className={inputClass}
                      value={address}
                      onChange={e => setAddress(e.target.value)}
                      placeholder="Rua, Av., etc."
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Bairro</label>
                    <input
                      className={inputClass}
                      value={neighborhood}
                      onChange={e => setNeighborhood(e.target.value)}
                      placeholder="Bairro"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Cidade</label>
                    <input
                      className={inputClass}
                      value={city}
                      onChange={e => setCity(e.target.value)}
                      placeholder="Cidade"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Estado</label>
                    <input
                      className={inputClass}
                      value={state}
                      onChange={e => setState(e.target.value)}
                      placeholder="UF"
                      maxLength={2}
                    />
                  </div>
                </div>

                {latitude && longitude && (
                  <div className="flex items-center gap-2 rounded-[10px] border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2">
                    <MapPin className="h-3.5 w-3.5 text-[#10b981] shrink-0" />
                    <p className="text-[11px] text-[#047857] font-medium">
                      Localização detectada ({latitude.toFixed(4)}, {longitude.toFixed(4)})
                    </p>
                  </div>
                )}

                <div className="relative">
                  <label className={labelClass}>Descrição</label>
                  <textarea
                    className={`${inputClass} min-h-[80px] resize-y`}
                    value={description}
                    onChange={e => { if (e.target.value.length <= 300) setDescription(e.target.value); }}
                    placeholder="Descreva brevemente o escopo do projeto"
                    rows={3}
                  />
                  <span className="absolute bottom-2 right-3 text-[11px] text-[#a0aec0]">
                    {description.length}/300
                  </span>
                </div>
              </div>
            )}

            {/* ════ STEP 2: PLANEJAMENTO ════ */}
            {step === 2 && (
              <div className="space-y-4">
                {/* Context banner */}
                {(clientName || name) && (
                  <div
                    className="flex items-center gap-1 rounded-lg mb-5"
                    style={{ background: '#f7f8fa', border: '1px solid #e2e8f0', padding: '9px 14px' }}
                  >
                    <Building2 className="h-3.5 w-3.5 text-[#718096] mr-1" />
                    <span className="text-[13px] font-medium text-[#4a5568] truncate">
                      {name}{clientName ? ` · ${clientName}` : ''}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Data de início</label>
                    <input
                      type="date"
                      className={inputClass}
                      value={startDate}
                      onChange={e => setStartDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Prazo de entrega <span style={{ color: '#e8472a' }}>*</span></label>
                    <input
                      type="date"
                      className={inputClass}
                      value={deadline}
                      onChange={e => setDeadline(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Orçamento</label>
                    <input
                      className={inputClass}
                      inputMode="numeric"
                      value={budget ? formatCurrency(Number(budget) / 100) : ''}
                      onChange={e => setBudget(e.target.value.replace(/\D/g, ''))}
                      placeholder="R$ 0,00"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Status inicial</label>
                    <Select value={status} onValueChange={setStatus}>
                      <SelectTrigger className={`${inputClass} !flex !items-center`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Em andamento</SelectItem>
                        <SelectItem value="cooling">Aguardando</SelectItem>
                        <SelectItem value="risk">Atenção necessária</SelectItem>
                        <SelectItem value="paused">Pausado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Summary card */}
                <div
                  className="rounded-[10px] mt-2"
                  style={{ background: '#f7f8fa', border: '1px solid #e2e8f0', padding: 16 }}
                >
                  <p style={{ fontSize: 12, fontWeight: 600, color: '#0d1829', marginBottom: 12 }}>Resumo do projeto</p>
                  {[
                    { label: 'Cliente', value: clientName },
                    { label: 'Projeto', value: name },
                    
                    ...(deadline ? [{ label: 'Prazo', value: new Date(deadline + 'T12:00:00').toLocaleDateString('pt-BR') }] : []),
                  ].filter(i => i.value).map((item, i, arr) => (
                    <div key={i}>
                      <div className="flex items-center justify-between py-1.5">
                        <span style={{ fontSize: 11, color: '#718096' }}>{item.label}</span>
                        <span style={{ fontSize: 12, color: '#0d1829', fontWeight: 500 }}>{item.value}</span>
                      </div>
                      {i < arr.length - 1 && <div style={{ height: 1, background: '#f1f5f9' }} />}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── FOOTER ── */}
          <div style={{ padding: '0 32px 28px', borderTop: '1px solid #f1f5f9', paddingTop: 20 }}>
            <div className="flex items-center justify-between">
              {step === 0 ? (
                <button
                  onClick={() => handleOpenChange(false)}
                  className="rounded-lg px-5 py-2.5 text-[13px] font-semibold transition-colors"
                  style={{ background: '#f7f8fa', border: '1px solid #e2e8f0', color: '#4a5568' }}
                  onMouseEnter={e => { (e.target as HTMLElement).style.borderColor = '#cbd5e1'; (e.target as HTMLElement).style.background = '#f0f2f5'; }}
                  onMouseLeave={e => { (e.target as HTMLElement).style.borderColor = '#e2e8f0'; (e.target as HTMLElement).style.background = '#f7f8fa'; }}
                >
                  Cancelar
                </button>
              ) : (
                <button
                  onClick={() => transition(step - 1, 'prev')}
                  disabled={animating}
                  className="flex items-center gap-1.5 rounded-lg px-5 py-2.5 text-[13px] font-semibold transition-colors"
                  style={{ background: '#f7f8fa', border: '1px solid #e2e8f0', color: '#4a5568' }}
                  onMouseEnter={e => { (e.target as HTMLElement).style.borderColor = '#cbd5e1'; (e.target as HTMLElement).style.background = '#f0f2f5'; }}
                  onMouseLeave={e => { (e.target as HTMLElement).style.borderColor = '#e2e8f0'; (e.target as HTMLElement).style.background = '#f7f8fa'; }}
                >
                  <ArrowLeft className="h-3.5 w-3.5 pointer-events-none" /> Voltar
                </button>
              )}

              {step < 2 ? (
                <button
                  onClick={step === 0 ? () => transition(1, 'next') : handleNextFromStep1}
                  disabled={animating || (step === 0 ? !step0Valid : !step1Valid)}
                  className="flex items-center gap-1.5 rounded-lg px-5 py-2.5 text-[13px] font-semibold text-white transition-all"
                  style={{
                    background: '#e8472a',
                    boxShadow: (step === 0 ? !step0Valid : !step1Valid) ? 'none' : '0 2px 8px rgba(232,71,42,0.25)',
                    cursor: (step === 0 ? !step0Valid : !step1Valid) ? 'not-allowed' : 'pointer',
                  }}
                  onMouseEnter={e => {
                    const disabled = step === 0 ? !step0Valid : !step1Valid;
                    if (!disabled) { (e.target as HTMLElement).style.background = '#d03d22'; (e.target as HTMLElement).style.transform = 'translateY(-1px)'; }
                  }}
                  onMouseLeave={e => { (e.target as HTMLElement).style.background = '#e8472a'; (e.target as HTMLElement).style.transform = ''; }}
                >
                  Próximo <ArrowRight className="h-3.5 w-3.5 pointer-events-none" />
                </button>
              ) : (
                <button
                  onClick={handleConfirm}
                  disabled={!step2Valid || addProjectMutation.isPending}
                  className="flex items-center gap-1.5 rounded-lg px-5 py-2.5 text-[13px] font-semibold text-white transition-all"
                  style={{
                    background: '#e8472a',
                    boxShadow: !step2Valid ? 'none' : '0 2px 8px rgba(232,71,42,0.25)',
                    cursor: !step2Valid ? 'not-allowed' : 'pointer',
                  }}
                  onMouseEnter={e => {
                    if (step2Valid && !addProjectMutation.isPending) { (e.target as HTMLElement).style.background = '#d03d22'; (e.target as HTMLElement).style.transform = 'translateY(-1px)'; }
                  }}
                  onMouseLeave={e => { (e.target as HTMLElement).style.background = '#e8472a'; (e.target as HTMLElement).style.transform = ''; }}
                >
                  {addProjectMutation.isPending ? (
                    <><Loader2 className="h-3.5 w-3.5 animate-spin pointer-events-none" /> Criando...</>
                  ) : (
                    <>Criar projeto <ArrowRight className="h-3.5 w-3.5 pointer-events-none" /></>
                  )}
                </button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <CreateClientDialog
        open={createClientOpen}
        onOpenChange={setCreateClientOpen}
        onCreated={(id) => setClientId(id)}
      />
    </>
  );
}
