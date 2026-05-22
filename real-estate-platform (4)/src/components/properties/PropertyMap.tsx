import { useEffect, useState, useCallback, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useNavigate } from 'react-router-dom';

// ✅ استيراد أيقونات مخصصة أو استخدام CDN مع fallback
const DEFAULT_ICON_URL = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png';
const DEFAULT_ICON_RETINA_URL = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png';
const DEFAULT_SHADOW_URL = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png';

// ✅ Fix Leaflet default icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: DEFAULT_ICON_RETINA_URL,
  iconUrl: DEFAULT_ICON_URL,
  shadowUrl: DEFAULT_SHADOW_URL,
});

// ✅ أيقونة مميزة للعقارات المميزة
const featuredIcon = new L.Icon({
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// ✅ واجهة Property متطابقة مع PropertyCard
export interface PropertyMapItem {
  _id: string;
  title: string;
  price: number;
  type: 'sale' | 'rent';
  location: {
    city: string;
    area: string;
    coordinates?: [number, number]; // [longitude, latitude]
  };
  specs?: {
    rooms: number;
    bathrooms: number;
    area: number;
  };
  images: string[];
  thumbnail?: string;
  isFeatured?: boolean;
}

interface PropertyMapProps {
  properties: PropertyMapItem[];
  onBoundsChange?: (bounds: { north: number; south: number; east: number; west: number } | null) => void;
  center?: [number, number];
  zoom?: number;
  onMarkerClick?: (propertyId: string) => void;
}

// ✅ Component لمعالجة أحداث الخريطة (محسن)
function MapEvents({ onBoundsChange }: { onBoundsChange?: PropertyMapProps['onBoundsChange'] }) {
  const map = useMapEvents({});
  const hasReportedInitial = useRef(false);
  
  // ✅ استخدام useCallback لمنع إعادة إنشاء الدالة
  const reportBounds = useCallback(() => {
    if (onBoundsChange) {
      const bounds = map.getBounds();
      onBoundsChange({
        north: bounds.getNorth(),
        south: bounds.getSouth(),
        east: bounds.getEast(),
        west: bounds.getWest(),
      });
    }
  }, [map, onBoundsChange]);

  // ✅ إضافة مستمعي الأحداث داخل useEffect
  useEffect(() => {
    const handleMoveEnd = () => reportBounds();
    
    map.on('moveend', handleMoveEnd);
    map.on('zoomend', handleMoveEnd);
    
    // ✅ الإبلاغ الأولي عن الحدود
    if (!hasReportedInitial.current) {
      reportBounds();
      hasReportedInitial.current = true;
    }
    
    return () => {
      map.off('moveend', handleMoveEnd);
      map.off('zoomend', handleMoveEnd);
    };
  }, [map, reportBounds]);

  return null;
}

// ✅ دالة للحصول على رابط الصورة
const getFullImageUrl = (path: string | undefined) => {
  const defaultImage = 'https://picsum.photos/seed/property/400/300';
  
  if (!path) return defaultImage;
  if (path.startsWith('http')) return path;
  
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
  const baseUrl = apiUrl.replace('/api/v1', '');
  
  if (path.startsWith('uploads/')) {
    return `${baseUrl}/${path}`;
  }
  if (path.startsWith('/uploads/')) {
    return `${baseUrl}${path}`;
  }
  
  return defaultImage;
};

// ✅ تنسيق السعر
const formatPrice = (price: number, type: 'sale' | 'rent') => {
  const formatted = new Intl.NumberFormat('ar-SY').format(price);
  return type === 'rent' ? `${formatted} / شهرياً` : `${formatted} ل.س`;
};

// ✅ Skeleton loader للخريطة
const MapSkeleton = () => (
  <div className="w-full h-full min-h-[500px] rounded-2xl overflow-hidden bg-gray-100 animate-pulse flex items-center justify-center">
    <div className="text-center">
      <div className="w-12 h-12 border-4 border-gray-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
      <p className="text-gray-500">جاري تحميل الخريطة...</p>
    </div>
  </div>
);

export default function PropertyMap({ 
  properties, 
  onBoundsChange, 
  center = [34.8, 38.9], 
  zoom = 6,
  onMarkerClick 
}: PropertyMapProps) {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [mapError, setMapError] = useState(false);

  // ✅ التحقق من صحة البيانات
  const validProperties = Array.isArray(properties) 
    ? properties.filter(p => p?.location?.coordinates && p.location.coordinates.length === 2)
    : [];

  useEffect(() => {
    // ✅ محاكاة تحميل الخريطة (يمكن إزالتها إذا كانت الخريطة تظهر بسرعة)
    const timer = setTimeout(() => setIsLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  if (isLoading) {
    return <MapSkeleton />;
  }

  if (mapError) {
    return (
      <div className="w-full h-full min-h-[500px] rounded-2xl overflow-hidden shadow-sm border border-gray-100 bg-gray-50 flex items-center justify-center">
        <div className="text-center p-6">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
          </svg>
          <p className="text-gray-500 font-medium">حدث خطأ في تحميل الخريطة</p>
          <button 
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors"
          >
            إعادة المحاولة
          </button>
        </div>
      </div>
    );
  }

  if (validProperties.length === 0) {
    return (
      <div className="w-full h-full min-h-[500px] rounded-2xl overflow-hidden shadow-sm border border-gray-100 bg-gray-50 flex items-center justify-center">
        <div className="text-center p-6">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <p className="text-gray-500 font-medium">لا توجد عقارات للعرض على الخريطة</p>
          <p className="text-gray-400 text-sm mt-1">العقارات التي تحتوي على إحداثيات فقط ستظهر هنا</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full min-h-[500px] rounded-2xl overflow-hidden shadow-sm border border-gray-100 relative z-0">
      <MapContainer 
        center={center} 
        zoom={zoom} 
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
        zoomControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        <MapEvents onBoundsChange={onBoundsChange} />

        {/* عرض العقارات على الخريطة */}
        {validProperties.map((property) => {
          // ✅ استخراج الإحداثيات من location.coordinates
          const coordinates = property.location.coordinates;
          if (!coordinates || coordinates.length !== 2) return null;
          
          // ✅ Leaflet يستخدم [latitude, longitude] بينما التخزين [longitude, latitude]
          const position: [number, number] = [coordinates[1], coordinates[0]];
          const displayImage = property.images?.[0] || property.thumbnail;
          const rooms = property.specs?.rooms || 0;
          const area = property.specs?.area || 0;
          
          return (
            <Marker 
              key={property._id} 
              position={position}
              icon={property.isFeatured ? featuredIcon : undefined}
            >
              <Popup className="property-popup" minWidth={200} maxWidth={280}>
                <div 
                  className="cursor-pointer"
                  onClick={() => {
                    if (onMarkerClick) {
                      onMarkerClick(property._id);
                    } else {
                      navigate(`/properties/${property._id}`);
                    }
                  }}
                >
                  <img 
                    src={getFullImageUrl(displayImage)} 
                    alt={property.title}
                    className="w-full h-28 object-cover rounded-t-lg"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://picsum.photos/seed/property/400/300';
                    }}
                  />
                  <div className="p-3">
                    <h4 className="font-bold text-gray-900 text-sm line-clamp-1" dir="rtl">
                      {property.title}
                    </h4>
                    <p className="text-blue-600 font-bold text-sm mt-1" dir="rtl">
                      {formatPrice(property.price, property.type)}
                    </p>
                    <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
                      <span dir="rtl">{rooms} غرف</span>
                      <span>•</span>
                      <span dir="rtl">{area} م²</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-2" dir="rtl">
                      {property.location.city} {property.location.area && `، ${property.location.area}`}
                    </p>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}