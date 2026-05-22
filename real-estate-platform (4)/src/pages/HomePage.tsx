import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import { 
  MagnifyingGlassIcon, 
  MapPinIcon, 
  HomeModernIcon, 
  BuildingOfficeIcon,
  UserGroupIcon,
  MapIcon,
  ArrowPathIcon,
  StarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  SparklesIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolidIcon } from '@heroicons/react/24/solid';
import toast from 'react-hot-toast';
import PropertyGrid from '../components/properties/PropertyGrid';
import { Property } from '../components/properties/PropertyCard';
import api from '../services/api';

// ✅ واجهات البيانات
interface City {
  _id: string;
  name: string;
  nameAr?: string;
  image?: string;
  thumbnail?: string;
  propertyCount: number;
  averagePrice?: number;
}

interface Stats {
  properties: number;
  users: number;
  cities: number;
  featuredProperties?: number;
}

// ✅ Animation variants
const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, type: 'tween' as const } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.15 }
  }
};

const statCardVariants = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.4, type: 'spring' as const } }
};

// ✅ Skeleton Components
const HeroSkeleton = () => (
  <div className="relative bg-gray-800 pt-24 pb-32 lg:pt-36 lg:pb-40 animate-pulse">
    <div className="absolute inset-0 bg-gray-700"></div>
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
      <div className="h-12 bg-gray-600 rounded-lg w-3/4 mx-auto mb-6"></div>
      <div className="h-6 bg-gray-600 rounded-lg w-1/2 mx-auto mb-10"></div>
      <div className="max-w-4xl mx-auto bg-gray-800 p-3 rounded-2xl">
        <div className="h-12 bg-gray-700 rounded-xl"></div>
      </div>
    </div>
  </div>
);

const PropertySkeleton = () => (
  <div className="h-80 bg-gray-100 rounded-2xl animate-pulse"></div>
);

const CitySkeleton = () => (
  <div className="h-64 bg-gray-200 rounded-2xl animate-pulse"></div>
);

// ✅ Search Type Button Component
const SearchTypeButton = ({ type, label, isActive, onClick }: { 
  type: string; 
  label: string; 
  isActive: boolean; 
  onClick: () => void;
}) => (
  <button 
    onClick={onClick}
    className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-bold transition-all duration-200 ${
      isActive 
        ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md' 
        : 'bg-white text-gray-600 hover:bg-gray-50 hover:text-gray-900 border border-gray-200'
    }`}
  >
    {label}
  </button>
);

// ✅ Stat Card Component
const StatCard = ({ title, value, icon: Icon, color, delay }: {
  title: string;
  value: number;
  icon: any;
  color: string;
  delay: number;
}) => {
  const colors = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    amber: 'from-amber-500 to-amber-600'
  };
  
  return (
    <motion.div
      variants={statCardVariants}
      initial="hidden"
      animate="visible"
      transition={{ delay }}
      whileHover={{ y: -4 }}
      className={`bg-gradient-to-br ${colors[color as keyof typeof colors]} rounded-2xl p-6 shadow-lg`}
    >
      <div className="flex items-center gap-4">
        <div className="p-3 bg-white/20 rounded-xl">
          <Icon className="w-8 h-8 text-white" />
        </div>
        <div>
          <p className="text-white/80 text-sm font-medium">{title}</p>
          <p className="text-white text-3xl font-bold">{value.toLocaleString()}+</p>
        </div>
      </div>
    </motion.div>
  );
};

// ✅ City Card Component
const CityCard = ({ city, index }: { city: City; index: number }) => {
  const [imageError, setImageError] = useState(false);
  
  const getCityImage = () => {
    if (imageError) {
      return `https://picsum.photos/seed/${city.name || city.nameAr || 'city'}/600/400`;
    }
    if (city.image || city.thumbnail) {
      const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5001').replace('/api/v1', '');
      const imgPath = city.image || city.thumbnail || '';
      if (imgPath.startsWith('http')) return imgPath;
      if (imgPath.startsWith('uploads/') || imgPath.startsWith('/uploads/')) {
        return `${baseUrl}/${imgPath.replace(/^\//, '')}`;
      }
      return `${baseUrl}/uploads/cities/${imgPath}`;
    }
    return `https://picsum.photos/seed/${city.name || city.nameAr || 'city'}/600/400`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ y: -5 }}
      className="group"
    >
      <Link 
        to={`/properties?city=${encodeURIComponent(city.name)}`}
        className="relative block h-64 rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300"
      >
        <img 
          src={getCityImage()}
          alt={city.nameAr || city.name}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          onError={() => setImageError(true)}
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/40 to-transparent opacity-80 group-hover:opacity-90 transition-opacity"></div>
        <div className="absolute bottom-0 left-0 right-0 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPinIcon className="w-5 h-5 text-blue-400" />
              <h3 className="text-xl font-bold text-white">{city.nameAr || city.name}</h3>
            </div>
            <div className="flex flex-col items-end">
              <span className="bg-white/20 backdrop-blur-md text-white text-xs font-bold px-3 py-1 rounded-full">
                {city.propertyCount || 0} عقار
              </span>
              {city.averagePrice && city.averagePrice > 0 && (
                <span className="text-xs text-gray-300 mt-1">
                  متوسط {city.averagePrice.toLocaleString()} ل.س
                </span>
              )}
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
};

export default function HomePage() {
  const navigate = useNavigate();
  
  // State
  const [latestProperties, setLatestProperties] = useState<Property[]>([]);
  const [featuredCities, setFeaturedCities] = useState<City[]>([]);
  const [stats, setStats] = useState<Stats>({ properties: 0, users: 0, cities: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);

  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState<'all' | 'sale' | 'rent'>('all');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  // Fetch Home Data
  const fetchHomeData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [propsRes, citiesRes, statsRes] = await Promise.all([
        api.get('/properties?status=published&limit=6&sort=-createdAt'),
        api.get('/cities?limit=9&sort=-propertyCount'),
        api.get('/properties/stats/public')
      ]);
      
      if (propsRes.data.success) {
        setLatestProperties(propsRes.data.data || []);
      }
      
      if (citiesRes.data.success) {
        setFeaturedCities(citiesRes.data.data || []);
      }
      
      if (statsRes.data.success) {
        setStats({
          properties: statsRes.data.data?.properties || 0,
          users: statsRes.data.data?.users || 0,
          cities: statsRes.data.data?.cities || 0
        });
      }
    } catch (error: any) {
      console.error('Failed to fetch home data:', error);
      toast.error('فشل تحميل البيانات');
      setStats({ properties: 0, users: 0, cities: 0 });
      setLatestProperties([]);
      setFeaturedCities([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHomeData();
  }, [fetchHomeData]);

  // AutoComplete Logic
// AutoComplete Logic - النسخة المصححة
useEffect(() => {
  const fetchSuggestions = async () => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setSuggestions([]);
      return;
    }

    setIsSearching(true);
    try {
      const response = await api.get(`/properties?search=${encodeURIComponent(searchQuery)}&limit=5`);
      
      if (response.data.success) {
        const properties = response.data.data || [];
        const uniqueSuggestions = new Set<string>();
        
        // ✅ تصحيح: استخدام location.city و location.area
        properties.forEach((p: Property) => {
          if (p.title) uniqueSuggestions.add(p.title);
          if (p.location?.city) uniqueSuggestions.add(p.location.city);
          if (p.location?.area) uniqueSuggestions.add(p.location.area);
          if (p.location?.city && p.location?.area) {
            uniqueSuggestions.add(`${p.location.city} - ${p.location.area}`);
          }
        });
        
        // إضافة المدن من featuredCities
        featuredCities.forEach(city => {
          if (city.name.includes(searchQuery) || city.nameAr?.includes(searchQuery)) {
            uniqueSuggestions.add(city.nameAr || city.name);
          }
        });
        
        setSuggestions(Array.from(uniqueSuggestions).slice(0, 8));
      }
    } catch (error) {
      // Fallback: استخدام المدن فقط
      const filtered = featuredCities
        .filter(city => city.name.includes(searchQuery) || city.nameAr?.includes(searchQuery))
        .map(city => city.nameAr || city.name);
      setSuggestions(filtered.slice(0, 8));
    } finally {
      setIsSearching(false);
    }
  };

  const timer = setTimeout(fetchSuggestions, 500);
  return () => clearTimeout(timer);
}, [searchQuery, featuredCities]);

  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e?: React.FormEvent, queryOverride?: string) => {
    if (e) e.preventDefault();
    const finalQuery = queryOverride !== undefined ? queryOverride : searchQuery;
    
    const params = new URLSearchParams();
    if (finalQuery) params.append('search', finalQuery);
    if (searchType !== 'all') params.append('type', searchType);
    
    setShowSuggestions(false);
    navigate(`/properties?${params.toString()}`);
  };

  const handleSuggestionClick = (suggestion: string) => {
    setSearchQuery(suggestion);
    handleSearch(undefined, suggestion);
  };

  if (isLoading) {
    return (
      <div className="space-y-16 pb-16">
        <HeroSkeleton />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 -mt-24 relative z-20">
            {[1, 2, 3].map(i => <div key={i} className="h-32 bg-white rounded-2xl animate-pulse shadow-lg"></div>)}
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-8 bg-gray-200 rounded w-48 mb-8"></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(i => <PropertySkeleton key={i} />)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-16 pb-16" dir="rtl">
      
      {/* Hero Section */}
      <section className="relative -mt-8 pt-24 pb-32 lg:pt-36 lg:pb-40 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 to-black/50 z-10"></div>
          <img 
            src="https://images.unsplash.com/photo-1560518883-ce09059eeffa?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80" 
            alt="عقارات سوريا"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.h1 
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white mb-6 drop-shadow-2xl"
          >
            اكتشف عقار أحلامك في سوريا
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-lg md:text-xl text-blue-100 mb-10 max-w-2xl mx-auto drop-shadow-md"
          >
            المنصة الأولى للبحث عن العقارات للبيع والإيجار في سوريا. تصفح آلاف الخيارات الموثوقة بسهولة وأمان.
          </motion.p>

          {/* Search Box */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="max-w-4xl mx-auto bg-white/95 backdrop-blur-sm p-3 rounded-2xl shadow-2xl relative"
            ref={searchRef}
          >
            <div className="flex flex-col md:flex-row gap-3">
              <div className="flex bg-gray-100 p-1 rounded-xl md:w-1/4">
                <SearchTypeButton 
                  type="all" 
                  label="الكل" 
                  isActive={searchType === 'all'} 
                  onClick={() => setSearchType('all')}
                />
                <SearchTypeButton 
                  type="sale" 
                  label="للبيع" 
                  isActive={searchType === 'sale'} 
                  onClick={() => setSearchType('sale')}
                />
                <SearchTypeButton 
                  type="rent" 
                  label="للإيجار" 
                  isActive={searchType === 'rent'} 
                  onClick={() => setSearchType('rent')}
                />
              </div>

              <form onSubmit={handleSearch} className="flex-1 flex gap-2 relative">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                    <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setShowSuggestions(true);
                    }}
                    onFocus={() => setShowSuggestions(true)}
                    className="block w-full pr-12 pl-4 py-3 border-none bg-gray-50 rounded-xl focus:ring-2 focus:ring-blue-500 text-gray-900 placeholder-gray-500 font-medium"
                    placeholder="ابحث عن مدينة، حي، أو نوع عقار..."
                    autoComplete="off"
                  />
                  
                  <AnimatePresence>
                    {showSuggestions && (suggestions.length > 0 || isSearching) && (
                      <motion.div 
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50"
                      >
                        {isSearching ? (
                          <div className="p-4 text-center">
                            <ArrowPathIcon className="w-5 h-5 text-blue-600 animate-spin mx-auto" />
                          </div>
                        ) : (
                          <ul className="max-h-60 overflow-y-auto">
                            {suggestions.map((suggestion, index) => (
                              <li key={index}>
                                <button
                                  type="button"
                                  onClick={() => handleSuggestionClick(suggestion)}
                                  className="w-full text-right px-4 py-3 hover:bg-gray-50 text-gray-700 font-medium border-b border-gray-50 last:border-0 transition-colors flex items-center gap-2"
                                >
                                  <MagnifyingGlassIcon className="w-4 h-4 text-gray-400" />
                                  {suggestion}
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <button 
                  type="submit"
                  className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-8 py-3 rounded-xl font-bold hover:from-blue-700 hover:to-blue-800 transition-all shadow-md flex items-center gap-2"
                >
                  <span className="hidden sm:inline">بحث</span>
                  <MagnifyingGlassIcon className="w-5 h-5" />
                </button>
              </form>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-20 relative z-30">
        <motion.div 
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          <StatCard title="إجمالي العقارات" value={stats.properties} icon={HomeModernIcon} color="blue" delay={0} />
          <StatCard title="المستخدمين النشطين" value={stats.users} icon={UserGroupIcon} color="green" delay={0.1} />
          <StatCard title="المدن المغطاة" value={stats.cities} icon={MapIcon} color="amber" delay={0.2} />
        </motion.div>
      </section>

      {/* Latest Properties Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="flex justify-between items-end mb-8"
        >
          <div>
            <div className="flex items-center gap-2 mb-2">
              <SparklesIcon className="w-6 h-6 text-blue-600" />
              <h2 className="text-2xl md:text-3xl font-bold text-gray-900">أحدث العقارات</h2>
            </div>
            <p className="text-gray-500">تصفح أحدث العقارات التي تم إضافتها للمنصة</p>
          </div>
          <Link to="/properties" className="text-blue-600 font-bold hover:text-blue-800 transition-colors hidden sm:flex items-center gap-1">
            عرض الكل
            <ChevronLeftIcon className="w-4 h-4" />
          </Link>
        </motion.div>
        
        {latestProperties.length === 0 ? (
          <div className="text-center py-12 text-gray-500 bg-white rounded-2xl">
            <p>لا توجد عقارات حالياً</p>
          </div>
        ) : (
          <PropertyGrid properties={latestProperties} variant="default" />
        )}
        
        <div className="mt-8 text-center sm:hidden">
          <Link to="/properties" className="inline-block px-6 py-3 bg-gray-100 text-gray-900 font-bold rounded-xl hover:bg-gray-200 transition-colors">
            عرض جميع العقارات
          </Link>
        </div>
      </section>

      {/* Featured Cities Section */}
      <section className="bg-gradient-to-br from-gray-900 to-gray-800 py-16 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <div className="flex items-center justify-center gap-2 mb-3">
              <StarSolidIcon className="w-6 h-6 text-amber-400" />
              <h2 className="text-2xl md:text-3xl font-bold text-white">المدن المميزة</h2>
            </div>
            <p className="text-gray-400 max-w-2xl mx-auto">
              استكشف العقارات في المدن الرئيسية والنشطة عقارياً في سوريا
            </p>
          </motion.div>

          {featuredCities.length === 0 ? (
            <div className="text-center py-12 text-gray-400 bg-gray-800/50 rounded-2xl">
              <p>لا توجد مدن حالياً</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredCities.map((city, index) => (
                <CityCard key={city._id} city={city} index={index} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-3xl overflow-hidden relative"
        >
          <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
          <div className="relative p-8 md:p-12 lg:p-16 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="text-center md:text-right max-w-2xl">
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">هل لديك عقار تريد بيعه أو تأجيره؟</h2>
              <p className="text-blue-100 text-lg mb-8">
                انضم إلى آلاف الملاك والوكلاء العقاريين الذين يثقون بمنصتنا لعرض عقاراتهم والوصول إلى آلاف المهتمين.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
                <Link 
                  to="/user/properties/create" 
                  className="px-8 py-4 bg-white text-blue-600 font-bold rounded-xl hover:bg-gray-50 transition-all shadow-lg text-center flex items-center justify-center gap-2"
                >
                  <BuildingOfficeIcon className="w-5 h-5" />
                  أضف عقارك الآن مجاناً
                </Link>
                <Link 
                  to="/register" 
                  className="px-8 py-4 bg-blue-700 text-white font-bold rounded-xl hover:bg-blue-800 transition-all border border-blue-500 text-center flex items-center justify-center gap-2"
                >
                  <UserGroupIcon className="w-5 h-5" />
                  إنشاء حساب جديد
                </Link>
              </div>
            </div>
            <div className="hidden lg:block">
              <BuildingOfficeIcon className="w-48 h-48 text-blue-400 opacity-30" />
            </div>
          </div>
        </motion.div>
      </section>

    </div>
  );
}