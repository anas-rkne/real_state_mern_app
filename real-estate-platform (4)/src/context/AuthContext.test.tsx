import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    defaults: { headers: { common: {} } },
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
  onUnauthorized: vi.fn(),
  clearUnauthorized: vi.fn(),
}));

vi.mock('../services/socket', () => ({
  default: {
    connect: vi.fn(),
    disconnect: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
    emit: vi.fn(),
    joinConversation: vi.fn(),
    leaveConversation: vi.fn(),
    onReconnect: vi.fn(),
    isConnected: false,
  },
}));

const mockUser = {
  _id: '1',
  name: 'Test User',
  email: 'test@test.com',
  role: 'user' as const,
  isVerified: true,
  isActive: true,
};

function TestComponent() {
  const { user, isAuthenticated, isLoading, isInitialized, login, register, logout } = useAuth();
  return (
    <div>
      <span data-testid="loading">{isLoading ? 'true' : 'false'}</span>
      <span data-testid="initialized">{isInitialized ? 'true' : 'false'}</span>
      <span data-testid="auth">{isAuthenticated ? 'true' : 'false'}</span>
      <span data-testid="username">{user?.name || 'none'}</span>
      <span data-testid="userrole">{user?.role || 'none'}</span>
      <button data-testid="login-btn" onClick={() => login('a@b.com', 'pass')}>Login</button>
      <button data-testid="register-btn" onClick={() => register({ name: 'N', email: 'n@b.com', password: 'pass' })}>Register</button>
      <button data-testid="logout-btn" onClick={logout}>Logout</button>
    </div>
  );
}

function renderWithProvider() {
  return render(
    <AuthProvider>
      <TestComponent />
    </AuthProvider>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('throws error when useAuth used outside AuthProvider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<TestComponent />)).toThrow('useAuth must be used within an AuthProvider');
    spy.mockRestore();
  });

  it('provides initial state (user null, not authenticated)', async () => {
    renderWithProvider();
    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });
    expect(screen.getByTestId('initialized')).toHaveTextContent('true');
    expect(screen.getByTestId('auth')).toHaveTextContent('false');
    expect(screen.getByTestId('username')).toHaveTextContent('none');
  });

  it('login success sets user and token', async () => {
    (api.post as any).mockResolvedValue({
      data: { token: 'test-token', user: mockUser },
    });
    renderWithProvider();
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));
    await act(async () => { screen.getByTestId('login-btn').click(); });
    await waitFor(() => {
      expect(screen.getByTestId('auth')).toHaveTextContent('true');
      expect(screen.getByTestId('username')).toHaveTextContent('Test User');
    });
    expect(localStorage.getItem('token')).toBe('test-token');
  });

  it('login failure returns error message', async () => {
    (api.post as any).mockRejectedValue({
      response: { data: { message: 'Invalid credentials' } },
    });
    renderWithProvider();
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));
    await act(async () => { screen.getByTestId('login-btn').click(); });
    expect(screen.getByTestId('auth')).toHaveTextContent('false');
  });

  it('register success sets user and token', async () => {
    (api.post as any).mockResolvedValue({
      data: { token: 'reg-token', user: { ...mockUser, name: 'New User' } },
    });
    renderWithProvider();
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));
    await act(async () => { screen.getByTestId('register-btn').click(); });
    await waitFor(() => {
      expect(screen.getByTestId('auth')).toHaveTextContent('true');
      expect(screen.getByTestId('username')).toHaveTextContent('New User');
    });
    expect(localStorage.getItem('token')).toBe('reg-token');
  });

  it('logout clears everything', async () => {
    (api.post as any).mockResolvedValue({
      data: { token: 'test-token', user: mockUser },
    });
    renderWithProvider();
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));
    await act(async () => { screen.getByTestId('login-btn').click(); });
    await waitFor(() => expect(screen.getByTestId('auth')).toHaveTextContent('true'));
    await act(async () => { screen.getByTestId('logout-btn').click(); });
    expect(screen.getByTestId('auth')).toHaveTextContent('false');
    expect(screen.getByTestId('username')).toHaveTextContent('none');
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('auto-initializes from localStorage token on mount', async () => {
    localStorage.setItem('token', 'stored-token');
    (api.get as any).mockResolvedValue({
      data: { success: true, data: { ...mockUser, name: 'Stored User' } },
    });
    renderWithProvider();
    await waitFor(() => {
      expect(screen.getByTestId('auth')).toHaveTextContent('true');
      expect(screen.getByTestId('username')).toHaveTextContent('Stored User');
    });
  });

  it('calls /auth/me on mount if token exists', async () => {
    localStorage.setItem('token', 'stored-token');
    (api.get as any).mockResolvedValue({
      data: { success: true, data: mockUser },
    });
    renderWithProvider();
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/auth/me', expect.any(Object));
    });
  });

  it('handles failed initialization gracefully when token is invalid', async () => {
    localStorage.setItem('token', 'bad-token');
    (api.get as any).mockRejectedValue(new Error('Invalid token'));
    renderWithProvider();
    await waitFor(() => {
      expect(screen.getByTestId('auth')).toHaveTextContent('false');
      expect(screen.getByTestId('username')).toHaveTextContent('none');
    });
  });

  it('normalizes user data from response', async () => {
    (api.post as any).mockResolvedValue({
      data: { success: true, data: { token: 't', user: { _id: '2', name: 'Norm', email: 'n@t.com' } } },
    });
    renderWithProvider();
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));
    await act(async () => { screen.getByTestId('login-btn').click(); });
    await waitFor(() => {
      expect(screen.getByTestId('userrole')).toHaveTextContent('user');
    });
  });
});
