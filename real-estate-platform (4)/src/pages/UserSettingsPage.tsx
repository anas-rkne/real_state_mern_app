import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  KeyIcon, 
  BellIcon, 
  ShieldCheckIcon, 
  ArrowPathIcon,
  CheckCircleIcon,
  DevicePhoneMobileIcon,
  EnvelopeIcon,
  EyeIcon,
  EyeSlashIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

// ✅ مكون قوة كلمة المرور
const PasswordStrengthIndicator = ({ password }: { password: string }) => {
  const checks = [
    { label: '6 أحرف على الأقل', isValid: password.length >= 6 },
    { label: 'يحتوي على حرف', isValid: /[A-Za-z]/.test(password) },
    { label: 'يحتوي على رقم', isValid: /[0-9]/.test(password) },
  ];
  
  const strength = checks.filter(c => c.isValid).length;
  const strengthText = strength === 3 ? 'قوية' : strength === 2 ? 'متوسطة' : 'ضعيفة';
  const strengthColor = strength === 3 ? 'bg-green-500' : strength === 2 ? 'bg-amber-500' : 'bg-red-500';
  const strengthTextColor = strength === 3 ? 'text-green-600' : strength === 2 ? 'text-amber-600' : 'text-red-500';

  if (!password) return null;

  return (
    <div className="mt-2">
      <div className="flex items-center gap-2 mb-1">
        <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div 
            className={`h-full transition-all duration-300 ${
              strength === 3 ? 'w-full' : strength === 2 ? 'w-2/3' : 'w-1/3'
            } ${strengthColor}`}
          />
        </div>
        <span className={`text-xs font-medium ${strengthTextColor}`}>{strengthText}</span>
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

interface UserSettings {
  notifications: {
    emailAlerts: boolean;
    pushNotifications: boolean;
    marketingEmails: boolean;
    smsAlerts: boolean;
  };
  privacy: {
    profileVisible: boolean;
    showPhone: boolean;
    showEmail: boolean;
  };
}

export default function UserSettingsPage() {
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'security' | 'notifications' | 'privacy'>('security');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Security State
  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: ''
  });

  // Notifications & Privacy State - استخدام القيم الافتراضية
  const [settings, setSettings] = useState<UserSettings>({
    notifications: {
      emailAlerts: true,
      pushNotifications: true,
      marketingEmails: false,
      smsAlerts: false
    },
    privacy: {
      profileVisible: true,
      showPhone: false,
      showEmail: false
    }
  });

  // ✅ جلب الإعدادات - استخدام localStorage أو API مخصص
  useEffect(() => {
    const fetchSettings = async () => {
      setIsLoading(true);
      try {
        // ✅ محاولة جلب الإعدادات من localStorage أولاً
        const savedSettings = localStorage.getItem('userSettings');
        if (savedSettings) {
          setSettings(JSON.parse(savedSettings));
        }
        
        // ✅ إذا كان هناك API مخصص للإعدادات
        // ملاحظة: Backend لا يحتوي على endpoint /users/settings حالياً
        // يمكن إضافته لاحقاً، حالياً نستخدم localStorage
      } catch (error: any) {
        console.error('Failed to fetch settings:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSettings();
  }, []);

  // ✅ حفظ الإعدادات في localStorage
  const saveSettingsToLocal = (newSettings: UserSettings) => {
    localStorage.setItem('userSettings', JSON.stringify(newSettings));
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPasswords({ ...passwords, [e.target.name]: e.target.value });
  };

  const handleNotificationToggle = (key: keyof typeof settings.notifications) => {
    setSettings(prev => {
      const newSettings = {
        ...prev,
        notifications: {
          ...prev.notifications,
          [key]: !prev.notifications[key]
        }
      };
      saveSettingsToLocal(newSettings);
      return newSettings;
    });
  };

  const handlePrivacyToggle = (key: keyof typeof settings.privacy) => {
    setSettings(prev => {
      const newSettings = {
        ...prev,
        privacy: {
          ...prev.privacy,
          [key]: !prev.privacy[key]
        }
      };
      saveSettingsToLocal(newSettings);
      return newSettings;
    });
  };

  const handleSaveSecurity = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!passwords.current) {
      toast.error('كلمة المرور الحالية مطلوبة');
      return;
    }
    
    if (passwords.new !== passwords.confirm) {
      toast.error('كلمة المرور الجديدة غير متطابقة');
      return;
    }
    
    if (passwords.new.length < 6) {
      toast.error('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
      return;
    }
    
    if (!/[A-Za-z]/.test(passwords.new) || !/[0-9]/.test(passwords.new)) {
      toast.error('كلمة المرور يجب أن تحتوي على حرف ورقم على الأقل');
      return;
    }

    setIsSubmitting(true);
    try {
      // ✅ استخدام المسار الصحيح من authController
      await api.put('/auth/change-password', {
        currentPassword: passwords.current,
        newPassword: passwords.new
      });
      
      toast.success('تم تحديث كلمة المرور بنجاح');
      setPasswords({ current: '', new: '', confirm: '' });
    } catch (error: any) {
      console.error('Failed to change password:', error);
      const errorMessage = error.response?.data?.message || 'فشل تغيير كلمة المرور';
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSavePreferences = async () => {
    setIsSubmitting(true);
    try {
      // ✅ حفظ الإعدادات في localStorage (حالياً)
      saveSettingsToLocal(settings);
      
      // ✅ تحديث privacy في user إذا لزم الأمر
      if (activeTab === 'privacy') {
        // ملاحظة: تحديث الخصوصية يتم محلياً فقط حالياً
        // يمكن إضافة API endpoint لاحقاً
      }
      
      toast.success('تم حفظ التفضيلات بنجاح');
    } catch (error: any) {
      console.error('Failed to save preferences:', error);
      toast.error(error.response?.data?.message || 'فشل حفظ التفضيلات');
    } finally {
      setIsSubmitting(false);
    }
  };

  const tabs = [
    { id: 'security' as const, label: 'الأمان وكلمة المرور', icon: KeyIcon },
    { id: 'notifications' as const, label: 'تفضيلات الإشعارات', icon: BellIcon },
    { id: 'privacy' as const, label: 'الخصوصية', icon: ShieldCheckIcon },
  ];

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 flex justify-center" dir="rtl">
        <ArrowPathIcon className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8" dir="rtl">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
          إعدادات الحساب
        </h1>
        <p className="text-gray-500 mt-2">إدارة الأمان، الإشعارات، وتفضيلات الخصوصية الخاصة بك</p>
      </motion.div>

      <div className="flex flex-col md:flex-row gap-8">
        
        {/* Sidebar Navigation */}
        <div className="w-full md:w-64 flex-shrink-0">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden sticky top-24"
          >
            <nav className="flex flex-col">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-3 px-6 py-4 text-right transition-all duration-200 ${
                    activeTab === tab.id 
                      ? 'bg-gradient-to-r from-blue-50 to-blue-100 text-blue-700 border-r-4 border-blue-600 font-bold' 
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <tab.icon className="w-5 h-5" />
                  {tab.label}
                </button>
              ))}
            </nav>
          </motion.div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 sm:p-8"
          >
            
            {/* Security Tab */}
            {activeTab === 'security' && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                  <KeyIcon className="w-6 h-6 text-blue-600" />
                  تغيير كلمة المرور
                </h2>
                <form onSubmit={handleSaveSecurity} className="space-y-6 max-w-md">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      كلمة المرور الحالية <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showCurrentPassword ? 'text' : 'password'}
                        name="current"
                        value={passwords.current}
                        onChange={handlePasswordChange}
                        required
                        disabled={isSubmitting}
                        dir="ltr"
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all disabled:opacity-60 text-right"
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        {showCurrentPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      كلمة المرور الجديدة <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        name="new"
                        value={passwords.new}
                        onChange={handlePasswordChange}
                        required
                        disabled={isSubmitting}
                        dir="ltr"
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all disabled:opacity-60 text-right"
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        {showNewPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                      </button>
                    </div>
                    <PasswordStrengthIndicator password={passwords.new} />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      تأكيد كلمة المرور الجديدة <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        name="confirm"
                        value={passwords.confirm}
                        onChange={handlePasswordChange}
                        required
                        disabled={isSubmitting}
                        dir="ltr"
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all disabled:opacity-60 text-right"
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
                  </div>
                  
                  <motion.button
                    type="submit"
                    disabled={isSubmitting}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white font-bold py-3 px-6 rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-70 flex justify-center items-center gap-2 shadow-md"
                  >
                    {isSubmitting ? (
                      <>
                        <ArrowPathIcon className="w-5 h-5 animate-spin" />
                        جاري التحديث...
                      </>
                    ) : (
                      <>
                        <CheckCircleIcon className="w-5 h-5" />
                        تحديث كلمة المرور
                      </>
                    )}
                  </motion.button>
                </form>
              </div>
            )}

            {/* Notifications Tab */}
            {activeTab === 'notifications' && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                  <BellIcon className="w-6 h-6 text-blue-600" />
                  إعدادات الإشعارات
                </h2>
                <div className="space-y-6">
                  
                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 }}
                    className="flex items-center justify-between py-4 border-b border-gray-100"
                  >
                    <div className="flex items-start gap-3">
                      <EnvelopeIcon className="w-5 h-5 text-gray-400 mt-0.5" />
                      <div>
                        <h3 className="font-bold text-gray-900">تنبيهات البريد الإلكتروني</h3>
                        <p className="text-sm text-gray-500 mt-1">استلام تحديثات حول العقارات والرسائل عبر البريد</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={settings.notifications.emailAlerts} 
                        onChange={() => handleNotificationToggle('emailAlerts')}
                        disabled={isSubmitting}
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </motion.div>

                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 }}
                    className="flex items-center justify-between py-4 border-b border-gray-100"
                  >
                    <div className="flex items-start gap-3">
                      <BellIcon className="w-5 h-5 text-gray-400 mt-0.5" />
                      <div>
                        <h3 className="font-bold text-gray-900">إشعارات المتصفح (Push)</h3>
                        <p className="text-sm text-gray-500 mt-1">استلام إشعارات فورية على جهازك</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={settings.notifications.pushNotifications} 
                        onChange={() => handleNotificationToggle('pushNotifications')}
                        disabled={isSubmitting}
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </motion.div>

                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 }}
                    className="flex items-center justify-between py-4 border-b border-gray-100"
                  >
                    <div className="flex items-start gap-3">
                      <DevicePhoneMobileIcon className="w-5 h-5 text-gray-400 mt-0.5" />
                      <div>
                        <h3 className="font-bold text-gray-900">رسائل SMS</h3>
                        <p className="text-sm text-gray-500 mt-1">تنبيهات نصية للمواعيد الهامة</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={settings.notifications.smsAlerts} 
                        onChange={() => handleNotificationToggle('smsAlerts')}
                        disabled={isSubmitting}
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </motion.div>

                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.25 }}
                    className="flex items-center justify-between py-4"
                  >
                    <div className="flex items-start gap-3">
                      <BellIcon className="w-5 h-5 text-gray-400 mt-0.5" />
                      <div>
                        <h3 className="font-bold text-gray-900">العروض التسويقية</h3>
                        <p className="text-sm text-gray-500 mt-1">استلام آخر العروض والأخبار العقارية</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={settings.notifications.marketingEmails} 
                        onChange={() => handleNotificationToggle('marketingEmails')}
                        disabled={isSubmitting}
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </motion.div>

                  <div className="pt-6">
                    <motion.button
                      onClick={handleSavePreferences}
                      disabled={isSubmitting}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="bg-gradient-to-r from-blue-600 to-blue-700 text-white font-bold py-3 px-8 rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-70 flex items-center gap-2 shadow-md"
                    >
                      {isSubmitting ? (
                        <>
                          <ArrowPathIcon className="w-5 h-5 animate-spin" />
                          جاري الحفظ...
                        </>
                      ) : (
                        <>
                          <CheckCircleIcon className="w-5 h-5" />
                          حفظ التفضيلات
                        </>
                      )}
                    </motion.button>
                  </div>
                </div>
              </div>
            )}

            {/* Privacy Tab */}
            {activeTab === 'privacy' && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                  <ShieldCheckIcon className="w-6 h-6 text-blue-600" />
                  إعدادات الخصوصية
                </h2>
                <div className="space-y-6">
                  
                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 }}
                    className="flex items-center justify-between py-4 border-b border-gray-100"
                  >
                    <div>
                      <h3 className="font-bold text-gray-900">ظهور الملف الشخصي</h3>
                      <p className="text-sm text-gray-500 mt-1">السماح للمستخدمين الآخرين برؤية ملفك الشخصي</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={settings.privacy.profileVisible} 
                        onChange={() => handlePrivacyToggle('profileVisible')}
                        disabled={isSubmitting}
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </motion.div>

                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 }}
                    className="flex items-center justify-between py-4 border-b border-gray-100"
                  >
                    <div>
                      <h3 className="font-bold text-gray-900">إظهار رقم الجوال</h3>
                      <p className="text-sm text-gray-500 mt-1">عرض رقم جوالك للعامة في صفحتك الشخصية</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={settings.privacy.showPhone} 
                        onChange={() => handlePrivacyToggle('showPhone')}
                        disabled={isSubmitting}
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </motion.div>

                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 }}
                    className="flex items-center justify-between py-4"
                  >
                    <div>
                      <h3 className="font-bold text-gray-900">إظهار البريد الإلكتروني</h3>
                      <p className="text-sm text-gray-500 mt-1">عرض بريدك الإلكتروني للعامة</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={settings.privacy.showEmail} 
                        onChange={() => handlePrivacyToggle('showEmail')}
                        disabled={isSubmitting}
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </motion.div>

                  <div className="pt-6">
                    <motion.button
                      onClick={handleSavePreferences}
                      disabled={isSubmitting}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="bg-gradient-to-r from-blue-600 to-blue-700 text-white font-bold py-3 px-8 rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-70 flex items-center gap-2 shadow-md"
                    >
                      {isSubmitting ? (
                        <>
                          <ArrowPathIcon className="w-5 h-5 animate-spin" />
                          جاري الحفظ...
                        </>
                      ) : (
                        <>
                          <CheckCircleIcon className="w-5 h-5" />
                          حفظ التفضيلات
                        </>
                      )}
                    </motion.button>
                  </div>
                </div>
              </div>
            )}

          </motion.div>
        </div>

      </div>
    </div>
  );
}