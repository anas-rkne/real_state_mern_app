import { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { 
  UserIcon, 
  EnvelopeIcon, 
  PhoneIcon, 
  LockClosedIcon,
  HomeModernIcon,
  HeartIcon,
  StarIcon,
  ShieldCheckIcon,
  CheckCircleIcon,
  ArrowPathIcon,
  BuildingOfficeIcon,
  CameraIcon,
  CalendarIcon,
  EyeIcon
} from '@heroicons/react/24/outline';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

// ✅ واجهات البيانات
interface UserStats {
  propertiesCount: number;
  favoritesCount: number;
  rating: number;
  totalViews: number;
  memberSince: string;
}

// ✅ Skeleton Component
const ProfileSkeleton = () => (
  <div className="animate-pulse">
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-white rounded-2xl p-6 text-center">
          <div className="w-24 h-24 bg-gray-200 rounded-full mx-auto mb-4"></div>
          <div className="h-5 bg-gray-200 rounded w-32 mx-auto mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-48 mx-auto"></div>
        </div>
        <div className="bg-white rounded-2xl p-6">
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex justify-between">
                <div className="h-4 bg-gray-200 rounded w-24"></div>
                <div className="h-4 bg-gray-200 rounded w-16"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white rounded-2xl p-6">
          <div className="h-6 bg-gray-200 rounded w-32 mb-6"></div>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 bg-gray-200 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </div>
);

// ✅ Stat Card Component
const StatCard = ({ title, value, icon: Icon, color, isLoading }: {
  title: string;
  value: number;
  icon: any;
  color: string;
  isLoading: boolean;
}) => {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    red: 'bg-red-50 text-red-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    green: 'bg-green-50 text-green-600',
  };

  return (
    <div className={`flex items-center justify-between p-4 rounded-xl ${colors[color as keyof typeof colors]}`}>
      <div className="flex items-center gap-3">
        <Icon className="w-5 h-5" />
        <span className="text-sm font-medium">{title}</span>
      </div>
      {isLoading ? (
        <ArrowPathIcon className="w-4 h-4 animate-spin" />
      ) : (
        <span className="text-xl font-bold">{value}</span>
      )}
    </div>
  );
};

export default function ProfilePage() {
  const { user, updateUser } = useAuth();

  const [profileData, setProfileData] = useState({
    name: '',
    phone: '',
    bio: '',
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [stats, setStats] = useState<UserStats>({
    propertiesCount: 0,
    favoritesCount: 0,
    rating: 0,
    totalViews: 0,
    memberSince: '',
  });

  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [isPasswordLoading, setIsPasswordLoading] = useState(false);
  const [isStatsLoading, setIsStatsLoading] = useState(true);
  const [avatar, setAvatar] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>('');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  
  const avatarPreviewRef = useRef<string | null>(null);

  // تحديث الحالة المحلية عند تحميل بيانات المستخدم
  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || '',
        phone: user.phone || '',
        bio: user.bio || '',
      });
    }
  }, [user]);

  // تنظيف URL preview عند إلغاء تحميل المكون
  useEffect(() => {
    return () => {
      if (avatarPreviewRef.current) {
        URL.revokeObjectURL(avatarPreviewRef.current);
      }
    };
  }, []);

  // جلب الإحصائيات
  const fetchStats = useCallback(async () => {
    setIsStatsLoading(true);
    try {
      const response = await api.get('/dashboard/stats');
      
      if (response.data.success) {
        const data = response.data.data;
        setStats({
          propertiesCount: data.properties?.total || user?.propertiesCount || 0,
          favoritesCount: data.user?.favoritesCount || user?.favorites?.length || 0,
          rating: user?.rating || 0,
          totalViews: data.properties?.totalViews || 0,
          memberSince: user?.createdAt || new Date().toISOString(),
        });
      } else {
        throw new Error('Failed to fetch stats');
      }
    } catch (error: any) {
      console.error('Failed to fetch stats:', error);
      setStats({
        propertiesCount: user?.propertiesCount || 0,
        favoritesCount: user?.favorites?.length || 0,
        rating: user?.rating || 0,
        totalViews: 0,
        memberSince: user?.createdAt || new Date().toISOString(),
      });
    } finally {
      setIsStatsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchStats();
    }
  }, [user, fetchStats]);

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setProfileData({ ...profileData, [e.target.name]: e.target.value });
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!profileData.name.trim()) {
      toast.error('الاسم مطلوب');
      return;
    }

    setIsProfileLoading(true);
    
    try {
      const response = await api.put('/auth/me', profileData);
      
      if (response.data.success) {
        await updateUser(profileData);
        toast.success('تم تحديث الملف الشخصي بنجاح');
      }
    } catch (error: any) {
      console.error('Failed to update profile:', error);
      toast.error(error.response?.data?.message || 'فشل تحديث الملف الشخصي');
    } finally {
      setIsProfileLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      toast.error('جميع حقول كلمة المرور مطلوبة');
      return;
    }
    
    if (passwordData.newPassword.length < 6) {
      toast.error('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل');
      return;
    }
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('كلمتا المرور غير متطابقتين');
      return;
    }

    setIsPasswordLoading(true);
    
    try {
      await api.put('/auth/change-password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });
      
      toast.success('تم تغيير كلمة المرور بنجاح');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setShowPasswordForm(false);
    } catch (error: any) {
      console.error('Failed to change password:', error);
      toast.error(error.response?.data?.message || 'فشل تغيير كلمة المرور');
    } finally {
      setIsPasswordLoading(false);
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
      toast.error('الملف المختار ليس صورة');
      return;
    }
    
    if (file.size > 5 * 1024 * 1024) {
      toast.error('حجم الصورة يجب أن يكون أقل من 5MB');
      return;
    }
    
    // تنظيف الـ preview السابق
    if (avatarPreviewRef.current) {
      URL.revokeObjectURL(avatarPreviewRef.current);
    }
    
    setAvatar(file);
    const previewUrl = URL.createObjectURL(file);
    avatarPreviewRef.current = previewUrl;
    setAvatarPreview(previewUrl);
  };

  const handleAvatarUpload = async () => {
    if (!avatar) {
      toast.error('الرجاء اختيار صورة');
      return;
    }
    
    setIsUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('avatar', avatar);
      
      const response = await api.post('/auth/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      if (response.data.success) {
        await updateUser({ avatar: response.data.avatar });
        toast.success('تم تحديث الصورة الشخصية بنجاح');
        setAvatar(null);
        if (avatarPreviewRef.current) {
          URL.revokeObjectURL(avatarPreviewRef.current);
          avatarPreviewRef.current = null;
        }
        setAvatarPreview('');
      }
    } catch (error: any) {
      console.error('Failed to upload avatar:', error);
      toast.error(error.response?.data?.message || 'فشل رفع الصورة');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const cancelAvatarUpload = () => {
    if (avatarPreviewRef.current) {
      URL.revokeObjectURL(avatarPreviewRef.current);
      avatarPreviewRef.current = null;
    }
    setAvatar(null);
    setAvatarPreview('');
  };

  if (!user) return null;

  // تحديد اسم الدور ولونه
  const getRoleBadge = () => {
    switch (user.role) {
      case 'admin':
        return { label: 'مدير النظام', color: 'bg-purple-100 text-purple-800 border-purple-200', icon: ShieldCheckIcon };
      case 'owner':
        return { label: 'مالك عقار', color: 'bg-blue-100 text-blue-800 border-blue-200', icon: BuildingOfficeIcon };
      case 'broker':
        return { label: 'وسيط عقاري', color: 'bg-indigo-100 text-indigo-800 border-indigo-200', icon: BuildingOfficeIcon };
      default:
        return { label: 'باحث عن عقار', color: 'bg-gray-100 text-gray-800 border-gray-200', icon: UserIcon };
    }
  };

  const roleBadge = getRoleBadge();
  const RoleIcon = roleBadge.icon;

  const getUserAvatar = () => {
    if (avatarPreview) return avatarPreview;
    if (user.avatar && user.avatar !== 'default-avatar.png') {
      const baseURL = (import.meta.env.VITE_API_URL || 'http://localhost:5001').replace('/api/v1', '');
      const avatarPath = user.avatar.startsWith('/') ? user.avatar : `/${user.avatar}`;
      if (user.avatar.startsWith('http')) return user.avatar;
      return `${baseURL}${avatarPath}`;
    }
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=0D9488&color=fff&bold=true`;
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'غير محدد';
    return new Intl.DateTimeFormat('ar-SA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(new Date(dateString));
  };

  const showPropertiesStats = user.role === 'owner' || user.role === 'broker' || user.role === 'admin';

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white py-8" dir="rtl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
            الملف الشخصي
          </h1>
          <p className="text-gray-500 mt-1">إدارة معلومات حسابك وإعدادات الأمان</p>
        </motion.div>

        {isStatsLoading ? (
          <ProfileSkeleton />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Sidebar */}
            <div className="lg:col-span-1 space-y-6">
              
              {/* User Card */}
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 text-center"
              >
                <div className="relative inline-block mb-4">
                  <img 
                    src={getUserAvatar()} 
                    alt={user.name}
                    className="w-28 h-28 rounded-full border-4 border-white shadow-lg object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=0D9488&color=fff`;
                    }}
                  />
                  <label className="absolute bottom-0 left-0 bg-gradient-to-r from-blue-500 to-blue-600 text-white p-2 rounded-full cursor-pointer hover:from-blue-600 hover:to-blue-700 transition-all shadow-md hover:shadow-lg">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                    <CameraIcon className="w-4 h-4" />
                  </label>
                  <div className="absolute bottom-0 right-0 bg-green-500 w-5 h-5 rounded-full border-2 border-white" title="متصل"></div>
                </div>
                
                {avatar && (
                  <div className="flex items-center justify-center gap-2 mb-3">
                    <button
                      onClick={handleAvatarUpload}
                      disabled={isUploadingAvatar}
                      className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-sm rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all disabled:opacity-50"
                    >
                      {isUploadingAvatar ? 'جاري الرفع...' : 'حفظ الصورة'}
                    </button>
                    <button
                      onClick={cancelAvatarUpload}
                      className="px-4 py-2 bg-gray-200 text-gray-700 text-sm rounded-lg hover:bg-gray-300 transition-all"
                    >
                      إلغاء
                    </button>
                  </div>
                )}
                
                <h2 className="text-xl font-bold text-gray-900 mb-1">{user.name}</h2>
                <p className="text-gray-500 text-sm mb-4" dir="ltr">{user.email}</p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${roleBadge.color}`}>
                    <RoleIcon className="w-4 h-4" />
                    {roleBadge.label}
                  </span>
                  {user.isVerified && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700 border border-green-200">
                      <CheckCircleIcon className="w-4 h-4" />
                      موثق
                    </span>
                  )}
                </div>
              </motion.div>

              {/* Stats Card */}
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden"
              >
                <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
                  <h3 className="text-sm font-bold text-gray-900">إحصائيات الحساب</h3>
                </div>
                <div className="p-4 space-y-3">
                  {showPropertiesStats && (
                    <StatCard 
                      title="العقارات المنشورة" 
                      value={stats.propertiesCount} 
                      icon={HomeModernIcon} 
                      color="blue"
                      isLoading={isStatsLoading}
                    />
                  )}
                  <StatCard 
                    title="المفضلة" 
                    value={stats.favoritesCount} 
                    icon={HeartIcon} 
                    color="red"
                    isLoading={isStatsLoading}
                  />
                  <StatCard 
                    title="التقييم" 
                    value={stats.rating} 
                    icon={StarIcon} 
                    color="yellow"
                    isLoading={isStatsLoading}
                  />
                  <StatCard 
                    title="إجمالي المشاهدات" 
                    value={stats.totalViews} 
                    icon={EyeIcon} 
                    color="green"
                    isLoading={isStatsLoading}
                  />
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <CalendarIcon className="w-5 h-5 text-gray-400" />
                      <span className="text-sm font-medium text-gray-600">تاريخ الانضمام</span>
                    </div>
                    <span className="text-sm font-bold text-gray-900">
                      {formatDate(stats.memberSince)}
                    </span>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Edit Profile Form */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden"
              >
                <div className="px-6 py-5 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
                  <div className="flex items-center gap-2">
                    <UserIcon className="w-5 h-5 text-blue-600" />
                    <h3 className="text-lg font-bold text-gray-900">المعلومات الشخصية</h3>
                  </div>
                </div>
                <div className="p-6">
                  <form onSubmit={handleProfileSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">
                          الاسم الكامل <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <UserIcon className="w-5 h-5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
                          <input
                            name="name"
                            type="text"
                            value={profileData.name}
                            onChange={handleProfileChange}
                            disabled={isProfileLoading}
                            className="w-full pr-10 pl-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-60"
                            placeholder="الاسم الكامل"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">البريد الإلكتروني</label>
                        <div className="relative">
                          <EnvelopeIcon className="w-5 h-5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="email"
                            value={user.email}
                            disabled
                            dir="ltr"
                            className="w-full pr-10 pl-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-500 cursor-not-allowed"
                          />
                        </div>
                        <p className="mt-1 text-xs text-gray-400">لا يمكن تغيير البريد الإلكتروني</p>
                      </div>

                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">رقم الهاتف</label>
                        <div className="relative">
                          <PhoneIcon className="w-5 h-5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
                          <input
                            name="phone"
                            type="tel"
                            value={profileData.phone}
                            onChange={handleProfileChange}
                            disabled={isProfileLoading}
                            dir="ltr"
                            className="w-full pr-10 pl-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-60"
                            placeholder="09xxxxxxxx"
                          />
                        </div>
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-sm font-bold text-gray-700 mb-2">نبذة عني</label>
                        <textarea
                          name="bio"
                          value={profileData.bio}
                          onChange={handleProfileChange}
                          disabled={isProfileLoading}
                          rows={3}
                          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none disabled:opacity-60"
                          placeholder="اكتب نبذة عن نفسك..."
                        />
                      </div>

                    </div>

                    <div className="flex justify-end pt-4 border-t border-gray-100">
                      <button
                        type="submit"
                        disabled={isProfileLoading}
                        className="flex items-center gap-2 py-3 px-8 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-bold hover:from-blue-700 hover:to-blue-800 transition-all shadow-md disabled:opacity-70"
                      >
                        {isProfileLoading ? (
                          <>
                            <ArrowPathIcon className="w-5 h-5 animate-spin" />
                            جاري الحفظ...
                          </>
                        ) : (
                          <>
                            <CheckCircleIcon className="w-5 h-5" />
                            حفظ التغييرات
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </motion.div>

              {/* Change Password Form */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden"
              >
                <div className="px-6 py-5 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <LockClosedIcon className="w-5 h-5 text-blue-600" />
                      <h3 className="text-lg font-bold text-gray-900">تغيير كلمة المرور</h3>
                    </div>
                    {!showPasswordForm && (
                      <button
                        type="button"
                        onClick={() => setShowPasswordForm(true)}
                        className="text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors"
                      >
                        تغيير كلمة المرور ←
                      </button>
                    )}
                  </div>
                </div>
                
                {showPasswordForm && (
                  <div className="p-6">
                    <form onSubmit={handlePasswordSubmit} className="space-y-6">
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">
                          كلمة المرور الحالية
                        </label>
                        <div className="relative">
                          <LockClosedIcon className="w-5 h-5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
                          <input
                            name="currentPassword"
                            type="password"
                            value={passwordData.currentPassword}
                            onChange={handlePasswordChange}
                            disabled={isPasswordLoading}
                            dir="ltr"
                            className="w-full pr-10 pl-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-60"
                            placeholder="••••••••"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-bold text-gray-700 mb-2">
                            كلمة المرور الجديدة
                          </label>
                          <div className="relative">
                            <LockClosedIcon className="w-5 h-5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
                            <input
                              name="newPassword"
                              type="password"
                              value={passwordData.newPassword}
                              onChange={handlePasswordChange}
                              disabled={isPasswordLoading}
                              dir="ltr"
                              className="w-full pr-10 pl-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-60"
                              placeholder="••••••••"
                            />
                          </div>
                          <p className="mt-1 text-xs text-gray-400">6 أحرف على الأقل</p>
                        </div>

                        <div>
                          <label className="block text-sm font-bold text-gray-700 mb-2">
                            تأكيد كلمة المرور الجديدة
                          </label>
                          <div className="relative">
                            <LockClosedIcon className="w-5 h-5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
                            <input
                              name="confirmPassword"
                              type="password"
                              value={passwordData.confirmPassword}
                              onChange={handlePasswordChange}
                              disabled={isPasswordLoading}
                              dir="ltr"
                              className="w-full pr-10 pl-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-60"
                              placeholder="••••••••"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                        <button
                          type="button"
                          onClick={() => {
                            setShowPasswordForm(false);
                            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                          }}
                          className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-all"
                        >
                          إلغاء
                        </button>
                        <button
                          type="submit"
                          disabled={isPasswordLoading}
                          className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-bold hover:from-blue-700 hover:to-blue-800 transition-all shadow-md disabled:opacity-70"
                        >
                          {isPasswordLoading ? (
                            <>
                              <ArrowPathIcon className="w-5 h-5 animate-spin" />
                              جاري التحديث...
                            </>
                          ) : (
                            'تحديث كلمة المرور'
                          )}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </motion.div>

            </div>
          </div>
        )}
      </div>
    </div>
  );
}