import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Bars3Icon, 
  XMarkIcon, 
  UserIcon, 
  ArrowRightOnRectangleIcon, 
  Cog6ToothIcon,
  HomeIcon,
  BuildingOffice2Icon,
  HeartIcon,
  ChatBubbleLeftRightIcon,
  Squares2X2Icon
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import NotificationBell from './NotificationBell';

// ✅ ثوابت لتجنب إعادة الإنشاء
const AVATAR_FALLBACK_URL = 'https://ui-avatars.com/api/';
const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5001').replace('/api/v1', '');

// ✅ أيقونات الـ SVG كـ components منفصلة
const LogoIcon = () => (
  <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
  </svg>
);

const DashboardIcon = () => (
  <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
  </svg>
);

export default function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // ✅ استخدام useMemo لتجنب إعادة حساب الروابط في كل re-render
  const navLinks = useMemo(() => {
    const links = [
      { name: 'الرئيسية', path: '/', icon: HomeIcon },
      { name: 'العقارات', path: '/properties', icon: BuildingOffice2Icon },
    ];
    
    if (isAuthenticated) {
      links.push(
        { name: 'لوحة التحكم', path: '/user/dashboard', icon: Squares2X2Icon },
        { name: 'المفضلة', path: '/user/favorites', icon: HeartIcon },
        { name: 'المحادثات', path: '/user/messages', icon: ChatBubbleLeftRightIcon }
      );
    }
    
    return links;
  }, [isAuthenticated]);

  // ✅ استخدام useCallback لحساب URL الصورة
  const getUserAvatar = useCallback(() => {
    if (avatarError) {
      return `${AVATAR_FALLBACK_URL}?name=${encodeURIComponent(user?.name || 'User')}&background=0D9488&color=fff`;
    }
    
    if (user?.avatar) {
      const avatarPath = user.avatar.startsWith('/') ? user.avatar : `/${user.avatar}`;
      const avatarUrl = user.avatar.startsWith('http') ? user.avatar : `${API_BASE_URL}${avatarPath}`;
      return avatarUrl;
    }
    
    return `${AVATAR_FALLBACK_URL}?name=${encodeURIComponent(user?.name || 'User')}&background=0D9488&color=fff`;
  }, [user?.avatar, user?.name, avatarError]);

  // ✅ معالج خطأ الصورة
  const handleAvatarError = () => {
    if (!avatarError) {
      setAvatarError(true);
    }
  };

  // إغلاق قائمة المستخدم عند النقر خارجها
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // إغلاق القائمة الجانبية عند تغيير المسار
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsUserMenuOpen(false);
  }, [location.pathname]);

  // ✅ التحقق من active path مع دعم الـ sub-routes
  const isActive = useCallback((path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm shadow-sm border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          
          {/* الشعار */}
          <div className="flex-shrink-0 flex items-center">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-blue-700 rounded-xl flex items-center justify-center shadow-md group-hover:shadow-lg group-hover:scale-105 transition-all duration-200">
                <LogoIcon />
              </div>
              <span className="font-bold text-xl text-gray-900 tracking-tight">
                عقارات <span className="text-blue-600">سوريا</span>
              </span>
            </Link>
          </div>

          {/* روابط التنقل (Desktop) */}
          <nav className="hidden md:flex items-center gap-1 h-full">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    active 
                      ? 'bg-blue-50 text-blue-600' 
                      : 'text-gray-600 hover:bg-gray-50 hover:text-blue-600'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {link.name}
                </Link>
              );
            })}
          </nav>

          {/* القسم الأيسر (المصادقة والإشعارات) */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <>
                <NotificationBell />
                
                {/* قائمة المستخدم المنسدلة */}
                <div className="relative" ref={userMenuRef}>
                  <button 
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center gap-2 p-1 rounded-full hover:bg-gray-50 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
                    aria-label="قائمة المستخدم"
                  >
                    <img 
                      src={getUserAvatar()} 
                      alt={user?.name} 
                      className="w-8 h-8 rounded-full object-cover border-2 border-white shadow-sm"
                      onError={handleAvatarError}
                      loading="lazy"
                    />
                    <span className="text-sm font-medium text-gray-700 hidden lg:inline-block">{user?.name?.split(' ')[0]}</span>
                  </button>

                  {isUserMenuOpen && (
                    <div className="absolute left-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="px-4 py-3 border-b border-gray-100 mb-1">
                        <p className="text-sm font-semibold text-gray-900 truncate">{user?.name}</p>
                        <p className="text-xs text-gray-500 truncate mt-0.5">{user?.email}</p>
                        {user?.role && (
                          <span className="inline-block mt-1.5 text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                            {user.role === 'admin' ? 'مدير' : user.role === 'owner' ? 'مالك' : user.role === 'broker' ? 'وسيط' : 'مستخدم'}
                          </span>
                        )}
                      </div>
                      
                      <Link to="/user/dashboard" onClick={() => setIsUserMenuOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors">
                        <DashboardIcon />
                        لوحة التحكم
                      </Link>
                      
                      <Link to="/user/profile" onClick={() => setIsUserMenuOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors">
                        <UserIcon className="w-5 h-5 text-gray-400" />
                        الملف الشخصي
                      </Link>
                      
                      <Link to="/user/settings" onClick={() => setIsUserMenuOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors">
                        <Cog6ToothIcon className="w-5 h-5 text-gray-400" />
                        الإعدادات
                      </Link>
                      
                      <div className="border-t border-gray-100 mt-1 pt-1">
                        <button 
                          onClick={() => { logout(); setIsUserMenuOpen(false); }} 
                          className="flex items-center gap-3 w-full text-right px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <ArrowRightOnRectangleIcon className="w-5 h-5" />
                          تسجيل خروج
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link 
                  to="/login" 
                  className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors px-3 py-2 rounded-lg hover:bg-gray-50"
                >
                  تسجيل دخول
                </Link>
                <Link 
                  to="/register" 
                  className="text-sm font-medium bg-blue-600 text-white px-5 py-2 rounded-xl hover:bg-blue-700 transition-all shadow-sm hover:shadow-md"
                >
                  حساب جديد
                </Link>
              </div>
            )}
          </div>

          {/* زر القائمة الجانبية (Mobile) */}
          <div className="flex items-center md:hidden gap-2">
            {isAuthenticated && <NotificationBell />}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-xl text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:outline-none transition-colors"
              aria-label={isMobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            >
              {isMobileMenuOpen ? (
                <XMarkIcon className="block h-6 w-6" aria-hidden="true" />
              ) : (
                <Bars3Icon className="block h-6 w-6" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* القائمة الجانبية (Mobile Menu) - محسنة */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-gray-100 shadow-xl absolute w-full animate-in slide-in-from-top-2 duration-200 max-h-[calc(100vh-64px)] overflow-y-auto">
          <div className="px-4 pt-3 pb-4 space-y-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-colors ${
                    active ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-50 hover:text-blue-600'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {link.name}
                </Link>
              );
            })}
          </div>
          
          {/* قسم المصادقة في الجوال - محسن */}
          <div className="pt-4 pb-6 border-t border-gray-100 bg-gradient-to-b from-gray-50/50 to-white">
            {isAuthenticated ? (
              <div className="px-5 space-y-4">
                <div className="flex items-center gap-3 p-3 bg-white rounded-xl shadow-sm">
                  <img 
                    src={getUserAvatar()} 
                    alt={user?.name} 
                    className="w-12 h-12 rounded-full object-cover border border-white shadow-sm"
                    onError={handleAvatarError}
                    loading="lazy"
                  />
                  <div className="flex-1">
                    <div className="text-base font-bold text-gray-900">{user?.name}</div>
                    <div className="text-sm text-gray-500 truncate">{user?.email}</div>
                    {user?.role && (
                      <span className="inline-block mt-1 text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                        {user.role === 'admin' ? 'مدير' : user.role === 'owner' ? 'مالك' : user.role === 'broker' ? 'وسيط' : 'مستخدم'}
                      </span>
                    )}
                  </div>
                </div>
                
                <div className="space-y-1">
                  <Link to="/user/profile" className="flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium text-gray-700 hover:bg-white hover:shadow-sm transition-all">
                    <UserIcon className="w-5 h-5 text-gray-400" />
                    الملف الشخصي
                  </Link>
                  <Link to="/user/settings" className="flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium text-gray-700 hover:bg-white hover:shadow-sm transition-all">
                    <Cog6ToothIcon className="w-5 h-5 text-gray-400" />
                    الإعدادات
                  </Link>
                  <button 
                    onClick={logout} 
                    className="flex items-center gap-3 w-full text-right px-4 py-3 rounded-xl text-base font-medium text-red-600 hover:bg-red-50 transition-all"
                  >
                    <ArrowRightOnRectangleIcon className="w-5 h-5" />
                    تسجيل خروج
                  </button>
                </div>
              </div>
            ) : (
              <div className="px-5 flex flex-col gap-3">
                <Link 
                  to="/login" 
                  className="block w-full text-center px-4 py-3 border border-gray-300 rounded-xl text-base font-medium text-gray-700 hover:bg-white hover:shadow-sm transition-all"
                >
                  تسجيل دخول
                </Link>
                <Link 
                  to="/register" 
                  className="block w-full text-center px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl text-base font-bold text-white hover:from-blue-700 hover:to-blue-800 shadow-sm transition-all"
                >
                  حساب جديد
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}