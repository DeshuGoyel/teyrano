import { NotificationsView } from './components/views/NotificationsView';
import { OwnerIntakeView } from './components/views/OwnerIntakeView';
import React, { Suspense, useState } from 'react';

// The three heaviest views load on demand: DealRoom and CRM pull collaboration
// and kanban code most sessions never open, and PropertyDiscovery duplicates the
// public browse surface. Suspense keeps the shell mounted while they stream in.
const PropertyDiscoveryView = React.lazy(() =>
  import('./components/views/PropertyDiscoveryView').then((m) => ({ default: m.PropertyDiscoveryView })),
);
const RealEstateCRMView = React.lazy(() =>
  import('./components/views/RealEstateCRMView').then((m) => ({ default: m.RealEstateCRMView })),
);
const DealRoomView = React.lazy(() =>
  import('./components/views/DealRoomView').then((m) => ({ default: m.DealRoomView })),
);
import { ListingRequestsView } from './components/views/ListingRequestsView';
import { useApp } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { isViewEnabled } from './lib/labs';
import { NotEnabledView } from './components/views/NotEnabledView';
import { AIAgentChatView } from './components/views/AIAgentChatView';
import { MonetizationEngineView } from './components/views/MonetizationEngineView';
import { FamilyDecisionRoomView } from './components/views/FamilyDecisionRoomView';
import { SafetyPrivacyDeskView } from './components/views/SafetyPrivacyDeskView';
import { GlobalInvestmentView } from './components/views/GlobalInvestmentView';
import { DashboardView } from './components/views/DashboardView';
import { KnowledgeLibraryView } from './components/views/KnowledgeLibraryView';
import { YouTubeResearchView } from './components/views/YouTubeResearchView';
import { ChatView } from './components/views/ChatView';
import { TasksView } from './components/views/TasksView';
import { ReportsView } from './components/views/ReportsView';
import { MemoryView } from './components/views/MemoryView';
import { AutomationsView } from './components/views/AutomationsView';
import { AdminSettingsView } from './components/views/AdminSettingsView';
import { ProfileView } from './components/views/ProfileView';
import { LoginView } from './components/views/LoginView';
import { PasswordRecoveryView, recoveryToken } from './components/views/PasswordRecoveryView';
import { PoAAttestationTrackerView } from './components/views/PoAAttestationTrackerView';
import { PublicPassportVerifyView } from './components/views/PublicPassportVerifyView';

export const App: React.FC = () => {
  const { activeTab, user, initialized, logout } = useApp();
  const [recovery, setRecovery] = useState(() => {
    const token = recoveryToken();
    return { active: Boolean(token) || window.location.hash.startsWith('#/reset-password'), token };
  });

  const isVerifyHash = window.location.hash.startsWith('#/verify');
  const verifyPassportParam = isVerifyHash
    ? decodeURIComponent(window.location.hash.replace('#/verify', '').replace(/^\//, ''))
    : '';

  if (isVerifyHash) {
    return (
      <div className="min-h-screen bg-[#FDFCFB]">
        <PublicPassportVerifyView initialPassportNumber={verifyPassportParam} />
      </div>
    );
  }

  if (recovery.active) return <PasswordRecoveryView initialToken={recovery.token} onBack={() => {
    if (user) void logout();
    window.history.replaceState(null, '', `${window.location.pathname}#/properties`);
    setRecovery({ active: false, token: null });
  }} />;

  if (!initialized) {
    return (
      <div className="min-h-screen w-full bg-[#FFFFFF] flex items-center justify-center text-xs text-[#5C615D]">
        Restoring session…
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  const renderActiveView = () => {
    // R1: the nav hides disabled views, but a hash link or bookmark can still
    // land on one. It renders an honest "not enabled" panel, never the module.
    if (!isViewEnabled(activeTab)) {
      return <NotEnabledView tab={activeTab} />;
    }
    switch (activeTab) {
      case 'properties':
        return <PropertyDiscoveryView />;
      case 'ai-agent':
        return <AIAgentChatView />;
      case 'notifications':
        return <NotificationsView />;
      case 'owner-intake':
        return <OwnerIntakeView />;
      case 'listing-requests':
        return <ListingRequestsView />;
      case 'crm':
        return <RealEstateCRMView />;
      case 'deal-room':
        return <DealRoomView />;
      case 'monetization':
        return <MonetizationEngineView />;
      case 'family-room':
        return <FamilyDecisionRoomView />;
      case 'safety-desk':
        return <SafetyPrivacyDeskView />;
      case 'invest':
        return <GlobalInvestmentView />;
      case 'poa-attestation':
        return <PoAAttestationTrackerView />;
      case 'dashboard':
        return <DashboardView />;
      case 'library':
        return <KnowledgeLibraryView />;
      case 'youtube':
        return <YouTubeResearchView />;
      case 'chat':
        return <ChatView />;
      case 'tasks':
        return <TasksView />;
      case 'reports':
        return <ReportsView />;
      case 'memory':
        return <MemoryView />;
      case 'automations':
        return <AutomationsView />;
      case 'settings':
        return <AdminSettingsView />;
      case 'profile':
        return <ProfileView />;
      default:
        return <PropertyDiscoveryView />;
    }
  };

  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="flex items-center justify-center p-10" role="status" aria-live="polite">
            <span className="text-sm text-slate-500">Loading…</span>
          </div>
        }
      >
        {renderActiveView()}
      </Suspense>
    </AppShell>
  );
};
