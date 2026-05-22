// front-end/src/pages/RegisterPage.tsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { 
  EnvelopeIcon, 
  LockClosedIcon, 
  UserIcon, 
  PhoneIcon,
  BriefcaseIcon,
  UserPlusIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';

// ✅ تعريف نوع role محلياً ليتطابق مع RegisterData
type UserRole = 'user' | 'owner' | 'broker';

// ✅ مكون تلميحات كلمة المرور
const PasswordHints = ({ password }: { password: string }) => {
  const checks = [
    { label: '6 أحرف على الأقل', isValid: password.length >= 6 },
    { label: 'يحتوي على حرف', isValid: /[A-Za-z]/.test(password) },
    { label: 'يحتوي على رقم', isValid: /[0-9]/.test(password) },
  ];

  return (
    <div className="mt-2 text-xs space-y-1">
      {checks.map((check, i) => (
        <div key={i} className={`flex items-center gap-1.5 transition-colors ${check.isValid ? 'text-green-600' : 'text-gray-400'}`}>
          {check.isValid ? (
            <CheckCircleIcon className="w-3 h-3" />
          ) : (
            <XCircleIcon className="w-3 h-3" />
          )}
          <span>{check.label}</span>
        </div>
      ))}
    </div>
  );
};

export default function RegisterPage() {
  // ✅ تصحيح نوع role - استخدام النوع المحدد
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    role: 'user' as UserRole  // ✅ تأكيد النوع
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const navigate = useNavigate();
  const { register } = useAuth();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    // ✅ معالجة خاصة لحقل role - تحويل القيمة إلى النوع الصحيح
    if (name === 'role') {
      setFormData(prev => ({ ...prev, [name]: value as UserRole }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
    
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'الاسم الكامل مطلوب';
    } else if (formData.name.length < 2) {
      newErrors.name = 'الاسم يجب أن يكون حرفين على الأقل';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email) {
      newErrors.email = 'البريد الإلكتروني مطلوب';
    } else if (!emailRegex.test(formData.email)) {
      newErrors.email = 'صيغة البريد الإلكتروني غير صحيحة';
    }

    if (!formData.password) {
      newErrors.password = 'كلمة المرور مطلوبة';
    } else if (formData.password.length < 6) {
      newErrors.password = 'كلمة المرور يجب أن تكون 6 أحرف على الأقل';
    } else if (!/[A-Za-z]/.test(formData.password) || !/[0-9]/.test(formData.password)) {
      newErrors.password = 'كلمة المرور يجب أن تحتوي على حرف ورقم على الأقل';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'كلمتا المرور غير متطابقتين';
    }

    if (formData.phone) {
      const phoneRegex = /^[0-9]{10,15}$/;
      if (!phoneRegex.test(formData.phone.replace(/\s/g, ''))) {
        newErrors.phone = 'رقم الهاتف يجب أن يكون بين 10-15 رقم';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setIsLoading(true);
    
    // ✅ تحضير البيانات للإرسال - إزالة confirmPassword
    const registerData = {
      name: formData.name,
      email: formData.email,
      password: formData.password,
      phone: formData.phone || undefined,
      role: formData.role
    };
    
    const result = await register(registerData);
    
    if (result.success && result.user) {
      toast.success('تم إنشاء الحساب بنجاح!');
      
      if (result.user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/user/dashboard', { replace: true });
      }
    } else {
      let errorMessage = result.message || 'فشل إنشاء الحساب';
      
      if (errorMessage.includes('already exists') || errorMessage.includes('duplicate')) {
        errorMessage = 'البريد الإلكتروني مستخدم بالفعل';
        setErrors(prev => ({ ...prev, email: errorMessage }));
      } else if (errorMessage.includes('Password')) {
        errorMessage = 'كلمة المرور يجب أن تكون 6 أحرف على الأقل وتحتوي على حرف ورقم';
        setErrors(prev => ({ ...prev, password: errorMessage }));
      }
      
      toast.error(errorMessage);
    }
    
    setIsLoading(false);
  };

  const canRegisterAsBroker = true;

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-gray-50 py-12 px-4 sm:px-6 lg:px-8" dir="rtl">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-2xl w-full bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden"
      >
        {/* رأس البطاقة */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-8 text-center">
          <Link to="/" className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl shadow-lg mb-4 hover:scale-105 transition-transform duration-200">
            <UserPlusIcon className="w-8 h-8 text-blue-600" />
          </Link>
          <h2 className="text-2xl font-bold text-white mb-2">إنشاء حساب جديد</h2>
          <p className="text-blue-100 text-sm">انضم إلينا وابدأ رحلتك في عالم العقارات</p>
        </div>

        {/* نموذج التسجيل */}
        <div className="p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* حقل الاسم */}
              <div>
                <label htmlFor="name" className="block text-sm font-bold text-gray-700 mb-2">
                  الاسم الكامل <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <UserIcon className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleChange}
                    disabled={isLoading}
                    className={`block w-full pl-3 pr-10 py-3 border ${
                      errors.name ? 'border-red-300 ring-1 ring-red-300' : 'border-gray-200'
                    } rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all`}
                    placeholder="أحمد محمد"
                  />
                </div>
                {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
              </div>

              {/* حقل البريد الإلكتروني */}
              <div>
                <label htmlFor="email" className="block text-sm font-bold text-gray-700 mb-2">
                  البريد الإلكتروني <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <EnvelopeIcon className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    dir="ltr"
                    disabled={isLoading}
                    className={`block w-full pl-3 pr-10 py-3 border ${
                      errors.email ? 'border-red-300 ring-1 ring-red-300' : 'border-gray-200'
                    } rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-right`}
                    placeholder="name@example.com"
                  />
                </div>
                {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
              </div>

              {/* حقل كلمة المرور */}
              <div>
                <label htmlFor="password" className="block text-sm font-bold text-gray-700 mb-2">
                  كلمة المرور <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <LockClosedIcon className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleChange}
                    dir="ltr"
                    disabled={isLoading}
                    className={`block w-full pl-3 pr-10 py-3 border ${
                      errors.password ? 'border-red-300 ring-1 ring-red-300' : 'border-gray-200'
                    } rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-right`}
                    placeholder="••••••••"
                  />
                </div>
                {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password}</p>}
                <PasswordHints password={formData.password} />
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
                    name="confirmPassword"
                    type="password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    dir="ltr"
                    disabled={isLoading}
                    className={`block w-full pl-3 pr-10 py-3 border ${
                      errors.confirmPassword ? 'border-red-300 ring-1 ring-red-300' : 'border-gray-200'
                    } rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-right`}
                    placeholder="••••••••"
                  />
                </div>
                {errors.confirmPassword && <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>}
              </div>

              {/* حقل رقم الهاتف */}
              <div>
                <label htmlFor="phone" className="block text-sm font-bold text-gray-700 mb-2">
                  رقم الهاتف <span className="text-gray-400 font-normal text-xs">(اختياري)</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <PhoneIcon className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={handleChange}
                    dir="ltr"
                    disabled={isLoading}
                    className={`block w-full pl-3 pr-10 py-3 border ${
                      errors.phone ? 'border-red-300 ring-1 ring-red-300' : 'border-gray-200'
                    } rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-right`}
                    placeholder="0999123456"
                  />
                </div>
                {errors.phone && <p className="mt-1 text-sm text-red-600">{errors.phone}</p>}
              </div>

              {/* حقل نوع الحساب */}
              <div>
                <label htmlFor="role" className="block text-sm font-bold text-gray-700 mb-2">
                  نوع الحساب
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <BriefcaseIcon className="h-5 w-5 text-gray-400" />
                  </div>
                  <select
                    id="role"
                    name="role"
                    value={formData.role}
                    onChange={handleChange}
                    disabled={isLoading}
                    className="block w-full pl-3 pr-10 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all appearance-none bg-white"
                  >
                    <option value="user">👤 باحث عن عقار (مستخدم عادي)</option>
                    <option value="owner">🏢 مالك عقار / مكتب عقاري</option>
                    {canRegisterAsBroker && (
                      <option value="broker">🤝 وسيط عقاري</option>
                    )}
                  </select>
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
                <p className="text-gray-400 text-xs mt-1">
                  {formData.role === 'owner' 
                    ? '🏠 يمكنك نشر عقاراتك للبيع أو الإيجار وإدارة طلبات الاهتمام'
                    : formData.role === 'broker'
                    ? '🤝 يمكنك إدارة عقارات العملاء والتواصل مع المشترين'
                    : '🔍 يمكنك البحث عن عقارات والتواصل مع المالكين والوسطاء'}
                </p>
              </div>
            </div>

            {/* زر الإرسال */}
            <motion.div 
              className="pt-4"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    جاري إنشاء الحساب...
                  </>
                ) : (
                  <>
                    <UserPlusIcon className="w-5 h-5" />
                    إنشاء حساب
                  </>
                )}
              </button>
            </motion.div>
          </form>

          {/* رابط تسجيل الدخول */}
          <div className="mt-8 text-center">
            <p className="text-sm text-gray-600">
              لديك حساب بالفعل؟{' '}
              <Link to="/login" className="font-bold text-blue-600 hover:text-blue-500 transition-colors">
                تسجيل الدخول
              </Link>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}