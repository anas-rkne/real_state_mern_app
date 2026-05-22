// front-end/src/components/common/NotificationBell.tsx
import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  BellIcon, 
  ChatBubbleLeftIcon, 
  HeartIcon, 
  CogIcon, 
  TagIcon, 
  HomeIcon,
  ExclamationCircleIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../../services/api';
import socketService from '../../services/socket';
import { useAuth } from '../../context/AuthContext';

type NotificationType = 'interest' | 'message' | 'system' | 'promotion' | 'property_status' | 'property' | 'review';
type Priority = 'urgent' | 'high' | 'medium' | 'low';

interface AppNotification {
  _id: string;
  type: NotificationType;
  title: string;
  message: string;
  priority: Priority;
  read: boolean;
  createdAt: string;
  actionUrl?: string;
  link?: string;
}

export default function NotificationBell() {
  const { isAuthenticated, user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    if (!isAuthenticated) return;
    
    setIsLoading(true);
    try {
      const [countRes, notifsRes] = await Promise.all([
        api.get('/notifications/unread/count'),
        api.get('/notifications?limit=5')
      ]);
      
      if (countRes.data.success) {
        setUnreadCount(countRes.data.count || 0);
      }
      
      if (notifsRes.data.success) {
        setNotifications(notifsRes.data.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) return;

    fetchNotifications();

    const handleNewNotification = (notification: AppNotification) => {
      setUnreadCount(prev => prev + 1);
      setNotifications(prev => [notification, ...prev].slice(0, 5));
      
      toast(`${notification.title}\n${notification.message.substring(0, 50)}...`, {
        duration: 5000,
        icon: '🔔',
        style: {
          background: notification.priority === 'urgent' ? '#EF4444' : '#3B82F6',
          color: '#fff',
          padding: '12px 16px',
        },
      });
    };

    const unsub = socketService.on('new_notification', handleNewNotification);

    return () => {
      unsub();
    };
  }, [isAuthenticated]);

  // إغلاق القائمة عند النقر خارجها
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

const handleNotificationClick = async (notification: AppNotification) => {
  // تحديث حالة القراءة
  if (!notification.read) {
    try {
      await api.put(`/notifications/${notification._id}/read`);
    } catch (error) {
      console.error('Failed to mark as read:', error);
    }
    
    setNotifications(prev => prev.map(n => n._id === notification._id ? { ...n, read: true } : n));
    setUnreadCount(prev => Math.max(0, prev - 1));
  }
  
  // التوجيه حسب الرابط
  let link = notification.actionUrl || notification.link;
  
  // ✅ تحويل رابط المحادثات من /conversations/xxx إلى /user/messages?convId=xxx
  if (link && link.includes('/conversations/')) {
    const convId = link.split('/').pop();
    link = `/user/messages?convId=${convId}`;
  }
  
  if (link) {
    setIsOpen(false);
    window.location.href = link;
  }
};

  const handleMarkAllAsRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
      toast.success('تم تعليم الكل كمقروء');
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  };

  const getIconForType = (type: NotificationType) => {
    switch (type) {
      case 'interest': return <HeartIcon className="w-5 h-5" />;
      case 'message': return <ChatBubbleLeftIcon className="w-5 h-5" />;
      case 'system': return <CogIcon className="w-5 h-5" />;
      case 'promotion': return <TagIcon className="w-5 h-5" />;
      case 'property_status': return <HomeIcon className="w-5 h-5" />;
      case 'property': return <HomeIcon className="w-5 h-5" />;
      case 'review': return <ChatBubbleLeftIcon className="w-5 h-5" />;
      default: return <BellIcon className="w-5 h-5" />;
    }
  };

  const getColorForPriority = (priority: Priority, isRead: boolean) => {
    if (isRead) return 'bg-gray-50 text-gray-400 border-gray-100';
    
    switch (priority) {
      case 'urgent': return 'bg-red-50 text-red-600 border-red-100';
      case 'high': return 'bg-orange-50 text-orange-600 border-orange-100';
      case 'medium': return 'bg-blue-50 text-blue-600 border-blue-100';
      case 'low': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      default: return 'bg-gray-50 text-gray-600 border-gray-100';
    }
  };

  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'الآن';
    if (diffInSeconds < 3600) return `منذ ${Math.floor(diffInSeconds / 60)} دقيقة`;
    if (diffInSeconds < 86400) return `منذ ${Math.floor(diffInSeconds / 3600)} ساعة`;
    if (diffInSeconds < 2592000) return `منذ ${Math.floor(diffInSeconds / 86400)} يوم`;
    return new Intl.DateTimeFormat('ar-SA').format(date);
  };

  if (!isAuthenticated) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)} 
        className="relative p-2 text-gray-600 hover:bg-gray-100 rounded-full transition-colors focus:outline-none"
        aria-label="الإشعارات"
      >
        <BellIcon className="w-6 h-6" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex items-center justify-center min-w-[18px] h-[18px] text-[10px] font-bold text-white bg-red-500 rounded-full border-2 border-white px-1">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-2 w-[380px] max-w-[90vw] bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
            <h3 className="font-bold text-gray-900">الإشعارات</h3>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <>
                  <button
                    onClick={handleMarkAllAsRead}
                    className="text-xs font-bold text-blue-600 hover:text-blue-700"
                  >
                    تعليم الكل كمقروء
                  </button>
                  <span className="text-xs font-bold bg-blue-100 text-blue-600 px-2 py-1 rounded-full">
                    {unreadCount} جديد
                  </span>
                </>
              )}
            </div>
          </div>
          
          <div className="max-h-[450px] overflow-y-auto">
            {isLoading ? (
              <div className="p-8 flex justify-center">
                <ArrowPathIcon className="w-6 h-6 text-gray-400 animate-spin" />
              </div>
            ) : notifications.length > 0 ? (
              <div className="divide-y divide-gray-50">
                {notifications.map((notif) => (
                  <div 
                    key={notif._id} 
                    onClick={() => handleNotificationClick(notif)}
                    className={`p-4 transition-colors cursor-pointer flex gap-3 hover:bg-gray-50 ${!notif.read ? 'bg-blue-50/20' : ''}`}
                  >
                    <div className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center border ${getColorForPriority(notif.priority, notif.read)}`}>
                      {getIconForType(notif.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start mb-1">
                        <p className={`text-sm font-bold truncate ${notif.read ? 'text-gray-600' : 'text-gray-900'}`}>
                          {notif.title}
                        </p>
                        {notif.priority === 'urgent' && !notif.read && (
                          <ExclamationCircleIcon className="w-4 h-4 text-red-500 shrink-0" />
                        )}
                      </div>
                      <p className={`text-sm line-clamp-2 leading-relaxed ${notif.read ? 'text-gray-400' : 'text-gray-600'}`}>
                        {notif.message}
                      </p>
                      <span className="text-xs text-gray-400 mt-2 block font-medium">
                        {formatRelativeTime(notif.createdAt)}
                      </span>
                    </div>
                    {!notif.read && (
                      <div className="shrink-0 flex items-center justify-center w-3">
                        <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 flex flex-col items-center justify-center text-gray-500">
                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-3">
                  <BellIcon className="w-8 h-8 text-gray-300" />
                </div>
                <p className="text-sm font-medium">لا توجد إشعارات حالياً</p>
              </div>
            )}
          </div>
          
          <Link 
            to="/user/notifications" 
            onClick={() => setIsOpen(false)} 
            className="block w-full p-3 text-center text-sm font-bold text-blue-600 hover:bg-blue-50 transition-colors border-t border-gray-100"
          >
            عرض كل الإشعارات
          </Link>
        </div>
      )}
    </div>
  );
}