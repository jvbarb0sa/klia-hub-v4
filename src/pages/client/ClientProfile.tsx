import { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import { useAuth } from '@/components/AuthProvider';
import ProfileEditDrawer from '@/components/profile/ProfileEditDrawer';
import { ProfileAccountTab } from '@/components/profile/ProfileAccountTab';
import { ProfilePreferencesTab } from '@/components/profile/ProfilePreferencesTab';
import { ProfileSecurityTab } from '@/components/profile/ProfileSecurityTab';
import { LoadingState } from '@/components/loading/LoadingState';
import { Settings, Shield, User } from 'lucide-react';
import { motion } from 'framer-motion';

const fadeUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: 'easeOut' } },
};

export default function ClientProfile() {
  const { user, profile } = useAuth();
  const { theme, setTheme } = useTheme();

  const profileName = profile?.full_name || user?.user_metadata?.full_name || '';
  const profileTitle = profile?.title || user?.user_metadata?.title || '';
  const profileAvatar = profile?.avatar_url || null;
  const profileEmail = user?.email || '';
  const profilePhone = profile?.phone || '';
  const initials = profileName.split(' ').filter(Boolean).map((w: string) => w[0]).join('').toUpperCase().slice(0, 2) || '??';

  const [activeTab, setActiveTab] = useState<'account' | 'preferences' | 'security'>('account');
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
    { key: 'account' as const, label: 'Minha conta', icon: User },
    { key: 'preferences' as const, label: 'Preferências', icon: Settings },
    { key: 'security' as const, label: 'Segurança', icon: Shield },
  ];

  if (!ready) return <LoadingState variant="profile" audience="client" />;

  return (
    <>
      <motion.div className="min-h-full bg-background" initial="initial" animate="animate">
        <div className="w-full max-w-full p-5 md:p-8 box-border space-y-4">
          <motion.div className="flex items-end justify-between border-b border-border pb-3" variants={fadeUp} initial="initial" animate="animate">
            <div>
              <h1 className="text-[28px] font-semibold tracking-[-0.02em] leading-none text-foreground">Minha conta</h1>
              <p className="text-[12px] text-muted-foreground mt-0.5">{profileEmail || 'perfil pessoal'}</p>
            </div>
            <div className="flex">
              {tabs.map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-1.5 h-8 px-3 text-[12px] -mb-px border-b transition-colors ${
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

          <motion.div variants={fadeUp} initial="initial" animate="animate">
            {activeTab === 'account' && (
              <ProfileAccountTab
                profileName={profileName}
                profileEmail={profileEmail}
                profilePhone={profilePhone}
                profileTitle={profileTitle}
                profileAvatar={profileAvatar}
                initials={initials}
                onEditOpen={() => setEditOpen(true)}
              />
            )}

            {activeTab === 'preferences' && (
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
            )}

            {activeTab === 'security' && (
              <ProfileSecurityTab profileEmail={profileEmail} />
            )}
          </motion.div>
        </div>
      </motion.div>

      <ProfileEditDrawer open={editOpen} onOpenChange={setEditOpen} />
    </>
  );
}
