import { Button } from '@/components/ui/button';
import { Camera } from 'lucide-react';

interface ProfileAccountTabProps {
  profileName: string;
  profileEmail: string;
  profilePhone: string;
  profileTitle: string;
  profileAvatar: string | null;
  initials: string;
  onEditOpen: () => void;
}

const companyData = {
  name: 'Almeida Incorporações',
  cnpj: '98.765.432/0001-10',
  contact: 'contato@almeidainc.com.br',
};

export function ProfileAccountTab({
  profileName, profileEmail, profilePhone, profileTitle, profileAvatar, initials, onEditOpen,
}: ProfileAccountTabProps) {
  return (
    <div className="space-y-6">
      {/* Foto de perfil */}
      <SectionCard>
        <SectionRow
          left={
            <div>
              <SectionTitle>Foto de perfil</SectionTitle>
              <p className="text-muted-foreground text-[13px] mt-1">JPG ou PNG · máx. 1MB · 250×250px</p>
            </div>
          }
          right={
            <button type="button" onClick={onEditOpen} className="relative shrink-0 group cursor-pointer" style={{ width: 72, height: 72 }}>
                <div className="w-full h-full overflow-hidden flex items-center justify-center rounded-[6px] border-2 border-border">
                  {profileAvatar ? (
                    <img src={profileAvatar} alt={profileName} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-navy">
                      <span className="font-mono text-base font-semibold text-white">{initials}</span>
                    </div>
                  )}
                </div>
                <div className="hidden sm:flex absolute inset-0 items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-150 rounded-[6px] bg-foreground/30">
                  <Camera className="h-5 w-5 text-white" />
                </div>
                <div className="sm:hidden absolute -bottom-1 -right-1 bg-background border border-border shadow-sm rounded-full p-1 text-foreground">
                  <Camera className="h-3.5 w-3.5" />
                </div>
              </button>
          }
        />
      </SectionCard>

      {/* Informações pessoais */}
      <SectionCard>
        <div className="flex items-center justify-between mb-5">
          <SectionTitle>Informações pessoais</SectionTitle>
          <Button variant="outline" size="sm" onClick={onEditOpen}>Editar</Button>
        </div>
        <div className="space-y-0">
          <InfoRow label="Nome completo" value={profileName} />
          <InfoRow label="Telefone" value={profilePhone || '-'} />
          <InfoRow label="E-mail" value={profileEmail} />
          <InfoRow label="Cargo" value={profileTitle || '-'} last />
        </div>
      </SectionCard>

      {/* Empresa — faixa densa read-only */}
      <div className="flex items-center gap-3 px-1 pt-2 text-[12px] text-muted-foreground">
        <div className="h-6 w-6 rounded-[4px] bg-muted flex items-center justify-center border border-border shrink-0">
          <span className="text-[9px] font-semibold text-muted-foreground">AI</span>
        </div>
        <span className="text-foreground font-medium">{companyData.name}</span>
        <span className="text-border">·</span>
        <span className="font-mono-data">{companyData.cnpj}</span>
        <span className="text-border">·</span>
        <span>{companyData.contact}</span>
      </div>
    </div>
  );
}

export function SectionCard({ children }: { children: React.ReactNode }) {
  return <div className="bg-card border border-border rounded-2xl p-6 md:p-8 shadow-sm">{children}</div>;
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-base font-semibold text-foreground">{children}</p>;
}

export function SectionRow({ left, right }: { left: React.ReactNode; right: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div className="flex-1">{left}</div>
      <div className="shrink-0">{right}</div>
    </div>
  );
}

export function InfoRow({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <div className={`flex items-center justify-between py-3 ${last ? '' : 'border-b border-border/50'}`}>
      <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-foreground">{value}</span>
    </div>
  );
}
