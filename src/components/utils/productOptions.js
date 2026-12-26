// أول قيمة متاحة من قايمة (أو "" لو القايمة فاضية)
const firstAvailable = (list, unavailable) =>
    (list || []).find((value) => !(unavailable || []).includes(value)) || ""
  
  // بيحدد اختيار الكارت السريع وهل المنتج مينفعش يتطلب
  export function getQuickOptions(item) {
    const sizes = item.sizes || []
    const colors = item.colors || []
  
    const size = firstAvailable(sizes, item.unavailable_sizes)
    const color = firstAvailable(colors, item.unavailable_colors)
  
    // عنده مقاسات/ألوان لكن مفيش ولا واحد متاح
    const noSize = sizes.length > 0 && size === ""
    const noColor = colors.length > 0 && color === ""
  
    return {
      size,
      color,
      unavailable: item.availability !== "متوفر" || noSize || noColor,
    }
  }