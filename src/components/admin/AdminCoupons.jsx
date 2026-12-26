import React, { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import './AdminCoupons.css'
import HeaderTwo from '../header/header-2'
import PageTransition from '../PageTransaction'
import Footer from '../footer/footer'
import AdminNav from './AdminNav'
import { supabase } from '../../supabaseClient'
import './AdminShared.css'

const CODE_PATTERN = /^[A-Za-z0-9_-]{3,30}$/
const MAX_PERCENT = 90

const EMPTY_FORM = {
  code: '',
  discount_type: 'percent',
  discount_value: '',
  min_order: '',
  max_uses: '',
  expires_at: '',
}

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' })
    : 'بدون انتهاء'

const formatValue = (coupon) =>
  coupon.discount_type === 'percent'
    ? `${coupon.discount_value}%`
    : `${coupon.discount_value} جنيه`

function AdminCoupons() {
  const [coupons, setCoupons] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [togglingId, setTogglingId] = useState(null)

  const fetchCoupons = useCallback(async () => {
    setLoading(true)
    setLoadError(false)

    try {
      const { data, error } = await supabase
        .from('coupons')
        .select('id, code, discount_type, discount_value, min_order, max_uses, used_count, expires_at, is_active')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('خطأ في جلب الكوبونات:', error)
        setLoadError(true)
        return
      }

      setCoupons(data || [])
    } catch (error) {
      console.error('خطأ غير متوقع في جلب الكوبونات:', error)
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCoupons()
  }, [fetchCoupons])

  const handleFormChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const validateForm = () => {
    const code = form.code.trim()
    const value = Number(form.discount_value)
    const minOrder = form.min_order === '' ? 0 : Number(form.min_order)
    const maxUses = form.max_uses === '' ? null : Number(form.max_uses)

    if (!CODE_PATTERN.test(code)) {
      toast.error('الكود من 3 إلى 30 حرف: حروف إنجليزية وأرقام و _ و - فقط')
      return null
    }

    if (!Number.isInteger(value) || value < 1) {
      toast.error('قيمة الخصم لازم تكون رقم صحيح موجب')
      return null
    }

    if (form.discount_type === 'percent' && value > MAX_PERCENT) {
      toast.error(`النسبة لازم تكون من 1 إلى ${MAX_PERCENT}`)
      return null
    }

    if (!Number.isInteger(minOrder) || minOrder < 0) {
      toast.error('الحد الأدنى للطلب لازم يكون رقم صحيح من 0 فأكثر')
      return null
    }

    if (maxUses !== null && (!Number.isInteger(maxUses) || maxUses < 1)) {
      toast.error('الحد الأقصى للاستخدامات لازم يكون رقم صحيح موجب')
      return null
    }

    let expiresAt = null
    if (form.expires_at) {
      const date = new Date(form.expires_at)
      if (Number.isNaN(date.getTime()) || date <= new Date()) {
        toast.error('تاريخ الانتهاء لازم يكون في المستقبل')
        return null
      }
      expiresAt = date.toISOString()
    }

    return {
      code,
      discount_type: form.discount_type,
      discount_value: value,
      min_order: minOrder,
      max_uses: maxUses,
      expires_at: expiresAt,
    }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    if (saving) return

    const payload = validateForm()
    if (!payload) return

    setSaving(true)

    try {
      const { error } = await supabase.from('coupons').insert(payload)

      if (error) {
        console.error('خطأ في إضافة الكوبون:', error)
        toast.error(
          error.code === '23505'
            ? 'الكود موجود قبل كده'
            : 'تعذر إضافة الكوبون، حاول مره اخرى'
        )
        return
      }

      toast.success('تمت إضافة الكوبون')
      setForm(EMPTY_FORM)
      fetchCoupons()
    } catch (error) {
      console.error('خطأ غير متوقع في إضافة الكوبون:', error)
      toast.error('تعذر الاتصال بالخادم، حاول مجددا')
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async (coupon) => {
    if (togglingId) return
    setTogglingId(coupon.id)

    try {
      // .select() بيرجّع الصف، فنعرف لو التعديل ما حصلش فعلاً (RLS)
      const { data, error } = await supabase
        .from('coupons')
        .update({ is_active: !coupon.is_active })
        .eq('id', coupon.id)
        .select('id')

      if (error || !data?.length) {
        console.error('خطأ في تعديل حالة الكوبون:', error)
        toast.error('تعذر تعديل الكوبون، حاول مره اخرى')
        return
      }

      setCoupons((prev) =>
        prev.map((item) =>
          item.id === coupon.id ? { ...item, is_active: !coupon.is_active } : item
        )
      )
      toast.success(coupon.is_active ? 'تم تعطيل الكوبون' : 'تم تفعيل الكوبون')
    } catch (error) {
      console.error('خطأ غير متوقع في تعديل الكوبون:', error)
      toast.error('تعذر الاتصال بالخادم، حاول مجددا')
    } finally {
      setTogglingId(null)
    }
  }

  return (
    <div className="pg-admin-coupons">
      <HeaderTwo />
      <PageTransition>
        <div className="container admin-coupons-content">
          <AdminNav />

          <h2 className="admin-coupons-title">كوبونات الخصم</h2>

          <form className="admin-coupons-form" onSubmit={handleCreate}>
            <input
              name="code"
              value={form.code}
              onChange={handleFormChange}
              placeholder="الكود (مثال: SALE10)"
              maxLength={30}
              disabled={saving}
              aria-label="كود الخصم"
            />

            <select
              name="discount_type"
              value={form.discount_type}
              onChange={handleFormChange}
              disabled={saving}
              aria-label="نوع الخصم"
            >
              <option value="percent">نسبة %</option>
              <option value="fixed">مبلغ ثابت</option>
            </select>

            <input
              name="discount_value"
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={form.discount_value}
              onChange={handleFormChange}
              placeholder={form.discount_type === 'percent' ? `النسبة (1-${MAX_PERCENT})` : 'المبلغ بالجنيه'}
              disabled={saving}
              aria-label="قيمة الخصم"
            />

            <input
              name="min_order"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              value={form.min_order}
              onChange={handleFormChange}
              placeholder="الحد الأدنى للطلب (اختياري)"
              disabled={saving}
              aria-label="الحد الأدنى للطلب"
            />

            <input
              name="max_uses"
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={form.max_uses}
              onChange={handleFormChange}
              placeholder="أقصى عدد استخدامات (اختياري)"
              disabled={saving}
              aria-label="أقصى عدد استخدامات"
            />

            <input
              name="expires_at"
              type="datetime-local"
              value={form.expires_at}
              onChange={handleFormChange}
              disabled={saving}
              aria-label="تاريخ الانتهاء"
            />

            <button type="submit" className="admin-coupons-add" disabled={saving}>
              {saving ? 'جاري الإضافة...' : 'إضافة كوبون'}
            </button>
          </form>

          {loading && <p className="admin-coupons-message">جاري تحميل الكوبونات...</p>}

          {!loading && loadError && (
            <div className="admin-coupons-message">
              <p>تعذر تحميل الكوبونات</p>
              <button type="button" className="admin-retry" onClick={fetchCoupons}>
                إعادة المحاولة
              </button>
            </div>
          )}

          {!loading && !loadError && coupons.length === 0 && (
            <p className="admin-coupons-message">لا توجد كوبونات</p>
          )}

          {!loading && !loadError && coupons.map((coupon) => (
            <article className="admin-coupon" key={coupon.id}>
              <div className="admin-coupon-info">
                <h3>{coupon.code}</h3>
                <p>الخصم: {formatValue(coupon)}</p>
                <p>الحد الأدنى للطلب: {coupon.min_order} جنيه</p>
                <p>
                  الاستخدامات: {coupon.used_count}
                  {coupon.max_uses !== null && ` / ${coupon.max_uses}`}
                </p>
                <p>الانتهاء: {formatDate(coupon.expires_at)}</p>
              </div>

              <button
                type="button"
                className={`admin-coupon-toggle ${coupon.is_active ? 'active' : 'inactive'}`}
                onClick={() => handleToggle(coupon)}
                disabled={Boolean(togglingId)}
              >
                {coupon.is_active ? 'مفعّل (اضغط للتعطيل)' : 'معطّل (اضغط للتفعيل)'}
              </button>
            </article>
          ))}
        </div>

        <Footer />
      </PageTransition>
    </div>
  )
}

export default AdminCoupons