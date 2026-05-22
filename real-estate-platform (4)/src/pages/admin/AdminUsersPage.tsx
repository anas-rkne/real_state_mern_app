import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MagnifyingGlassIcon, 
  FunnelIcon, 
  PencilSquareIcon, 
  TrashIcon,
  CheckCircleIcon,
  XCircleIcon,
  XMarkIcon,
  ArrowPathIcon,
  ShieldCheckIcon,
  BuildingOfficeIcon,
  UserIcon,
  EnvelopeIcon,
  PhoneIcon,
  CalendarIcon,
  ChartBarIcon,
  ExclamationTriangleIcon,
  NoSymbolIcon
} from '@heroicons/react/24/outline';
import { UserCircleIcon } from '@heroicons/react/24/solid';
import toast from 'react-hot-toast';
import api from '../../services/api';

// Interfaces
interface User {
  _id: string;
  name: string;
  email: string;
  role: 'user' | 'owner' | 'broker' | 'admin';
  isVerified: boolean;
  isActive: boolean;
  phone?: string;
  avatar?: string;
  propertiesCount?: number;
  loginCount?: number;
  lastLogin?: string;
  createdAt: string;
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
          <div className="h-5 bg-gray-200 rounded w-32 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-48"></div>
        </div>
        <div className="h-6 bg-gray-200 rounded w-20"></div>
        <div className="h-6 bg-gray-200 rounded w-16"></div>
        <div className="h-6 bg-gray-200 rounded w-16"></div>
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
  trend?: { value: number; label: string; isPositive: boolean };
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
          <p className={`text-xs mt-1 flex items-center gap-1 ${trend.isPositive ? 'text-green-300' : 'text-red-300'}`}>
            {trend.isPositive ? '↑' : '↓'} {trend.value} {trend.label}
          </p>
        )}
      </div>
      <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
  </motion.div>
);

// ✅ Role Badge Component
const RoleBadge = ({ role }: { role: User['role'] }) => {
  const config = {
    admin: { label: 'مدير', color: 'bg-purple-100 text-purple-700 border-purple-200', icon: ShieldCheckIcon },
    owner: { label: 'مالك', color: 'bg-blue-100 text-blue-700 border-blue-200', icon: BuildingOfficeIcon },
    broker: { label: 'وسيط', color: 'bg-indigo-100 text-indigo-700 border-indigo-200', icon: BuildingOfficeIcon },
    user: { label: 'مستخدم', color: 'bg-gray-100 text-gray-700 border-gray-200', icon: UserIcon },
  };
  
  const { label, color, icon: Icon } = config[role];
  
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-lg border ${color}`}>
      <Icon className="w-3.5 h-3.5" />
      {label}
    </span>
  );
};

// ✅ Verification Badge
const VerificationBadge = ({ isVerified }: { isVerified: boolean }) => (
  <span className={`inline-flex items-center gap-1 text-sm font-medium ${isVerified ? 'text-green-600' : 'text-gray-400'}`}>
    {isVerified ? (
      <CheckCircleIcon className="w-5 h-5" />
    ) : (
      <XCircleIcon className="w-5 h-5" />
    )}
    {isVerified ? 'موثق' : 'غير موثق'}
  </span>
);

// ✅ User Row Component
const UserRow = ({ 
  user, 
  index,
  onEdit, 
  onDelete, 
  onToggleStatus,
  isUpdating 
}: { 
  user: User; 
  index: number;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  onToggleStatus: (user: User) => void;
  isUpdating: boolean;
}) => {
  const getAvatarUrl = () => {
    if (user.avatar) {
      const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5001').replace('/api/v1', '');
      const avatarPath = user.avatar.startsWith('/') ? user.avatar : `/${user.avatar}`;
      return user.avatar.startsWith('http') ? user.avatar : `${baseUrl}${avatarPath}`;
    }
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=0D8ABC&color=fff&bold=true`;
  };

  return (
    <motion.tr
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.03 }}
      className="hover:bg-gradient-to-r hover:from-gray-50 hover:to-white transition-all duration-200 group"
    >
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <img 
            src={getAvatarUrl()} 
            alt={user.name}
            className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm"
            onError={(e) => {
              (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=0D8ABC&color=fff`;
            }}
          />
          <div>
            <div className="font-bold text-gray-900">{user.name}</div>
            <div className="flex items-center gap-1 mt-0.5">
              <EnvelopeIcon className="w-3 h-3 text-gray-400" />
              <span className="text-xs text-gray-500">{user.email}</span>
            </div>
            {user.phone && (
              <div className="flex items-center gap-1 mt-0.5">
                <PhoneIcon className="w-3 h-3 text-gray-400" />
                <span className="text-xs text-gray-400">{user.phone}</span>
              </div>
            )}
          </div>
        </div>
      </td>
      <td className="px-6 py-4">
        <RoleBadge role={user.role} />
      </td>
      <td className="px-6 py-4">
        <VerificationBadge isVerified={user.isVerified} />
      </td>
      <td className="px-6 py-4">
        <button
          onClick={() => onToggleStatus(user)}
          disabled={isUpdating}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all duration-200 ${
            user.isActive 
              ? 'bg-green-100 text-green-700 hover:bg-green-200' 
              : 'bg-red-100 text-red-700 hover:bg-red-200'
          } ${isUpdating ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        >
          {isUpdating ? (
            <ArrowPathIcon className="w-3.5 h-3.5 animate-spin" />
          ) : user.isActive ? (
            <CheckCircleIcon className="w-3.5 h-3.5" />
          ) : (
            <XCircleIcon className="w-3.5 h-3.5" />
          )}
          {user.isActive ? 'نشط' : 'غير نشط'}
        </button>
       </td>
      <td className="px-6 py-4">
        <div className="flex items-center gap-1 text-sm text-gray-600">
          <BuildingOfficeIcon className="w-4 h-4 text-gray-400" />
          <span className="font-medium">{user.propertiesCount || 0}</span>
        </div>
        {user.loginCount !== undefined && (
          <div className="flex items-center gap-1 text-xs text-gray-400 mt-1">
            <ChartBarIcon className="w-3 h-3" />
            <span>{user.loginCount} دخول</span>
          </div>
        )}
       </td>
      <td className="px-6 py-4">
        <div className="flex items-center gap-1 text-sm text-gray-500">
          <CalendarIcon className="w-4 h-4 text-gray-400" />
          {new Date(user.createdAt).toLocaleDateString('ar-SA')}
        </div>
        {user.lastLogin && (
          <div className="text-xs text-gray-400 mt-1">
            آخر دخول: {new Date(user.lastLogin).toLocaleDateString('ar-SA')}
          </div>
        )}
       </td>
      <td className="px-6 py-4">
        <div className="flex items-center justify-center gap-2">
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onEdit(user)}
            className="p-2 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-all duration-200"
            title="تعديل"
          >
            <PencilSquareIcon className="w-5 h-5" />
          </motion.button>
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onDelete(user)}
            className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all duration-200"
            title="حذف"
          >
            <TrashIcon className="w-5 h-5" />
          </motion.button>
        </div>
       </td>
    </motion.tr>
  );
};

export default function AdminUsersPage() {
  // State
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pagination, setPagination] = useState<PaginationData>({ currentPage: 1, totalPages: 1, totalResults: 0 });
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Modals State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit Form State
  const [editForm, setEditForm] = useState({
    role: 'user' as User['role'],
    isVerified: false,
    isActive: true
  });

  // ✅ Stats
  const stats = useMemo(() => {
    const total = pagination.totalResults;
    const active = users.filter(u => u.isActive).length;
    const verified = users.filter(u => u.isVerified).length;
    const admins = users.filter(u => u.role === 'admin').length;
    const owners = users.filter(u => u.role === 'owner' || u.role === 'broker').length;
    return { total, active, verified, admins, owners };
  }, [users, pagination.totalResults]);

  // Fetch Users
  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
      });
      if (searchQuery) params.append('search', searchQuery);
      if (roleFilter !== 'all') params.append('role', roleFilter);
      if (statusFilter !== 'all') params.append('status', statusFilter === 'active' ? 'true' : 'false');

      const response = await api.get(`/admin/users?${params.toString()}`);
      
      if (response.data.success) {
        setUsers(response.data.data || []);
        setPagination({
          currentPage: response.data.pagination?.currentPage || page,
          totalPages: response.data.pagination?.totalPages || 1,
          totalResults: response.data.total || 0
        });
      }
    } catch (error: any) {
      console.error('Failed to fetch users:', error);
      toast.error(error.response?.data?.message || 'فشل تحميل المستخدمين');
    } finally {
      setIsLoading(false);
    }
  }, [page, searchQuery, roleFilter, statusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const resetFilters = () => {
    setSearchQuery('');
    setRoleFilter('all');
    setStatusFilter('all');
    setPage(1);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    setIsSubmitting(true);
    try {
      await api.put(`/admin/users/${selectedUser._id}`, {
        role: editForm.role,
        isVerified: editForm.isVerified,
        isActive: editForm.isActive
      });
      
      toast.success('تم تحديث بيانات المستخدم بنجاح');
      setIsEditModalOpen(false);
      fetchUsers();
    } catch (error: any) {
      console.error('Update failed:', error);
      toast.error(error.response?.data?.message || 'فشل تحديث بيانات المستخدم');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteSubmit = async () => {
    if (!selectedUser) return;

    setDeletingId(selectedUser._id);
    try {
      await api.delete(`/admin/users/${selectedUser._id}`);
      toast.success('تم حذف المستخدم بنجاح');
      setIsDeleteModalOpen(false);
      fetchUsers();
    } catch (error: any) {
      console.error('Delete failed:', error);
      toast.error(error.response?.data?.message || 'فشل حذف المستخدم');
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleStatus = async (user: User) => {
    setUpdatingId(user._id);
    try {
      await api.put(`/admin/users/${user._id}`, {
        isActive: !user.isActive
      });
      
      toast.success(user.isActive ? 'تم تعطيل المستخدم' : 'تم تفعيل المستخدم');
      fetchUsers();
    } catch (error: any) {
      console.error('Toggle status failed:', error);
      toast.error(error.response?.data?.message || 'فشل تحديث حالة المستخدم');
    } finally {
      setUpdatingId(null);
    }
  };

  const openEditModal = (user: User) => {
    setSelectedUser(user);
    setEditForm({
      role: user.role,
      isVerified: user.isVerified,
      isActive: user.isActive
    });
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (user: User) => {
    setSelectedUser(user);
    setIsDeleteModalOpen(true);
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
              <UserCircleIcon className="w-8 h-8 text-blue-600" />
              إدارة المستخدمين
            </h1>
            <p className="text-gray-500 mt-1">عرض وإدارة جميع مستخدمي المنصة</p>
          </div>
          <div className="text-sm text-gray-500 bg-white px-4 py-2 rounded-xl shadow-sm">
            إجمالي المستخدمين: <span className="font-bold text-gray-900">{stats.total.toLocaleString()}</span>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6"
        >
          <StatCard title="إجمالي المستخدمين" value={stats.total} icon={UserIcon} color="from-blue-500 to-blue-600" />
          <StatCard title="نشطون" value={stats.active} icon={CheckCircleIcon} color="from-emerald-500 to-emerald-600" />
          <StatCard title="موثقون" value={stats.verified} icon={ShieldCheckIcon} color="from-amber-500 to-amber-600" />
          <StatCard title="مديرين" value={stats.admins} icon={ShieldCheckIcon} color="from-purple-500 to-purple-600" />
          <StatCard title="مالكين/وسطاء" value={stats.owners} icon={BuildingOfficeIcon} color="from-indigo-500 to-indigo-600" />
        </motion.div>

        {/* Filters & Search */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-6"
        >
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && setPage(1)}
                className="w-full pr-10 pl-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                placeholder="ابحث بالاسم أو البريد الإلكتروني..."
              />
            </div>
            
            <button
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className="flex items-center gap-2 px-4 py-2.5 border border-gray-200 rounded-xl text-gray-600 hover:text-blue-600 hover:border-blue-200 transition-all"
            >
              <FunnelIcon className="w-5 h-5" />
              <span>فلترة</span>
              {(roleFilter !== 'all' || statusFilter !== 'all') && (
                <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
              )}
            </button>
            
            {(roleFilter !== 'all' || statusFilter !== 'all' || searchQuery) && (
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
                  value={roleFilter}
                  onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
                  className="border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="all">جميع الأدوار</option>
                  <option value="user">مستخدم عادي</option>
                  <option value="owner">مالك عقار</option>
                  <option value="broker">وسيط عقاري</option>
                  <option value="admin">مدير</option>
                </select>
                
                <select
                  value={statusFilter}
                  onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                  className="border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="all">جميع الحالات</option>
                  <option value="active">نشط</option>
                  <option value="inactive">غير نشط</option>
                </select>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Users Table */}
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
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">المستخدم</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">الدور</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">التحقق</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">الحالة</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">العقارات</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900">تاريخ الانضمام</th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-900 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12">
                      <TableSkeleton />
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <motion.tr
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <td colSpan={7} className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center justify-center">
                        <NoSymbolIcon className="w-16 h-16 text-gray-300 mb-4" />
                        <p className="text-gray-500 font-medium">لا يوجد مستخدمين يطابقون معايير البحث</p>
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
                    {users.map((user, idx) => (
                      <UserRow
                        key={user._id}
                        user={user}
                        index={idx}
                        onEdit={openEditModal}
                        onDelete={openDeleteModal}
                        onToggleStatus={handleToggleStatus}
                        isUpdating={updatingId === user._id}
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

        {/* Edit Modal */}
        <AnimatePresence>
          {isEditModalOpen && selectedUser && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
              >
                <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
                  <div className="flex items-center gap-2">
                    <PencilSquareIcon className="w-6 h-6 text-blue-600" />
                    <h3 className="text-xl font-bold text-gray-900">تعديل المستخدم</h3>
                  </div>
                  <motion.button 
                    whileHover={{ scale: 1.05, rotate: 90 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsEditModalOpen(false)} 
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <XMarkIcon className="w-6 h-6" />
                  </motion.button>
                </div>
                
                <form onSubmit={handleEditSubmit} className="p-6 space-y-5">
                  <div className="flex items-center gap-4 pb-4 border-b border-gray-100">
                    <img 
                      src={selectedUser.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedUser.name)}&background=0D8ABC&color=fff`}
                      alt={selectedUser.name}
                      className="w-16 h-16 rounded-full object-cover border-2 border-white shadow-md"
                    />
                    <div>
                      <div className="font-bold text-gray-900">{selectedUser.name}</div>
                      <div className="text-sm text-gray-500">{selectedUser.email}</div>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">الدور (Role)</label>
                    <select 
                      value={editForm.role}
                      onChange={(e) => setEditForm({...editForm, role: e.target.value as User['role']})}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white"
                      disabled={isSubmitting}
                    >
                      <option value="user">مستخدم عادي</option>
                      <option value="owner">مالك عقار</option>
                      <option value="broker">وسيط عقاري</option>
                      <option value="admin">مدير</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">حالة الحساب</label>
                    <select 
                      value={editForm.isActive ? 'active' : 'inactive'}
                      onChange={(e) => setEditForm({...editForm, isActive: e.target.value === 'active'})}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white"
                      disabled={isSubmitting}
                    >
                      <option value="active">✅ نشط</option>
                      <option value="inactive">❌ غير نشط</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-3 pt-2 p-4 bg-blue-50 rounded-xl">
                    <input 
                      type="checkbox" 
                      id="isVerified"
                      checked={editForm.isVerified}
                      onChange={(e) => setEditForm({...editForm, isVerified: e.target.checked})}
                      className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                      disabled={isSubmitting}
                    />
                    <label htmlFor="isVerified" className="text-sm font-bold text-gray-700 cursor-pointer">
                      حساب موثق (Verified)
                    </label>
                  </div>

                  <div className="pt-4 flex gap-3">
                    <button 
                      type="button" 
                      onClick={() => setIsEditModalOpen(false)}
                      className="flex-1 py-2.5 border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50 transition-colors"
                      disabled={isSubmitting}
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
                        'حفظ التغييرات'
                      )}
                    </motion.button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Delete Confirmation Modal */}
        <AnimatePresence>
          {isDeleteModalOpen && selectedUser && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden p-6 text-center"
              >
                <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <ExclamationTriangleIcon className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">حذف المستخدم</h3>
                <p className="text-gray-500 mb-2">
                  هل أنت متأكد من رغبتك في حذف المستخدم <span className="font-bold text-gray-900">{selectedUser.name}</span>؟
                </p>
                <p className="text-xs text-red-500 mb-6">⚠️ لا يمكن التراجع عن هذا الإجراء</p>
                <div className="flex gap-3">
                  <button 
                    onClick={() => setIsDeleteModalOpen(false)}
                    className="flex-1 py-2.5 border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    إلغاء
                  </button>
                  <button 
                    onClick={handleDeleteSubmit}
                    disabled={deletingId === selectedUser._id}
                    className="flex-1 py-2.5 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {deletingId === selectedUser._id ? (
                      <>
                        <ArrowPathIcon className="w-4 h-4 animate-spin" />
                        جاري الحذف...
                      </>
                    ) : (
                      'نعم، احذف'
                    )}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}