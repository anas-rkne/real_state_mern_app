import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';

const mockUseAuth = vi.fn();
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

function renderWithRouter(ui: React.ReactElement, { initialEntries = ['/'] } = {}) {
  return render(<MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>);
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
  });

  it('shows loading spinner when isLoading is true', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: false, isLoading: true, isInitialized: false, user: null });
    renderWithRouter(<ProtectedRoute><div>Protected Content</div></ProtectedRoute>);
    expect(screen.getByText('جاري التحقق من الصلاحيات...')).toBeInTheDocument();
  });

  it('shows loading when isInitialized is false', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: false, isLoading: false, isInitialized: false, user: null });
    renderWithRouter(<ProtectedRoute><div>Protected Content</div></ProtectedRoute>);
    expect(screen.getByText('جاري التحقق من الصلاحيات...')).toBeInTheDocument();
  });

  it('renders children when authenticated without role restriction', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true, isLoading: false, isInitialized: true, user: { role: 'user' } });
    renderWithRouter(<ProtectedRoute><div>Protected Content</div></ProtectedRoute>);
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('renders children for admin when allowedRoles includes admin', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true, isLoading: false, isInitialized: true, user: { role: 'admin' } });
    renderWithRouter(<ProtectedRoute allowedRoles={['admin']}><div>Admin Content</div></ProtectedRoute>);
    expect(screen.getByText('Admin Content')).toBeInTheDocument();
  });

  it('renders children for owner when no allowedRoles specified', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true, isLoading: false, isInitialized: true, user: { role: 'owner' } });
    renderWithRouter(<ProtectedRoute><div>Owner Content</div></ProtectedRoute>);
    expect(screen.getByText('Owner Content')).toBeInTheDocument();
  });

  it('renders children for broker when no allowedRoles specified', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true, isLoading: false, isInitialized: true, user: { role: 'broker' } });
    renderWithRouter(<ProtectedRoute><div>Broker Content</div></ProtectedRoute>);
    expect(screen.getByText('Broker Content')).toBeInTheDocument();
  });

  it('handles empty allowedRoles array like no restriction', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true, isLoading: false, isInitialized: true, user: { role: 'user' } });
    renderWithRouter(<ProtectedRoute allowedRoles={[]}><div>Protected Content</div></ProtectedRoute>);
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('shows loading spinner with CSS class', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: false, isLoading: true, isInitialized: false, user: null });
    renderWithRouter(<ProtectedRoute><div>Protected Content</div></ProtectedRoute>);
    expect(document.querySelector('.animate-spin')).toBeInTheDocument();
  });
});
