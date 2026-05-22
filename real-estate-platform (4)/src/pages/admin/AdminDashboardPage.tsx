import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  UsersIcon,
  HomeModernIcon,
  HeartIcon,
  FlagIcon,
  ChatBubbleLeftRightIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  ArrowPathIcon,
  EyeIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  BuildingOfficeIcon,
  UserGroupIcon,
  DocumentTextIcon,
  PlusCircleIcon
} from '@heroicons/react/24/outline';
import { 
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line, Bar, Pie } from 'react-chartjs-2';
import api from '../../services/api';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

// Interfaces
interface DashboardStats {
  users: { total: number; newThisMonth: number; active: number };
  properties: { 
    total: number; 
    published: number; 
    draft: number; 
    sold: number; 
    rented: number;
    forSale: number;
    forRent: number;
  };
  interests: { total: number; pending: number; accepted: number; completed: number };
  conversations: { total: number; active: number; closed: number };
  reports: { total: number; pending: number; resolved: number };
  totalViews: number;
}

interface ActivityData {
  dailyActiveUsers: Array<{ _id: string; count: number }>;
  newProperties: Array<{ _id: string; count: number }>;
  newInterests: Array<{ _id: string; count: number }>;
  mostViewedProperties: Property[];
  mostActiveUsers: User[];
}

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  loginCount?: number;
  propertiesCount?: number;
  createdAt: string;
  avatar?: string;
}

interface Property {
  _id: string;
  title: string;
  price: number;
  type: string;
  status: string;
  views?: number;
  location?: { city: string };
  createdAt: string;
  thumbnail?: string;
}

interface Report {
  _id: string;
  reporter?: { name: string };
  reporterName?: string;
  targetType: 'user' | 'property';
  reason: string;
  status: string;
  createdAt: string;
  priority?: string;
}

// ✅ Skeleton Loader Component
const SkeletonLoader = () => (
  <div className="animate-pulse">
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="bg-white p-6 rounded-2xl">
          <div className="h-4 bg-gray-200 rounded w-24 mb-4"></div>
          <div className="h-8 bg-gray-200 rounded w-16"></div>
        </div>
      ))}
    </div>
    <div className="h-96 bg-white rounded-2xl"></div>
  </div>
);

// ✅ Stat Card Component with Animation
const StatCard = ({ title, value, icon: Icon, color, trend, trendValue }: { 
  title: string; 
  value: string | number; 
  icon: any; 
  color: 'blue' | 'emerald' | 'rose' | 'amber' | 'purple' | 'cyan';
  trend?: 'up' | 'down';
  trendValue?: string;
}) => {
  const colorClasses = {
    blue: 'bg-gradient-to-br from-blue-500 to-blue-600',
    emerald: 'bg-gradient-to-br from-emerald-500 to-emerald-600',
    rose: 'bg-gradient-to-br from-rose-500 to-rose-600',
    amber: 'bg-gradient-to-br from-amber-500 to-amber-600',
    purple: 'bg-gradient-to-br from-purple-500 to-purple-600',
    cyan: 'bg-gradient-to-br from-cyan-500 to-cyan-600',
  };

  const iconBgClasses = {
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    rose: 'bg-rose-50 text-rose-600',
    amber: 'bg-amber-50 text-amber-600',
    purple: 'bg-purple-50 text-purple-600',
    cyan: 'bg-cyan-50 text-cyan-600',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden transition-all duration-300 hover:shadow-xl"
    >
      <div className={`h-1 w-full ${colorClasses[color]}`} />
      <div className="p-5">
        <div className="flex justify-between items-start mb-3">
          <div className={`p-2.5 rounded-xl ${iconBgClasses[color]}`}>
            <Icon className="w-5 h-5" />
          </div>
          {trend && (
            <div className={`flex items-center gap-1 text-xs font-bold ${trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
              {trend === 'up' ? <ArrowTrendingUpIcon className="w-3 h-3" /> : <ArrowTrendingDownIcon className="w-3 h-3" />}
              <span>{trendValue}</span>
            </div>
          )}
        </div>
        <div>
          <p className="text-gray-500 text-sm font-medium mb-1">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
      </div>
    </motion.div>
  );
};

// ✅ Activity Card Component
const ActivityCard = ({ title, value, icon: Icon, subtitle }: { title: string; value: string | number; icon: any; subtitle?: string }) => (
  <motion.div
    whileHover={{ scale: 1.02 }}
    className="bg-white rounded-xl p-4 shadow-sm border border-gray-100"
  >
    <div className="flex items-center gap-3">
      <div className="p-2 bg-gray-100 rounded-lg">
        <Icon className="w-5 h-5 text-gray-600" />
      </div>
      <div>
        <p className="text-xs text-gray-500">{title}</p>
        <p className="text-lg font-bold text-gray-900">{value}</p>
        {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
      </div>
    </div>
  </motion.div>
);

// ✅ Table Row Component
const TableRow = ({ children, index }: { children: React.ReactNode; index: number }) => (
  <motion.tr
    initial={{ opacity: 0, x: -20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay: index * 0.05 }}
    className="hover:bg-gray-50 transition-colors duration-200"
  >
    {children}
  </motion.tr>
);

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [activityData, setActivityData] = useState<ActivityData | null>(null);
  const [latestUsers, setLatestUsers] = useState<User[]>([]);
  const [latestProperties, setLatestProperties] = useState<Property[]>([]);
  const [pendingReports, setPendingReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [statsRes, activityRes, usersRes, propsRes, reportsRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/activity?period=week'),
        api.get('/admin/users?limit=5&sortBy=createdAt&sortOrder=desc'),
        api.get('/admin/properties?limit=5&sortBy=createdAt&sortOrder=desc'),
        api.get('/admin/reports?status=pending&limit=5')
      ]);

      if (statsRes.data.success) setStats(statsRes.data.data);
      if (activityRes.data.success) setActivityData(activityRes.data.data);
      if (usersRes.data.success) setLatestUsers(usersRes.data.data || []);
      if (propsRes.data.success) setLatestProperties(propsRes.data.data || []);
      if (reportsRes.data.success) setPendingReports(reportsRes.data.data || []);
      
      setLastUpdated(new Date());
    } catch (error: any) {
      console.error('Failed to fetch dashboard data:', error);
      toast.error(error.response?.data?.message || 'فشل تحميل بيانات لوحة التحكم');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData, refreshKey]);

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
    toast.success('جاري تحديث البيانات...');
  };

  // ✅ حساب النسب المئوية
  const completionRate = useMemo(() => {
    if (!stats) return 0;
    const total = stats.interests.total || 1;
    return Math.round((stats.interests.completed / total) * 100);
  }, [stats]);

  const activeUsersRate = useMemo(() => {
    if (!stats) return 0;
    return Math.round((stats.users.active / stats.users.total) * 100);
  }, [stats]);

  // Chart Configurations
  const lineChartData = {
    labels: activityData?.dailyActiveUsers?.map(d => {
      const date = new Date(d._id);
      return date.toLocaleDateString('ar-SA', { weekday: 'short', day: 'numeric' });
    }) || [],
    datasets: [
      {
        label: 'المستخدمين النشطين',
        data: activityData?.dailyActiveUsers?.map(d => d.count) || [],
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.05)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: 'rgb(59, 130, 246)',
        pointBorderColor: 'white',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
  };

  const barChartData = {
    labels: activityData?.newProperties?.map(d => {
      const date = new Date(d._id);
      return date.toLocaleDateString('ar-SA', { weekday: 'short', day: 'numeric' });
    }) || [],
    datasets: [
      {
        label: 'العقارات المضافة',
        data: activityData?.newProperties?.map(d => d.count) || [],
        backgroundColor: 'rgba(16, 185, 129, 0.8)',
        borderRadius: 8,
        barPercentage: 0.7,
        categoryPercentage: 0.8,
      },
    ],
  };

  const pieChartData = {
    labels: ['قيد الانتظار', 'مقبول', 'مكتمل', 'مرفوض'],
    datasets: [
      {
        data: [
          stats?.interests.pending || 0,
          stats?.interests.accepted || 0,
          stats?.interests.completed || 0,
          (stats?.interests.total || 0) - (stats?.interests.pending || 0) - (stats?.interests.accepted || 0) - (stats?.interests.completed || 0)
        ],
        backgroundColor: [
          '#F59E0B',
          '#3B82F6',
          '#10B981',
          '#EF4444',
        ],
        borderWidth: 0,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: { 
          font: { family: 'Tajawal, sans-serif', size: 12 },
          usePointStyle: true,
          boxWidth: 8,
        }
      },
      tooltip: {
        bodyFont: { family: 'Tajawal, sans-serif' },
        titleFont: { family: 'Tajawal, sans-serif' },
      }
    },
    scales: { 
      y: { 
        beginAtZero: true,
        grid: { color: 'rgba(0,0,0,0.05)' },
        ticks: { stepSize: 1 }
      },
      x: {
        grid: { display: false }
      }
    }
  };

  if (isLoading || !stats || !activityData) {
    return <SkeletonLoader />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
              لوحة تحكم الإدارة
            </h1>
            <p className="text-gray-500 mt-1">نظرة عامة على أداء المنصة والنشاطات الأخيرة</p>
          </motion.div>
          
          <motion.button
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleRefresh}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-gray-600 hover:text-blue-600 hover:border-blue-200 transition-all duration-200"
          >
            <ArrowPathIcon className="w-4 h-4" />
            <span className="text-sm font-medium">تحديث البيانات</span>
          </motion.button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <StatCard 
            title="المستخدمين" 
            value={stats.users.total.toLocaleString()} 
            icon={UsersIcon} 
            color="blue"
            trend="up"
            trendValue={`+${stats.users.newThisMonth} هذا الشهر`}
          />
          <StatCard 
            title="العقارات" 
            value={stats.properties.total.toLocaleString()} 
            icon={HomeModernIcon} 
            color="emerald"
            trend="up"
            trendValue={`${stats.properties.published} منشور`}
          />
          <StatCard 
            title="طلبات الاهتمام" 
            value={stats.interests.total.toLocaleString()} 
            icon={HeartIcon} 
            color="rose"
          />
          <StatCard 
            title="البلاغات المعلقة" 
            value={stats.reports.pending.toLocaleString()} 
            icon={FlagIcon} 
            color="amber"
          />
          <StatCard 
            title="المحادثات النشطة" 
            value={stats.conversations.active.toLocaleString()} 
            icon={ChatBubbleLeftRightIcon} 
            color="cyan"
          />
        </div>

        {/* Quick Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <ActivityCard
            title="إجمالي المشاهدات"
            value={stats.totalViews.toLocaleString()}
            icon={EyeIcon}
            subtitle="عدد مشاهدات المنصة"
          />
          <ActivityCard
            title="معدل إكمال الاهتمامات"
            value={`${completionRate}%`}
            icon={CheckCircleIcon}
            subtitle="الطلبات المكتملة من الإجمالي"
          />
          <ActivityCard
            title="معدل المستخدمين النشطين"
            value={`${activeUsersRate}%`}
            icon={UserGroupIcon}
            subtitle="من إجمالي المستخدمين"
          />
          <ActivityCard
            title="العقارات المنشورة"
            value={stats.properties.published.toLocaleString()}
            icon={BuildingOfficeIcon}
            subtitle="من إجمالي العقارات"
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 lg:col-span-2"
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-gray-900">المستخدمين النشطين (آخر 7 أيام)</h3>
              <div className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
                آخر تحديث: {lastUpdated.toLocaleTimeString('ar-SA')}
              </div>
            </div>
            <div className="h-80">
              <Line data={lineChartData} options={chartOptions} />
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100"
          >
            <h3 className="text-lg font-bold text-gray-900 mb-4">توزيع طلبات الاهتمام</h3>
            <div className="h-80">
              <Pie data={pieChartData} options={chartOptions} />
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 lg:col-span-3"
          >
            <h3 className="text-lg font-bold text-gray-900 mb-4">العقارات المضافة (آخر 7 أيام)</h3>
            <div className="h-80">
              <Bar data={barChartData} options={chartOptions} />
            </div>
          </motion.div>
        </div>

        {/* Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Latest Users */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
          >
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-gray-900">أحدث المستخدمين</h3>
                <p className="text-sm text-gray-500 mt-0.5">آخر 5 مستخدمين مسجلين</p>
              </div>
              <Link to="/admin/users" className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors">
                عرض الكل ←
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right">
                <thead className="bg-gradient-to-r from-gray-50 to-white text-gray-500 text-xs uppercase border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-4 font-bold">المستخدم</th>
                    <th className="px-6 py-4 font-bold">الدور</th>
                    <th className="px-6 py-4 font-bold">تاريخ الانضمام</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  <AnimatePresence>
                    {latestUsers.map((user, idx) => (
                      <TableRow key={user._id} index={idx}>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <img 
                              src={user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=0D8ABC&color=fff`}
                              alt={user.name}
                              className="w-8 h-8 rounded-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=0D8ABC&color=fff`;
                              }}
                            />
                            <div>
                              <div className="font-bold text-gray-900">{user.name}</div>
                              <div className="text-xs text-gray-400 truncate max-w-[150px]">{user.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg ${
                            user.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                            user.role === 'owner' ? 'bg-blue-100 text-blue-700' :
                            user.role === 'broker' ? 'bg-cyan-100 text-cyan-700' :
                            'bg-gray-100 text-gray-700'
                          }`}>
                            {user.role === 'admin' ? 'مدير' : 
                             user.role === 'owner' ? 'مالك' : 
                             user.role === 'broker' ? 'وسيط' : 'مستخدم'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {new Date(user.createdAt).toLocaleDateString('ar-SA')}
                        </td>
                      </TableRow>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          </motion.div>

          {/* Latest Properties */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
          >
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-gray-900">أحدث العقارات</h3>
                <p className="text-sm text-gray-500 mt-0.5">آخر 5 عقارات مضافة</p>
              </div>
              <Link to="/admin/properties" className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors">
                عرض الكل ←
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right">
                <thead className="bg-gradient-to-r from-gray-50 to-white text-gray-500 text-xs uppercase border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-4 font-bold">العقار</th>
                    <th className="px-6 py-4 font-bold">السعر</th>
                    <th className="px-6 py-4 font-bold">الحالة</th>
                    <th className="px-6 py-4 font-bold">المشاهدات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  <AnimatePresence>
                    {latestProperties.map((property, idx) => (
                      <TableRow key={property._id} index={idx}>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <img 
                              src={property.thumbnail || `https://picsum.photos/seed/${property._id}/40/40`}
                              alt={property.title}
                              className="w-10 h-10 rounded-lg object-cover"
                            />
                            <div>
                              <div className="font-bold text-gray-900 truncate max-w-[180px]">{property.title}</div>
                              <div className="text-xs text-gray-400">
                                {property.type === 'sale' ? 'للبيع' : 'للإيجار'} • {property.location?.city || 'غير محدد'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 font-bold text-gray-900">
                          {property.price.toLocaleString()} ل.س
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg ${
                            property.status === 'published' ? 'bg-green-100 text-green-700' :
                            property.status === 'draft' ? 'bg-gray-100 text-gray-700' :
                            property.status === 'sold' ? 'bg-blue-100 text-blue-700' :
                            'bg-amber-100 text-amber-700'
                          }`}>
                            {property.status === 'published' ? 'منشور' : 
                             property.status === 'draft' ? 'مسودة' : 
                             property.status === 'sold' ? 'تم البيع' : property.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {property.views || 0} مشاهدة
                        </td>
                      </TableRow>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          </motion.div>

          {/* Pending Reports */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden lg:col-span-2"
          >
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-gray-900">البلاغات المعلقة</h3>
                <p className="text-sm text-gray-500 mt-0.5">بحاجة إلى مراجعة عاجلة</p>
              </div>
              <Link to="/admin/reports" className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors">
                عرض الكل ←
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right">
                <thead className="bg-gradient-to-r from-gray-50 to-white text-gray-500 text-xs uppercase border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-4 font-bold">المُبلِغ</th>
                    <th className="px-6 py-4 font-bold">النوع</th>
                    <th className="px-6 py-4 font-bold">السبب</th>
                    <th className="px-6 py-4 font-bold">الأولوية</th>
                    <th className="px-6 py-4 font-bold">التاريخ</th>
                    <th className="px-6 py-4 font-bold">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {pendingReports.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center justify-center">
                          <CheckCircleIcon className="w-12 h-12 text-green-500 mb-3" />
                          <p className="text-gray-500 font-medium">لا توجد بلاغات معلقة</p>
                          <p className="text-gray-400 text-sm mt-1">جميع البلاغات تمت مراجعتها ✅</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <AnimatePresence>
                      {pendingReports.map((report, idx) => (
                        <TableRow key={report._id} index={idx}>
                          <td className="px-6 py-4 font-medium text-gray-900">
                            {report.reporter?.name || report.reporterName || 'مستخدم'}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg ${
                              report.targetType === 'user' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                            }`}>
                              {report.targetType === 'user' ? '👤 مستخدم' : '🏠 عقار'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600 max-w-[200px] truncate">
                            {report.reason}
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-bold rounded-lg bg-red-100 text-red-700">
                              <ClockIcon className="w-3 h-3" />
                              عاجل
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500">
                            {new Date(report.createdAt).toLocaleDateString('ar-SA')}
                          </td>
                          <td className="px-6 py-4">
                            <Link 
                              to={`/admin/reports/${report._id}`}
                              className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors"
                            >
                              مراجعة
                            </Link>
                          </td>
                        </TableRow>
                      ))}
                    </AnimatePresence>
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>

        </div>

        {/* Last Updated Footer */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="mt-6 text-center text-xs text-gray-400"
        >
          آخر تحديث: {lastUpdated.toLocaleString('ar-SA')}
        </motion.div>
      </div>
    </div>
  );
}