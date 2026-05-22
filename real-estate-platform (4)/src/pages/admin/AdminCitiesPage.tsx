import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MapPinIcon, 
  PlusIcon, 
  PencilSquareIcon, 
  TrashIcon, 
  MagnifyingGlassIcon,
  XMarkIcon,
  ArrowPathIcon,
  BuildingOfficeIcon,
  CurrencyDollarIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline';
import { 
  ChevronLeftIcon, 
  ChevronRightIcon,
  NoSymbolIcon
} from '@heroicons/react/24/solid';
import toast from 'react-hot-toast';
import api from '../../services/api';

interface City {
  _id: string;
  name: string;
  nameAr?: string;
  region?: string;
  isActive: boolean;
  propertyCount: number;
  averagePrice?: number;
  createdAt?: string;
}

// ✅ Skeleton Loader للجدول
const TableSkeleton = () => (
  <div className="animate-pulse">
    {[1, 2, 3, 4, 5].map((i) => (
      <div key={i} className="flex items-center gap-4 px-6 py-4 border-b border-gray-100">
        <div className="h-5 bg-gray-200 rounded w-32"></div>
        <div className="h-5 bg-gray-200 rounded w-24"></div>
        <div className="h-5 bg-gray-200 rounded w-20"></div>
        <div className="h-5 bg-gray-200 rounded w-28"></div>
        <div className="h-6 bg-gray-200 rounded w-12"></div>
        <div className="h-8 bg-gray-200 rounded w-20"></div>
      </div>
    ))}
  </div>
);

// ✅ مكون البطاقة الإحصائية
const StatCard = ({ icon: Icon, title, value, color }: { icon: any; title: string; value: string | number; color: string }) => (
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

// ✅ مكون الصف (Row) مع Animation
const CityRow = ({ 
  city, 
  onEdit, 
  onDelete, 
  onToggle, 
  isDeleting, 
  isToggling 
}: { 
  city: City; 
  onEdit: (city: City) => void; 
  onDelete: (id: string) => void; 
  onToggle: (id: string, status: boolean) => void;
  isDeleting: boolean;
  isToggling: boolean;
}) => (
  <motion.tr 
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, x: -20 }}
    transition={{ duration: 0.2 }}
    className="hover:bg-gradient-to-r hover:from-gray-50 hover:to-white transition-all duration-200 group"
  >
    <td className="px-6 py-4">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center group-hover:bg-blue-100 transition-colors">
          <MapPinIcon className="w-4 h-4 text-blue-600" />
        </div>
        <div>
          <div className="font-bold text-gray-900">{city.nameAr || city.name}</div>
          {city.nameAr && city.nameAr !== city.name && (
            <div className="text-xs text-gray-400">{city.name}</div>
          )}
        </div>
      </div>
    </td>
    <td className="px-6 py-4">
      <span className="text-gray-600">{city.region || '—'}</span>
    </td>
    <td className="px-6 py-4">
      <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-sm font-bold">
        <BuildingOfficeIcon className="w-3.5 h-3.5" />
        {city.propertyCount} عقار
      </span>
    </td>
    <td className="px-6 py-4">
      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-gray-900">
        <CurrencyDollarIcon className="w-3.5 h-3.5 text-green-600" />
        {city.averagePrice ? `${city.averagePrice.toLocaleString()} ل.س` : '—'}
      </span>
    </td>
    <td className="px-6 py-4">
      <button
        onClick={() => onToggle(city._id, city.isActive)}
        disabled={isToggling}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 ${
          city.isActive 
            ? 'bg-gradient-to-r from-green-500 to-green-600 focus:ring-green-500' 
            : 'bg-gray-300 focus:ring-gray-400'
        } ${isToggling ? 'opacity-50 cursor-not-allowed' : ''}`}
        title={city.isActive ? 'تعطيل المدينة' : 'تفعيل المدينة'}
      >
        {isToggling ? (
          <ArrowPathIcon className="w-3 h-3 text-white absolute left-1.5 animate-spin" />
        ) : (
          <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-all duration-300 ${
            city.isActive ? 'translate-x-6' : 'translate-x-1'
          }`} />
        )}
      </button>
    </td>
    <td className="px-6 py-4">
      <div className="flex items-center gap-2">
        <motion.button 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => onEdit(city)}
          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-200"
          title="تعديل"
        >
          <PencilSquareIcon className="w-4.5 h-4.5" />
        </motion.button>
        <motion.button 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => onDelete(city._id)}
          disabled={isDeleting}
          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200 disabled:opacity-50"
          title="حذف"
        >
          {isDeleting ? (
            <ArrowPathIcon className="w-4.5 h-4.5 animate-spin" />
          ) : (
            <TrashIcon className="w-4.5 h-4.5" />
          )}
        </motion.button>
      </div>
    </td>
  </motion.tr>
);

export default function AdminCitiesPage() {
  const [cities, setCities] = useState<City[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCity, setEditingCity] = useState<City | null>(null);
  const [formData, setFormData] = useState({ 
    name: '', 
    nameAr: '', 
    region: '', 
    isActive: true 
  });

  // ✅ إحصائيات سريعة
  const stats = useMemo(() => {
    const activeCities = cities.filter(c => c.isActive).length;
    const totalProperties = cities.reduce((sum, c) => sum + (c.propertyCount || 0), 0);
    const avgPrice = cities.reduce((sum, c) => sum + (c.averagePrice || 0), 0) / (cities.length || 1);
    return { activeCities, totalProperties, avgPrice: Math.round(avgPrice) };
  }, [cities]);

  // ✅ الحصول على المناطق الفريدة للفلترة
  const uniqueRegions = useMemo(() => {
    const regions = new Set(cities.map(c => c.region).filter(Boolean));
    return ['all', ...Array.from(regions)];
  }, [cities]);

  // ✅ تصفية المدن
  const filteredCities = useMemo(() => {
    let filtered = cities;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(c => 
        c.name.toLowerCase().includes(query) || 
        c.nameAr?.toLowerCase().includes(query)
      );
    }
    if (selectedRegion !== 'all') {
      filtered = filtered.filter(c => c.region === selectedRegion);
    }
    return filtered;
  }, [cities, searchQuery, selectedRegion]);

  const fetchCities = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/admin/cities', {
        params: {
          page: currentPage,
          limit: 20,
          search: searchQuery || undefined
        }
      });
      
      if (response.data.success) {
        setCities(response.data.data || []);
        setTotalPages(response.data.pagination?.totalPages || 1);
        setTotalResults(response.data.total || 0);
      }
    } catch (error: any) {
      console.error('Failed to fetch cities:', error);
      toast.error(error.response?.data?.message || 'فشل تحميل المدن');
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, searchQuery]);

  useEffect(() => {
    fetchCities();
  }, [fetchCities]);

  const handleOpenModal = (city?: City) => {
    if (city) {
      setEditingCity(city);
      setFormData({ 
        name: city.name, 
        nameAr: city.nameAr || city.name, 
        region: city.region || '', 
        isActive: city.isActive 
      });
    } else {
      setEditingCity(null);
      setFormData({ name: '', nameAr: '', region: '', isActive: true });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingCity(null);
    setFormData({ name: '', nameAr: '', region: '', isActive: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.nameAr) {
      toast.error('يرجى تعبئة اسم المدينة');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingCity) {
        const response = await api.put(`/admin/cities/${editingCity._id}`, formData);
        if (response.data.success) {
          setCities(cities.map(c => c._id === editingCity._id ? response.data.data : c));
          toast.success('تم تحديث بيانات المدينة بنجاح');
        }
      } else {
        const response = await api.post('/admin/cities', formData);
        if (response.data.success) {
          setCities([response.data.data, ...cities]);
          toast.success('تمت إضافة المدينة بنجاح');
        }
      }
      handleCloseModal();
    } catch (error: any) {
      console.error('Save city failed:', error);
      toast.error(error.response?.data?.message || 'فشل حفظ المدينة');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('⚠️ هل أنت متأكد من حذف هذه المدينة؟\n\nلا يمكن التراجع عن هذا الإجراء.')) return;
    
    setDeletingId(id);
    try {
      await api.delete(`/admin/cities/${id}`);
      setCities(cities.filter(c => c._id !== id));
      toast.success('تم حذف المدينة بنجاح');
    } catch (error: any) {
      console.error('Delete city failed:', error);
      toast.error(error.response?.data?.message || 'فشل حذف المدينة');
    } finally {
      setDeletingId(null);
    }
  };

  const toggleStatus = async (id: string, currentStatus: boolean) => {
    setTogglingId(id);
    try {
      // ✅ استخدام endpoint التحديث
      const cityToUpdate = cities.find(c => c._id === id);
      if (!cityToUpdate) return;
      
      const response = await api.put(`/admin/cities/${id}`, {
        ...cityToUpdate,
        isActive: !currentStatus
      });
      
      if (response.data.success) {
        setCities(cities.map(c => c._id === id ? { ...c, isActive: !currentStatus } : c));
        toast.success(currentStatus ? 'تم تعطيل المدينة' : 'تم تفعيل المدينة');
      }
    } catch (error: any) {
      console.error('Toggle status failed:', error);
      toast.error(error.response?.data?.message || 'فشل تحديث الحالة');
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Header with Animation */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8"
        >
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent flex items-center gap-2">
              <MapPinIcon className="w-8 h-8 text-blue-600" />
              إدارة المدن والمناطق
            </h1>
            <p className="text-gray-500 mt-1">إضافة وتعديل المدن المتاحة في المنصة</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleOpenModal()}
            className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-xl font-bold hover:from-blue-700 hover:to-blue-800 transition-all duration-200 flex items-center gap-2 shadow-md hover:shadow-lg"
          >
            <PlusIcon className="w-5 h-5" />
            إضافة مدينة جديدة
          </motion.button>
        </motion.div>

        {/* Stats Cards */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6"
        >
          <StatCard 
            icon={MapPinIcon} 
            title="المدن النشطة" 
            value={`${stats.activeCities} / ${cities.length}`}
            color="from-blue-500 to-blue-600"
          />
          <StatCard 
            icon={BuildingOfficeIcon} 
            title="إجمالي العقارات" 
            value={stats.totalProperties.toLocaleString()}
            color="from-emerald-500 to-emerald-600"
          />
          <StatCard 
            icon={ChartBarIcon} 
            title="متوسط السعر" 
            value={`${stats.avgPrice.toLocaleString()} ل.س`}
            color="from-amber-500 to-amber-600"
          />
        </motion.div>

        {/* Search & Filters */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-6"
        >
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="ابحث عن مدينة..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                className="w-full pr-10 pl-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
              />
            </div>
            
            <div className="flex items-center gap-3">
              <select
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
              >
                <option value="all">جميع المناطق</option>
                {uniqueRegions.filter(r => r !== 'all').map(region => (
                  <option key={region} value={region}>{region}</option>
                ))}
              </select>
              
              <div className="text-sm text-gray-500 bg-gray-50 px-4 py-2 rounded-xl">
                إجمالي المدن: <span className="font-bold text-gray-900">{totalResults}</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Table */}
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
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">المدينة</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">المنطقة</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">عدد العقارات</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">متوسط السعر</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">الحالة</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12">
                      <TableSkeleton />
                    </td>
                  </tr>
                ) : filteredCities.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center justify-center">
                        <NoSymbolIcon className="w-16 h-16 text-gray-300 mb-4" />
                        <p className="text-gray-500 font-medium">لا توجد مدن مطابقة للبحث</p>
                        <p className="text-gray-400 text-sm mt-1">جرب تغيير كلمات البحث أو إضافة مدينة جديدة</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <AnimatePresence mode="wait">
                    {filteredCities.map((city) => (
                      <CityRow
                        key={city._id}
                        city={city}
                        onEdit={handleOpenModal}
                        onDelete={handleDelete}
                        onToggle={toggleStatus}
                        isDeleting={deletingId === city._id}
                        isToggling={togglingId === city._id}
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
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-1"
                >
                  <ChevronRightIcon className="w-4 h-4" />
                  السابق
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-1"
                >
                  التالي
                  <ChevronLeftIcon className="w-4 h-4" />
                </motion.button>
              </div>
            </div>
          )}
        </motion.div>

        {/* Modal */}
        <AnimatePresence>
          {isModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
              >
                <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
                  <h2 className="text-xl font-bold text-gray-900">
                    {editingCity ? 'تعديل مدينة' : 'إضافة مدينة جديدة'}
                  </h2>
                  <motion.button 
                    whileHover={{ scale: 1.05, rotate: 90 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleCloseModal} 
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <XMarkIcon className="w-6 h-6" />
                  </motion.button>
                </div>
                
                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      اسم المدينة (بالإنجليزية) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                      placeholder="مثال: Damascus"
                      dir="ltr"
                      required
                      disabled={isSubmitting}
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      اسم المدينة (بالعربية) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.nameAr}
                      onChange={(e) => setFormData({ ...formData, nameAr: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                      placeholder="مثال: دمشق"
                      required
                      disabled={isSubmitting}
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">المنطقة</label>
                    <input
                      type="text"
                      value={formData.region}
                      onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                      placeholder="مثال: محافظة دمشق"
                      disabled={isSubmitting}
                    />
                  </div>

                  <div className="flex items-center justify-between pt-3 pb-2">
                    <span className="text-sm font-bold text-gray-700">المدينة مفعلة</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={formData.isActive} 
                        onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                        disabled={isSubmitting}
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-gradient-to-r peer-checked:from-blue-500 peer-checked:to-blue-600"></div>
                    </label>
                  </div>

                  <div className="pt-4 flex gap-3">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white font-bold py-3 px-4 rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-200 disabled:opacity-70 flex items-center justify-center gap-2 shadow-md"
                    >
                      {isSubmitting ? (
                        <>
                          <ArrowPathIcon className="w-5 h-5 animate-spin" />
                          جاري الحفظ...
                        </>
                      ) : (
                        editingCity ? 'حفظ التعديلات' : 'إضافة المدينة'
                      )}
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={handleCloseModal}
                      disabled={isSubmitting}
                      className="flex-1 bg-gray-100 text-gray-700 font-bold py-3 px-4 rounded-xl hover:bg-gray-200 transition-all duration-200 disabled:opacity-50"
                    >
                      إلغاء
                    </motion.button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}