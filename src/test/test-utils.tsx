import React, { ReactElement } from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { DialogProvider } from '../context/DialogContext';
import { AuthContext, type AuthContextType } from '../context/AuthContext';

interface AllTheProvidersProps {
  children: React.ReactNode;
}

const DEFAULT_TEST_AUTH_VALUE: AuthContextType = {
  user: null,
  session: null,
  profile: null,
  isLoading: false,
  isAuthenticated: false,
  isConfigured: false,
  signInWithGoogle: async () => ({ error: null }),
  signOut: async () => ({ error: null }),
  refreshProfile: async () => {},
};

const AllTheProviders: React.FC<AllTheProvidersProps> = ({ children }) => {
  return (
    <AuthContext.Provider value={DEFAULT_TEST_AUTH_VALUE}>
      <DialogProvider>{children}</DialogProvider>
    </AuthContext.Provider>
  );
};

export const renderWithProviders = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) => render(ui, { wrapper: AllTheProviders, ...options });

export * from '@testing-library/react';
