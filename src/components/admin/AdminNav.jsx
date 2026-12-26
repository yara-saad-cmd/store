import React from 'react'
import { NavLink } from 'react-router-dom'
import './AdminNav.css'
import "./AdminShared.css"
const getClassName = ({ isActive }) => (isActive ? 'active' : '')

export default function AdminNav() {
  return (
    <nav className="admin-nav" aria-label="لوحة التحكم">
      <NavLink to="/admin" end className={getClassName}>الطلبات</NavLink>
      <NavLink to="/admin/products" className={getClassName}>المنتجات</NavLink>
      <NavLink to="/admin/categories" className={getClassName}>الأقسام</NavLink>
      <NavLink to="/admin/shipping" className={getClassName}>الشحن</NavLink>
      <NavLink to="/admin/coupons" className={getClassName}>الكوبونات</NavLink>
      <NavLink to="/admin/reviews" className={getClassName}>التقييمات</NavLink>
    </nav>
  )
}