import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { 
  EnvelopeIcon, 
  KeyIcon, 
  ArrowRightIcon, 
  CheckCircleIcon,
  ArrowPathIcon,
  ExclamationTriangleIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/outline';
import api from '../services/api';

// ✅ Logo Icon Component
const LogoIcon = () => (
  <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
  </svg>
);

// ✅ Success Message Component
const SuccessMessage = ({ email, onResend, isLoading }: { 
  email: string; 
  onResend: () => void; 
  isLoading: boolean;
}) => (
  <motion.div 
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ duration: 0.5, type: 'tween' as const }}
    className="text-center"
  >
    <div className="mx-auto flex items-center justify-center h-20 w-20 rounded-full bg-gradient-to-br from-green-100 to-green-200 mb-6">
      <CheckCircleIcon className="h-10 w-10 text-green-600" />
    </div>
    <h3 className="text-xl font-bold text-gray-900 mb-2">تفقد بريدك الإلكتروني</h3>
    <p className="text-sm text-gray-600 mb-4 leading-relaxed">
      لقد أرسلنا رابط إعادة تعيين كلمة المرور إلى:
      <br />
      <span className="font-bold text-blue-600 block mt-2 text-base" dir="ltr">
        {email}
      </span>
    </p>
    
    <div className="bg-blue-50 rounded-xl p-4 mb-6 text-right">
      <p className="text-xs text-blue-700 font-medium mb-2">📬 لم يصلك البريد؟</p>
      <ul className="text-xs text-gray-600 space-y-1 list-disc list-inside">
        <li>تحقق من مجلد البريد العشوائي (Spam/Junk)</li>
        <li>تأكد من كتابة البريد الإلكتروني بشكل صحيح</li>
        <li>انتظر بضع دقائق ثم حاول إعادة الإرسال</li>
      </ul>
    </div>
    
    <button
      onClick={onResend}
      disabled={isLoading}
      className="w-full flex justify-center items-center gap-2 py-3 mb-3 text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors disabled:opacity-50"
    >
      {isLoading ? (
        <>
          <ArrowPathIcon className="w-4 h-4 animate-spin" />
          جاري الإرسال...
        </>
      ) : (
        <>
          <ArrowPathIcon className="w-4 h-4" />
          إعادة إرسال الرابط
        </>
      )}
    </button>
    
    <Link
      to="/login"
      className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-gray-200 rounded-xl shadow-sm text-sm font-bold text-gray-700 bg-white hover:bg-gray-50 hover:border-gray-300 transition-all"
    >
      <ArrowRightIcon className="w-5 h-5" />
      العودة إلى تسجيل الدخول
    </Link>
  </motion.div>
);

// ✅ Email Form Component
const EmailForm = ({ email, setEmail, error, isLoading, onSubmit }: {
  email: string;
  setEmail: (email: string) => void;
  error: string;
  isLoading: boolean;
  onSubmit: (e: React.FormEvent) => void;
}) => (
  <motion.form 
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, type: 'tween' as const }}
    onSubmit={onSubmit} 
    className="space-y-6"
  >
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
          }}
          dir="ltr"
          disabled={isLoading}
          className={`block w-full pl-3 pr-10 py-3 border ${
            error ? 'border-red-300 ring-2 ring-red-100' : 'border-gray-200'
          } rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-right disabled:opacity-60 disabled:cursor-not-allowed`}
          placeholder="name@example.com"
        />
      </div>
      <AnimatePresence>
        {error && (
          <motion.p 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mt-2 text-sm text-red-600 font-medium flex items-center gap-1"
          >
            <ExclamationTriangleIcon className="w-4 h-4" />
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>

    <button
      type="submit"
      disabled={isLoading}
      className="w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
    >
      {isLoading ? (
        <>
          <ArrowPathIcon className="w-5 h-5 animate-spin" />
          جاري الإرسال...
        </>
      ) : (
        <>
          <ShieldCheckIcon className="w-5 h-5" />
          إرسال رابط إعادة التعيين
        </>
      )}
    </button>

    <div className="text-center">
      <Link 
        to="/login" 
        className="inline-flex items-center gap-1 text-sm font-medium text-gray-500 hover:text-blue-600 transition-colors group"
      >
        <ArrowRightIcon className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        العودة إلى تسجيل الدخول
      </Link>
    </div>
  </motion.form>
);

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState('');

  const validateEmail = (email: string): string | null => {
    if (!email.trim()) {
      return 'البريد الإلكتروني مطلوب';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return 'صيغة البريد الإلكتروني غير صحيحة';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const validationError = validateEmail(email);
    if (validationError) {
      setError(validationError);
      return;
    }
    
    setError('');
    setIsLoading(true);

    try {
      const response = await api.post('/auth/forgot-password', { email });
      
      if (response.data.success) {
        setIsSubmitted(true);
        toast.success('تم إرسال رابط إعادة التعيين بنجاح! تحقق من بريدك الإلكتروني', {
          duration: 5000,
          icon: '📧',
          style: { background: '#10B981', color: '#fff', borderRadius: '12px' }
        });
      } else {
        throw new Error(response.data.message || 'فشل إرسال الرابط');
      }
      
    } catch (error: any) {
      console.error('Forgot password error:', error);
      
      let errorMessage = 'فشل إرسال رابط إعادة التعيين';
      
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }
      
      if (error.response?.status === 404) {
        errorMessage = 'البريد الإلكتروني غير مسجل في النظام';
      } else if (error.response?.status === 429) {
        errorMessage = 'طلبات كثيرة جداً. يرجى المحاولة بعد ساعة';
      }
      
      setError(errorMessage);
      toast.error(errorMessage, {
        duration: 4000,
        icon: '❌',
        style: { background: '#EF4444', color: '#fff', borderRadius: '12px' }
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) return;
    
    setIsLoading(true);
    try {
      const response = await api.post('/auth/forgot-password', { email });
      
      if (response.data.success) {
        toast.success('تم إعادة إرسال رابط التعيين بنجاح', {
          duration: 4000,
          icon: '📧',
          style: { background: '#10B981', color: '#fff', borderRadius: '12px' }
        });
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'فشل إعادة الإرسال', {
        duration: 4000,
        icon: '❌'
      });
    } finally {
      setIsLoading(false);
    }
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
              <KeyIcon className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">نسيت كلمة المرور؟</h2>
            <p className="text-blue-100 text-sm max-w-xs mx-auto">
              لا تقلق، أدخل بريدك الإلكتروني وسنرسل لك رابطاً لإعادة تعيين كلمة المرور.
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="p-8">
          <AnimatePresence mode="wait">
            {isSubmitted ? (
              <SuccessMessage 
                key="success"
                email={email} 
                onResend={handleResend} 
                isLoading={isLoading}
              />
            ) : (
              <EmailForm
                key="form"
                email={email}
                setEmail={setEmail}
                error={error}
                isLoading={isLoading}
                onSubmit={handleSubmit}
              />
            )}
          </AnimatePresence>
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