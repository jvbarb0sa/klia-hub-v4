import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatCurrency } from '@/lib/utils';
import { useUpdateProject } from '@/hooks/useSupabaseMutations';
import { useToast } from '@/hooks/use-toast';
import { Loader2, MapPin, Search } from 'lucide-react';
import type { Project, Client } from '@/types';

interface Props {
  project: Project | null;
  clients: Client[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const maskCep = (v: string) => {
  const clean = v.replace(/\D/g, '').slice(0, 8);
  if (clean.length > 5) return clean.slice(0, 5) + '-' + clean.slice(5);
  return clean;
};

export function EditProjectDialog({ project, clients, open, onOpenChange }: Props) {
  const { toast } = useToast();
  const updateMutation = useUpdateProject();

  const [name, setName] = useState('');
  const [clientId, setClientId] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [startDate, setStartDate] = useState('');
  const [deadline, setDeadline] = useState('');
  const [budget, setBudget] = useState('');
  const [status, setStatus] = useState<string>('active');

  // Location fields
  const [cep, setCep] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [cepLoading, setCepLoading] = useState(false);

  useEffect(() => {
    if (project) {
      setName(project.name);
      setClientId(project.clientId);
      setDescription(project.description || '');
      setAddress(project.address || '');
      setStartDate(project.startDate);
      setDeadline(project.deadline);
      setBudget(String(project.budget));
      setStatus(project.status);
      setCep(project.cep || '');
      setCity(project.city || '');
      setState(project.state || '');
      setNeighborhood(project.neighborhood || '');
      setLatitude(project.latitude ?? null);
      setLongitude(project.longitude ?? null);
    }
  }, [project]);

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

  const geocodeAddress = async (): Promise<{ lat: number; lng: number } | null> => {
    const parts = [address, neighborhood, city, state].filter(Boolean);
    if (parts.length === 0) return null;
    try {
      const q = encodeURIComponent(parts.join(', ') + ', Brasil');
      const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${q}&format=json&limit=1`, {
        headers: { 'Accept': 'application/json' },
      });
      const data = await res.json();
      if (data.length > 0) return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
    } catch { /* best-effort */ }
    return null;
  };

  const handleSubmit = async () => {
    if (!project || !name || !clientId || !deadline) {
      toast({ title: 'Preencha os campos obrigatórios', description: 'Nome, cliente e prazo são obrigatórios.', variant: 'destructive' });
      return;
    }

    let finalLat = latitude;
    let finalLng = longitude;

    if ((finalLat == null || finalLng == null) && (address || city)) {
      setCepLoading(true);
      const coords = await geocodeAddress();
      setCepLoading(false);
      if (coords) {
        finalLat = coords.lat;
        finalLng = coords.lng;
        toast({ title: 'Localização encontrada', description: 'Coordenadas obtidas automaticamente do endereço.' });
      }
    }

    updateMutation.mutate({
      id: project.id, name, clientId, description, address,
      startDate: startDate || project.startDate,
      deadline, budget: Number(budget) || 0,
      status: status as Project['status'],
      cep: cep.replace(/\D/g, ''),
      city, state, neighborhood,
      latitude: finalLat ?? undefined,
      longitude: finalLng ?? undefined,
    });
    toast({ title: 'Projeto atualizado', description: `"${name}" foi atualizado com sucesso.` });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Editar Projeto</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Nome do projeto *</Label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="Ex: Ed. Solar das Artes" />
          </div>
          <div className="space-y-2">
            <Label>Cliente *</Label>
            <Select value={clientId} onValueChange={setClientId}>
              <SelectTrigger><SelectValue placeholder="Selecione o cliente" /></SelectTrigger>
              <SelectContent>
                {clients.map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.name}, {c.company}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Descrição</Label>
            <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Descrição breve do projeto" rows={2} />
          </div>

          {/* Location section */}
          <div className="space-y-3 rounded-[6px] border border-border p-3">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" /> Localização
            </div>
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <div className="space-y-1">
                <Label className="text-[12px]">CEP</Label>
                <Input
                  value={maskCep(cep)}
                  onChange={e => setCep(e.target.value.replace(/\D/g, ''))}
                  placeholder="00000-000"
                  className="h-10 sm:h-8 text-[13px]"
                />
              </div>
              <div className="flex items-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-10 sm:h-8 gap-1.5"
                  disabled={cep.replace(/\D/g, '').length !== 8 || cepLoading}
                  onClick={() => handleCepSearch(cep)}
                >
                  {cepLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
                  Buscar
                </Button>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-[12px]">Endereço</Label>
              <Input value={address} onChange={e => setAddress(e.target.value)} placeholder="Rua, número" className="h-10 sm:h-8 text-[13px]" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-[12px]">Bairro</Label>
                <Input value={neighborhood} onChange={e => setNeighborhood(e.target.value)} className="h-10 sm:h-8 text-[13px]" />
              </div>
              <div className="space-y-1">
                <Label className="text-[12px]">Cidade</Label>
                <Input value={city} onChange={e => setCity(e.target.value)} className="h-10 sm:h-8 text-[13px]" />
              </div>
              <div className="space-y-1">
                <Label className="text-[12px]">UF</Label>
                <Input value={state} onChange={e => setState(e.target.value)} maxLength={2} className="h-10 sm:h-8 text-[13px]" />
              </div>
            </div>
            {latitude !== null && longitude !== null && (
              <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {latitude.toFixed(5)}, {longitude.toFixed(5)}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Data de início</Label>
              <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Prazo *</Label>
              <Input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Orçamento</Label>
              <Input
                type="text" inputMode="numeric"
                value={budget ? formatCurrency(Number(budget)) : ''}
                onChange={e => setBudget(e.target.value.replace(/\D/g, ''))}
                placeholder="R$ 0,00"
              />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Em andamento</SelectItem>
                  <SelectItem value="cooling">Aguardando</SelectItem>
                  <SelectItem value="risk">Atenção necessária</SelectItem>
                  <SelectItem value="paused">Pausado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSubmit} disabled={updateMutation.isPending}>
            {updateMutation.isPending ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
