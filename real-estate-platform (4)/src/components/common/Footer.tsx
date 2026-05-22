import { Link } from 'react-router-dom';
import { 
  MapPinIcon, 
  PhoneIcon, 
  EnvelopeIcon,
  HomeIcon,
  BuildingOffice2Icon,
  ChatBubbleLeftRightIcon,      // ✅ بدلاً من MessageCircleMoreIcon
  QuestionMarkCircleIcon,        // ✅ بدلاً من HelpCircleIcon
  DocumentTextIcon,              // ✅ موجود
  ShieldCheckIcon
} from '@heroicons/react/24/outline';

// ✅ استيراد أيقونات التواصل الاجتماعي من lucide-react
import { Facebook, Twitter, Instagram } from 'lucide-react';

// ✅ معلومات الاتصال (يمكن وضعها في env)
const CONTACT_INFO = {
  email: import.meta.env.VITE_CONTACT_EMAIL || 'info@syria-realestate.com',
  phone: import.meta.env.VITE_CONTACT_PHONE || '011-1234567',
  address: import.meta.env.VITE_CONTACT_ADDRESS || 'دمشق، سوريا',
};

// ✅ روابط التواصل الاجتماعي
const SOCIAL_LINKS = {
  facebook: import.meta.env.VITE_FACEBOOK_URL || 'https://facebook.com',
  twitter: import.meta.env.VITE_TWITTER_URL || 'https://twitter.com',
  instagram: import.meta.env.VITE_INSTAGRAM_URL || 'https://instagram.com',
};

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-900 text-white pt-16 pb-8 border-t border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12 mb-12">
          
          {/* معلومات المنصة */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-2 group inline-block">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-700 rounded-lg flex items-center justify-center shadow-md group-hover:shadow-lg group-hover:scale-105 transition-all duration-200">
                <HomeIcon className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-xl tracking-tight text-white">
                عقارات <span className="text-blue-400">سوريا</span>
              </span>
            </Link>
            <p className="text-gray-400 text-sm leading-relaxed">
              المنصة الأولى الرائدة في سوريا للبحث عن العقارات. نوفر لك أفضل الخيارات للبيع والإيجار بكل سهولة وموثوقية.
            </p>
            
            {/* إحصاءات سريعة */}
            <div className="flex items-center gap-4 pt-2">
              <div className="text-center">
                <div className="text-xl font-bold text-blue-400">500+</div>
                <div className="text-xs text-gray-500">عقار</div>
              </div>
              <div className="w-px h-8 bg-gray-700"></div>
              <div className="text-center">
                <div className="text-xl font-bold text-blue-400">1000+</div>
                <div className="text-xs text-gray-500">عميل</div>
              </div>
              <div className="w-px h-8 bg-gray-700"></div>
              <div className="text-center">
                <div className="text-xl font-bold text-blue-400">15+</div>
                <div className="text-xs text-gray-500">مدينة</div>
              </div>
            </div>
          </div>

          {/* روابط سريعة */}
          <div>
            <h3 className="text-lg font-bold mb-4 text-gray-100">روابط سريعة</h3>
            <ul className="space-y-3">
              <li>
                <Link 
                  to="/properties" 
                  className="text-gray-400 hover:text-blue-400 transition-colors text-sm flex items-center gap-2 group"
                >
                  <BuildingOffice2Icon className="w-4 h-4 text-gray-500 group-hover:text-blue-400 transition-colors" />
                  العقارات
                </Link>
              </li>
              <li>
                <Link 
                  to="/about" 
                  className="text-gray-400 hover:text-blue-400 transition-colors text-sm flex items-center gap-2 group"
                >
                  <ChatBubbleLeftRightIcon className="w-4 h-4 text-gray-500 group-hover:text-blue-400 transition-colors" />
                  عن المنصة
                </Link>
              </li>
              <li>
                <Link 
                  to="/contact" 
                  className="text-gray-400 hover:text-blue-400 transition-colors text-sm flex items-center gap-2 group"
                >
                  <EnvelopeIcon className="w-4 h-4 text-gray-500 group-hover:text-blue-400 transition-colors" />
                  اتصل بنا
                </Link>
              </li>
            </ul>
          </div>

          {/* الدعم والمساعدة */}
          <div>
            <h3 className="text-lg font-bold mb-4 text-gray-100">الدعم والمساعدة</h3>
            <ul className="space-y-3">
              <li>
                <Link 
                  to="/faq" 
                  className="text-gray-400 hover:text-blue-400 transition-colors text-sm flex items-center gap-2 group"
                >
                  <QuestionMarkCircleIcon className="w-4 h-4 text-gray-500 group-hover:text-blue-400 transition-colors" />
                  الأسئلة الشائعة
                </Link>
              </li>
              <li>
                <Link 
                  to="/terms" 
                  className="text-gray-400 hover:text-blue-400 transition-colors text-sm flex items-center gap-2 group"
                >
                  <DocumentTextIcon className="w-4 h-4 text-gray-500 group-hover:text-blue-400 transition-colors" />
                  شروط الخدمة
                </Link>
              </li>
              <li>
                <Link 
                  to="/privacy" 
                  className="text-gray-400 hover:text-blue-400 transition-colors text-sm flex items-center gap-2 group"
                >
                  <ShieldCheckIcon className="w-4 h-4 text-gray-500 group-hover:text-blue-400 transition-colors" />
                  سياسة الخصوصية
                </Link>
              </li>
            </ul>
          </div>

          {/* معلومات الاتصال */}
          <div>
            <h3 className="text-lg font-bold mb-4 text-gray-100">معلومات الاتصال</h3>
            <ul className="space-y-4">
              <li className="flex items-start gap-3 text-gray-400 text-sm group">
                <EnvelopeIcon className="w-5 h-5 text-blue-500 shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                <a 
                  href={`mailto:${CONTACT_INFO.email}`} 
                  className="hover:text-blue-400 transition-colors break-all"
                  aria-label="البريد الإلكتروني"
                >
                  {CONTACT_INFO.email}
                </a>
              </li>
              <li className="flex items-start gap-3 text-gray-400 text-sm group">
                <PhoneIcon className="w-5 h-5 text-blue-500 shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                <a 
                  href={`tel:${CONTACT_INFO.phone.replace(/-/g, '')}`} 
                  className="hover:text-blue-400 transition-colors"
                  dir="ltr"
                  aria-label="رقم الهاتف"
                >
                  {CONTACT_INFO.phone}
                </a>
              </li>
              <li className="flex items-start gap-3 text-gray-400 text-sm group">
                <MapPinIcon className="w-5 h-5 text-blue-500 shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                <span>{CONTACT_INFO.address}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* حقوق النشر وشبكات التواصل */}
        <div className="pt-8 border-t border-gray-800 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-gray-500 text-sm text-center md:text-right">
            © {currentYear} عقارات سوريا. جميع الحقوق محفوظة.
          </p>
          
          {/* شبكات التواصل الاجتماعي - باستخدام lucide-react */}
          <div className="flex items-center gap-3">
            {/* Facebook */}
            <a
              href={SOCIAL_LINKS.facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="group"
              aria-label="فيسبوك"
            >
              <div className="w-9 h-9 rounded-full bg-gray-800 flex items-center justify-center text-gray-400 hover:bg-blue-600 transition-all duration-200">
                <Facebook className="w-4 h-4 group-hover:scale-110 transition-transform" />
              </div>
            </a>
            
            {/* Twitter/X */}
            <a
              href={SOCIAL_LINKS.twitter}
              target="_blank"
              rel="noopener noreferrer"
              className="group"
              aria-label="تويتر"
            >
              <div className="w-9 h-9 rounded-full bg-gray-800 flex items-center justify-center text-gray-400 hover:bg-sky-500 transition-all duration-200">
                <Twitter className="w-4 h-4 group-hover:scale-110 transition-transform" />
              </div>
            </a>
            
            {/* Instagram */}
            <a
              href={SOCIAL_LINKS.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="group"
              aria-label="انستغرام"
            >
              <div className="w-9 h-9 rounded-full bg-gray-800 flex items-center justify-center text-gray-400 hover:bg-pink-600 transition-all duration-200">
                <Instagram className="w-4 h-4 group-hover:scale-110 transition-transform" />
              </div>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}