import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import api, { onUnauthorized, clearUnauthorized } from '../services/api';
import socketService from '../services/socket';

export interface User {
  _id: string;
  id?: string;
  name: string;
  email: string;
  avatar?: string;
  role: 'user' | 'owner' | 'broker' | 'admin';
  phone?: string;
  isVerified: boolean;
  company?: string;
  propertiesCount?: number;
  favorites?: string[];
  rating?: number;
  createdAt?: string;
  updatedAt?: string;
  totalViews?: number;
  isActive: boolean;
  lastActive?: string;
  bio?: string;
}

interface AuthResult {
  success: boolean;
  message?: string;
  user?: User;
}

interface RegisterData {
  name: string;
  email: string;
  password: string;
  confirmPassword?: string;
  phone?: string;
  role?: 'user' | 'owner' | 'broker';
  company?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (userData: RegisterData) => Promise<AuthResult>;
  logout: () => void;
  updateUser: (data: Partial<User>) => Promise<AuthResult>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

const normalizeUser = (userData: any): User => ({
  ...userData,
  id: userData._id || userData.id,
  role: userData.role || 'user',
  isVerified: userData.isVerified || false,
  isActive: userData.isActive !== false,
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);

  // Logout موحد
  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    delete api.defaults.headers.common['Authorization'];
    socketService.disconnect();
    setToken(null);
    setUser(null);
  }, []);

  // تسجيل معالج 401 من api.ts
  useEffect(() => {
    onUnauthorized(logout);
    return () => {
      clearUnauthorized();
    };
  }, [logout]);

  // مزامنة الـ tabs (عند logout من تبويب آخر)
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'token' && !e.newValue) {
        logout();
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [logout]);

  // جلب المستخدم
  const fetchUser = useCallback(async (authToken: string) => {
    const response = await api.get('/auth/me', {
      headers: { Authorization: `Bearer ${authToken}` }
    });

    let userData = response.data;
    if (response.data.success) {
      userData = response.data.data || response.data.user;
    } else if (response.data.user) {
      userData = response.data.user;
    } else if (response.data.data) {
      userData = response.data.data;
    }

    const normalizedUser = normalizeUser(userData);
    setUser(normalizedUser);
    return normalizedUser;
  }, []);

  // Initialization آمن ضد StrictMode + ربط Socket
  useEffect(() => {
    let cancelled = false;

    const initAuth = async () => {
      const storedToken = localStorage.getItem('token');

      if (!storedToken) {
        setIsLoading(false);
        setIsInitialized(true);
        return;
      }

      api.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;

      try {
        const userData = await fetchUser(storedToken);
        if (cancelled) return;
        socketService.connect(storedToken, userData?.id || userData?._id);
      } catch (error) {
        console.error('Failed to load user:', error);
        localStorage.removeItem('token');
        delete api.defaults.headers.common['Authorization'];
        if (!cancelled) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
          setIsInitialized(true);
        }
      }
    };

    initAuth();

    return () => {
      cancelled = true;
    };
  }, [fetchUser]);

  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem('token');
    if (!storedToken) return;

    try {
      await fetchUser(storedToken);
    } catch (error) {
      console.error('Failed to refresh user:', error);
    }
  }, [fetchUser]);

  // تسجيل الدخول
  const login = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    try {
      const response = await api.post('/auth/login', { email, password });

      let newToken = response.data.token;
      let userData = response.data.user;

      if (response.data.success) {
        newToken = newToken || response.data.data?.token;
        userData = userData || response.data.data?.user;
      }

      if (!newToken || !userData) {
        throw new Error('Invalid response structure');
      }

      localStorage.setItem('token', newToken);
      api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;

      const normalizedUser = normalizeUser(userData);

      setToken(newToken);
      setUser(normalizedUser);
      socketService.connect(newToken, normalizedUser.id || normalizedUser._id);

      return {
        success: true,
        user: normalizedUser
      };
    } catch (error: any) {
      console.error('Login error:', error);

      let message = 'فشل تسجيل الدخول. يرجى التحقق من البريد الإلكتروني وكلمة المرور.';
      if (error.response?.data?.message) {
        message = error.response.data.message;
      } else if (error.response?.data?.errors?.length) {
        message = error.response.data.errors[0].message;
      }

      return {
        success: false,
        message
      };
    }
  }, []);

  // تسجيل مستخدم جديد
  const register = useCallback(async (userData: RegisterData): Promise<AuthResult> => {
    try {
      const { confirmPassword, ...cleanData } = userData;

      const response = await api.post('/auth/register', cleanData);

      let newToken = response.data.token;
      let newUser = response.data.user;

      if (response.data.success) {
        newToken = newToken || response.data.data?.token;
        newUser = newUser || response.data.data?.user;
      }

      if (!newToken || !newUser) {
        throw new Error('Invalid response structure');
      }

      localStorage.setItem('token', newToken);
      api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;

      const normalizedUser = normalizeUser(newUser);

      setToken(newToken);
      setUser(normalizedUser);
      socketService.connect(newToken, normalizedUser.id || normalizedUser._id);

      return {
        success: true,
        user: normalizedUser
      };
    } catch (error: any) {
      console.error('Register error:', error);

      let message = 'فشل إنشاء الحساب. يرجى المحاولة مرة أخرى.';
      if (error.response?.data?.message) {
        message = error.response.data.message;
      } else if (error.response?.data?.errors?.length) {
        message = error.response.data.errors[0].message;
      }

      return {
        success: false,
        message
      };
    }
  }, []);

  // تحديث بيانات المستخدم
  const updateUser = useCallback(async (data: Partial<User>): Promise<AuthResult> => {
    try {
      const response = await api.put('/auth/me', data);

      let updatedUser = response.data.user || response.data.data;

      if (!updatedUser) {
        updatedUser = response.data;
      }

      setUser(prev => prev ? { ...prev, ...updatedUser } : null);

      return {
        success: true,
        user: updatedUser
      };
    } catch (error: any) {
      console.error('Update user error:', error);

      return {
        success: false,
        message: error.response?.data?.message || 'فشل تحديث البيانات',
      };
    }
  }, []);

  const value = useMemo(() => ({
    user,
    token,
    isAuthenticated: !!user && !!token,
    isLoading,
    isInitialized,
    login,
    register,
    logout,
    updateUser,
    refreshUser,
  }), [user, token, isLoading, isInitialized, login, register, logout, updateUser, refreshUser]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
