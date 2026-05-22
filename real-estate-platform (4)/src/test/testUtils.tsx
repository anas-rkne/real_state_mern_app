import React from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider, User } from '../context/AuthContext';

interface WrapperOptions {
  initialEntries?: string[];
  initialUser?: User | null;
  initialToken?: string | null;
}

function createTestWrapper(options: WrapperOptions = {}) {
  const { initialEntries = ['/'], initialUser = null, initialToken = null } = options;

  if (initialToken) {
    localStorage.setItem('token', initialToken);
  }

  const TestWrapper = ({ children }: { children: React.ReactNode }) => {
    return (
      <MemoryRouter initialEntries={initialEntries}>
        <AuthProvider>
          {children}
        </AuthProvider>
      </MemoryRouter>
    );
  };

  return TestWrapper;
}

function customRender(
  ui: React.ReactElement,
  options: WrapperOptions & Omit<RenderOptions, 'wrapper'> = {}
) {
  const { initialEntries, initialUser, initialToken, ...renderOptions } = options;
  const Wrapper = createTestWrapper({ initialEntries, initialUser, initialToken });

  return render(ui, { wrapper: Wrapper, ...renderOptions });
}

export * from '@testing-library/react';
export { customRender as render };
