import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  MapPinIcon, 
  PhoneIcon, 
  EnvelopeIcon,
  ClockIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
// ✅ استيراد أيقونات التواصل من lucide-react
import { Facebook, Twitter, Instagram } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';

// ✅ أيقونة Share المخصصة (لأنها غير موجودة في heroicons)
const ShareIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
  </svg>
);

// ✅ Animation variants
const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, type: 'tween' as const } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.2 }
  }
};

// ✅ SocialLink Component مع أيقونات lucide-react
const SocialLink = ({ href, icon: Icon, label, color }: { href: string; icon: any; label: string; color: string }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className={`w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 ${color} transition-all duration-200 hover:scale-110`}
    aria-label={label}
  >
    <Icon className="w-5 h-5" />
  </a>
);

export default function ContactPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });

  // ✅ التحقق من صحة النموذج
  const validateForm = () => {
    const errors: Record<string, string> = {};
    
    if (!formData.name.trim()) {
      errors.name = 'الاسم الكامل مطلوب';
    }
    
    if (!formData.email.trim()) {
      errors.email = 'البريد الإلكتروني مطلوب';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'البريد الإلكتروني غير صحيح';
    }
    
    if (!formData.subject) {
      errors.subject = 'الموضوع مطلوب';
    }
    
    if (!formData.message.trim()) {
      errors.message = 'نص الرسالة مطلوب';
    } else if (formData.message.length < 10) {
      errors.message = 'الرسالة يجب أن تكون 10 أحرف على الأقل';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // ✅ مسح الخطأ عند التعديل
    if (formErrors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error('يرجى تصحيح الأخطاء في النموذج');
      return;
    }

    setIsSubmitting(true);
    try {
      // ✅ إرسال البيانات إلى Backend
      const response = await api.post('/contact', formData);
      
      if (response.data.success) {
        toast.success('تم إرسال رسالتك بنجاح! سنتواصل معك قريباً.');
        setFormData({ name: '', email: '', phone: '', subject: '', message: '' });
        setFormErrors({});
      } else {
        toast.error(response.data.message || 'حدث خطأ، يرجى المحاولة مرة أخرى');
      }
    } catch (error: any) {
      console.error('Contact form error:', error);
      toast.error(error.response?.data?.message || 'حدث خطأ في إرسال الرسالة');
    } finally {
      setIsSubmitting(false);
    }
  };

  const contactInfo = [
    {
      icon: MapPinIcon,
      title: 'العنوان',
      details: ['دمشق، سوريا', 'طريق المزة - الحي الدبلوماسي'],
      color: 'text-blue-600'
    },
    {
      icon: PhoneIcon,
      title: 'رقم الهاتف',
      details: ['+963 11 123 4567', '+963 944 123 456'],
      color: 'text-green-600',
      dir: 'ltr'
    },
    {
      icon: EnvelopeIcon,
      title: 'البريد الإلكتروني',
      details: ['info@syria-realestate.com', 'support@syria-realestate.com'],
      color: 'text-purple-600'
    }
  ];

  // ✅ روابط التواصل مع أيقونات lucide-react
  const socialLinks = [
    { href: 'https://facebook.com', icon: Facebook, label: 'فيسبوك', color: 'hover:bg-[#1877f2] hover:text-white' },
    { href: 'https://twitter.com', icon: Twitter, label: 'تويتر', color: 'hover:bg-[#1da1f2] hover:text-white' },
    { href: 'https://instagram.com', icon: Instagram, label: 'انستغرام', color: 'hover:bg-[#e4405f] hover:text-white' }
  ];

  return (
    <div className="bg-gradient-to-br from-gray-50 to-white min-h-screen py-12" dir="rtl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h1 className="text-4xl sm:text-5xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent mb-4">
            تواصل معنا
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            نحن هنا لمساعدتك. سواء كان لديك استفسار عن عقار، أو تحتاج إلى مساعدة فنية، لا تتردد في التواصل معنا.
          </p>
        </motion.div>

        <motion.div 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={staggerContainer}
          className="grid grid-cols-1 lg:grid-cols-3 gap-12"
        >
          
          {/* Contact Info */}
          <motion.div variants={fadeInUp} className="lg:col-span-1 space-y-8">
            {/* Main Contact Card */}
            <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <EnvelopeIcon className="w-6 h-6 text-blue-600" />
                معلومات التواصل
              </h3>
              
              <div className="space-y-6">
                {contactInfo.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-4 group">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-50 to-blue-100 rounded-full flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                      <item.icon className={`w-6 h-6 ${item.color}`} />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900 mb-1">{item.title}</h4>
                      {item.details.map((detail, i) => (
                        <p key={i} className="text-gray-600 text-sm" dir={item.dir}>
                          {detail}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Working Hours */}
            <div className="bg-gradient-to-br from-blue-600 to-blue-700 p-8 rounded-2xl shadow-lg text-white">
              <div className="flex items-center gap-3 mb-6">
                <ClockIcon className="w-8 h-8" />
                <h3 className="text-xl font-bold">ساعات العمل</h3>
              </div>
              <ul className="space-y-4">
                <li className="flex justify-between items-center border-b border-blue-500 pb-3">
                  <span>الأحد - الخميس</span>
                  <span className="font-medium">9:00 ص - 6:00 م</span>
                </li>
                <li className="flex justify-between items-center border-b border-blue-500 pb-3">
                  <span>السبت</span>
                  <span className="font-medium">10:00 ص - 4:00 م</span>
                </li>
                <li className="flex justify-between items-center">
                  <span>الجمعة</span>
                  <span className="font-medium text-blue-200">مغلق</span>
                </li>
              </ul>
            </div>

            {/* Social Media */}
            <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <ShareIcon className="w-6 h-6 text-blue-600" />
                تابعنا على
              </h3>
              <div className="flex justify-center gap-4">
                {socialLinks.map((social) => (
                  <SocialLink key={social.label} {...social} />
                ))}
              </div>
            </div>
          </motion.div>

          {/* Contact Form */}
          <motion.div variants={fadeInUp} className="lg:col-span-2">
            <div className="bg-white p-8 sm:p-10 rounded-2xl shadow-lg border border-gray-100">
              <h2 className="text-2xl font-bold text-gray-900 mb-8 flex items-center gap-2">
                <EnvelopeIcon className="w-7 h-7 text-blue-600" />
                أرسل لنا رسالة
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Name Field */}
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      الاسم الكامل <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      className={`w-full px-4 py-3 border rounded-xl transition-all bg-gray-50 focus:bg-white ${
                        formErrors.name ? 'border-red-500 focus:ring-red-500' : 'border-gray-200 focus:ring-blue-500 focus:border-blue-500'
                      }`}
                      placeholder="أدخل اسمك الكامل"
                    />
                    {formErrors.name && (
                      <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                        <ExclamationTriangleIcon className="w-3 h-3" />
                        {formErrors.name}
                      </p>
                    )}
                  </div>
                  
                  {/* Phone Field */}
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">رقم الجوال</label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl transition-all bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="09x xxx xxxx"
                      dir="ltr"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Email Field */}
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      البريد الإلكتروني <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      className={`w-full px-4 py-3 border rounded-xl transition-all bg-gray-50 focus:bg-white ${
                        formErrors.email ? 'border-red-500 focus:ring-red-500' : 'border-gray-200 focus:ring-blue-500 focus:border-blue-500'
                      }`}
                      placeholder="example@domain.com"
                      dir="ltr"
                    />
                    {formErrors.email && (
                      <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                        <ExclamationTriangleIcon className="w-3 h-3" />
                        {formErrors.email}
                      </p>
                    )}
                  </div>
                  
                  {/* Subject Field */}
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      الموضوع <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="subject"
                      value={formData.subject}
                      onChange={handleChange}
                      className={`w-full px-4 py-3 border rounded-xl transition-all bg-gray-50 focus:bg-white ${
                        formErrors.subject ? 'border-red-500 focus:ring-red-500' : 'border-gray-200 focus:ring-blue-500 focus:border-blue-500'
                      }`}
                    >
                      <option value="">اختر موضوع الرسالة</option>
                      <option value="inquiry">استفسار عام</option>
                      <option value="support">دعم فني</option>
                      <option value="feedback">اقتراح أو شكوى</option>
                      <option value="partnership">شراكة أعمال</option>
                    </select>
                    {formErrors.subject && (
                      <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                        <ExclamationTriangleIcon className="w-3 h-3" />
                        {formErrors.subject}
                      </p>
                    )}
                  </div>
                </div>

                {/* Message Field */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    نص الرسالة <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    rows={6}
                    className={`w-full px-4 py-3 border rounded-xl transition-all bg-gray-50 focus:bg-white resize-y ${
                      formErrors.message ? 'border-red-500 focus:ring-red-500' : 'border-gray-200 focus:ring-blue-500 focus:border-blue-500'
                    }`}
                    placeholder="اكتب رسالتك هنا بالتفصيل..."
                  />
                  {formErrors.message && (
                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                      <ExclamationTriangleIcon className="w-3 h-3" />
                      {formErrors.message}
                    </p>
                  )}
                </div>

                {/* Submit Button */}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white font-bold rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-70 flex items-center justify-center gap-3 shadow-md"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      جاري الإرسال...
                    </>
                  ) : (
                    <>
                      <EnvelopeIcon className="w-5 h-5" />
                      إرسال الرسالة
                    </>
                  )}
                </motion.button>
              </form>
            </div>
          </motion.div>

        </motion.div>

        {/* Map Section */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-16"
        >
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <MapPinIcon className="w-6 h-6 text-blue-600" />
                موقعنا على الخريطة
              </h3>
            </div>
            <div className="h-96 w-full">
              <iframe
                src="https://www.openstreetmap.org/export/embed.html?bbox=36.2763,33.5102,36.2763,33.5102&layer=mapnik&marker=33.5102,36.2763"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                title="موقع عقارات سوريا"
              />
            </div>
          </div>
        </motion.div>

      </div>
    </div>
  );
}