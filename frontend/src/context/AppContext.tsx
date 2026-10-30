import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Workspace, Role } from '../types/api';
import { AureliaRole, GlobalHub, CurrencyCode } from '../types/propertyOS';
import { api } from '../services/apiClient';
import { mockCurrentUser, mockWorkspaces } from '../mocks/mockData';

export type NavTab =
  | 'properties'
  | 'ai-agent'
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
  | 'settings';

interface AppContextType {
  user: User | null;
  role: Role;
  aureliaRole: AureliaRole;
  selectedHub: GlobalHub;
  selectedCurrency: CurrencyCode;
  workspaces: Workspace[];
  currentWorkspace: Workspace | null;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  setAureliaRole: (role: AureliaRole) => void;
  setSelectedHub: (hub: GlobalHub) => void;
  setSelectedCurrency: (curr: CurrencyCode) => void;
  setCurrentWorkspace: (ws: Workspace) => void;
  setRole: (role: Role) => void;
  loginAs: (role: Role) => Promise<void>;
  logout: () => void;
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(mockCurrentUser);
  const [role, setRole] = useState<Role>('owner');
  const [aureliaRole, setAureliaRole] = useState<AureliaRole>('agent');
  const [selectedHub, setSelectedHub] = useState<GlobalHub>('all');
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>('INR');
  const [workspaces, setWorkspaces] = useState<Workspace[]>(mockWorkspaces);
  const [currentWorkspace, setCurrentWorkspace] = useState<Workspace | null>(mockWorkspaces[0] || null);
  const [activeTab, setActiveTab] = useState<NavTab>('properties');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  };

  useEffect(() => {
    // Attempt to load live profile and workspaces
    const initApp = async () => {
      try {
        const wsList = await api.getWorkspaces();
        if (wsList && wsList.length > 0) {
          setWorkspaces(wsList);
          setCurrentWorkspace(wsList[0]);
          if (wsList[0].role) {
            setRole(wsList[0].role);
          }
        }
        const profile = await api.getMe();
        if (profile) {
          setUser(profile);
        }
      } catch (e) {
        // Fallback to local default state
      }
    };
    initApp();
  }, []);

  const loginAs = async (selectedRole: Role) => {
    const creds: Record<Role, { email: string; pass: string }> = {
      owner: { email: 'owner@nexus.ai', pass: 'Password123!' },
      editor: { email: 'editor@nexus.ai', pass: 'Password123!' },
      viewer: { email: 'viewer@nexus.ai', pass: 'Password123!' },
    };

    try {
      await api.login(creds[selectedRole].email, creds[selectedRole].pass);
      const profile = await api.getMe();
      setUser(profile);
      setRole(selectedRole);
      showToast(`Switched account to ${selectedRole.toUpperCase()} mode`, 'info');
    } catch {
      setRole(selectedRole);
      showToast(`Switched role to ${selectedRole.toUpperCase()}`, 'info');
    }
  };

  const logout = () => {
    api.setToken(null);
    setUser(null);
    showToast('Logged out of session', 'info');
  };

  return (
    <AppContext.Provider
      value={{
        user,
        role,
        aureliaRole,
        selectedHub,
        selectedCurrency,
        workspaces,
        currentWorkspace,
        activeTab,
        setActiveTab,
        setAureliaRole,
        setSelectedHub,
        setSelectedCurrency,
        setCurrentWorkspace,
        setRole,
        loginAs,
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
