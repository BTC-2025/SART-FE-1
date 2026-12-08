"use client";

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import NewVehicleHub from './admin-pages/NewVehicleHub';
import ProductCreateMaroon from './admin-pages/Product/ProductCreateMaroon';
import Login from './admin-pages/Login';
import Dashboard from './admin-pages/Dashboard';

// Category
import { CategoryList, CategoryCreate, CategoryUpdate } from './admin-pages/Category/index';
// Sub-Category
import { SubCategoryList, SubCategoryCreate, SubCategoryUpdate } from './admin-pages/SubCategory/index';
// Sub-Sub-Category
import { SubSubCategoryList, SubSubCategoryCreate, SubSubCategoryUpdate } from './admin-pages/SubSubCategory/index';
// Products
import { ProductList, ProductCreate, ProductUpdate } from './admin-pages/Product/index';
// Others
import {
  Reviews, ReviewCreate,
  AllUsers, Orders, Sales,
  Logo, LogoUpdate,
  Pincode, CouponCodes, Address
} from './admin-pages/OtherPages';
// Super Admin
import SuperAdminLogin from './admin-pages/SuperAdmin/Login';
import SuperAdminRegister from './admin-pages/SuperAdmin/Register';
import SuperAdminForgotPassword from './admin-pages/SuperAdmin/ForgotPassword';
import SuperAdminCoupons from './admin-pages/SuperAdmin/Coupons';
import SuperAdminDashboard from './admin-pages/SuperAdmin/Dashboard';

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated() ? children : <Navigate to="/login" replace />;
}

function SuperAdminProtectedRoute({ children }) {
  const hasToken =
    typeof window !== 'undefined' && localStorage.getItem('superadmin_token');
  return hasToken ? children : <Navigate to="/superadmin/login" replace />;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ToastContainer
          position="top-right"
          autoClose={3000}
          hideProgressBar={false}
          closeOnClick
          pauseOnHover
          draggable
          theme="colored"
        />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Navigate to="/login" replace />} />

          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }>
            {/* Dashboard */}
            <Route index element={<Dashboard />} />

            {/* Reviews */}
            <Route path="reviews" element={<Reviews />} />
            <Route path="reviews/create" element={<ReviewCreate />} />

            {/* Other */}
            <Route path="users" element={<AllUsers />} />
            <Route path="orders" element={<Orders />} />
            <Route path="sales" element={<Sales />} />
            <Route path="logo" element={<Logo />} />
            <Route path="logo/update" element={<LogoUpdate />} />
            <Route path="pincode" element={<Pincode />} />
            <Route path="coupons" element={<CouponCodes />} />
            <Route path="address" element={<Address />} />

            {/* New / Used Vehicle */}
            <Route path="New" element={<NewVehicleHub />} />
            <Route path="New/category" element={<NewVehicleHub />} />
            <Route path="New/category/create" element={<CategoryCreate />} />
            <Route path="New/category/update" element={<CategoryUpdate />} />
            <Route path="New/category/sub-category" element={<NewVehicleHub />} />
            <Route path="New/sub-category/create" element={<SubCategoryCreate />} />
            <Route path="New/sub-category/update" element={<SubCategoryUpdate />} />
            <Route path="New/category/sub-category/products" element={<NewVehicleHub />} />
            <Route path="New/products/create" element={<ProductCreateMaroon />} />
            <Route path="New/products/update" element={<ProductUpdate />} />
            <Route path="New/Reviews" element={<NewVehicleHub />} />
            <Route path="New/Orders" element={<NewVehicleHub />} />

            {/* SART Mobility & Services */}
            <Route path="ride" element={<Dashboard />} />
            <Route path="carriers" element={<Dashboard />} />
            <Route path="rentals" element={<Dashboard />} />
            <Route path="driver" element={<Dashboard />} />
            <Route path="parking" element={<Dashboard />} />
            <Route path="communities" element={<Dashboard />} />
            <Route path="user-person-details" element={<AllUsers />} />
            <Route path="business-person-details" element={<AllUsers />} />
            <Route path="spare-parts" element={<ProductList />} />
            <Route path="mechanic-service" element={<Dashboard />} />
            <Route path="emergency-sos" element={<Dashboard />} />
            <Route path="compare-vehicles" element={<Dashboard />} />
            <Route path="ev-fuel-stations" element={<Dashboard />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>

          <Route path="/superadmin/login" element={<SuperAdminLogin />} />
          <Route path="/superadmin/register" element={<SuperAdminRegister />} />
          <Route path="/superadmin/forgot-password" element={<SuperAdminForgotPassword />} />
          <Route path="/superadmin/dashboard" element={
            <SuperAdminProtectedRoute>
              <SuperAdminDashboard />
            </SuperAdminProtectedRoute>
          } />
          <Route path="/superadmin/coupons" element={
            <SuperAdminProtectedRoute>
              <SuperAdminCoupons />
            </SuperAdminProtectedRoute>
          } />

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
