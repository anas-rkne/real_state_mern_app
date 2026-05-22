import { motion, useInView, Variants } from 'framer-motion';
import { useRef } from 'react';
import { 
  BuildingOfficeIcon, 
  UserGroupIcon, 
  ShieldCheckIcon,
  GlobeAltIcon,
  ClockIcon,
  CheckCircleIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon
} from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';

// ✅ Animation variants - مصححة
const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: { 
    opacity: 1, 
    y: 0, 
    transition: { duration: 0.6, type: 'tween' as const }
  }
};

const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.2 }
  }
};

const statVariants: Variants = {
  hidden: { opacity: 0, scale: 0.8 },
  visible: { 
    opacity: 1, 
    scale: 1, 
    transition: { duration: 0.5, type: 'spring' as const }
  }
};

// ✅ Animated Counter Component - مصحح
const AnimatedCounter = ({ value, suffix = '', prefix = '' }: { value: number; suffix?: string; prefix?: string }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.5 });
  
  // ✅ تصحيح: دمج القيمة في سلسلة نصية واحدة
  const displayValue = isInView ? `${prefix}${value}${suffix}` : '0';
  
  return (
    <span ref={ref} className="text-4xl font-bold text-blue-600">
      {displayValue}
    </span>
  );
};

// ✅ Stats Card Component - مصحح
const StatCard = ({ icon: Icon, value, label, suffix = '', prefix = '' }: { 
  icon: any; 
  value: number; 
  label: string; 
  suffix?: string; 
  prefix?: string 
}) => (
  <motion.div 
    variants={statVariants}
    className="text-center p-6 bg-white rounded-2xl shadow-sm border border-gray-100"
  >
    <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
      <Icon className="w-7 h-7 text-blue-600" />
    </div>
    <AnimatedCounter value={value} suffix={suffix} prefix={prefix} />
    <p className="text-gray-600 mt-2 font-medium">{label}</p>
  </motion.div>
);

// ✅ Value Card Component - مصحح
const ValueCard = ({ icon: Icon, title, description, delay }: { 
  icon: any; 
  title: string; 
  description: string; 
  delay: number 
}) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, delay, type: 'tween' as const }}
    viewport={{ once: true }}
    whileHover={{ y: -5 }}
    className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center hover:shadow-lg transition-all duration-300"
  >
    <div className="w-16 h-16 bg-gradient-to-br from-blue-50 to-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-5">
      <Icon className="w-8 h-8" />
    </div>
    <h3 className="text-xl font-bold text-gray-900 mb-3">{title}</h3>
    <p className="text-gray-600 leading-relaxed">{description}</p>
  </motion.div>
);

// ✅ Team Member Component - مصحح
const TeamMember = ({ name, role, image, delay }: { 
  name: string; 
  role: string; 
  image: string; 
  delay: number 
}) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.9 }}
    whileInView={{ opacity: 1, scale: 1 }}
    transition={{ duration: 0.4, delay, type: 'tween' as const }}
    viewport={{ once: true }}
    whileHover={{ y: -5 }}
    className="text-center"
  >
    <div className="w-32 h-32 mx-auto mb-4 rounded-full overflow-hidden ring-4 ring-blue-100">
      <img src={image} alt={name} className="w-full h-full object-cover" />
    </div>
    <h4 className="font-bold text-gray-900 text-lg">{name}</h4>
    <p className="text-gray-500 text-sm">{role}</p>
  </motion.div>
);

export default function AboutPage() {
  const statsRef = useRef(null);
  const isStatsInView = useInView(statsRef, { once: true, amount: 0.3 });

  return (
    <div className="bg-white" dir="rtl">
      
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-blue-700 to-blue-900 text-white py-28 px-6 sm:px-12 lg:px-24 text-center overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <svg className="w-full h-full" viewBox="0 0 1000 1000" xmlns="http://www.w3.org/2000/svg">
            <circle cx="100" cy="100" r="50" fill="white" />
            <circle cx="300" cy="200" r="30" fill="white" />
            <circle cx="500" cy="100" r="40" fill="white" />
            <circle cx="700" cy="250" r="25" fill="white" />
            <circle cx="850" cy="150" r="35" fill="white" />
            <circle cx="200" cy="500" r="45" fill="white" />
            <circle cx="800" cy="600" r="55" fill="white" />
            <circle cx="400" cy="700" r="35" fill="white" />
            <circle cx="600" cy="800" r="25" fill="white" />
            <circle cx="900" cy="900" r="30" fill="white" />
          </svg>
        </div>
        
        <div className="relative z-10 max-w-4xl mx-auto">
          <motion.h1 
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, type: 'tween' as const }}
            className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6"
          >
            من نحن
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2, type: 'tween' as const }}
            className="text-xl text-blue-100 leading-relaxed max-w-2xl mx-auto"
          >
            المنصة العقارية الرائدة في سوريا، نربط الباحثين عن العقارات مع أفضل الملاك والوسطاء العقاريين
          </motion.p>
        </div>
        
        {/* Wave Divider */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320" className="w-full">
            <path fill="#ffffff" fillOpacity="1" d="M0,96L48,112C96,128,192,160,288,160C384,160,480,128,576,122.7C672,117,768,139,864,149.3C960,160,1056,160,1152,138.7C1248,117,1344,75,1392,53.3L1440,32L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z" />
          </svg>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <motion.div 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={staggerContainer}
          className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center"
        >
          <motion.div variants={fadeInUp} className="order-2 lg:order-1">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-6">
              رؤيتنا <span className="text-blue-600">ومهمتنا</span>
            </h2>
            <p className="text-gray-600 text-lg leading-relaxed mb-6">
              نسعى لإحداث ثورة في السوق العقاري السوري من خلال توفير حلول تقنية مبتكرة تسهل عملية البحث عن العقارات، وتضمن الشفافية والموثوقية في كل صفقة.
            </p>
            <p className="text-gray-600 text-lg leading-relaxed mb-6">
              مهمتنا هي تمكين الأفراد والشركات من اتخاذ قرارات عقارية صائبة من خلال توفير بيانات دقيقة، خيارات متنوعة، وتجربة مستخدم استثنائية تليق بسمعة السوق العقاري السوري.
            </p>
            <div className="flex items-center gap-4 mt-8">
              <div className="flex items-center gap-2">
                <CheckCircleIcon className="w-5 h-5 text-green-500" />
                <span className="text-gray-700">دقة المعلومات</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircleIcon className="w-5 h-5 text-green-500" />
                <span className="text-gray-700">شفافية تامة</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircleIcon className="w-5 h-5 text-green-500" />
                <span className="text-gray-700">دعم متواصل</span>
              </div>
            </div>
          </motion.div>
          
          <motion.div variants={fadeInUp} className="order-1 lg:order-2">
            <div className="rounded-2xl overflow-hidden shadow-2xl">
              <img 
                src="https://images.unsplash.com/photo-1582407947304-fd86f028f716?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80" 
                alt="عقارات سوريا"
                className="w-full h-full object-cover transform hover:scale-105 transition-transform duration-500"
              />
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* Stats Section */}
      <section ref={statsRef} className="bg-gradient-to-br from-gray-50 to-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, type: 'tween' as const }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl font-bold text-gray-900 mb-4">أرقامنا تتحدث</h2>
            <p className="text-gray-500 text-lg">نفخر بما حققناه معاً</p>
          </motion.div>
          
          <motion.div 
            initial="hidden"
            animate={isStatsInView ? "visible" : "hidden"}
            variants={staggerContainer}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            <StatCard icon={BuildingOfficeIcon} value={2500} label="عقار" suffix="+" />
            <StatCard icon={UserGroupIcon} value={8500} label="عميل" suffix="+" />
            <StatCard icon={GlobeAltIcon} value={15} label="مدينة" suffix="+" />
            <StatCard icon={ClockIcon} value={24} label="ساعة دعم" suffix="/7" />
          </motion.div>
        </div>
      </section>

      {/* Core Values */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, type: 'tween' as const }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl font-bold text-gray-900 mb-4">قيمنا الأساسية</h2>
          <p className="text-gray-500 text-lg">المبادئ التي توجه عملنا وتصنع الفارق</p>
        </motion.div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <ValueCard 
            icon={ShieldCheckIcon}
            title="الموثوقية والشفافية"
            description="نضمن دقة المعلومات وصحة الإعلانات العقارية لنوفر بيئة آمنة لجميع المستخدمين في سوريا."
            delay={0}
          />
          <ValueCard 
            icon={BuildingOfficeIcon}
            title="خيارات واسعة"
            description="نقدم آلاف العقارات المتنوعة التي تناسب جميع الاحتياجات والميزانيات في مختلف المدن السورية."
            delay={0.1}
          />
          <ValueCard 
            icon={UserGroupIcon}
            title="خدمة عملاء متميزة"
            description="فريقنا متواجد دائماً لتقديم الدعم والمشورة والإجابة على استفساراتكم على مدار الساعة."
            delay={0.2}
          />
        </div>
      </section>

      {/* Team Section */}
      <section className="bg-gray-50 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, type: 'tween' as const }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl font-bold text-gray-900 mb-4">فريق الخبراء</h2>
            <p className="text-gray-500 text-lg">نخبة من المتخصصين في مجال العقارات والتقنية</p>
          </motion.div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <TeamMember 
              name="أحمد الحسين"
              role="المدير التنفيذي"
              image="https://randomuser.me/api/portraits/men/1.jpg"
              delay={0}
            />
            <TeamMember 
              name="هيا العلي"
              role="مديرة التسويق"
              image="https://randomuser.me/api/portraits/women/2.jpg"
              delay={0.1}
            />
            <TeamMember 
              name="محمد خير"
              role="رئيس قسم التطوير"
              image="https://randomuser.me/api/portraits/men/3.jpg"
              delay={0.2}
            />
            <TeamMember 
              name="غنى سويد"
              role="مديرة خدمة العملاء"
              image="https://randomuser.me/api/portraits/women/4.jpg"
              delay={0.3}
            />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-blue-600 to-blue-800 py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, type: 'tween' as const }}
          >
            <h2 className="text-3xl font-bold text-white mb-4">هل لديك سؤال أو استفسار؟</h2>
            <p className="text-blue-100 text-lg mb-8">
              فريقنا جاهز للإجابة عن جميع استفساراتك على مدار الساعة
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link 
                to="/contact"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white text-blue-600 rounded-xl font-bold hover:bg-gray-100 transition-colors"
              >
                <EnvelopeIcon className="w-5 h-5" />
                اتصل بنا
              </Link>
              <Link 
                to="/properties"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-blue-500 text-white rounded-xl font-bold hover:bg-blue-400 transition-colors"
              >
                <BuildingOfficeIcon className="w-5 h-5" />
                ابحث عن عقار
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Contact Info Footer */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <EnvelopeIcon className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">البريد الإلكتروني</p>
              <a href="mailto:info@syria-realestate.com" className="font-medium text-gray-900 hover:text-blue-600">
                info@syria-realestate.com
              </a>
            </div>
          </div>
          
          <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <PhoneIcon className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">رقم الهاتف</p>
              <a href="tel:+96311234567" className="font-medium text-gray-900 hover:text-blue-600" dir="ltr">
                +963 11 123 4567
              </a>
            </div>
          </div>
          
          <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <MapPinIcon className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">العنوان</p>
              <p className="font-medium text-gray-900">دمشق، سوريا</p>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}