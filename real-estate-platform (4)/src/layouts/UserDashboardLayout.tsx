import { useState, useCallback, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from '../components/common/NotificationBell';
import { 
  HomeIcon, 
  UserIcon, 
  HeartIcon, 
  ChatBubbleLeftRightIcon, 
  Cog6ToothIcon,
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  XMarkIcon,
  HomeModernIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

// ✅ أيقونة الشعار
const LogoIcon = () => (
  <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
  </svg>
);

// ✅ Skeleton للمستخدم أثناء التحميل
const UserSkeleton = () => (
  <div className="flex items-center gap-3 animate-pulse">
    <div className="w-10 h-10 rounded-full bg-gray-200"></div>
    <div className="flex-1">
      <div className="h-4 bg-gray-200 rounded w-24 mb-1"></div>
      <div className="h-3 bg-gray-200 rounded w-16"></div>
    </div>
  </div>
);

// ✅ Modal تأكيد تسجيل الخروج
const LogoutConfirmModal = ({ isOpen, onClose, onConfirm }: { isOpen: boolean; onClose: () => void; onConfirm: () => void }) => {
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 animate-in fade-in zoom-in duration-200">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
            <ExclamationTriangleIcon className="w-6 h-6 text-red-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-900">تسجيل الخروج</h3>
        </div>
        <p className="text-gray-600 mb-6">
          هل أنت متأكد من رغبتك في تسجيل الخروج من حسابك؟
        </p>
        <div className="flex gap-3">
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors font-medium"
          >
            تسجيل الخروج
          </button>
          <button
            onClick={onClose}
            className="flex-1 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
};

export default function UserDashboardLayout() {
  const { user, logout, isLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // ✅ روابط التنقل - محسنة مع تحديد الأدوار
  const navLinks = [
    { name: 'لوحة التحكم', path: '/user/dashboard', icon: HomeIcon, roles: ['user', 'owner', 'broker', 'admin'] },
    { name: 'الملف الشخصي', path: '/user/profile', icon: UserIcon, roles: ['user', 'owner', 'broker', 'admin'] },
    { name: 'عقاراتي', path: '/user/properties', icon: HomeModernIcon, roles: ['owner', 'broker', 'admin'] },
    { name: 'المفضلة', path: '/user/favorites', icon: HeartIcon, roles: ['user', 'owner', 'broker', 'admin'] },
    { name: 'الاهتمامات', path: '/user/interests', icon: ChatBubbleLeftRightIcon, roles: ['user', 'owner', 'broker', 'admin'] },
    { name: 'المحادثات', path: '/user/messages', icon: ChatBubbleLeftRightIcon, roles: ['user', 'owner', 'broker', 'admin'] },
    { name: 'الإعدادات', path: '/user/settings', icon: Cog6ToothIcon, roles: ['user', 'owner', 'broker', 'admin'] },
  ];

  // ✅ تحسين دالة التحقق من active path
  const isActive = useCallback((path: string) => {
    if (path === '/user/dashboard') {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  }, [location.pathname]);

  // ✅ إغلاق الـ sidebar عند تغيير المسار في الجوال
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  // ✅ معالج تسجيل الخروج
  const handleLogout = useCallback(() => {
    logout();
    navigate('/login');
  }, [logout, navigate]);

  // ✅ معالج إغلاق الـ sidebar عند الضغط على Esc
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSidebarOpen) {
        setIsSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isSidebarOpen]);

  // ✅ الحصول على صورة المستخدم
  const getUserAvatar = () => {
    if (user?.avatar && user.avatar !== 'default-avatar.png') {
      const baseURL = (import.meta.env.VITE_API_URL || 'http://localhost:5001').replace('/api/v1', '');
      const avatarPath = user.avatar.startsWith('/') ? user.avatar : `/${user.avatar}`;
      return user.avatar.startsWith('http') ? user.avatar : `${baseURL}${avatarPath}`;
    }
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'User')}&background=0D9488&color=fff&bold=true`;
  };

  // ✅ الحصول على نص الدور بالعربية
  const getRoleLabel = () => {
    if (!user) return '';
    switch (user.role) {
      case 'admin': return 'مدير النظام';
      case 'owner': return 'مالك عقار';
      case 'broker': return 'وسيط عقاري';
      default: return 'باحث عن عقار';
    }
  };

  // ✅ تصفية الروابط بناءً على دور المستخدم
  const filteredNavLinks = navLinks.filter(link => 
    link.roles.includes(user?.role || 'user')
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden bg-white border-b border-gray-200 p-4 flex items-center justify-between sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsSidebarOpen(true)} 
            className="text-gray-600 hover:text-gray-900 transition-colors p-1 rounded-lg hover:bg-gray-100"
            aria-label="فتح القائمة"
          >
            <Bars3Icon className="w-6 h-6" />
          </button>
          <Link to="/" className="font-bold text-lg text-gray-900">عقارات سوريا</Link>
        </div>
        <NotificationBell />
      </div>

      {/* Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 md:hidden transition-all duration-300"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 right-0 z-50 w-72 bg-white border-l border-gray-200 
        transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0
        shadow-xl md:shadow-none
        ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full'}
      `}>
        <div className="h-full flex flex-col">
          {/* Header */}
          <div className="p-6 flex items-center justify-between border-b border-gray-100">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                <LogoIcon />
              </div>
              <span className="font-bold text-xl text-gray-900">
                عقارات <span className="text-blue-600">سوريا</span>
              </span>
            </Link>
            <button 
              onClick={() => setIsSidebarOpen(false)} 
              className="md:hidden text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-lg hover:bg-gray-100"
              aria-label="إغلاق القائمة"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>

          {/* User Info */}
          <div className="p-6 border-b border-gray-100">
            {isLoading ? (
              <UserSkeleton />
            ) : user ? (
              <div className="flex items-center gap-3">
                <img 
                  src={getUserAvatar()} 
                  alt={user.name} 
                  className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm"
                  loading="lazy"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=0D9488&color=fff`;
                  }}
                />
                <div>
                  <p className="text-sm font-bold text-gray-900 truncate max-w-[140px]">{user.name}</p>
                  <p className="text-xs text-gray-500">{getRoleLabel()}</p>
                </div>
              </div>
            ) : null}
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto scrollbar-thin scrollbar-track-gray-100 scrollbar-thumb-gray-300">
            {filteredNavLinks.map((link) => {
              const Icon = link.icon;
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setIsSidebarOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all duration-200 ${
                    active 
                      ? 'bg-gradient-to-r from-blue-50 to-blue-100 text-blue-700' 
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${active ? 'text-blue-600' : 'text-gray-400'}`} />
                  {link.name}
                  {active && (
                    <div className="w-1 h-6 bg-blue-600 rounded-full mr-auto"></div>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t border-gray-100">
            <button 
              onClick={() => setShowLogoutConfirm(true)}
              className="flex items-center gap-3 w-full px-4 py-3 text-sm font-bold text-red-600 hover:bg-red-50 rounded-xl transition-all duration-200 group"
            >
              <ArrowRightOnRectangleIcon className="w-5 h-5 group-hover:scale-105 transition-transform" />
              تسجيل الخروج
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Desktop Topbar */}
        <header className="hidden md:flex bg-white/80 backdrop-blur-sm border-b border-gray-200 h-16 items-center justify-end px-8 sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <Link 
              to="/" 
              className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors flex items-center gap-1"
            >
              <span>العودة للموقع</span>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </Link>
            <div className="w-px h-6 bg-gray-200"></div>
            <NotificationBell />
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </div>
      </main>

      {/* Logout Confirmation Modal */}
      <LogoutConfirmModal 
        isOpen={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        onConfirm={handleLogout}
      />
    </div>
  );
}