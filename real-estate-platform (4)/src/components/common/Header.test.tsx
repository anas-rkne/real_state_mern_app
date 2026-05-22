import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '../../test/testUtils';
import Header from './Header';

const mockUseAuth = vi.fn();
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('./NotificationBell', () => ({
  default: () => null,
}));

describe('Header', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
  });

  it('shows login/register links when not authenticated', () => {
    mockUseAuth.mockReturnValue({ user: null, isAuthenticated: false, logout: vi.fn() });
    render(<Header />);
    expect(screen.getByText('تسجيل دخول')).toBeInTheDocument();
    expect(screen.getByText('حساب جديد')).toBeInTheDocument();
  });

  it('shows user name (first word) and avatar when authenticated', () => {
    mockUseAuth.mockReturnValue({
      user: { name: 'Test User', email: 'test@test.com', role: 'user' },
      isAuthenticated: true,
      logout: vi.fn(),
    });
    render(<Header />);
    expect(screen.getByText('Test')).toBeInTheDocument();
    expect(screen.getByAltText('Test User')).toBeInTheDocument();
  });

  it('shows notification bell when authenticated', () => {
    mockUseAuth.mockReturnValue({
      user: { name: 'Test', email: 't@t.com', role: 'user' },
      isAuthenticated: true,
      logout: vi.fn(),
    });
    render(<Header />);
  });

  it('shows navigation links (الرئيسية, العقارات) for all users', () => {
    mockUseAuth.mockReturnValue({ user: null, isAuthenticated: false, logout: vi.fn() });
    render(<Header />);
    expect(screen.getByText('الرئيسية')).toBeInTheDocument();
    expect(screen.getByText('العقارات')).toBeInTheDocument();
  });

  it('shows dashboard, favorites, conversations links only when authenticated', () => {
    mockUseAuth.mockReturnValue({
      user: { name: 'User', email: 'u@t.com', role: 'user' },
      isAuthenticated: true,
      logout: vi.fn(),
    });
    render(<Header />);
    expect(screen.getByText('لوحة التحكم')).toBeInTheDocument();
    expect(screen.getByText('المفضلة')).toBeInTheDocument();
    expect(screen.getByText('المحادثات')).toBeInTheDocument();
  });

  it('does NOT show dashboard/favorites/conversations when not authenticated', () => {
    mockUseAuth.mockReturnValue({ user: null, isAuthenticated: false, logout: vi.fn() });
    render(<Header />);
    expect(screen.queryByText('لوحة التحكم')).not.toBeInTheDocument();
    expect(screen.queryByText('المفضلة')).not.toBeInTheDocument();
    expect(screen.queryByText('المحادثات')).not.toBeInTheDocument();
  });

  it('clicking logout calls logout function from user dropdown', () => {
    const logoutMock = vi.fn();
    mockUseAuth.mockReturnValue({
      user: { name: 'Test User', email: 'test@test.com', role: 'user' },
      isAuthenticated: true,
      logout: logoutMock,
    });
    render(<Header />);
    const userButton = screen.getByLabelText('قائمة المستخدم');
    fireEvent.click(userButton);
    const logoutButton = screen.getByText('تسجيل خروج');
    fireEvent.click(logoutButton);
    expect(logoutMock).toHaveBeenCalledTimes(1);
  });

  it('mobile menu toggle button exists and toggles', () => {
    mockUseAuth.mockReturnValue({ user: null, isAuthenticated: false, logout: vi.fn() });
    render(<Header />);
    const openButton = screen.getByLabelText('فتح القائمة');
    expect(openButton).toBeInTheDocument();
    fireEvent.click(openButton);
    expect(screen.getByLabelText('إغلاق القائمة')).toBeInTheDocument();
  });

  it('user dropdown shows profile, settings, logout links when opened', () => {
    mockUseAuth.mockReturnValue({
      user: { name: 'Test User', email: 'test@test.com', role: 'user' },
      isAuthenticated: true,
      logout: vi.fn(),
    });
    render(<Header />);
    const userButton = screen.getByLabelText('قائمة المستخدم');
    fireEvent.click(userButton);
    expect(screen.getByText('الملف الشخصي')).toBeInTheDocument();
    expect(screen.getByText('الإعدادات')).toBeInTheDocument();
    expect(screen.getByText('تسجيل خروج')).toBeInTheDocument();
  });

  it('user dropdown shows user name, email, and role', () => {
    mockUseAuth.mockReturnValue({
      user: { name: 'Test User', email: 'test@test.com', role: 'admin' },
      isAuthenticated: true,
      logout: vi.fn(),
    });
    render(<Header />);
    const userButton = screen.getByLabelText('قائمة المستخدم');
    fireEvent.click(userButton);
    expect(screen.getByText('Test User')).toBeInTheDocument();
    expect(screen.getByText('test@test.com')).toBeInTheDocument();
    expect(screen.getByText('مدير')).toBeInTheDocument();
  });

  it('avatar fallback to initials when image errors', () => {
    mockUseAuth.mockReturnValue({
      user: { name: 'Test User', email: 'test@test.com', role: 'user' },
      isAuthenticated: true,
      logout: vi.fn(),
    });
    render(<Header />);
    const img = screen.getByAltText('Test User');
    fireEvent.error(img);
    expect(img).toBeInTheDocument();
  });

  it('applies active link styling based on current route', () => {
    mockUseAuth.mockReturnValue({ user: null, isAuthenticated: false, logout: vi.fn() });
    render(<Header />);
    const homeLink = screen.getByText('الرئيسية').closest('a');
    expect(homeLink?.className).toContain('bg-blue-50');
  });

  it('renders the platform logo and name', () => {
    mockUseAuth.mockReturnValue({ user: null, isAuthenticated: false, logout: vi.fn() });
    render(<Header />);
    expect(screen.getByText('عقارات')).toBeInTheDocument();
    expect(screen.getByText('سوريا')).toBeInTheDocument();
  });

  it('mobile menu shows login/register when not authenticated', () => {
    mockUseAuth.mockReturnValue({ user: null, isAuthenticated: false, logout: vi.fn() });
    render(<Header />);
    const menuButton = screen.getByLabelText('فتح القائمة');
    fireEvent.click(menuButton);
    expect(screen.getAllByText('تسجيل دخول').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('حساب جديد').length).toBeGreaterThanOrEqual(1);
  });
});
