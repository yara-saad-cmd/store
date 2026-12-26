import React, { useCallback, useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { supabase } from "../../supabaseClient";
import { ContextCart } from "../context/contextcart";
import "./couponbox.css";

const COUPON_KEY = "appliedCoupon";

const COUPON_ERRORS = {
  coupon_invalid: "كود الخصم غير صحيح",
  coupon_expired: "كود الخصم منتهي الصلاحية",
  coupon_exhausted: "كود الخصم وصل للحد الأقصى من الاستخدامات",
  coupon_used: "لقد استخدمت كود الخصم هذا من قبل",
  coupon_min_order: "قيمة الطلب أقل من الحد الأدنى لهذا الكود",
  limit_coupon: "محاولات كثيرة لكود الخصم، حاول لاحقاً",
  item_unavailable: "أحد المنتجات غير متاح حالياً",
};

const getSavedPhone = () => {
  try {
    const saved = localStorage.getItem("userData");
    if (!saved) return "";
    const parsed = JSON.parse(saved);
    return typeof parsed?.phone === "string" ? parsed.phone.trim() : "";
  } catch (error) {
    console.error("خطأ في قراءة الرقم:", error);
    return "";
  }
};

const readCoupon = () => {
  try {
    const saved = sessionStorage.getItem(COUPON_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch (error) {
    console.error("خطأ في قراءة الكوبون:", error);
    return null;
  }
};

const writeCoupon = (value) => {
  try {
    if (value) sessionStorage.setItem(COUPON_KEY, JSON.stringify(value));
    else sessionStorage.removeItem(COUPON_KEY);
    window.dispatchEvent(new Event("couponChanged"));
  } catch (error) {
    console.error("فشل حفظ الكوبون:", error);
  }
};

export default function CouponBox() {
  const { cartItems } = useContext(ContextCart);

  const [phone, setPhone] = useState(getSavedPhone);
  const [coupon, setCoupon] = useState(readCoupon);
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);

  // مفتاح بيتغير لو المنتجات أو الكميات اتغيّرت
  const itemsKey = cartItems
    .map((item) => `${item.id}:${item.quantity}`)
    .sort()
    .join(",");

  // لو الرقم اتغيّر بعد التطبيق، الكوبون يتمسح
  useEffect(() => {
    const handleUserDataChanged = () => {
      const nextPhone = getSavedPhone();
      setPhone(nextPhone);
      const saved = readCoupon();
      if (saved && saved.phone !== nextPhone) {
        writeCoupon(null);
        setCoupon(null);
      }
    };
    window.addEventListener("userDataChanged", handleUserDataChanged);
    return () => window.removeEventListener("userDataChanged", handleUserDataChanged);
  }, []);

  // لو العربة اتغيّرت بعد التطبيق، الخصم المخزّن بقى قديم
  useEffect(() => {
    const saved = readCoupon();
    if (saved && saved.itemsKey !== itemsKey) {
      writeCoupon(null);
      setCoupon(null);
    }
  }, [itemsKey]);

  const handleApply = useCallback(async () => {
    if (checking) return;

    const cleanCode = code.trim();
    if (!cleanCode) {
      toast.error("اكتب كود الخصم");
      return;
    }

    setChecking(true);

    try {
      const items = cartItems.map((item) => ({
        product_id: item.id,
        quantity: item.quantity,
      }));

      const { data, error } = await supabase.rpc("check_coupon", {
        p_code: cleanCode,
        p_phone: phone,
        p_items: items,
      });

      if (error) {
        console.error("خطأ في فحص الكوبون:", error);
        const message = COUPON_ERRORS[error.hint] || "تعذر فحص الكود، حاول مره اخرى";
        toast.error(message);
        return;
      }

      if (!data?.ok) {
        toast.error(COUPON_ERRORS[data?.error] || "كود الخصم غير صحيح");
        return;
      }

      const next = {
        code: data.code,
        discount: Number(data.discount),
        phone,
        itemsKey,
      };
      writeCoupon(next);
      setCoupon(next);
      setCode("");
      toast.success("تم تطبيق كود الخصم");
    } catch (error) {
      console.error("خطأ غير متوقع في فحص الكوبون:", error);
      toast.error("تعذر الاتصال بالخادم، حاول مجددا");
    } finally {
      setChecking(false);
    }
  }, [checking, code, cartItems, phone, itemsKey]);

  const handleRemove = () => {
    writeCoupon(null);
    setCoupon(null);
  };

  if (coupon) {
    return (
      <div className="coupon-box">
        <p className="coupon-title">كود الخصم</p>
        <div className="coupon-applied">
          <span>{coupon.code}</span>
          <button type="button" className="coupon-remove" onClick={handleRemove}>
            إزالة
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="coupon-box">
     

      {phone ? (
        <div className="coupon-row">
                    <input
            className="coupon-input"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="أدخل كود الخصم"
            maxLength={30}
            disabled={checking}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
          <button
            type="button"
            className="coupon-apply"
            onClick={handleApply}
            disabled={checking}
          >
            {checking ? "جاري الفحص..." : "تطبيق"}
          </button>
        </div>
      ) : (
        <p className="coupon-hint">أدخل بيانات الشحن أولًا لتفعيل كود الخصم</p>
      )}
    </div>
  );
}