import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FunnelIcon, 
  EyeIcon, 
  CheckCircleIcon,
  XMarkIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon,
  FlagIcon,
  UserIcon,
  BuildingOfficeIcon,
  ChatBubbleLeftRightIcon,
  DocumentTextIcon,
  NoSymbolIcon
} from '@heroicons/react/24/outline';
import { CheckBadgeIcon } from '@heroicons/react/24/solid';
import toast from 'react-hot-toast';
import api from '../../services/api';

// ✅ واجهات متطابقة مع Backend
interface Reporter {
  _id: string;
  name: string;
  email: string;
  avatar?: string;
}

interface Resolution {
  actionTaken: string;
  notes: string;
  resolvedAt: string;
  resolvedBy?: {
    _id: string;
    name: string;
  };
}

interface Report {
  _id: string;
  type: 'property' | 'user' | 'message' | 'review' | 'conversation' | 'other';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'resolved' | 'rejected' | 'reviewing';
  reason: string;
  description: string;
  reporter: Reporter;
  targetId: string;
  targetModel: 'Property' | 'User' | 'Message' | 'Review' | 'Conversation';
  createdAt: string;
  updatedAt?: string;
  resolution?: Resolution;
  category?: string;
}

interface PaginationData {
  currentPage: number;
  totalPages: number;
  totalResults: number;
}

// ✅ Skeleton Loader
const TableSkeleton = () => (
  <div className="animate-pulse">
    {[1, 2, 3, 4, 5].map((i) => (
      <div key={i} className="flex items-center gap-4 px-6 py-4 border-b border-gray-100">
        <div className="flex-1">
          <div className="h-5 bg-gray-200 rounded w-48 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-32"></div>
        </div>
        <div className="h-6 bg-gray-200 rounded w-20"></div>
        <div className="h-6 bg-gray-200 rounded w-24"></div>
        <div className="h-6 bg-gray-200 rounded w-20"></div>
        <div className="h-8 bg-gray-200 rounded w-16"></div>
      </div>
    ))}
  </div>
);

// ✅ Stat Card Component
const StatCard = ({ title, value, icon: Icon, color, trend }: { 
  title: string; 
  value: number; 
  icon: any; 
  color: string;
  trend?: { value: number; label: string };
}) => (
  <motion.div
    whileHover={{ y: -2 }}
    className={`bg-gradient-to-br ${color} rounded-2xl p-5 shadow-sm`}
  >
    <div className="flex items-center justify-between">
      <div>
        <p className="text-white/80 text-sm mb-1">{title}</p>
        <p className="text-white text-2xl font-bold">{value.toLocaleString()}</p>
        {trend && (
          <p className="text-white/70 text-xs mt-1">{trend.label}</p>
        )}
      </div>
      <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
  </motion.div>
);

// ✅ Priority Badge Component
const PriorityBadge = ({ priority }: { priority: Report['priority'] }) => {
  const config = {
    urgent: { label: 'عاجل جداً', color: 'bg-red-100 text-red-700 border-red-200', icon: ExclamationTriangleIcon },
    high: { label: 'عالي', color: 'bg-orange-100 text-orange-700 border-orange-200', icon: ExclamationTriangleIcon },
    medium: { label: 'متوسط', color: 'bg-amber-100 text-amber-700 border-amber-200', icon: FlagIcon },
    low: { label: 'منخفض', color: 'bg-blue-100 text-blue-700 border-blue-200', icon: FlagIcon },
  };
  
  const { label, color, icon: Icon } = config[priority];
  
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-lg border ${color}`}>
      <Icon className="w-3.5 h-3.5" />
      {label}
    </span>
  );
};

// ✅ Status Badge Component
const StatusBadge = ({ status }: { status: Report['status'] }) => {
  const config = {
    resolved: { label: 'تم الحل', color: 'bg-green-100 text-green-700', icon: CheckBadgeIcon },
    pending: { label: 'قيد الانتظار', color: 'bg-amber-100 text-amber-700', icon: ExclamationTriangleIcon },
    rejected: { label: 'مرفوض', color: 'bg-gray-100 text-gray-700', icon: XMarkIcon },
    reviewing: { label: 'قيد المراجعة', color: 'bg-purple-100 text-purple-700', icon: EyeIcon },
  };
  
  const { label, color, icon: Icon } = config[status] || config.pending;
  
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-lg ${color}`}>
      <Icon className="w-3.5 h-3.5" />
      {label}
    </span>
  );
};

// ✅ Type Badge Component
const TypeBadge = ({ type }: { type: Report['type'] }) => {
  const config = {
    property: { label: 'عقار', color: 'bg-blue-100 text-blue-700', icon: BuildingOfficeIcon },
    user: { label: 'مستخدم', color: 'bg-purple-100 text-purple-700', icon: UserIcon },
    message: { label: 'رسالة', color: 'bg-cyan-100 text-cyan-700', icon: ChatBubbleLeftRightIcon },
    review: { label: 'تقييم', color: 'bg-amber-100 text-amber-700', icon: DocumentTextIcon },
    conversation: { label: 'محادثة', color: 'bg-emerald-100 text-emerald-700', icon: ChatBubbleLeftRightIcon },
    other: { label: 'أخرى', color: 'bg-gray-100 text-gray-700', icon: FlagIcon },
  };
  
  const { label, color, icon: Icon } = config[type] || config.other;
  
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-lg ${color}`}>
      <Icon className="w-3.5 h-3.5" />
      {label}
    </span>
  );
};

// ✅ Report Row Component
const ReportRow = ({ 
  report, 
  index,
  onView, 
  onResolve,
}: { 
  report: Report; 
  index: number;
  onView: (report: Report) => void;
  onResolve: (report: Report) => void;
}) => {
  return (
    <motion.tr
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.03 }}
      className="hover:bg-gradient-to-r hover:from-gray-50 hover:to-white transition-all duration-200 group"
    >
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-red-50 rounded-lg flex items-center justify-center group-hover:bg-red-100 transition-colors">
            <ExclamationTriangleIcon className="w-4 h-4 text-red-500" />
          </div>
          <div>
            <div className="font-bold text-gray-900 truncate max-w-[200px]">{report.reason}</div>
            <div className="flex items-center gap-1 mt-1">
              <span className="text-xs text-gray-400">من:</span>
              <span className="text-xs font-medium text-gray-600">{report.reporter?.name || 'غير معروف'}</span>
            </div>
          </div>
        </div>
      </td>
      <td className="px-6 py-4">
        <TypeBadge type={report.type} />
      </td>
      <td className="px-6 py-4">
        <PriorityBadge priority={report.priority} />
      </td>
      <td className="px-6 py-4">
        <StatusBadge status={report.status} />
      </td>
      <td className="px-6 py-4 text-sm text-gray-500">
        {new Date(report.createdAt).toLocaleDateString('ar-SA')}
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center justify-center gap-2">
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onView(report)}
            className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-200"
            title="عرض التفاصيل"
          >
            <EyeIcon className="w-5 h-5" />
          </motion.button>
          
          {report.status === 'pending' && (
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onResolve(report)}
              className="p-2 text-green-500 hover:text-green-700 hover:bg-green-50 rounded-lg transition-all duration-200"
              title="حل البلاغ"
            >
              <CheckCircleIcon className="w-5 h-5" />
            </motion.button>
          )}
        </div>
      </td>
    </motion.tr>
  );
};

export default function AdminReportsPage() {
  // State
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pagination, setPagination] = useState<PaginationData>({ currentPage: 1, totalPages: 1, totalResults: 0 });
  
  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Modals State
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Resolve Form State
  const [resolveStatus, setResolveStatus] = useState<'resolved' | 'rejected'>('resolved');
  const [resolveAction, setResolveAction] = useState('');
  const [resolveNotes, setResolveNotes] = useState('');

  // ✅ Stats
  const stats = useMemo(() => {
    const total = pagination.totalResults;
    const pending = reports.filter(r => r.status === 'pending').length;
    const urgent = reports.filter(r => r.priority === 'urgent').length;
    const resolved = reports.filter(r => r.status === 'resolved').length;
    return { total, pending, urgent, resolved };
  }, [reports, pagination.totalResults]);

  // Fetch Reports
  const fetchReports = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
      });
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (typeFilter !== 'all') params.append('targetType', typeFilter);
      if (priorityFilter !== 'all') params.append('priority', priorityFilter);

      const response = await api.get(`/admin/reports?${params.toString()}`);
      
      if (response.data.success) {
        setReports(response.data.data || []);
        setPagination({
          currentPage: response.data.pagination?.currentPage || page,
          totalPages: response.data.pagination?.totalPages || 1,
          totalResults: response.data.total || 0
        });
      }
    } catch (error: any) {
      console.error('Failed to fetch reports:', error);
      toast.error(error.response?.data?.message || 'فشل تحميل البلاغات');
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter, typeFilter, priorityFilter]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const resetFilters = () => {
    setStatusFilter('all');
    setTypeFilter('all');
    setPriorityFilter('all');
    setPage(1);
  };

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport) return;

    if (!resolveAction.trim() && resolveStatus === 'resolved') {
      toast.error('يرجى تحديد الإجراء المتخذ');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post(`/admin/reports/${selectedReport._id}/resolve`, {
        resolution: resolveStatus,
        action: resolveAction,
        actionDetails: resolveNotes
      });
      
      toast.success(resolveStatus === 'resolved' ? '✅ تم قبول البلاغ واتخاذ الإجراء' : '❌ تم رفض البلاغ');
      setIsResolveModalOpen(false);
      fetchReports();
    } catch (error: any) {
      console.error('Resolve failed:', error);
      toast.error(error.response?.data?.message || 'فشل معالجة البلاغ');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openDetailsModal = (report: Report) => {
    setSelectedReport(report);
    setIsDetailsModalOpen(true);
  };

  const openResolveModal = (report: Report) => {
    setSelectedReport(report);
    setResolveStatus('resolved');
    setResolveAction('');
    setResolveNotes('');
    setIsResolveModalOpen(true);
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      property: 'عقار',
      user: 'مستخدم',
      message: 'رسالة',
      review: 'تقييم',
      conversation: 'محادثة',
      other: 'أخرى'
    };
    return labels[type] || type;
  };

  const getTargetModelLabel = (model: string) => {
    const labels: Record<string, string> = {
      Property: 'عقار',
      User: 'مستخدم',
      Message: 'رسالة',
      Review: 'تقييم',
      Conversation: 'محادثة'
    };
    return labels[model] || model;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent flex items-center gap-2">
              <FlagIcon className="w-8 h-8 text-red-500" />
              إدارة البلاغات
            </h1>
            <p className="text-gray-500 mt-1">مراجعة ومعالجة بلاغات المستخدمين</p>
          </div>
          <div className="text-sm text-gray-500 bg-white px-4 py-2 rounded-xl shadow-sm">
            إجمالي البلاغات: <span className="font-bold text-gray-900">{stats.total.toLocaleString()}</span>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6"
        >
          <StatCard title="جميع البلاغات" value={stats.total} icon={FlagIcon} color="from-gray-500 to-gray-600" />
          <StatCard title="قيد الانتظار" value={stats.pending} icon={ExclamationTriangleIcon} color="from-amber-500 to-amber-600" />
          <StatCard title="عاجلة" value={stats.urgent} icon={ExclamationTriangleIcon} color="from-red-500 to-red-600" />
          <StatCard title="تم حلها" value={stats.resolved} icon={CheckBadgeIcon} color="from-emerald-500 to-emerald-600" />
        </motion.div>

        {/* Filters */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-6"
        >
          <div className="flex flex-col lg:flex-row gap-4">
            <button
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className="flex items-center gap-2 px-4 py-2.5 border border-gray-200 rounded-xl text-gray-600 hover:text-blue-600 hover:border-blue-200 transition-all"
            >
              <FunnelIcon className="w-5 h-5" />
              <span>فلترة</span>
              {(statusFilter !== 'all' || typeFilter !== 'all' || priorityFilter !== 'all') && (
                <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
              )}
            </button>
            
            {(statusFilter !== 'all' || typeFilter !== 'all' || priorityFilter !== 'all') && (
              <button
                onClick={resetFilters}
                className="px-4 py-2.5 text-red-600 hover:bg-red-50 rounded-xl transition-all text-sm font-medium"
              >
                إعادة ضبط الفلاتر
              </button>
            )}
          </div>
          
          <AnimatePresence>
            {isFilterOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap gap-4"
              >
                <select
                  value={statusFilter}
                  onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                  className="border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="all">جميع الحالات</option>
                  <option value="pending">قيد الانتظار</option>
                  <option value="reviewing">قيد المراجعة</option>
                  <option value="resolved">تم الحل (مقبول)</option>
                  <option value="rejected">مرفوض</option>
                </select>
                
                <select
                  value={typeFilter}
                  onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
                  className="border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="all">جميع الأنواع</option>
                  <option value="property">عقار</option>
                  <option value="user">مستخدم</option>
                  <option value="message">رسالة</option>
                  <option value="review">تقييم</option>
                  <option value="conversation">محادثة</option>
                  <option value="other">أخرى</option>
                </select>

                <select
                  value={priorityFilter}
                  onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }}
                  className="border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="all">جميع الأولويات</option>
                  <option value="urgent">عاجل جداً</option>
                  <option value="high">عالي</option>
                  <option value="medium">متوسط</option>
                  <option value="low">منخفض</option>
                </select>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Reports Table */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead className="bg-gradient-to-r from-gray-50 to-white border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">السبب / المُبلِغ</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">النوع</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">الأولوية</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">الحالة</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">التاريخ</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12">
                      <TableSkeleton />
                    </td>
                  </tr>
                ) : reports.length === 0 ? (
                  <motion.tr
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center justify-center">
                        <NoSymbolIcon className="w-16 h-16 text-gray-300 mb-4" />
                        <p className="text-gray-500 font-medium">لا توجد بلاغات تطابق معايير البحث</p>
                        <button
                          onClick={resetFilters}
                          className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
                        >
                          إعادة ضبط الفلاتر
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ) : (
                  <AnimatePresence>
                    {reports.map((report, idx) => (
                      <ReportRow
                        key={report._id}
                        report={report}
                        index={idx}
                        onView={openDetailsModal}
                        onResolve={openResolveModal}
                      />
                    ))}
                  </AnimatePresence>
                )}
              </tbody>
            </table>
          </div>
          
          {/* Pagination */}
          {!isLoading && pagination.totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div className="text-sm text-gray-500">
                صفحة {pagination.currentPage} من {pagination.totalPages}
              </div>
              <div className="flex gap-2">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  السابق
                </motion.button>
                <div className="px-4 py-2 text-sm font-bold text-gray-900 bg-white rounded-xl shadow-sm">
                  {page} / {pagination.totalPages}
                </div>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
                  disabled={page === pagination.totalPages}
                  className="px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  التالي
                </motion.button>
              </div>
            </div>
          )}
        </motion.div>

        {/* Details Modal */}
        <AnimatePresence>
          {isDetailsModalOpen && selectedReport && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
              >
                <div className="sticky top-0 bg-white flex justify-between items-center p-6 border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                      <ExclamationTriangleIcon className="w-5 h-5 text-red-600" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">تفاصيل البلاغ</h3>
                  </div>
                  <motion.button 
                    whileHover={{ scale: 1.05, rotate: 90 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsDetailsModalOpen(false)} 
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <XMarkIcon className="w-6 h-6" />
                  </motion.button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  {/* Badges */}
                  <div className="flex flex-wrap items-center gap-3">
                    <PriorityBadge priority={selectedReport.priority} />
                    <TypeBadge type={selectedReport.type} />
                    <StatusBadge status={selectedReport.status} />
                  </div>

                  {/* Report Info */}
                  <div>
                    <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                      <FlagIcon className="w-4 h-4" />
                      معلومات البلاغ
                    </h4>
                    <div className="bg-gray-50 p-4 rounded-xl space-y-3">
                      <p><span className="font-bold text-gray-700">السبب:</span> {selectedReport.reason}</p>
                      <p><span className="font-bold text-gray-700">الوصف:</span> {selectedReport.description || 'لا يوجد وصف'}</p>
                      <p><span className="font-bold text-gray-700">التصنيف:</span> {selectedReport.category || 'غير محدد'}</p>
                      <p><span className="font-bold text-gray-700">تاريخ البلاغ:</span> {new Date(selectedReport.createdAt).toLocaleString('ar-SA')}</p>
                    </div>
                  </div>

                  {/* Reporter Info */}
                  <div>
                    <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                      <UserIcon className="w-4 h-4" />
                      المُبلِغ
                    </h4>
                    <div className="bg-gray-50 p-4 rounded-xl space-y-3">
                      <div className="flex items-center gap-3">
                        <img 
                          src={selectedReport.reporter?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedReport.reporter?.name || 'User')}&background=0D8ABC&color=fff`}
                          alt={selectedReport.reporter?.name}
                          className="w-10 h-10 rounded-full"
                        />
                        <div>
                          <p className="font-bold text-gray-900">{selectedReport.reporter?.name || 'غير معروف'}</p>
                          <p className="text-sm text-gray-500">{selectedReport.reporter?.email || 'غير متوفر'}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Target Info */}
                  <div>
                    <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                      <BuildingOfficeIcon className="w-4 h-4" />
                      العنصر المُبلَغ عنه
                    </h4>
                    <div className="bg-gray-50 p-4 rounded-xl space-y-3">
                      <p><span className="font-bold text-gray-700">النوع:</span> {getTargetModelLabel(selectedReport.targetModel)}</p>
                      <p><span className="font-bold text-gray-700">المعرف (ID):</span> <code className="text-sm bg-gray-200 px-2 py-1 rounded">{selectedReport.targetId}</code></p>
                    </div>
                  </div>

                  {/* Resolution Info */}
                  {selectedReport.status !== 'pending' && selectedReport.resolution && (
                    <div>
                      <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                        <CheckBadgeIcon className="w-4 h-4 text-green-600" />
                        تفاصيل الحل
                      </h4>
                      <div className={`p-4 rounded-xl space-y-3 ${selectedReport.status === 'resolved' ? 'bg-green-50 border border-green-100' : 'bg-gray-50'}`}>
                        <p><span className="font-bold text-gray-700">الإجراء المتخذ:</span> {selectedReport.resolution.actionTaken || 'لا يوجد'}</p>
                        <p><span className="font-bold text-gray-700">ملاحظات:</span> {selectedReport.resolution.notes || 'لا يوجد'}</p>
                        <p><span className="font-bold text-gray-700">تاريخ الحل:</span> {new Date(selectedReport.resolution.resolvedAt).toLocaleString('ar-SA')}</p>
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="sticky bottom-0 bg-gray-50 p-6 border-t border-gray-100 flex gap-3 justify-end">
                  <motion.button 
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setIsDetailsModalOpen(false)}
                    className="px-6 py-2.5 border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-white transition-all"
                  >
                    إغلاق
                  </motion.button>
                  {selectedReport.status === 'pending' && (
                    <motion.button 
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        setIsDetailsModalOpen(false);
                        openResolveModal(selectedReport);
                      }}
                      className="px-6 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-bold rounded-xl hover:from-blue-600 hover:to-blue-700 transition-all shadow-md"
                    >
                      <CheckCircleIcon className="w-5 h-5 inline ml-2" />
                      حل البلاغ
                    </motion.button>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Resolve Modal */}
        <AnimatePresence>
          {isResolveModalOpen && selectedReport && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
              >
                <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
                  <div className="flex items-center gap-2">
                    <ExclamationTriangleIcon className="w-6 h-6 text-amber-500" />
                    <h3 className="text-xl font-bold text-gray-900">حل البلاغ</h3>
                  </div>
                  <motion.button 
                    whileHover={{ scale: 1.05, rotate: 90 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsResolveModalOpen(false)} 
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <XMarkIcon className="w-6 h-6" />
                  </motion.button>
                </div>
                
                <form onSubmit={handleResolveSubmit} className="p-6 space-y-5">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">القرار</label>
                    <div className="flex gap-3">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input 
                          type="radio" 
                          value="resolved"
                          checked={resolveStatus === 'resolved'}
                          onChange={() => setResolveStatus('resolved')}
                          className="w-4 h-4 text-green-600 focus:ring-green-500"
                        />
                        <span className="text-sm font-medium text-gray-700">✅ قبول البلاغ</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input 
                          type="radio" 
                          value="rejected"
                          checked={resolveStatus === 'rejected'}
                          onChange={() => setResolveStatus('rejected')}
                          className="w-4 h-4 text-red-600 focus:ring-red-500"
                        />
                        <span className="text-sm font-medium text-gray-700">❌ رفض البلاغ</span>
                      </label>
                    </div>
                  </div>

                  {resolveStatus === 'resolved' && (
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">
                        الإجراء المتخذ <span className="text-red-500">*</span>
                      </label>
                      <select 
                        value={resolveAction}
                        onChange={(e) => setResolveAction(e.target.value)}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white"
                        required
                      >
                        <option value="">اختر الإجراء...</option>
                        <option value="حذف العنصر">🗑️ حذف العنصر (عقار/تقييم/رسالة)</option>
                        <option value="إيقاف المستخدم">⛔ إيقاف حساب المستخدم</option>
                        <option value="تنبيه المستخدم">⚠️ توجيه إنذار للمستخدم</option>
                        <option value="تعديل المحتوى">✏️ تعديل المحتوى المسيء</option>
                        <option value="أخرى">📝 إجراء آخر</option>
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">ملاحظات الإدارة (اختياري)</label>
                    <textarea 
                      value={resolveNotes}
                      onChange={(e) => setResolveNotes(e.target.value)}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 min-h-[100px] resize-y"
                      placeholder="أضف أي ملاحظات إضافية حول كيفية التعامل مع البلاغ..."
                    />
                  </div>

                  <div className="pt-4 flex gap-3">
                    <button 
                      type="button" 
                      onClick={() => setIsResolveModalOpen(false)}
                      className="flex-1 py-2.5 border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50 transition-colors"
                    >
                      إلغاء
                    </button>
                    <motion.button 
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit" 
                      disabled={isSubmitting}
                      className="flex-1 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-bold rounded-xl hover:from-blue-600 hover:to-blue-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-md"
                    >
                      {isSubmitting ? (
                        <>
                          <ArrowPathIcon className="w-5 h-5 animate-spin" />
                          جاري الحفظ...
                        </>
                      ) : (
                        'تأكيد وحفظ'
                      )}
                    </motion.button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}