import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Cog6ToothIcon, 
  GlobeAltIcon, 
  CurrencyDollarIcon, 
  ShieldCheckIcon,
  BellIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ServerIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  ChartBarIcon,
  UserGroupIcon,
  HomeModernIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../../services/api';

// ✅ Interfaces متطابقة مع Backend
interface GeneralSettings {
  siteName: string;
  siteDescription: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  maintenanceMode: boolean;
  logoUrl?: string;
  faviconUrl?: string;
  facebookUrl?: string;
  twitterUrl?: string;
  instagramUrl?: string;
}

interface FinancialSettings {
  commissionRate: number;
  vatRate: number;
  currency: string;
  minWithdrawalAmount: number;
  currencySymbol: string;
  currencyPosition: 'before' | 'after';
}

interface SecuritySettings {
  requireEmailVerification: boolean;
  maxLoginAttempts: number;
  sessionTimeoutMinutes: number;
  twoFactorAuth: boolean;
  passwordExpiryDays: number;
  enableCaptcha: boolean;
}

interface NotificationSettings {
  emailNotifications: boolean;
  smsNotifications: boolean;
  pushNotifications: boolean;
  newPropertyNotifications: boolean;
  newInterestNotifications: boolean;
  dailyDigest: boolean;
}

// ✅ Skeleton Loader
const SettingsSkeleton = () => (
  <div className="animate-pulse">
    <div className="flex flex-col md:flex-row gap-8">
      <div className="w-full md:w-64">
        <div className="bg-white rounded-2xl p-4 space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-12 bg-gray-200 rounded-xl"></div>
          ))}
        </div>
      </div>
      <div className="flex-1">
        <div className="bg-white rounded-2xl p-6 space-y-6">
          <div className="h-8 bg-gray-200 rounded w-48"></div>
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-14 bg-gray-200 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </div>
);

// ✅ Stat Card Component
const StatCard = ({ title, value, icon: Icon, color }: { 
  title: string; 
  value: string | number; 
  icon: any; 
  color: string;
}) => (
  <motion.div
    whileHover={{ y: -2 }}
    className={`bg-gradient-to-br ${color} rounded-2xl p-5 shadow-sm`}
  >
    <div className="flex items-center justify-between">
      <div>
        <p className="text-white/80 text-sm mb-1">{title}</p>
        <p className="text-white text-2xl font-bold">{value}</p>
      </div>
      <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
  </motion.div>
);

// ✅ Toggle Switch Component
const ToggleSwitch = ({ 
  enabled, 
  onChange, 
  label, 
  description,
  disabled = false 
}: { 
  enabled: boolean; 
  onChange: (enabled: boolean) => void; 
  label: string; 
  description?: string;
  disabled?: boolean;
}) => (
  <div className="flex items-center justify-between py-4 border-b border-gray-100 last:border-0">
    <div>
      <h3 className="font-bold text-gray-900">{label}</h3>
      {description && <p className="text-sm text-gray-500 mt-1">{description}</p>}
    </div>
    <button
      type="button"
      onClick={() => !disabled && onChange(!enabled)}
      disabled={disabled}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
        enabled ? 'bg-blue-600' : 'bg-gray-200'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
          enabled ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

// ✅ Input Field Component
// ✅ تحديث InputField component ليدعم select أيضاً
const InputField = ({ 
  label, 
  name, 
  value, 
  onChange, 
  type = 'text',
  placeholder,
  dir,
  required,
  disabled,
  options // ✅ إضافة options للـ select
}: { 
  label: string;
  name: string;
  value: string | number;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
  type?: string;
  placeholder?: string;
  dir?: 'ltr' | 'rtl';
  required?: boolean;
  disabled?: boolean;
  options?: { value: string; label: string }[];
}) => {
  if (type === 'select' && options) {
    return (
      <div>
        <label className="block text-sm font-bold text-gray-700 mb-2">
          {label}
          {required && <span className="text-red-500 mr-1">*</span>}
        </label>
        <select
          name={name}
          value={value}
          onChange={onChange}
          disabled={disabled}
          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all disabled:bg-gray-50 disabled:text-gray-500 bg-white"
        >
          {options.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>
    );
  }
  
  if (type === 'textarea') {
    return (
      <div>
        <label className="block text-sm font-bold text-gray-700 mb-2">
          {label}
          {required && <span className="text-red-500 mr-1">*</span>}
        </label>
        <textarea
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          dir={dir}
          disabled={disabled}
          rows={3}
          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all resize-none disabled:bg-gray-50 disabled:text-gray-500"
        />
      </div>
    );
  }
  
  return (
    <div>
      <label className="block text-sm font-bold text-gray-700 mb-2">
        {label}
        {required && <span className="text-red-500 mr-1">*</span>}
      </label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        dir={dir}
        disabled={disabled}
        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all disabled:bg-gray-50 disabled:text-gray-500"
      />
    </div>
  );
};

// ✅ Section Component with Animation
const Section = ({ title, icon: Icon, children, onSave, isSaving }: { 
  title: string; 
  icon: any; 
  children: React.ReactNode;
  onSave?: () => void;
  isSaving?: boolean;
}) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
    className="space-y-6"
  >
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
      <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
        <Icon className="w-6 h-6 text-blue-600" />
        {title}
      </h2>
      {onSave && (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={onSave}
          disabled={isSaving}
          className="bg-blue-600 text-white font-medium py-2 px-6 rounded-xl hover:bg-blue-700 transition-all disabled:opacity-50 flex items-center gap-2 text-sm shadow-sm"
        >
          {isSaving ? (
            <>
              <ArrowPathIcon className="w-4 h-4 animate-spin" />
              جاري الحفظ...
            </>
          ) : (
            <>
              <CheckCircleIcon className="w-4 h-4" />
              حفظ الإعدادات
            </>
          )}
        </motion.button>
      )}
    </div>
    <div className="space-y-5">
      {children}
    </div>
  </motion.div>
);

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<'general' | 'financial' | 'security' | 'notifications'>('general');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [savingTab, setSavingTab] = useState<string | null>(null);

  // General Settings
  const [generalSettings, setGeneralSettings] = useState<GeneralSettings>({
    siteName: 'منصة عقارات سوريا',
    siteDescription: 'المنصة الأولى للعقارات في سوريا',
    contactEmail: 'support@syria-realestate.com',
    contactPhone: '+963 11 123 4567',
    address: 'دمشق، سوريا',
    maintenanceMode: false,
    logoUrl: '',
    faviconUrl: '',
    facebookUrl: '',
    twitterUrl: '',
    instagramUrl: ''
  });

  // Financial Settings
  const [financialSettings, setFinancialSettings] = useState<FinancialSettings>({
    commissionRate: 2.5,
    vatRate: 0,
    currency: 'SYP',
    minWithdrawalAmount: 100000,
    currencySymbol: 'ل.س',
    currencyPosition: 'after'
  });

  // Security Settings
  const [securitySettings, setSecuritySettings] = useState<SecuritySettings>({
    requireEmailVerification: true,
    maxLoginAttempts: 5,
    sessionTimeoutMinutes: 120,
    twoFactorAuth: false,
    passwordExpiryDays: 90,
    enableCaptcha: true
  });

  // Notification Settings
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>({
    emailNotifications: true,
    smsNotifications: false,
    pushNotifications: true,
    newPropertyNotifications: true,
    newInterestNotifications: true,
    dailyDigest: false
  });

  // ✅ Stats
  const stats = {
    activeSettings: Object.values(generalSettings).filter(v => v === true || (typeof v === 'string' && v.length > 0)).length,
    securityLevel: securitySettings.twoFactorAuth ? 'عالية' : securitySettings.requireEmailVerification ? 'متوسطة' : 'منخفضة',
    notificationChannels: [notificationSettings.emailNotifications, notificationSettings.smsNotifications, notificationSettings.pushNotifications].filter(Boolean).length
  };

  // جلب الإعدادات
  useEffect(() => {
    const fetchSettings = async () => {
      setIsLoading(true);
      try {
        const response = await api.get('/admin/settings');
        
        if (response.data.success) {
          const data = response.data.data;
          if (data.general) setGeneralSettings(prev => ({ ...prev, ...data.general }));
          if (data.financial) setFinancialSettings(prev => ({ ...prev, ...data.financial }));
          if (data.security) setSecuritySettings(prev => ({ ...prev, ...data.security }));
          if (data.notifications) setNotificationSettings(prev => ({ ...prev, ...data.notifications }));
        }
      } catch (error: any) {
        console.error('Failed to fetch settings:', error);
        // استخدام القيم الافتراضية في حالة فشل الجلب
        toast.error('فشل تحميل الإعدادات، جاري استخدام الإعدادات الافتراضية');
      } finally {
        setIsLoading(false);
      }
    };

    fetchSettings();
  }, []);

  // ✅ حفظ الإعدادات حسب القسم
  const saveSettings = async (section: string, data: any) => {
    setSavingTab(section);
    try {
      let payload = {};
      switch (section) {
        case 'general':
          payload = { general: data };
          break;
        case 'financial':
          payload = { financial: data };
          break;
        case 'security':
          payload = { security: data };
          break;
        case 'notifications':
          payload = { notifications: data };
          break;
      }
      
      await api.put('/admin/settings', payload);
      toast.success(`تم حفظ إعدادات ${getSectionName(section)} بنجاح`);
    } catch (error: any) {
      console.error('Failed to save settings:', error);
      toast.error(error.response?.data?.message || `فشل حفظ إعدادات ${getSectionName(section)}`);
    } finally {
      setSavingTab(null);
    }
  };

  const getSectionName = (section: string) => {
    const names: Record<string, string> = {
      general: 'العامة',
      financial: 'المالية',
      security: 'الأمان',
      notifications: 'الإشعارات'
    };
    return names[section] || section;
  };

// ✅ استبدال دالة handleGeneralChange بهذه النسخة
const handleGeneralChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
  const { name, value, type } = e.target;
  // التحقق من وجود خاصية checked (للـ checkbox)
  const checked = (e.target as HTMLInputElement).checked;
  
  setGeneralSettings(prev => ({
    ...prev,
    [name]: type === 'checkbox' ? checked : value
  }));
};

  const handleFinancialChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFinancialSettings(prev => ({
      ...prev,
      [name]: name === 'commissionRate' || name === 'vatRate' || name === 'minWithdrawalAmount' 
        ? parseFloat(value) 
        : value
    }));
  };

  const handleSecurityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setSecuritySettings(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : (type === 'number' ? parseInt(value) : value)
    }));
  };

  const handleNotificationToggle = (name: keyof NotificationSettings, value: boolean) => {
    setNotificationSettings(prev => ({ ...prev, [name]: value }));
  };

  if (isLoading) {
    return <SettingsSkeleton />;
  }

  const tabs = [
    { id: 'general' as const, label: 'الإعدادات العامة', icon: GlobeAltIcon, description: 'معلومات المنصة الأساسية' },
    { id: 'financial' as const, label: 'الإعدادات المالية', icon: CurrencyDollarIcon, description: 'العمولات والضرائب والعملة' },
    { id: 'security' as const, label: 'الأمان والخصوصية', icon: ShieldCheckIcon, description: 'إعدادات الحماية والأمان' },
    { id: 'notifications' as const, label: 'الإشعارات', icon: BellIcon, description: 'إعدادات التنبيهات والإشعارات' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent flex items-center gap-2">
                <Cog6ToothIcon className="w-8 h-8 text-blue-600" />
                إعدادات النظام
              </h1>
              <p className="text-gray-500 mt-1">إدارة الإعدادات العامة والمالية والأمنية للمنصة</p>
            </div>
            <div className="text-sm text-gray-500 bg-white px-4 py-2 rounded-xl shadow-sm">
              آخر تحديث: {new Date().toLocaleString('ar-SA')}
            </div>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6"
        >
          <StatCard title="الإعدادات النشطة" value={stats.activeSettings} icon={Cog6ToothIcon} color="from-blue-500 to-blue-600" />
          <StatCard title="مستوى الأمان" value={stats.securityLevel} icon={ShieldCheckIcon} color="from-emerald-500 to-emerald-600" />
          <StatCard title="قنوات الإشعارات" value={`${stats.notificationChannels}/3`} icon={BellIcon} color="from-amber-500 to-amber-600" />
        </motion.div>

        <div className="flex flex-col md:flex-row gap-8">
          
          {/* Sidebar Navigation */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="w-full md:w-72 flex-shrink-0"
          >
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden sticky top-24">
              <nav className="flex flex-col">
                {tabs.map((tab, idx) => (
                  <motion.button
                    key={tab.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-3 px-6 py-4 text-right transition-all duration-200 group ${
                      activeTab === tab.id 
                        ? 'bg-gradient-to-r from-blue-50 to-white text-blue-700 border-r-4 border-blue-600' 
                        : 'text-gray-600 hover:bg-gray-50 hover:text-blue-600'
                    }`}
                  >
                    <div className={`p-2 rounded-lg transition-colors ${
                      activeTab === tab.id ? 'bg-blue-100' : 'bg-gray-100 group-hover:bg-blue-50'
                    }`}>
                      <tab.icon className={`w-5 h-5 ${
                        activeTab === tab.id ? 'text-blue-600' : 'text-gray-500 group-hover:text-blue-500'
                      }`} />
                    </div>
                    <div className="flex-1 text-right">
                      <div className="font-bold">{tab.label}</div>
                      <div className="text-xs text-gray-400">{tab.description}</div>
                    </div>
                  </motion.button>
                ))}
              </nav>
            </div>
          </motion.div>

          {/* Main Content Area */}
          <div className="flex-1">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
              <AnimatePresence mode="wait">
                
                {/* General Settings Tab */}
                {activeTab === 'general' && (
                  <Section 
                    key="general"
                    title="الإعدادات العامة" 
                    icon={GlobeAltIcon}
                    onSave={() => saveSettings('general', generalSettings)}
                    isSaving={savingTab === 'general'}
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <InputField
                        label="اسم المنصة"
                        name="siteName"
                        value={generalSettings.siteName}
                        onChange={handleGeneralChange}
                        required
                        disabled={savingTab === 'general'}
                      />
                      <InputField
                        label="البريد الإلكتروني للتواصل"
                        name="contactEmail"
                        value={generalSettings.contactEmail}
                        onChange={handleGeneralChange}
                        type="email"
                        dir="ltr"
                        required
                        disabled={savingTab === 'general'}
                      />
                      <InputField
                        label="رقم هاتف التواصل"
                        name="contactPhone"
                        value={generalSettings.contactPhone}
                        onChange={handleGeneralChange}
                        dir="ltr"
                        disabled={savingTab === 'general'}
                      />
                      <InputField
                        label="العنوان"
                        name="address"
                        value={generalSettings.address}
                        onChange={handleGeneralChange}
                        disabled={savingTab === 'general'}
                      />
                      <div className="md:col-span-2">
                        <label className="block text-sm font-bold text-gray-700 mb-2">وصف المنصة</label>
                        <textarea
                          name="siteDescription"
                          value={generalSettings.siteDescription}
                          onChange={handleGeneralChange}
                          rows={3}
                          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all resize-none disabled:bg-gray-50"
                          disabled={savingTab === 'general'}
                        />
                      </div>
                    </div>

                    {/* روابط التواصل الاجتماعي */}
                    <div className="mt-6 pt-6 border-t border-gray-100">
                      <h3 className="font-bold text-gray-900 mb-4">روابط التواصل الاجتماعي</h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <InputField
                          label="فيسبوك"
                          name="facebookUrl"
                          value={generalSettings.facebookUrl || ''}
                          onChange={handleGeneralChange}
                          placeholder="https://facebook.com/..."
                          disabled={savingTab === 'general'}
                        />
                        <InputField
                          label="تويتر"
                          name="twitterUrl"
                          value={generalSettings.twitterUrl || ''}
                          onChange={handleGeneralChange}
                          placeholder="https://twitter.com/..."
                          disabled={savingTab === 'general'}
                        />
                        <InputField
                          label="انستغرام"
                          name="instagramUrl"
                          value={generalSettings.instagramUrl || ''}
                          onChange={handleGeneralChange}
                          placeholder="https://instagram.com/..."
                          disabled={savingTab === 'general'}
                        />
                      </div>
                    </div>

                    <div className="mt-6 pt-6 border-t border-gray-100">
                      <ToggleSwitch
                        enabled={generalSettings.maintenanceMode}
                        onChange={(enabled) => setGeneralSettings(prev => ({ ...prev, maintenanceMode: enabled }))}
                        label="وضع الصيانة"
                        description="إيقاف المنصة مؤقتاً للزوار (سيتمكن الإداريون فقط من الدخول)"
                        disabled={savingTab === 'general'}
                      />
                    </div>
                  </Section>
                )}

                {/* Financial Settings Tab */}
                {activeTab === 'financial' && (
                  <Section 
                    key="financial"
                    title="الإعدادات المالية" 
                    icon={CurrencyDollarIcon}
                    onSave={() => saveSettings('financial', financialSettings)}
                    isSaving={savingTab === 'financial'}
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">نسبة العمولة (%)</label>
                        <input
                          type="number"
                          step="0.1"
                          name="commissionRate"
                          value={financialSettings.commissionRate}
                          onChange={handleFinancialChange}
                          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          disabled={savingTab === 'financial'}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">نسبة الضريبة (%)</label>
                        <input
                          type="number"
                          step="0.1"
                          name="vatRate"
                          value={financialSettings.vatRate}
                          onChange={handleFinancialChange}
                          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          disabled={savingTab === 'financial'}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">العملة الافتراضية</label>
                        <select
                          name="currency"
                          value={financialSettings.currency}
                          onChange={handleFinancialChange}
                          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                          disabled={savingTab === 'financial'}
                        >
                          <option value="SYP">ليرة سورية (SYP)</option>
                          <option value="USD">دولار أمريكي (USD)</option>
                          <option value="EUR">يورو (EUR)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">الحد الأدنى للسحب (ل.س)</label>
                        <input
                          type="number"
                          name="minWithdrawalAmount"
                          value={financialSettings.minWithdrawalAmount}
                          onChange={handleFinancialChange}
                          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          disabled={savingTab === 'financial'}
                        />
                      </div>
                    </div>
                  </Section>
                )}

                {/* Security Settings Tab */}
                {activeTab === 'security' && (
                  <Section 
                    key="security"
                    title="الأمان والخصوصية" 
                    icon={ShieldCheckIcon}
                    onSave={() => saveSettings('security', securitySettings)}
                    isSaving={savingTab === 'security'}
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">الحد الأقصى لمحاولات تسجيل الدخول</label>
                        <input
                          type="number"
                          name="maxLoginAttempts"
                          value={securitySettings.maxLoginAttempts}
                          onChange={handleSecurityChange}
                          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          disabled={savingTab === 'security'}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">مدة انتهاء الجلسة (بالدقائق)</label>
                        <input
                          type="number"
                          name="sessionTimeoutMinutes"
                          value={securitySettings.sessionTimeoutMinutes}
                          onChange={handleSecurityChange}
                          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          disabled={savingTab === 'security'}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">انتهاء صلاحية كلمة المرور (باليوم)</label>
                        <input
                          type="number"
                          name="passwordExpiryDays"
                          value={securitySettings.passwordExpiryDays}
                          onChange={handleSecurityChange}
                          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          disabled={savingTab === 'security'}
                        />
                      </div>
                    </div>

                    <div className="mt-6 pt-6 border-t border-gray-100 space-y-4">
                      <ToggleSwitch
                        enabled={securitySettings.requireEmailVerification}
                        onChange={(enabled) => setSecuritySettings(prev => ({ ...prev, requireEmailVerification: enabled }))}
                        label="تأكيد البريد الإلكتروني"
                        description="إلزام المستخدمين الجدد بتأكيد بريدهم الإلكتروني قبل تفعيل الحساب"
                        disabled={savingTab === 'security'}
                      />
                      <ToggleSwitch
                        enabled={securitySettings.twoFactorAuth}
                        onChange={(enabled) => setSecuritySettings(prev => ({ ...prev, twoFactorAuth: enabled }))}
                        label="المصادقة الثنائية (2FA)"
                        description="تفعيل المصادقة الثنائية للمستخدمين"
                        disabled={savingTab === 'security'}
                      />
                      <ToggleSwitch
                        enabled={securitySettings.enableCaptcha}
                        onChange={(enabled) => setSecuritySettings(prev => ({ ...prev, enableCaptcha: enabled }))}
                        label="تفعيل Captcha"
                        description="إضافة اختبار Captcha في نماذج تسجيل الدخول والتسجيل"
                        disabled={savingTab === 'security'}
                      />
                    </div>
                  </Section>
                )}

                {/* Notifications Settings Tab */}
                {activeTab === 'notifications' && (
                  <Section 
                    key="notifications"
                    title="إعدادات الإشعارات" 
                    icon={BellIcon}
                    onSave={() => saveSettings('notifications', notificationSettings)}
                    isSaving={savingTab === 'notifications'}
                  >
                    <div className="space-y-4">
                      <ToggleSwitch
                        enabled={notificationSettings.emailNotifications}
                        onChange={(enabled) => handleNotificationToggle('emailNotifications', enabled)}
                        label="إشعارات البريد الإلكتروني"
                        description="إرسال إشعارات عبر البريد الإلكتروني للمستخدمين"
                        disabled={savingTab === 'notifications'}
                      />
                      <ToggleSwitch
                        enabled={notificationSettings.smsNotifications}
                        onChange={(enabled) => handleNotificationToggle('smsNotifications', enabled)}
                        label="إشعارات SMS"
                        description="إرسال إشعارات عبر الرسائل النصية"
                        disabled={savingTab === 'notifications'}
                      />
                      <ToggleSwitch
                        enabled={notificationSettings.pushNotifications}
                        onChange={(enabled) => handleNotificationToggle('pushNotifications', enabled)}
                        label="إشعارات المتصفح (Push)"
                        description="إرسال إشعارات فورية للمتصفح"
                        disabled={savingTab === 'notifications'}
                      />
                      <div className="border-t border-gray-100 pt-4 mt-2">
                        <ToggleSwitch
                          enabled={notificationSettings.newPropertyNotifications}
                          onChange={(enabled) => handleNotificationToggle('newPropertyNotifications', enabled)}
                          label="إشعارات العقارات الجديدة"
                          description="تنبيه عند إضافة عقار جديد"
                          disabled={savingTab === 'notifications'}
                        />
                        <ToggleSwitch
                          enabled={notificationSettings.newInterestNotifications}
                          onChange={(enabled) => handleNotificationToggle('newInterestNotifications', enabled)}
                          label="إشعارات طلبات الاهتمام"
                          description="تنبيه عند استلام طلب اهتمام جديد"
                          disabled={savingTab === 'notifications'}
                        />
                        <ToggleSwitch
                          enabled={notificationSettings.dailyDigest}
                          onChange={(enabled) => handleNotificationToggle('dailyDigest', enabled)}
                          label="الملخص اليومي"
                          description="إرسال ملخص يومي للنشاطات"
                          disabled={savingTab === 'notifications'}
                        />
                      </div>
                    </div>
                  </Section>
                )}

              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}