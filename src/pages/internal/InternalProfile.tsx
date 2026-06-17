import { useState, useEffect } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { motion, AnimatePresence } from 'framer-motion';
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
  exit: { opacity: 0, y: -12, transition: { duration: 0.2, ease: 'easeIn' } }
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
    <div className="min-h-full bg-background">
      <div className="w-full max-w-7xl mx-auto p-5 md:p-8 box-border flex flex-col md:flex-row gap-8 lg:gap-12">
        
        {/* Left Sidebar Menu */}
        <motion.div 
          className="w-full md:w-64 shrink-0 flex flex-col gap-6"
          variants={fadeUp} 
          initial="initial" 
          animate="animate"
        >
          <div>
            <h1 className="text-[28px] font-semibold tracking-[-0.02em] leading-none text-foreground">Configurações</h1>
            <p className="text-[13px] text-muted-foreground mt-2">{profileEmail || 'Workspace Settings'}</p>
          </div>
          
          <nav className="flex flex-col gap-1 border-t border-border pt-4 md:border-t-0 md:pt-0">
            {tabs.map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-3 px-3 py-2.5 text-[13px] rounded-md transition-colors text-left ${
                  activeTab === tab.key
                    ? 'font-medium bg-muted text-foreground'
                    : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                }`}
              >
                <tab.icon className={`h-4 w-4 shrink-0 ${activeTab === tab.key ? 'text-foreground' : 'text-muted-foreground'}`} />
                {tab.label}
              </button>
            ))}
          </nav>
        </motion.div>

        {/* Right Content Area */}
        <div className="flex-1 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div 
              key={activeTab} 
              variants={fadeUp} 
              initial="initial" 
              animate="animate" 
              exit="exit"
              className="pb-12"
            >
              {renderActiveTab()}
            </motion.div>
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
}
