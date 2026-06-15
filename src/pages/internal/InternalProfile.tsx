import { useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { AnimatePresence } from 'framer-motion';
import { User, Settings, Shield, Users, CreditCard, Code, Activity, Plug } from 'lucide-react';

import AccountTab from '@/components/settings/AccountTab';
import PreferencesTab from '@/components/settings/PreferencesTab';
import SecurityTab from '@/components/settings/SecurityTab';
import TeamTab from '@/components/settings/TeamTab';
import BillingTab from '@/components/settings/BillingTab';
import ApiTab from '@/components/settings/ApiTab';
import AuditTab from '@/components/compliance/AuditTab';
import IntegrationsTab from '@/components/settings/IntegrationsTab';

type TabKey = 'account' | 'preferences' | 'security' | 'team' | 'billing' | 'compliance' | 'api' | 'integrations';

export default function InternalProfile() {
  const [activeTab, setActiveTab] = useState<TabKey>('account');

  const tabs = [
    { key: 'account' as TabKey, label: 'Minha conta', icon: User },
    { key: 'preferences' as TabKey, label: 'Preferências', icon: Settings },
    { key: 'security' as TabKey, label: 'Segurança & 2FA', icon: Shield },
    { key: 'team' as TabKey, label: 'Equipe', icon: Users },
    { key: 'billing' as TabKey, label: 'Assinatura', icon: CreditCard },
    { key: 'api' as TabKey, label: 'Desenvolvedores', icon: Code },
    { key: 'compliance' as TabKey, label: 'Auditoria', icon: Activity },
    { key: 'integrations' as TabKey, label: 'Integrações', icon: Plug },
  ];

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'account': return <AccountTab />;
      case 'preferences': return <PreferencesTab />;
      case 'security': return <SecurityTab />;
      case 'team': return <TeamTab />;
      case 'billing': return <BillingTab />;
      case 'api': return <ApiTab />;
      case 'compliance': return <AuditTab />;
      case 'integrations': return <IntegrationsTab />;
      default: return null;
    }
  };

  return (
    <div className="flex flex-col md:flex-row h-full overflow-hidden bg-background">
      {/* ── Sidebar Navigation ── */}
      <div className="md:w-[240px] lg:w-[280px] shrink-0 border-b md:border-b-0 md:border-r border-border bg-card/50 overflow-x-auto md:overflow-y-auto no-scrollbar">
        <div className="p-4 md:p-6">
          <h1 className="text-[20px] font-semibold tracking-tight text-foreground hidden md:block mb-6">
            Configurações
          </h1>
          
          {/* Mobile Tab List (Horizontal Scroll) */}
          <div className="md:hidden flex items-center gap-2" role="tablist">
            {tabs.map(tab => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-2 h-10 px-4 rounded-full text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-foreground text-background shadow-sm'
                      : 'bg-muted/50 text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  <tab.icon className={`h-4 w-4 ${active ? '' : 'opacity-70'}`} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Desktop Tab List (Vertical List) */}
          <nav className="hidden md:flex flex-col gap-1">
            {tabs.map((tab, idx) => {
              const active = activeTab === tab.key;
              // Grouping headers
              return (
                <div key={tab.key}>
                  {idx === 0 && <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/60 px-3 mb-2">Pessoal</p>}
                  {idx === 3 && <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/60 px-3 mb-2 mt-6">Workspace</p>}
                  {idx === 5 && <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/60 px-3 mb-2 mt-6">Avançado</p>}
                  
                  <button
                    onClick={() => setActiveTab(tab.key)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[8px] text-[13px] font-medium transition-all duration-200 ${
                      active
                        ? 'bg-primary/10 text-primary font-semibold'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    <tab.icon className={`h-4 w-4 ${active ? 'text-primary' : 'text-muted-foreground/70'}`} />
                    {tab.label}
                  </button>
                </div>
              );
            })}
          </nav>
        </div>
      </div>

      {/* ── Content Area ── */}
      <div className="flex-1 overflow-y-auto bg-background/50">
        <div className="max-w-4xl mx-auto px-4 py-6 md:px-8 md:py-10 pb-24 md:pb-12">
          {/* Header Mobile Title */}
          <div className="md:hidden mb-6">
            <h2 className="text-xl font-bold text-foreground">
              {tabs.find(t => t.key === activeTab)?.label}
            </h2>
          </div>

          <AnimatePresence mode="wait">
            {renderActiveTab()}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
