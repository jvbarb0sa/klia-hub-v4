import { useState, useEffect } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { motion } from 'framer-motion';
import { User, Settings, Shield, Users, CreditCard, Code, Activity, Plug } from 'lucide-react';

import AccountTab from '@/components/settings/AccountTab';
import PreferencesTab from '@/components/settings/PreferencesTab';
import SecurityTab from '@/components/settings/SecurityTab';
import TeamTab from '@/components/settings/TeamTab';
import ApiTab from '@/components/settings/ApiTab';
import AuditTab from '@/components/compliance/AuditTab';
import IntegrationsTab from '@/components/settings/IntegrationsTab';
import { LoadingState } from '@/components/loading/LoadingState';

type TabKey = 'account' | 'preferences' | 'security' | 'team' | 'compliance' | 'api' | 'integrations';

const fadeUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: 'easeOut' } },
};

export default function InternalProfile() {
  const { user, profile } = useAuth();
  const profileEmail = user?.email || '';

  const [activeTab, setActiveTab] = useState<TabKey>('account');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 120);
    return () => clearTimeout(t);
  }, []);

  const tabs = [
    { key: 'account' as TabKey, label: 'Minha conta', icon: User },
    { key: 'preferences' as TabKey, label: 'Preferências', icon: Settings },
    { key: 'security' as TabKey, label: 'Segurança & 2FA', icon: Shield },
    { key: 'team' as TabKey, label: 'Equipe', icon: Users },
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
      case 'api': return <ApiTab />;
      case 'compliance': return <AuditTab />;
      case 'integrations': return <IntegrationsTab />;
      default: return null;
    }
  };

  if (!ready) return <LoadingState variant="profile" audience="internal" />;

  return (
    <motion.div className="min-h-full bg-background" initial="initial" animate="animate">
      <div className="w-full max-w-full p-5 md:p-8 box-border space-y-4">
        
        {/* Header Superior com Título e Abas */}
        <motion.div className="flex flex-col xl:flex-row xl:items-end justify-between border-b border-border pb-3 gap-4" variants={fadeUp} initial="initial" animate="animate">
          <div className="shrink-0">
            <h1 className="text-[28px] font-semibold tracking-[-0.02em] leading-none text-foreground">Configurações</h1>
            <p className="text-[12px] text-muted-foreground mt-1">{profileEmail || 'Workspace Settings'}</p>
          </div>
          
          {/* Scroll Horizontal Invísivel para as 7 abas */}
          <div className="flex overflow-x-auto no-scrollbar -mb-[13px] pb-3 xl:pb-0 xl:-mb-px">
            {tabs.map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-1.5 h-8 px-3 text-[12px] -mb-px border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.key
                    ? 'font-medium text-foreground border-b-foreground'
                    : 'text-muted-foreground border-b-transparent hover:text-foreground'
                }`}
              >
                <tab.icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Content Area */}
        <motion.div variants={fadeUp} initial="initial" animate="animate" className="pt-2 pb-12">
          {renderActiveTab()}
        </motion.div>

      </div>
    </motion.div>
  );
}
