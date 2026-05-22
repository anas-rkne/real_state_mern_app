import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  PhotoIcon, 
  MapPinIcon, 
  CurrencyDollarIcon, 
  HomeIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  XMarkIcon,
  ArrowPathIcon,
  InformationCircleIcon,
  BuildingOfficeIcon,
  UserIcon,
  GlobeAltIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import LocationPicker from '../components/map/LocationPicker';

// ✅ المدن السورية
const SYRIAN_CITIES = [
  'دمشق', 'حلب', 'حمص', 'اللاذقية', 'طرطوس', 'حماة',
  'دير الزور', 'الرقة', 'الحسكة', 'درعا', 'السويداء', 'القنيطرة', 'إدلب'
];

// ✅ الميزات المتاحة
const AVAILABLE_FEATURES = [
  { id: 'balcony', label: 'شرفة', icon: '🏠' },
  { id: 'parking', label: 'موقف سيارات', icon: '🚗' },
  { id: 'garden', label: 'حديقة', icon: '🌳' },
  { id: 'pool', label: 'مسبح', icon: '🏊' },
  { id: 'elevator', label: 'مصعد', icon: '🛗' },
  { id: 'ac', label: 'تكييف مركزي', icon: '❄️' },
  { id: 'heating', label: 'تدفئة مركزية', icon: '🔥' },
  { id: 'security', label: 'حراسة أمنية', icon: '🛡️' },
  { id: 'maid', label: 'غرفة خادمة', icon: '👩‍🍳' },
  { id: 'private_entrance', label: 'مدخل خاص', icon: '🚪' },
  { id: 'sea_view', label: 'واجهة بحرية', icon: '🌊' },
  { id: 'panoramic_view', label: 'إطلالة مميزة', icon: '🏔️' },
  { id: 'basement', label: 'قبو', icon: '📦' },
  { id: 'roof', label: 'سطح خاص', icon: '🏢' },
  { id: 'jacuzzi', label: 'جاكوزي', icon: '🛁' },
  { id: 'sauna', label: 'ساونا', icon: '🧖' },
  { id: 'gym', label: 'نادي رياضي', icon: '💪' },
  { id: 'marble', label: 'أرض رخام', icon: '✨' },
  { id: 'kitchen', label: 'مطبخ مجهز', icon: '🍳' },
  { id: 'duplex', label: 'دوبلكس', icon: '🏘️' }
];

// ✅ Skeleton Component
const FormSkeleton = () => (
  <div className="animate-pulse">
    <div className="h-8 bg-gray-200 rounded w-48 mb-6"></div>
    <div className="space-y-6">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-12 bg-gray-200 rounded-xl"></div>
          <div className="h-12 bg-gray-200 rounded-xl"></div>
        </div>
      ))}
    </div>
  </div>
);

// ✅ Section Component with Animation
const FormSection = ({ title, icon: Icon, children, defaultOpen = true }: { 
  title: string; 
  icon: any; 
  children: React.ReactNode;
  defaultOpen?: boolean;
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm"
    >
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-5 hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Icon className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-bold text-gray-900">{title}</h2>
        </div>
        <svg className={`w-5 h-5 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="border-t border-gray-100 p-5"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// ✅ Image Upload Component
const ImageUpload = ({ images, onImagesChange, onRemoveImage, isLoading }: {
  images: File[];
  onImagesChange: (files: File[]) => void;
  onRemoveImage: (index: number) => void;
  isLoading: boolean;
}) => {
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  useEffect(() => {
    // إنشاء روابط المعاينة
    const urls = images.map(file => URL.createObjectURL(file));
    setPreviewUrls(urls);
    
    // تنظيف الروابط عند إزالة المكون
    return () => {
      urls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [images]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    if (files.length === 0) return;
    
    if (files.length + images.length > 20) {
      toast.error('يمكنك رفع 20 صورة كحد أقصى');
      return;
    }

    const validFiles: File[] = [];
    
    files.forEach(file => {
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name} ليس صورة صالحة`);
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`حجم ${file.name} أكبر من 5MB`);
        return;
      }
      
      validFiles.push(file);
    });
    
    if (validFiles.length > 0) {
      onImagesChange([...images, ...validFiles]);
    }
    
    // إعادة تعيين قيمة input
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      {/* معاينة الصور */}
      {previewUrls.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
          {previewUrls.map((url, index) => (
            <motion.div
              key={index}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="relative aspect-square rounded-xl overflow-hidden border-2 border-gray-100 group"
            >
              <img src={url} alt={`Preview ${index}`} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => onRemoveImage(index)}
                disabled={isLoading}
                className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all opacity-0 group-hover:opacity-100 disabled:opacity-50"
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </div>
      )}

      {/* رفع الصور */}
      <label className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
        isLoading ? 'bg-gray-100 cursor-not-allowed' : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50/30'
      }`}>
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={handleImageUpload}
          className="hidden"
          disabled={isLoading}
        />
        <PhotoIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
        <p className="text-gray-600 font-medium">انقر هنا لرفع صور العقار</p>
        <p className="text-sm text-gray-400 mt-1">PNG, JPG, WebP حتى 5MB للصورة</p>
        <p className="text-xs text-gray-400 mt-2">يمكنك رفع حتى 20 صورة</p>
      </label>
    </div>
  );
};

export default function CreatePropertyPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [images, setImages] = useState<File[]>([]);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    type: 'sale' as 'sale' | 'rent',
    city: 'دمشق',
    area: '',
    address: '',
    bedrooms: '',
    bathrooms: '',
    floor: '',
    totalFloors: '',
    yearBuilt: '',
    areaSize: '',
    furnished: 'unfurnished' as 'unfurnished' | 'semi-furnished' | 'fully-furnished',
    isNegotiable: false,
    contactPhone: user?.phone || '',
    contactEmail: user?.email || '',
    rentPeriod: 'monthly' as 'monthly' | 'yearly' | 'daily',
    deposit: '',
  });

  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [showLocationPicker, setShowLocationPicker] = useState(false);

  // ✅ حساب نسبة الإكمال
  const completionPercentage = useMemo(() => {
    let total = 0;
    let completed = 0;
    
    // الحقول المطلوبة
    const requiredFields = ['title', 'price', 'city', 'area', 'areaSize'];
    requiredFields.forEach(field => {
      total++;
      if (formData[field as keyof typeof formData]) completed++;
    });
    
    if (formData.type === 'rent') {
      total++;
      if (formData.rentPeriod) completed++;
    }
    
    total++; // الصور
    if (images.length > 0) completed++;
    
    return Math.round((completed / total) * 100);
  }, [formData, images.length]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const target = e.target as HTMLInputElement;
      setFormData(prev => ({ ...prev, [name]: target.checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const toggleFeature = (featureId: string) => {
    setSelectedFeatures(prev => 
      prev.includes(featureId) 
        ? prev.filter(f => f !== featureId)
        : [...prev, featureId]
    );
  };

  const validateForm = (): boolean => {
    if (!formData.title.trim()) {
      toast.error('عنوان العقار مطلوب');
      return false;
    }
    if (!formData.price || Number(formData.price) <= 0) {
      toast.error('السعر يجب أن يكون أكبر من 0');
      return false;
    }
    if (!formData.city) {
      toast.error('المدينة مطلوبة');
      return false;
    }
    if (!formData.area.trim()) {
      toast.error('المنطقة مطلوبة');
      return false;
    }
    if (!formData.areaSize || Number(formData.areaSize) <= 0) {
      toast.error('المساحة يجب أن تكون أكبر من 0');
      return false;
    }
    if (images.length === 0) {
      toast.error('يجب رفع صورة واحدة على الأقل');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      const formDataToSend = new FormData();
      
      // البيانات الأساسية
      formDataToSend.append('title', formData.title);
      formDataToSend.append('description', formData.description);
      formDataToSend.append('price', formData.price);
      formDataToSend.append('type', formData.type);
      
      // الموقع - JSON string
      const locationData: any = {
        city: formData.city,
        area: formData.area,
        address: formData.address
      };
      if (selectedLocation) {
        locationData.type = 'Point';
        locationData.coordinates = [selectedLocation.lng, selectedLocation.lat];
      }
      formDataToSend.append('location', JSON.stringify(locationData));
      
      // المواصفات - JSON string
      formDataToSend.append('specs', JSON.stringify({
        rooms: Number(formData.bedrooms) || 0,
        bathrooms: Number(formData.bathrooms) || 0,
        area: Number(formData.areaSize),
        floor: formData.floor ? Number(formData.floor) : undefined,
        totalFloors: formData.totalFloors ? Number(formData.totalFloors) : undefined,
        yearBuilt: formData.yearBuilt ? Number(formData.yearBuilt) : undefined,
        furnished: formData.furnished
      }));
      
      // الميزات - JSON string (أكثر توافقاً)
      formDataToSend.append('features', JSON.stringify(selectedFeatures));
      
      // الاتصال
      formDataToSend.append('contactPhone', formData.contactPhone || user?.phone || '');
      formDataToSend.append('contactEmail', formData.contactEmail || user?.email || '');
      formDataToSend.append('isNegotiable', String(formData.isNegotiable));
      
      if (formData.type === 'rent') {
        formDataToSend.append('rentPeriod', formData.rentPeriod);
        formDataToSend.append('deposit', formData.deposit || '0');
      }
      
      // الصور
      images.forEach(image => {
        formDataToSend.append('images', image);
      });

      const response = await api.post('/properties', formDataToSend, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      if (response.data.success) {
        toast.success('تم إضافة العقار بنجاح!');
        navigate('/user/properties');
      }
    } catch (error: any) {
      console.error('Create property failed:', error);
      toast.error(error.response?.data?.message || 'فشل إضافة العقار');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      price: '',
      type: 'sale',
      city: 'دمشق',
      area: '',
      address: '',
      bedrooms: '',
      bathrooms: '',
      floor: '',
      totalFloors: '',
      yearBuilt: '',
      areaSize: '',
      furnished: 'unfurnished',
      isNegotiable: false,
      contactPhone: user?.phone || '',
      contactEmail: user?.email || '',
      rentPeriod: 'monthly',
      deposit: '',
    });
    setSelectedFeatures([]);
    setImages([]);
  };

  const steps = ['المعلومات الأساسية', 'السعر والنوع', 'الموقع', 'المواصفات', 'الميزات', 'الصور'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white py-8" dir="rtl">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
            إضافة عقار جديد
          </h1>
          <p className="text-gray-500 mt-2">قم بتعبئة تفاصيل العقار لعرضه على المنصة</p>
          
          {/* Progress Bar */}
          <div className="mt-4">
            <div className="flex justify-between text-sm text-gray-500 mb-2">
              <span>اكتمال النموذج</span>
              <span className="font-bold text-blue-600">{completionPercentage}%</span>
            </div>
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${completionPercentage}%` }}
                className="h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full"
              />
            </div>
          </div>
        </motion.div>

        {/* Steps Indicator */}
        <div className="mb-8 overflow-x-auto">
          <div className="flex gap-2 min-w-max">
            {steps.map((step, index) => (
              <div
                key={index}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  index === currentStep
                    ? 'bg-blue-600 text-white shadow-md'
                    : index < currentStep
                    ? 'bg-green-100 text-green-700'
                    : 'bg-gray-100 text-gray-500'
                }`}
              >
                {index < currentStep && <CheckCircleIcon className="w-4 h-4" />}
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* ===== المعلومات الأساسية ===== */}
            <FormSection title="المعلومات الأساسية" icon={DocumentTextIcon}>
              <div className="grid grid-cols-1 gap-6">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    عنوان العقار <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                    placeholder="مثال: فيلا فاخرة للبيع في دمشق - المالكي"
                    required
                    disabled={isSubmitting}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">وصف العقار</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all resize-y"
                    placeholder="اكتب وصفاً تفصيلياً لمميزات العقار..."
                    disabled={isSubmitting}
                  />
                </div>
              </div>
            </FormSection>

            {/* ===== السعر والنوع ===== */}
            <FormSection title="السعر والنوع" icon={CurrencyDollarIcon}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    السعر (ل.س) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleChange}
                    min="0"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                    placeholder="0"
                    required
                    disabled={isSubmitting}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    نوع العرض <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
                    disabled={isSubmitting}
                  >
                    <option value="sale">🏠 للبيع</option>
                    <option value="rent">📄 للإيجار</option>
                  </select>
                </div>
              </div>

              {formData.type === 'rent' && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 pt-6 border-t border-gray-100"
                >
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">فترة الإيجار</label>
                    <select
                      name="rentPeriod"
                      value={formData.rentPeriod}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
                      disabled={isSubmitting}
                    >
                      <option value="monthly">📅 شهري</option>
                      <option value="yearly">📅 سنوي</option>
                      <option value="daily">📅 يومي</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">التأمين (ل.س)</label>
                    <input
                      type="number"
                      name="deposit"
                      value={formData.deposit}
                      onChange={handleChange}
                      min="0"
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                      placeholder="0"
                      disabled={isSubmitting}
                    />
                  </div>
                </motion.div>
              )}

              <div className="mt-4 pt-4 border-t border-gray-100">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="isNegotiable"
                    checked={formData.isNegotiable}
                    onChange={handleChange}
                    className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                    disabled={isSubmitting}
                  />
                  <span className="text-sm text-gray-700">💰 السعر قابل للتفاوض</span>
                </label>
              </div>
            </FormSection>

            {/* ===== الموقع ===== */}
            <FormSection title="الموقع" icon={MapPinIcon}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    المدينة <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
                    disabled={isSubmitting}
                  >
                    {SYRIAN_CITIES.map(city => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    المنطقة <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="area"
                    value={formData.area}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                    placeholder="مثال: المالكي، أبو رمانة..."
                    required
                    disabled={isSubmitting}
                  />
                </div>
                
                <div className="md:col-span-2">
                  <label className="block text-sm font-bold text-gray-700 mb-2">العنوان التفصيلي</label>
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                    placeholder="اسم الشارع، رقم البناء..."
                    disabled={isSubmitting}
                  />
                </div>
                <div className="md:col-span-2">
                  <button
                    type="button"
                    onClick={() => setShowLocationPicker(true)}
                    disabled={isSubmitting}
                    className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 transition-all ${
                      selectedLocation
                        ? 'border-green-400 bg-green-50 text-green-700'
                        : 'border-gray-200 bg-gray-50 text-gray-600 hover:border-blue-300 hover:bg-blue-50'
                    }`}
                  >
                    <GlobeAltIcon className="w-5 h-5" />
                    {selectedLocation
                      ? `تم تحديد الموقع (${selectedLocation.lat.toFixed(4)}, ${selectedLocation.lng.toFixed(4)})`
                      : 'تحديد الموقع على الخريطة'}
                  </button>
                </div>
              </div>
            </FormSection>

            <LocationPicker
              isOpen={showLocationPicker}
              initialLocation={selectedLocation ? { latitude: selectedLocation.lat, longitude: selectedLocation.lng } : undefined}
              onConfirm={(location) => {
                setSelectedLocation({ lat: location.latitude, lng: location.longitude });
                setShowLocationPicker(false);
              }}
              onClose={() => setShowLocationPicker(false)}
            />

            {/* ===== المواصفات ===== */}
            <FormSection title="المواصفات" icon={HomeIcon}>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">عدد الغرف</label>
                  <input
                    type="number"
                    name="bedrooms"
                    value={formData.bedrooms}
                    onChange={handleChange}
                    min="0"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                    placeholder="0"
                    disabled={isSubmitting}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">عدد الحمامات</label>
                  <input
                    type="number"
                    name="bathrooms"
                    value={formData.bathrooms}
                    onChange={handleChange}
                    min="0"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                    placeholder="0"
                    disabled={isSubmitting}
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    المساحة (م²) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="areaSize"
                    value={formData.areaSize}
                    onChange={handleChange}
                    min="0"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                    placeholder="0"
                    required
                    disabled={isSubmitting}
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">الطابق</label>
                  <input
                    type="number"
                    name="floor"
                    value={formData.floor}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                    placeholder="مثال: 3"
                    disabled={isSubmitting}
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">عدد الطوابق</label>
                  <input
                    type="number"
                    name="totalFloors"
                    value={formData.totalFloors}
                    onChange={handleChange}
                    min="1"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                    placeholder="مثال: 5"
                    disabled={isSubmitting}
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">سنة البناء</label>
                  <input
                    type="number"
                    name="yearBuilt"
                    value={formData.yearBuilt}
                    onChange={handleChange}
                    min="1900"
                    max={new Date().getFullYear()}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                    placeholder="مثال: 2020"
                    disabled={isSubmitting}
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="block text-sm font-bold text-gray-700 mb-2">التأثيث</label>
                  <div className="flex flex-wrap gap-3">
                    {[
                      { value: 'unfurnished', label: 'غير مفروش', icon: '🏠' },
                      { value: 'semi-furnished', label: 'نصف مفروش', icon: '🛋️' },
                      { value: 'fully-furnished', label: 'مفروش بالكامل', icon: '🛏️' }
                    ].map(option => (
                      <label
                        key={option.value}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl border cursor-pointer transition-all ${
                          formData.furnished === option.value
                            ? 'border-blue-500 bg-blue-50 text-blue-700'
                            : 'border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="furnished"
                          value={option.value}
                          checked={formData.furnished === option.value}
                          onChange={handleChange}
                          className="sr-only"
                          disabled={isSubmitting}
                        />
                        <span>{option.icon}</span>
                        <span className="text-sm">{option.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </FormSection>

            {/* ===== الميزات ===== */}
            <FormSection title="الميزات والمرافق" icon={CheckCircleIcon}>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {AVAILABLE_FEATURES.map(feature => (
                  <motion.label
                    key={feature.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`flex items-center gap-2 p-3 border rounded-xl cursor-pointer transition-all ${
                      selectedFeatures.includes(feature.id)
                        ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-sm'
                        : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedFeatures.includes(feature.id)}
                      onChange={() => toggleFeature(feature.id)}
                      className="sr-only"
                      disabled={isSubmitting}
                    />
                    <span className="text-lg">{feature.icon}</span>
                    <span className="text-sm">{feature.label}</span>
                  </motion.label>
                ))}
              </div>
            </FormSection>

            {/* ===== الصور ===== */}
            <FormSection title="صور العقار" icon={PhotoIcon}>
              <ImageUpload 
                images={images}
                onImagesChange={setImages}
                onRemoveImage={removeImage}
                isLoading={isSubmitting}
              />
              <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
                <InformationCircleIcon className="w-3 h-3" />
                الصورة الأولى ستكون الصورة الرئيسية للعقار
              </p>
            </FormSection>

            {/* ===== معلومات الاتصال ===== */}
            <FormSection title="معلومات الاتصال" icon={UserIcon}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">رقم الهاتف</label>
                  <input
                    type="tel"
                    name="contactPhone"
                    value={formData.contactPhone}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                    placeholder="09xxxxxxxx"
                    dir="ltr"
                    disabled={isSubmitting}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">البريد الإلكتروني</label>
                  <input
                    type="email"
                    name="contactEmail"
                    value={formData.contactEmail}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                    placeholder="example@domain.com"
                    dir="ltr"
                    disabled={isSubmitting}
                  />
                </div>
              </div>
            </FormSection>

            {/* أزرار الإرسال */}
            <div className="flex gap-4 pt-4">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={isSubmitting}
                className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white font-bold py-3 px-6 rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-70 flex justify-center items-center gap-2 shadow-md"
              >
                {isSubmitting ? (
                  <>
                    <ArrowPathIcon className="w-5 h-5 animate-spin" />
                    جاري النشر...
                  </>
                ) : (
                  'نشر العقار'
                )}
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={resetForm}
                disabled={isSubmitting}
                className="px-6 py-3 border border-gray-200 text-gray-700 font-medium rounded-xl hover:bg-gray-50 transition-all disabled:opacity-50"
              >
                إعادة تعيين
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => navigate('/user/properties')}
                disabled={isSubmitting}
                className="px-6 py-3 border border-gray-200 text-gray-700 font-medium rounded-xl hover:bg-gray-50 transition-all disabled:opacity-50"
              >
                إلغاء
              </motion.button>
            </div>

            <p className="text-xs text-gray-400 text-center flex items-center justify-center gap-1">
              <InformationCircleIcon className="w-3 h-3" />
              سيتم حفظ العقار كمسودة ويمكنك نشره لاحقاً من لوحة التحكم
            </p>

          </form>
        </motion.div>
      </div>
    </div>
  );
}