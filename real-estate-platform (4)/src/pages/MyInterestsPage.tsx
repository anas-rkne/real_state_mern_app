import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { 
  EyeIcon, 
  XMarkIcon,
  ChatBubbleLeftEllipsisIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  ClockIcon,
  XCircleIcon,
  NoSymbolIcon
} from '@heroicons/react/24/outline';
import api from '../services/api';

// ✅ واجهات البيانات
interface Interest {
  _id: string;
  property: {
    _id: string;
    title: string;
    images?: string[];
    thumbnail?: string;
    price: number;
    type: 'sale' | 'rent';
  };
  status: 'pending' | 'accepted' | 'rejected' | 'completed' | 'cancelled';
  message?: string;
  proposedPrice?: number;
  createdAt: string;
  respondedAt?: string;
}

interface InterestStats {
  total: number;
  pending: number;
  accepted: number;
  rejected: number;
  completed: number;
  cancelled: number;
}

type FilterStatus = 'all' | 'pending' | 'accepted' | 'rejected' | 'completed' | 'cancelled';

// ✅ Skeleton Component
const InterestSkeleton = () => (
  <div className="animate-pulse">
    {[1, 2, 3].map((i) => (
      <div key={i} className="flex items-center gap-4 px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3 flex-1">
          <div className="w-12 h-12 bg-gray-200 rounded-lg"></div>
          <div>
            <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
            <div className="h-3 bg-gray-200 rounded w-24"></div>
          </div>
        </div>
        <div className="h-6 bg-gray-200 rounded w-20"></div>
        <div className="h-6 bg-gray-200 rounded w-24"></div>
        <div className="h-8 bg-gray-200 rounded w-24"></div>
      </div>
    ))}
  </div>
);

// ✅ Stats Card Component
const StatsCard = ({ title, value, color, icon: Icon }: { 
  title: string; 
  value: number; 
  color: string;
  icon: any;
}) => {
  const colors = {
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    green: 'bg-green-50 text-green-600 border-green-100',
    red: 'bg-red-50 text-red-600 border-red-100',
    gray: 'bg-gray-50 text-gray-600 border-gray-100',
  };
  
  return (
    <motion.div 
      whileHover={{ y: -2 }}
      className={`p-4 rounded-xl border ${colors[color as keyof typeof colors]} text-center`}
    >
      <div className="flex items-center justify-center mb-2">
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs mt-1">{title}</p>
    </motion.div>
  );
};

// ✅ Filter Button Component
const FilterButton = ({ label, isActive, onClick }: { label: string; isActive: boolean; onClick: () => void }) => (
  <motion.button
    whileHover={{ scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    onClick={onClick}
    className={`px-4 py-2 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${
      isActive 
        ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-md' 
        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
    }`}
  >
    {label}
  </motion.button>
);

// ✅ Interest Row Component
const InterestRow = ({ interest, onCancel, onStartChat, onViewProperty, isCancelling }: {
  interest: Interest;
  onCancel: (id: string) => void;
  onStartChat: (propertyId: string) => void;
  onViewProperty: (id: string) => void;
  isCancelling: boolean;
}) => {
  const getBaseUrl = useCallback(() => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
    return apiUrl.replace('/api/v1', '');
  }, []);

  const getPropertyImage = useCallback(() => {
    const baseUrl = getBaseUrl();
    const img = interest.property.thumbnail || interest.property.images?.[0];
    if (!img) return `https://picsum.photos/seed/${interest.property._id}/100/100`;
    if (img.startsWith('http')) return img;
    return `${baseUrl}/${img.replace(/^\//, '')}`;
  }, [interest.property, getBaseUrl]);

  const getStatusBadge = () => {
    switch (interest.status) {
      case 'accepted': 
        return { color: 'bg-green-100 text-green-700', icon: CheckCircleIcon, label: 'مقبول' };
      case 'pending': 
        return { color: 'bg-amber-100 text-amber-700', icon: ClockIcon, label: 'قيد الانتظار' };
      case 'rejected': 
        return { color: 'bg-red-100 text-red-700', icon: XCircleIcon, label: 'مرفوض' };
      case 'completed': 
        return { color: 'bg-blue-100 text-blue-700', icon: CheckCircleIcon, label: 'مكتمل' };
      case 'cancelled': 
        return { color: 'bg-gray-100 text-gray-500', icon: XMarkIcon, label: 'ملغي' };
      default: 
        return { color: 'bg-gray-100 text-gray-700', icon: ClockIcon, label: interest.status };
    }
  };

  const status = getStatusBadge();
  const StatusIcon = status.icon;

  return (
    <motion.tr
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="hover:bg-gray-50 transition-all duration-200 group"
    >
      <td className="px-6 py-4 whitespace-nowrap">
        <div 
          onClick={() => onViewProperty(interest.property._id)}
          className="flex items-center gap-3 cursor-pointer"
        >
          <img 
            src={getPropertyImage()} 
            alt={interest.property.title}
            className="w-12 h-12 rounded-lg object-cover border border-gray-200"
            loading="lazy"
          />
          <div>
            <div className="text-sm font-bold text-gray-900 line-clamp-1 max-w-[200px]">
              {interest.property.title}
            </div>
            <div className="text-xs text-gray-500 mt-0.5">
              {interest.property.price.toLocaleString()} ل.س
            </div>
          </div>
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        {interest.proposedPrice ? (
          <span className="text-sm font-bold text-blue-600">
            {interest.proposedPrice.toLocaleString()} ل.س
          </span>
        ) : (
          <span className="text-sm text-gray-400">—</span>
        )}
      </td>
      <td className="px-6 py-4 max-w-xs">
        <p className="text-sm text-gray-600 line-clamp-2" title={interest.message}>
          {interest.message || <span className="italic text-gray-400">بدون رسالة</span>}
        </p>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-lg ${status.color}`}>
          <StatusIcon className="w-3.5 h-3.5" />
          {status.label}
        </span>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
        {new Date(interest.createdAt).toLocaleDateString('ar-SA')}
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex items-center gap-2">
          <button 
            onClick={() => onViewProperty(interest.property._id)}
            className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
            title="عرض العقار"
          >
            <EyeIcon className="w-5 h-5" />
          </button>

          {(interest.status === 'accepted' || interest.status === 'pending') && (
            <button 
              onClick={() => onStartChat(interest.property._id)}
              className="p-1.5 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all"
              title="مراسلة المالك"
            >
              <ChatBubbleLeftEllipsisIcon className="w-5 h-5" />
            </button>
          )}
          
          {interest.status === 'pending' && (
            <button 
              onClick={() => onCancel(interest._id)}
              disabled={isCancelling}
              className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all disabled:opacity-50"
              title="إلغاء الطلب"
            >
              {isCancelling ? (
                <ArrowPathIcon className="w-5 h-5 animate-spin" />
              ) : (
                <XMarkIcon className="w-5 h-5" />
              )}
            </button>
          )}
        </div>
      </td>
    </motion.tr>
  );
};

export default function MyInterestsPage() {
  const navigate = useNavigate();
  const [interests, setInterests] = useState<Interest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [stats, setStats] = useState<InterestStats>({
    total: 0, pending: 0, accepted: 0, rejected: 0, completed: 0, cancelled: 0
  });
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const itemsPerPage = 10;

  // Filter options
  const filterOptions = [
    { id: 'all', label: 'الكل' },
    { id: 'pending', label: 'قيد الانتظار' },
    { id: 'accepted', label: 'مقبول' },
    { id: 'rejected', label: 'مرفوض' },
    { id: 'completed', label: 'مكتمل' },
    { id: 'cancelled', label: 'ملغي' },
  ];

  const fetchInterests = useCallback(async () => {
    setIsLoading(true);
    try {
      const [interestsRes, statsRes] = await Promise.all([
        api.get('/interests/my', {
          params: {
            status: filterStatus !== 'all' ? filterStatus : undefined,
            page: currentPage,
            limit: itemsPerPage
          }
        }),
        api.get('/interests/my/stats')
      ]);
      
      if (interestsRes.data.success) {
        setInterests(interestsRes.data.data || []);
        setTotalPages(interestsRes.data.pagination?.totalPages || 1);
        setTotalResults(interestsRes.data.total || 0);
      }
      
      if (statsRes.data.success) {
        setStats(statsRes.data.data);
      }
    } catch (error: any) {
      console.error('Failed to fetch interests:', error);
      toast.error(error.response?.data?.message || 'فشل تحميل طلبات الاهتمام');
      setInterests([]);
    } finally {
      setIsLoading(false);
    }
  }, [filterStatus, currentPage]);

  useEffect(() => {
    fetchInterests();
    window.scrollTo(0, 0);
  }, [fetchInterests]);

  const handleCancel = async (id: string) => {
    if (!window.confirm('⚠️ هل أنت متأكد من إلغاء طلب الاهتمام هذا؟')) return;
    
    setCancellingId(id);
    try {
      await api.put(`/interests/${id}/cancel`);
      
      setInterests(prev => prev.map(interest => 
        interest._id === id ? { ...interest, status: 'cancelled' } : interest
      ));
      toast.success('تم إلغاء الطلب بنجاح');
      
      // تحديث الإحصائيات
      setStats(prev => ({
        ...prev,
        pending: prev.pending - 1,
        cancelled: prev.cancelled + 1,
        total: prev.total
      }));
    } catch (error: any) {
      console.error('Cancel failed:', error);
      toast.error(error.response?.data?.message || 'فشل إلغاء الطلب');
    } finally {
      setCancellingId(null);
    }
  };

  const handleStartChat = async (propertyId: string) => {
    try {
      const response = await api.post('/conversations', { propertyId });
      const convId = response.data.data?._id || response.data.conversationId;
      navigate(`/user/messages?convId=${convId}`);
    } catch (error: any) {
      console.error('Failed to start chat:', error);
      toast.error(error.response?.data?.message || 'فشل بدء المحادثة');
    }
  };

  const handleResetFilters = () => {
    setFilterStatus('all');
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white py-8" dir="rtl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8"
        >
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
              طلبات الاهتمام
            </h1>
            <p className="text-gray-500 mt-1">متابعة طلبات الاهتمام التي أرسلتها للعقارات</p>
          </div>
          <Link 
            to="/properties" 
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-bold hover:from-blue-700 hover:to-blue-800 transition-all shadow-md"
          >
            استكشاف المزيد من العقارات
          </Link>
        </motion.div>

        {/* Stats Summary */}
        {!isLoading && stats.total > 0 && filterStatus === 'all' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-6"
          >
            <StatsCard title="إجمالي الطلبات" value={stats.total} color="blue" icon={ChatBubbleLeftEllipsisIcon} />
            <StatsCard title="قيد الانتظار" value={stats.pending} color="amber" icon={ClockIcon} />
            <StatsCard title="مقبول" value={stats.accepted} color="green" icon={CheckCircleIcon} />
            <StatsCard title="مرفوض" value={stats.rejected} color="red" icon={XCircleIcon} />
            <StatsCard title="مكتمل" value={stats.completed} color="blue" icon={CheckCircleIcon} />
            <StatsCard title="ملغي" value={stats.cancelled} color="gray" icon={XMarkIcon} />
          </motion.div>
        )}

        {/* Filters */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-6"
        >
          <div className="flex flex-wrap gap-2">
            {filterOptions.map(filter => (
              <FilterButton
                key={filter.id}
                label={filter.label}
                isActive={filterStatus === filter.id}
                onClick={() => { setFilterStatus(filter.id as FilterStatus); setCurrentPage(1); }}
              />
            ))}
            {filterStatus !== 'all' && (
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-xl text-sm font-medium transition-all"
              >
                إعادة ضبط
              </button>
            )}
          </div>
        </motion.div>

        {/* Table */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead className="bg-gradient-to-r from-gray-50 to-white border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">العقار</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">السعر المقترح</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">الرسالة</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">الحالة</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">التاريخ</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900 text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12">
                      <InterestSkeleton />
                    </td>
                  </tr>
                ) : interests.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center justify-center">
                        <NoSymbolIcon className="w-16 h-16 text-gray-300 mb-4" />
                        <p className="text-gray-500 font-medium">لا توجد طلبات اهتمام</p>
                        <p className="text-sm text-gray-400 mt-1">
                          {filterStatus !== 'all' ? 'لا توجد طلبات تطابق الفلتر الحالي' : 'لم تقم بإرسال أي طلب اهتمام بعد'}
                        </p>
                        <Link 
                          to="/properties" 
                          className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
                        >
                          استكشاف العقارات →
                        </Link>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <AnimatePresence>
                    {interests.map((interest) => (
                      <InterestRow
                        key={interest._id}
                        interest={interest}
                        onCancel={handleCancel}
                        onStartChat={handleStartChat}
                        onViewProperty={(id) => navigate(`/properties/${id}`)}
                        isCancelling={cancellingId === interest._id}
                      />
                    ))}
                  </AnimatePresence>
                )}
              </tbody>
            </table>
          </div>
          
          {/* Pagination */}
          {!isLoading && totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div className="text-sm text-gray-500">
                صفحة {currentPage} من {totalPages}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  السابق
                </button>
                <div className="px-4 py-2 text-sm font-bold text-gray-900 bg-white rounded-xl shadow-sm">
                  {currentPage} / {totalPages}
                </div>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  التالي
                </button>
              </div>
            </div>
          )}
        </motion.div>

      </div>
    </div>
  );
}