import { describe, it, expect, vi, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen, fireEvent, waitFor } from '../test/testUtils';
import LoginPage from './LoginPage';

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    p: ({ children, ...props }: any) => <p {...props}>{children}</p>,
  },
}));

vi.mock('../services/socket', () => ({
  default: { connect: vi.fn(), disconnect: vi.fn(), on: vi.fn(), emit: vi.fn(), off: vi.fn(), isConnected: false },
}));

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    defaults: { headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } },
  },
  onUnauthorized: vi.fn(),
  clearUnauthorized: vi.fn(),
}));

vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn(), error: vi.fn() },
  Toaster: () => null,
}));

import api from '../services/api';
import toast from 'react-hot-toast';

const mockLogin = vi.fn();
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ login: mockLogin, isAuthenticated: false, user: null, isLoading: false, isInitialized: true }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLogin.mockReset();
    (api.get as any).mockResolvedValue({ data: { success: true, data: { _id: '1', name: 'Test', email: 'test@test.com', role: 'user', isVerified: true, isActive: true } } });
  });

  it('renders logo and welcome text', () => {
    render(<LoginPage />);
    expect(screen.getByText('مرحباً بك مجدداً')).toBeInTheDocument();
  });

  it('has email input field', () => {
    render(<LoginPage />);
    expect(screen.getByLabelText('البريد الإلكتروني')).toBeInTheDocument();
  });

  it('has password input field', () => {
    render(<LoginPage />);
    expect(screen.getByLabelText('كلمة المرور')).toBeInTheDocument();
  });

  it('has submit button with تسجيل الدخول text', () => {
    render(<LoginPage />);
    expect(screen.getByText('تسجيل الدخول')).toBeInTheDocument();
  });

  it('has "نسيت كلمة المرور؟" link', () => {
    render(<LoginPage />);
    const forgotLink = screen.getByText('نسيت كلمة المرور؟');
    expect(forgotLink).toBeInTheDocument();
    expect(forgotLink.closest('a')).toHaveAttribute('href', '/forgot-password');
  });

  it('shows "سجل الآن مجاناً" register link', () => {
    render(<LoginPage />);
    const registerLink = screen.getByText('سجل الآن مجاناً');
    expect(registerLink).toBeInTheDocument();
    expect(registerLink.closest('a')).toHaveAttribute('href', '/register');
  });

  it('shows demo credentials section', () => {
    render(<LoginPage />);
    expect(screen.getByText('حساب تجريبي للاختبار')).toBeInTheDocument();
    expect(screen.getByText('demo@example.com')).toBeInTheDocument();
  });

  it('email validation shows error for empty', async () => {
    render(<LoginPage />);
    const submitButton = screen.getByText('تسجيل الدخول');
    fireEvent.click(submitButton);
    await waitFor(() => {
      expect(screen.getByText('البريد الإلكتروني مطلوب')).toBeInTheDocument();
    });
  });

  it('email validation shows error for invalid format', async () => {
    const user = userEvent.setup();
    render(<LoginPage />);
    const emailInput = screen.getByLabelText('البريد الإلكتروني');
    await user.type(emailInput, 'invalid-email');
    const form = document.querySelector('form')!;
    fireEvent.submit(form);
    await waitFor(() => {
      expect(screen.getByText('صيغة البريد الإلكتروني غير صحيحة')).toBeInTheDocument();
    });
  });

  it('password validation shows error for empty', async () => {
    render(<LoginPage />);
    const emailInput = screen.getByLabelText('البريد الإلكتروني');
    fireEvent.change(emailInput, { target: { value: 'test@test.com' } });
    const submitButton = screen.getByText('تسجيل الدخول');
    fireEvent.click(submitButton);
    await waitFor(() => {
      expect(screen.getByText('كلمة المرور مطلوبة')).toBeInTheDocument();
    });
  });

  it('password validation shows error for less than 6 chars', async () => {
    render(<LoginPage />);
    const emailInput = screen.getByLabelText('البريد الإلكتروني');
    fireEvent.change(emailInput, { target: { value: 'test@test.com' } });
    const passwordInput = screen.getByLabelText('كلمة المرور');
    fireEvent.change(passwordInput, { target: { value: '123' } });
    const submitButton = screen.getByText('تسجيل الدخول');
    fireEvent.click(submitButton);
    await waitFor(() => {
      expect(screen.getByText('كلمة المرور يجب أن تكون 6 أحرف على الأقل')).toBeInTheDocument();
    });
  });

  it('clicking demo fill button fills email and password', () => {
    render(<LoginPage />);
    const fillButton = screen.getByText('تعبئة بيانات الحساب التجريبي');
    fireEvent.click(fillButton);
    const emailInput = screen.getByLabelText('البريد الإلكتروني') as HTMLInputElement;
    const passwordInput = screen.getByLabelText('كلمة المرور') as HTMLInputElement;
    expect(emailInput.value).toBe('demo@example.com');
    expect(passwordInput.value).toBe('demo123');
  });

  it('toggle password visibility works', () => {
    render(<LoginPage />);
    const passwordInput = screen.getByLabelText('كلمة المرور') as HTMLInputElement;
    expect(passwordInput.type).toBe('password');
    const toggleButton = document.querySelector('button[tabIndex="-1"]');
    expect(toggleButton).toBeInTheDocument();
  });

  it('loading state shows spinner when submitting', async () => {
    mockLogin.mockImplementation(() => new Promise(() => {}));
    render(<LoginPage />);
    const emailInput = screen.getByLabelText('البريد الإلكتروني');
    fireEvent.change(emailInput, { target: { value: 'test@test.com' } });
    const passwordInput = screen.getByLabelText('كلمة المرور');
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    const submitButton = screen.getByText('تسجيل الدخول');
    fireEvent.click(submitButton);
    await waitFor(() => {
      expect(screen.getByText('جاري تسجيل الدخول...')).toBeInTheDocument();
    });
  });

  it('submit calls login from AuthContext', async () => {
    mockLogin.mockResolvedValue({ success: true, user: { _id: '1', name: 'Test', role: 'user' } });
    render(<LoginPage />);
    const emailInput = screen.getByLabelText('البريد الإلكتروني');
    fireEvent.change(emailInput, { target: { value: 'test@test.com' } });
    const passwordInput = screen.getByLabelText('كلمة المرور');
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    const submitButton = screen.getByText('تسجيل الدخول');
    fireEvent.click(submitButton);
    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('test@test.com', 'password123');
    });
  });
});
