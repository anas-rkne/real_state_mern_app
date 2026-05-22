import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import {
  ChatBubbleLeftRightIcon,
  MagnifyingGlassIcon,
  ArrowRightIcon,
  ArrowPathIcon,
  BellSlashIcon,
  BellIcon,
  XMarkIcon,
  FunnelIcon,
  BookmarkIcon,
  BookmarkSlashIcon,
} from '@heroicons/react/24/outline';
import ChatWindow from '../components/chat/ChatWindow';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import socketService from '../services/socket';

// ==================== TYPES ====================

interface ConversationParticipant {
  _id: string;
  name: string;
  avatar?: string;
  email?: string;
}

interface ConversationProperty {
  _id: string;
  title: string;
  images?: string[];
  thumbnail?: string;
  status?: string;
}

interface Conversation {
  _id: string;
  participants: ConversationParticipant[];
  property?: ConversationProperty;
  lastMessage?: string;
  lastMessageAt?: string;
  unreadCount: number;
  pinnedBy: string[];
  mutedBy: string[];
  status: 'active' | 'closed' | 'archived';
  createdAt: string;
  updatedAt: string;
}

type FilterStatus = 'all' | 'active' | 'closed' | 'archived';

interface SocketMessageData {
  conversationId: string;
  senderId: string;
  lastMessage: string;
  lastMessageAt: string;
}

interface FetchResult {
  data: Conversation[];
  totalUnread: number;
  total: number;
  hasMore: boolean;
  requestId: number;
}

// ==================== CONSTANTS ====================

const PAGE_SIZE = 20;
const SCROLL_THRESHOLD = 200;
const DEBOUNCE_DELAY = 300;
const CACHE_KEY = 'conversations_cache';
const SELECTED_ID_KEY = 'selected_conversation_id';

// ==================== UTILITIES ====================

const getBaseUrl = () => {
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
  return apiUrl.replace('/api/v1', '');
};

const getUserAvatar = (participant: ConversationParticipant | null): string => {
  if (!participant) return `https://ui-avatars.com/api/?name=User&background=0D8ABC&color=fff`;

  if (participant.avatar) {
    const baseUrl = getBaseUrl();
    if (participant.avatar === 'default-avatar.png')
      return `${baseUrl}/uploads/default-avatar.png`;
    if (participant.avatar.startsWith('uploads/') || participant.avatar.startsWith('/uploads/')) {
      return `${baseUrl}/${participant.avatar.replace(/^\//, '')}`;
    }
    if (!participant.avatar.includes('/'))
      return `${baseUrl}/uploads/profiles/${participant.avatar}`;
    if (participant.avatar.startsWith('http')) return participant.avatar;
    return `${baseUrl}/${participant.avatar}`;
  }

  return `https://ui-avatars.com/api/?name=${encodeURIComponent(participant.name)}&background=0D8ABC&color=fff&bold=true`;
};

const getPropertyImage = (conversation: Conversation): string => {
  const baseUrl = getBaseUrl();
  const img = conversation.property?.thumbnail || conversation.property?.images?.[0];
  if (!img) return `https://picsum.photos/seed/${conversation.property?._id || 'property'}/100/100`;
  if (img.startsWith('http')) return img;
  return `${baseUrl}/${img.replace(/^\//, '')}`;
};

const formatTime = (dateString?: string): string => {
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

// ✅ حفظ/استعادة الكاش
const saveToCache = (conversations: Conversation[], totalUnread: number, totalResults: number) => {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({
      conversations,
      totalUnread,
      totalResults,
      timestamp: Date.now(),
    }));
  } catch (e) {
    console.warn('Failed to save to cache:', e);
  }
};

const loadFromCache = () => {
  try {
    const cached = sessionStorage.getItem(CACHE_KEY);
    if (cached) {
      const data = JSON.parse(cached);
      // Cache valid for 5 minutes
      if (Date.now() - data.timestamp < 5 * 60 * 1000) {
        return data;
      }
    }
  } catch (e) {
    console.warn('Failed to load from cache:', e);
  }
  return null;
};

// ==================== CUSTOM HOOKS ====================

// ✅ Hook لإدارة الـ AbortController مع request tracking
function useRequestManager() {
  const abortControllersRef = useRef<Map<string, AbortController>>(new Map());
  const currentRequestIdRef = useRef(0);

  const createRequest = useCallback((key: string) => {
    // Cancel previous request with same key
    if (abortControllersRef.current.has(key)) {
      abortControllersRef.current.get(key)?.abort();
      abortControllersRef.current.delete(key);
    }
    
    const controller = new AbortController();
    abortControllersRef.current.set(key, controller);
    const requestId = ++currentRequestIdRef.current;
    
    return { signal: controller.signal, requestId };
  }, []);

  const completeRequest = useCallback((key: string) => {
    abortControllersRef.current.delete(key);
  }, []);

  const cancelAll = useCallback(() => {
    abortControllersRef.current.forEach(controller => controller.abort());
    abortControllersRef.current.clear();
  }, []);

  useEffect(() => cancelAll, [cancelAll]);

  return { createRequest, completeRequest, cancelAll, getCurrentRequestId: () => currentRequestIdRef.current };
}

// ✅ Hook لجلب المحادثات مع منع race conditions
function useConversationsFetcher() {
  const { createRequest, completeRequest } = useRequestManager();
  const isFetchingRef = useRef(false);
  const isMountedRef = useRef(true);
  const lastRequestIdRef = useRef(0);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const fetchConversations = useCallback(
    async (
      page: number,
      status: string,
      searchQuery: string,
      append: boolean = false
    ): Promise<FetchResult | null> => {
      if (isFetchingRef.current) return null;

      isFetchingRef.current = true;

      const requestKey = `fetch_${page}_${status}_${searchQuery}`;
      const { signal, requestId } = createRequest(requestKey);
      lastRequestIdRef.current = requestId;

      try {
        const params = new URLSearchParams({
          page: page.toString(),
          limit: PAGE_SIZE.toString(),
          status: status !== 'all' ? status : 'all',
        });
        if (searchQuery) params.append('search', searchQuery);

        const response = await api.get<{
          success: boolean;
          data: Conversation[];
          totalUnread: number;
          total: number;
          pagination: { totalPages: number };
        }>(`/conversations?${params.toString()}`, { signal });

        if (!isMountedRef.current) return null;

        // ✅ منع stale responses (race condition fix)
        if (lastRequestIdRef.current !== requestId) {
          console.log('Skipping stale response', { current: lastRequestIdRef.current, response: requestId });
          return null;
        }

        if (response.data.success) {
          return {
            data: response.data.data,
            totalUnread: response.data.totalUnread,
            total: response.data.total,
            hasMore: page < (response.data.pagination?.totalPages || 1),
            requestId,
          };
        }
        return null;
      } finally {
        if (isMountedRef.current) {
          isFetchingRef.current = false;
          completeRequest(requestKey);
        }
      }
    },
    [createRequest, completeRequest]
  );

  return { fetchConversations };
}

// ✅ Hook لإدارة حالة المحادثات مع تحديثات محسنة
function useConversationsState() {
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    const cached = loadFromCache();
    return cached?.conversations || [];
  });
  const [totalUnread, setTotalUnread] = useState(() => {
    const cached = loadFromCache();
    return cached?.totalUnread || 0;
  });
  const [totalResults, setTotalResults] = useState(() => {
    const cached = loadFromCache();
    return cached?.totalResults || 0;
  });
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [isInitialized, setIsInitialized] = useState(false);

  // ✅ تحديث محادثة محلياً
  const updateConversation = useCallback(
    (conversationId: string, updater: (conv: Conversation) => Conversation) => {
      setConversations(prev => {
        const newConversations = prev.map(conv =>
          conv._id === conversationId ? updater(conv) : conv
        );
        saveToCache(newConversations, totalUnread, totalResults);
        return newConversations;
      });
    },
    [totalUnread, totalResults]
  );

  // ✅ إضافة محادثات جديدة مع منع التكرار
  const appendConversations = useCallback((newConversations: Conversation[]) => {
    setConversations(prev => {
      const existingIds = new Set(prev.map(c => c._id));
      const uniqueNew = newConversations.filter(c => !existingIds.has(c._id));
      const updated = [...prev, ...uniqueNew];
      saveToCache(updated, totalUnread, totalResults);
      return updated;
    });
  }, [totalUnread, totalResults]);

  // ✅ استبدال كل المحادثات
  const setConversationsList = useCallback((
    newConversations: Conversation[],
    newTotalUnread: number,
    newTotalResults: number,
    newHasMore: boolean
  ) => {
    setConversations(newConversations);
    setTotalUnread(newTotalUnread);
    setTotalResults(newTotalResults);
    setHasMore(newHasMore);
    saveToCache(newConversations, newTotalUnread, newTotalResults);
    setIsInitialized(true);
  }, []);

  // ✅ تحديث عند استلام رسالة جديدة
  const onNewMessage = useCallback((
    conversationId: string,
    lastMessage: string,
    lastMessageAt: string,
    isFromMe: boolean
  ) => {
    setConversations(prev => {
      const index = prev.findIndex(c => c._id === conversationId);
      if (index === -1) return prev;

      const updatedConv = {
        ...prev[index],
        lastMessage,
        lastMessageAt,
        unreadCount: isFromMe ? prev[index].unreadCount : prev[index].unreadCount + 1,
      };

      const newList = [...prev];
      newList[index] = updatedConv;

      // ✅ إعادة الترتيب (المحادثة المحدثة للأعلى)
      if (index !== 0) {
        newList.splice(index, 1);
        newList.unshift(updatedConv);
      }

      if (!isFromMe) {
        setTotalUnread((u: number) => u + 1);
      }

      saveToCache(newList, isFromMe ? totalUnread : totalUnread + 1, totalResults);
      return newList;
    });
  }, [totalUnread, totalResults]);

  // ✅ تصفير unread count
  const resetUnread = useCallback((conversationId: string) => {
    setConversations(prev => {
      let oldUnread = 0;
      const updated = prev.map(conv => {
        if (conv._id === conversationId) {
          oldUnread = conv.unreadCount;
          return { ...conv, unreadCount: 0 };
        }
        return conv;
      });
      if (oldUnread > 0) {
        setTotalUnread((current: number) => Math.max(0, current - oldUnread));
      }
      saveToCache(updated, totalUnread - oldUnread, totalResults);
      return updated;
    });
  }, [totalUnread, totalResults]);

  return {
    conversations,
    totalUnread,
    totalResults,
    hasMore,
    currentPage,
    setCurrentPage,
    isInitialized,
    updateConversation,
    appendConversations,
    setConversationsList,
    onNewMessage,
    resetUnread,
  };
}

// ✅ Hook لإدارة الفلاتر والبحث مع debounce
function useConversationFilters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [statusFilter, setStatusFilter] = useState<FilterStatus>(
    (searchParams.get('status') as FilterStatus) || 'active'
  );
  const [showOnlyUnread, setShowOnlyUnread] = useState(
    searchParams.get('unread') === 'true'
  );
  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get('q') || '');
  const [showFilters, setShowFilters] = useState(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // ✅ Debounce search
  useEffect(() => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, DEBOUNCE_DELAY);
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [searchInput]);

  // ✅ Sync filters to URL
  useEffect(() => {
    const params = new URLSearchParams();
    if (statusFilter !== 'active') params.set('status', statusFilter);
    if (showOnlyUnread) params.set('unread', 'true');
    if (debouncedSearch) params.set('q', debouncedSearch);
    setSearchParams(params, { replace: true });
  }, [statusFilter, showOnlyUnread, debouncedSearch, setSearchParams]);

  const resetFilters = useCallback(() => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('active');
    setShowOnlyUnread(false);
  }, []);

  const hasActiveFilters = statusFilter !== 'active' || showOnlyUnread || debouncedSearch !== '';

  return {
    statusFilter,
    setStatusFilter,
    showOnlyUnread,
    setShowOnlyUnread,
    searchInput,
    setSearchInput,
    debouncedSearch,
    showFilters,
    setShowFilters,
    resetFilters,
    hasActiveFilters,
  };
}

// ✅ Hook لإدارة الـ Socket.IO مع refs لمنع stale closures
function useConversationSocket(
  onNewMessage: (data: SocketMessageData) => void,
  onConversationClosed: (conversationId: string) => void
) {
  const callbacksRef = useRef({ onNewMessage, onConversationClosed });

  useEffect(() => {
    callbacksRef.current = { onNewMessage, onConversationClosed };
  }, [onNewMessage, onConversationClosed]);

  useEffect(() => {
    const handleNewMessage = (data: SocketMessageData) => {
      callbacksRef.current.onNewMessage(data);
    };

    const handleConversationClosed = (data: { conversationId: string }) => {
      callbacksRef.current.onConversationClosed(data.conversationId);
    };

    const unsub1 = socketService.on('new_message', handleNewMessage);
    const unsub2 = socketService.on('conversation_closed', handleConversationClosed);

    return () => {
      unsub1();
      unsub2();
    };
  }, []);
}

// ==================== COMPONENTS ====================

const ConversationSkeleton = React.memo(() => (
  <div className="p-4 animate-pulse">
    <div className="flex gap-3">
      <div className="w-12 h-12 bg-gray-200 rounded-full" />
      <div className="flex-1">
        <div className="h-4 bg-gray-200 rounded w-32 mb-2" />
        <div className="h-3 bg-gray-200 rounded w-48 mb-1" />
        <div className="h-3 bg-gray-200 rounded w-40" />
      </div>
    </div>
  </div>
));

ConversationSkeleton.displayName = 'ConversationSkeleton';

interface ConversationItemProps {
  conversation: Conversation;
  isSelected: boolean;
  otherParticipant: ConversationParticipant | null;
  unreadCount: number;
  isPinned: boolean;
  isMuted: boolean;
  isLoading: boolean;
  onClick: () => void;
  onPin: () => void;
  onMute: () => void;
  onClose: () => void;
}

const ConversationItem = React.memo(({
  conversation,
  isSelected,
  otherParticipant,
  unreadCount,
  isPinned,
  isMuted,
  isLoading,
  onClick,
  onPin,
  onMute,
  onClose,
}: ConversationItemProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      whileHover={{ backgroundColor: 'rgba(243, 244, 246, 0.5)' }}
      onClick={onClick}
      className={`group relative w-full text-right p-4 transition-all duration-200 cursor-pointer ${
        isSelected ? 'bg-gradient-to-r from-blue-50 to-white border-r-4 border-blue-500' : ''
      } ${isPinned ? 'bg-amber-50/30' : ''}`}
    >
      <div className="flex items-start gap-3">
        <div className="relative flex-shrink-0">
          <img
            src={getUserAvatar(otherParticipant)}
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
              className="absolute -top-1 -right-1 bg-gradient-to-r from-red-500 to-red-600 text-white text-[10px] font-bold min-w-[20px] h-5 rounded-full flex items-center justify-center border-2 border-white px-1 shadow-sm"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </motion.span>
          )}
        </div>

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

          {conversation.property && (
            <div className="flex items-center gap-1 mb-1">
              <img src={getPropertyImage(conversation)} alt="" className="w-3.5 h-3.5 rounded object-cover" />
              <p className="text-xs text-gray-500 truncate">{conversation.property.title}</p>
            </div>
          )}

          <p className={`text-sm truncate ${unreadCount > 0 ? 'font-semibold text-gray-900' : 'text-gray-500'}`}>
            {conversation.lastMessage || '✨ ابدأ المحادثة...'}
          </p>
        </div>
      </div>

      <div className="absolute left-2 top-1/2 -translate-y-1/2 hidden group-hover:flex gap-1 bg-white/95 backdrop-blur-sm rounded-xl p-1 shadow-md border border-gray-100 z-10">
        <button
          onClick={(e) => { e.stopPropagation(); onPin(); }}
          disabled={isLoading}
          className="p-1.5 rounded-lg hover:bg-gray-100 transition-all disabled:opacity-50"
          title={isPinned ? 'إلغاء التثبيت' : 'تثبيت'}
        >
          {isPinned ? <BookmarkSlashIcon className="w-4 h-4 text-amber-500" /> : <BookmarkIcon className="w-4 h-4 text-gray-400" />}
        </button>

        <button
          onClick={(e) => { e.stopPropagation(); onMute(); }}
          disabled={isLoading}
          className="p-1.5 rounded-lg hover:bg-gray-100 transition-all disabled:opacity-50"
          title={isMuted ? 'إلغاء الكتم' : 'كتم'}
        >
          {isMuted ? <BellSlashIcon className="w-4 h-4 text-gray-500" /> : <BellIcon className="w-4 h-4 text-gray-400" />}
        </button>

        {conversation.status === 'active' && (
          <button
            onClick={(e) => { e.stopPropagation(); onClose(); }}
            disabled={isLoading}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-all disabled:opacity-50"
            title="إغلاق المحادثة"
          >
            <XMarkIcon className="w-4 h-4 text-gray-400" />
          </button>
        )}
      </div>

      <div className="absolute top-2 left-2 flex gap-1">
        {isPinned && <span className="text-amber-500 text-xs" title="مثبتة">📌</span>}
        {isMuted && <span className="text-gray-400 text-xs" title="مكتومة">🔇</span>}
        {conversation.status === 'closed' && <span className="text-gray-400 text-xs" title="مغلقة">🔒</span>}
      </div>
    </motion.div>
  );
});

ConversationItem.displayName = 'ConversationItem';

// ==================== MAIN COMPONENT ====================

export default function MessagesPage() {
  const { user } = useAuth();
  const {
    statusFilter,
    setStatusFilter,
    showOnlyUnread,
    setShowOnlyUnread,
    searchInput,
    setSearchInput,
    debouncedSearch,
    showFilters,
    setShowFilters,
    resetFilters,
    hasActiveFilters,
  } = useConversationFilters();

  // ✅ استعادة selectedId من localStorage
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    return localStorage.getItem(SELECTED_ID_KEY);
  });
  
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState<string | null>(null);

  const {
    conversations,
    totalUnread,
    totalResults,
    hasMore,
    currentPage,
    setCurrentPage,
    isInitialized,
    updateConversation,
    appendConversations,
    setConversationsList,
    onNewMessage,
    resetUnread,
  } = useConversationsState();

  const { fetchConversations } = useConversationsFetcher();

  const listContainerRef = useRef<HTMLDivElement>(null);
  const currentPageRef = useRef(currentPage);
  const isLoadingRef = useRef(false);
  const userId = user?.id;
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  
  const filtersRef = useRef({ statusFilter, showOnlyUnread, debouncedSearch });
  const isMountedRef = useRef(true);

  // ✅ تحديث refs
  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  useEffect(() => {
    filtersRef.current = { statusFilter, showOnlyUnread, debouncedSearch };
  }, [statusFilter, showOnlyUnread, debouncedSearch]);

  // ✅ حفظ selectedId عند التغيير
  useEffect(() => {
    if (selectedId) {
      localStorage.setItem(SELECTED_ID_KEY, selectedId);
    } else {
      localStorage.removeItem(SELECTED_ID_KEY);
    }
  }, [selectedId]);

  // ✅ تحميل البيانات الأولية
  const loadConversations = useCallback(
    async (page: number = 1, append: boolean = false) => {
      if (isLoadingRef.current) return;
      if (!isMountedRef.current) return;

      isLoadingRef.current = true;

      if (!append) {
        setIsInitialLoading(true);
      } else {
        setIsLoadingMore(true);
      }

      const result = await fetchConversations(
        page,
        filtersRef.current.statusFilter,
        filtersRef.current.debouncedSearch,
        append
      );

      if (!isMountedRef.current) {
        isLoadingRef.current = false;
        return;
      }

      if (result) {
        if (append) {
          appendConversations(result.data);
        } else {
          setConversationsList(result.data, result.totalUnread, result.total, result.hasMore);
          setCurrentPage(page);
        }
      }

      if (!append) {
        setIsInitialLoading(false);
      } else {
        setIsLoadingMore(false);
      }

      isLoadingRef.current = false;
    },
    [fetchConversations, appendConversations, setConversationsList, setCurrentPage]
  );

  // ✅ استجابة لتغير الفلاتر
  useEffect(() => {
    setCurrentPage(1);
    loadConversations(1, false);
  }, [statusFilter, showOnlyUnread, debouncedSearch, loadConversations, setCurrentPage]);

  // ========== ACTION HANDLERS with optimistic updates ==========

  const handlePin = useCallback(
    async (conversationId: string, currentPinned: boolean) => {
      setIsActionLoading(conversationId);

      // Optimistic update
      updateConversation(conversationId, (conv) => ({
        ...conv,
        pinnedBy: currentPinned
          ? conv.pinnedBy.filter((id) => id !== userId)
          : [...conv.pinnedBy, userId!],
      }));

      try {
        if (currentPinned) {
          await api.put(`/conversations/${conversationId}/unpin`);
          toast.success('تم إلغاء تثبيت المحادثة');
        } else {
          await api.put(`/conversations/${conversationId}/pin`);
          toast.success('تم تثبيت المحادثة');
        }
      } catch {
        // Rollback
        updateConversation(conversationId, (conv) => ({
          ...conv,
          pinnedBy: currentPinned
            ? [...conv.pinnedBy, userId!]
            : conv.pinnedBy.filter((id) => id !== userId),
        }));
        toast.error('فشل تحديث حالة التثبيت');
      } finally {
        setIsActionLoading(null);
      }
    },
    [updateConversation, userId]
  );

  const handleMute = useCallback(
    async (conversationId: string, currentMuted: boolean) => {
      setIsActionLoading(conversationId);

      updateConversation(conversationId, (conv) => ({
        ...conv,
        mutedBy: currentMuted
          ? conv.mutedBy.filter((id) => id !== userId)
          : [...conv.mutedBy, userId!],
      }));

      try {
        if (currentMuted) {
          await api.put(`/conversations/${conversationId}/unmute`);
          toast.success('تم إلغاء كتم المحادثة');
        } else {
          await api.put(`/conversations/${conversationId}/mute`);
          toast.success('تم كتم المحادثة');
        }
      } catch {
        updateConversation(conversationId, (conv) => ({
          ...conv,
          mutedBy: currentMuted
            ? [...conv.mutedBy, userId!]
            : conv.mutedBy.filter((id) => id !== userId),
        }));
        toast.error('فشل تحديث حالة الكتم');
      } finally {
        setIsActionLoading(null);
      }
    },
    [updateConversation, userId]
  );

  const handleClose = useCallback(
    async (conversationId: string) => {
      if (!window.confirm('⚠️ هل أنت متأكد من إغلاق هذه المحادثة؟')) return;

      setIsActionLoading(conversationId);
      updateConversation(conversationId, (conv) => ({ ...conv, status: 'closed' }));

      try {
        await api.put(`/conversations/${conversationId}/close`);
        toast.success('تم إغلاق المحادثة');
        if (selectedId === conversationId) {
          setSelectedId(null);
        }
      } catch {
        updateConversation(conversationId, (conv) => ({ ...conv, status: 'active' }));
        toast.error('فشل إغلاق المحادثة');
      } finally {
        setIsActionLoading(null);
      }
    },
    [updateConversation, selectedId]
  );

  // ========== SOCKET.IO with stable callbacks ==========

  const handleNewMessage = useCallback((data: SocketMessageData) => {
    const isFromMe = data.senderId === userId;
    onNewMessage(data.conversationId, data.lastMessage, data.lastMessageAt, isFromMe);

    if (!isFromMe && data.conversationId !== selectedId) {
      toast(`📨 رسالة جديدة`, {
        duration: 4000,
        icon: '💬',
        style: { background: '#3B82F6', color: '#fff', borderRadius: '12px' },
      });
    }
  }, [userId, onNewMessage, selectedId]);

  const handleConversationClosed = useCallback((conversationId: string) => {
    updateConversation(conversationId, (conv) => ({ ...conv, status: 'closed' }));
    if (selectedId === conversationId) {
      toast('🔒 تم إغلاق هذه المحادثة', { duration: 3000, icon: '🔒' });
    }
  }, [updateConversation, selectedId]);

  useConversationSocket(handleNewMessage, handleConversationClosed);

  // ========== SCROLL HANDLER (Infinite Scroll with throttle) ==========
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);

    scrollTimeoutRef.current = setTimeout(() => {
      const target = e.target as HTMLDivElement;
      const shouldLoadMore =
        target.scrollTop + target.clientHeight >= target.scrollHeight - SCROLL_THRESHOLD &&
        hasMore &&
        !isLoadingMore &&
        !isInitialLoading &&
        !isLoadingRef.current;

      if (shouldLoadMore) {
        loadConversations(currentPageRef.current + 1, true);
      }
    }, 100);
  }, [hasMore, isLoadingMore, isInitialLoading, loadConversations]);

  // Cleanup scroll timeout
  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    };
  }, []);

  // Cleanup mount flag
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // ========== FILTERING & SORTING ==========
  const filteredConversations = useMemo(() => {
    if (!showOnlyUnread) return conversations;
    return conversations.filter((c) => (c.unreadCount || 0) > 0);
  }, [conversations, showOnlyUnread]);

  const sortedConversations = useMemo(() => {
    return [...filteredConversations].sort((a, b) => {
      const aPinned = a.pinnedBy?.includes(userId || '') || false;
      const bPinned = b.pinnedBy?.includes(userId || '') || false;
      if (aPinned && !bPinned) return -1;
      if (!aPinned && bPinned) return 1;
      return new Date(b.lastMessageAt || 0).getTime() - new Date(a.lastMessageAt || 0).getTime();
    });
  }, [filteredConversations, userId]);

  const isLoading = isInitialLoading && !isInitialized;

  // ========== RENDER ==========
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white py-8" dir="rtl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                الرسائل
              </h1>
              <p className="text-gray-500 mt-1">تواصل مع الوكلاء والمهتمين بعقاراتك</p>
            </div>
            <div className="flex items-center gap-2">
              {totalUnread > 0 && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="bg-gradient-to-r from-red-500 to-red-600 text-white text-sm font-bold px-3 py-1.5 rounded-full shadow-sm"
                >
                  {totalUnread} غير مقروءة
                </motion.div>
              )}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`p-2 rounded-xl transition-all ${showFilters ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                <FunnelIcon className="w-5 h-5" />
              </button>
              {hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-xl text-sm font-medium transition-all"
                >
                  إعادة ضبط
                </button>
              )}
            </div>
          </div>

          {/* Filter Bar */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 p-4 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-wrap items-center gap-4"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-gray-600">الحالة:</span>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as FilterStatus)}
                    className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="active">نشطة</option>
                    <option value="all">جميع المحادثات</option>
                    <option value="closed">مغلقة</option>
                    <option value="archived">مؤرشفة</option>
                  </select>
                </div>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showOnlyUnread}
                    onChange={(e) => setShowOnlyUnread(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm font-bold text-gray-600">غير مقروءة فقط</span>
                </label>

                <div className="text-xs text-gray-400 mr-auto">
                  {totalResults} محادثة • {totalUnread} غير مقروءة
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Main Content */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden flex h-[calc(100vh-250px)] min-h-[500px]">
          {/* Sidebar */}
          <div
            className={`w-full md:w-96 border-l border-gray-100 flex flex-col ${selectedId ? 'hidden md:flex' : 'flex'}`}
          >
            {/* Search */}
            <div className="p-4 border-b border-gray-100">
              <div className="relative">
                <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="ابحث في المحادثات..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="w-full pr-10 pl-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm transition-all"
                />
              </div>
            </div>

            {/* Conversations List */}
            <div
              ref={listContainerRef}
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
                <div className="p-8 text-center">
                  <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <ChatBubbleLeftRightIcon className="w-10 h-10 text-gray-300" />
                  </div>
                  <p className="text-gray-500 font-medium">لا توجد محادثات</p>
                  <p className="text-sm text-gray-400 mt-1">ابدأ محادثة من صفحة عقار</p>
                </div>
              ) : (
                <AnimatePresence>
                  {sortedConversations.map((conv) => {
                    const otherParticipant =
                      conv.participants.find((p) => p._id !== userId) || conv.participants[0] || null;
                    const pinned = conv.pinnedBy?.includes(userId || '') || false;
                    const muted = conv.mutedBy?.includes(userId || '') || false;
                    const unreadCount = conv.unreadCount || 0;

                    return (
                      <ConversationItem
                        key={conv._id}
                        conversation={conv}
                        isSelected={selectedId === conv._id}
                        otherParticipant={otherParticipant}
                        unreadCount={unreadCount}
                        isPinned={pinned}
                        isMuted={muted}
                        isLoading={isActionLoading === conv._id}
                        onClick={() => {
                          setSelectedId(conv._id);
                          resetUnread(conv._id);
                        }}
                        onPin={() => handlePin(conv._id, pinned)}
                        onMute={() => handleMute(conv._id, muted)}
                        onClose={() => handleClose(conv._id)}
                      />
                    );
                  })}
                </AnimatePresence>
              )}

              {isLoadingMore && (
                <div className="p-4 flex justify-center">
                  <ArrowPathIcon className="w-6 h-6 text-blue-600 animate-spin" />
                </div>
              )}
            </div>
          </div>

          {/* Chat Window */}
          <div
            className={`flex-1 flex flex-col bg-gradient-to-br from-gray-50 to-white ${!selectedId ? 'hidden md:flex' : 'flex'}`}
          >
            {selectedId ? (
              <>
                <div className="md:hidden p-3 bg-white border-b border-gray-100 flex items-center gap-3 sticky top-0 z-10">
                  <button
                    onClick={() => setSelectedId(null)}
                    className="p-2 -mr-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-all"
                  >
                    <ArrowRightIcon className="w-5 h-5" />
                  </button>
                  <span className="font-bold text-gray-900">العودة للمحادثات</span>
                </div>

                <div className="flex-1 relative h-full">
                  <ChatWindow
                    conversationId={selectedId}
                    onClose={() => setSelectedId(null)}
                    onMessageSent={() => loadConversations(1, false)}
                  />
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                <div className="w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mb-6 shadow-inner">
                  <ChatBubbleLeftRightIcon className="w-12 h-12 text-gray-400" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">رسائلك في مكان واحد</h3>
                <p className="text-gray-500 max-w-sm">
                  اختر محادثة من القائمة الجانبية لعرض الرسائل أو ابدأ محادثة جديدة من صفحة العقار.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}