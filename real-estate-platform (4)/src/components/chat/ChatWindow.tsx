import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { 
  PaperAirplaneIcon, 
  XMarkIcon, 
  FaceSmileIcon, 
  PaperClipIcon,
  ArrowPathIcon,
  PhoneIcon,
  VideoCameraIcon
} from '@heroicons/react/24/solid';
import toast from 'react-hot-toast';
import api from '../../services/api';
import socketService from '../../services/socket';
import { useAuth } from '../../context/AuthContext';

interface Message {
  _id: string;
  conversation: string;
  sender: {
    _id: string;
    name: string;
    avatar?: string;
  };
  content: string;
  createdAt: string;
  messageType: 'text' | 'image' | 'file' | 'system';
  read: boolean;
  readAt?: string;
}

interface Participant {
  _id: string;
  name: string;
  avatar?: string;
  isOnline?: boolean;
  role?: string;
}

interface PropertyContext {
  _id: string;
  title: string;
  price: number;
  images?: string[];
  thumbnail?: string;
  status?: string;
}

interface ChatWindowProps {
  conversationId: string;
  onClose: () => void;
  onMessageSent?: () => void;
}

const DEFAULT_IMAGE = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"%3E%3Crect width="100" height="100" fill="%23e5e7eb"/%3E%3Ctext x="50" y="50" text-anchor="middle" dy=".3em" fill="%239ca3af" font-size="12"%3Eصورة%3C/text%3E%3C/svg%3E';

export default function ChatWindow({ 
  conversationId, 
  onClose, 
  onMessageSent 
}: ChatWindowProps) {
  const { user } = useAuth();
  const currentUserId = user?.id || user?._id || '';

  const [messages, setMessages] = useState<Message[]>([]);
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [propertyContext, setPropertyContext] = useState<PropertyContext | null>(null);
  const [conversationStatus, setConversationStatus] = useState<'active' | 'closed' | 'archived'>('active');
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const messageIdsRef = useRef<Set<string>>(new Set());
  const imageErrorRef = useRef<Record<string, boolean>>({});
  const onMessageSentRef = useRef(onMessageSent);
  
  useEffect(() => {
    onMessageSentRef.current = onMessageSent;
  }, [onMessageSent]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // جلب بيانات المحادثة
  useEffect(() => {
    let cancelled = false;

    const fetchConversation = async () => {
      setIsLoading(true);
      try {
        const response = await api.get(`/conversations/${conversationId}`);
        
        if (response.data.success && !cancelled) {
          const data = response.data;
          const conversation = data.data;
          
          const otherParticipant = conversation.participants?.find(
            (p: Participant) => p._id !== currentUserId
          );
          
          setParticipant(otherParticipant || conversation.participants?.[0]);
          setPropertyContext(conversation.property);
          setConversationStatus(conversation.status);
          
          const sortedMessages = (data.messages || []).sort(
            (a: Message, b: Message) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          );
          sortedMessages.forEach((m: Message) => messageIdsRef.current.add(m._id));
          setMessages(sortedMessages);
          setHasMore(data.pagination?.hasNext || false);
        }
      } catch (error: any) {
        console.error('Failed to fetch conversation:', error);
        toast.error(error.response?.data?.message || 'فشل تحميل المحادثة');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchConversation();

    return () => { cancelled = true; };
  }, [conversationId, currentUserId]);

  // جلب رسائل أقدم
  const loadMoreMessages = async () => {
    if (!hasMore || isLoading) return;
    
    const nextPage = page + 1;
    try {
      const response = await api.get(`/conversations/${conversationId}?page=${nextPage}`);
      
      if (response.data.success) {
        const olderMessages = response.data.messages || [];
        olderMessages.forEach((m: Message) => messageIdsRef.current.add(m._id));
        setMessages(prev => [...olderMessages.reverse(), ...prev]);
        setPage(nextPage);
        setHasMore(response.data.pagination?.hasNext || false);
      }
    } catch (error) {
      console.error('Failed to load more messages:', error);
    }
  };

  // Socket - الاتصال بالغرفة والاستماع للأحداث
  useEffect(() => {
    socketService.joinConversation(conversationId);

    const handleNewMessage = (data: { conversationId: string; message: any }) => {
      if (data.conversationId !== conversationId) return;

      const msg = data.message;
      const msgId = msg._id || msg.id;
      if (!msgId || messageIdsRef.current.has(msgId)) return;

      messageIdsRef.current.add(msgId);

      const normalizedMsg: Message = {
        _id: msgId,
        conversation: conversationId,
        content: msg.content,
        sender: {
          _id: msg.sender?.id || msg.sender?._id || '',
          name: msg.sender?.name || '',
          avatar: msg.sender?.avatar,
        },
        createdAt: msg.createdAt,
        messageType: msg.messageType || 'text',
        read: msg.read ?? (msg.sender?.id === currentUserId || msg.sender?._id === currentUserId),
      };

      setMessages(prev => [...prev, normalizedMsg]);

      if (msg.sender?.id !== currentUserId && msg.sender?._id !== currentUserId) {
        socketService.emit('mark_as_read', { conversationId });
      }

      onMessageSentRef.current?.();
    };

    const handleTypingEvent = (data: { conversationId: string; userId: string }) => {
      if (data.conversationId === conversationId && data.userId !== currentUserId) {
        setIsTyping(true);
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => setIsTyping(false), 3000);
      }
    };

    const handleMessagesRead = (data: { conversationId: string }) => {
      if (data.conversationId === conversationId) {
        setMessages((prev) => prev.map(msg => ({ ...msg, read: true })));
      }
    };

    const handleConversationClosed = (data: { conversationId: string }) => {
      if (data.conversationId === conversationId) {
        setConversationStatus('closed');
        toast('تم إغلاق هذه المحادثة', { icon: '🔒', duration: 3000 });
      }
    };

    const unsubNewMessage = socketService.on('new_message', handleNewMessage);
    const unsubTyping = socketService.on('user_typing', handleTypingEvent);
    const unsubRead = socketService.on('messages_read', handleMessagesRead);
    const unsubClosed = socketService.on('conversation_closed', handleConversationClosed);

    return () => {
      socketService.leaveConversation(conversationId);
      unsubNewMessage();
      unsubTyping();
      unsubRead();
      unsubClosed();
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, [conversationId, currentUserId]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || conversationStatus === 'closed') return;
    if (isSending) return;

    const messageText = newMessage.trim();
    setNewMessage('');
    setIsSending(true);

    try {
      const response = await api.post(`/conversations/${conversationId}/messages`, {
        content: messageText,
        messageType: 'text'
      });
      
      if (response.data.success) {
        const sentMessage = response.data.data;
        const msgId = sentMessage._id || sentMessage.id;
        if (msgId) messageIdsRef.current.add(msgId);
        setMessages((prev) => [...prev, sentMessage]);
        onMessageSentRef.current?.();
      }
    } catch (error: any) {
      console.error('Failed to send message:', error);
      toast.error(error.response?.data?.message || 'فشل إرسال الرسالة');
      setNewMessage(messageText);
    } finally {
      setIsSending(false);
    }
  };

  const handleTypingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setNewMessage(value);
    socketService.emit('typing', { conversationId, isTyping: value.length > 0 });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) {
      return date.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
    } else if (date.toDateString() === yesterday.toDateString()) {
      return `أمس ${date.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}`;
    } else {
      return date.toLocaleDateString('ar-SA', { month: 'short', day: 'numeric' });
    }
  };

  const groupMessagesByDate = (msgs: Message[]) => {
    const groups: { date: string; messages: Message[] }[] = [];
    
    msgs.forEach(msg => {
      const date = new Date(msg.createdAt).toDateString();
      const lastGroup = groups[groups.length - 1];
      
      if (lastGroup && lastGroup.date === date) {
        lastGroup.messages.push(msg);
      } else {
        groups.push({ date, messages: [msg] });
      }
    });
    
    return groups;
  };

  const getParticipantAvatar = () => {
    if (participant?.avatar && !imageErrorRef.current['participant']) {
      const baseURL = (import.meta.env.VITE_API_URL || 'http://localhost:5001').replace('/api/v1', '');
      
      if (participant.avatar === 'default-avatar.png') {
        return `${baseURL}/uploads/default-avatar.png`;
      }
      
      if (participant.avatar.startsWith('uploads/')) {
        return `${baseURL}/${participant.avatar}`;
      }
      
      if (participant.avatar.startsWith('/uploads/')) {
        return `${baseURL}${participant.avatar}`;
      }
      
      if (!participant.avatar.includes('/')) {
        return `${baseURL}/uploads/profiles/${participant.avatar}`;
      }
      
      if (participant.avatar.startsWith('http')) {
        return participant.avatar;
      }
      
      return `${baseURL}/${participant.avatar}`;
    }
    
    return DEFAULT_IMAGE;
  };

  const getPropertyImage = () => {
    if (propertyContext?.thumbnail && !imageErrorRef.current['property']) {
      const baseURL = (import.meta.env.VITE_API_URL || 'http://localhost:5001').replace('/api/v1', '');
      const imgPath = propertyContext.thumbnail.startsWith('/') ? propertyContext.thumbnail : `/${propertyContext.thumbnail}`;
      return propertyContext.thumbnail.startsWith('http') ? propertyContext.thumbnail : `${baseURL}${imgPath}`;
    }
    if (propertyContext?.images?.[0] && !imageErrorRef.current['property']) {
      const baseURL = (import.meta.env.VITE_API_URL || 'http://localhost:5001').replace('/api/v1', '');
      const imgPath = propertyContext.images[0].startsWith('/') ? propertyContext.images[0] : `/${propertyContext.images[0]}`;
      return propertyContext.images[0].startsWith('http') ? propertyContext.images[0] : `${baseURL}${imgPath}`;
    }
    return DEFAULT_IMAGE;
  };

  const handleImageError = useCallback((type: 'participant' | 'property') => {
    if (!imageErrorRef.current[type]) {
      imageErrorRef.current[type] = true;
      if (type === 'participant') {
        setParticipant(prev => prev ? { ...prev, avatar: undefined } : null);
      } else {
        setPropertyContext(prev => prev ? { ...prev, thumbnail: undefined } : null);
      }
    }
  }, []);

  const messageGroups = groupMessagesByDate(messages);

  return (
    <div className="flex flex-col h-full bg-[#E5DDD5] w-full relative">
      <div className="flex items-center justify-between bg-white px-4 py-3 shadow-sm z-10 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <button onClick={onClose} className="md:hidden p-2 -ml-2 text-gray-500 hover:bg-gray-100 rounded-full">
            <XMarkIcon className="w-5 h-5" />
          </button>
          
          <div className="relative">
            <img 
              src={getParticipantAvatar()} 
              alt={participant?.name} 
              className="w-10 h-10 rounded-full object-cover border border-gray-200"
              style={{ minWidth: '100%', minHeight: '100%', display: 'block' }}
              crossOrigin="anonymous"
              referrerPolicy="no-referrer"
              onError={() => handleImageError('participant')}
            />
            {participant?.isOnline && (
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></span>
            )}
          </div>
          
          <div>
            <h3 className="font-bold text-gray-900 text-sm">{participant?.name || 'جاري التحميل...'}</h3>
            <p className="text-xs text-gray-500">
              {isTyping ? (
                <span className="text-green-600 font-medium">يكتب الآن...</span>
              ) : conversationStatus === 'closed' ? (
                <span className="text-red-500">محادثة مغلقة</span>
              ) : (
                participant?.isOnline ? 'متصل' : 'آخر ظهور قريباً'
              )}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors hidden sm:block">
            <PhoneIcon className="w-5 h-5" />
          </button>
          <button className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors hidden sm:block">
            <VideoCameraIcon className="w-5 h-5" />
          </button>
          
          {propertyContext && (
            <Link 
              to={`/properties/${propertyContext._id}`} 
              className="flex items-center gap-3 hover:bg-gray-50 p-2 rounded-lg transition-colors hidden sm:flex border border-gray-100 bg-gray-50/50"
            >
              <div className="text-left">
                <p className="text-xs font-bold text-gray-900 truncate max-w-[130px]">{propertyContext.title}</p>
                <p className="text-xs text-blue-600 font-bold">{propertyContext.price.toLocaleString()} ل.س</p>
              </div>
              <img 
                src={getPropertyImage()} 
                alt={propertyContext.title} 
                className="w-10 h-10 rounded-md object-cover border border-gray-200"
                style={{ minWidth: '100%', minHeight: '100%', display: 'block' }}
                crossOrigin="anonymous"
                referrerPolicy="no-referrer"
                onError={() => handleImageError('property')}
              />
            </Link>
          )}
          
          <button 
            onClick={onClose} 
            className="hidden md:block p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div 
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-4"
        style={{ backgroundImage: 'url("https://www.transparenttextures.com/patterns/cubes.png")' }}
        onScroll={(e) => {
          const target = e.target as HTMLDivElement;
          if (target.scrollTop === 0) {
            loadMoreMessages();
          }
        }}
      >
        {isLoading ? (
          <div className="flex justify-center items-center h-full">
            <ArrowPathIcon className="w-8 h-8 text-blue-600 animate-spin" />
          </div>
        ) : (
          messageGroups.map((group) => (
            <div key={group.date}>
              <div className="flex justify-center my-4">
                <span className="bg-white/80 backdrop-blur-sm text-gray-600 text-xs py-1.5 px-4 rounded-lg shadow-sm border border-gray-100">
                  {new Date(group.date).toLocaleDateString('ar-SA', { 
                    weekday: 'long', 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </span>
              </div>
              
              {group.messages.map((msg) => {
                const isMe = msg.sender?._id === currentUserId || msg.sender?.id === currentUserId;

                if (msg.messageType === 'system') {
                  return (
                    <div key={msg._id} className="flex justify-center my-4">
                      <span className="bg-white/80 backdrop-blur-sm text-gray-600 text-xs py-1.5 px-4 rounded-lg shadow-sm border border-gray-100">
                        {msg.content}
                      </span>
                    </div>
                  );
                }

                return (
                  <div key={msg._id} className={`flex ${isMe ? 'justify-start' : 'justify-end'}`}>
                    <div 
                      className={`max-w-[75%] px-4 py-2 shadow-sm relative ${
                        isMe 
                          ? 'bg-[#dcf8c6] text-gray-900 rounded-2xl rounded-tr-none' 
                          : 'bg-white text-gray-900 rounded-2xl rounded-tl-none'
                      }`}
                    >
                      <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{msg.content}</p>
                      <div className={`flex items-center justify-end gap-1 mt-1 ${isMe ? 'text-green-700' : 'text-gray-400'}`}>
                        <span className="text-[10px] opacity-80">{formatTime(msg.createdAt)}</span>
                        {isMe && (
                          <svg 
                            className={`w-3.5 h-3.5 ${msg.read ? 'text-blue-500' : 'text-gray-400'}`} 
                            fill="none" 
                            viewBox="0 0 24 24" 
                            stroke="currentColor"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            {msg.read && (
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 18l4 4L19 12" className="opacity-50" />
                            )}
                          </svg>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))
        )}
        
        {isTyping && (
          <div className="flex justify-end">
            <div className="bg-white px-4 py-3 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-1">
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
              <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="bg-[#f0f2f5] px-4 py-3 flex items-center gap-2 z-10">
        <button className="p-2 text-gray-500 hover:text-gray-700 transition-colors">
          <FaceSmileIcon className="w-6 h-6" />
        </button>
        <button className="p-2 text-gray-500 hover:text-gray-700 transition-colors">
          <PaperClipIcon className="w-6 h-6" />
        </button>
        
        <form onSubmit={handleSendMessage} className="flex-1 flex items-center bg-white rounded-full px-4 py-1.5 shadow-sm border border-gray-200">
          <input
            type="text"
            value={newMessage}
            onChange={handleTypingChange}
            placeholder={conversationStatus === 'closed' ? 'المحادثة مغلقة' : 'اكتب رسالة...'}
            className="flex-1 bg-transparent border-none focus:ring-0 text-sm py-1.5 outline-none"
            dir="rtl"
            disabled={conversationStatus === 'closed' || isSending}
          />
        </form>

        <button 
          onClick={handleSendMessage}
          disabled={!newMessage.trim() || conversationStatus === 'closed' || isSending}
          className={`p-2.5 rounded-full transition-colors flex items-center justify-center ${
            newMessage.trim() && conversationStatus !== 'closed' && !isSending
              ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-md' 
              : 'bg-gray-200 text-gray-400'
          }`}
        >
          {isSending ? (
            <ArrowPathIcon className="w-5 h-5 animate-spin" />
          ) : (
            <PaperAirplaneIcon className="w-5 h-5 transform rotate-180" />
          )}
        </button>
      </div>
    </div>
  );
}
