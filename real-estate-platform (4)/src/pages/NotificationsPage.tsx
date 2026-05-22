import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { 
  BellIcon, 
  CheckCircleIcon, 
  TrashIcon, 
  XMarkIcon,
  ChatBubbleLeftIcon,
  HomeModernIcon,
  MegaphoneIcon,
  Cog6ToothIcon,
  ExclamationCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  CheckIcon,
  ArrowPathIcon,
  NoSymbolIcon
} from '@heroicons/react/24/outline';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { io, Socket } from 'socket.io-client';

// ✅ أنواع البيانات
type NotificationType = 'interest' | 'message' | 'system' | 'promotion' | 'property_status' | 'property' | 'review';
type NotificationPriority = 'low' | 'medium' | 'high' | 'urgent';

interface AppNotification {
  _id: string;
  title: string;
  message: string;
  type: NotificationType;
  priority: NotificationPriority;
  read: boolean;
  isDismissed?: boolean;
  createdAt: string;
  actionUrl?: string;
  link?: string;
  metadata?: {
    propertyId?: string;
    conversationId?: string;
    interestId?: string;
  };
}

// ✅ Skeleton Component
const NotificationSkeleton = () => (
  <div className="animate-pulse">
    {[1, 2, 3, 4, 5].map((i) => (
      <div key={i} className="bg-white rounded-2xl border border-gray-100 p-4 mb-3">
        <div className="flex gap-4">
          <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
          <div className="flex-1">
            <div className="h-4 bg-gray-200 rounded w-48 mb-2"></div>
            <div className="h-3 bg-gray-200 rounded w-64"></div>
          </div>
        </div>
      </div>
    ))}
  </div>
);

// ✅ Filter Button Component
const FilterButton = ({ label, isActive, onClick }: { label: string; isActive: boolean; onClick: () => void }) => (
  <motion.button
    whileHover={{ scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    onClick={onClick}
    className={`px-3 py-1.5 rounded-lg text-sm font-bold transition-all ${
      isActive 
        ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-md' 
        : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200'
    }`}
  >
    {label}
  </motion.button>
);

// ✅ Notification Item Component
const NotificationItem = ({ 
  notification, 
  onMarkAsRead, 
  onDismiss, 
  onDelete,
  onClick,
  isMarking 
}: { 
  notification: AppNotification; 
  onMarkAsRead: (id: string) => void; 
  onDismiss: (id: string) => void; 
  onDelete: (id: string) => void;
  onClick: (notification: AppNotification) => void;
  isMarking: boolean;
}) => {
  const priorityStyles = {
    urgent: { bg: 'bg-red-100', text: 'text-red-600', border: 'border-red-200', icon: ExclamationCircleIcon, label: 'عاجل' },
    high: { bg: 'bg-amber-100', text: 'text-amber-600', border: 'border-amber-200', icon: ExclamationTriangleIcon, label: 'مرتفع' },
    medium: { bg: 'bg-blue-100', text: 'text-blue-600', border: 'border-blue-200', icon: InformationCircleIcon, label: 'متوسط' },
    low: { bg: 'bg-gray-100', text: 'text-gray-600', border: 'border-gray-200', icon: BellIcon, label: 'منخفض' },
  };

  const typeIcons = {
    interest: HomeModernIcon,
    message: ChatBubbleLeftIcon,
    promotion: MegaphoneIcon,
    property_status: CheckCircleIcon,
    property: HomeModernIcon,
    review: ChatBubbleLeftIcon,
    system: Cog6ToothIcon,
  };

  const typeLabels = {
    interest: 'طلب اهتمام',
    message: 'رسالة',
    promotion: 'عرض',
    property_status: 'حالة العقار',
    property: 'عقار',
    review: 'تقييم',
    system: 'النظام',
  };

  const TypeIcon = typeIcons[notification.type] || Cog6ToothIcon;
  const priority = priorityStyles[notification.priority];
  const PriorityIcon = priority.icon;

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    const diffMinutes = Math.floor(diffSeconds / 60);
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSeconds < 60) return 'الآن';
    if (diffMinutes < 60) return `منذ ${diffMinutes} د`;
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
      whileHover={{ scale: 1.01 }}
      className={`relative rounded-2xl border transition-all duration-300 overflow-hidden ${
        !notification.read ? 'bg-gradient-to-r from-blue-50 to-white border-blue-200 shadow-sm' : 'bg-white border-gray-100 hover:bg-gray-50'
      } cursor-pointer group`}
      onClick={() => onClick(notification)}
    >
      {/* Unread Indicator */}
      {!notification.read && (
        <div className="absolute top-0 right-0 w-1.5 h-full bg-gradient-to-b from-blue-500 to-blue-600"></div>
      )}

      <div className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4">
        {/* Icon */}
        <div className="flex items-start gap-3">
          <div className={`flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ${priority.bg} ${priority.text}`}>
            <TypeIcon className="w-6 h-6" />
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <h3 className={`text-base font-bold ${!notification.read ? 'text-gray-900' : 'text-gray-700'}`}>
              {notification.title}
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">
                {formatTimeAgo(notification.createdAt)}
              </span>
              <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-md ${priority.bg} ${priority.text}`}>
                <PriorityIcon className="w-3 h-3" />
                {priority.label}
              </span>
              <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-md">
                {typeLabels[notification.type]}
              </span>
            </div>
          </div>
          
          <p className={`text-sm mt-2 leading-relaxed ${!notification.read ? 'text-gray-800 font-medium' : 'text-gray-600'}`}>
            {notification.message}
          </p>

          {notification.actionUrl && (
            <span className="inline-flex items-center gap-1 mt-3 text-sm font-bold text-blue-600 group-hover:text-blue-700 transition-colors">
              عرض التفاصيل
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex sm:flex-col items-center justify-end gap-1 sm:border-r sm:border-gray-100 sm:pr-4">
          {!notification.read && (
            <button 
              onClick={(e) => { e.stopPropagation(); onMarkAsRead(notification._id); }}
              className="p-2 text-blue-600 hover:bg-blue-100 rounded-xl transition-all"
              title="تعليم كمقروء"
            >
              <CheckCircleIcon className="w-5 h-5" />
            </button>
          )}
          <button 
            onClick={(e) => { e.stopPropagation(); onDismiss(notification._id); }}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all"
            title="تجاهل"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); onDelete(notification._id); }}
            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
            title="حذف"
          >
            <TrashIcon className="w-5 h-5" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default function NotificationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [isDeletingRead, setIsDeletingRead] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  
  // Filters
  const [filterType, setFilterType] = useState<NotificationType | 'all'>('all');
  const [filterPriority, setFilterPriority] = useState<NotificationPriority | 'all'>('all');
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const itemsPerPage = 10;

  // Filter options
  const typeFilters = [
    { id: 'all', label: 'الكل' },
    { id: 'interest', label: 'طلبات الاهتمام' },
    { id: 'message', label: 'الرسائل' },
    { id: 'system', label: 'النظام' },
    { id: 'promotion', label: 'العروض' },
    { id: 'property_status', label: 'حالة العقار' },
  ];

  const priorityFilters = [
    { id: 'all', label: 'الكل' },
    { id: 'urgent', label: 'عاجل' },
    { id: 'high', label: 'مرتفع' },
    { id: 'medium', label: 'متوسط' },
    { id: 'low', label: 'منخفض' },
  ];

  // تهيئة Socket.IO
  useEffect(() => {
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001';
    const newSocket = io(socketUrl, {
      auth: { token: localStorage.getItem('token') },
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });

    newSocket.on('connect', () => {
      console.log('🔔 Socket connected for notifications');
      if (user?.id) {
        newSocket.emit('join_user', user.id);
      }
    });

    newSocket.on('new_notification', (notification: AppNotification) => {
      if (currentPage === 1 && filterType === 'all' && filterPriority === 'all' && !showUnreadOnly) {
        setNotifications(prev => [notification, ...prev].slice(0, itemsPerPage));
      }
      setUnreadCount(prev => prev + 1);
      
      toast.success(notification.title, {
        duration: 4000,
        icon: '🔔',
        style: { background: '#3B82F6', color: '#fff', borderRadius: '12px' }
      });
    });

    newSocket.on('notification_read', (data: { notificationId: string }) => {
      setNotifications(prev => prev.map(n => 
        n._id === data.notificationId ? { ...n, read: true } : n
      ));
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user?.id, currentPage, filterType, filterPriority, showUnreadOnly]);

  const fetchNotifications = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/notifications', {
        params: {
          type: filterType !== 'all' ? filterType : undefined,
          priority: filterPriority !== 'all' ? filterPriority : undefined,
          unreadOnly: showUnreadOnly || undefined,
          page: currentPage,
          limit: itemsPerPage
        }
      });
      
      if (response.data.success) {
        setNotifications(response.data.data || []);
        setTotalPages(response.data.pagination?.totalPages || 1);
        setTotalResults(response.data.total || 0);
        setUnreadCount(response.data.unreadCount || 0);
      }
    } catch (error: any) {
      console.error('Failed to fetch notifications:', error);
      toast.error(error.response?.data?.message || 'فشل تحميل الإشعارات');
    } finally {
      setIsLoading(false);
    }
  }, [filterType, filterPriority, showUnreadOnly, currentPage]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkAsRead = async (id: string) => {
    setMarkingId(id);
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
      socket?.emit('mark_notification_read', { notificationId: id });
    } catch (error: any) {
      console.error('Failed to mark as read:', error);
    } finally {
      setMarkingId(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    setIsMarkingAll(true);
    try {
      await api.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
      toast.success('تم تعليم الكل كمقروء');
    } catch (error: any) {
      console.error('Failed to mark all as read:', error);
      toast.error(error.response?.data?.message || 'فشل تحديث الإشعارات');
    } finally {
      setIsMarkingAll(false);
    }
  };

  const handleDeleteAllRead = async () => {
    if (!window.confirm('⚠️ هل أنت متأكد من حذف جميع الإشعارات المقروءة؟\n\nلا يمكن التراجع عن هذا الإجراء.')) return;
    
    setIsDeletingRead(true);
    try {
      await api.delete('/notifications/read-all');
      setNotifications(prev => prev.filter(n => !n.read));
      toast.success('تم حذف الإشعارات المقروءة');
    } catch (error: any) {
      console.error('Failed to delete read notifications:', error);
      toast.error(error.response?.data?.message || 'فشل حذف الإشعارات');
    } finally {
      setIsDeletingRead(false);
    }
  };

  const handleDismiss = async (id: string) => {
    setDeletingId(id);
    try {
      await api.put(`/notifications/${id}/dismiss`);
      setNotifications(prev => prev.filter(n => n._id !== id));
      toast.success('تم تجاهل الإشعار');
    } catch (error: any) {
      console.error('Failed to dismiss:', error);
    } finally {
      setDeletingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications(prev => prev.filter(n => n._id !== id));
      toast.success('تم حذف الإشعار');
    } catch (error: any) {
      console.error('Failed to delete:', error);
    } finally {
      setDeletingId(null);
    }
  };

  const handleNotificationClick = async (notification: AppNotification) => {
    if (!notification.read) {
      await handleMarkAsRead(notification._id);
    }
    
    const link = notification.actionUrl || notification.link;
    if (link) {
      navigate(link);
    }
  };

  const resetFilters = () => {
    setFilterType('all');
    setFilterPriority('all');
    setShowUnreadOnly(false);
    setCurrentPage(1);
  };

  const unreadNotificationsCount = useMemo(() => {
    return notifications.filter(n => !n.read).length;
  }, [notifications]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white py-8" dir="rtl">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8"
        >
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                الإشعارات
              </h1>
              {unreadCount > 0 && (
                <motion.span 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="bg-gradient-to-r from-red-500 to-red-600 text-white text-sm font-bold px-3 py-1.5 rounded-full shadow-sm"
                >
                  {unreadCount} جديدة
                </motion.span>
              )}
            </div>
            <p className="text-gray-500 mt-1">تابع أحدث التحديثات والرسائل الخاصة بحسابك</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button 
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className="px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold hover:bg-gray-50 transition-all text-sm flex items-center gap-2 shadow-sm"
            >
              <BellIcon className="w-4 h-4" />
              فلاتر
            </button>
            <button 
              onClick={handleMarkAllAsRead}
              disabled={isMarkingAll || unreadCount === 0}
              className="px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold hover:bg-gray-50 transition-all text-sm flex items-center gap-2 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isMarkingAll ? (
                <ArrowPathIcon className="w-4 h-4 animate-spin" />
              ) : (
                <CheckIcon className="w-4 h-4" />
              )}
              تعليم الكل كمقروء
            </button>
            <button 
              onClick={handleDeleteAllRead}
              disabled={isDeletingRead}
              className="px-4 py-2 bg-red-50 text-red-600 rounded-xl font-bold hover:bg-red-100 transition-all text-sm flex items-center gap-2 disabled:opacity-50"
            >
              {isDeletingRead ? (
                <ArrowPathIcon className="w-4 h-4 animate-spin" />
              ) : (
                <TrashIcon className="w-4 h-4" />
              )}
              حذف المقروء
            </button>
          </div>
        </motion.div>

        {/* Filters Panel */}
        <AnimatePresence>
          {isFilterOpen && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-6 space-y-4"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">تصفية حسب النوع</label>
                  <div className="flex flex-wrap gap-2">
                    {typeFilters.map(filter => (
                      <FilterButton
                        key={filter.id}
                        label={filter.label}
                        isActive={filterType === filter.id}
                        onClick={() => { setFilterType(filter.id as any); setCurrentPage(1); }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">تصفية حسب الأولوية</label>
                  <div className="flex flex-wrap gap-2">
                    {priorityFilters.map(filter => (
                      <FilterButton
                        key={filter.id}
                        label={filter.label}
                        isActive={filterPriority === filter.id}
                        onClick={() => { setFilterPriority(filter.id as any); setCurrentPage(1); }}
                      />
                    ))}
                  </div>
                </div>
              </div>
              
              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showUnreadOnly}
                    onChange={(e) => { setShowUnreadOnly(e.target.checked); setCurrentPage(1); }}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700 font-medium">عرض الإشعارات غير المقروءة فقط</span>
                </label>
                
                {(filterType !== 'all' || filterPriority !== 'all' || showUnreadOnly) && (
                  <button
                    onClick={resetFilters}
                    className="text-red-600 hover:bg-red-50 px-3 py-1 rounded-lg text-sm font-medium transition-all"
                  >
                    إعادة ضبط الفلاتر
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Notifications List */}
        <div className="space-y-3">
          {isLoading ? (
            <NotificationSkeleton />
          ) : notifications.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-2xl shadow-lg border border-gray-100 p-12 text-center"
            >
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <BellIcon className="w-10 h-10 text-gray-300" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">لا توجد إشعارات</h3>
              <p className="text-gray-500 max-w-sm mx-auto">
                {filterType !== 'all' || filterPriority !== 'all' || showUnreadOnly 
                  ? 'لا توجد إشعارات تطابق الفلتر الحالي'
                  : 'سيتم عرض الإشعارات الجديدة هنا عند استلامها'
                }
              </p>
              {(filterType !== 'all' || filterPriority !== 'all' || showUnreadOnly) && (
                <button
                  onClick={resetFilters}
                  className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
                >
                  إعادة ضبط الفلاتر ←
                </button>
              )}
            </motion.div>
          ) : (
            <AnimatePresence>
              {notifications.map((notification) => (
                <NotificationItem
                  key={notification._id}
                  notification={notification}
                  onMarkAsRead={handleMarkAsRead}
                  onDismiss={handleDismiss}
                  onDelete={handleDelete}
                  onClick={handleNotificationClick}
                  isMarking={markingId === notification._id}
                />
              ))}
            </AnimatePresence>
          )}
        </div>

        {/* Pagination */}
        {!isLoading && totalPages > 1 && (
          <div className="mt-6 bg-white px-4 py-3 border border-gray-200 rounded-2xl shadow-sm">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-500">
                صفحة {currentPage} من {totalPages}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  السابق
                </button>
                <div className="px-4 py-2 text-sm font-bold text-gray-900 bg-gray-100 rounded-xl">
                  {currentPage} / {totalPages}
                </div>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  التالي
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}