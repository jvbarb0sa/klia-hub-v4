import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { Suspense, lazy } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DataProvider } from "@/components/DataProvider";
import { AuthProvider } from "@/components/AuthProvider";
import { PWAUpdater } from "@/components/PWAUpdater";
import { NetworkIndicator } from "@/components/NetworkIndicator";
import { OfflineSyncManager } from "@/components/OfflineSyncManager";
import ProtectedRoute from "@/components/ProtectedRoute";
import { OmniGuard } from "@/components/omni/OmniGuard";
import { MaintenanceGate } from "@/components/omni/MaintenanceGate";
import { GlobalErrorBoundary } from "@/components/GlobalErrorBoundary";

// Public / auth pages — lazy
const Login = lazy(() => import("./pages/Login"));
const NotFound = lazy(() => import("./pages/NotFound"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Activate = lazy(() => import("./pages/Activate"));
const DesignSystem = lazy(() => import("./pages/DesignSystem"));
const Install = lazy(() => import("./pages/Install"));
const ClientNDA = lazy(() => import("./pages/client/ClientNDA"));
const MobileUpload = lazy(() => import("./pages/MobileUpload"));
const EstoqueCheckin = lazy(() => import("./pages/EstoqueCheckin"));
const PrivacyPolicy = lazy(() => import("./pages/public/PrivacyPolicy"));
const TermsOfUse = lazy(() => import("./pages/public/TermsOfUse"));
const LgpdRights = lazy(() => import("./pages/public/LgpdRights"));
const OAuthConsent = lazy(() => import("./pages/OAuthConsent"));
const Support = lazy(() => import("./pages/Support"));

// Layouts — lazy
const InternalLayout = lazy(() => import("./layouts/InternalLayout"));
const ClientLayout = lazy(() => import("./layouts/ClientLayout"));

// Eager: rota index pós-login (sem flicker no boot do portal)
import InternalDashboard from "./pages/internal/InternalDashboard";
import ClientDashboard from "./pages/client/ClientDashboard";

// Lazy: demais rotas — code-split por página, chunk fica em cache após o 1º acesso
const InternalProjects = lazy(() => import("./pages/internal/InternalProjects"));
const InternalProjectDetail = lazy(() => import("./pages/internal/InternalProjectDetail"));
const InternalProfile = lazy(() => import("./pages/internal/InternalProfile"));
const InternalCosts = lazy(() => import("./pages/internal/InternalCosts"));
const InternalTeam = lazy(() => import("./pages/internal/InternalTeam"));
const InternalTimeline = lazy(() => import("./pages/internal/InternalTimeline"));
const InternalUsers = lazy(() => import("./pages/internal/InternalUsers"));
const InternalSettings = lazy(() => import("./pages/internal/InternalSettings"));
const InternalClients = lazy(() => import("./pages/internal/InternalClients"));
const InternalChat = lazy(() => import("./pages/internal/InternalChat"));
const InternalAnalytics = lazy(() => import("./pages/internal/InternalAnalytics"));
const InternalDevLog = lazy(() => import("./pages/internal/InternalDevLog"));
const InternalProjectFinancial = lazy(() => import("./pages/internal/InternalProjectFinancial"));
const InternalAgenda = lazy(() => import("./pages/internal/InternalAgenda"));
const InternalDsAudit = lazy(() => import("./pages/internal/InternalDsAudit"));
const InternalComingSoon = lazy(() => import("./pages/internal/InternalComingSoon"));
const InternalMaterials = lazy(() => import("./pages/internal/InternalMaterials"));
const InternalSupplyProjects = lazy(() => import("./pages/internal/InternalSupplyProjects"));
const InternalPurchases = lazy(() => import("./pages/internal/InternalPurchases"));
const InternalEstoque = lazy(() => import("./pages/internal/InternalEstoque"));
const InternalImportar = lazy(() => import("./pages/internal/InternalImportar"));
const InternalSignals = lazy(() => import("./pages/internal/InternalSignals"));
// O.M.N.I. — centro de comando. Fica em chunk próprio: quem não é admin nunca o baixa.
const OmniHQ = lazy(() => import("./pages/internal/OmniHQ"));
const ClientProjects = lazy(() => import("./pages/client/ClientProjects"));
const ClientProjectDetail = lazy(() => import("./pages/client/ClientProjectDetail"));
const ClientDocuments = lazy(() => import("./pages/client/ClientDocuments"));
const ClientTeam = lazy(() => import("./pages/client/ClientTeam"));
const ClientTimeline = lazy(() => import("./pages/client/ClientTimeline"));
const ClientWeeklySummary = lazy(() => import("./pages/client/ClientWeeklySummary"));
const ClientProfile = lazy(() => import("./pages/client/ClientProfile"));
const ClientSettings = lazy(() => import("./pages/client/ClientSettings"));
const ClientApprovalsPage = lazy(() => import("./pages/client/ClientApprovalsPage"));
const ClientTickets = lazy(() => import("./pages/client/ClientTickets"));


import { queryClient } from "@/lib/queryClient";

import { KliaLoader } from "@/components/loading/KliaLoader";

const SuspenseFallback = () => (
  <KliaLoader fullScreen text="Sincronizando..." />
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <GlobalErrorBoundary>
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem storageKey="kl-theme">
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <div className="flex flex-col h-[100dvh] w-full overflow-hidden">
            <PWAUpdater />
            <NetworkIndicator />
            <OfflineSyncManager />
            <div className="flex-1 min-h-0 w-full relative">
              <BrowserRouter>
                <AuthProvider>
                  <MaintenanceGate>
                  <Suspense fallback={<SuspenseFallback />}>
                <Routes>
                  <Route path="/" element={<Navigate to="/login" replace />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/activate" element={<Activate />} />
                  <Route path="/design-system" element={<DesignSystem />} />
                  <Route path="/politica-de-privacidade" element={<PrivacyPolicy />} />
                  <Route path="/termos-de-uso" element={<TermsOfUse />} />
                  <Route path="/direitos-lgpd" element={<LgpdRights />} />
                  <Route path="/install" element={<Install />} />
                  <Route path="/suporte" element={<Support />} />
                  <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />

                  {/* O.M.N.I. — fora do InternalLayout (tela cheia, sem sidebar) e antes
                      de /internal para que /internal/hq não caia no layout normal.
                      OmniGuard devolve o 404 real para quem não é admin. */}
                  <Route path="/internal/hq" element={
                    <ProtectedRoute expectedPortal="internal">
                      <OmniGuard>
                        <OmniHQ />
                      </OmniGuard>
                    </ProtectedRoute>
                  } />

                  <Route path="/internal" element={
                    <ProtectedRoute expectedPortal="internal">
                      <DataProvider>
                        <InternalLayout />
                      </DataProvider>
                    </ProtectedRoute>
                  }>
                    <Route index element={<Navigate to="/internal/dashboard" replace />} />
                    <Route path="dashboard" element={<InternalDashboard />} />
                    <Route path="projects" element={<InternalProjects />} />
                    <Route path="projects/:id" element={<InternalProjectDetail />} />
                    <Route path="projects/:id/financial" element={<InternalProjectFinancial />} />
                    <Route path="costs" element={<InternalCosts />} />
                    <Route path="team" element={<InternalTeam />} />
                    <Route path="timeline" element={<InternalTimeline />} />
                    <Route path="users" element={<InternalUsers />} />
                    <Route path="clients" element={<InternalClients />} />
                    <Route path="settings" element={<InternalSettings />} />
                    <Route path="profile" element={<InternalProfile />} />
                    <Route path="chat" element={<InternalChat />} />
                    <Route path="chat/:conversationId" element={<InternalChat />} />
                    <Route path="analytics" element={<InternalAnalytics />} />
                    <Route path="dev-log" element={<InternalDevLog />} />
                    <Route path="agenda" element={<InternalAgenda />} />
                    <Route path="social-hub" element={<InternalComingSoon />} />
                    <Route path="ds-audit" element={<InternalDsAudit />} />
                    <Route path="signals" element={<InternalSignals />} />
                    <Route path="proposals" element={<InternalComingSoon />} />
                    <Route path="project-reader" element={<InternalComingSoon />} />
                    <Route path="materials" element={<InternalSupplyProjects />} />
                    <Route path="materials/:id" element={<InternalMaterials />} />
                    <Route path="purchases" element={<InternalPurchases />} />
                    <Route path="estoque" element={<InternalEstoque />} />
                    <Route path="importar" element={<InternalImportar />} />
                    <Route path="inventory" element={<InternalComingSoon />} />
                    <Route path="proposals/import" element={<InternalComingSoon />} />
                  </Route>

                  <Route path="/client" element={
                    <ProtectedRoute expectedPortal="client">
                      <DataProvider>
                        <ClientLayout />
                      </DataProvider>
                    </ProtectedRoute>
                  }>
                    <Route index element={<Navigate to="/client/dashboard" replace />} />
                    <Route path="dashboard" element={<ClientDashboard />} />
                    <Route path="projects" element={<ClientProjects />} />
                    <Route path="projects/:id" element={<ClientProjectDetail />} />
                    <Route path="documents" element={<ClientDocuments />} />
                    <Route path="team" element={<ClientTeam />} />
                    <Route path="tickets" element={<ClientTickets />} />
                    <Route path="timeline" element={<ClientTimeline />} />
                    <Route path="weekly-summary" element={<ClientWeeklySummary />} />
                    <Route path="approvals" element={<ClientApprovalsPage />} />
                    <Route path="settings" element={<ClientSettings />} />
                    <Route path="profile" element={<ClientProfile />} />
                    <Route path="nda" element={<ClientNDA />} />

                  </Route>

                  <Route path="/upload-mobile/:token" element={<MobileUpload />} />
                  <Route path="/estoque/checkin/:codigo" element={<EstoqueCheckin />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
              </MaintenanceGate>
            </AuthProvider>
          </BrowserRouter>
            </div>
          </div>
        </TooltipProvider>
      </ThemeProvider>
    </GlobalErrorBoundary>
  </QueryClientProvider>
);

export default App;
