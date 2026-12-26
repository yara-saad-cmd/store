import React, { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { IoIosStar, IoIosStarOutline } from 'react-icons/io'
import './AdminReviews.css'
import './AdminShared.css'
import HeaderTwo from '../header/header-2'
import PageTransition from '../PageTransaction'
import Footer from '../footer/footer'
import AdminNav from './AdminNav'
import { supabase } from '../../supabaseClient'

const PAGE_SIZE = 20

const FILTERS = [
  { value: 'all', label: 'الكل' },
  { value: 'visible', label: 'الظاهرة' },
  { value: 'hidden', label: 'المخفية' },
]

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('ar-EG-u-nu-latn', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

function Stars({ value }) {
  return (
    <span className="admin-reviews-stars" aria-label={`${value} من 5`}>
      {[1, 2, 3, 4, 5].map((n) =>
        n <= value ? <IoIosStar key={n} /> : <IoIosStarOutline key={n} />
      )}
    </span>
  )
}

function AdminReviews() {
  const [filter, setFilter] = useState('all')
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [error, setError] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const fetchPage = useCallback(
    async (offset) => {
      const { data, error: rpcError } = await supabase.rpc('admin_list_reviews', {
        p_filter: filter,
        p_limit: PAGE_SIZE,
        p_offset: offset,
      })
      if (rpcError) throw rpcError
      return data || []
    },
    [filter]
  )

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setLoading(true)
      setError(false)
      try {
        const rows = await fetchPage(0)
        if (cancelled) return
        setReviews(rows)
        setHasMore(rows.length === PAGE_SIZE)
      } catch (err) {
        console.error('خطأ في تحميل التقييمات:', err)
        if (!cancelled) setError(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [fetchPage, refreshKey])

  const handleLoadMore = async () => {
    if (loadingMore) return
    setLoadingMore(true)
    try {
      const rows = await fetchPage(reviews.length)
      setReviews((prev) => [...prev, ...rows])
      setHasMore(rows.length === PAGE_SIZE)
    } catch (err) {
      console.error('خطأ في تحميل المزيد:', err)
      toast.error('تعذر تحميل المزيد')
    } finally {
      setLoadingMore(false)
    }
  }

  const toggleHidden = async (review) => {
    if (busyId) return
    setBusyId(review.id)

    const nextHidden = !review.is_hidden
    const { data, error: updateError } = await supabase
      .from('product_reviews')
      .update({ is_hidden: nextHidden })
      .eq('id', review.id)
      .select('id')

    setBusyId(null)

    if (updateError || !data?.length) {
      console.error('خطأ في تحديث التقييم:', updateError)
      toast.error('تعذر تحديث التقييم')
      return
    }

    toast.success(nextHidden ? 'تم إخفاء التقييم' : 'تم إظهار التقييم')

    // لو الفلتر الحالي لا يشمل الحالة الجديدة، نشيله من القائمة
    setReviews((prev) =>
      filter === 'all'
        ? prev.map((r) => (r.id === review.id ? { ...r, is_hidden: nextHidden } : r))
        : prev.filter((r) => r.id !== review.id)
    )
  }

  const handleDelete = async (review) => {
    if (busyId) return
    if (!window.confirm('هل أنت متأكد من حذف هذا التقييم نهائيا؟')) return
    setBusyId(review.id)

    const { data, error: deleteError } = await supabase
      .from('product_reviews')
      .delete()
      .eq('id', review.id)
      .select('id')

    setBusyId(null)

    if (deleteError || !data?.length) {
      console.error('خطأ في حذف التقييم:', deleteError)
      toast.error('تعذر حذف التقييم')
      return
    }

    toast.success('تم حذف التقييم')
    setReviews((prev) => prev.filter((r) => r.id !== review.id))
  }

  let content

  if (loading) {
    content = <p className="admin-reviews-message">جاري التحميل...</p>
  } else if (error) {
    content = (
      <div className="admin-reviews-message">
        <p>تعذر تحميل التقييمات</p>
        <button type="button" className="admin-retry" onClick={() => setRefreshKey((k) => k + 1)}>
          إعادة المحاولة
        </button>
      </div>
    )
  } else if (reviews.length === 0) {
    content = <p className="admin-reviews-message">لا توجد تقييمات</p>
  } else {
    content = (
      <ul className="admin-reviews-list">
        {reviews.map((r) => (
          <li key={r.id} className={`admin-review ${r.is_hidden ? 'hidden-review' : ''}`}>
            <div className="admin-review-top">
              <Link to={`/products/${r.product_id}`} className="admin-review-product">
                {r.product_title}
              </Link>
              {r.is_hidden && <span className="admin-review-badge">مخفي</span>}
            </div>

            <div className="admin-review-meta">
              <strong>{r.reviewer_name}</strong>
              <Stars value={r.rating} />
              <span>{formatDate(r.created_at)}</span>
            </div>

            {r.comment ? (
              <p className="admin-review-comment">{r.comment}</p>
            ) : (
              <p className="admin-review-comment empty">بدون تعليق</p>
            )}

            <div className="admin-review-actions">
              <button
                type="button"
                onClick={() => toggleHidden(r)}
                disabled={busyId === r.id}
              >
                {r.is_hidden ? 'إظهار' : 'إخفاء'}
              </button>
              <button
                type="button"
                className="danger"
                onClick={() => handleDelete(r)}
                disabled={busyId === r.id}
              >
                حذف
              </button>
            </div>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="pg-admin-reviews">
      <HeaderTwo />
      <PageTransition>
        <div className="container admin-reviews-content">
          <AdminNav />
          <h2 className="admin-reviews-title">التقييمات</h2>

          <div className="admin-reviews-filters">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                className={filter === f.value ? 'active' : ''}
                onClick={() => setFilter(f.value)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {content}

          {hasMore && !loading && !error && (
            <button
              type="button"
              className="admin-reviews-more"
              onClick={handleLoadMore}
              disabled={loadingMore}
            >
              {loadingMore ? 'جاري التحميل...' : 'عرض المزيد'}
            </button>
          )}
        </div>
        <Footer />
      </PageTransition>
    </div>
  )
}

export default AdminReviews