import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { 
  PlusIcon, 
  PencilSquareIcon, 
  TrashIcon, 
  EyeIcon, 
  PaperAirplaneIcon,
  ChartBarIcon,
  UserGroupIcon,
  ArchiveBoxIcon,
  ArrowPathIcon,
  NoSymbolIcon,
  CheckCircleIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

// ✅ واجهات البيانات
interface MyProperty {
  _id: string;
  title: string;
  price: number;
  type: 'sale' | 'rent';
  status: 'draft' | 'published' | 'negotiation' | 'reserved' | 'sold' | 'rented' | 'archived';
  views: number;
  totalInquiries?: number;
  interestsCount?: number;
  createdAt: string;
  updatedAt?: string;
  images?: string[];
  thumbnail?: string;
}

interface PropertyStats {
  total: number;
  published: number;
  draft: number;
  sold: number;
  rented: number;
  archived: number;
  negotiation: number;
  reserved: number;
}

type FilterStatus = 'all' | 'draft' | 'published' | 'negotiation' | 'reserved' | 'sold' | 'rented' | 'archived';

// ✅ Skeleton Component
const PropertySkeleton = () => (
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
        <div className="h-6 bg-gray-200 rounded w-24"></div>
        <div className="h-6 bg-gray-200 rounded w-20"></div>
        <div className="h-8 bg-gray-200 rounded w-32"></div>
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
    green: 'bg-green-50 text-green-600 border-green-100',
    gray: 'bg-gray-50 text-gray-600 border-gray-100',
    purple: 'bg-purple-50 text-purple-600 border-purple-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    red: 'bg-red-50 text-red-600 border-red-100',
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

// ✅ Status Badge Component
const StatusBadge = ({ status }: { status: MyProperty['status'] }) => {
  const config = {
    published: { label: 'منشور', color: 'bg-green-100 text-green-700', icon: CheckCircleIcon },
    draft: { label: 'مسودة', color: 'bg-gray-100 text-gray-700', icon: ClockIcon },
    negotiation: { label: 'قيد التفاوض', color: 'bg-amber-100 text-amber-700', icon: ClockIcon },
    reserved: { label: 'محجوز', color: 'bg-orange-100 text-orange-700', icon: ClockIcon },
    sold: { label: 'مباع', color: 'bg-blue-100 text-blue-700', icon: CheckCircleIcon },
    rented: { label: 'مؤجر', color: 'bg-purple-100 text-purple-700', icon: CheckCircleIcon },
    archived: { label: 'مؤرشف', color: 'bg-gray-100 text-gray-500', icon: ArchiveBoxIcon },
  };
  
  const { label, color, icon: Icon } = config[status];
  
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-lg ${color}`}>
      <Icon className="w-3.5 h-3.5" />
      {label}
    </span>
  );
};

// ✅ Property Row Component
const PropertyRow = ({ property, onView, onEdit, onPublish, onArchive, onDelete, isDeleting }: {
  property: MyProperty;
  onView: (id: string) => void;
  onEdit: (id: string) => void;
  onPublish: (id: string) => void;
  onArchive: (id: string) => void;
  onDelete: (id: string) => void;
  isDeleting: boolean;
}) => {
  const getBaseUrl = useCallback(() => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
    return apiUrl.replace('/api/v1', '');
  }, []);

  const getPropertyImage = useCallback(() => {
    const baseUrl = getBaseUrl();
    const img = property.thumbnail || property.images?.[0];
    if (!img) return `https://picsum.photos/seed/${property._id}/100/100`;
    if (img.startsWith('http')) return img;
    return `${baseUrl}/${img.replace(/^\//, '')}`;
  }, [property, getBaseUrl]);

  return (
    <motion.tr
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="hover:bg-gray-50 transition-all duration-200 group"
    >
      <td className="px-6 py-4 whitespace-nowrap">
        <div 
          onClick={() => onView(property._id)}
          className="flex items-center gap-3 cursor-pointer"
        >
          <img 
            src={getPropertyImage()} 
            alt={property.title}
            className="w-12 h-12 rounded-lg object-cover border border-gray-200"
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${property._id}/100/100`;
            }}
          />
          <div>
            <div className="text-sm font-bold text-gray-900 line-clamp-1 max-w-[200px]">
              {property.title}
            </div>
            <div className="text-xs text-gray-500 mt-0.5">
              {new Date(property.createdAt).toLocaleDateString('ar-SA')}
            </div>
          </div>
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm font-bold text-gray-900">{property.price.toLocaleString()} ل.س</div>
        <div className="text-xs text-gray-500 mt-0.5">
          {property.type === 'sale' ? '🏠 للبيع' : '📄 للإيجار'}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <StatusBadge status={property.status} />
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-gray-600" title="عدد المشاهدات">
            <ChartBarIcon className="w-3.5 h-3.5 text-gray-400" />
            <span>{property.views || 0} مشاهدة</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-gray-600" title="طلبات الاهتمام">
            <UserGroupIcon className="w-3.5 h-3.5 text-gray-400" />
            <span>{property.totalInquiries || property.interestsCount || 0} طلب</span>
          </div>
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex items-center gap-1.5">
          <button 
            onClick={() => onView(property._id)}
            className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
            title="عرض التفاصيل"
          >
            <EyeIcon className="w-5 h-5" />
          </button>
          
          {(property.status === 'draft' || property.status === 'published') && (
            <button 
              onClick={() => onEdit(property._id)}
              className="p-1.5 text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
              title="تعديل"
            >
              <PencilSquareIcon className="w-5 h-5" />
            </button>
          )}
          
          {property.status === 'draft' && (
            <button 
              onClick={() => onPublish(property._id)}
              className="p-1.5 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all"
              title="نشر العقار"
            >
              <PaperAirplaneIcon className="w-5 h-5" />
            </button>
          )}
          
          {property.status === 'published' && (
            <button 
              onClick={() => onArchive(property._id)}
              className="p-1.5 text-gray-500 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-all"
              title="أرشفة"
            >
              <ArchiveBoxIcon className="w-5 h-5" />
            </button>
          )}
          
          {(property.status === 'draft' || property.status === 'archived') && (
            <button 
              onClick={() => onDelete(property._id)}
              disabled={isDeleting}
              className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all disabled:opacity-50"
              title="حذف نهائي"
            >
              {isDeleting ? (
                <ArrowPathIcon className="w-5 h-5 animate-spin" />
              ) : (
                <TrashIcon className="w-5 h-5" />
              )}
            </button>
          )}
        </div>
      </td>
    </motion.tr>
  );
};

export default function MyPropertiesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [properties, setProperties] = useState<MyProperty[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [stats, setStats] = useState<PropertyStats>({
    total: 0, published: 0, draft: 0, sold: 0, rented: 0, archived: 0, negotiation: 0, reserved: 0
  });
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const itemsPerPage = 10;

  const canAddProperty = user?.role === 'owner' || user?.role === 'broker' || user?.role === 'admin';

  // Filter options
  const filterOptions = [
    { id: 'all', label: 'الكل' },
    { id: 'published', label: 'منشور' },
    { id: 'draft', label: 'مسودة' },
    { id: 'negotiation', label: 'قيد التفاوض' },
    { id: 'reserved', label: 'محجوز' },
    { id: 'sold', label: 'مباع' },
    { id: 'rented', label: 'مؤجر' },
    { id: 'archived', label: 'مؤرشف' },
  ];

  const fetchMyProperties = useCallback(async () => {
    setIsLoading(true);
    try {
      const [propsRes, statsRes] = await Promise.all([
        api.get('/properties/user/my', {
          params: {
            status: filterStatus !== 'all' ? filterStatus : undefined,
            page: currentPage,
            limit: itemsPerPage
          }
        }),
        api.get('/dashboard/stats')
      ]);
      
      if (propsRes.data.success) {
        const data = propsRes.data.data || [];
        setProperties(data);
        setTotalPages(propsRes.data.pagination?.totalPages || 1);
        setTotalResults(propsRes.data.total || 0);
      }
      
      if (statsRes.data.success && filterStatus === 'all') {
        const statsData = statsRes.data.data?.properties;
        if (statsData) {
          setStats({
            total: statsData.total || 0,
            published: statsData.published || 0,
            draft: statsData.draft || 0,
            sold: statsData.sold || 0,
            rented: statsData.rented || 0,
            archived: statsData.archived || 0,
            negotiation: statsData.negotiation || 0,
            reserved: statsData.reserved || 0,
          });
        }
      }
    } catch (error: any) {
      console.error('Failed to fetch properties:', error);
      toast.error(error.response?.data?.message || 'فشل تحميل عقاراتك');
      setProperties([]);
    } finally {
      setIsLoading(false);
    }
  }, [filterStatus, currentPage]);

  useEffect(() => {
    fetchMyProperties();
    window.scrollTo(0, 0);
  }, [fetchMyProperties]);

  const handleDelete = async (id: string) => {
    if (!window.confirm('⚠️ هل أنت متأكد من حذف هذا العقار؟\n\nلا يمكن التراجع عن هذا الإجراء.')) return;
    
    setDeletingId(id);
    try {
      await api.delete(`/properties/${id}`);
      setProperties(prev => prev.filter(p => p._id !== id));
      toast.success('تم حذف العقار بنجاح');
      fetchMyProperties();
    } catch (error: any) {
      console.error('Delete failed:', error);
      toast.error(error.response?.data?.message || 'فشل حذف العقار');
    } finally {
      setDeletingId(null);
    }
  };

  const handlePublish = async (id: string) => {
    try {
      await api.put(`/properties/${id}/publish`);
      setProperties(prev => prev.map(p => p._id === id ? { ...p, status: 'published' } : p));
      toast.success('تم نشر العقار بنجاح');
      fetchMyProperties();
    } catch (error: any) {
      console.error('Publish failed:', error);
      toast.error(error.response?.data?.message || 'فشل نشر العقار');
    }
  };

  const handleArchive = async (id: string) => {
    if (!window.confirm('هل أنت متأكد من أرشفة هذا العقار؟')) return;
    
    try {
      await api.put(`/properties/${id}/status`, { newStatus: 'archived' });
      setProperties(prev => prev.map(p => p._id === id ? { ...p, status: 'archived' } : p));
      toast.success('تمت أرشفة العقار بنجاح');
      fetchMyProperties();
    } catch (error: any) {
      console.error('Archive failed:', error);
      toast.error(error.response?.data?.message || 'فشل أرشفة العقار');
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
              عقاراتي
            </h1>
            <p className="text-gray-500 mt-1">إدارة العقارات الخاصة بك ومتابعة أدائها</p>
          </div>
          {canAddProperty && (
            <Link 
              to="/user/properties/create" 
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-bold hover:from-blue-700 hover:to-blue-800 transition-all shadow-md"
            >
              <PlusIcon className="w-5 h-5" />
              إضافة عقار جديد
            </Link>
          )}
        </motion.div>

        {/* Stats Summary */}
        {!isLoading && stats.total > 0 && filterStatus === 'all' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-2 md:grid-cols-8 gap-3 mb-6"
          >
            <StatsCard title="إجمالي العقارات" value={stats.total} color="blue" icon={ChartBarIcon} />
            <StatsCard title="منشور" value={stats.published} color="green" icon={CheckCircleIcon} />
            <StatsCard title="مسودة" value={stats.draft} color="gray" icon={ClockIcon} />
            <StatsCard title="مباع" value={stats.sold} color="blue" icon={CheckCircleIcon} />
            <StatsCard title="مؤجر" value={stats.rented} color="purple" icon={CheckCircleIcon} />
            <StatsCard title="مؤرشف" value={stats.archived} color="gray" icon={ArchiveBoxIcon} />
            <StatsCard title="تفاوض" value={stats.negotiation} color="amber" icon={ClockIcon} />
            <StatsCard title="محجوز" value={stats.reserved} color="orange" icon={ClockIcon} />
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

        {/* Properties Table */}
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
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">السعر</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">الحالة</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">الأداء</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900 text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12">
                      <PropertySkeleton />
                    </td>
                  </tr>
                ) : properties.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center justify-center">
                        <NoSymbolIcon className="w-16 h-16 text-gray-300 mb-4" />
                        <p className="text-gray-500 font-medium">لا توجد عقارات</p>
                        <p className="text-sm text-gray-400 mt-1">
                          {filterStatus !== 'all' ? 'لا توجد عقارات تطابق الفلتر الحالي' : 'لم تقم بإضافة أي عقار بعد'}
                        </p>
                        {canAddProperty && filterStatus === 'all' && (
                          <Link 
                            to="/user/properties/create"
                            className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
                          >
                            إضافة عقار جديد →
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  <AnimatePresence>
                    {properties.map((property) => (
                      <PropertyRow
                        key={property._id}
                        property={property}
                        onView={(id) => navigate(`/properties/${id}`)}
                        onEdit={(id) => navigate(`/user/properties/${id}/edit`)}
                        onPublish={handlePublish}
                        onArchive={handleArchive}
                        onDelete={handleDelete}
                        isDeleting={deletingId === property._id}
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