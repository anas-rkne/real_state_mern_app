import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { 
  CheckCircleIcon, 
  XCircleIcon, 
  ChatBubbleLeftEllipsisIcon,
  PhoneIcon,
  EnvelopeIcon,
  BanknotesIcon,
  CheckBadgeIcon,
  ArrowPathIcon,
  HomeModernIcon,
  XMarkIcon,
  NoSymbolIcon,
  ClockIcon,
  UserIcon,
  CalendarIcon
} from '@heroicons/react/24/outline';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

// ✅ واجهات البيانات
interface PropertyOption {
  _id: string;
  title: string;
  status?: string;
}

interface InterestUser {
  _id: string;
  name: string;
  avatar?: string;
  phone?: string;
  email?: string;
}

interface PropertyInterest {
  _id: string;
  user: InterestUser;
  status: 'pending' | 'accepted' | 'rejected' | 'completed' | 'cancelled';
  message?: string;
  proposedPrice?: number;
  createdAt: string;
  property?: {
    _id: string;
    title: string;
  };
}

// ✅ Skeleton Component
const InterestSkeleton = () => (
  <div className="animate-pulse">
    {[1, 2].map((i) => (
      <div key={i} className="bg-white rounded-2xl border border-gray-100 p-6 mb-4">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
          <div className="flex-1">
            <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
            <div className="h-3 bg-gray-200 rounded w-24"></div>
          </div>
        </div>
        <div className="h-16 bg-gray-100 rounded-xl mb-4"></div>
        <div className="flex gap-3">
          <div className="h-10 bg-gray-200 rounded-xl flex-1"></div>
          <div className="h-10 bg-gray-200 rounded-xl flex-1"></div>
        </div>
      </div>
    ))}
  </div>
);

// ✅ Status Badge Component
const StatusBadge = ({ status }: { status: PropertyInterest['status'] }) => {
  const config = {
    accepted: { label: 'مقبول', color: 'bg-green-100 text-green-700', icon: CheckCircleIcon },
    pending: { label: 'قيد الانتظار', color: 'bg-amber-100 text-amber-700', icon: ClockIcon },
    rejected: { label: 'مرفوض', color: 'bg-red-100 text-red-700', icon: XCircleIcon },
    completed: { label: 'مكتمل', color: 'bg-blue-100 text-blue-700', icon: CheckBadgeIcon },
    cancelled: { label: 'ملغي', color: 'bg-gray-100 text-gray-500', icon: XMarkIcon },
  };
  
  const { label, color, icon: Icon } = config[status];
  
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-lg ${color}`}>
      <Icon className="w-3.5 h-3.5" />
      {label}
    </span>
  );
};

// ✅ Stat Card Component
const StatCard = ({ title, value, color, icon: Icon }: { title: string; value: number; color: string; icon: any }) => {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    amber: 'bg-amber-50 text-amber-600',
    green: 'bg-green-50 text-green-600',
    emerald: 'bg-emerald-50 text-emerald-600',
  };
  
  return (
    <div className={`p-4 rounded-xl ${colors[color as keyof typeof colors]} text-center`}>
      <div className="flex items-center justify-center mb-1">
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs mt-1">{title}</p>
    </div>
  );
};

// ✅ Interest Card Component
const InterestCard = ({ interest, onStatusChange, onReply, isUpdating }: {
  interest: PropertyInterest;
  onStatusChange: (id: string, status: PropertyInterest['status']) => void;
  onReply: (interest: PropertyInterest) => void;
  isUpdating: boolean;
}) => {
  const getBaseUrl = useCallback(() => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
    return apiUrl.replace('/api/v1', '');
  }, []);

  const getUserAvatar = useCallback(() => {
    if (interest.user.avatar) {
      const baseUrl = getBaseUrl();
      const avatarPath = interest.user.avatar.startsWith('/') ? interest.user.avatar : `/${interest.user.avatar}`;
      if (interest.user.avatar.startsWith('http')) return interest.user.avatar;
      return `${baseUrl}${avatarPath}`;
    }
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(interest.user.name)}&background=0D8ABC&color=fff&bold=true`;
  }, [interest.user, getBaseUrl]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      whileHover={{ y: -2 }}
      className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden hover:shadow-xl transition-all duration-300"
    >
      <div className="p-5 border-b border-gray-100">
        <div className="flex justify-between items-start gap-4 mb-3">
          <div className="flex items-center gap-3">
            <img 
              src={getUserAvatar()} 
              alt={interest.user.name}
              className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm"
              onError={(e) => {
                (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(interest.user.name)}&background=0D8ABC&color=fff`;
              }}
            />
            <div>
              <h3 className="font-bold text-gray-900">{interest.user.name}</h3>
              <div className="flex items-center gap-1 text-xs text-gray-400 mt-0.5">
                <CalendarIcon className="w-3 h-3" />
                <span>{new Date(interest.createdAt).toLocaleDateString('ar-SA')}</span>
              </div>
            </div>
          </div>
          <StatusBadge status={interest.status} />
        </div>
        
        {/* Message */}
        {interest.message && (
          <div className="bg-gradient-to-br from-gray-50 to-white rounded-xl p-4 mb-4 border border-gray-100">
            <p className="text-gray-700 text-sm leading-relaxed">💬 "{interest.message}"</p>
          </div>
        )}

        {/* Proposed Price */}
        {interest.proposedPrice && (
          <div className="flex items-center gap-2 text-amber-700 bg-amber-50 px-3 py-2 rounded-xl inline-flex mb-4">
            <BanknotesIcon className="w-4 h-4" />
            <span className="font-bold text-sm">
              السعر المقترح: {interest.proposedPrice.toLocaleString()} ل.س
            </span>
          </div>
        )}

        {/* Contact Info */}
        {(interest.user.phone || interest.user.email) && (
          <div className="flex flex-wrap gap-4 text-sm text-gray-500 mb-3 pt-2 border-t border-gray-100">
            {interest.user.phone && (
              <div className="flex items-center gap-1.5">
                <PhoneIcon className="w-4 h-4 text-gray-400" />
                <span dir="ltr" className="text-sm">{interest.user.phone}</span>
              </div>
            )}
            {interest.user.email && (
              <div className="flex items-center gap-1.5">
                <EnvelopeIcon className="w-4 h-4 text-gray-400" />
                <span className="text-sm">{interest.user.email}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="p-4 bg-gradient-to-r from-gray-50 to-white flex flex-wrap gap-2">
        {interest.status === 'pending' && (
          <>
            <button 
              onClick={() => onStatusChange(interest._id, 'accepted')}
              disabled={isUpdating}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-bold hover:from-green-600 hover:to-green-700 transition-all text-sm shadow-sm disabled:opacity-50"
            >
              {isUpdating ? (
                <ArrowPathIcon className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircleIcon className="w-4 h-4" />
              )}
              قبول
            </button>
            <button 
              onClick={() => onStatusChange(interest._id, 'rejected')}
              disabled={isUpdating}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-red-50 text-red-600 rounded-xl font-bold hover:bg-red-100 transition-all text-sm disabled:opacity-50"
            >
              <XCircleIcon className="w-4 h-4" />
              رفض
            </button>
          </>
        )}
        
        {interest.status === 'accepted' && (
          <button 
            onClick={() => onStatusChange(interest._id, 'completed')}
            disabled={isUpdating}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-bold hover:from-blue-600 hover:to-blue-700 transition-all text-sm shadow-sm disabled:opacity-50"
          >
            {isUpdating ? (
              <ArrowPathIcon className="w-4 h-4 animate-spin" />
            ) : (
              <CheckBadgeIcon className="w-4 h-4" />
            )}
            إكمال الصفقة
          </button>
        )}

        <button 
          onClick={() => onReply(interest)}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border border-gray-200 text-gray-700 rounded-xl font-bold hover:bg-white hover:border-blue-300 transition-all text-sm"
        >
          <ChatBubbleLeftEllipsisIcon className="w-4 h-4" />
          مراسلة
        </button>
      </div>
    </motion.div>
  );
};

export default function PropertyInterestsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('');
  const [interests, setInterests] = useState<PropertyInterest[]>([]);
  const [isLoadingProperties, setIsLoadingProperties] = useState(true);
  const [isLoadingInterests, setIsLoadingInterests] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Modal state
  const [isReplyModalOpen, setIsReplyModalOpen] = useState(false);
  const [selectedInterest, setSelectedInterest] = useState<PropertyInterest | null>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);

  // ✅ Stats
  const stats = useMemo(() => {
    const total = interests.length;
    const pending = interests.filter(i => i.status === 'pending').length;
    const accepted = interests.filter(i => i.status === 'accepted').length;
    const completed = interests.filter(i => i.status === 'completed').length;
    return { total, pending, accepted, completed };
  }, [interests]);

  // جلب عقارات المستخدم
  const fetchProperties = useCallback(async () => {
    setIsLoadingProperties(true);
    try {
      // ✅ استخدام المسار الصحيح
      const response = await api.get('/properties/user/my');
      
      if (response.data.success) {
        const props = response.data.data || [];
        setProperties(props);
        if (props.length > 0 && !selectedPropertyId) {
          setSelectedPropertyId(props[0]._id);
        }
      }
    } catch (error: any) {
      console.error('Failed to fetch properties:', error);
      toast.error(error.response?.data?.message || 'فشل تحميل العقارات');
    } finally {
      setIsLoadingProperties(false);
    }
  }, [selectedPropertyId]);

  useEffect(() => {
    fetchProperties();
  }, [fetchProperties]);

  // جلب طلبات الاهتمام للعقار المحدد
  const fetchInterests = useCallback(async () => {
    if (!selectedPropertyId) return;

    setIsLoadingInterests(true);
    try {
      const response = await api.get(`/interests/property/${selectedPropertyId}`);
      
      if (response.data.success) {
        setInterests(response.data.data || []);
      }
    } catch (error: any) {
      console.error('Failed to fetch interests:', error);
      toast.error(error.response?.data?.message || 'فشل تحميل طلبات الاهتمام');
      setInterests([]);
    } finally {
      setIsLoadingInterests(false);
    }
  }, [selectedPropertyId]);

  useEffect(() => {
    if (selectedPropertyId) {
      fetchInterests();
    }
  }, [selectedPropertyId, fetchInterests]);

  // تغيير حالة الطلب
  const handleStatusChange = async (id: string, newStatus: PropertyInterest['status']) => {
    let confirmMsg = '';
    if (newStatus === 'accepted') confirmMsg = '✅ هل أنت متأكد من قبول هذا الطلب؟ سيتم إشعار المستخدم.';
    if (newStatus === 'rejected') confirmMsg = '❌ هل أنت متأكد من رفض هذا الطلب؟';
    if (newStatus === 'completed') confirmMsg = '🎉 هل تمت الصفقة بنجاح؟ سيتم إغلاق الطلب.';
    
    if (confirmMsg && !window.confirm(confirmMsg)) return;

    setUpdatingId(id);
    try {
      await api.put(`/interests/${id}/status`, { newStatus });
      
      setInterests(prev => prev.map(int => 
        int._id === id ? { ...int, status: newStatus } : int
      ));
      toast.success('تم تحديث الحالة بنجاح');
    } catch (error: any) {
      console.error('Failed to update status:', error);
      toast.error(error.response?.data?.message || 'فشل تحديث الحالة');
    } finally {
      setUpdatingId(null);
    }
  };

  // فتح مودال الرد
  const openReplyModal = (interest: PropertyInterest) => {
    setSelectedInterest(interest);
    setReplyMessage('');
    setIsReplyModalOpen(true);
  };

  // إرسال الرد (عبر بدء محادثة)
  const handleStartConversation = async () => {
    if (!selectedInterest) return;
    
    setIsSendingReply(true);
    try {
      const response = await api.post('/conversations', {
        propertyId: selectedPropertyId,
        recipientId: selectedInterest.user._id,
        initialMessage: replyMessage || undefined
      });
      
      const convId = response.data.data?._id || response.data.conversationId;
      toast.success('تم بدء المحادثة بنجاح');
      setIsReplyModalOpen(false);
      
      // ✅ التوجيه إلى صفحة المحادثات
      navigate(`/user/messages?convId=${convId}`);
    } catch (error: any) {
      console.error('Failed to start conversation:', error);
      toast.error(error.response?.data?.message || 'فشل بدء المحادثة');
    } finally {
      setIsSendingReply(false);
    }
  };

  // الحصول على اسم العقار المحدد
  const selectedPropertyTitle = properties.find(p => p._id === selectedPropertyId)?.title;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white py-8" dir="rtl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8"
        >
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent flex items-center gap-2">
              <HomeModernIcon className="w-7 h-7 text-blue-600" />
              إدارة طلبات الاهتمام
            </h1>
            <p className="text-gray-500 mt-1">تابع وتواصل مع المهتمين بعقاراتك</p>
          </div>
        </motion.div>

        {/* Property Selector */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 mb-8"
        >
          <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
            <HomeModernIcon className="w-4 h-4 text-blue-600" />
            اختر العقار لعرض طلباته:
          </label>
          {isLoadingProperties ? (
            <div className="h-12 bg-gray-100 rounded-xl animate-pulse"></div>
          ) : properties.length === 0 ? (
            <div className="text-gray-500 py-3 text-center bg-gray-50 rounded-xl">
              <p>لا يوجد لديك عقارات حالياً.</p>
              <Link to="/user/properties/create" className="text-blue-600 hover:text-blue-700 font-medium inline-flex items-center gap-1 mt-1">
                أضف عقاراً جديداً
                <ArrowPathIcon className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <select
              value={selectedPropertyId}
              onChange={(e) => setSelectedPropertyId(e.target.value)}
              className="w-full md:w-2/3 lg:w-1/2 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all font-medium"
            >
              {properties.map(prop => (
                <option key={prop._id} value={prop._id}>{prop.title}</option>
              ))}
            </select>
          )}
        </motion.div>

        {/* Stats Summary */}
        {!isLoadingInterests && interests.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6"
          >
            <StatCard title="إجمالي الطلبات" value={stats.total} color="blue" icon={ChatBubbleLeftEllipsisIcon} />
            <StatCard title="قيد الانتظار" value={stats.pending} color="amber" icon={ClockIcon} />
            <StatCard title="مقبول" value={stats.accepted} color="green" icon={CheckCircleIcon} />
            <StatCard title="مكتمل" value={stats.completed} color="emerald" icon={CheckBadgeIcon} />
          </motion.div>
        )}

        {/* Interests List */}
        <div className="space-y-6">
          {isLoadingInterests ? (
            <InterestSkeleton />
          ) : interests.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-2xl shadow-lg border border-gray-100 p-12 text-center"
            >
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <ChatBubbleLeftEllipsisIcon className="w-10 h-10 text-gray-300" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">لا توجد طلبات اهتمام</h3>
              <p className="text-gray-500">
                {selectedPropertyTitle 
                  ? `لم يقم أحد بإرسال طلب اهتمام للعقار "${selectedPropertyTitle}" بعد.`
                  : 'لم تقم باختيار عقار بعد.'}
              </p>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <AnimatePresence>
                {interests.map((interest) => (
                  <InterestCard
                    key={interest._id}
                    interest={interest}
                    onStatusChange={handleStatusChange}
                    onReply={openReplyModal}
                    isUpdating={updatingId === interest._id}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Reply Modal */}
        <AnimatePresence>
          {isReplyModalOpen && selectedInterest && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
              >
                <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gradient-to-r from-gray-50 to-white">
                  <div className="flex items-center gap-2">
                    <UserIcon className="w-5 h-5 text-blue-600" />
                    <h3 className="text-lg font-bold text-gray-900">مراسلة {selectedInterest.user.name}</h3>
                  </div>
                  <button 
                    onClick={() => setIsReplyModalOpen(false)}
                    className="p-1 text-gray-400 hover:text-gray-600 rounded-full transition-colors"
                  >
                    <XMarkIcon className="w-6 h-6" />
                  </button>
                </div>
                
                <div className="p-6">
                  {selectedInterest.message && (
                    <div className="mb-4 p-4 bg-blue-50 rounded-xl border border-blue-100">
                      <p className="text-xs text-blue-600 font-bold mb-1">📨 رسالة المهتم:</p>
                      <p className="text-gray-700 text-sm">"{selectedInterest.message}"</p>
                    </div>
                  )}
                  
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    رسالتك <span className="text-gray-400 text-xs font-normal">(اختياري)</span>
                  </label>
                  <textarea
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    rows={4}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                    placeholder="اكتب رسالتك هنا..."
                  />
                  <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
                    <ChatBubbleLeftEllipsisIcon className="w-3 h-3" />
                    سيتم بدء محادثة مع المستخدم
                  </p>
                </div>
                
                <div className="p-6 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
                  <button
                    onClick={() => setIsReplyModalOpen(false)}
                    className="px-5 py-2.5 border border-gray-200 text-gray-700 rounded-xl font-bold hover:bg-white transition-colors"
                  >
                    إلغاء
                  </button>
                  <button
                    onClick={handleStartConversation}
                    disabled={isSendingReply}
                    className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-bold hover:from-blue-700 hover:to-blue-800 transition-all shadow-md disabled:opacity-70 flex items-center gap-2"
                  >
                    {isSendingReply ? (
                      <>
                        <ArrowPathIcon className="w-5 h-5 animate-spin" />
                        جاري البدء...
                      </>
                    ) : (
                      <>
                        <ChatBubbleLeftEllipsisIcon className="w-5 h-5" />
                        بدء محادثة
                      </>
                    )}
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