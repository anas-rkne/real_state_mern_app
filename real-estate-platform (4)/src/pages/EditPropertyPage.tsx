import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { 
  PhotoIcon, 
  TrashIcon, 
  CheckCircleIcon,
  DocumentTextIcon,
  MapPinIcon,
  HomeModernIcon,
  PaperAirplaneIcon,
  ArrowPathIcon,
  XMarkIcon,
  EyeIcon,
  InformationCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import api from '../services/api';

// ✅ واجهات البيانات
interface PropertyEditData {
  _id: string;
  title: string;
  description: string;
  price: number;
  type: 'sale' | 'rent';
  location: {
    city: string;
    area: string;
    address?: string;
  };
  specs: {
    rooms: number;
    bathrooms: number;
    area: number;
    floor?: number;
    totalFloors?: number;
    yearBuilt?: number;
    furnished?: string;
  };
  features: string[];
  images: string[];
  status: 'draft' | 'published' | 'negotiation' | 'reserved' | 'sold' | 'rented' | 'archived';
  isNegotiable?: boolean;
  rentPeriod?: string;
  deposit?: number;
}

// ✅ المدن السورية
const SYRIAN_CITIES = [
  'دمشق', 'حلب', 'حمص', 'اللاذقية', 'طرطوس', 'حماة',
  'دير الزور', 'الرقة', 'الحسكة', 'درعا', 'السويداء', 'القنيطرة', 'إدلب'
];

// ✅ الميزات المتاحة
const AVAILABLE_FEATURES = [
  { id: 'pool', label: 'مسبح', icon: '🏊' },
  { id: 'garden', label: 'حديقة', icon: '🌳' },
  { id: 'parking', label: 'موقف سيارات', icon: '🚗' },
  { id: 'ac', label: 'تكييف مركزي', icon: '❄️' },
  { id: 'heating', label: 'تدفئة مركزية', icon: '🔥' },
  { id: 'balcony', label: 'شرفة', icon: '🏠' },
  { id: 'security', label: 'حراسة 24/7', icon: '🛡️' },
  { id: 'elevator', label: 'مصعد', icon: '🛗' },
  { id: 'maid', label: 'غرفة خادمة', icon: '👩‍🍳' },
  { id: 'smart_home', label: 'نظام سمارت هوم', icon: '🏠' },
  { id: 'sea_view', label: 'إطلالة بحرية', icon: '🌊' },
  { id: 'gym', label: 'صالة رياضية', icon: '💪' },
  { id: 'basement', label: 'قبو', icon: '📦' },
  { id: 'roof', label: 'سطح خاص', icon: '🏢' },
  { id: 'jacuzzi', label: 'جاكوزي', icon: '🛁' },
  { id: 'sauna', label: 'ساونا', icon: '🧖' }
];

// ✅ Skeleton Component
const FormSkeleton = () => (
  <div className="animate-pulse">
    <div className="h-8 bg-gray-200 rounded w-48 mb-6"></div>
    <div className="space-y-6">
      <div className="h-12 bg-gray-200 rounded-xl"></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="h-12 bg-gray-200 rounded-xl"></div>
        <div className="h-12 bg-gray-200 rounded-xl"></div>
      </div>
      <div className="h-32 bg-gray-200 rounded-xl"></div>
    </div>
  </div>
);

// ✅ Status Badge Component
const StatusBadge = ({ status }: { status: PropertyEditData['status'] }) => {
  const config = {
    published: { label: 'منشور', color: 'bg-green-100 text-green-700', icon: CheckCircleIcon },
    draft: { label: 'مسودة', color: 'bg-gray-100 text-gray-700', icon: DocumentTextIcon },
    negotiation: { label: 'قيد التفاوض', color: 'bg-amber-100 text-amber-700', icon: ExclamationTriangleIcon },
    reserved: { label: 'محجوز', color: 'bg-blue-100 text-blue-700', icon: EyeIcon },
    sold: { label: 'مباع', color: 'bg-purple-100 text-purple-700', icon: CheckCircleIcon },
    rented: { label: 'مؤجر', color: 'bg-indigo-100 text-indigo-700', icon: HomeModernIcon },
    archived: { label: 'مؤرشف', color: 'bg-gray-100 text-gray-500', icon: ArchiveIcon },
  };
  
  const { label, color, icon: Icon } = config[status] || config.draft;
  
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg ${color}`}>
      <Icon className="w-3.5 h-3.5" />
      {label}
    </span>
  );
};

// ✅ Section Component with Animation
const FormSection = ({ title, icon: Icon, children, isOpen, onToggle }: { 
  title: string; 
  icon: any; 
  children: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
}) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm"
    >
      <button
        type="button"
        onClick={onToggle}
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
const ImageSection = ({ images, onDelete, onUpload, isUploading, canEdit }: {
  images: string[];
  onDelete: (index: number) => void;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isUploading: boolean;
  canEdit: boolean;
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewErrors, setPreviewErrors] = useState<Record<number, boolean>>({});

  const getImageUrl = (url: string) => {
    if (url.startsWith('http')) return url;
    const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5001').replace('/api/v1', '');
    return `${baseUrl}/${url.replace(/^\//, '')}`;
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {images.map((img, idx) => (
          <motion.div
            key={idx}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative aspect-[4/3] rounded-xl overflow-hidden group border-2 border-gray-100"
          >
            <img 
              src={previewErrors[idx] ? 'https://picsum.photos/seed/error/400/300' : getImageUrl(img)} 
              alt={`Property ${idx}`} 
              className="w-full h-full object-cover"
              onError={() => setPreviewErrors(prev => ({ ...prev, [idx]: true }))}
            />
            {canEdit && (
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <button
                  onClick={() => onDelete(idx)}
                  className="p-2 bg-red-600 text-white rounded-full hover:bg-red-700 transition-all shadow-lg transform scale-90 group-hover:scale-100"
                >
                  <TrashIcon className="w-5 h-5" />
                </button>
              </div>
            )}
          </motion.div>
        ))}

        {canEdit && (
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="aspect-[4/3] rounded-xl border-2 border-dashed border-gray-300 hover:border-blue-500 bg-gray-50 hover:bg-blue-50 flex flex-col items-center justify-center gap-2 transition-all text-gray-500 hover:text-blue-600 disabled:opacity-50"
          >
            {isUploading ? (
              <ArrowPathIcon className="w-8 h-8 animate-spin" />
            ) : (
              <>
                <PhotoIcon className="w-8 h-8" />
                <span className="text-sm font-bold">إضافة صور</span>
              </>
            )}
          </button>
        )}
        <input 
          type="file" 
          multiple 
          accept="image/*" 
          className="hidden" 
          ref={fileInputRef}
          onChange={onUpload}
          disabled={!canEdit || isUploading}
        />
      </div>
      
      {images.length === 0 && canEdit && (
        <p className="text-sm text-red-500 text-center">⚠️ يجب إضافة صورة واحدة على الأقل</p>
      )}
      {images.length > 0 && (
        <p className="text-xs text-gray-400 text-center">
          * الصورة الأولى ستكون الصورة الرئيسية للعقار
        </p>
      )}
    </div>
  );
};

export default function EditPropertyPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [openSections, setOpenSections] = useState({
    basic: true,
    location: true,
    details: true,
    features: true,
    images: true
  });
  
  const [formData, setFormData] = useState<PropertyEditData>({
    _id: '',
    title: '',
    description: '',
    price: 0,
    type: 'sale',
    location: { city: 'دمشق', area: '', address: '' },
    specs: { rooms: 0, bathrooms: 0, area: 0 },
    features: [],
    images: [],
    status: 'draft'
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // جلب بيانات العقار
  const fetchProperty = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await api.get(`/properties/${id}`);
      
      if (response.data.success) {
        const property = response.data.data;
        setFormData({
          _id: property._id,
          title: property.title || '',
          description: property.description || '',
          price: property.price || 0,
          type: property.type || 'sale',
          location: {
            city: property.location?.city || '',
            area: property.location?.area || '',
            address: property.location?.address || '',
          },
          specs: {
            rooms: property.specs?.rooms || 0,
            bathrooms: property.specs?.bathrooms || 0,
            area: property.specs?.area || 0,
            floor: property.specs?.floor,
            totalFloors: property.specs?.totalFloors,
            yearBuilt: property.specs?.yearBuilt,
            furnished: property.specs?.furnished || 'unfurnished',
          },
          features: property.features || [],
          images: property.images || [],
          status: property.status || 'draft',
          isNegotiable: property.isNegotiable || false,
          rentPeriod: property.rentPeriod,
          deposit: property.deposit,
        });
      }
    } catch (error: any) {
      console.error('Failed to fetch property:', error);
      toast.error(error.response?.data?.message || 'فشل تحميل بيانات العقار');
      navigate('/user/properties');
    } finally {
      setIsLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    if (id) fetchProperty();
  }, [id, fetchProperty]);

  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent as keyof PropertyEditData] as object,
          [child]: type === 'number' ? (value === '' ? 0 : Number(value)) : value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'number' ? (value === '' ? 0 : Number(value)) : value
      }));
    }
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: checked }));
  };

  const handleFeatureToggle = (featureId: string) => {
    setFormData(prev => {
      const features = prev.features.includes(featureId)
        ? prev.features.filter(f => f !== featureId)
        : [...prev.features, featureId];
      return { ...prev, features };
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    
    const files = Array.from(e.target.files);
    if (files.length + formData.images.length > 20) {
      toast.error('يمكنك رفع 20 صورة كحد أقصى');
      return;
    }
    
    setIsUploading(true);
    const uploadToast = toast.loading('جاري رفع الصور...');
    
    try {
      const formDataObj = new FormData();
      files.forEach(file => formDataObj.append('images', file));
      
      const response = await api.post(`/properties/${id}/images`, formDataObj, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      if (response.data.success) {
        setFormData(prev => ({ 
          ...prev, 
          images: [...prev.images, ...(response.data.images || [])] 
        }));
        toast.success('تم رفع الصور بنجاح', { id: uploadToast });
      }
    } catch (error: any) {
      console.error('Image upload failed:', error);
      toast.error(error.response?.data?.message || 'فشل رفع الصور', { id: uploadToast });
    } finally {
      setIsUploading(false);
    }
  };

  const handleImageDelete = async (index: number) => {
    if (!window.confirm('هل أنت متأكد من حذف هذه الصورة؟')) return;
    
    const deleteToast = toast.loading('جاري حذف الصورة...');
    try {
      await api.delete(`/properties/${id}/images/${index}`);
      setFormData(prev => ({
        ...prev,
        images: prev.images.filter((_, i) => i !== index)
      }));
      toast.success('تم حذف الصورة', { id: deleteToast });
    } catch (error: any) {
      console.error('Image delete failed:', error);
      toast.error(error.response?.data?.message || 'فشل حذف الصورة', { id: deleteToast });
    }
  };

  const validateBeforePublish = (): boolean => {
    if (!formData.title.trim()) {
      toast.error('عنوان العقار مطلوب');
      return false;
    }
    if (!formData.price || formData.price <= 0) {
      toast.error('السعر يجب أن يكون أكبر من 0');
      return false;
    }
    if (!formData.location.city) {
      toast.error('المدينة مطلوبة');
      return false;
    }
    if (!formData.location.area.trim()) {
      toast.error('المنطقة مطلوبة');
      return false;
    }
    if (!formData.specs.area || formData.specs.area <= 0) {
      toast.error('المساحة يجب أن تكون أكبر من 0');
      return false;
    }
    if (formData.images.length === 0) {
      toast.error('يجب وجود صورة واحدة على الأقل');
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    setIsSaving(true);
    const saveToast = toast.loading('جاري حفظ التغييرات...');
    
    try {
      const payload = {
        title: formData.title,
        description: formData.description,
        price: Number(formData.price),
        location: formData.location,
        specs: {
          rooms: Number(formData.specs.rooms),
          bathrooms: Number(formData.specs.bathrooms),
          area: Number(formData.specs.area),
          floor: formData.specs.floor ? Number(formData.specs.floor) : undefined,
          totalFloors: formData.specs.totalFloors ? Number(formData.specs.totalFloors) : undefined,
          yearBuilt: formData.specs.yearBuilt ? Number(formData.specs.yearBuilt) : undefined,
          furnished: formData.specs.furnished,
        },
        features: formData.features,
        isNegotiable: formData.isNegotiable,
        rentPeriod: formData.type === 'rent' ? formData.rentPeriod : undefined,
        deposit: formData.type === 'rent' ? Number(formData.deposit) || 0 : undefined,
      };

      await api.put(`/properties/${id}`, payload);
      toast.success('تم حفظ التغييرات بنجاح', { id: saveToast });
      navigate(`/properties/${id}`);
    } catch (error: any) {
      console.error('Save failed:', error);
      toast.error(error.response?.data?.message || 'فشل حفظ التغييرات', { id: saveToast });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!validateBeforePublish()) return;
    
    setIsPublishing(true);
    const publishToast = toast.loading('جاري نشر العقار...');
    
    try {
      await api.put(`/properties/${id}/publish`);
      setFormData(prev => ({ ...prev, status: 'published' }));
      toast.success('تم نشر العقار بنجاح!', { id: publishToast });
      navigate(`/properties/${id}`);
    } catch (error: any) {
      console.error('Publish failed:', error);
      toast.error(error.response?.data?.message || 'فشل نشر العقار', { id: publishToast });
    } finally {
      setIsPublishing(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    const deleteToast = toast.loading('جاري حذف العقار...');
    
    try {
      await api.delete(`/properties/${id}`);
      toast.success('تم حذف العقار بنجاح', { id: deleteToast });
      navigate('/user/properties');
    } catch (error: any) {
      console.error('Delete failed:', error);
      toast.error(error.response?.data?.message || 'فشل حذف العقار', { id: deleteToast });
    } finally {
      setIsDeleting(false);
      setIsDeleteModalOpen(false);
    }
  };

  // صلاحيات التعديل
  const canEdit = formData.status === 'draft' || formData.status === 'published';
  const canPublish = formData.status === 'draft' && canEdit;
  const showPublishWarning = formData.images.length === 0 || !formData.specs.area;

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <FormSkeleton />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white py-8" dir="rtl">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                  تعديل العقار
                </h1>
                <StatusBadge status={formData.status} />
              </div>
              <p className="text-gray-500 mt-1">
                {formData.status === 'draft' && '✏️ مسودة - قم بتعبئة البيانات ثم انشر العقار'}
                {formData.status === 'published' && '🌐 منشور - يمكنك تعديل المعلومات'}
                {formData.status !== 'draft' && formData.status !== 'published' && '🔒 لا يمكن تعديل هذا العقار حالياً'}
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              {canPublish && showPublishWarning && (
                <div className="hidden md:flex items-center gap-1 text-xs text-amber-600 bg-amber-50 px-3 py-2 rounded-xl">
                  <ExclamationTriangleIcon className="w-4 h-4" />
                  <span>أكمل البيانات أولاً</span>
                </div>
              )}
              
              <button
                onClick={() => setIsDeleteModalOpen(true)}
                className="px-4 py-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-xl font-bold transition-all text-sm disabled:opacity-50"
                disabled={!canEdit}
              >
                حذف العقار
              </button>
              
              {canPublish && (
                <button
                  onClick={handlePublish}
                  disabled={isPublishing || showPublishWarning}
                  className="px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-xl font-bold transition-all text-sm flex items-center gap-2 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isPublishing ? (
                    <>
                      <ArrowPathIcon className="w-4 h-4 animate-spin" />
                      جاري النشر...
                    </>
                  ) : (
                    <>
                      <PaperAirplaneIcon className="w-4 h-4" />
                      نشر العقار
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </motion.div>

        {/* Warning if cannot edit */}
        {!canEdit && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-800"
          >
            <div className="flex items-start gap-3">
              <ExclamationTriangleIcon className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold">لا يمكن تعديل هذا العقار</p>
                <p className="text-sm mt-1">
                  العقار في حالة "{formData.status}". يمكنك فقط عرض التفاصيل.
                </p>
                <button
                  onClick={() => navigate(`/properties/${id}`)}
                  className="mt-2 text-sm font-bold text-amber-700 hover:text-amber-800"
                >
                  عرض العقار →
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Main Form */}
        <div className="space-y-6">
          
          {/* Basic Info Section */}
          <FormSection 
            title="المعلومات الأساسية" 
            icon={DocumentTextIcon}
            isOpen={openSections.basic}
            onToggle={() => toggleSection('basic')}
          >
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  عنوان العقار <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                  placeholder="مثال: شقة فاخرة للبيع في دمشق"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    السعر (ل.س) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleChange}
                    disabled={!canEdit}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">نوع العقار</label>
                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                    disabled={!canEdit || formData.status === 'published'}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-60"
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
                  className="grid grid-cols-1 md:grid-cols-2 gap-5"
                >
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">فترة الإيجار</label>
                    <select
                      name="rentPeriod"
                      value={formData.rentPeriod || 'monthly'}
                      onChange={handleChange}
                      disabled={!canEdit}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-60"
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
                      value={formData.deposit || 0}
                      onChange={handleChange}
                      disabled={!canEdit}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-60"
                    />
                  </div>
                </motion.div>
              )}

              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="isNegotiable"
                    checked={formData.isNegotiable || false}
                    onChange={handleCheckboxChange}
                    disabled={!canEdit}
                    className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500 disabled:opacity-60"
                  />
                  <span className="text-sm text-gray-700">💰 السعر قابل للتفاوض</span>
                </label>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">الوصف</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  disabled={!canEdit}
                  rows={5}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none disabled:opacity-60"
                  placeholder="اكتب وصفاً تفصيلياً للعقار..."
                />
              </div>
            </div>
          </FormSection>

          {/* Location Section */}
          <FormSection 
            title="الموقع" 
            icon={MapPinIcon}
            isOpen={openSections.location}
            onToggle={() => toggleSection('location')}
          >
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    المدينة <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="location.city"
                    value={formData.location.city}
                    onChange={handleChange}
                    disabled={!canEdit}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-60"
                  >
                    {SYRIAN_CITIES.map(city => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    المنطقة / الحي <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="location.area"
                    value={formData.location.area}
                    onChange={handleChange}
                    disabled={!canEdit}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-60"
                    placeholder="مثال: المالكي"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">العنوان التفصيلي</label>
                <input
                  type="text"
                  name="location.address"
                  value={formData.location.address || ''}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-60"
                  placeholder="اسم الشارع، رقم البناء..."
                />
              </div>
            </div>
          </FormSection>

          {/* Details Section */}
          <FormSection 
            title="تفاصيل العقار" 
            icon={HomeModernIcon}
            isOpen={openSections.details}
            onToggle={() => toggleSection('details')}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  المساحة (م²) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  name="specs.area"
                  value={formData.specs.area}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">عدد الغرف</label>
                <input
                  type="number"
                  name="specs.rooms"
                  value={formData.specs.rooms}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">عدد الحمامات</label>
                <input
                  type="number"
                  name="specs.bathrooms"
                  value={formData.specs.bathrooms}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">الطابق</label>
                <input
                  type="number"
                  name="specs.floor"
                  value={formData.specs.floor || ''}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">عدد الطوابق</label>
                <input
                  type="number"
                  name="specs.totalFloors"
                  value={formData.specs.totalFloors || ''}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">سنة البناء</label>
                <input
                  type="number"
                  name="specs.yearBuilt"
                  value={formData.specs.yearBuilt || ''}
                  onChange={handleChange}
                  disabled={!canEdit}
                  min="1900"
                  max={new Date().getFullYear()}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">التأثيث</label>
                <select
                  name="specs.furnished"
                  value={formData.specs.furnished || 'unfurnished'}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-60"
                >
                  <option value="unfurnished">غير مفروش</option>
                  <option value="semi-furnished">نصف مفروش</option>
                  <option value="fully-furnished">مفروش بالكامل</option>
                </select>
              </div>
            </div>
          </FormSection>

          {/* Features Section */}
          <FormSection 
            title="الميزات والمرافق" 
            icon={CheckCircleIcon}
            isOpen={openSections.features}
            onToggle={() => toggleSection('features')}
          >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {AVAILABLE_FEATURES.map(feature => (
                <label
                  key={feature.id}
                  className={`flex items-center gap-3 p-3 border rounded-xl cursor-pointer transition-all ${
                    formData.features.includes(feature.id)
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-200 hover:bg-gray-50'
                  } ${!canEdit ? 'opacity-60 cursor-not-allowed' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={formData.features.includes(feature.id)}
                    onChange={() => handleFeatureToggle(feature.id)}
                    disabled={!canEdit}
                    className="sr-only"
                  />
                  <span className="text-lg">{feature.icon}</span>
                  <span className="text-sm">{feature.label}</span>
                </label>
              ))}
            </div>
          </FormSection>

          {/* Images Section */}
          <FormSection 
            title="صور العقار" 
            icon={PhotoIcon}
            isOpen={openSections.images}
            onToggle={() => toggleSection('images')}
          >
            <ImageSection 
              images={formData.images}
              onDelete={handleImageDelete}
              onUpload={handleImageUpload}
              isUploading={isUploading}
              canEdit={canEdit}
            />
          </FormSection>

        </div>

        {/* Save Button */}
        {canEdit && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 flex justify-end"
          >
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-bold hover:from-blue-700 hover:to-blue-800 transition-all shadow-md hover:shadow-lg flex items-center gap-2 disabled:opacity-70"
            >
              {isSaving ? (
                <>
                  <ArrowPathIcon className="w-5 h-5 animate-spin" />
                  جاري الحفظ...
                </>
              ) : (
                <>
                  <CheckCircleIcon className="w-5 h-5" />
                  حفظ التغييرات
                </>
              )}
            </button>
          </motion.div>
        )}

        {/* Delete Confirmation Modal */}
        <AnimatePresence>
          {isDeleteModalOpen && (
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
                  <h3 className="text-xl font-bold text-gray-900 mb-2">حذف العقار</h3>
                  <p className="text-gray-500 mb-4">
                    هل أنت متأكد من رغبتك في حذف هذا العقار نهائياً؟
                  </p>
                  <p className="text-xs text-red-500 mb-6">⚠️ لا يمكن التراجع عن هذا الإجراء</p>
                  
                  <div className="flex gap-3">
                    <button
                      onClick={() => setIsDeleteModalOpen(false)}
                      className="flex-1 py-3 border border-gray-200 text-gray-700 rounded-xl font-bold hover:bg-gray-50 transition-colors"
                    >
                      إلغاء
                    </button>
                    <button
                      onClick={handleDelete}
                      disabled={isDeleting}
                      className="flex-1 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors disabled:opacity-70 flex items-center justify-center gap-2"
                    >
                      {isDeleting ? (
                        <>
                          <ArrowPathIcon className="w-5 h-5 animate-spin" />
                          جاري الحذف...
                        </>
                      ) : (
                        'نعم، احذف'
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}

// أيقونة Archive مؤقتة
const ArchiveIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
  </svg>
);