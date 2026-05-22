import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { 
  TrashIcon, 
  HeartIcon, 
  ArrowPathIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  FunnelIcon,
  XMarkIcon,
  ExclamationTriangleIcon,
  BuildingOfficeIcon,
  CurrencyDollarIcon
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import api from '../services/api';
import PropertyGrid from '../components/properties/PropertyGrid';
import { Property } from '../components/properties/PropertyCard';

// ✅ Skeleton Component
const StatsSkeleton = () => (
  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
    {[1, 2, 3].map((i) => (
      <div key={i} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
        <div className="h-8 bg-gray-200 rounded w-16"></div>
      </div>
    ))}
  </div>
);

// ✅ Sort Options
type SortOption = 'latest' | 'oldest' | 'price_asc' | 'price_desc';
const sortOptions: { value: SortOption; label: string }[] = [
  { value: 'latest', label: 'الأحدث' },
  { value: 'oldest', label: 'الأقدم' },
  { value: 'price_asc', label: 'السعر: من الأقل إلى الأعلى' },
  { value: 'price_desc', label: 'السعر: من الأعلى إلى الأقل' },
];

// ✅ Empty State Component
const EmptyState = () => (
  <motion.div 
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    className="bg-white rounded-3xl shadow-lg border border-gray-100 p-12 flex flex-col items-center max-w-2xl mx-auto"
  >
    <div className="w-28 h-28 bg-gradient-to-br from-red-50 to-red-100 rounded-full flex items-center justify-center mb-6">
      <HeartIcon className="w-14 h-14 text-red-300" />
    </div>
    <h2 className="text-2xl font-bold text-gray-900 mb-3">قائمة المفضلة فارغة</h2>
    <p className="text-gray-500 mb-8 max-w-md text-center">
      لم تقم بإضافة أي عقارات إلى قائمتك المفضلة بعد. تصفح العقارات المتاحة واحفظ ما يعجبك للعودة إليه لاحقاً.
    </p>
    <Link 
      to="/properties" 
      className="px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white font-bold rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all shadow-md hover:shadow-lg"
    >
      استكشف العقارات
    </Link>
  </motion.div>
);

// ✅ Clear All Confirmation Modal
const ClearAllModal = ({ isOpen, onClose, onConfirm, isClearing }: { 
  isOpen: boolean; 
  onClose: () => void; 
  onConfirm: () => void; 
  isClearing: boolean;
}) => {
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
      >
        <div className="p-6 text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <ExclamationTriangleIcon className="w-8 h-8 text-red-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">إزالة جميع المفضلة</h3>
          <p className="text-gray-500 mb-4">
            هل أنت متأكد من إزالة جميع العقارات من قائمتك المفضلة؟
          </p>
          <p className="text-xs text-red-500 mb-6">⚠️ لا يمكن التراجع عن هذا الإجراء</p>
          
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 py-3 border border-gray-200 text-gray-700 rounded-xl font-bold hover:bg-gray-50 transition-colors"
            >
              إلغاء
            </button>
            <button
              onClick={onConfirm}
              disabled={isClearing}
              className="flex-1 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors disabled:opacity-70 flex items-center justify-center gap-2"
            >
              {isClearing ? (
                <>
                  <ArrowPathIcon className="w-5 h-5 animate-spin" />
                  جاري الإزالة...
                </>
              ) : (
                'نعم، إزالة الكل'
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default function FavoritesPage() {
  const [favorites, setFavorites] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isClearing, setIsClearing] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [showClearModal, setShowClearModal] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('latest');
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // ✅ ترتيب العقارات
  const sortedFavorites = useMemo(() => {
    const sorted = [...favorites];
    switch (sortBy) {
      case 'latest':
        return sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      case 'oldest':
        return sorted.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      case 'price_asc':
        return sorted.sort((a, b) => a.price - b.price);
      case 'price_desc':
        return sorted.sort((a, b) => b.price - a.price);
      default:
        return sorted;
    }
  }, [favorites, sortBy]);

  // ✅ إحصائيات سريعة
  const stats = useMemo(() => {
    const total = favorites.length;
    const forSale = favorites.filter(p => p.type === 'sale').length;
    const forRent = favorites.filter(p => p.type === 'rent').length;
    const avgPrice = favorites.length > 0 
      ? Math.round(favorites.reduce((sum, p) => sum + p.price, 0) / favorites.length)
      : 0;
    return { total, forSale, forRent, avgPrice };
  }, [favorites]);

  const fetchFavorites = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/properties/favorites/list');
      
      if (response.data.success) {
        setFavorites(response.data.data || []);
      } else {
        setFavorites([]);
      }
    } catch (error: any) {
      console.error('Failed to fetch favorites:', error);
      toast.error(error.response?.data?.message || 'فشل تحميل المفضلة');
      setFavorites([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  // ✅ حذف عقار من المفضلة
  const handleRemoveFavorite = async (propertyId: string) => {
    setRemovingId(propertyId);
    try {
      await api.delete(`/properties/${propertyId}/favorite`);
      setFavorites(prev => prev.filter(p => p._id !== propertyId));
      toast.success('تمت الإزالة من المفضلة');
    } catch (error: any) {
      console.error('Failed to remove favorite:', error);
      toast.error(error.response?.data?.message || 'فشل إزالة العقار من المفضلة');
    } finally {
      setRemovingId(null);
    }
  };

  // ✅ حذف كل المفضلة (باستخدام endpoint واحد)
  const handleClearAll = async () => {
    setIsClearing(true);
    setShowClearModal(false);
    try {
      // ✅ استخدام endpoint مخصص لمسح الكل
      await api.delete('/favorites/clear-all');
      setFavorites([]);
      toast.success('تم إزالة جميع العقارات من المفضلة');
    } catch (error: any) {
      console.error('Failed to clear favorites:', error);
      
      // Fallback: حذف كل عقار على حدة
      try {
        const promises = favorites.map(property => 
          api.delete(`/properties/${property._id}/favorite`)
        );
        await Promise.all(promises);
        setFavorites([]);
        toast.success('تم إزالة جميع العقارات من المفضلة');
      } catch (fallbackError) {
        toast.error(error.response?.data?.message || 'فشل إزالة المفضلة');
      }
    } finally {
      setIsClearing(false);
    }
  };

  // ✅ حالة التحميل
  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-48 mb-2"></div>
            <div className="h-5 bg-gray-200 rounded w-64"></div>
          </div>
          <div className="h-10 bg-gray-200 rounded-xl w-32"></div>
        </div>
        <StatsSkeleton />
        <PropertyGrid properties={[]} loading={true} />
      </div>
    );
  }

  // ✅ حالة عدم وجود عقارات
  if (favorites.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <EmptyState />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white" dir="rtl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8"
        >
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                العقارات المفضلة
              </h1>
              <span className="px-3 py-1 bg-rose-100 text-rose-600 text-sm font-bold rounded-full">
                {favorites.length} عقار
              </span>
            </div>
            <p className="text-gray-500 mt-1">
              عقاراتك المحفوظة للعودة إليها لاحقاً
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Sort Button */}
            <div className="relative">
              <button
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-600 hover:text-blue-600 hover:border-blue-200 transition-all"
              >
                <FunnelIcon className="w-5 h-5" />
                <span className="text-sm font-medium">ترتيب</span>
              </button>
              
              <AnimatePresence>
                {isFilterOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute left-0 top-full mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-100 z-10 overflow-hidden"
                  >
                    {sortOptions.map(option => (
                      <button
                        key={option.value}
                        onClick={() => {
                          setSortBy(option.value);
                          setIsFilterOpen(false);
                        }}
                        className={`w-full text-right px-4 py-2.5 text-sm transition-colors ${
                          sortBy === option.value
                            ? 'bg-blue-50 text-blue-600 font-bold'
                            : 'text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            
            <button
              onClick={() => setShowClearModal(true)}
              disabled={isClearing || favorites.length === 0}
              className="flex items-center justify-center gap-2 px-5 py-2.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isClearing ? (
                <>
                  <ArrowPathIcon className="w-5 h-5 animate-spin" />
                  جاري الإزالة...
                </>
              ) : (
                <>
                  <TrashIcon className="w-5 h-5" />
                  إزالة الكل
                </>
              )}
            </button>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
        >
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">إجمالي المفضلة</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
              </div>
              <div className="w-12 h-12 bg-rose-50 rounded-full flex items-center justify-center">
                <HeartSolidIcon className="w-6 h-6 text-rose-500" />
              </div>
            </div>
          </div>
          
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">للبيع</p>
                <p className="text-2xl font-bold text-blue-600">{stats.forSale}</p>
              </div>
              <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center">
                <BuildingOfficeIcon className="w-6 h-6 text-blue-500" />
              </div>
            </div>
          </div>
          
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">للإيجار</p>
                <p className="text-2xl font-bold text-green-600">{stats.forRent}</p>
              </div>
              <div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center">
                <BuildingOfficeIcon className="w-6 h-6 text-green-500" />
              </div>
            </div>
          </div>
          
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">متوسط السعر</p>
                <p className="text-2xl font-bold text-amber-600">{stats.avgPrice.toLocaleString()}</p>
              </div>
              <div className="w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center">
                <CurrencyDollarIcon className="w-6 h-6 text-amber-500" />
              </div>
            </div>
          </div>
        </motion.div>

        {/* قائمة العقارات */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <PropertyGrid 
            properties={sortedFavorites} 
            loading={false} 
            emptyMessage="لا توجد عقارات في المفضلة"
          />
        </motion.div>

        {/* Clear All Confirmation Modal */}
        <ClearAllModal 
          isOpen={showClearModal}
          onClose={() => setShowClearModal(false)}
          onConfirm={handleClearAll}
          isClearing={isClearing}
        />

      </div>
    </div>
  );
}