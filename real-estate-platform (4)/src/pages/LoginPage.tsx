import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { 
  EnvelopeIcon, 
  LockClosedIcon, 
  ArrowRightOnRectangleIcon,
  EyeIcon,
  EyeSlashIcon,
  KeyIcon,
  UserGroupIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';

// ✅ تعريف نوع الأخطاء
interface LoginErrors {
  email?: string;
  password?: string;
}

// ✅ Logo Icon Component
const LogoIcon = () => (
  <svg className="w-8 h-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
  </svg>
);

// ✅ Demo Credentials Component
const DemoCredentials = ({ onFillDemo }: { onFillDemo: (email: string, password: string) => void }) => (
  <motion.div 
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.3 }}
    className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-100"
  >
    <div className="flex items-center gap-2 mb-3">
      <UserGroupIcon className="w-5 h-5 text-blue-600" />
      <p className="text-sm font-bold text-blue-700">حساب تجريبي للاختبار</p>
    </div>
    <div className="space-y-2 text-sm">
      <div className="flex justify-between items-center">
        <span className="text-gray-600">البريد الإلكتروني:</span>
        <code className="text-blue-600 font-mono text-xs bg-blue-100 px-2 py-1 rounded">demo@example.com</code>
      </div>
      <div className="flex justify-between items-center">
        <span className="text-gray-600">كلمة المرور:</span>
        <code className="text-blue-600 font-mono text-xs bg-blue-100 px-2 py-1 rounded">demo123</code>
      </div>
      <button
        type="button"
        onClick={() => onFillDemo('demo@example.com', 'demo123')}
        className="w-full mt-3 py-2 text-xs font-bold text-blue-600 bg-white border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors"
      >
        تعبئة بيانات الحساب التجريبي
      </button>
    </div>
  </motion.div>
);

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
  
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const from = location.state?.from?.pathname;

  const validateForm = (): boolean => {
    const newErrors: LoginErrors = {};
    let isValid = true;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
      newErrors.email = 'البريد الإلكتروني مطلوب';
      isValid = false;
    } else if (!emailRegex.test(email)) {
      newErrors.email = 'صيغة البريد الإلكتروني غير صحيحة';
      isValid = false;
    }

    if (!password) {
      newErrors.password = 'كلمة المرور مطلوبة';
      isValid = false;
    } else if (password.length < 6) {
      newErrors.password = 'كلمة المرور يجب أن تكون 6 أحرف على الأقل';
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setIsLoading(true);
    
    const result = await login(email, password);
    
    if (result.success && result.user) {
      toast.success('تم تسجيل الدخول بنجاح!', {
        duration: 3000,
        icon: '🎉',
        style: { background: '#10B981', color: '#fff', borderRadius: '12px' }
      });
      
      if (from) {
        navigate(from, { replace: true });
      } else if (result.user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/user/dashboard', { replace: true });
      }
    } else {
      let errorMessage = result.message || 'فشل تسجيل الدخول';
      
      if (errorMessage.includes('Invalid credentials') || errorMessage.includes('فشل تسجيل الدخول')) {
        errorMessage = 'البريد الإلكتروني أو كلمة المرور غير صحيحة';
      } else if (errorMessage.includes('deactivated')) {
        errorMessage = 'تم تعطيل حسابك. يرجى التواصل مع الدعم الفني';
      } else if (errorMessage.includes('verify')) {
        errorMessage = 'يرجى تأكيد بريدك الإلكتروني أولاً';
      }
      
      toast.error(errorMessage, {
        duration: 4000,
        icon: '❌',
        style: { background: '#EF4444', color: '#fff', borderRadius: '12px' }
      });
      setPassword('');
    }
    
    setIsLoading(false);
  };

  // ✅ تعبئة بيانات الحساب التجريبي
  const handleFillDemo = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setErrors({});
    toast.success('تم تعبئة بيانات الحساب التجريبي', {
      icon: '🔑',
      duration: 2000
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-gray-50 py-12 px-4 sm:px-6 lg:px-8" dir="rtl">
      
      {/* Background Decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse delay-1000"></div>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-md w-full bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden relative z-10"
      >
        
        {/* Header */}
        <div className="bg-gradient-to-br from-blue-600 to-blue-800 px-8 py-10 text-center relative overflow-hidden">
          <div className="absolute inset-0 opacity-10">
            <svg className="w-full h-full" viewBox="0 0 1000 1000" xmlns="http://www.w3.org/2000/svg">
              <circle cx="100" cy="100" r="80" fill="white" />
              <circle cx="300" cy="200" r="60" fill="white" />
              <circle cx="500" cy="100" r="70" fill="white" />
              <circle cx="700" cy="250" r="50" fill="white" />
              <circle cx="850" cy="150" r="65" fill="white" />
              <circle cx="200" cy="500" r="75" fill="white" />
              <circle cx="800" cy="600" r="85" fill="white" />
              <circle cx="400" cy="700" r="55" fill="white" />
              <circle cx="600" cy="800" r="45" fill="white" />
              <circle cx="900" cy="900" r="60" fill="white" />
            </svg>
          </div>
          
          <div className="relative z-10">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-white/10 backdrop-blur-sm rounded-2xl shadow-lg mb-5">
              <LogoIcon />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">مرحباً بك مجدداً</h2>
            <p className="text-blue-100 text-sm">سجل دخولك لمتابعة عقاراتك ومفضلتك</p>
          </div>
        </div>

        {/* Form */}
        <div className="p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            
            {/* Email Field */}
            <div>
              <label htmlFor="email" className="block text-sm font-bold text-gray-700 mb-2">
                البريد الإلكتروني
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                  <EnvelopeIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors(prev => ({ ...prev, email: undefined }));
                  }}
                  dir="ltr"
                  className={`block w-full pl-3 pr-10 py-3 border ${
                    errors.email ? 'border-red-300 ring-2 ring-red-100' : 'border-gray-200'
                  } rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-right disabled:opacity-60`}
                  placeholder="name@example.com"
                  disabled={isLoading}
                />
              </div>
              {errors.email && (
                <motion.p 
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-2 text-sm text-red-600 font-medium"
                >
                  {errors.email}
                </motion.p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="password" className="block text-sm font-bold text-gray-700">
                  كلمة المرور
                </label>
                <Link 
                  to="/forgot-password" 
                  className="text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors"
                >
                  نسيت كلمة المرور؟
                </Link>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                  <LockClosedIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors(prev => ({ ...prev, password: undefined }));
                  }}
                  dir="ltr"
                  className={`block w-full pl-10 pr-10 py-3 border ${
                    errors.password ? 'border-red-300 ring-2 ring-red-100' : 'border-gray-200'
                  } rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-right disabled:opacity-60`}
                  placeholder="••••••••"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 left-0 pl-3 flex items-center"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeSlashIcon className="h-5 w-5 text-gray-400 hover:text-gray-600 transition-colors" />
                  ) : (
                    <EyeIcon className="h-5 w-5 text-gray-400 hover:text-gray-600 transition-colors" />
                  )}
                </button>
              </div>
              {errors.password && (
                <motion.p 
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-2 text-sm text-red-600 font-medium"
                >
                  {errors.password}
                </motion.p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  جاري تسجيل الدخول...
                </>
              ) : (
                <>
                  <ArrowRightOnRectangleIcon className="w-5 h-5" />
                  تسجيل الدخول
                </>
              )}
            </button>
          </form>

          {/* Demo Credentials */}
          <DemoCredentials onFillDemo={handleFillDemo} />

          {/* Register Link */}
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              ليس لديك حساب؟{' '}
              <Link 
                to="/register" 
                className="font-bold text-blue-600 hover:text-blue-700 transition-colors"
              >
                سجل الآن مجاناً
              </Link>
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-8 py-4 bg-gray-50 border-t border-gray-100 text-center">
          <p className="text-xs text-gray-500">
            © {new Date().getFullYear()} عقارات سوريا. جميع الحقوق محفوظة.
          </p>
        </div>

      </motion.div>
    </div>
  );
}