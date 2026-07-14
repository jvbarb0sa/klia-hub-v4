import { Link } from 'react-router-dom';
import { Shield, FileText, ShieldCheck, LifeBuoy } from 'lucide-react';

const LINKS = [
  { to: '/politica-de-privacidade', label: 'Política de Privacidade', icon: Shield },
  { to: '/termos-de-uso', label: 'Termos de Uso', icon: FileText },
  { to: '/direitos-lgpd', label: 'Seus Direitos LGPD', icon: ShieldCheck },
  { to: '/suporte', label: 'Suporte', icon: LifeBuoy },
];

/**
 * Bloco "Legal" exibido no rodapé da navegação das Configurações
 * (perfil interno e do cliente). Abre em nova aba para não tirar o
 * usuário do portal autenticado.
 */
export function SettingsLegalLinks() {
  return (
    <div className="mt-8 pt-5 border-t border-border">
      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground px-3 mb-2">
        Legal
      </p>
      <nav className="flex flex-col gap-0.5">
        {LINKS.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 px-3 py-2 rounded-[8px] text-[12.5px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <link.icon className="h-3.5 w-3.5 text-muted-foreground" />
            {link.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
