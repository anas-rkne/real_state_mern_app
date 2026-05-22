import { memo } from 'react';
import PropertyCard, { Property } from './PropertyCard';
import { HomeIcon } from '@heroicons/react/24/outline';

// ✅ Skeleton Card للتحميل
const SkeletonCard = () => (
  <div className="rounded-2xl bg-white shadow-sm border border-gray-100 overflow-hidden animate-pulse">
    <div className="h-56 bg-gray-200"></div>
    <div className="p-5 space-y-3">
      <div className="h-5 bg-gray-200 rounded w-3/4"></div>
      <div className="h-4 bg-gray-200 rounded w-1/2"></div>
      <div className="h-6 bg-gray-200 rounded w-1/3"></div>
      <div className="flex justify-between pt-2">
        <div className="h-4 bg-gray-200 rounded w-16"></div>
        <div className="h-4 bg-gray-200 rounded w-16"></div>
        <div className="h-4 bg-gray-200 rounded w-16"></div>
      </div>
    </div>
  </div>
);

interface PropertyGridProps {
  properties: Property[];
  loading?: boolean;
  title?: string;
  subtitle?: string;  // ✅ إضافة عنوان فرعي
  emptyMessage?: string;
  variant?: 'default' | 'compact' | 'featured';
  onPropertyClick?: (propertyId: string) => void; // ✅ callback للنقر
}

function PropertyGrid({
  properties,
  loading = false,
  title,
  subtitle,
  emptyMessage = 'لا توجد عقارات لعرضها حالياً.',
  variant = 'default',
  onPropertyClick
}: PropertyGridProps) {
  
  // ✅ تحديد الفئات (Classes) بناءً على نوع الشبكة
  const gridConfig = {
    default: {
      container: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6',
      cardClassName: '',
      titleSize: 'text-2xl',
    },
    compact: {
      container: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4',
      cardClassName: 'compact',
      titleSize: 'text-xl',
    },
    featured: {
      container: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8',
      cardClassName: 'featured',
      titleSize: 'text-3xl',
    },
  };

  const currentConfig = gridConfig[variant];
  const displayLimit = variant === 'featured' ? 6 : properties.length;
  const displayProperties = variant === 'featured' ? properties.slice(0, 6) : properties;

  // ✅ حالة التحميل مع Skeleton cards
  if (loading) {
    return (
      <div className="w-full">
        {title && (
          <div className="mb-6">
            <div className="h-8 bg-gray-200 rounded w-48 animate-pulse"></div>
            {subtitle && <div className="h-4 bg-gray-200 rounded w-64 mt-2 animate-pulse"></div>}
          </div>
        )}
        <div className={currentConfig.container}>
          {Array.from({ length: variant === 'featured' ? 3 : 6 }).map((_, i) => (
            <SkeletonCard key={`skeleton-${i}`} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* عنوان القسم */}
      {title && (
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className={`font-bold text-gray-900 ${currentConfig.titleSize}`}>
                {title}
              </h2>
              {subtitle && (
                <p className="text-gray-500 text-sm mt-1">{subtitle}</p>
              )}
            </div>
            
            {/* ✅ زر "عرض الكل" للعقارات المميزة */}
            {variant === 'featured' && properties.length > 6 && (
              <button 
                onClick={() => window.location.href = '/properties?featured=true'}
                className="text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors"
              >
                عرض الكل ←
              </button>
            )}
          </div>
          
          {/* ✅ خط زخرفي للعقارات المميزة */}
          {variant === 'featured' && (
            <div className="h-1 w-20 bg-gradient-to-r from-amber-500 to-amber-300 rounded-full mt-2"></div>
          )}
        </div>
      )}
      
      {/* حالة عدم وجود بيانات */}
      {displayProperties.length === 0 ? (
        <div className="w-full py-20 flex flex-col items-center justify-center bg-white rounded-2xl border border-dashed border-gray-200 shadow-sm">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
            <HomeIcon className="w-10 h-10 text-gray-300" />
          </div>
          <p className="text-lg text-gray-500 font-medium">{emptyMessage}</p>
          <p className="text-sm text-gray-400 mt-1">جرب تغيير خيارات البحث</p>
        </div>
      ) : (
        /* شبكة العقارات */
        <div className={currentConfig.container}>
          {displayProperties.map((property, index) => (
            <div
              key={property._id}
              className="animate-fade-in"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <PropertyCard 
                property={property} 
                onPropertyClick={onPropertyClick}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ✅ استخدام memo لمنع إعادة الرندر غير الضرورية
export default memo(PropertyGrid);