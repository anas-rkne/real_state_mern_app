import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  HomeModernIcon, 
  HeartIcon, 
  ChatBubbleLeftRightIcon, 
  BellIcon,
  PlusIcon,
  EyeIcon,
  ChartBarIcon,
  ClockIcon,
  ArrowPathIcon,
  UserGroupIcon,
  CheckCircleIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline';
import api from '../services/api';
import toast from 'react-hot-toast';

// ✅ واجهات البيانات
interface DashboardStats {
  properties: {
    total: number;
    published: number;
    totalViews: number;
    totalInquiries: number;
  };
  interests: {
    received: {
      total: number;
      pending: number;
    };
    sent: {
      total: number;
      pending: number;
    };
  };
  conversations: {
    totalActive: number;
    unreadMessages: number;
  };
  notifications: {
    unread: number;
  };
  user: {
    favoritesCount: number;
    rating?: number;
  };
}

interface RecentProperty {
  _id: string;
  title: string;
  price: number;
  status: string;
  createdAt: string;
  views: number;
  thumbnail?: string;
}

// ✅ Skeleton Component
const StatCardSkeleton = () => (
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 animate-pulse">
    <div className="flex flex-col items-center text-center">
      <div className="w-16 h-16 bg-gray-200 rounded-full mb-4"></div>
      <div className="h-8 w-16 bg-gray-200 rounded mb-2"></div>
      <div className="h-4 w-24 bg-gray-200 rounded"></div>
    </div>
  </div>
);

// ✅ Stat Card Component
const StatCard = ({ title, value, icon: Icon, color, link, badge, onClick }: { 
  title: string; 
  value: number | string; 
  icon: any; 
  color: string;
  link?: string;
  badge?: number;
  onClick?: () => void;
}) => {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    rose: 'bg-rose-50 text-rose-600',
    purple: 'bg-purple-50 text-purple-600',
    amber: 'bg-amber-50 text-amber-600',
    green: 'bg-green-50 text-green-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    yellow: 'bg-yellow-50 text-yellow-600',
  };

  const content = (
    <motion.div 
      whileHover={{ y: -4, scale: 1.02 }}
      className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all cursor-pointer group"
      onClick={onClick}
    >
      <div className="flex flex-col items-center text-center">
        <div className={`p-4 ${colors[color as keyof typeof colors]} rounded-full mb-4 group-hover:scale-110 transition-transform`}>
          <Icon className="w-8 h-8" />
        </div>
        <h3 className="text-3xl font-extrabold text-gray-900 mb-1">{value}</h3>
        <p className="text-gray-500 font-medium">{title}</p>
        {badge !== undefined && badge > 0 && (
          <span className="text-xs text-red-500 mt-1 font-bold">+{badge} جديد</span>
        )}
      </div>
    </motion.div>
  );

  if (link) {
    return <Link to={link}>{content}</Link>;
  }
  return content;
};

// ✅ Info Card Component
const InfoCard = ({ title, value, icon: Icon, color, subtitle }: { 
  title: string; 
  value: number | string; 
  icon: any; 
  color: string;
  subtitle?: string;
}) => {
  const colors = {
    green: 'bg-green-50 text-green-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    blue: 'bg-blue-50 text-blue-600',
  };

  return (
    <motion.div 
      whileHover={{ y: -2 }}
      className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100"
    >
      <div className="flex items-center gap-4">
        <div className={`p-3 ${colors[color as keyof typeof colors]} rounded-xl`}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value.toLocaleString()}</p>
          {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
        </div>
      </div>
    </motion.div>
  );
};

// ✅ Quick Action Button
const QuickAction = ({ title, icon: Icon, onClick, color }: { 
  title: string; 
  icon: any; 
  onClick: () => void;
  color: string;
}) => {
  const colors = {
    blue: 'hover:border-blue-300 hover:bg-blue-50',
    green: 'hover:border-green-300 hover:bg-green-50',
    purple: 'hover:border-purple-300 hover:bg-purple-50',
    amber: 'hover:border-amber-300 hover:bg-amber-50',
  };

  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`px-6 py-4 border border-gray-200 rounded-xl font-bold text-gray-700 ${colors[color as keyof typeof colors]} transition-all text-center`}
    >
      <div className="flex items-center justify-center gap-2">
        <Icon className="w-5 h-5" />
        <span>{title}</span>
      </div>
    </motion.button>
  );
};

// ✅ وظيفة الحصول على تحية حسب الوقت
const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'صباح الخير';
  if (hour < 18) return 'مساء الخير';
  return 'مساء الخير';
};

// ✅ وظيفة الحصول على نص الدور
const getRoleText = (role: string) => {
  switch (role) {
    case 'admin': return 'مدير النظام';
    case 'owner': return 'مالك عقار';
    case 'broker': return 'وسيط عقاري';
    default: return 'باحث عن عقار';
  }
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentProperties, setRecentProperties] = useState<RecentProperty[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [greeting] = useState(getGreeting());
  const [currentTime, setCurrentTime] = useState(new Date());

  const canAddProperty = user?.role === 'owner' || user?.role === 'broker' || user?.role === 'admin';
  const showPropertyStats = canAddProperty;

  // ✅ تحديث الوقت كل دقيقة
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const fetchDashboardData = useCallback(async (showRefreshToast = false) => {
    if (showRefreshToast) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    
    try {
      const [statsResponse, activitiesResponse] = await Promise.all([
        api.get('/dashboard/stats'),
        showPropertyStats ? api.get('/dashboard/activities?limit=3') : Promise.resolve({ data: { data: [] } })
      ]);
      
      if (statsResponse.data.success) {
        setStats(statsResponse.data.data);
      }

      if (showPropertyStats && activitiesResponse.data.success) {
        const propertyActivities = activitiesResponse.data.data
          .filter((activity: any) => activity.type === 'property_created')
          .slice(0, 3)
          .map((activity: any) => ({
            _id: activity.propertyId,
            title: activity.title?.replace('تم إنشاء عقار: ', '') || 'عقار جديد',
            price: 0,
            status: 'draft',
            createdAt: activity.date,
            views: 0
          }));
        setRecentProperties(propertyActivities);
      }
      
      if (showRefreshToast) {
        toast.success('تم تحديث البيانات');
      }
    } catch (error: any) {
      console.error('Failed to fetch dashboard data:', error);
      if (!showRefreshToast) {
        toast.error('فشل تحميل بيانات لوحة التحكم');
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [showPropertyStats]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ar-SA', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  // ✅ قيم افتراضية للـ stats
  const defaultStats: DashboardStats = {
    properties: { total: 0, published: 0, totalViews: 0, totalInquiries: 0 },
    interests: { received: { total: 0, pending: 0 }, sent: { total: 0, pending: 0 } },
    conversations: { totalActive: 0, unreadMessages: 0 },
    notifications: { unread: 0 },
    user: { favoritesCount: 0 }
  };

  const currentStats = stats || defaultStats;
  const roleText = getRoleText(user?.role || 'user');

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white py-8" dir="rtl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                {greeting}، {user?.name} 👋
              </h1>
              <span className="px-3 py-1 bg-blue-100 text-blue-700 text-sm font-bold rounded-full">
                {roleText}
              </span>
            </div>
            <p className="text-gray-500 mt-2">
              {currentTime.toLocaleDateString('ar-SA', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => fetchDashboardData(true)}
              disabled={isRefreshing}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-gray-600 hover:text-blue-600 hover:border-blue-200 transition-all disabled:opacity-50"
            >
              <ArrowPathIcon className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="text-sm font-medium">تحديث</span>
            </motion.button>
            
            {canAddProperty && (
              <Link
                to="/user/properties/create"
                className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-xl font-bold hover:from-blue-700 hover:to-blue-800 transition-all flex items-center justify-center gap-2 shadow-md hover:shadow-lg"
              >
                <PlusIcon className="w-5 h-5" />
                إضافة عقار جديد
              </Link>
            )}
          </div>
        </motion.div>

        {/* Stats Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[...Array(4)].map((_, i) => (
              <StatCardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
          >
            {showPropertyStats && (
              <StatCard 
                title="إجمالي العقارات" 
                value={currentStats.properties.total} 
                icon={HomeModernIcon} 
                color="blue"
                link="/user/properties"
              />
            )}

            <StatCard 
              title="المفضلة" 
              value={currentStats.user.favoritesCount} 
              icon={HeartIcon} 
              color="rose"
              link="/user/favorites"
            />

            <StatCard 
              title="الرسائل" 
              value={currentStats.conversations.unreadMessages} 
              icon={ChatBubbleLeftRightIcon} 
              color="purple"
              link="/user/messages"
              badge={currentStats.conversations.unreadMessages}
            />

            <StatCard 
              title="الإشعارات" 
              value={currentStats.notifications.unread} 
              icon={BellIcon} 
              color="amber"
              link="/user/notifications"
              badge={currentStats.notifications.unread}
            />
          </motion.div>
        )}

        {/* إحصائيات إضافية للمالكين والوسطاء */}
        {showPropertyStats && !isLoading && currentStats.properties && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
          >
            <InfoCard 
              title="إجمالي المشاهدات" 
              value={currentStats.properties.totalViews} 
              icon={EyeIcon} 
              color="green"
              subtitle="على جميع عقاراتك"
            />
            <InfoCard 
              title="إجمالي الاستفسارات" 
              value={currentStats.properties.totalInquiries} 
              icon={ChartBarIcon} 
              color="indigo"
            />
            <InfoCard 
              title="طلبات معلقة" 
              value={currentStats.interests.received.pending} 
              icon={ClockIcon} 
              color="yellow"
            />
            <InfoCard 
              title="عقارات منشورة" 
              value={currentStats.properties.published} 
              icon={CheckCircleIcon} 
              color="green"
            />
          </motion.div>
        )}

        {/* أحدث العقارات */}
        {recentProperties.length > 0 && !isLoading && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900">أحدث عقاراتك</h2>
                <p className="text-sm text-gray-500 mt-1">آخر العقارات التي أضفتها</p>
              </div>
              <Link to="/user/properties" className="text-blue-600 font-medium hover:text-blue-700 transition-colors">
                عرض الكل ←
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {recentProperties.map((property, idx) => (
                <motion.div
                  key={property._id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.1 }}
                >
                  <Link 
                    to={`/properties/${property._id}`}
                    className="border border-gray-100 rounded-xl overflow-hidden hover:shadow-md transition-all block group"
                  >
                    <div className="relative h-40 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                      {property.thumbnail ? (
                        <img src={property.thumbnail} alt={property.title} className="w-full h-full object-cover" />
                      ) : (
                        <HomeModernIcon className="w-12 h-12 text-gray-400" />
                      )}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all" />
                    </div>
                    <div className="p-4">
                      <h3 className="font-bold text-gray-900 truncate">{property.title}</h3>
                      <div className="flex items-center justify-between mt-2">
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          property.status === 'published' ? 'bg-green-100 text-green-700' :
                          property.status === 'draft' ? 'bg-gray-100 text-gray-700' :
                          'bg-amber-100 text-amber-700'
                        }`}>
                          {property.status === 'published' ? 'منشور' : property.status === 'draft' ? 'مسودة' : property.status}
                        </span>
                        <span className="text-xs text-gray-400">
                          {formatDate(property.createdAt)}
                        </span>
                      </div>
                      {property.views > 0 && (
                        <div className="flex items-center gap-1 mt-2 text-xs text-gray-400">
                          <EyeIcon className="w-3 h-3" />
                          <span>{property.views} مشاهدة</span>
                        </div>
                      )}
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* إجراءات سريعة */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6"
        >
          <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <DocumentTextIcon className="w-6 h-6 text-blue-600" />
            إجراءات سريعة
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <QuickAction 
              title="تعديل الملف الشخصي" 
              icon={UserGroupIcon} 
              onClick={() => window.location.href = '/user/profile'}
              color="blue"
            />
            {canAddProperty && (
              <QuickAction 
                title="إضافة عقار جديد" 
                icon={PlusIcon} 
                onClick={() => window.location.href = '/user/properties/create'}
                color="green"
              />
            )}
            <QuickAction 
              title="تصفح العقارات" 
              icon={HomeModernIcon} 
              onClick={() => window.location.href = '/properties'}
              color="purple"
            />
            <QuickAction 
              title="إعدادات الحساب" 
              icon={BellIcon} 
              onClick={() => window.location.href = '/user/settings'}
              color="amber"
            />
          </div>
        </motion.div>

        {/* نصائح سريعة (للمالكين) */}
        {showPropertyStats && !isLoading && currentStats.properties.published === 0 && currentStats.properties.total > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-6 p-4 bg-blue-50 rounded-2xl border border-blue-100"
          >
            <div className="flex items-start gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <DocumentTextIcon className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h3 className="font-bold text-blue-800">لديك عقارات غير منشورة</h3>
                <p className="text-sm text-blue-600 mt-1">
                  لديك {currentStats.properties.total - currentStats.properties.published} عقار(ة) في المسودة. 
                  قم بنشرها لتظهر للباحثين عن العقارات.
                </p>
                <Link 
                  to="/user/properties?status=draft" 
                  className="inline-block mt-2 text-sm font-bold text-blue-700 hover:text-blue-800"
                >
                  عرض العقارات ←
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}