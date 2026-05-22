import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { 
  LockClosedIcon, 
  CheckCircleIcon, 
  ExclamationTriangleIcon,
  ArrowRightIcon,
  EyeIcon,
  EyeSlashIcon
} from '@heroicons/react/24/outline';
import api from '../services/api';

// ✅ مكون تلميحات كلمة المرور
const PasswordStrengthHints = ({ password }: { password: string }) => {
  const checks = [
    { label: '6 أحرف على الأقل', isValid: password.length >= 6 },
    { label: 'يحتوي على حرف', isValid: /[A-Za-z]/.test(password) },
    { label: 'يحتوي على رقم', isValid: /[0-9]/.test(password) },
  ];
  
  const strength = checks.filter(c => c.isValid).length;
  const strengthText = strength === 3 ? 'قوية' : strength === 2 ? 'متوسطة' : 'ضعيفة';
  const strengthColor = strength === 3 ? 'text-green-600' : strength === 2 ? 'text-amber-600' : 'text-red-500';

  if (!password) return null;

  return (
    <div className="mt-2">
      <div className="flex items-center gap-2 mb-1">
        <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div 
            className={`h-full transition-all duration-300 ${
              strength === 3 ? 'w-full bg-green-500' : 
              strength === 2 ? 'w-2/3 bg-amber-500' : 
              'w-1/3 bg-red-500'
            }`}
          />
        </div>
        <span className={`text-xs font-medium ${strengthColor}`}>{strengthText}</span>
      </div>
      <div className="text-xs space-y-1">
        {checks.map((check, i) => (
          <div key={i} className={`flex items-center gap-1.5 transition-colors ${check.isValid ? 'text-green-600' : 'text-gray-400'}`}>
            {check.isValid ? (
              <CheckCircleIcon className="w-3 h-3" />
            ) : (
              <ExclamationTriangleIcon className="w-3 h-3" />
            )}
            <span>{check.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [errors, setErrors] = useState<{ password?: string; confirmPassword?: string; general?: string }>({});
  
  const navigate = useNavigate();

  // ✅ تأثير للعد التنازلي والتوجيه بعد النجاح
  useEffect(() => {
    if (isSuccess && countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else if (isSuccess && countdown === 0) {
      navigate('/login', { replace: true });
    }
  }, [isSuccess, countdown, navigate]);

  const validateForm = () => {
    const newErrors: { password?: string; confirmPassword?: string } = {};
    let isValid = true;

    if (!newPassword) {
      newErrors.password = 'كلمة المرور الجديدة مطلوبة';
      isValid = false;
    } else if (newPassword.length < 6) {
      newErrors.password = 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل';
      isValid = false;
    } else if (!/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      newErrors.password = 'يجب أن تحتوي كلمة المرور على حرف ورقم على الأقل';
      isValid = false;
    }

    if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = 'كلمتا المرور غير متطابقتين';
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setIsLoading(true);
    setErrors({});

    try {
      // ✅ استخدام المسار الصحيح (baseURL موجود في api)
      await api.post('/auth/reset-password', { 
        resetToken: token,  // ✅ الاسم الصحيح كما في Backend
        newPassword: newPassword 
      });
      
      setIsSuccess(true);
      toast.success('تم إعادة تعيين كلمة المرور بنجاح!');
      
    } catch (error: any) {
      console.error('Reset password error:', error);
      
      let errorMessage = 'حدث خطأ أثناء إعادة تعيين كلمة المرور';
      
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
        if (errorMessage.includes('expired')) {
          errorMessage = 'انتهت صلاحية رابط إعادة التعيين. يرجى طلب رابط جديد.';
        } else if (errorMessage.includes('invalid')) {
          errorMessage = 'رابط إعادة التعيين غير صالح. يرجى طلب رابط جديد.';
        }
      }
      
      setErrors({ general: errorMessage });
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // ✅ إذا لم يكن هناك توكن في الرابط
  if (!token) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-gray-50 py-12 px-4 sm:px-6 lg:px-8" dir="rtl">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden p-8 text-center"
        >
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-100 mb-4">
            <ExclamationTriangleIcon className="h-10 w-10 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">رابط غير صالح</h2>
          <p className="text-gray-600 mb-8 leading-relaxed">
            رابط إعادة تعيين كلمة المرور هذا غير صالح أو منتهي الصلاحية. يرجى طلب رابط جديد.
          </p>
          <Link
            to="/forgot-password"
            className="w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 transition-all"
          >
            طلب رابط جديد
            <ArrowRightIcon className="w-4 h-4" />
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-gray-50 py-12 px-4 sm:px-6 lg:px-8" dir="rtl">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden"
      >
        {/* رأس البطاقة */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-10 text-center">
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.1, type: 'spring' }}
            className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl shadow-lg mb-4"
          >
            <LockClosedIcon className="w-8 h-8 text-blue-600" />
          </motion.div>
          <h2 className="text-2xl font-bold text-white mb-2">إعادة تعيين كلمة المرور</h2>
          <p className="text-blue-100 text-sm leading-relaxed">
            الرجاء إدخال كلمة المرور الجديدة لحسابك
          </p>
        </div>

        <div className="p-8">
          {/* ✅ رسالة الخطأ العامة */}
          {errors.general && (
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-center gap-2"
            >
              <ExclamationTriangleIcon className="w-5 h-5 shrink-0" />
              <span>{errors.general}</span>
            </motion.div>
          )}

          {isSuccess ? (
            /* رسالة النجاح */
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center"
            >
              <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-4">
                <CheckCircleIcon className="h-10 w-10 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">تم بنجاح!</h3>
              <p className="text-sm text-gray-600 mb-4 leading-relaxed">
                تم تغيير كلمة المرور الخاصة بك بنجاح. يمكنك الآن تسجيل الدخول باستخدام كلمة المرور الجديدة.
              </p>
              <div className="text-sm font-bold text-blue-600 mb-6 bg-blue-50 py-3 rounded-xl">
                سيتم تحويلك لصفحة الدخول خلال {countdown} ثوانٍ...
              </div>
              <Link
                to="/login"
                className="w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-gray-300 rounded-xl shadow-sm text-sm font-bold text-gray-700 bg-white hover:bg-gray-50 transition-all"
              >
                <ArrowRightIcon className="w-5 h-5" />
                الانتقال لتسجيل الدخول الآن
              </Link>
            </motion.div>
          ) : (
            /* نموذج إعادة التعيين */
            <form onSubmit={handleSubmit} className="space-y-6">
              
              {/* حقل كلمة المرور الجديدة */}
              <div>
                <label htmlFor="newPassword" className="block text-sm font-bold text-gray-700 mb-2">
                  كلمة المرور الجديدة <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <LockClosedIcon className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="newPassword"
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (errors.password) setErrors({ ...errors, password: '' });
                    }}
                    dir="ltr"
                    className={`block w-full pl-10 pr-10 py-3 border ${
                      errors.password ? 'border-red-300 ring-1 ring-red-300' : 'border-gray-200'
                    } rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-right`}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password}</p>}
                <PasswordStrengthHints password={newPassword} />
              </div>

              {/* حقل تأكيد كلمة المرور */}
              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-bold text-gray-700 mb-2">
                  تأكيد كلمة المرور <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <LockClosedIcon className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (errors.confirmPassword) setErrors({ ...errors, confirmPassword: '' });
                    }}
                    dir="ltr"
                    className={`block w-full pl-10 pr-10 py-3 border ${
                      errors.confirmPassword ? 'border-red-300 ring-1 ring-red-300' : 'border-gray-200'
                    } rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-right`}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showConfirmPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                  </button>
                </div>
                {errors.confirmPassword && <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>}
              </div>

              {/* زر الإرسال */}
              <motion.button
                type="submit"
                disabled={isLoading}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    جاري الحفظ...
                  </>
                ) : (
                  'تغيير كلمة المرور'
                )}
              </motion.button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}