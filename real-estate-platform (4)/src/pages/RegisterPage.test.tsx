import { describe, it, expect, vi, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen, fireEvent, waitFor } from '../test/testUtils';
import RegisterPage from './RegisterPage';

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
}));

import api from '../services/api';

const mockRegister = vi.fn();
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ register: mockRegister, isAuthenticated: false, user: null, isLoading: false, isInitialized: true }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('RegisterPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRegister.mockReset();
    (api.get as any).mockResolvedValue({ data: { success: true, data: { _id: '1', name: 'Test', email: 'test@test.com', role: 'user', isVerified: true, isActive: true } } });
  });

  it('has registration form with all fields', () => {
    render(<RegisterPage />);
    expect(screen.getByLabelText(/الاسم الكامل/)).toBeInTheDocument();
    expect(screen.getByLabelText(/البريد الإلكتروني/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^كلمة المرور/)).toBeInTheDocument();
    expect(screen.getByLabelText(/تأكيد كلمة المرور/)).toBeInTheDocument();
  });

  it('has name field', () => {
    render(<RegisterPage />);
    const nameInput = screen.getByLabelText(/الاسم الكامل/);
    expect(nameInput).toBeInTheDocument();
  });

  it('has email field', () => {
    render(<RegisterPage />);
    const emailInput = screen.getByLabelText(/البريد الإلكتروني/);
    expect(emailInput).toBeInTheDocument();
  });

  it('has password field', () => {
    render(<RegisterPage />);
    const passwordInput = screen.getByLabelText(/^كلمة المرور/);
    expect(passwordInput).toBeInTheDocument();
  });

  it('has confirm password field', () => {
    render(<RegisterPage />);
    const confirmInput = screen.getByLabelText(/تأكيد كلمة المرور/);
    expect(confirmInput).toBeInTheDocument();
  });

  it('has role selection dropdown', () => {
    render(<RegisterPage />);
    expect(screen.getByLabelText('نوع الحساب')).toBeInTheDocument();
    expect(screen.getByText('👤 باحث عن عقار (مستخدم عادي)')).toBeInTheDocument();
    expect(screen.getByText('🏢 مالك عقار / مكتب عقاري')).toBeInTheDocument();
  });

  it('validation for empty fields shows errors', async () => {
    render(<RegisterPage />);
    const submitButton = screen.getByText('إنشاء حساب');
    fireEvent.click(submitButton);
    await waitFor(() => {
      expect(screen.getByText('الاسم الكامل مطلوب')).toBeInTheDocument();
      expect(screen.getByText('البريد الإلكتروني مطلوب')).toBeInTheDocument();
      expect(screen.getByText('كلمة المرور مطلوبة')).toBeInTheDocument();
    });
  });

  it('validation for password mismatch shows error', async () => {
    const user = userEvent.setup();
    render(<RegisterPage />);
    const nameInput = screen.getByLabelText(/الاسم الكامل/);
    await user.type(nameInput, 'Test User');
    const emailInput = screen.getByLabelText(/البريد الإلكتروني/);
    await user.type(emailInput, 'test@test.com');
    const passwordInput = screen.getByLabelText(/^كلمة المرور/);
    await user.type(passwordInput, 'password123');
    const confirmInput = screen.getByLabelText(/تأكيد كلمة المرور/);
    await user.type(confirmInput, 'different');
    const form = document.querySelector('form')!;
    fireEvent.submit(form);
    await waitFor(() => {
      expect(screen.getByText('كلمتا المرور غير متطابقتين')).toBeInTheDocument();
    });
  });

  it('submit calls register from AuthContext', async () => {
    mockRegister.mockResolvedValue({ success: true, user: { _id: '1', name: 'Test User', role: 'user' } });
    const user = userEvent.setup();
    render(<RegisterPage />);
    const nameInput = screen.getByLabelText(/الاسم الكامل/);
    await user.type(nameInput, 'Test User');
    const emailInput = screen.getByLabelText(/البريد الإلكتروني/);
    await user.type(emailInput, 'test@test.com');
    const passwordInput = screen.getByLabelText(/^كلمة المرور/);
    await user.type(passwordInput, 'Password1');
    const confirmInput = screen.getByLabelText(/تأكيد كلمة المرور/);
    await user.type(confirmInput, 'Password1');
    const form = document.querySelector('form')!;
    fireEvent.submit(form);
    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith(expect.objectContaining({
        name: 'Test User',
        email: 'test@test.com',
        password: 'Password1',
      }));
    });
  });

  it('link to login page exists', () => {
    render(<RegisterPage />);
    const loginLink = screen.getByText('تسجيل الدخول');
    expect(loginLink).toBeInTheDocument();
    expect(loginLink.closest('a')).toHaveAttribute('href', '/login');
  });

  it('loading state shows spinner during submit', async () => {
    mockRegister.mockImplementation(() => new Promise(() => {}));
    const user = userEvent.setup();
    render(<RegisterPage />);
    const nameInput = screen.getByLabelText(/الاسم الكامل/);
    await user.type(nameInput, 'Test User');
    const emailInput = screen.getByLabelText(/البريد الإلكتروني/);
    await user.type(emailInput, 'test@test.com');
    const passwordInput = screen.getByLabelText(/^كلمة المرور/);
    await user.type(passwordInput, 'Password1');
    const confirmInput = screen.getByLabelText(/تأكيد كلمة المرور/);
    await user.type(confirmInput, 'Password1');
    const form = document.querySelector('form')!;
    fireEvent.submit(form);
    await waitFor(() => {
      expect(screen.getByText('جاري إنشاء الحساب...')).toBeInTheDocument();
    });
  });

  it('shows password hints section', () => {
    render(<RegisterPage />);
    expect(screen.getByLabelText(/^كلمة المرور/)).toBeInTheDocument();
    expect(screen.getByText('6 أحرف على الأقل')).toBeInTheDocument();
    expect(screen.getByText('يحتوي على حرف')).toBeInTheDocument();
    expect(screen.getByText('يحتوي على رقم')).toBeInTheDocument();
  });

  it('has phone field (optional)', () => {
    render(<RegisterPage />);
    expect(screen.getByLabelText(/رقم الهاتف/)).toBeInTheDocument();
  });

  it('renders heading إنشاء حساب جديد', () => {
    render(<RegisterPage />);
    expect(screen.getByText('إنشاء حساب جديد')).toBeInTheDocument();
  });

  it('shows broker option in role select', () => {
    render(<RegisterPage />);
    expect(screen.getByText('🤝 وسيط عقاري')).toBeInTheDocument();
  });
});
