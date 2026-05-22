import { useState, useEffect, useCallback } from 'react';
import { 
  StarIcon as StarSolid, 
  HandThumbUpIcon as HandThumbUpSolid, 
  TrashIcon, 
  PencilIcon,
  ArrowPathIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/solid';
import { 
  StarIcon as StarOutline, 
  HandThumbUpIcon as HandThumbUpOutline 
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

// ✅ واجهات متطابقة مع Backend
interface ReviewUser {
  _id: string;
  name: string;
  email?: string;
  avatar?: string;
}

interface Review {
  _id: string;
  user: ReviewUser;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt?: string;
  likes: number;
  likedBy?: string[];  // ✅ مصفوفة IDs المستخدمين الذين أعجبوا
  isVerified?: boolean;
  isLikedByMe?: boolean;  // ✅ حقل محسوب محلياً
}

interface ReviewStats {
  averageRating: number;
  totalReviews: number;
  ratingDistribution: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
}

interface ReviewSectionProps {
  propertyId: string;
  propertyOwnerId: string;
  onReviewAdded?: () => void;  // ✅ callback لتحديث الإحصائيات
}

// ✅ دالة للحصول على رابط الصورة الكامل
const getFullImageUrl = (path: string | undefined) => {
  const defaultAvatar = 'https://ui-avatars.com/api/?background=0D8ABC&color=fff';
  if (!path) return defaultAvatar;
  if (path.startsWith('http')) return path;
  
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
  const baseUrl = apiUrl.replace('/api/v1', '');
  
  if (path.startsWith('uploads/')) return `${baseUrl}/${path}`;
  if (path.startsWith('/uploads/')) return `${baseUrl}${path}`;
  
  return defaultAvatar;
};

// ✅ تنسيق التاريخ
const formatDate = (dateString: string) => {
  return new Intl.DateTimeFormat('ar-SA', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  }).format(new Date(dateString));
};

// ✅ مكون النجمة الواحدة (مستقل)
const Star = ({ filled, onClick, onHover }: { filled: boolean; onClick?: () => void; onHover?: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    onMouseEnter={onHover}
    className="focus:outline-none transition-transform hover:scale-110"
  >
    {filled ? (
      <StarSolid className="w-8 h-8 text-amber-400" />
    ) : (
      <StarOutline className="w-8 h-8 text-gray-300 hover:text-amber-300" />
    )}
  </button>
);

// ✅ مكون شريط التوزيع
const RatingBar = ({ star, count, total }: { star: number; count: number; total: number }) => {
  const percentage = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-1 w-12 text-sm text-gray-600">
        <span>{star}</span>
        <StarSolid className="w-4 h-4 text-amber-400" />
      </div>
      <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
        <div 
          className="h-full bg-gradient-to-r from-amber-400 to-amber-500 rounded-full transition-all duration-500" 
          style={{ width: `${percentage}%` }}
        />
      </div>
      <div className="w-8 text-sm text-gray-500 text-left">{count}</div>
    </div>
  );
};

export default function ReviewSection({ propertyId, propertyOwnerId, onReviewAdded }: ReviewSectionProps) {
  const { user, isAuthenticated } = useAuth();
  const currentUserId = user?.id || user?._id || '';

  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [likingId, setLikingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportingReviewId, setReportingReviewId] = useState<string | null>(null);
  
  // حالة نموذج الإضافة/التعديل
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState('');
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);

  // ✅ جلب التقييمات والإحصائيات
  const fetchReviewsAndStats = useCallback(async () => {
    setIsLoading(true);
    try {
      const [reviewsRes, statsRes] = await Promise.all([
        api.get(`/reviews/property/${propertyId}`),
        api.get(`/reviews/property/${propertyId}/stats`)
      ]);
      
      if (reviewsRes.data.success) {
        const responseData = reviewsRes.data.data;
        const fetchedReviews = responseData.reviews || [];
        
        const reviewsWithLikeStatus = fetchedReviews.map((review: any) => ({
          ...review,
          isLikedByMe: review.likedBy?.includes(currentUserId) || false,
          likes: review.likes?.length || review.likes || 0
        }));
        setReviews(reviewsWithLikeStatus);
      }
      
      if (statsRes.data.success) {
        const statsData = statsRes.data.data;
        setStats({
          averageRating: statsData.averageRating || 0,
          totalReviews: statsData.totalReviews || 0,
          ratingDistribution: statsData.ratingDistribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
        });
      }
    } catch (error: any) {
      console.error('Failed to fetch reviews:', error);
      toast.error(error.response?.data?.message || 'فشل تحميل التقييمات');
    } finally {
      setIsLoading(false);
    }
  }, [propertyId, currentUserId]);

  useEffect(() => {
    fetchReviewsAndStats();
  }, [fetchReviewsAndStats]);

  // ✅ التحقق مما إذا كان المستخدم قد أبدى اهتماماً بالعقار (يمكنه التقييم)
  const hasUserInteracted = async () => {
    if (!isAuthenticated) return false;
    try {
      const response = await api.get(`/interests/check?propertyId=${propertyId}`);
      return response.data.hasInterest;
    } catch {
      return false;
    }
  };

  // ✅ التحقق مما إذا كان المستخدم قد قيم بالفعل
  const hasUserReviewed = reviews.some(r => r.user._id === currentUserId);
  
  // ✅ التحقق مما إذا كان المستخدم مالك العقار
  const isOwner = currentUserId === propertyOwnerId;
  
  // ✅ التحقق مما إذا كان يمكن للمستخدم إضافة تقييم
  const canAddReview = isAuthenticated && !isOwner && !hasUserReviewed;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isAuthenticated) {
      toast.error('يجب تسجيل الدخول لإضافة تقييم');
      return;
    }
    
    if (rating === 0) {
      toast.error('يرجى تحديد التقييم بالنجوم');
      return;
    }
    if (!comment.trim()) {
      toast.error('يرجى كتابة تعليق');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingReviewId) {
        await api.put(`/reviews/${editingReviewId}`, { rating, comment });
        toast.success('تم تحديث التقييم بنجاح');
        setEditingReviewId(null);
      } else {
        await api.post('/reviews', { propertyId, rating, comment });
        toast.success('تمت إضافة التقييم بنجاح');
      }
      
      setRating(0);
      setComment('');
      await fetchReviewsAndStats();
      onReviewAdded?.();
    } catch (error: any) {
      console.error('Failed to submit review:', error);
      toast.error(error.response?.data?.message || 'فشل حفظ التقييم');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (reviewId: string) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا التقييم؟')) return;
    
    setDeletingId(reviewId);
    try {
      await api.delete(`/reviews/${reviewId}`);
      toast.success('تم حذف التقييم');
      await fetchReviewsAndStats();
      onReviewAdded?.();
    } catch (error: any) {
      console.error('Failed to delete review:', error);
      toast.error(error.response?.data?.message || 'فشل حذف التقييم');
    } finally {
      setDeletingId(null);
    }
  };

  const handleEdit = (review: Review) => {
    setEditingReviewId(review._id);
    setRating(review.rating);
    setComment(review.comment);
    document.getElementById('review-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleLike = async (reviewId: string) => {
    if (!isAuthenticated) {
      toast.error('يجب تسجيل الدخول للإعجاب بالتقييم');
      return;
    }
    
    setLikingId(reviewId);
    try {
      await api.post(`/reviews/${reviewId}/like`);
      await fetchReviewsAndStats();
    } catch (error: any) {
      console.error('Failed to like review:', error);
      toast.error(error.response?.data?.message || 'فشل الإعجاب بالتقييم');
    } finally {
      setLikingId(null);
    }
  };

  const handleReport = async (reviewId: string, reason: string) => {
    setReportingReviewId(reviewId);
    try {
      await api.post(`/reviews/${reviewId}/report`, { reason });
      toast.success('تم الإبلاغ عن التقييم، سيتم مراجعته من قبل فريق الإدارة');
      setShowReportModal(false);
      setReportingReviewId(null);
    } catch (error: any) {
      console.error('Failed to report review:', error);
      toast.error(error.response?.data?.message || 'فشل الإبلاغ عن التقييم');
    } finally {
      setReportingReviewId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
        <div className="h-64 bg-gray-100 rounded-2xl w-full"></div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-8">التقييمات والمراجعات</h2>

      {/* قسم الإحصائيات */}
      {stats && stats.totalReviews > 0 && (
        <div className="flex flex-col md:flex-row gap-8 mb-10 pb-10 border-b border-gray-100">
          {/* المتوسط */}
          <div className="flex flex-col items-center justify-center md:w-1/3 bg-gradient-to-br from-gray-50 to-white rounded-2xl p-6 shadow-sm">
            <span className="text-5xl font-bold text-gray-900 mb-2">
              {stats.averageRating.toFixed(1)}
            </span>
            <div className="flex text-amber-400 mb-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <span key={star}>
                  {star <= Math.round(stats.averageRating) ? (
                    <StarSolid className="w-6 h-6" />
                  ) : (
                    <StarOutline className="w-6 h-6 text-gray-300" />
                  )}
                </span>
              ))}
            </div>
            <span className="text-gray-500 text-sm">بناءً على {stats.totalReviews} تقييم</span>
          </div>

          {/* أشرطة التوزيع */}
          <div className="flex-1 flex flex-col gap-3 justify-center">
            {[5, 4, 3, 2, 1].map((star) => (
              <RatingBar 
                key={star} 
                star={star} 
                count={stats.ratingDistribution[star as keyof typeof stats.ratingDistribution] || 0} 
                total={stats.totalReviews}
              />
            ))}
          </div>
        </div>
      )}

      {/* نموذج إضافة تقييم */}
      {canAddReview && (
        <div id="review-form" className="mb-10 bg-gradient-to-br from-gray-50 to-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 mb-4">
            {editingReviewId ? 'تعديل التقييم' : 'أضف تقييمك'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">تقييمك للعقار</label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    filled={star <= (hoveredRating || rating)}
                    onClick={() => setRating(star)}
                    onHover={() => setHoveredRating(star)}
                  />
                ))}
              </div>
            </div>
            
            <div>
              <label htmlFor="comment" className="block text-sm font-medium text-gray-700 mb-2">تعليقك</label>
              <textarea
                id="comment"
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="شاركنا تجربتك ورأيك في العقار..."
                className="w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border outline-none resize-none transition-all"
                disabled={isSubmitting}
              />
            </div>
            
            <div className="flex justify-end gap-3">
              {editingReviewId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingReviewId(null);
                    setRating(0);
                    setComment('');
                  }}
                  className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 font-medium transition-colors"
                  disabled={isSubmitting}
                >
                  إلغاء
                </button>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 font-medium transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2 shadow-sm"
              >
                {isSubmitting ? (
                  <>
                    <ArrowPathIcon className="w-4 h-4 animate-spin" />
                    جاري الحفظ...
                  </>
                ) : (
                  editingReviewId ? 'تحديث التقييم' : 'إرسال التقييم'
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* قائمة التقييمات */}
      <div className="space-y-5">
        {reviews.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-2xl">
            <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
            <p className="text-gray-500 font-medium">لا توجد تقييمات حتى الآن</p>
            <p className="text-gray-400 text-sm mt-1">كن أول من يقيّم هذا العقار!</p>
          </div>
        ) : (
          reviews.map((review) => {
            const isMyReview = review.user._id === currentUserId;
            const isLiked = review.isLikedByMe || false;
            
            return (
              <div key={review._id} className="flex gap-4 p-5 rounded-2xl border border-gray-100 hover:shadow-md transition-all duration-200">
                <img 
                  src={getFullImageUrl(review.user.avatar)} 
                  alt={review.user.name} 
                  className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm"
                  loading="lazy"
                />
                <div className="flex-1">
                  <div className="flex flex-wrap justify-between items-start gap-2 mb-1">
                    <div>
                      <h4 className="font-bold text-gray-900">{review.user.name}</h4>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex text-amber-400">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <span key={star}>
                              {star <= review.rating ? (
                                <StarSolid className="w-4 h-4" />
                              ) : (
                                <StarOutline className="w-4 h-4 text-gray-300" />
                              )}
                            </span>
                          ))}
                        </div>
                        <span className="text-xs text-gray-400">{formatDate(review.createdAt)}</span>
                        {review.isVerified && (
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">تم التحقق</span>
                        )}
                      </div>
                    </div>
                    
                    {/* أزرار التعديل والحذف والإبلاغ */}
                    <div className="flex items-center gap-1">
                      {isMyReview ? (
                        <>
                          <button 
                            onClick={() => handleEdit(review)}
                            className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="تعديل"
                          >
                            <PencilIcon className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDelete(review._id)}
                            disabled={deletingId === review._id}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                            title="حذف"
                          >
                            {deletingId === review._id ? (
                              <ArrowPathIcon className="w-4 h-4 animate-spin" />
                            ) : (
                              <TrashIcon className="w-4 h-4" />
                            )}
                          </button>
                        </>
                      ) : (
                        <button 
                          onClick={() => {
                            setReportingReviewId(review._id);
                            setShowReportModal(true);
                          }}
                          className="p-1.5 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors"
                          title="إبلاغ عن تقييم غير مناسب"
                        >
                          <ExclamationTriangleIcon className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  
                  <p className="text-gray-600 mt-3 text-sm leading-relaxed whitespace-pre-wrap">
                    {review.comment}
                  </p>
                  
                  <div className="mt-4 flex items-center gap-4">
                    <button 
                      onClick={() => handleLike(review._id)}
                      disabled={likingId === review._id || !isAuthenticated}
                      className={`flex items-center gap-1.5 text-sm font-medium transition-colors disabled:opacity-50 ${
                        isLiked ? 'text-blue-600' : 'text-gray-500 hover:text-blue-600'
                      }`}
                    >
                      {likingId === review._id ? (
                        <ArrowPathIcon className="w-4 h-4 animate-spin" />
                      ) : isLiked ? (
                        <HandThumbUpSolid className="w-4 h-4" />
                      ) : (
                        <HandThumbUpOutline className="w-4 h-4" />
                      )}
                      <span>{review.likes || 0}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ✅ Modal الإبلاغ عن تقييم */}
      {showReportModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 animate-in fade-in zoom-in duration-200">
            <h3 className="text-xl font-bold text-gray-900 mb-4">الإبلاغ عن تقييم</h3>
            <p className="text-gray-600 mb-4">لماذا تعتقد أن هذا التقييم غير مناسب؟</p>
            <div className="space-y-3 mb-6">
              {['محتوى غير لائق', 'لغة مسيئة', 'معلومات خاطئة', 'تقييم غير عادل', 'أخرى'].map((reason) => (
                <button
                  key={reason}
                  onClick={() => handleReport(reportingReviewId!, reason)}
                  className="block w-full text-right px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  {reason}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowReportModal(false)}
              className="w-full py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors"
            >
              إلغاء
            </button>
          </div>
        </div>
      )}
    </div>
  );
}