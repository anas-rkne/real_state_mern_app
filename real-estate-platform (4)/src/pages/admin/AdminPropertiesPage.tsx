import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MagnifyingGlassIcon, 
  FunnelIcon, 
  EyeIcon, 
  TrashIcon,
  CheckCircleIcon,
  XCircleIcon,
  StarIcon as StarIconOutline,
  XMarkIcon,
  ArrowPathIcon,
  BuildingOfficeIcon,
  CurrencyDollarIcon,
  MapPinIcon,
  UserIcon,
  CalendarIcon,
  ChartBarIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { ArchiveBoxIcon } from '@heroicons/react/24/outline';
// Interfaces
interface Property {
  _id: string;
  title: string;
  description: string;
  price: number;
  type: 'sale' | 'rent';
  status: 'pending' | 'published' | 'rejected' | 'draft' | 'sold' | 'rented' | 'archived';
  isFeatured: boolean;
  location?: {
    city: string;
    area: string;
    address?: string;
  };
  city?: string;
  address?: string;
  owner: {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    avatar?: string;
  };
  createdAt: string;
  views?: number;
  images?: string[];
}

interface PaginationData {
  currentPage: number;
  totalPages: number;
  totalResults: number;
}

const SYRIAN_CITIES = [
  'دمشق', 'حلب', 'حمص', 'اللاذقية', 'طرطوس', 'حماة',
  'دير الزور', 'الرقة', 'الحسكة', 'درعا', 'السويداء', 'القنيطرة', 'إدلب'
];

// ✅ StatusBadge Component - نسخة مصححة بالكامل
const StatusBadge = ({ status }: { status: Property['status'] }) => {
  const config: Record<Property['status'], { label: string; color: string; icon: any }> = {
    published: { label: 'منشور', color: 'bg-green-100 text-green-700', icon: CheckCircleIcon },
    pending: { label: 'قيد المراجعة', color: 'bg-amber-100 text-amber-700', icon: ExclamationTriangleIcon },
    rejected: { label: 'مرفوض', color: 'bg-red-100 text-red-700', icon: XCircleIcon },
    draft: { label: 'مسودة', color: 'bg-gray-100 text-gray-700', icon: BuildingOfficeIcon },
    sold: { label: 'مباع', color: 'bg-blue-100 text-blue-700', icon: CheckCircleIcon },
    rented: { label: 'مؤجر', color: 'bg-purple-100 text-purple-700', icon: BuildingOfficeIcon },
    archived: { label: 'مؤرشف', color: 'bg-gray-100 text-gray-500', icon: ArchiveBoxIcon }, // ✅ مصحح
  };
  
  const { label, color, icon: Icon } = config[status] || config.draft;
  
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-lg ${color}`}>
      <Icon className="w-3.5 h-3.5" />
      {label}
    </span>
  );
};

// ✅ Skeleton Loader
const TableSkeleton = () => (
  <div className="animate-pulse">
    {[1, 2, 3, 4, 5].map((i) => (
      <div key={i} className="flex items-center gap-4 px-6 py-4 border-b border-gray-100">
        <div className="flex-1">
          <div className="h-5 bg-gray-200 rounded w-48 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-32"></div>
        </div>
        <div className="h-6 bg-gray-200 rounded w-24"></div>
        <div className="h-6 bg-gray-200 rounded w-20"></div>
        <div className="h-8 bg-gray-200 rounded w-8"></div>
      </div>
    ))}
  </div>
);

// ✅ Stat Card Component
const StatCard = ({ title, value, icon: Icon, color }: { title: string; value: number; icon: any; color: string }) => (
  <motion.div
    whileHover={{ y: -2 }}
    className={`bg-gradient-to-br ${color} rounded-2xl p-5 shadow-sm`}
  >
    <div className="flex items-center justify-between">
      <div>
        <p className="text-white/80 text-sm mb-1">{title}</p>
        <p className="text-white text-2xl font-bold">{value.toLocaleString()}</p>
      </div>
      <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
  </motion.div>
);

// ✅ Property Row Component
const PropertyRow = ({ 
  property, 
  index,
  onView, 
  onApprove, 
  onReject, 
  onToggleFeature, 
  onDelete,
  isApproving,
  isRejecting,
  isFeaturing,
  isDeleting
}: { 
  property: Property; 
  index: number;
  onView: (property: Property) => void;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onToggleFeature: (id: string, currentStatus: boolean) => void;
  onDelete: (property: Property) => void;
  isApproving: boolean;
  isRejecting: boolean;
  isFeaturing: boolean;
  isDeleting: boolean;
}) => {
  const statusBadge = StatusBadge({ status: property.status });
  
  return (
    <motion.tr
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.03 }}
      className="hover:bg-gradient-to-r hover:from-gray-50 hover:to-white transition-all duration-200 group"
    >
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-blue-50 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform">
            <BuildingOfficeIcon className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <div className="font-bold text-gray-900 truncate max-w-[200px]">{property.title}</div>
            <div className="flex items-center gap-1 mt-1">
              <MapPinIcon className="w-3 h-3 text-gray-400" />
              <span className="text-xs text-gray-500">
                {property.location?.city || property.city || 'غير محدد'}
              </span>
            </div>
          </div>
        </div>
      </td>
      <td className="px-6 py-4">
        <div className="font-bold text-blue-600">{property.price.toLocaleString()} ل.س</div>
        <div className="text-xs text-gray-500 mt-1">
          {property.type === 'sale' ? '🏠 للبيع' : '📄 للإيجار'}
        </div>
      </td>
      <td className="px-6 py-4">
        <div className="flex flex-col gap-2">
          {statusBadge}
          {property.isFeatured && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-lg">
              <StarIconSolid className="w-3 h-3" /> مميز
            </span>
          )}
        </div>
       </td>
      <td className="px-6 py-4">
        <div className="flex items-center gap-2">
          <img 
            src={property.owner?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(property.owner?.name || 'User')}&background=0D8ABC&color=fff`}
            alt={property.owner?.name}
            className="w-8 h-8 rounded-full object-cover"
          />
          <div>
            <div className="font-medium text-gray-900">{property.owner?.name || 'غير معروف'}</div>
            <div className="text-xs text-gray-400">{property.owner?.email}</div>
          </div>
        </div>
       </td>
      <td className="px-6 py-4">
        <div className="flex items-center gap-1 text-sm text-gray-500">
          <CalendarIcon className="w-4 h-4" />
          {new Date(property.createdAt).toLocaleDateString('ar-SA')}
        </div>
        {property.views !== undefined && (
          <div className="flex items-center gap-1 text-xs text-gray-400 mt-1">
            <ChartBarIcon className="w-3 h-3" />
            {property.views} مشاهدة
          </div>
        )}
       </td>
      <td className="px-6 py-4">
        <div className="flex items-center justify-center gap-1">
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onView(property)}
            className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-200"
            title="عرض التفاصيل"
          >
            <EyeIcon className="w-5 h-5" />
          </motion.button>
          
          {property.status === 'pending' && (
            <>
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => onApprove(property._id)}
                disabled={isApproving}
                className="p-2 text-green-500 hover:text-green-700 hover:bg-green-50 rounded-lg transition-all duration-200 disabled:opacity-50"
                title="موافقة"
              >
                {isApproving ? (
                  <ArrowPathIcon className="w-5 h-5 animate-spin" />
                ) : (
                  <CheckCircleIcon className="w-5 h-5" />
                )}
              </motion.button>
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => onReject(property._id)}
                disabled={isRejecting}
                className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all duration-200 disabled:opacity-50"
                title="رفض"
              >
                {isRejecting ? (
                  <ArrowPathIcon className="w-5 h-5 animate-spin" />
                ) : (
                  <XCircleIcon className="w-5 h-5" />
                )}
              </motion.button>
            </>
          )}

          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onToggleFeature(property._id, property.isFeatured)}
            disabled={isFeaturing}
            className={`p-2 rounded-lg transition-all duration-200 disabled:opacity-50 ${
              property.isFeatured 
                ? 'text-amber-500 hover:text-amber-700 hover:bg-amber-50' 
                : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
            }`}
            title={property.isFeatured ? 'إزالة التمييز' : 'تمييز العقار'}
          >
            {isFeaturing ? (
              <ArrowPathIcon className="w-5 h-5 animate-spin" />
            ) : property.isFeatured ? (
              <StarIconSolid className="w-5 h-5" />
            ) : (
              <StarIconOutline className="w-5 h-5" />
            )}
          </motion.button>

          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onDelete(property)}
            className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all duration-200"
            title="حذف"
          >
            <TrashIcon className="w-5 h-5" />
          </motion.button>
        </div>
       </td>
    </motion.tr>
  );
};

export default function AdminPropertiesPage() {
  // State
  const [properties, setProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pagination, setPagination] = useState<PaginationData>({ currentPage: 1, totalPages: 1, totalResults: 0 });
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [featuringId, setFeaturingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectTargetId, setRejectTargetId] = useState<string | null>(null);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Modals State
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);

  // Stats
  const stats = useMemo(() => {
    const total = pagination.totalResults;
    const pending = properties.filter(p => p.status === 'pending').length;
    const published = properties.filter(p => p.status === 'published').length;
    const featured = properties.filter(p => p.isFeatured).length;
    return { total, pending, published, featured };
  }, [properties, pagination.totalResults]);

  // Fetch Properties
  const fetchProperties = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
      });
      if (searchQuery) params.append('search', searchQuery);
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (typeFilter !== 'all') params.append('type', typeFilter);
      if (cityFilter !== 'all') params.append('city', cityFilter);

      const response = await api.get(`/admin/properties?${params.toString()}`);
      
      if (response.data.success) {
        setProperties(response.data.data || []);
        setPagination({
          currentPage: response.data.pagination?.currentPage || page,
          totalPages: response.data.pagination?.totalPages || 1,
          totalResults: response.data.total || 0
        });
      }
    } catch (error: any) {
      console.error('Failed to fetch properties:', error);
      toast.error(error.response?.data?.message || 'فشل تحميل العقارات');
    } finally {
      setIsLoading(false);
    }
  }, [page, searchQuery, statusFilter, typeFilter, cityFilter]);

  useEffect(() => {
    fetchProperties();
  }, [fetchProperties]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchProperties();
  };

  const handleApprove = async (id: string) => {
    setApprovingId(id);
    try {
      await api.put(`/admin/properties/${id}/approve`);
      toast.success('تمت الموافقة على العقار بنجاح');
      fetchProperties();
    } catch (error: any) {
      console.error('Approve failed:', error);
      toast.error(error.response?.data?.message || 'فشل الموافقة على العقار');
    } finally {
      setApprovingId(null);
    }
  };

  const handleRejectClick = (id: string) => {
    setRejectTargetId(id);
    setRejectReason('');
    setShowRejectModal(true);
  };

  const handleRejectConfirm = async () => {
    if (!rejectTargetId) return;
    
    setRejectingId(rejectTargetId);
    setShowRejectModal(false);
    try {
      await api.put(`/admin/properties/${rejectTargetId}/reject`, { reason: rejectReason });
      toast.success('تم رفض العقار');
      fetchProperties();
    } catch (error: any) {
      console.error('Reject failed:', error);
      toast.error(error.response?.data?.message || 'فشل رفض العقار');
    } finally {
      setRejectingId(null);
      setRejectTargetId(null);
    }
  };

  const handleToggleFeature = async (id: string, currentStatus: boolean) => {
    setFeaturingId(id);
    try {
      await api.put(`/admin/properties/${id}/feature`);
      toast.success(currentStatus ? 'تم إزالة التمييز' : 'تم تمييز العقار بنجاح');
      fetchProperties();
    } catch (error: any) {
      console.error('Toggle feature failed:', error);
      toast.error(error.response?.data?.message || 'فشل تحديث حالة التمييز');
    } finally {
      setFeaturingId(null);
    }
  };

  const handleDeleteSubmit = async () => {
    if (!selectedProperty) return;
    
    setDeletingId(selectedProperty._id);
    try {
      await api.delete(`/admin/properties/${selectedProperty._id}`);
      toast.success('تم حذف العقار بنجاح');
      setIsDeleteModalOpen(false);
      fetchProperties();
    } catch (error: any) {
      console.error('Delete failed:', error);
      toast.error(error.response?.data?.message || 'فشل حذف العقار');
    } finally {
      setDeletingId(null);
    }
  };

  const openDetailsModal = (property: Property) => {
    setSelectedProperty(property);
    setIsDetailsModalOpen(true);
  };

  const openDeleteModal = (property: Property) => {
    setSelectedProperty(property);
    setIsDeleteModalOpen(true);
  };

  const getPropertyCity = (property: Property) => {
    return property.location?.city || property.city || 'غير محدد';
  };

  const getPropertyAddress = (property: Property) => {
    return property.location?.address || property.address || property.location?.area || 'غير محدد';
  };

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setTypeFilter('all');
    setCityFilter('all');
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
              إدارة العقارات
            </h1>
            <p className="text-gray-500 mt-1">مراجعة وإدارة جميع العقارات في المنصة</p>
          </div>
          <div className="text-sm text-gray-500 bg-white px-4 py-2 rounded-xl shadow-sm">
            إجمالي العقارات: <span className="font-bold text-gray-900">{stats.total.toLocaleString()}</span>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6"
        >
          <StatCard title="إجمالي العقارات" value={stats.total} icon={BuildingOfficeIcon} color="from-blue-500 to-blue-600" />
          <StatCard title="قيد المراجعة" value={stats.pending} icon={ExclamationTriangleIcon} color="from-amber-500 to-amber-600" />
          <StatCard title="منشورة" value={stats.published} icon={CheckCircleIcon} color="from-emerald-500 to-emerald-600" />
          <StatCard title="مميزة" value={stats.featured} icon={StarIconSolid} color="from-amber-500 to-amber-600" />
        </motion.div>

        {/* Filters & Search */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-6"
        >
          <div className="flex flex-col lg:flex-row gap-4">
            <form onSubmit={handleSearch} className="flex-1 relative">
              <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pr-10 pl-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                placeholder="ابحث بعنوان العقار..."
              />
            </form>
            
            <button
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className="flex items-center gap-2 px-4 py-2.5 border border-gray-200 rounded-xl text-gray-600 hover:text-blue-600 hover:border-blue-200 transition-all"
            >
              <FunnelIcon className="w-5 h-5" />
              <span>فلترة</span>
              {(statusFilter !== 'all' || typeFilter !== 'all' || cityFilter !== 'all') && (
                <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
              )}
            </button>
            
            {(statusFilter !== 'all' || typeFilter !== 'all' || cityFilter !== 'all' || searchQuery) && (
              <button
                onClick={resetFilters}
                className="px-4 py-2.5 text-red-600 hover:bg-red-50 rounded-xl transition-all text-sm font-medium"
              >
                إعادة ضبط
              </button>
            )}
          </div>
          
          <AnimatePresence>
            {isFilterOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap gap-4"
              >
                <select
                  value={statusFilter}
                  onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                  className="border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="all">جميع الحالات</option>
                  <option value="pending">قيد المراجعة</option>
                  <option value="published">منشور</option>
                  <option value="rejected">مرفوض</option>
                  <option value="draft">مسودة</option>
                  <option value="sold">مباع</option>
                  <option value="rented">مؤجر</option>
                </select>
                
                <select
                  value={typeFilter}
                  onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
                  className="border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="all">جميع الأنواع</option>
                  <option value="sale">🏠 للبيع</option>
                  <option value="rent">📄 للإيجار</option>
                </select>

                <select
                  value={cityFilter}
                  onChange={(e) => { setCityFilter(e.target.value); setPage(1); }}
                  className="border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="all">جميع المدن</option>
                  {SYRIAN_CITIES.map(city => (
                    <option key={city} value={city}>{city}</option>
                  ))}
                </select>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Properties Table */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead className="bg-gradient-to-r from-gray-50 to-white border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">العقار</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">السعر / النوع</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">الحالة</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">المالك</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">تاريخ الإضافة</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12">
                      <TableSkeleton />
                    </td>
                  </tr>
                ) : properties.length === 0 ? (
                  <motion.tr
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center justify-center">
                        <BuildingOfficeIcon className="w-16 h-16 text-gray-300 mb-4" />
                        <p className="text-gray-500 font-medium">لا توجد عقارات تطابق معايير البحث</p>
                        <button
                          onClick={resetFilters}
                          className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
                        >
                          إعادة ضبط الفلاتر
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ) : (
                  <AnimatePresence>
                    {properties.map((property, idx) => (
                      <PropertyRow
                        key={property._id}
                        property={property}
                        index={idx}
                        onView={openDetailsModal}
                        onApprove={handleApprove}
                        onReject={handleRejectClick}
                        onToggleFeature={handleToggleFeature}
                        onDelete={openDeleteModal}
                        isApproving={approvingId === property._id}
                        isRejecting={rejectingId === property._id}
                        isFeaturing={featuringId === property._id}
                        isDeleting={deletingId === property._id}
                      />
                    ))}
                  </AnimatePresence>
                )}
              </tbody>
            </table>
          </div>
          
          {/* Pagination */}
          {!isLoading && pagination.totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div className="text-sm text-gray-500">
                صفحة {pagination.currentPage} من {pagination.totalPages}
              </div>
              <div className="flex gap-2">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  السابق
                </motion.button>
                <div className="px-4 py-2 text-sm font-bold text-gray-900 bg-white rounded-xl shadow-sm">
                  {page} / {pagination.totalPages}
                </div>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
                  disabled={page === pagination.totalPages}
                  className="px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  التالي
                </motion.button>
              </div>
            </div>
          )}
        </motion.div>

        {/* Reject Reason Modal */}
        <AnimatePresence>
          {showRejectModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
              >
                <div className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                      <ExclamationTriangleIcon className="w-6 h-6 text-red-600" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">رفض العقار</h3>
                  </div>
                  <p className="text-gray-600 mb-4">هل تريد إضافة سبب الرفض؟ (اختياري)</p>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="سبب الرفض..."
                    className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all resize-none"
                    rows={4}
                  />
                  <div className="flex gap-3 mt-6">
                    <button
                      onClick={() => setShowRejectModal(false)}
                      className="flex-1 py-2.5 border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors"
                    >
                      إلغاء
                    </button>
                    <button
                      onClick={handleRejectConfirm}
                      className="flex-1 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors"
                    >
                      تأكيد الرفض
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Details Modal */}
        <AnimatePresence>
          {isDetailsModalOpen && selectedProperty && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
              >
                <div className="sticky top-0 bg-white flex justify-between items-center p-6 border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    <BuildingOfficeIcon className="w-6 h-6 text-blue-600" />
                    <h3 className="text-xl font-bold text-gray-900">تفاصيل العقار</h3>
                  </div>
                  <motion.button 
                    whileHover={{ scale: 1.05, rotate: 90 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsDetailsModalOpen(false)} 
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <XMarkIcon className="w-6 h-6" />
                  </motion.button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  {/* Image if available */}
                  {selectedProperty.images && selectedProperty.images.length > 0 && (
                    <div className="relative h-48 rounded-xl overflow-hidden">
                      <img 
                        src={selectedProperty.images[0]} 
                        alt={selectedProperty.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://picsum.photos/seed/property/800/400';
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                      {selectedProperty.isFeatured && (
                        <span className="absolute top-3 right-3 inline-flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50/90 px-2.5 py-1 rounded-lg backdrop-blur-sm">
                          <StarIconSolid className="w-3 h-3" /> مميز
                        </span>
                      )}
                    </div>
                  )}
                  
                  <div>
                    <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                      <BuildingOfficeIcon className="w-4 h-4" />
                      المعلومات الأساسية
                    </h4>
                    <div className="bg-gray-50 p-4 rounded-xl space-y-3">
                      <p><span className="font-bold text-gray-700">العنوان:</span> {selectedProperty.title}</p>
                      <p><span className="font-bold text-gray-700">الوصف:</span> {selectedProperty.description || 'لا يوجد وصف'}</p>
                      <div className="flex items-center justify-between">
                        <p><span className="font-bold text-gray-700">السعر:</span> <span className="text-blue-600 font-bold">{selectedProperty.price.toLocaleString()} ل.س</span></p>
                        <p><span className="font-bold text-gray-700">النوع:</span> {selectedProperty.type === 'sale' ? '🏠 للبيع' : '📄 للإيجار'}</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                      <MapPinIcon className="w-4 h-4" />
                      الموقع
                    </h4>
                    <div className="bg-gray-50 p-4 rounded-xl space-y-3">
                      <p><span className="font-bold text-gray-700">المدينة:</span> {getPropertyCity(selectedProperty)}</p>
                      <p><span className="font-bold text-gray-700">العنوان التفصيلي:</span> {getPropertyAddress(selectedProperty)}</p>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                      <UserIcon className="w-4 h-4" />
                      معلومات المالك
                    </h4>
                    <div className="bg-gray-50 p-4 rounded-xl space-y-3">
                      <div className="flex items-center gap-3">
                        <img 
                          src={selectedProperty.owner?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedProperty.owner?.name || 'User')}&background=0D8ABC&color=fff`}
                          alt={selectedProperty.owner?.name}
                          className="w-10 h-10 rounded-full"
                        />
                        <div>
                          <p className="font-bold text-gray-900">{selectedProperty.owner?.name || 'غير معروف'}</p>
                          <p className="text-sm text-gray-500">{selectedProperty.owner?.email || 'غير متوفر'}</p>
                        </div>
                      </div>
                      {selectedProperty.owner?.phone && (
                        <p><span className="font-bold text-gray-700">رقم الهاتف:</span> {selectedProperty.owner.phone}</p>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="sticky bottom-0 bg-gray-50 p-6 border-t border-gray-100 flex gap-3 justify-end">
                  <motion.button 
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setIsDetailsModalOpen(false)}
                    className="px-6 py-2.5 border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-white transition-all"
                  >
                    إغلاق
                  </motion.button>
                  {selectedProperty.status === 'pending' && (
                    <>
                      <motion.button 
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => { handleRejectClick(selectedProperty._id); setIsDetailsModalOpen(false); }}
                        className="px-6 py-2.5 bg-red-100 text-red-700 font-bold rounded-xl hover:bg-red-200 transition-all"
                      >
                        رفض
                      </motion.button>
                      <motion.button 
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => { handleApprove(selectedProperty._id); setIsDetailsModalOpen(false); }}
                        className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-bold rounded-xl hover:from-emerald-600 hover:to-emerald-700 transition-all shadow-md"
                      >
                        موافقة
                      </motion.button>
                    </>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Delete Confirmation Modal */}
        <AnimatePresence>
          {isDeleteModalOpen && selectedProperty && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden p-6 text-center"
              >
                <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <TrashIcon className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">حذف العقار</h3>
                <p className="text-gray-500 mb-4">
                  هل أنت متأكد من رغبتك في حذف العقار <span className="font-bold text-gray-900">{selectedProperty.title}</span>؟
                </p>
                <p className="text-xs text-red-500 mb-6">⚠️ لا يمكن التراجع عن هذا الإجراء</p>
                <div className="flex gap-3">
                  <button 
                    onClick={() => setIsDeleteModalOpen(false)}
                    className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    إلغاء
                  </button>
                  <button 
                    onClick={handleDeleteSubmit}
                    disabled={deletingId === selectedProperty._id}
                    className="flex-1 px-4 py-2.5 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {deletingId === selectedProperty._id ? (
                      <>
                        <ArrowPathIcon className="w-4 h-4 animate-spin" />
                        جاري الحذف...
                      </>
                    ) : (
                      'نعم، احذف'
                    )}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}