import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, Workspace, Role } from '../types/api';
import { TeyranoRole, GlobalHub, CurrencyCode } from '../types/propertyOS';
import { api } from '../services/apiClient';
import { errorMessage } from '../lib/errors';

export type NavTab =
  | 'properties'
  | 'ai-agent'
  | 'notifications'
  | 'owner-intake'
  | 'listing-requests'
  | 'crm'
  | 'deal-room'
  | 'monetization'
  | 'family-room'
  | 'safety-desk'
  | 'invest'
  | 'dashboard'
  | 'library'
  | 'youtube'
  | 'chat'
  | 'tasks'
  | 'reports'
  | 'memory'
  | 'automations'
  | 'settings'
  | 'profile'
  | 'poa-attestation';

const KNOWN_TABS: readonly NavTab[] = [
  'properties', 'ai-agent', 'notifications', 'owner-intake', 'listing-requests', 'crm', 'deal-room', 'monetization', 'family-room',
  'safety-desk', 'invest', 'dashboard', 'library', 'youtube', 'chat', 'tasks',
  'reports', 'memory', 'automations', 'settings', 'profile', 'poa-attestation',
];

/**
 * Minimal `#/<tab>` routing: deep links and bookmarks land on the view they name
 * (or the honest "not enabled" panel when its labs module is off). The hash only
 * selects a view; it never changes authentication or workspace authorization.
 */
export function initialTabFromHash(hash: string): NavTab {
  const match = /^#\/?([a-z-]+)$/.exec(hash || '');
  const tab = match?.[1] as NavTab | undefined;
  return tab && KNOWN_TABS.includes(tab) ? tab : 'properties';
}

interface AppContextType {
  user: User | null;
  role: Role;
  teyranoRole: TeyranoRole;
  selectedHub: GlobalHub;
  selectedCurrency: CurrencyCode;
  workspaces: Workspace[];
  currentWorkspace: Workspace | null;
  activeTab: NavTab;
  /** True once the initial session-restore attempt has finished. */
  initialized: boolean;
  setActiveTab: (tab: NavTab) => void;
  setTeyranoRole: (role: TeyranoRole) => void;
  setSelectedHub: (hub: GlobalHub) => void;
  setSelectedCurrency: (curr: CurrencyCode) => void;
  setCurrentWorkspace: (ws: Workspace | null) => void;
  setRole: (role: Role) => void;
  login: (email: string, password: string, preferredRole?: TeyranoRole) => Promise<void>;
  completeGoogleLogin: (code: string) => Promise<void>;
  register: (
    email: string,
    name: string,
    password: string,
    consent?: {
      accepted_terms?: boolean;
      accepted_privacy_notice?: boolean;
      optional_ai_memory_opt_in?: boolean;
      optional_marketing_opt_in?: boolean;
    },
    preferredRole?: TeyranoRole
  ) => Promise<void>;
  loginAs: (role: Role) => Promise<void>;
  updateProfile: (patch: { name?: string; phone?: string }) => Promise<void>;
  logout: () => Promise<void>;
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // No seeded mock user/workspaces: an unauthenticated session stays empty and
  // the app shows a real sign-in gate instead of pretending to be logged in.
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role>('viewer');
  const [teyranoRole, setTeyranoRoleState] = useState<TeyranoRole>(() => {
    return (localStorage.getItem('teyrano_role') as TeyranoRole) || 'buyer';
  });
  const [selectedHub, setSelectedHub] = useState<GlobalHub>('all');
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>('INR');
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [currentWorkspace, setCurrentWorkspaceState] = useState<Workspace | null>(null);
  const [activeTab, setActiveTabState] = useState<NavTab>(() => initialTabFromHash(window.location.hash));
  const [initialized, setInitialized] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const setActiveTab = useCallback((tab: NavTab) => {
    setActiveTabState((prev) => {
      if (tab === prev) return prev;
      const nextHash = `#/${tab}`;
      if (window.location.hash !== nextHash) window.history.pushState(null, '', nextHash);
      return tab;
    });
  }, []);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  };

  const setTeyranoRole = useCallback((newRole: TeyranoRole, targetTab?: NavTab) => {
    setTeyranoRoleState(newRole);
    localStorage.setItem('teyrano_role', newRole);
    if (targetTab) {
      setActiveTab(targetTab);
    } else {
      setActiveTabState((currTab) => {
        if (currTab === 'profile' || currTab === 'settings' || currTab === 'memory' || currTab === 'dashboard') {
          return currTab;
        }
        if (newRole === 'agent' && currTab !== 'crm' && currTab !== 'deal-room') {
          return 'crm';
        }
        if ((newRole === 'buyer' || newRole === 'investor') && currTab === 'crm') {
          return 'properties';
        }
        if ((newRole === 'seller' || newRole === 'builder') && currTab === 'crm') {
          return 'properties';
        }
        return currTab;
      });
    }
  }, [setActiveTab]);

  /**
   * The one place a tenant is switched. The role is re-derived from the
   * membership the API returned, and the API client is told which workspace to
   * send as X-Workspace-Id so tenant-scoped routers (wallet, verifications)
   * never silently resolve to a different workspace the user also belongs to.
   */
  const setCurrentWorkspace = useCallback((ws: Workspace | null) => {
    setCurrentWorkspaceState(ws);
    setRole(ws?.role ?? 'viewer');
    api.setActiveWorkspace(ws?.id ?? null);
  }, []);

  useEffect(() => {
    const restoreTabFromUrl = () => setActiveTabState(initialTabFromHash(window.location.hash));
    window.addEventListener('popstate', restoreTabFromUrl);
    window.addEventListener('hashchange', restoreTabFromUrl);
    return () => {
      window.removeEventListener('popstate', restoreTabFromUrl);
      window.removeEventListener('hashchange', restoreTabFromUrl);
    };
  }, []);

  const applySession = useCallback((profile: User, wsList: Workspace[], preferredRole?: TeyranoRole) => {
    setUser(profile);
    setWorkspaces(wsList);
    setCurrentWorkspace(wsList[0] ?? null);

    let roleToSet: TeyranoRole = preferredRole || 'buyer';
    const lowerEmail = (profile.email || '').toLowerCase();
    const isAdmin = Boolean(profile.is_admin || lowerEmail.includes('admin'));

    if (!preferredRole) {
      if (isAdmin) {
        roleToSet = 'admin';
      } else if (lowerEmail.includes('agent') || lowerEmail.includes('broker')) {
        roleToSet = 'agent';
      } else if (lowerEmail.includes('owner') || lowerEmail.includes('seller') || lowerEmail.includes('builder')) {
        roleToSet = 'seller';
      } else if (lowerEmail.includes('buyer') || lowerEmail.includes('investor')) {
        roleToSet = 'buyer';
      } else {
        roleToSet = (localStorage.getItem('teyrano_role') as TeyranoRole) || 'buyer';
      }
    }

    setTeyranoRoleState(roleToSet);
    localStorage.setItem('teyrano_role', roleToSet);

    if (preferredRole) {
      if (roleToSet === 'admin') {
        setActiveTab('settings');
      } else if (roleToSet === 'agent') {
        setActiveTab('crm');
      } else {
        setActiveTab('properties');
      }
    } else {
      const hashTab = initialTabFromHash(window.location.hash);
      if (window.location.hash && hashTab && hashTab !== 'properties') {
        setActiveTab(hashTab);
      } else if (roleToSet === 'admin') {
        setActiveTab('settings');
      } else if (roleToSet === 'agent') {
        setActiveTab('crm');
      } else {
        setActiveTab('properties');
      }
    }
  }, [setCurrentWorkspace, setActiveTab]);

  const hydrateAuthenticatedSession = async (operation: 'login' | 'register', name?: string, preferredRole?: TeyranoRole) => {
    try {
      const [profile, existingWorkspaces] = await Promise.all([api.getMe(), api.getWorkspaces()]);
      let wsList = existingWorkspaces;
      if (operation === 'register' && wsList.length === 0) {
        try {
          wsList = [await api.createWorkspace(`${name || 'Personal'} Workspace`)];
        } catch (error) {
          console.warn('[auth] Could not create a default workspace:', error);
        }
      }
      applySession(profile, wsList, preferredRole);
    } catch (error) {
      // Credential exchange succeeded, but the account screen could not be built.
      // Revoke what we can and clear the browser session so the UI never looks signed
      // in with a token that failed its profile/workspace bootstrap.
      void api.logout();
      const reason = errorMessage(error, 'The account details could not be loaded.');
      const explanation = operation === 'register'
        ? 'Your account was created, but sign-in could not be completed. Please sign in with the new account.'
        : 'Your credentials were accepted, but the account workspace could not be loaded. Please try again.';
      throw new Error(`${explanation} ${reason}`);
    }
  };

  useEffect(() => {
    // Restore an existing session from the stored token, if any. A stale/invalid
    // token is discarded rather than producing a phantom signed-in state.
    const restore = async () => {
      if (!api.getToken()) {
        setInitialized(true);
        return;
      }
      try {
        const [profile, wsList] = await Promise.all([api.getMe(), api.getWorkspaces()]);
        applySession(profile, wsList);
      } catch (e) {
        api.setToken(null);
        console.warn('[auth] Could not restore session; signed out.', e);
      } finally {
        setInitialized(true);
      }
    };
    restore();
  }, [applySession]);

  const login = async (email: string, password: string, preferredRole?: TeyranoRole) => {
    await api.login(email, password);
    await hydrateAuthenticatedSession('login', undefined, preferredRole);
  };

  const completeGoogleLogin = async (code: string) => {
    await api.completeGoogleLogin(code);
    await hydrateAuthenticatedSession('login');
  };

  const register = async (
    email: string,
    name: string,
    password: string,
    consent?: {
      accepted_terms?: boolean;
      accepted_privacy_notice?: boolean;
      optional_ai_memory_opt_in?: boolean;
      optional_marketing_opt_in?: boolean;
    },
    preferredRole?: TeyranoRole
  ) => {
    await api.register(email, name, password, consent);
    await hydrateAuthenticatedSession('register', name, preferredRole);
  };

  const loginAs = async (selectedRole: Role) => {
    // Demo helper: real sign-in against the seeded accounts. Failures surface
    // honestly instead of silently promoting the role.
    // Seeded dev accounts live at @teyrano.example (RFC-2606 reserved domain: the
    // address can never route to a real mailbox, and the backend email validator
    // accepts it - *.test/*.local were rejected by EmailStr in practice).
    const creds: Record<Role, { email: string; pass: string }> = {
      owner: { email: 'owner@teyrano.example', pass: 'Password123!' },
      editor: { email: 'editor@teyrano.example', pass: 'Password123!' },
      viewer: { email: 'viewer@teyrano.example', pass: 'Password123!' },
    };
    try {
      await login(creds[selectedRole].email, creds[selectedRole].pass);
      showToast(`Signed in as ${selectedRole.toUpperCase()}`, 'info');
    } catch (e) {
      showToast(errorMessage(e, `Could not sign in as ${selectedRole}`), 'error');
    }
  };

  const logout = async () => {
    const serverLogout = api.logout();
    setUser(null);
    setWorkspaces([]);
    setCurrentWorkspace(null);
    const serverRevoked = await serverLogout;
    showToast(
      serverRevoked ? 'Signed out' : 'Signed out here; server session revocation could not be confirmed',
      serverRevoked ? 'info' : 'error',
    );
  };

  const updateProfile = async (patch: { name?: string; phone?: string }) => {
    // Persist to the real PATCH /auth/me, then adopt the server's canonical row
    // rather than trusting the local optimistic value.
    const updated = await api.updateMe(patch);
    setUser(updated);
  };

  return (
    <AppContext.Provider
      value={{
        user,
        role,
        teyranoRole,
        selectedHub,
        selectedCurrency,
        workspaces,
        currentWorkspace,
        activeTab,
        initialized,
        setActiveTab,
        setTeyranoRole,
        setSelectedHub,
        setSelectedCurrency,
        setCurrentWorkspace,
        setRole,
        login,
        completeGoogleLogin,
        register,
        loginAs,
        updateProfile,
        logout,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
