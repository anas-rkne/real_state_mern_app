import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { 
  HomeIcon, 
  ArrowUturnRightIcon,
  BuildingOfficeIcon,
  MagnifyingGlassIcon,
  ChatBubbleLeftRightIcon
} from '@heroicons/react/24/outline';

// ✅ Floating Shape Component
const FloatingShape = ({ className, delay }: { className: string; delay: number }) => (
  <motion.div
    className={`absolute rounded-full opacity-20 blur-xl ${className}`}
    animate={{ 
      y: [0, -20, 0, 20, 0],
      x: [0, 15, 0, -15, 0],
      scale: [1, 1.1, 1, 0.9, 1]
    }}
    transition={{
      duration: 8,
      delay,
      repeat: Infinity,
      ease: "easeInOut"
    }}
  />
);

// ✅ Suggestion Card Component
const SuggestionCard = ({ title, description, icon: Icon, link, color }: {
  title: string;
  description: string;
  icon: any;
  link: string;
  color: string;
}) => {
  const colors = {
    blue: 'border-blue-200 bg-blue-50 hover:bg-blue-100',
    green: 'border-green-200 bg-green-50 hover:bg-green-100',
    purple: 'border-purple-200 bg-purple-50 hover:bg-purple-100',
  };

  return (
    <motion.div
      whileHover={{ y: -5, scale: 1.02 }}
      className={`p-5 rounded-2xl border-2 transition-all duration-300 cursor-pointer ${colors[color as keyof typeof colors]}`}
      onClick={() => window.location.href = link}
    >
      <div className="flex items-start gap-4">
        <div className={`p-3 rounded-xl bg-white shadow-sm`}>
          <Icon className="w-6 h-6 text-gray-700" />
        </div>
        <div className="flex-1">
          <h3 className="font-bold text-gray-900 mb-1">{title}</h3>
          <p className="text-sm text-gray-600">{description}</p>
        </div>
      </div>
    </motion.div>
  );
};

export default function NotFoundPage() {
  const navigate = useNavigate();

  const suggestions = [
    {
      title: 'استكشاف العقارات',
      description: 'تصفح آلاف العقارات المتاحة للبيع والإيجار',
      icon: BuildingOfficeIcon,
      link: '/properties',
      color: 'blue'
    },
    {
      title: 'البحث المتقدم',
      description: 'ابحث عن عقار حسب المنطقة، السعر، أو المساحة',
      icon: MagnifyingGlassIcon,
      link: '/properties',
      color: 'green'
    },
    {
      title: 'تواصل مع الدعم',
      description: 'هل تحتاج مساعدة؟ فريق الدعم جاهز لمساعدتك',
      icon: ChatBubbleLeftRightIcon,
      link: '/contact',
      color: 'purple'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center px-4 py-20 relative overflow-hidden" dir="rtl">
      
      {/* Background Floating Shapes */}
      <FloatingShape className="w-64 h-64 bg-blue-300 top-10 -left-32" delay={0} />
      <FloatingShape className="w-96 h-96 bg-purple-300 bottom-10 -right-48" delay={2} />
      <FloatingShape className="w-48 h-48 bg-amber-300 top-1/3 right-1/4" delay={4} />
      <FloatingShape className="w-80 h-80 bg-green-300 bottom-20 left-20" delay={1.5} />

      <div className="max-w-4xl mx-auto text-center relative z-10">
        
        {/* Animated 404 Number */}
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, type: 'spring' as const }}
          className="relative mb-8"
        >
          <h1 className="text-[180px] sm:text-[250px] font-black text-transparent bg-clip-text bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 select-none leading-none tracking-tighter">
            404
          </h1>
          
          {/* Decorative elements around 404 */}
          <motion.div 
            initial={{ opacity: 0, rotate: -180 }}
            animate={{ opacity: 1, rotate: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="absolute top-1/2 -right-8 -translate-y-1/2"
          >
            <div className="w-16 h-16 rounded-full border-4 border-dashed border-blue-300 animate-spin-slow"></div>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, rotate: 180 }}
            animate={{ opacity: 1, rotate: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="absolute top-1/2 -left-8 -translate-y-1/2"
          >
            <div className="w-12 h-12 rounded-full border-4 border-dashed border-amber-300 animate-spin-slow-reverse"></div>
          </motion.div>
        </motion.div>

        {/* Error Message */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <div className="inline-block mb-4">
            <span className="bg-gradient-to-r from-red-500 to-red-600 text-white px-4 py-1.5 text-sm font-bold rounded-full shadow-md rotate-3 inline-block">
              ⚠️ الصفحة غير موجودة
            </span>
          </div>
          
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
            عذراً، لقد فقدت طريقك!
          </h2>
          
          <p className="text-lg text-gray-600 max-w-md mx-auto mb-8 leading-relaxed">
            ربما تم نقل الصفحة التي تبحث عنها، أو تمت إزالتها، أو أن الرابط الذي اتبعته غير صحيح.
          </p>
        </motion.div>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12"
        >
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white font-bold rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-1"
          >
            <HomeIcon className="w-5 h-5" />
            العودة إلى الرئيسية
          </Link>
          
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 px-8 py-4 bg-white border-2 border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all shadow-md hover:shadow-lg transform hover:-translate-y-1"
          >
            <ArrowUturnRightIcon className="w-5 h-5" />
            الرجوع للخلف
          </button>
        </motion.div>

        {/* Suggestions */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
        >
          <div className="border-t border-gray-200 pt-8">
            <p className="text-sm text-gray-500 mb-6">قد تجد ما تبحث عنه هنا:</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {suggestions.map((suggestion, index) => (
                <SuggestionCard key={index} {...suggestion} />
              ))}
            </div>
          </div>
        </motion.div>

        {/* Search Box */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.8 }}
          className="mt-12 pt-8 border-t border-gray-200"
        >
          <p className="text-sm text-gray-500 mb-4">أو جرب البحث عن عقار:</p>
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              const searchInput = (e.target as HTMLFormElement).search?.value;
              if (searchInput) {
                window.location.href = `/properties?search=${encodeURIComponent(searchInput)}`;
              }
            }}
            className="max-w-md mx-auto"
          >
            <div className="relative">
              <input
                type="text"
                name="search"
                placeholder="ابحث عن مدينة، حي، أو نوع عقار..."
                className="w-full px-5 py-3 pr-12 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
              <button
                type="submit"
                className="absolute left-2 top-1/2 -translate-y-1/2 p-2 text-gray-400 hover:text-blue-600 transition-colors"
              >
                <MagnifyingGlassIcon className="w-5 h-5" />
              </button>
            </div>
          </form>
        </motion.div>

      </div>
    </div>
  );
}