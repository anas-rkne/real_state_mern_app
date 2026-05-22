import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  MagnifyingGlassIcon,
  ChatBubbleLeftRightIcon,
  ArrowPathIcon,
  BellSlashIcon,
  BellIcon,
  BookmarkIcon,
  BookmarkSlashIcon,
  XMarkIcon,
  NoSymbolIcon,
  UsersIcon
} from '@heroicons/react/24/outline';
import api from '../services/api';
import socketService from '../services/socket';
import { useAuth } from '../context/AuthContext';
import ChatWindow from '../components/chat/ChatWindow';

// ==================== أنواع البيانات ====================

interface Participant {
  _id: string;
  name: string;
  avatar?: string;
  email?: string;
  role?: string;
}

interface PropertyInfo {
  _id: string;
  title: string;
  price: number;
  type: 'sale' | 'rent';
  thumbnail?: string;
  images?: string[];
  status?: string;
}

interface Conversation {
  _id: string;
  participants: Participant[];
  property: PropertyInfo;
  lastMessage?: string;
  lastMessageAt?: string;
  unreadCount: number;
  status: 'active' | 'closed' | 'archived';
  pinnedBy?: string[];
  mutedBy?: string[];
  createdAt: string;
  updatedAt: string;
}

interface PaginationData {
  currentPage: number;
  totalPages: number;
  totalResults: number;
  totalUnread: number;
}

// ✅ Skeleton Component
const ConversationSkeleton = () => (
  <div className="p-4 animate-pulse">
    <div className="flex gap-3">
      <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
      <div className="flex-1">
        <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
        <div className="h-3 bg-gray-200 rounded w-48 mb-1"></div>
        <div className="h-3 bg-gray-200 rounded w-40"></div>
      </div>
    </div>
  </div>
);

// ✅ Conversation Item Component with Animation
const ConversationItem = ({ 
  conversation, 
  isSelected, 
  isPinned, 
  isMuted, 
  unreadCount,
  otherParticipant,
  onClick,
  onPin,
  onMute,
  onClose,
  isLoading
}: {
  conversation: Conversation;
  isSelected: boolean;
  isPinned: boolean;
  isMuted: boolean;
  unreadCount: number;
  otherParticipant: Participant | null;
  onClick: () => void;
  onPin: () => void;
  onMute: () => void;
  onClose: () => void;
  isLoading: boolean;
}) => {
  const getUserAvatar = () => {
    if (!otherParticipant) return `https://ui-avatars.com/api/?name=User&background=0D8ABC&color=fff`;
    if (otherParticipant.avatar) {
      const baseURL = (import.meta.env.VITE_API_URL || 'http://localhost:5001').replace('/api/v1', '');
      if (otherParticipant.avatar === 'default-avatar.png') {
        return `${baseURL}/uploads/default-avatar.png`;
      }
      if (otherParticipant.avatar.startsWith('uploads/') || otherParticipant.avatar.startsWith('/uploads/')) {
        return `${baseURL}/${otherParticipant.avatar.replace(/^\//, '')}`;
      }
      if (!otherParticipant.avatar.includes('/')) {
        return `${baseURL}/uploads/profiles/${otherParticipant.avatar}`;
      }
      if (otherParticipant.avatar.startsWith('http')) return otherParticipant.avatar;
      return `${baseURL}/${otherParticipant.avatar}`;
    }
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(otherParticipant.name)}&background=0D8ABC&color=fff&bold=true`;
  };

  const formatTime = (dateString?: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'الآن';
    if (diffMins < 60) return `منذ ${diffMins} د`;
    if (diffHours < 24) return `منذ ${diffHours} س`;
    if (diffDays === 1) return 'أمس';
    if (diffDays < 7) return `منذ ${diffDays} ي`;
    return date.toLocaleDateString('ar-SA', { month: 'short', day: 'numeric' });
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      whileHover={{ backgroundColor: 'rgba(243, 244, 246, 0.5)' }}
      onClick={onClick}
      className={`group relative p-4 transition-all duration-200 cursor-pointer ${
        isSelected ? 'bg-gradient-to-r from-blue-50 to-white border-r-4 border-blue-500' : ''
      } ${isPinned ? 'bg-amber-50/30' : ''}`}
    >
      <div className="flex gap-3">
        {/* صورة المشارك */}
        <div className="relative flex-shrink-0">
          <img
            src={getUserAvatar()}
            alt={otherParticipant?.name}
            className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm"
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(otherParticipant?.name || 'User')}&background=0D8ABC&color=fff`;
            }}
          />
          {unreadCount > 0 && (
            <motion.span 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute -top-1 -right-1 bg-gradient-to-r from-red-500 to-red-600 text-white text-[10px] font-bold min-w-[18px] h-5 rounded-full flex items-center justify-center px-1 border-2 border-white shadow-sm"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </motion.span>
          )}
        </div>
        
        {/* محتوى المحادثة */}
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-baseline mb-1">
            <h3 className={`font-bold truncate ${unreadCount > 0 ? 'text-gray-900' : 'text-gray-700'}`}>
              {otherParticipant?.name || 'مستخدم'}
              {conversation.status === 'closed' && (
                <span className="text-xs text-gray-400 font-normal mr-2">(مغلقة)</span>
              )}
            </h3>
            <span className="text-xs text-gray-400 whitespace-nowrap mr-2">
              {formatTime(conversation.lastMessageAt)}
            </span>
          </div>
          
          {/* معلومات العقار */}
          {conversation.property && (
            <div className="flex items-center gap-1 mb-1">
              <img
                src={conversation.property.thumbnail || conversation.property.images?.[0] || `https://picsum.photos/seed/${conversation.property._id}/16/16`}
                alt=""
                className="w-3.5 h-3.5 rounded object-cover"
              />
              <p className="text-xs text-gray-500 truncate">
                {conversation.property.title}
              </p>
            </div>
          )}
          
          {/* آخر رسالة */}
          <p className={`text-sm truncate ${unreadCount > 0 ? 'font-semibold text-gray-900' : 'text-gray-500'}`}>
            {conversation.lastMessage || '✨ ابدأ المحادثة...'}
          </p>
        </div>
        
        {/* أزرار الإجراءات */}
        <div className="absolute left-3 top-1/2 -translate-y-1/2 hidden group-hover:flex gap-1 bg-white/95 backdrop-blur-sm rounded-xl p-1 shadow-md border border-gray-100">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => { e.stopPropagation(); onPin(); }}
            disabled={isLoading}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-all disabled:opacity-50"
            title={isPinned ? 'إلغاء التثبيت' : 'تثبيت'}
          >
            {isPinned ? (
              <BookmarkSlashIcon className="w-4 h-4 text-amber-500" />
            ) : (
              <BookmarkIcon className="w-4 h-4 text-gray-400" />
            )}
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => { e.stopPropagation(); onMute(); }}
            disabled={isLoading}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-all disabled:opacity-50"
            title={isMuted ? 'إلغاء الكتم' : 'كتم'}
          >
            {isMuted ? (
              <BellSlashIcon className="w-4 h-4 text-gray-500" />
            ) : (
              <BellIcon className="w-4 h-4 text-gray-400" />
            )}
          </motion.button>
          
          {conversation.status === 'active' && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={(e) => { e.stopPropagation(); onClose(); }}
              disabled={isLoading}
              className="p-1.5 rounded-lg hover:bg-gray-100 transition-all disabled:opacity-50"
              title="إغلاق المحادثة"
            >
              <XMarkIcon className="w-4 h-4 text-gray-400" />
            </motion.button>
          )}
        </div>
      </div>
      
      {/* علامات التثبيت والكتم */}
      <div className="absolute top-2 left-2 flex gap-1">
        {isPinned && (
          <span className="text-amber-500 text-xs" title="مثبتة">📌</span>
        )}
        {isMuted && (
          <span className="text-gray-400 text-xs" title="مكتومة">🔇</span>
        )}
        {conversation.status === 'closed' && (
          <span className="text-gray-400 text-xs" title="مغلقة">🔒</span>
        )}
      </div>
    </motion.div>
  );
};

export default function ConversationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  // حالة البيانات
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(
    searchParams.get('convId')
  );
  const [isLoading, setIsLoading] = useState(true);
  const [pagination, setPagination] = useState<PaginationData>({
    currentPage: 1,
    totalPages: 1,
    totalResults: 0,
    totalUnread: 0
  });
  
  // حالة البحث والفلترة
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'closed' | 'archived'>('active');
  const [showOnlyUnread, setShowOnlyUnread] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  
  // حالة الإجراءات
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  
    const scrollContainerRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<number | null>(null);
  
  // ==================== دوال مساعدة ====================
  
  const getOtherParticipant = useCallback((conversation: Conversation): Participant | null => {
    const userId = user?.id || user?._id;
    return conversation.participants.find(p => p._id !== userId) || conversation.participants[0] || null;
  }, [user?.id, user?._id]);
  
  const isPinned = useCallback((conversation: Conversation): boolean => {
    return conversation.pinnedBy?.includes(user?.id || user?._id || '') || false;
  }, [user?.id, user?._id]);
  
  const isMuted = useCallback((conversation: Conversation): boolean => {
    return conversation.mutedBy?.includes(user?.id || user?._id || '') || false;
  }, [user?.id, user?._id]);
  
  // ==================== جلب البيانات ====================
  
  const fetchConversations = useCallback(async (page: number = 1, append: boolean = false) => {
    if (append) {
      setIsLoadingMore(true);
    } else {
      setIsLoading(true);
    }
    
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        status: statusFilter !== 'all' ? statusFilter : 'all'
      });
      
      if (searchQuery) params.append('search', searchQuery);
      
      const response = await api.get(`/conversations?${params.toString()}`);
      
      if (response.data.success) {
        const newConversations = response.data.data || [];
        const totalUnread = response.data.totalUnread || 0;
        
        if (append) {
          setConversations(prev => [...prev, ...newConversations]);
        } else {
          setConversations(newConversations);
        }
        
        setPagination({
          currentPage: response.data.pagination?.currentPage || page,
          totalPages: response.data.pagination?.totalPages || 1,
          totalResults: response.data.total || 0,
          totalUnread
        });
        
        setHasMore(page < (response.data.pagination?.totalPages || 1));
      }
    } catch (error: any) {
      console.error('Failed to fetch conversations:', error);
      toast.error(error.response?.data?.message || 'فشل تحميل المحادثات');
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, [statusFilter, searchQuery]);
  
  // ==================== إجراءات المحادثات ====================
  
  const handlePin = useCallback(async (conversationId: string, currentPinned: boolean) => {
    setActionLoadingId(conversationId);
    try {
      if (currentPinned) {
        await api.put(`/conversations/${conversationId}/unpin`);
        toast.success('تم إلغاء تثبيت المحادثة');
      } else {
        await api.put(`/conversations/${conversationId}/pin`);
        toast.success('تم تثبيت المحادثة');
      }
      await fetchConversations(1, false);
    } catch (error: any) {
      console.error('Failed to pin/unpin conversation:', error);
      toast.error(error.response?.data?.message || 'فشل تحديث حالة التثبيت');
    } finally {
      setActionLoadingId(null);
    }
  }, [fetchConversations]);
  
  const handleMute = useCallback(async (conversationId: string, currentMuted: boolean) => {
    setActionLoadingId(conversationId);
    try {
      if (currentMuted) {
        await api.put(`/conversations/${conversationId}/unmute`);
        toast.success('تم إلغاء كتم المحادثة');
      } else {
        await api.put(`/conversations/${conversationId}/mute`);
        toast.success('تم كتم المحادثة');
      }
      await fetchConversations(1, false);
    } catch (error: any) {
      console.error('Failed to mute/unmute conversation:', error);
      toast.error(error.response?.data?.message || 'فشل تحديث حالة الكتم');
    } finally {
      setActionLoadingId(null);
    }
  }, [fetchConversations]);
  
  const handleClose = useCallback(async (conversationId: string) => {
    if (!window.confirm('⚠️ هل أنت متأكد من إغلاق هذه المحادثة؟\n\nيمكنك إعادة فتحها لاحقاً.')) return;
    
    setActionLoadingId(conversationId);
    try {
      await api.put(`/conversations/${conversationId}/close`);
      toast.success('تم إغلاق المحادثة');
      await fetchConversations(1, false);
      if (selectedConversationId === conversationId) {
        setSelectedConversationId(null);
        setSearchParams({});
      }
    } catch (error: any) {
      console.error('Failed to close conversation:', error);
      toast.error(error.response?.data?.message || 'فشل إغلاق المحادثة');
    } finally {
      setActionLoadingId(null);
    }
  }, [fetchConversations, selectedConversationId, setSearchParams]);
  
  // ==================== Socket.IO ====================
  
  useEffect(() => {
    const handleNewMessage = (data: { conversationId: string; message: any }) => {
      fetchConversations(1, false);
      
      if (selectedConversationId !== data.conversationId) {
        toast('📨 رسالة جديدة', {
          duration: 4000,
          icon: '💬',
          style: { background: '#3B82F6', color: '#fff', borderRadius: '12px' }
        });
      }
    };
    
    const handleConversationClosed = (data: { conversationId: string; closedBy: string }) => {
      fetchConversations(1, false);
      if (selectedConversationId === data.conversationId) {
        toast('🔒 تم إغلاق هذه المحادثة', { duration: 3000, icon: '🔒' });
      }
    };
    
    const unsub1 = socketService.on('new_message', handleNewMessage);
    const unsub2 = socketService.on('conversation_closed', handleConversationClosed);
    
    return () => {
      unsub1();
      unsub2();
    };
  }, [selectedConversationId, fetchConversations]);
  
  // ==================== تأثيرات جانبية ====================
  
  // تحميل البيانات الأولية
  useEffect(() => {
    fetchConversations(1, false);
  }, [statusFilter, searchQuery, fetchConversations]);
  
  // مزامنة المحادثة المحددة مع URL
  useEffect(() => {
    if (selectedConversationId) {
      setSearchParams({ convId: selectedConversationId });
    } else {
      setSearchParams({});
    }
  }, [selectedConversationId, setSearchParams]);
  
  // معالج التمرير مع throttle
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    if (scrollTimeoutRef.current) return;
    
    scrollTimeoutRef.current = setTimeout(() => {
      const target = e.target as HTMLDivElement;
      if (target.scrollTop + target.clientHeight >= target.scrollHeight - 100 && hasMore && !isLoadingMore) {
        fetchConversations(pagination.currentPage + 1, true);
      }
      scrollTimeoutRef.current = null;
    }, 100);
  }, [hasMore, isLoadingMore, pagination.currentPage, fetchConversations]);
  
  // تنظيف timeout عند إلغاء تحميل المكون
  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);
  
  // ==================== فلترة وترتيب المحادثات ====================
  
  const filteredConversations = useMemo(() => {
    let filtered = conversations;
    
    if (showOnlyUnread) {
      filtered = filtered.filter(conv => conv.unreadCount > 0);
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(conv => {
        const other = getOtherParticipant(conv);
        return other?.name?.toLowerCase().includes(query) ||
               conv.property?.title?.toLowerCase().includes(query);
      });
    }
    
    return filtered;
  }, [conversations, showOnlyUnread, searchQuery, getOtherParticipant]);
  
  const sortedConversations = useMemo(() => {
    return [...filteredConversations].sort((a, b) => {
      const aPinned = isPinned(a);
      const bPinned = isPinned(b);
      if (aPinned && !bPinned) return -1;
      if (!aPinned && bPinned) return 1;
      return new Date(b.lastMessageAt || 0).getTime() - new Date(a.lastMessageAt || 0).getTime();
    });
  }, [filteredConversations, isPinned]);
  
  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setStatusFilter('active');
    setShowOnlyUnread(false);
    setSelectedConversationId(null);
  }, []);
  
  // ==================== العرض ====================
  
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" dir="rtl">
      
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent flex items-center gap-2">
              <ChatBubbleLeftRightIcon className="w-7 h-7 text-blue-600" />
              المحادثات
            </h1>
            <p className="text-gray-500 mt-1">تواصل مع الوكلاء والمهتمين بعقاراتك</p>
          </div>
          {pagination.totalUnread > 0 && (
            <motion.div 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="bg-gradient-to-r from-red-500 to-red-600 text-white px-4 py-2 rounded-full text-sm font-bold shadow-md"
            >
              {pagination.totalUnread} محادثات غير مقروءة
            </motion.div>
          )}
        </div>
      </motion.div>
      
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden flex h-[calc(100vh-220px)] min-h-[500px]">
        
        {/* ==================== القائمة الجانبية ==================== */}
        <div className={`w-full md:w-80 lg:w-96 border-l border-gray-100 flex flex-col ${selectedConversationId ? 'hidden md:flex' : 'flex'}`}>
          
          {/* شريط البحث والفلترة */}
          <div className="p-4 border-b border-gray-100 space-y-3">
            <div className="relative">
              <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="ابحث في المحادثات..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pr-10 pl-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm transition-all"
              />
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:text-blue-600 hover:border-blue-200 transition-all"
              >
                {isFilterOpen ? 'إخفاء الفلاتر' : 'عرض الفلاتر'}
              </button>
              
              <button
                onClick={() => setShowOnlyUnread(!showOnlyUnread)}
                className={`px-3 py-2 rounded-xl text-sm font-bold transition-all ${
                  showOnlyUnread 
                    ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-sm' 
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                غير مقروءة فقط
              </button>
              
              {(searchQuery || statusFilter !== 'active' || showOnlyUnread) && (
                <button
                  onClick={resetFilters}
                  className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-xl text-sm font-medium transition-all"
                >
                  إعادة ضبط
                </button>
              )}
            </div>
            
            <AnimatePresence>
              {isFilterOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="pt-3 border-t border-gray-100"
                >
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="active">المحادثات النشطة</option>
                    <option value="all">جميع المحادثات</option>
                    <option value="closed">المغلقة</option>
                    <option value="archived">المؤرشفة</option>
                  </select>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          {/* قائمة المحادثات */}
          <div 
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto scrollbar-thin scrollbar-track-gray-100 scrollbar-thumb-gray-300"
          >
            {isLoading ? (
              <div className="divide-y divide-gray-100">
                {[...Array(5)].map((_, i) => (
                  <ConversationSkeleton key={i} />
                ))}
              </div>
            ) : sortedConversations.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-8 text-center"
              >
                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <ChatBubbleLeftRightIcon className="w-10 h-10 text-gray-300" />
                </div>
                <p className="text-gray-500 font-medium">لا توجد محادثات</p>
                <p className="text-sm text-gray-400 mt-1">ابدأ محادثة من صفحة عقار</p>
              </motion.div>
            ) : (
              <AnimatePresence>
                {sortedConversations.map((conv) => {
                  const other = getOtherParticipant(conv);
                  const pinned = isPinned(conv);
                  const muted = isMuted(conv);
                  const unreadCount = conv.unreadCount || 0;
                  
                  return (
                    <ConversationItem
                      key={conv._id}
                      conversation={conv}
                      isSelected={selectedConversationId === conv._id}
                      isPinned={pinned}
                      isMuted={muted}
                      unreadCount={unreadCount}
                      otherParticipant={other}
                      onClick={() => setSelectedConversationId(conv._id)}
                      onPin={() => handlePin(conv._id, pinned)}
                      onMute={() => handleMute(conv._id, muted)}
                      onClose={() => handleClose(conv._id)}
                      isLoading={actionLoadingId === conv._id}
                    />
                  );
                })}
              </AnimatePresence>
            )}
            
            {/* مؤشر تحميل المزيد */}
            {isLoadingMore && (
              <div className="p-4 flex justify-center">
                <ArrowPathIcon className="w-6 h-6 text-blue-600 animate-spin" />
              </div>
            )}
          </div>
        </div>
        
        {/* ==================== نافذة المحادثة ==================== */}
        <div className={`flex-1 flex flex-col bg-gradient-to-br from-gray-50 to-white ${!selectedConversationId ? 'hidden md:flex' : 'flex'}`}>
          {selectedConversationId ? (
            <>
              {/* زر العودة للجوال */}
              <div className="md:hidden p-3 bg-white border-b border-gray-100 flex items-center gap-3 sticky top-0 z-10">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setSelectedConversationId(null)}
                  className="p-2 -mr-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-all"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                  </svg>
                </motion.button>
                <span className="font-bold text-gray-900">العودة للمحادثات</span>
              </div>
              
              {/* نافذة المحادثة */}
              <div className="flex-1 relative h-full">
                <ChatWindow
                  conversationId={selectedConversationId}
                  onClose={() => setSelectedConversationId(null)}
                  onMessageSent={() => fetchConversations(1, false)}
                />
              </div>
            </>
          ) : (
            /* حالة عدم وجود محادثة محددة */
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex-1 flex flex-col items-center justify-center p-8 text-center"
            >
              <div className="w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mb-6 shadow-inner">
                <ChatBubbleLeftRightIcon className="w-12 h-12 text-gray-400" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">رسائلك في مكان واحد</h3>
              <p className="text-gray-500 max-w-sm">
                اختر محادثة من القائمة الجانبية لعرض الرسائل أو ابدأ محادثة جديدة من صفحة العقار.
              </p>
              <div className="mt-8 flex gap-6 text-sm">
                <div className="flex items-center gap-2 text-gray-400">
                  <BookmarkIcon className="w-4 h-4" />
                  <span>تثبيت</span>
                </div>
                <div className="flex items-center gap-2 text-gray-400">
                  <BellSlashIcon className="w-4 h-4" />
                  <span>كتم</span>
                </div>
                <div className="flex items-center gap-2 text-gray-400">
                  <XMarkIcon className="w-4 h-4" />
                  <span>إغلاق</span>
                </div>
              </div>
            </motion.div>
          )}
        </div>
        
      </div>
    </div>
  );
}