import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { 
  MapPinIcon, 
  HomeIcon, 
  Square2StackIcon, 
  HeartIcon as HeartOutline,
  ShareIcon,
  PhoneIcon,
  EnvelopeIcon,
  CheckCircleIcon,
  XMarkIcon,
  ArrowsPointingOutIcon,
  ChatBubbleLeftRightIcon,
  ArrowLeftIcon,
  ShieldCheckIcon,
  CalendarIcon,
  EyeIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolid, StarIcon } from '@heroicons/react/24/solid';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ReviewSection from '../components/reviews/ReviewSection';
import PropertyGrid from '../components/properties/PropertyGrid';
import { Property } from '../components/properties/PropertyCard';
import MapPreview from '../components/map/MapPreview';

interface PropertyDetails extends Omit<Property, 'location' | 'specs' | 'views' | 'updatedAt'> {
  description: string;
  features: string[];
  floor?: number;
  buildYear?: number;
  isFavorite?: boolean;
  views: number;           // ✅ مطلوب (يمكن أن تكون 0)
  createdAt: string;       // ✅ مطلوب
  updatedAt?: string;      // ✅ اختياري (مثل الأصل)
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
  owner: {
    _id?: string;
    id?: string;
    name: string;
    avatar: string;
    phone: string;
    email: string;
    rating?: number;
    isVerified?: boolean;
  };
}

// ✅ Skeleton Component
const DetailsSkeleton = () => (
  <div className="max-w-7xl mx-auto px-4 py-8 animate-pulse">
    <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-4">
        <div className="h-96 bg-gray-200 rounded-2xl"></div>
        <div className="flex gap-2">
          {[1, 2, 3, 4].map(i => <div key={i} className="h-20 w-24 bg-gray-200 rounded-xl"></div>)}
        </div>
      </div>
      <div className="lg:col-span-1 space-y-6">
        <div className="h-48 bg-gray-200 rounded-2xl"></div>
        <div className="h-64 bg-gray-200 rounded-2xl"></div>
      </div>
    </div>
  </div>
);

// ✅ Spec Card Component
const SpecCard = ({ icon: Icon, label, value }: { icon: any; label: string; value: string | number }) => (
  <motion.div 
    whileHover={{ y: -2 }}
    className="flex flex-col items-center justify-center p-4 bg-gradient-to-br from-gray-50 to-white rounded-xl shadow-sm border border-gray-100"
  >
    <Icon className="w-8 h-8 text-blue-500 mb-2" />
    <span className="text-gray-500 text-sm">{label}</span>
    <span className="font-bold text-gray-900 text-lg">{value}</span>
  </motion.div>
);

// ✅ Feature Item Component
const FeatureItem = ({ feature, index }: { feature: string; index: number }) => (
  <motion.div 
    initial={{ opacity: 0, x: -20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay: index * 0.05 }}
    className="flex items-center text-gray-700"
  >
    <CheckCircleIcon className="w-5 h-5 text-green-500 ml-2 flex-shrink-0" />
    <span>{feature}</span>
  </motion.div>
);

// ✅ Owner Card Component
const OwnerCard = ({ owner, isOwner, onStartChat, onContact, onInterest, isCreatingChat, propertyId }: {
  owner: PropertyDetails['owner'];
  isOwner: boolean;
  onStartChat: () => void;
  onContact: (type: 'phone' | 'email') => void;
  onInterest: () => void;
  isCreatingChat: boolean;
  propertyId: string;
}) => (
  <motion.div 
    initial={{ opacity: 0, x: 20 }}
    animate={{ opacity: 1, x: 0 }}
    className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 sticky top-24"
  >
    <h3 className="text-lg font-bold text-gray-900 mb-4 border-b border-gray-100 pb-4 flex items-center gap-2">
      <ShieldCheckIcon className="w-5 h-5 text-blue-600" />
      معلومات المعلن
    </h3>
    
    <div className="flex items-center gap-4 mb-6">
      <img 
        src={owner.avatar} 
        alt={owner.name} 
        className="w-16 h-16 rounded-full object-cover border-2 border-white shadow-md"
        onError={(e) => {
          (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(owner.name)}&background=0D8ABC&color=fff`;
        }}
      />
      <div>
        <h4 className="font-bold text-gray-900">{owner.name}</h4>
        <div className="flex items-center text-sm text-gray-500 mt-1">
          <StarIcon className="w-4 h-4 text-yellow-400 ml-1" />
          <span className="font-medium text-gray-700">{owner.rating?.toFixed(1) || '0'}</span>
          <span className="mx-1">•</span>
          <span>مالك</span>
          {owner.isVerified && (
            <span className="mr-2 text-green-600 flex items-center gap-0.5">
              <CheckCircleIcon className="w-3 h-3" />
              <span className="text-xs">موثق</span>
            </span>
          )}
        </div>
      </div>
    </div>

    {!isOwner && (
      <div className="space-y-3 mb-6">
        <button
          onClick={onStartChat}
          disabled={isCreatingChat}
          className="w-full py-3.5 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-xl font-bold transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-70"
        >
          {isCreatingChat ? (
            <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : (
            <ChatBubbleLeftRightIcon className="w-5 h-5" />
          )}
          تحدث مع المالك
        </button>
        
        {owner.phone && (
          <button 
            onClick={() => onContact('phone')}
            className="flex items-center justify-center gap-2 w-full py-3 bg-gray-50 hover:bg-gray-100 text-gray-800 rounded-xl font-medium transition-colors border border-gray-200"
          >
            <PhoneIcon className="w-5 h-5 text-gray-500" />
            <span dir="ltr">{owner.phone}</span>
          </button>
        )}
        
        {owner.email && (
          <button 
            onClick={() => onContact('email')}
            className="flex items-center justify-center gap-2 w-full py-3 bg-gray-50 hover:bg-gray-100 text-gray-800 rounded-xl font-medium transition-colors border border-gray-200"
          >
            <EnvelopeIcon className="w-5 h-5 text-gray-500" />
            إرسال بريد إلكتروني
          </button>
        )}
      </div>
    )}

    {!isOwner && (
      <>
        <button 
          onClick={onInterest}
          className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl font-bold transition-all shadow-md flex items-center justify-center gap-2"
        >
          <CheckCircleIcon className="w-5 h-5" />
          إبدي اهتمامي بالعقار
        </button>
        
        <p className="text-xs text-center text-gray-500 mt-4 leading-relaxed">
          🔔 سيتم إرسال إشعار للمالك للتواصل معك
        </p>
      </>
    )}
    
    {isOwner && (
      <div className="space-y-3">
        <Link
          to={`/user/properties/${propertyId}/edit`}
          className="block w-full py-3.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl font-bold transition-all shadow-md text-center"
        >
          تعديل العقار
        </Link>
        <Link
          to="/user/properties"
          className="block w-full py-3.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold transition-colors text-center"
        >
          إدارة عقاراتي
        </Link>
      </div>
    )}
  </motion.div>
);

// ✅ Image Gallery Component
const ImageGallery = ({ images, title, activeIndex, onIndexChange, onOpenGallery }: {
  images: string[];
  title: string;
  activeIndex: number;
  onIndexChange: (index: number) => void;
  onOpenGallery: () => void;
}) => {
  const getFullImageUrl = useCallback((path: string) => {
    if (!path) return 'https://picsum.photos/seed/placeholder/800/600';
    if (path.startsWith('http')) return path;
    const baseURL = (import.meta.env.VITE_API_URL || 'http://localhost:5001').replace('/api/v1', '');
    if (path.startsWith('uploads/')) return `${baseURL}/${path}`;
    if (path.startsWith('/uploads/')) return `${baseURL}${path}`;
    return `${baseURL}/${path}`;
  }, []);

  return (
    <div className="space-y-4">
      {/* Main Image */}
      <motion.div 
        whileHover={{ scale: 1.02 }}
        className="relative h-[400px] md:h-[500px] rounded-2xl overflow-hidden cursor-pointer group shadow-lg"
        onClick={onOpenGallery}
      >
        <img 
          src={getFullImageUrl(images[activeIndex])}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          onError={(e) => {
            (e.target as HTMLImageElement).src = 'https://picsum.photos/seed/placeholder/800/600';
          }}
        />
        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <ArrowsPointingOutIcon className="w-12 h-12 text-white drop-shadow-md" />
        </div>
        {images.length > 1 && (
          <div className="absolute bottom-4 right-4 bg-black/60 text-white text-xs px-2 py-1 rounded-full backdrop-blur-sm">
            {activeIndex + 1} / {images.length}
          </div>
        )}
      </motion.div>
      
      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin scrollbar-track-gray-100 scrollbar-thumb-gray-300">
          {images.map((img, idx) => (
            <button
              key={idx}
              onClick={() => onIndexChange(idx)}
              className={`relative flex-shrink-0 w-20 h-20 rounded-xl overflow-hidden border-2 transition-all ${
                activeIndex === idx ? 'border-blue-600 shadow-md scale-105' : 'border-transparent opacity-60 hover:opacity-100'
              }`}
            >
              <img 
                src={getFullImageUrl(img)} 
                alt={`Thumbnail ${idx + 1}`}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = 'https://picsum.photos/seed/placeholder/100/100';
                }}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default function PropertyDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [property, setProperty] = useState<PropertyDetails | null>(null);
  const [similarProperties, setSimilarProperties] = useState<Property[]>([]);
  const [nearbyProperties, setNearbyProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  
  // Gallery State
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isGalleryModalOpen, setIsGalleryModalOpen] = useState(false);
  
  // Interest Modal State
  const [isInterestModalOpen, setIsInterestModalOpen] = useState(false);
  const [interestMessage, setInterestMessage] = useState('');
  const [proposedPrice, setProposedPrice] = useState('');
  const [isSubmittingInterest, setIsSubmittingInterest] = useState(false);
  
  // Chat State
  const [isCreatingChat, setIsCreatingChat] = useState(false);

  const getFullImageUrl = useCallback((path: string) => {
    if (!path) return 'https://picsum.photos/seed/placeholder/800/600';
    if (path.startsWith('http')) return path;
    const baseURL = (import.meta.env.VITE_API_URL || 'http://localhost:5001').replace('/api/v1', '');
    if (path.startsWith('uploads/')) return `${baseURL}/${path}`;
    if (path.startsWith('/uploads/')) return `${baseURL}${path}`;
    return `${baseURL}/${path}`;
  }, []);

  // جلب بيانات العقار
  useEffect(() => {
    const fetchPropertyDetails = async () => {
      setIsLoading(true);
      try {
        const detailsRes = await api.get(`/properties/${id}`);
        
        if (detailsRes.data.success) {
          const propertyData = detailsRes.data.data;
          
          // ✅ بناء الكائن مع قيم افتراضية آمنة
          const formattedProperty: PropertyDetails = {
            _id: propertyData._id || id,
            title: propertyData.title || 'غير محدد',
            price: propertyData.price || 0,
            type: propertyData.type || 'sale',
            status: propertyData.status || 'draft',
            location: propertyData.location || { city: 'غير محدد', area: 'غير محدد', address: '' },
            specs: propertyData.specs || { rooms: 0, bathrooms: 0, area: 0 },
            images: propertyData.images || [],
            thumbnail: propertyData.thumbnail,
            description: propertyData.description || '',
            features: propertyData.features || [],
            floor: propertyData.specs?.floor,
            buildYear: propertyData.specs?.yearBuilt,
            isFavorite: false,
            views: propertyData.views || 0,
            createdAt: propertyData.createdAt,
            updatedAt: propertyData.updatedAt,
            owner: {
              id: propertyData.owner?._id || propertyData.owner?.id,
              name: propertyData.owner?.name || 'مالك',
              avatar: propertyData.owner?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(propertyData.owner?.name || 'User')}&background=0D8ABC&color=fff`,
              phone: propertyData.contactPhone || propertyData.owner?.phone || '',
              email: propertyData.contactEmail || propertyData.owner?.email || '',
              rating: propertyData.owner?.rating || 0,
              isVerified: propertyData.owner?.isVerified || false,
            },
          };
          
          setProperty(formattedProperty);
          
          // جلب العقارات المشابهة
          try {
            const similarRes = await api.get(`/properties?city=${formattedProperty.location.city}&limit=3&status=published`);
            if (similarRes.data.success) {
              setSimilarProperties(similarRes.data.data.filter((p: Property) => p._id !== id) || []);
            }
          } catch (error) {
            console.error('Failed to fetch similar properties:', error);
          }

          // جلب العقارات القريبة (إذا كانت الإحداثيات متوفرة)
          const coords = formattedProperty.location.coordinates;
          if (coords && coords.length === 2) {
            try {
              const nearbyRes = await api.get('/properties/nearby', {
                params: { lat: coords[1], lng: coords[0], radius: 5000 }
              });
              if (nearbyRes.data.success) {
                setNearbyProperties(
                  nearbyRes.data.data.filter((p: Property) => p._id !== id) || []
                );
              }
            } catch (error) {
              console.error('Failed to fetch nearby properties:', error);
            }
          }
        }
        
        // جلب حالة المفضلة
        if (isAuthenticated) {
          try {
            const favoriteRes = await api.get(`/properties/favorites/check/${id}`);
            setIsFavorite(favoriteRes.data.isFavorite || false);
          } catch (error) {
            console.error('Failed to check favorite status:', error);
          }
        }
        
      } catch (error: any) {
        console.error('Failed to fetch property details:', error);
        toast.error('فشل تحميل بيانات العقار');
      } finally {
        setIsLoading(false);
      }
    };

    if (id) {
      fetchPropertyDetails();
      window.scrollTo(0, 0);
    }
  }, [id, isAuthenticated]);

  const toggleFavorite = async () => {
    if (!isAuthenticated) {
      toast.error('يجب تسجيل الدخول لإضافة العقار للمفضلة');
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    
    if (!property) return;

    const newStatus = !isFavorite;
    setIsFavorite(newStatus);

    try {
      if (newStatus) {
        await api.post(`/properties/${property._id}/favorite`);
        toast.success('تمت الإضافة إلى المفضلة');
      } else {
        await api.delete(`/properties/${property._id}/favorite`);
        toast.success('تمت الإزالة من المفضلة');
      }
    } catch (error: any) {
      console.error('Favorite API failed:', error);
      setIsFavorite(!newStatus);
      toast.error(error.response?.data?.message || 'فشل تحديث المفضلة');
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: property?.title,
          url: window.location.href
        });
      } catch (error) {
        console.error('Share failed:', error);
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('تم نسخ الرابط للحافظة');
    }
  };

  const handleInterestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('يجب تسجيل الدخول لإبداء الاهتمام');
      navigate('/login', { state: { from: location.pathname } });
      return;
    }

    setIsSubmittingInterest(true);
    try {
      await api.post('/interests', {
        propertyId: property?._id,
        message: interestMessage,
        proposedPrice: proposedPrice ? Number(proposedPrice) : undefined
      });
      toast.success('تم إرسال اهتمامك للمالك بنجاح!');
      setIsInterestModalOpen(false);
      setInterestMessage('');
      setProposedPrice('');
    } catch (error: any) {
      console.error('Interest API failed:', error);
      toast.error(error.response?.data?.message || 'فشل إرسال الاهتمام');
    } finally {
      setIsSubmittingInterest(false);
    }
  };

  const handleStartChat = async () => {
    if (!isAuthenticated) {
      toast.error('يجب تسجيل الدخول لبدء محادثة');
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    
    const ownerId = property?.owner?.id || property?.owner?._id;
    if (user?.id === ownerId) {
      toast.error('لا يمكنك بدء محادثة مع نفسك');
      return;
    }

    setIsCreatingChat(true);
    try {
      const response = await api.post('/conversations', {
        propertyId: property?._id,
        recipientId: ownerId
      });
      
      const convId = response.data.data?._id || response.data.conversationId;
      navigate(`/user/messages?convId=${convId}`);
    } catch (error: any) {
      console.error('Chat init API failed:', error);
      toast.error(error.response?.data?.message || 'فشل بدء المحادثة');
    } finally {
      setIsCreatingChat(false);
    }
  };

  const handleContact = (type: 'phone' | 'email') => {
    if (type === 'phone' && property?.owner.phone) {
      window.location.href = `tel:${property.owner.phone}`;
    } else if (type === 'email' && property?.owner.email) {
      window.location.href = `mailto:${property.owner.email}`;
    }
  };

  const ownerId = property?.owner?.id || property?.owner?._id;
  const isOwner = isAuthenticated && user?.id === ownerId;

  if (isLoading) {
    return <DetailsSkeleton />;
  }

  if (!property) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center py-20">
        <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <HomeIcon className="w-12 h-12 text-gray-400" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">العقار غير موجود</h2>
        <p className="text-gray-500 mb-6">عذراً، لم نتمكن من العثور على العقار الذي تبحث عنه.</p>
        <Link to="/properties" className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors">
          <ArrowLeftIcon className="w-5 h-5" />
          العودة لقائمة العقارات
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white py-8" dir="rtl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Breadcrumbs */}
        <nav className="flex text-sm text-gray-500 mb-6" aria-label="Breadcrumb">
          <ol className="inline-flex items-center flex-wrap gap-2">
            <li>
              <Link to="/" className="hover:text-blue-600 transition-colors">الرئيسية</Link>
            </li>
            <li className="text-gray-400">/</li>
            <li>
              <Link to="/properties" className="hover:text-blue-600 transition-colors">العقارات</Link>
            </li>
            <li className="text-gray-400">/</li>
            <li>
              <Link to={`/properties?city=${encodeURIComponent(property.location.city)}`} className="hover:text-blue-600 transition-colors">
                {property.location.city}
              </Link>
            </li>
            <li className="text-gray-400">/</li>
            <li>
              <span className="text-gray-900 font-medium truncate max-w-[200px] inline-block">{property.title}</span>
            </li>
          </ol>
        </nav>

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-3 mb-2 flex-wrap">
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${property.type === 'sale' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'}`}>
                {property.type === 'sale' ? '🏠 للبيع' : '📄 للإيجار'}
              </span>
              <span className="text-sm text-gray-500">📋 رقم المرجع: #{property._id.slice(-8)}</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">{property.title}</h1>
            <div className="flex flex-wrap items-center text-gray-600 gap-4">
              <div className="flex items-center">
                <MapPinIcon className="w-5 h-5 ml-1 text-gray-400" />
                <span>{property.location.city}، {property.location.area}</span>
              </div>
              {property.createdAt && (
                <div className="flex items-center text-sm text-gray-500">
                  <CalendarIcon className="w-4 h-4 ml-1" />
                  <span>تاريخ الإضافة: {new Intl.DateTimeFormat('ar-SA').format(new Date(property.createdAt))}</span>
                </div>
              )}
              {property.views !== undefined && property.views > 0 && (
                <div className="flex items-center text-sm text-gray-500">
                  <EyeIcon className="w-4 h-4 ml-1" />
                  <span>{property.views} مشاهدة</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-col md:items-end gap-3">
            <div className="text-3xl font-bold text-blue-600">
              {property.price.toLocaleString()} <span className="text-lg text-gray-500 font-normal">ل.س</span>
              {property.type === 'rent' && <span className="text-sm text-gray-500 font-normal"> / شهرياً</span>}
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={handleShare}
                className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-full transition-all hover:scale-105"
                title="مشاركة"
              >
                <ShareIcon className="w-5 h-5" />
              </button>
              <button 
                onClick={toggleFavorite}
                className={`p-2 rounded-full transition-all hover:scale-105 ${isFavorite ? 'bg-red-50 text-red-500' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}`}
                title="حفظ للمفضلة"
              >
                {isFavorite ? <HeartSolid className="w-5 h-5" /> : <HeartOutline className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Gallery */}
            <ImageGallery 
              images={property.images || []}
              title={property.title}
              activeIndex={activeImageIndex}
              onIndexChange={setActiveImageIndex}
              onOpenGallery={() => setIsGalleryModalOpen(true)}
            />

            {/* Specifications */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <SpecCard icon={HomeIcon} label="الغرف" value={property.specs.rooms || 0} />
              <SpecCard icon={Square2StackIcon} label="الحمامات" value={property.specs.bathrooms || 0} />
              <SpecCard icon={ArrowsPointingOutIcon} label="المساحة" value={`${property.specs.area || 0} م²`} />
              <SpecCard icon={CalendarIcon} label="سنة البناء" value={property.specs.yearBuilt || 'غير محدد'} />
            </div>

            {/* Map Preview */}
            {property.location.coordinates && property.location.coordinates.length === 2 && (
              <MapPreview
                coordinates={property.location.coordinates}
                title={property.title}
              />
            )}

            {/* Nearby Properties */}
            {nearbyProperties.length > 0 && (
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <MapPinIcon className="w-5 h-5 text-blue-600" />
                  عقارات قريبة
                </h2>
                <PropertyGrid properties={nearbyProperties} loading={false} />
              </div>
            )}

            {/* Description */}
            <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <DocumentTextIcon className="w-5 h-5 text-blue-600" />
                وصف العقار
              </h2>
              <p className="text-gray-600 leading-relaxed whitespace-pre-line">
                {property.description || 'لا يوجد وصف متاح لهذا العقار.'}
              </p>
            </div>

            {/* Features */}
            {property.features && property.features.length > 0 && (
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <CheckCircleIcon className="w-5 h-5 text-green-600" />
                  الميزات والمرافق
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-y-4 gap-x-6">
                  {property.features.map((feature, idx) => (
                    <FeatureItem key={idx} feature={feature} index={idx} />
                  ))}
                </div>
              </div>
            )}

            {/* Reviews */}
            <ReviewSection propertyId={property._id} propertyOwnerId={ownerId || ''} />
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <OwnerCard 
              owner={property.owner}
              isOwner={isOwner}
              onStartChat={handleStartChat}
              onContact={handleContact}
              onInterest={() => setIsInterestModalOpen(true)}
              isCreatingChat={isCreatingChat}
              propertyId={property._id}
            />
          </div>
        </div>

        {/* Similar Properties */}
        {similarProperties.length > 0 && (
          <div className="mt-16 pt-10 border-t border-gray-200">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <HomeIcon className="w-6 h-6 text-blue-600" />
              عقارات مشابهة قد تعجبك
            </h2>
            <PropertyGrid properties={similarProperties} loading={false} />
          </div>
        )}

        {/* Gallery Modal */}
        <AnimatePresence>
          {isGalleryModalOpen && property.images && property.images.length > 0 && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-sm">
              <button 
                onClick={() => setIsGalleryModalOpen(false)}
                className="absolute top-6 right-6 z-10 p-2 text-white/70 hover:text-white bg-black/50 hover:bg-black/80 rounded-full transition-all"
              >
                <XMarkIcon className="w-8 h-8" />
              </button>
              
              <div className="w-full max-w-6xl px-4 flex flex-col items-center">
                <motion.img 
                  key={activeImageIndex}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  src={getFullImageUrl(property.images[activeImageIndex])}
                  alt="Full screen gallery"
                  className="max-h-[80vh] max-w-full object-contain rounded-lg shadow-2xl"
                />
                
                {property.images.length > 1 && (
                  <div className="flex gap-2 mt-6 overflow-x-auto max-w-full pb-2 scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600 justify-center">
                    {property.images.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => setActiveImageIndex(idx)}
                        className={`flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                          activeImageIndex === idx ? 'border-blue-500 opacity-100 scale-110' : 'border-transparent opacity-50 hover:opacity-100'
                        }`}
                      >
                        <img 
                          src={getFullImageUrl(img)} 
                          alt={`Thumb ${idx}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </AnimatePresence>

        {/* Interest Modal */}
        <AnimatePresence>
          {isInterestModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
              >
                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-gray-50 to-white">
                  <div className="flex items-center gap-2">
                    <CheckCircleIcon className="w-5 h-5 text-blue-600" />
                    <h3 className="text-lg font-bold text-gray-900">إبداء الاهتمام</h3>
                  </div>
                  <button 
                    onClick={() => setIsInterestModalOpen(false)}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <XMarkIcon className="w-6 h-6" />
                  </button>
                </div>
                
                <form onSubmit={handleInterestSubmit} className="p-6">
                  <p className="text-sm text-gray-600 mb-4">
                    📬 أرسل رسالة للمالك لتوضيح اهتمامك بهذا العقار وسيقوم بالتواصل معك قريباً.
                  </p>
                  
                  <div className="mb-4">
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      السعر المقترح <span className="text-gray-400 text-xs font-normal">(اختياري)</span>
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        value={proposedPrice}
                        onChange={(e) => setProposedPrice(e.target.value)}
                        placeholder="مثال: 500000000"
                        className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-sm"
                      />
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">ل.س</span>
                    </div>
                  </div>

                  <div className="mb-6">
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      رسالتك <span className="text-gray-400 text-xs font-normal">(اختياري)</span>
                    </label>
                    <textarea
                      rows={4}
                      value={interestMessage}
                      onChange={(e) => setInterestMessage(e.target.value)}
                      placeholder="مرحباً، أنا مهتم بهذا العقار وأود معرفة المزيد من التفاصيل..."
                      className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none text-sm"
                    />
                  </div>
                  
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setIsInterestModalOpen(false)}
                      className="flex-1 py-2.5 px-4 border border-gray-200 text-gray-700 rounded-xl font-bold hover:bg-gray-50 transition-colors"
                    >
                      إلغاء
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingInterest}
                      className="flex-1 py-2.5 px-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-bold hover:from-blue-700 hover:to-blue-800 transition-all shadow-md disabled:opacity-70 flex items-center justify-center gap-2"
                    >
                      {isSubmittingInterest ? (
                        <>
                          <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          جاري الإرسال...
                        </>
                      ) : (
                        'إرسال'
                      )}
                    </button>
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