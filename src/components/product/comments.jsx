import React, { useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { IoIosStar, IoIosStarOutline } from 'react-icons/io'
import { FaPen } from 'react-icons/fa'
import { supabase } from '../../supabaseClient'
import { AuthContext } from '../context/AuthContext'
import './comments.css'

const PAGE_SIZE = 10
const MAX_COMMENT = 500

// أكواد الأخطاء الجاية من القاعدة (error.hint)
const ERROR_MESSAGES = {
  login_required: 'يجب تسجيل الدخول أولا',
  invalid_rating: 'اختر عدد النجوم من 1 إلى 5',
  comment_too_long: `يجب ألا يتجاوز التعليق ${MAX_COMMENT} حرف`,
  product_not_found: 'المنتج غير موجود',
  not_purchased: 'يجب أن يصلك الطلب أولا حتى تتمكن من التقييم',
  review_locked: 'لا يمكنك حذف هذا التقييم، تواصل مع خدمة العملاء',
}

const getErrorMessage = (error) =>
  ERROR_MESSAGES[error?.hint] || 'حدثت مشكلة، حاول مرة أخرى'
function Stars({ value = 0 }) {
  const filled = Math.round(Number(value) || 0)
  return (
    <span className="stars-row" aria-label={`${filled} من 5`}>
      {[1, 2, 3, 4, 5].map((n) =>
        n <= filled ? <IoIosStar key={n} /> : <IoIosStarOutline key={n} />
      )}
    </span>
  )
}

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('ar-EG-u-nu-latn', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

function Comments({ productId }) {
  const { user, loading: authLoading } = useContext(AuthContext)

  const [reviews, setReviews] = useState([])
  const [summary, setSummary] = useState({ rating: null, count: 0 })
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const [status, setStatus] = useState(null) // { logged_in, can_review, my_review }
  const [formMode, setFormMode] = useState(null) // null | 'new' | 'edit'
  const [notice, setNotice] = useState(null) // null | 'login' | 'not_delivered'
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const userId = user?.id ?? null

  // التعليقات + ملخص النجوم
  useEffect(() => {
    if (!productId) return
    let cancelled = false

    const load = async () => {
      setLoading(true)
      setLoadError(false)
      try {
        const [reviewsRes, productRes] = await Promise.all([
          supabase.rpc('get_product_reviews', {
            p_product_id: productId,
            p_limit: PAGE_SIZE,
            p_offset: 0,
          }),
          supabase
            .from('products')
            .select('rating, rating_count')
            .eq('id', productId)
            .maybeSingle(),
        ])
        if (cancelled) return

        if (reviewsRes.error) {
          console.error('خطأ في تحميل التعليقات:', reviewsRes.error)
          setLoadError(true)
          return
        }

        const rows = reviewsRes.data || []
        setReviews(rows)
        setHasMore(rows.length === PAGE_SIZE)
        setSummary({
          rating: productRes.data?.rating ?? null,
          count: productRes.data?.rating_count ?? 0,
        })
      } catch (error) {
        console.error('خطأ غير متوقع:', error)
        if (!cancelled) setLoadError(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [productId, refreshKey])

  // حالة العميل الحالي (يقدر يقيّم؟ قيّم قبل كده؟)
  useEffect(() => {
    if (!productId || authLoading) return
    if (!userId) {
      setStatus(null)
      setFormMode(null)
      return
    }
    setNotice(null)
    let cancelled = false

    const loadStatus = async () => {
      const { data, error } = await supabase.rpc('get_my_review_status', {
        p_product_id: productId,
      })
      if (cancelled) return
      if (error) {
        console.error('خطأ في حالة التقييم:', error)
        return
      }
      setStatus(data)
    }

    loadStatus()
    return () => {
      cancelled = true
    }
  }, [productId, userId, authLoading, refreshKey])

  const startEdit = (source) => {
    setRating(source?.rating ?? 0)
    setComment(source?.comment ?? '')
    setHoverRating(0)
    setNotice(null)
    setFormMode('edit')
  }

  // زر "أضف تقييم": ظاهر للكل، والفحص الحقيقي في السيرفر
  const handleAddClick = () => {
    if (authLoading || formMode) return

    if (!userId) {
      setNotice('login')
      return
    }
    if (!status) {
      toast.error('تعذر التحقق من حالة طلبك، حاول مرة أخرى')
      return
    }
    if (!status.can_review) {
      setNotice('not_delivered')
      return
    }

    setNotice(null)
    if (status.my_review) {
      startEdit(status.my_review)
    } else {
      setRating(0)
      setComment('')
      setHoverRating(0)
      setFormMode('new')
    }
  }

  const handleLoadMore = async () => {
    if (loadingMore) return
    setLoadingMore(true)
    const { data, error } = await supabase.rpc('get_product_reviews', {
      p_product_id: productId,
      p_limit: PAGE_SIZE,
      p_offset: reviews.length,
    })
    setLoadingMore(false)

    if (error) {
      console.error('خطأ في تحميل المزيد:', error)
      toast.error('تعذر تحميل المزيد')
      return
    }
    const rows = data || []
    setReviews((prev) => [...prev, ...rows])
    setHasMore(rows.length === PAGE_SIZE)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    if (rating < 1) {
      toast.error('اختر عدد النجوم أولا')
      return
    }

    const wasEdit = formMode === 'edit'
    setSubmitting(true)
    const { error } = await supabase.rpc('submit_review', {
      p_product_id: productId,
      p_rating: rating,
      p_comment: comment.trim() || null,
    })
    setSubmitting(false)

    if (error) {
      console.error('خطأ في إرسال التقييم:', error)
      toast.error(getErrorMessage(error))
      return
    }

    toast.success(wasEdit ? 'تم تعديل تقييمك' : 'شكرًا على تقييمك')
    setFormMode(null)
    setRefreshKey((k) => k + 1)
  }

  const handleDelete = async () => {
    if (submitting) return
    if (!window.confirm('هل أنت متأكد من حذف تقييمك؟')) return
    setSubmitting(true)
    const { error } = await supabase.rpc('delete_my_review', {
      p_product_id: productId,
    })
    setSubmitting(false)

    if (error) {
      console.error('خطأ في حذف التقييم:', error)
      toast.error(getErrorMessage(error))
      return
    }

    toast.success('تم حذف تقييمك')
    setFormMode(null)
    setRefreshKey((k) => k + 1)
  }

  // الفورم نفسه: بيظهر فوق (تقييم جديد) أو جوه التعليق (تعديل)
  const renderForm = () => {
    const shown = hoverRating || rating
    const isEdit = formMode === 'edit'

    return (
      <form className="review-form" onSubmit={handleSubmit}>
        <h4>{isEdit ? 'تعديل تقييمك' : 'قيّم المنتج'}</h4>

        <div className="review-stars-input" onMouseLeave={() => setHoverRating(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n} نجوم`}
              onMouseEnter={() => setHoverRating(n)}
              onClick={() => setRating(n)}
            >
              {n <= shown ? <IoIosStar /> : <IoIosStarOutline />}
            </button>
          ))}
        </div>

        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={MAX_COMMENT}
          rows={3}
          placeholder="اكتب رأيك في المنتج (اختياري)"
        />
        <span className="review-counter">
          {comment.length}/{MAX_COMMENT}
        </span>

        <div className="review-actions">
          <button type="submit" className="review-submit" disabled={submitting}>
            {submitting ? 'جاري الحفظ...' : isEdit ? 'حفظ التعديل' : 'إرسال التقييم'}
          </button>
          <button
            type="button"
            className="review-cancel"
            onClick={() => setFormMode(null)}
            disabled={submitting}
          >
            إلغاء
          </button>
          {isEdit && (
            <button
              type="button"
              className="review-delete"
              onClick={handleDelete}
              disabled={submitting}
            >
                           حذف تقييمي
            </button>
          )}
        </div>
      </form>
    )
  }

  // لو تقييمي مش في القايمة المحمّلة (مخفي أو في صفحة بعيدة)، فورم التعديل يظهر فوق
  const myReviewInList = reviews.some((r) => r.is_mine)
  const showTopForm = formMode === 'new' || (formMode === 'edit' && !myReviewInList)

  return (
    <div className="comments-pg">
      <div className="container">
        <div className="comments-pg-content">
          <div className="reviews-head">
            <h3>التقييمات</h3>
            {summary.count > 0 && (
              <div className="reviews-summary">
                <strong>{Number(summary.rating).toFixed(1)}</strong>
                <Stars value={summary.rating} />
                <span>({summary.count} تقييم)</span>
              </div>
            )}
          </div>

          {!status?.my_review && !formMode && (
            <div className="review-add-bar">
              <button type="button" className="review-add-btn" onClick={handleAddClick}>
              إضافة تقييم
              </button>
            </div>
          )}

          {notice === 'login' && (
            <p className="review-notice" role="alert">
              جيب<Link to="/login">تسجل الدخول</Link> اولا قبل اضافت اي نقيم
            </p>
          )}
          {notice === 'not_delivered' && (
            <p className="review-notice" role="alert">
              لا ييمكنك تقيم المنتج قبل ان يصل اليك 
            
              
            </p>
          )}

          {showTopForm && renderForm()}

          {loading ? (
            <p className="reviews-note">جاري تحميل التعليقات...</p>
          ) : loadError ? (
            <div className="reviews-note">
              <p>تعذر تحميل التعليقات</p>
              <button
                type="button"
                className="review-load-more"
                onClick={() => setRefreshKey((k) => k + 1)}
              >
                إعادة المحاولة
              </button>
            </div>
          ) : reviews.length === 0 ? (
            <p className="reviews-note"> لا يوجد تقيمات حتي الان </p>
          ) : (
            <ul className="reviews-list">
              {reviews.map((r) =>
                r.is_mine && formMode === 'edit' ? (
                  <li key={r.id} className="comment mine editing">
                    {renderForm()}
                  </li>
                ) : (
                  <li key={r.id} className={`comment ${r.is_mine ? 'mine' : ''}`}>
                    <div className="comment-top">
                      <span className="comment-name">
                        {r.reviewer_name}
                        {r.is_mine && <em> (تقييمك)</em>}
                      </span>
                      <span className="comment-top-left">
                        <Stars value={r.rating} />
                        {r.is_mine && (
                          <button
                            type="button"
                            className="comment-edit-btn"
                            aria-label="تعديل تقييمي"
                            title="تعديل تقييمي"
                            onClick={() => startEdit(r)}
                          >
                            <FaPen />
                          </button>
                        )}
                      </span>
                    </div>
                    {r.comment && <p className="comment-text">{r.comment}</p>}
                    <span className="comment-date">{formatDate(r.created_at)}</span>
                  </li>
                )
              )}
            </ul>
          )}

          {hasMore && !loading && (
            <button
              type="button"
              className="review-load-more"
              onClick={handleLoadMore}
              disabled={loadingMore}
            >
              {loadingMore ? 'جاري التحميل...' : '... عرض المزيد'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default Comments