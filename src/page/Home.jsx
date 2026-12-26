import React, { useCallback, useEffect, useRef, useState, Suspense, lazy } from 'react'
import Goods from "../components/body/product"
import ProductLoading from '../components/body/product-loading'
import PageTransition from '../components/PageTransaction'
import Footertwo from '../components/footer/footer2'
import TopHeader from '../components/header/topHeader'
import BtmHeader from '../components/header/btmHeader'
import { supabase } from '../supabaseClient'
import SliderLoading from '../components/body/SliderLoading'

// السلايدر بيتحمل لوحده بعد باقي الصفحة، عشان مكتبة Swiper تقيلة نسبياً
const Slider = lazy(() => import('../components/body/slider'))

const PAGE_SIZE = 20
const COLUMNS = 'id, title, price, discount_percent, availability, images, sizes, colors, rating ,unavailable_sizes, unavailable_colors'
function Home() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)        // التحميل الأول
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [loadError, setLoadError] = useState(false)

  const sentinelRef = useRef(null)
  const busyRef = useRef(false)     // يمنع طلبين في نفس الوقت
  const lastIdRef = useRef(null)    // آخر id اتحمّل، الدفعة الجاية بتبدأ بعده

  const loadMore = useCallback(async () => {
    if (busyRef.current) return
    busyRef.current = true
    setLoadError(false)

    const isFirst = lastIdRef.current === null
    if (!isFirst) setLoadingMore(true)

    try {
      let query = supabase
        .from('products')
        .select(COLUMNS)
        .eq('is_hidden', false)
        .order('id', { ascending: false })
        .limit(PAGE_SIZE)

      // الترتيب بالـ id بدل الرقم، فلو منتج اتضاف أثناء التصفح مفيش تكرار ولا تخطي
      if (lastIdRef.current !== null) query = query.lt('id', lastIdRef.current)

      const { data, error } = await query

      if (error) {
        console.error('Error fetching products:', error)
        setLoadError(true)
        return
      }

      const rows = data || []
      if (rows.length > 0) lastIdRef.current = rows[rows.length - 1].id

      setProducts((prev) => [...prev, ...rows])
      setHasMore(rows.length === PAGE_SIZE)
    } catch (error) {
      console.error('Error:', error)
      setLoadError(true)
    } finally {
      busyRef.current = false
      setLoading(false)
      setLoadingMore(false)
    }
  }, [])

  // أول دفعة
  useEffect(() => {
    loadMore()
  }, [loadMore])

  // الدفعة الجاية لما العميل يقرّب من آخر الصفحة
  useEffect(() => {
    const target = sentinelRef.current
    if (!target || loading || !hasMore || loadError) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMore()
      },
      { rootMargin: '400px' }
    )

    observer.observe(target)
    return () => observer.disconnect()
    // products.length بيعيد تشغيل المراقب بعد كل دفعة، فلو الشاشة لسه مش مليانة بيجيب اللي بعدها
  }, [loading, hasMore, loadError, loadMore, products.length])

  return (
    <PageTransition>
      <header>
        <TopHeader />
        <BtmHeader />
      </header>

      <Suspense fallback={<SliderLoading />}>
        <Slider />
      </Suspense>

      {loading ? (
        <ProductLoading />
      ) : (
        <>
          <Goods products={products} showAll />

          {loadingMore && <p className="home-more-message">جاري تحميل المزيد...</p>}

          {loadError && (
            <div className="home-more-message">
              <p>تعذر تحميل المنتجات</p>
              <button type="button" className="load-more" onClick={loadMore}>
                إعادة المحاولة
              </button>
            </div>
          )}

          {/* العنصر اللي المراقب بيتابعه */}
          <div ref={sentinelRef} aria-hidden="true" style={{ height: 1 }} />
        </>
      )}

      <Footertwo />
    </PageTransition>
  )
}

export default Home