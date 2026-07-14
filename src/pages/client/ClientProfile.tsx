import { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import { useAuth } from '@/components/AuthProvider';
import ProfileEditDrawer from '@/components/profile/ProfileEditDrawer';
import { ProfileAccountTab } from '@/components/profile/ProfileAccountTab';
import { ProfilePreferencesTab } from '@/components/profile/ProfilePreferencesTab';
import { ProfileSecurityTab } from '@/components/profile/ProfileSecurityTab';
import { SettingsLegalLinks } from '@/components/settings/SettingsLegalLinks';
import { LoadingState } from '@/components/loading/LoadingState';
import { Settings, Shield, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const fadeUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: 'easeOut' } },
  exit: { opacity: 0, y: -12, transition: { duration: 0.2, ease: 'easeIn' } }
};

type TabKey = 'account' | 'preferences' | 'security';

export default function ClientProfile() {
  const { user, profile } = useAuth();
  const { theme, setTheme } = useTheme();

  const profileName = profile?.full_name || user?.user_metadata?.full_name || '';
  const profileTitle = profile?.title || user?.user_metadata?.title || '';
  const profileAvatar = profile?.avatar_url || null;
  const profileEmail = user?.email || '';
  const profilePhone = profile?.phone || '';
  const initials = profileName.split(' ').filter(Boolean).map((w: string) => w[0]).join('').toUpperCase().slice(0, 2) || '??';

  const [activeTab, setActiveTab] = useState<TabKey>('account');
  const [editOpen, setEditOpen] = useState(false);
  const [language, setLanguage] = useState('pt-BR');
  const [timezone, setTimezone] = useState('america-sao-paulo');
  const [dailySummary, setDailySummary] = useState(true);
  const [notifications, setNotifications] = useState({ push: true, sms: false, email: true });

  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 120);
    return () => clearTimeout(t);
  }, []);

  const tabs = [
    { key: 'account' as TabKey, label: 'Minha conta', icon: User },
    { key: 'preferences' as TabKey, label: 'Preferências', icon: Settings },
    { key: 'security' as TabKey, label: 'Segurança', icon: Shield },
  ];

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'account': return (
        <ProfileAccountTab
          profileName={profileName}
          profileEmail={profileEmail}
          profilePhone={profilePhone}
          profileTitle={profileTitle}
          profileAvatar={profileAvatar}
          initials={initials}
          onEditOpen={() => setEditOpen(true)}
        />
      );
      case 'preferences': return (
        <ProfilePreferencesTab
          theme={theme}
          setTheme={setTheme}
          language={language}
          setLanguage={setLanguage}
          timezone={timezone}
          setTimezone={setTimezone}
          dailySummary={dailySummary}
          setDailySummary={setDailySummary}
          notifications={notifications}
          setNotifications={setNotifications}
        />
      );
      case 'security': return (
        <ProfileSecurityTab profileEmail={profileEmail} />
      );
      default: return null;
    }
  };

  if (!ready) return <LoadingState variant="profile" audience="client" />;

  return (
    <>
      <div className="flex flex-col md:flex-row h-full overflow-hidden bg-background">
        {/* ── Sidebar Navigation ── */}
        <div className="md:w-[240px] lg:w-[280px] shrink-0 border-b md:border-b-0 md:border-r border-border bg-card/50 overflow-x-auto md:overflow-y-auto no-scrollbar">
          <div className="p-4 md:p-6">
            <h1 className="text-[20px] font-semibold tracking-tight text-foreground hidden md:block mb-6">
              Minha conta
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
                    className={`flex items-center gap-2 h-11 md:h-10 px-4 rounded-full text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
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
                return (
                  <div key={tab.key}>
                    {idx === 0 && <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground px-3 mb-2">Pessoal</p>}
                    
                    <button
                      onClick={() => setActiveTab(tab.key)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[6px] text-[13px] font-medium transition-all duration-200 ${
                        active
                          ? 'bg-primary/10 text-primary font-semibold'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      }`}
                    >
                      <tab.icon className={`h-4 w-4 ${active ? 'text-primary' : 'text-muted-foreground'}`} />
                      {tab.label}
                    </button>
                  </div>
                );
              })}
            </nav>

            <div className="hidden md:block">
              <SettingsLegalLinks />
            </div>
          </div>
        </div>

        {/* ── Content Area ── */}
        <div className="flex-1 overflow-y-auto bg-background/50">
          <div className="w-full px-4 py-6 md:px-8 md:py-10 pb-24 md:pb-12">
            {/* Header Mobile Title */}
            <div className="md:hidden mb-6">
              <h2 className="text-xl font-bold text-foreground">
                {tabs.find(t => t.key === activeTab)?.label}
              </h2>
            </div>

            <AnimatePresence mode="wait">
              <motion.div 
                key={activeTab} 
                variants={fadeUp} 
                initial="initial" 
                animate="animate" 
                exit="exit"
              >
                {renderActiveTab()}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      <ProfileEditDrawer open={editOpen} onOpenChange={setEditOpen} />
    </>
  );
}
