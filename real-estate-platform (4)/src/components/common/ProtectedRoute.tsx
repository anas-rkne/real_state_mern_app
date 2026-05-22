import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: string[];
}

export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, isInitialized, user } = useAuth();
  const location = useLocation();

  if (isLoading || !isInitialized) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <div className="w-12 h-12 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin mb-4"></div>
        <p className="text-gray-600 font-medium animate-pulse">جاري التحقق من الصلاحيات...</p>
      </div>
    );
  }

  // إذا لم يكن المستخدم مصادقاً، توجيهه إلى صفحة تسجيل الدخول
  // مع حفظ المسار الحالي لإعادته إليه بعد تسجيل الدخول بنجاح
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // التحقق من الأدوار إذا تم تحديدها
  if (allowedRoles && allowedRoles.length > 0) {
    const userRole = user?.role || 'user';
    
    if (!allowedRoles.includes(userRole)) {
      // توجيه المستخدم بناءً على دوره إذا لم يكن لديه صلاحية الوصول
      if (userRole === 'admin') {
        return <Navigate to="/admin" replace />;
      } else {
        return <Navigate to="/user/dashboard" replace />;
      }
    }
  }

  // إذا اجتاز جميع الشروط، عرض المحتوى المحمي
  return <>{children}</>;
}
