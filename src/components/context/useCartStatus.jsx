import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'

// مفتاح بيحدد نسخة بعينها من المنتج في العربة (نفس المنتج بمقاس تاني = مفتاح تاني)
export const variantKey = (item) =>
  `${item.id}|${item.selectedSize || ''}|${item.selectedColor || ''}`

// بيرجّع problems: المفتاح هو id المنتج للمحذوف/غير المتوفر، وvariantKey للمقاس أو اللون اللي خلص
// وكمان live: الأسعار والخصومات الحالية من القاعدة
export default function useCartStatus(cartItems) {
  const [problems, setProblems] = useState({})
  const [live, setLive] = useState({})
  const [checking, setChecking] = useState(false)

  // مفتاح ثابت بيتغير بس لو المنتجات أو اختياراتها اتغيرت، مش مع الكمية
  const key = [...new Set(cartItems.map(variantKey))].sort().join(',')

  useEffect(() => {
    const ids = [...new Set(cartItems.map((item) => item.id))]
    if (ids.length === 0) {
      setProblems({})
      setLive({})
      return
    }

    let cancelled = false

    const check = async () => {
      setChecking(true)
      try {
        const { data, error } = await supabase
          .from('products')
          .select('id, price, availability, discount_percent, sizes, colors, unavailable_sizes, unavailable_colors')
          .in('id', ids)
          .eq('is_hidden', false)

        if (cancelled) return

        if (error) {
          console.error('خطأ في فحص حالة منتجات العربة:', error)
          setProblems({})
          setLive({})
          return
        }

        const current = Object.fromEntries((data || []).map((p) => [p.id, p]))
        const result = {}

        cartItems.forEach((item) => {
          const product = current[item.id]

          if (!product) {
            result[item.id] = 'removed'
            return
          }

          if (product.availability !== 'متوفر') {
            result[item.id] = 'out_of_stock'
            return
          }

          const sizes = product.sizes || []
          const colors = product.colors || []
          const size = item.selectedSize || ''
          const color = item.selectedColor || ''

          const badSize =
          (sizes.length > 0 ? !sizes.includes(size) : size !== '') ||
          (product.unavailable_sizes || []).includes(size)
        const badColor =
          (colors.length > 0 ? !colors.includes(color) : color !== '') ||
          (product.unavailable_colors || []).includes(color)

          if (badSize || badColor) result[variantKey(item)] = 'option_unavailable'
        })

        setProblems(result)
        setLive(current)
      } catch (error) {
        console.error('خطأ غير متوقع في فحص العربة:', error)
        if (!cancelled) {
          setProblems({})
          setLive({})
        }
      } finally {
        if (!cancelled) setChecking(false)
      }
    }

    check()

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { problems, checking, live }
}