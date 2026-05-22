import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { 
  AdjustmentsHorizontalIcon, 
  XMarkIcon, 
  MagnifyingGlassIcon,
  ChevronDownIcon,
  MapIcon,
  ListBulletIcon,
  FunnelIcon,
  ArrowPathIcon,
  NoSymbolIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../services/api';
import PropertyGrid from '../components/properties/PropertyGrid';
import PropertyMap from '../components/properties/PropertyMap';
import { Property } from '../components/properties/PropertyCard';

// ✅ واجهات البيانات
interface FilterOptions {
  cities: string[];
  features: string[];
  priceRange?: { min: number; max: number };
  areaRange?: { min: number; max: number };
}

interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

// ✅ إحداثيات المدن السورية
const cityCoordinates: Record<string, [number, number]> = {
  'دمشق': [33.5138, 36.2765],
  'حلب': [36.2021, 37.1343],
  'حمص': [34.7324, 36.7137],
  'اللاذقية': [35.5133, 35.7867],
  'طرطوس': [34.8890, 35.8866],
  'حماة': [35.1318, 36.7578],
  'دير الزور': [35.3357, 40.1408],
  'الرقة': [35.9522, 39.0179],
  'الحسكة': [36.4838, 40.7435],
  'درعا': [32.6208, 36.1021],
  'السويداء': [32.7078, 36.5695],
  'القنيطرة': [33.1259, 35.8236],
  'إدلب': [35.9322, 36.6301],
};

// ✅ Skeleton Components
const GridSkeleton = () => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
    {[1, 2, 3, 4, 5, 6].map((i) => (
      <div key={i} className="h-80 bg-gray-100 rounded-2xl animate-pulse"></div>
    ))}
  </div>
);

const MapSkeleton = () => (
  <div className="w-full h-[500px] bg-gray-100 rounded-2xl animate-pulse flex items-center justify-center">
    <div className="text-center">
      <ArrowPathIcon className="w-8 h-8 text-gray-400 animate-spin mx-auto mb-2" />
      <p className="text-gray-500 text-sm">جاري تحميل الخريطة...</p>
    </div>
  </div>
);

// ✅ Filters Sidebar Component (منفصل)
const FiltersSidebar = ({ 
  filters, 
  filterOptions, 
  onFilterChange, 
  onFeatureToggle, 
  onClearFilters,
  onApplyFilters,
  searchInputRef,
  minPriceRef,
  maxPriceRef,
  minAreaRef,
  maxAreaRef
}: { 
  filters: any;
  filterOptions: FilterOptions;
  onFilterChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onFeatureToggle: (feature: string) => void;
  onClearFilters: () => void;
  onApplyFilters: () => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;  
  minPriceRef: React.RefObject<HTMLInputElement | null>;     
  maxPriceRef: React.RefObject<HTMLInputElement | null>;      
  minAreaRef: React.RefObject<HTMLInputElement | null>;       
  maxAreaRef: React.RefObject<HTMLInputElement | null>;       
}) => (
  <div className="space-y-6">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <FunnelIcon className="w-5 h-5 text-blue-600" />
        <h3 className="font-bold text-gray-900">تصفية النتائج</h3>
      </div>
      <button 
        onClick={onClearFilters}
        className="text-sm text-blue-600 hover:text-blue-800 font-medium transition-colors"
      >
        مسح الفلاتر
      </button>
    </div>

    {/* Search */}
    <div>
      <label className="block text-sm font-bold text-gray-900 mb-3">البحث</label>
      <form onSubmit={(e) => { e.preventDefault(); onApplyFilters(); }}>
        <div className="relative">
          <input
            type="text"
            ref={searchInputRef}
            defaultValue={filters.q}
            placeholder="ابحث عن عقار..."
            className="w-full pr-4 pl-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-sm"
          />
          <button type="submit" className="absolute left-3 top-1/2 -translate-y-1/2">
            <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 hover:text-blue-500 transition-colors" />
          </button>
        </div>
      </form>
    </div>

    {/* City */}
    <div>
      <label className="block text-sm font-bold text-gray-900 mb-3">المدينة</label>
      <select
        name="city"
        value={filters.city}
        onChange={onFilterChange}
        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-sm"
      >
        <option value="">كل المدن</option>
        {filterOptions.cities.map(city => (
          <option key={city} value={city}>{city}</option>
        ))}
      </select>
    </div>

    {/* Property Type */}
    <div>
      <label className="block text-sm font-bold text-gray-900 mb-3">النوع</label>
      <div className="grid grid-cols-3 gap-2">
        {[
          { value: '', label: 'الكل' },
          { value: 'sale', label: 'للبيع' },
          { value: 'rent', label: 'للإيجار' }
        ].map(option => (
          <button
            key={option.value}
            onClick={() => onFilterChange({ target: { name: 'type', value: option.value } } as any)}
            className={`py-2 text-sm font-medium rounded-xl border transition-all ${
              filters.type === option.value 
                ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white border-blue-600 shadow-sm' 
                : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>

    {/* Price Range */}
    <div>
      <label className="block text-sm font-bold text-gray-900 mb-3">السعر (ل.س)</label>
      <div className="flex items-center gap-2">
        <input
          type="number"
          ref={minPriceRef}
          defaultValue={filters.minPrice}
          placeholder="من"
          className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm"
        />
        <span className="text-gray-400">-</span>
        <input
          type="number"
          ref={maxPriceRef}
          defaultValue={filters.maxPrice}
          placeholder="إلى"
          className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm"
        />
      </div>
    </div>

    {/* Area Range */}
    <div>
      <label className="block text-sm font-bold text-gray-900 mb-3">المساحة (م²)</label>
      <div className="flex items-center gap-2">
        <input
          type="number"
          ref={minAreaRef}
          defaultValue={filters.minArea}
          placeholder="من"
          className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm"
        />
        <span className="text-gray-400">-</span>
        <input
          type="number"
          ref={maxAreaRef}
          defaultValue={filters.maxArea}
          placeholder="إلى"
          className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm"
        />
      </div>
    </div>

    {/* Rooms & Bathrooms */}
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-bold text-gray-900 mb-3">الغرف</label>
        <select
          name="bedrooms"
          value={filters.bedrooms}
          onChange={onFilterChange}
          className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm"
        >
          <option value="">الكل</option>
          {[1, 2, 3, 4, 5, 6].map(n => (
            <option key={n} value={n}>{n}+</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-bold text-gray-900 mb-3">الحمامات</label>
        <select
          name="bathrooms"
          value={filters.bathrooms}
          onChange={onFilterChange}
          className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm"
        >
          <option value="">الكل</option>
          {[1, 2, 3, 4].map(n => (
            <option key={n} value={n}>{n}+</option>
          ))}
        </select>
      </div>
    </div>

    {/* Features */}
    <div>
      <label className="block text-sm font-bold text-gray-900 mb-3">الميزات</label>
      <div className="space-y-2 max-h-48 overflow-y-auto pr-2 scrollbar-thin scrollbar-track-gray-100 scrollbar-thumb-gray-300">
        {filterOptions.features.map(feature => (
          <label key={feature} className="flex items-center gap-3 cursor-pointer group">
            <input
              type="checkbox"
              checked={filters.features.includes(feature)}
              onChange={() => onFeatureToggle(feature)}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm text-gray-600 group-hover:text-gray-900 transition-colors">{feature}</span>
          </label>
        ))}
      </div>
    </div>

    {/* Apply Button */}
    <button
      onClick={onApplyFilters}
      className="w-full py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-bold hover:from-blue-700 hover:to-blue-800 transition-all shadow-md"
    >
      تطبيق الفلاتر
    </button>
  </div>
);

export default function PropertiesPage() {
  const [searchParams] = useSearchParams();
  
  // State
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [mapBounds, setMapBounds] = useState<MapBounds | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({ cities: [], features: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  
  // Filters State
  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    city: searchParams.get('city') || '',
    type: searchParams.get('type') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    minArea: searchParams.get('minArea') || '',
    maxArea: searchParams.get('maxArea') || '',
    bedrooms: searchParams.get('bedrooms') || '',
    bathrooms: searchParams.get('bathrooms') || '',
    features: searchParams.getAll('features') || [] as string[],
  });

  const [sort, setSort] = useState(searchParams.get('sort') || '-createdAt');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);

  // Refs
  const searchInputRef = useRef<HTMLInputElement>(null);
  const minPriceRef = useRef<HTMLInputElement>(null);
  const maxPriceRef = useRef<HTMLInputElement>(null);
  const minAreaRef = useRef<HTMLInputElement>(null);
  const maxAreaRef = useRef<HTMLInputElement>(null);

  // جلب خيارات الفلترة
  useEffect(() => {
    const fetchFilterOptions = async () => {
      try {
        const response = await api.get('/search/filters/options');
        
        if (response.data.success) {
          const data = response.data.data;
          setFilterOptions({
            cities: data.cities?.map((c: any) => c.name) || [],
            features: data.features?.map((f: any) => f.name) || []
          });
        }
      } catch (error) {
        console.error('Failed to fetch filter options:', error);
        setFilterOptions({
          cities: ['دمشق', 'حلب', 'حمص', 'اللاذقية', 'طرطوس', 'حماة', 'دير الزور', 'الرقة', 'الحسكة', 'درعا', 'السويداء', 'القنيطرة', 'إدلب'],
          features: ['شرفة', 'موقف سيارات', 'حديقة', 'مسبح', 'مصعد', 'تكييف', 'تدفئة', 'حراسة', 'غرفة خادمة']
        });
      }
    };
    fetchFilterOptions();
  }, []);

  // جلب العقارات
  const fetchProperties = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      
      if (filters.q) params.append('search', filters.q);
      if (filters.city) params.append('city', filters.city);
      if (filters.type) params.append('type', filters.type);
      if (filters.minPrice) params.append('minPrice', filters.minPrice);
      if (filters.maxPrice) params.append('maxPrice', filters.maxPrice);
      if (filters.minArea) params.append('minArea', filters.minArea);
      if (filters.maxArea) params.append('maxArea', filters.maxArea);
      if (filters.bedrooms) params.append('rooms', filters.bedrooms);
      if (filters.bathrooms) params.append('bathrooms', filters.bathrooms);
      
      filters.features.forEach(feature => params.append('features', feature));
      
      params.append('sort', sort);
      params.append('page', page.toString());
      params.append('limit', viewMode === 'map' ? '100' : '12');

      const response = await api.get(`/properties?${params.toString()}`);
      
      if (response.data.success) {
        setProperties(response.data.data || []);
        setTotalPages(Math.ceil(response.data.total / (viewMode === 'map' ? 100 : 12)) || 1);
        setTotalResults(response.data.total || 0);
      }
    } catch (error) {
      console.error('Failed to fetch properties:', error);
      toast.error('فشل تحميل العقارات');
      setProperties([]);
    } finally {
      setIsLoading(false);
    }
  }, [filters, sort, page, viewMode]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProperties();
    }, 300);
    return () => clearTimeout(timer);
  }, [fetchProperties]);

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
    setPage(1);
  };

  const toggleFeature = (feature: string) => {
    setFilters(prev => ({
      ...prev,
      features: prev.features.includes(feature)
        ? prev.features.filter(f => f !== feature)
        : [...prev.features, feature]
    }));
    setPage(1);
  };

  const applyAllFilters = () => {
    setFilters(prev => ({
      ...prev,
      q: searchInputRef.current?.value || '',
      minPrice: minPriceRef.current?.value || '',
      maxPrice: maxPriceRef.current?.value || '',
      minArea: minAreaRef.current?.value || '',
      maxArea: maxAreaRef.current?.value || ''
    }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters({
      q: '',
      city: '',
      type: '',
      minPrice: '',
      maxPrice: '',
      minArea: '',
      maxArea: '',
      bedrooms: '',
      bathrooms: '',
      features: [],
    });
    if (searchInputRef.current) searchInputRef.current.value = '';
    if (minPriceRef.current) minPriceRef.current.value = '';
    if (maxPriceRef.current) maxPriceRef.current.value = '';
    if (minAreaRef.current) minAreaRef.current.value = '';
    if (maxAreaRef.current) maxAreaRef.current.value = '';
    setPage(1);
  };

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.city) count++;
    if (filters.type) count++;
    if (filters.minPrice || filters.maxPrice) count++;
    if (filters.minArea || filters.maxArea) count++;
    if (filters.bedrooms) count++;
    if (filters.bathrooms) count++;
    if (filters.features.length) count += filters.features.length;
    return count;
  }, [filters]);

  const getCenterCoordinates = () => {
    if (filters.city && cityCoordinates[filters.city]) {
      return cityCoordinates[filters.city];
    }
    return [34.8, 38.9] as [number, number];
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white py-8" dir="rtl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Mobile Header */}
        <div className="lg:hidden flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
            العقارات
          </h1>
          <button
            onClick={() => setIsMobileFiltersOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl shadow-sm text-sm font-bold text-gray-700 hover:border-blue-300 transition-all"
          >
            <AdjustmentsHorizontalIcon className="w-5 h-5" />
            الفلاتر
            {activeFiltersCount > 0 && (
              <span className="w-5 h-5 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-xs rounded-full flex items-center justify-center">
                {activeFiltersCount}
              </span>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Desktop Filters */}
          <div className="hidden lg:block lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 sticky top-24">
              <FiltersSidebar
                filters={filters}
                filterOptions={filterOptions}
                onFilterChange={handleFilterChange}
                onFeatureToggle={toggleFeature}
                onClearFilters={clearFilters}
                onApplyFilters={applyAllFilters}
                searchInputRef={searchInputRef}
                minPriceRef={minPriceRef}
                maxPriceRef={maxPriceRef}
                minAreaRef={minAreaRef}
                maxAreaRef={maxAreaRef}
              />
            </div>
          </div>

          {/* Properties Content */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* Top Bar */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-gray-600 text-sm font-medium">
                عرض <span className="font-bold text-gray-900">{totalResults.toLocaleString()}</span> عقار
                {activeFiltersCount > 0 && (
                  <span className="mr-2 text-blue-600">({activeFiltersCount} فلتر نشط)</span>
                )}
              </div>
              
              <div className="flex items-center gap-4">
                {/* View Mode Toggle */}
                <div className="flex items-center bg-gray-100 p-1 rounded-xl">
                  <button
                    onClick={() => setViewMode('list')}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-bold transition-all ${
                      viewMode === 'list' 
                        ? 'bg-white text-blue-600 shadow-sm' 
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <ListBulletIcon className="w-4 h-4" />
                    <span className="hidden sm:inline">قائمة</span>
                  </button>
                  <button
                    onClick={() => setViewMode('map')}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-bold transition-all ${
                      viewMode === 'map' 
                        ? 'bg-white text-blue-600 shadow-sm' 
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <MapIcon className="w-4 h-4" />
                    <span className="hidden sm:inline">خريطة</span>
                  </button>
                </div>

                {/* Sort */}
                <div className="flex items-center gap-2">
                  <label className="text-sm font-bold text-gray-700 whitespace-nowrap hidden sm:block">ترتيب:</label>
                  <div className="relative">
                    <select
                      value={sort}
                      onChange={(e) => { setSort(e.target.value); setPage(1); }}
                      className="w-full sm:w-44 pr-8 pl-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm appearance-none cursor-pointer"
                    >
                      <option value="-createdAt">✨ الأحدث</option>
                      <option value="price">💰 السعر: تصاعدي</option>
                      <option value="-price">💰 السعر: تنازلي</option>
                      <option value="-views">👁️ الأكثر مشاهدة</option>
                    </select>
                    <ChevronDownIcon className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>

            {/* Properties Grid / Map */}
            <div className="min-h-[500px]">
              {isLoading ? (
                viewMode === 'map' ? <MapSkeleton /> : <GridSkeleton />
              ) : properties.length === 0 ? (
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-12 text-center">
                  <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <NoSymbolIcon className="w-10 h-10 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">لا توجد عقارات</h3>
                  <p className="text-gray-500 max-w-md mx-auto">
                    لا توجد عقارات تطابق معايير البحث الحالية. جرب تغيير الفلاتر أو البحث عن معايير أخرى.
                  </p>
                  {(activeFiltersCount > 0 || filters.q) && (
                    <button
                      onClick={clearFilters}
                      className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
                    >
                      إعادة ضبط الفلاتر ←
                    </button>
                  )}
                </div>
              ) : viewMode === 'map' ? (
                <PropertyMap 
                  properties={properties} 
                  onBoundsChange={setMapBounds}
                  center={getCenterCoordinates()}
                  zoom={filters.city ? 12 : 6}
                />
              ) : (
                <PropertyGrid properties={properties} loading={false} />
              )}
            </div>

            {/* Pagination (only for list view) */}
            {!isLoading && totalPages > 1 && viewMode === 'list' && (
              <div className="flex items-center justify-center gap-2 pt-4">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 border border-gray-200 rounded-xl text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  السابق
                </button>
                
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(totalPages, 5) }).map((_, i) => {
                    let pageNum: number;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (page <= 3) {
                      pageNum = i + 1;
                    } else if (page >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = page - 2 + i;
                    }
                    
                    return (
                      <button
                        key={i}
                        onClick={() => setPage(pageNum)}
                        className={`w-10 h-10 rounded-xl text-sm font-bold transition-all ${
                          page === pageNum 
                            ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-md' 
                            : 'text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 border border-gray-200 rounded-xl text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  التالي
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Filters Modal */}
        <AnimatePresence>
          {isMobileFiltersOpen && (
            <div className="fixed inset-0 z-50 lg:hidden">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                onClick={() => setIsMobileFiltersOpen(false)}
              />
              
              <motion.div 
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'tween', duration: 0.3 }}
                className="absolute left-0 top-0 h-full w-full max-w-sm bg-white shadow-2xl flex flex-col"
              >
                <div className="flex items-center justify-between p-6 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
                  <div className="flex items-center gap-2">
                    <FunnelIcon className="w-5 h-5 text-blue-600" />
                    <h2 className="text-lg font-bold text-gray-900">تصفية النتائج</h2>
                  </div>
                  <button 
                    onClick={() => setIsMobileFiltersOpen(false)}
                    className="p-2 text-gray-400 hover:text-gray-600 rounded-full transition-colors"
                  >
                    <XMarkIcon className="w-6 h-6" />
                  </button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
                  <FiltersSidebar
                    filters={filters}
                    filterOptions={filterOptions}
                    onFilterChange={handleFilterChange}
                    onFeatureToggle={toggleFeature}
                    onClearFilters={clearFilters}
                    onApplyFilters={applyAllFilters}
                    searchInputRef={searchInputRef}
                    minPriceRef={minPriceRef}
                    maxPriceRef={maxPriceRef}
                    minAreaRef={minAreaRef}
                    maxAreaRef={maxAreaRef}
                  />
                </div>
                
                <div className="p-6 border-t border-gray-100 bg-gray-50">
                  <button
                    onClick={() => setIsMobileFiltersOpen(false)}
                    className="w-full py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-bold hover:from-blue-700 hover:to-blue-800 transition-all shadow-md"
                  >
                    عرض النتائج ({totalResults})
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