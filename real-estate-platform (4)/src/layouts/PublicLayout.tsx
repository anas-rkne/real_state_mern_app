import { Outlet } from 'react-router-dom';
import Header from '../components/common/Header';
import Footer from '../components/common/Footer';

// ✅ رابط التخطي للمحتوى (Accessibility)
const SkipToContent = () => (
  <a
    href="#main-content"
    className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:right-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-blue-600 focus:text-white focus:rounded-lg focus:shadow-lg focus:outline-none"
  >
    تخطي إلى المحتوى الرئيسي
  </a>
);

// ✅ مكون التحميل (Skeleton - يمكن تفعيله لاحقاً)
const MainSkeleton = () => (
  <div className="container-custom py-8">
    <div className="animate-pulse">
      <div className="h-96 bg-gray-200 rounded-2xl mb-8"></div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-80 bg-gray-200 rounded-2xl"></div>
        ))}
      </div>
    </div>
  </div>
);

interface PublicLayoutProps {
  isLoading?: boolean;  // ✅ دعم حالة التحميل
}

export default function PublicLayout({ isLoading = false }: PublicLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-50 via-white to-gray-100" dir="rtl">
      {/* ✅ رابط التخطي للمحتوى (محسن للمستخدمين الذين يستخدمون قارئات الشاشة) */}
      <SkipToContent />
      
      {/* ✅ الـ Header */}
      <Header />
      
      {/* ✅ المحتوى الرئيسي مع ID للتخطي */}
      <main id="main-content" className="flex-1" tabIndex={-1}>
        {isLoading ? <MainSkeleton /> : <Outlet />}
      </main>
      
      {/* ✅ الـ Footer */}
      <Footer />
    </div>
  );
}