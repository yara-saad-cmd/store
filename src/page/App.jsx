
import React, { Suspense, lazy } from "react"
import Home from "./Home"
import { Link, Route, Routes } from "react-router-dom"
import { Toaster } from "react-hot-toast"
import ScrollToTop from "../components/ScrollToTop"
import { AnimatePresence } from "framer-motion"
import AdminRoute from "../components/admin/AdminRoute"

const AdminProductForm = lazy(() => import("../components/admin/AdminProductForm"))
const AdminProducts = lazy(() => import("../components/admin/AdminProducts"))
const AdminOrders = lazy(() => import("../components/admin/AdminOrders"))
const AdminCategories = lazy(() => import("../components/admin/AdminCategories"))
const AdminShipping = lazy(() => import("../components/admin/AdminShipping"))
const Login = lazy(() => import("./LoginPages/Login"))
const CreateAccount = lazy(() => import("./LoginPages/CreateAccount"))
const ForgotPassword = lazy(() => import("./LoginPages/ForgotPassword"))
const ResetPassword = lazy(() => import("./LoginPages/ResetPassword"))
const Cart = lazy(() => import("../page/cart/cart"))
const Pgcategory = lazy(() => import("../page/pg-category/pg-category"))
const Pgsearch = lazy(() => import("../page/pg-search"))
const Like = lazy(() => import("../page/like/like"))
const UserAccount = lazy(() => import("../page/account/UserAccount"))
const MyOrders = lazy(() => import("../page/account/MyOrders"))
const OrderDetails = lazy(() => import("../page/OrderDetails/Order-details"))
const Payment = lazy(() => import("../page/payment/payment"))
const OrderDone = lazy(() => import("../page/orderDone/OrderDone"))
const AboutUs = lazy(() => import("../page/About-This-Site/AboutUs"))
const Privacypolicy = lazy(() => import("../page/About-This-Site/privacy-policy"))
const Return = lazy(() => import("../page/About-This-Site/Return"))
const ShippingDelivery = lazy(() => import("../page/About-This-Site/ShippingDelivery"))
const Temsconditions = lazy(() => import("./About-This-Site/terms-conditions"))
const Termsofuse = lazy(() => import("../page/About-This-Site/Termsofuse"))

const Pgproduct = lazy(() => import("../components/product/Pg-product"))
const AdminCoupons = lazy(() => import("../components/admin/AdminCoupons"))
const AdminReviews = lazy(() => import("../components/admin/AdminReviews"))

function App() {


  return (
    <>


      


      <Toaster position="bottom-center" toastOptions={{
        style: {
          color: "#000",
          padding: "5px"                                                                                                                                                                                                                                        
        }
      }
      }

      />
      <ScrollToTop />


      <AnimatePresence mode="wait">
        <Suspense fallback={<div className="route-loading" aria-busy="true"></div>}>
          <Routes>

                     {/* لوحة التحكم: للأدمن بس */}
                     <Route path="/admin" element={<AdminRoute><AdminOrders /></AdminRoute>} />
                     <Route path="/admin/products" element={<AdminRoute><AdminProducts /></AdminRoute>} />
                     <Route path="/admin/categories" element={<AdminRoute><AdminCategories /></AdminRoute>} />
                     <Route path="/admin/shipping" element={<AdminRoute><AdminShipping /></AdminRoute>} />
            <Route path="/admin/products/new" element={<AdminRoute><AdminProductForm /></AdminRoute>} />
            <Route path="/admin/products/:id" element={<AdminRoute><AdminProductForm /></AdminRoute>} />
            <Route path="/admin/coupons" element={<AdminRoute><AdminCoupons /></AdminRoute>} />
            <Route path="/admin/reviews" element={<AdminRoute><AdminReviews /></AdminRoute>} />
            <Route path="/" element={<Home />} />
            <Route path="/order-details" element={<OrderDetails />} />
            <Route path="/like" element={<Like />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/payment" element={<Payment />} />
            <Route path="/order-done" element={<OrderDone />} />
            <Route path="/user-account" element={<UserAccount />} />
            <Route path="/my-orders" element={<MyOrders />} />

            <Route path="/search" element={<Pgsearch />} />

            <Route path="/products/:id" element={<Pgproduct />} />
            <Route path="/category/:category" element={<Pgcategory />} />


            <Route path="/AboutUs" element={<AboutUs />} />
            <Route path="/Privacypolicy" element={<Privacypolicy />} />
            <Route path="/Return" element={<Return />} />
            <Route path="/ShippingDelivery" element={<ShippingDelivery />} />
            <Route path="/Temsconditions" element={<Temsconditions />} />
            <Route path="/Termsofuse" element={<Termsofuse />} />
           
            {/* login pags */}
            <Route path="/login" element={<Login/>} />
            <Route path="/CreateAccount" element={<CreateAccount/>} />
            <Route path="/forgot-password" element={<ForgotPassword/>} />
            <Route path="/reset-password" element={<ResetPassword/>} />
            {/* login pags */}

            {/* لازم تفضل دايماً آخر Route في الليستة */}
            <Route path="*" element={
              <div className="status-message">
                <h2>404 - الصفحة غير موجودة</h2>
                <Link to="/">العودة للرئيسية</Link>
              </div>
            } />

          </Routes >
        </Suspense>
      </AnimatePresence>


    </>
  )
}

export default App;

