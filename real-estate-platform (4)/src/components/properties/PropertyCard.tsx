import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { HeartIcon as HeartOutline } from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolid, MapPinIcon } from '@heroicons/react/24/solid';
import { 
  BedIcon, 
  BathIcon, 
  RulerIcon 
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

// ✅ واجهة Property متطابقة مع Backend
export interface Property {
  _id: string;
  title: string;
  description: string;
  price: number;
  type: 'sale' | 'rent';
  location: {
    city: string;
    area: string;
    address?: string;
    coordinates?: [number, number];
  };
  specs: {
    rooms: number;
    bathrooms: number;
    area: number;
    floor?: number;
    totalFloors?: number;
    yearBuilt?: number;
    parking?: boolean;
    furnished?: 'unfurnished' | 'semi-furnished' | 'fully-furnished';
  };
  images: string[];
  thumbnail?: string;
  status: 'draft' | 'published' | 'negotiation' | 'reserved' | 'sold' | 'rented' | 'archived';
  isFeatured?: boolean;
  views: number;
  createdAt: string;
  updatedAt: string;
}

interface PropertyCardProps {
  property: Property;
  onFavoriteToggle?: () => void;
  onPropertyClick?: (propertyId: string) => void; // ✅ إضافة هذا الـ prop
}

// ✅ الحصول على URL الأساسي من متغيرات البيئة
const getBaseUrl = () => {
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
  return apiUrl.replace('/api/v1', '');
};

// ✅ دالة موحدة للحصول على رابط الصورة
const getFullImageUrl = (path: string | undefined) => {
  const defaultImage = 'https://picsum.photos/seed/property/400/300';
  
  if (!path) return defaultImage;
  if (path.startsWith('http')) return path;
  
  const baseUrl = getBaseUrl();
  
  if (path.startsWith('uploads/')) {
    return `${baseUrl}/${path}`;
  }
  if (path.startsWith('/uploads/')) {
    return `${baseUrl}${path}`;
  }
  if (!path.includes('/')) {
    return `${baseUrl}/uploads/properties/${path}`;
  }
  
  return `${baseUrl}/${path}`;
};

// ✅ تنسيق السعر مع دعم الليرة السورية
const formatPrice = (price: number, type: 'sale' | 'rent') => {
  const formatted = new Intl.NumberFormat('ar-SY', {
    style: 'currency',
    currency: 'SYP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
  
  if (type === 'rent') {
    return `${formatted} / شهرياً`;
  }
  return formatted;
};

export default function PropertyCard({ property, onFavoriteToggle, onPropertyClick }: PropertyCardProps) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [isFavorite, setIsFavorite] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [imageError, setImageError] = useState(false);

  // ✅ استخراج البيانات من الـ property بشكل آمن
  const displayImage = !imageError && property.images && property.images.length > 0
    ? getFullImageUrl(property.images[0])
    : property.thumbnail
      ? getFullImageUrl(property.thumbnail)
      : 'https://picsum.photos/seed/property/400/300';

  const city = property.location?.city || 'غير محدد';
  const area = property.location?.area || '';
  const rooms = property.specs?.rooms || 0;
  const bathrooms = property.specs?.bathrooms || 0;
  const propertyArea = property.specs?.area || 0;

  // ✅ التحقق من حالة المفضلة
  useEffect(() => {
    const checkFavoriteStatus = async () => {
      if (!isAuthenticated) return;
      try {
        const response = await api.get(`/properties/favorites/check/${property._id}`);
        setIsFavorite(response.data.isFavorite);
      } catch (error) {
        console.error('Error checking favorite status:', error);
      }
    };
    checkFavoriteStatus();
  }, [property._id, isAuthenticated]);

  // ✅ معالجة النقر على البطاقة
  const handleCardClick = () => {
    if (onPropertyClick) {
      onPropertyClick(property._id);
    } else {
      navigate(`/properties/${property._id}`);
    }
  };

  // ✅ معالجة النقر على زر المفضلة
  const handleFavoriteClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!isAuthenticated) {
      toast.error('يجب تسجيل الدخول لإضافة العقار للمفضلة');
      return;
    }

    setIsLoading(true);
    try {
      if (isFavorite) {
        await api.delete(`/properties/${property._id}/favorite`);
        setIsFavorite(false);
        toast.success('تمت الإزالة من المفضلة');
      } else {
        await api.post(`/properties/${property._id}/favorite`);
        setIsFavorite(true);
        toast.success('تمت الإضافة إلى المفضلة');
      }
      onFavoriteToggle?.();
    } catch (error) {
      toast.error('حدث خطأ، يرجى المحاولة مرة أخرى');
    } finally {
      setIsLoading(false);
    }
  };

  // ✅ معالج خطأ الصورة
  const handleImageError = () => {
    if (!imageError) {
      setImageError(true);
    }
  };

  return (
    <div
      onClick={handleCardClick}
      className="group cursor-pointer rounded-2xl bg-white shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100 flex flex-col h-full transform hover:-translate-y-1"
    >
      {/* قسم الصورة */}
      <div className="relative h-56 overflow-hidden bg-gray-100">
        <img
          src={displayImage}
          alt={property.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
          onError={handleImageError}
        />
        
        {/* الشارات (Badges) */}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <span className={`px-3 py-1 rounded-full text-xs font-bold text-white shadow-md ${
            property.type === 'sale' ? 'bg-blue-600' : 'bg-emerald-600'
          }`}>
            {property.type === 'sale' ? 'للبيع' : 'للإيجار'}
          </span>
          {property.isFeatured && (
            <span className="px-3 py-1 rounded-full text-xs font-bold text-white shadow-md bg-amber-500">
              مميز
            </span>
          )}
          {property.status === 'negotiation' && (
            <span className="px-3 py-1 rounded-full text-xs font-bold text-white shadow-md bg-orange-500">
              قيد التفاوض
            </span>
          )}
        </div>

        {/* زر المفضلة */}
        <button
          onClick={handleFavoriteClick}
          disabled={isLoading}
          className={`absolute top-3 left-3 p-2 rounded-full bg-white/80 hover:bg-white text-gray-500 hover:text-red-500 transition-colors shadow-sm backdrop-blur-sm z-10 ${
            isLoading ? 'opacity-50 cursor-not-allowed' : ''
          }`}
          aria-label={isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
        >
          {isFavorite ? (
            <HeartSolid className="w-5 h-5 text-red-500" />
          ) : (
            <HeartOutline className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* قسم المحتوى */}
      <div className="p-5 flex flex-col flex-grow gap-3">
        {/* العنوان والموقع */}
        <div>
          <h3 className="text-lg font-bold text-gray-900 line-clamp-1 mb-1" title={property.title}>
            {property.title}
          </h3>
          <div className="flex items-center text-gray-500 text-sm gap-1">
            <MapPinIcon className="w-4 h-4 text-gray-400 shrink-0" />
            <span className="line-clamp-1">
              {city} {area && `، ${area}`}
            </span>
          </div>
        </div>

        {/* السعر */}
        <div className="text-xl font-bold text-blue-600 mt-auto">
          {formatPrice(property.price, property.type)}
        </div>

        {/* الميزات (غرف، حمامات، مساحة) */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-100 text-gray-600 text-sm">
          <div className="flex items-center gap-1.5" title={`${rooms} غرف`}>
            <BedIcon className="w-4 h-4 text-gray-400" />
            <span>{rooms}</span>
          </div>
          <div className="flex items-center gap-1.5" title={`${bathrooms} حمامات`}>
            <BathIcon className="w-4 h-4 text-gray-400" />
            <span>{bathrooms}</span>
          </div>
          <div className="flex items-center gap-1.5" title={`${propertyArea} متر مربع`}>
            <RulerIcon className="w-4 h-4 text-gray-400" />
            <span>{propertyArea}</span>
          </div>
        </div>
      </div>
    </div>
  );
}