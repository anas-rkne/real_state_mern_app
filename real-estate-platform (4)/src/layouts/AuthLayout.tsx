import { Outlet, Link } from 'react-router-dom';
import { motion } from 'framer-motion'; // ✅ موجود في package.json

// ✅ أيقونة الشعار (مستقلة لإعادة الاستخدام)
const LogoIcon = () => (
  <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
  </svg>
);

// ✅ عناصر زخرفية للخلفية
const BackgroundDecorations = () => (
  <>
    <div className="absolute top-0 left-0 w-72 h-72 bg-blue-200/30 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
    <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-200/20 rounded-full blur-3xl translate-x-1/3 translate-y-1/3" />
    <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-amber-200/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
  </>
);

// ✅ خط زخرفي للشعار
const DecorativeLine = () => (
  <div className="flex items-center justify-center gap-2 mt-3">
    <div className="w-12 h-px bg-gradient-to-r from-transparent to-blue-400" />
    <div className="w-2 h-2 bg-blue-500 rounded-full" />
    <div className="w-12 h-px bg-gradient-to-l from-transparent to-blue-400" />
  </div>
);

export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden" dir="rtl">
      
      {/* ✅ عناصر زخرفية في الخلفية */}
      <BackgroundDecorations />

      <div className="relative z-10">
        {/* ✅ الشعار مع Animation */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="sm:mx-auto sm:w-full sm:max-w-md mb-8 text-center"
        >
          <Link 
            to="/" 
            className="text-3xl font-extrabold text-gray-900 flex items-center justify-center gap-3 group"
          >
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all duration-300 group-hover:scale-105">
              <LogoIcon />
            </div>
            <span className="bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
              عقارات <span className="text-blue-600">سوريا</span>
            </span>
          </Link>
          
          {/* ✅ خط زخرفي تحت الشعار */}
          <DecorativeLine />
          
          {/* ✅ نص ترحيبي */}
          <p className="mt-4 text-sm text-gray-500">
            مرحباً بك في منصة عقارات سوريا
          </p>
        </motion.div>

        {/* ✅ الـ Outlet مع Animation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <Outlet />
        </motion.div>

        {/* ✅ روابط إضافية في التذييل */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-8 text-center text-sm text-gray-500"
        >
          <Link to="/" className="hover:text-blue-600 transition-colors">
            ← العودة إلى الصفحة الرئيسية
          </Link>
        </motion.div>
      </div>
    </div>
  );
}