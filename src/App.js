"use client";

import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './admin-pages/adminNeonTheme.css';

import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import NewVehicleHub from './admin-pages/NewVehicleHub';
import SparePartsHub from './admin-pages/SparePartsHub';
import BusinessPersons from './admin-pages/BusinessPersons';
import SparePartCreate from './admin-pages/Product/SparePartCreate';
import ProductCreateMaroon from './admin-pages/Product/ProductCreateMaroon';
import Login from './admin-pages/Login';
import Dashboard from './admin-pages/Dashboard';
import Carriers from './admin-pages/Carriers';
import BusinessServiceList from './admin-pages/BusinessServiceList';
import {
  getRentals,
  deleteRental,
  getParkingSpaces,
  deleteParkingSpace,
  getDrivers,
  deleteDriver,
} from './services/api';

// Category
import { CategoryList, CategoryCreate, CategoryUpdate } from './admin-pages/Category/index';
// Sub-Category
import { SubCategoryList, SubCategoryCreate, SubCategoryUpdate } from './admin-pages/SubCategory/index';
// Sub-Sub-Category
import { SubSubCategoryList, SubSubCategoryCreate, SubSubCategoryUpdate } from './admin-pages/SubSubCategory/index';
// Products
import { ProductList, ProductCreate, ProductUpdate } from './admin-pages/Product/index';
import SparePartsList from './admin-pages/Product/SparePartsList';
import SparePartCategories from './admin-pages/Product/SparePartCategories';
import SparePartSubcategories from './admin-pages/Product/SparePartSubcategories';
// Others
import {
  Reviews, ReviewCreate,
  AllUsers,
  Logo, LogoUpdate,
  Pincode, CouponCodes, Address
} from './admin-pages/OtherPages';
import UnifiedOrdersPage from './admin-pages/UnifiedOrdersPage';
import RideCaptainsPage from './admin-pages/RideCaptainsPage';
import BusPassesManager from './admin-pages/BusPasses/BusPassesManager';
import RidePassManager from './admin-pages/RidePasses/RidePassManager';
import MetroManager from './admin-pages/Metro/MetroManager';
import FastTagManager from './admin-pages/FastTag/FastTagManager';
import TatkalMonitor from './admin-pages/Tatkal/TatkalMonitor';
import UsedVehiclesManager from './admin-pages/UsedVehicles/UsedVehiclesManager';
// Super Admin
import SuperAdminLogin from './admin-pages/SuperAdmin/Login';
import SuperAdminRegister from './admin-pages/SuperAdmin/Register';
import SuperAdminForgotPassword from './admin-pages/SuperAdmin/ForgotPassword';
import SuperAdminCoupons from './admin-pages/SuperAdmin/Coupons';
import SuperAdminDashboard from './admin-pages/SuperAdmin/Dashboard';
import SuperAdminPage from './admin-pages/SuperAdminPanel/SuperAdminPage';
import RbacRolesConsole from './admin-pages/SuperAdmin/RbacRolesConsole';

function isSuperAdminSession() {
  try {
    const saToken = localStorage.getItem('superadmin_token');
    if (saToken) {
      const saRaw = localStorage.getItem('superadmin');
      const sa = saRaw ? JSON.parse(saRaw) : {};
      const r = String(sa?.role || 'SUPER_ADMIN').toUpperCase();
      if (r === 'SUPER_ADMIN' || r === 'SUPERADMIN') return true;
    }
    const uRaw = localStorage.getItem('user') || localStorage.getItem('admin');
    const u = uRaw ? JSON.parse(uRaw) : {};
    const ur = String(u?.role || '').toUpperCase();
    return ur === 'SUPER_ADMIN' || ur === 'SUPERADMIN';
  } catch {
    return false;
  }
}

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  const [checked, setChecked] = React.useState(false);

  React.useEffect(() => {
    setChecked(true);
  }, []);

  if (!checked) return null;
  if (isSuperAdminSession()) {
    return <Navigate to="/superadmin/command-center/executive-dashboard" replace />;
  }
  return isAuthenticated() ? children : <Navigate to="/login" replace />;
}

function SuperAdminProtectedRoute({ children }) {
  const [checked, setChecked] = React.useState(false);
  const [allowed, setAllowed] = React.useState(false);
  const [isAdminUser, setIsAdminUser] = React.useState(false);

  React.useEffect(() => {
    const saToken = localStorage.getItem('superadmin_token');
    let saRole = '';
    try {
      const saRaw = localStorage.getItem('superadmin');
      saRole = String((saRaw ? JSON.parse(saRaw) : {})?.role || '').toUpperCase();
    } catch {
      saRole = '';
    }
    const validSuperAdmin = Boolean(saToken) && (!saRole || saRole === 'SUPER_ADMIN' || saRole === 'SUPERADMIN');
    setAllowed(validSuperAdmin);
    setIsAdminUser(!validSuperAdmin && Boolean(localStorage.getItem('token')));
    setChecked(true);
  }, []);

  if (!checked) return null;
  if (allowed) return children;
  if (isAdminUser) return <Navigate to="/dashboard" replace />;
  return <Navigate to="/superadmin/login" replace />;
}

const getRouterBasePath = () => {
  if (process.env.NEXT_PUBLIC_BASE_PATH) return process.env.NEXT_PUBLIC_BASE_PATH;
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/AdminSart')) {
    return '/AdminSart';
  }
  return '';
};

function renderAdminChildRoutes(fallbackPath, portalRole = 'ADMIN') {
  return (
    <>
      {/* Reviews */}
      <Route path="reviews" element={<Reviews />} />
      <Route path="reviews/create" element={<ReviewCreate />} />

      {/* Other */}
      <Route path="users" element={<AllUsers />} />
      <Route path="orders" element={<UnifiedOrdersPage portalRole={portalRole} title="Orders" />} />
      <Route path="sales" element={<UnifiedOrdersPage portalRole={portalRole} title="Sales & Revenue" />} />
      <Route path="logo" element={<Logo />} />
      <Route path="logo/update" element={<LogoUpdate />} />
      <Route path="pincode" element={<Pincode />} />
      <Route path="coupons" element={<CouponCodes />} />
      <Route path="address" element={<Address />} />

      {/* New / Used Vehicle */}
      {(() => {
        const wrapSa = (el) =>
          portalRole === 'SUPER_ADMIN' ? (
            <SuperAdminDashboard initialTab="vehicles" customContent={el} />
          ) : (
            el
          );
        return (
          <>
            <Route path="New" element={wrapSa(<NewVehicleHub />)} />
            <Route path="New/category" element={wrapSa(<NewVehicleHub />)} />
            <Route path="New/category/create" element={wrapSa(<CategoryCreate />)} />
            <Route path="New/category/update" element={wrapSa(<CategoryUpdate />)} />
            <Route path="New/category/sub-category" element={wrapSa(<NewVehicleHub />)} />
            <Route path="New/category/sub-category/createsub-category" element={wrapSa(<SubCategoryCreate />)} />
            <Route path="New/sub-category/create" element={wrapSa(<SubCategoryCreate />)} />
            <Route path="New/sub-category/update" element={wrapSa(<SubCategoryUpdate />)} />
            <Route path="New/category/sub-category/edit" element={wrapSa(<SubCategoryUpdate />)} />
            <Route path="New/category/sub-category/products" element={wrapSa(<NewVehicleHub />)} />
            <Route path="New/category/sub-category/products/createproduct" element={wrapSa(<ProductCreateMaroon />)} />
            <Route path="New/category/sub-category/products/createproducts" element={wrapSa(<ProductCreateMaroon />)} />
            <Route path="New/category/sub-category/products/edit" element={wrapSa(<ProductCreateMaroon />)} />
            <Route path="New/category/sub-category/products/view" element={wrapSa(<ProductCreateMaroon />)} />
            <Route path="New/products/create" element={wrapSa(<ProductCreateMaroon />)} />
            <Route path="New/products/update" element={wrapSa(<ProductUpdate />)} />
          </>
        );
      })()}
      <Route path="New/Reviews" element={<NewVehicleHub />} />
      <Route path="New/Orders" element={<NewVehicleHub />} />

      {/* SART Mobility & Services */}
      <Route path="ride" element={<RideCaptainsPage />} />
      <Route path="carriers" element={<Carriers />} />
      <Route
        path="rentals"
        element={
          <BusinessServiceList
            title="Rental Business Persons"
            subtitle="Click a business person's name to view the rental vehicles they added."
            itemLabel="Vehicle"
            itemLabelPlural="Vehicles"
            fetchItems={getRentals}
            extractList={(data) =>
              Array.isArray(data?.data)
                ? data.data
                : Array.isArray(data?.vehicles)
                ? data.vehicles
                : Array.isArray(data)
                ? data
                : []
            }
            deleteItem={deleteRental}
          />
        }
      />
      <Route
        path="driver"
        element={
          <BusinessServiceList
            title="Driver Business Persons"
            subtitle="Click a business person's name to view the drivers they added."
            itemLabel="Driver"
            itemLabelPlural="Drivers"
            fetchItems={getDrivers}
            extractList={(data) =>
              Array.isArray(data?.drivers)
                ? data.drivers
                : Array.isArray(data)
                ? data
                : []
            }
            deleteItem={deleteDriver}
          />
        }
      />
      <Route
        path="parking"
        element={
          <BusinessServiceList
            title="Parking Business Persons"
            subtitle="Click a business person's name to view the parking spaces they added."
            itemLabel="Parking"
            itemLabelPlural="Parkings"
            fetchItems={getParkingSpaces}
            extractList={(data) =>
              Array.isArray(data?.data)
                ? data.data
                : Array.isArray(data?.spots)
                ? data.spots
                : Array.isArray(data?.parking)
                ? data.parking
                : Array.isArray(data)
                ? data
                : []
            }
            deleteItem={deleteParkingSpace}
          />
        }
      />
      <Route path="communities" element={<Dashboard />} />
      <Route path="rbac" element={<RbacRolesConsole />} />
      <Route path="user-person-details" element={<AllUsers />} />
      <Route path="bus-passes" element={<BusPassesManager isSuperAdmin={portalRole === 'SUPER_ADMIN'} />} />
      <Route path="local-buses" element={<BusPassesManager isSuperAdmin={portalRole === 'SUPER_ADMIN'} initialTab="localBuses" />} />
      <Route path="ride-pass" element={<RidePassManager isSuperAdmin={portalRole === 'SUPER_ADMIN'} />} />
      <Route path="metro" element={<MetroManager isSuperAdmin={portalRole === 'SUPER_ADMIN'} />} />
      <Route path="fastag" element={<FastTagManager isSuperAdmin={portalRole === 'SUPER_ADMIN'} />} />
      <Route path="tatkal-monitor" element={<TatkalMonitor isSuperAdmin={portalRole === 'SUPER_ADMIN'} />} />
      <Route path="used-vehicles" element={<UsedVehiclesManager isSuperAdmin={portalRole === 'SUPER_ADMIN'} />} />
      <Route path="business-person-details" element={<BusinessPersons />} />
      <Route path="spare-parts" element={<SparePartsHub />} />
      <Route path="spare-parts/categories" element={<SparePartsHub />} />
      <Route path="spare-parts/categories/CreateCategory" element={<CategoryCreate />} />
      <Route path="spare-parts/subcategories" element={<SparePartsHub />} />
      <Route path="spare-parts/subcategories/CreateSubCategory" element={<SubCategoryCreate />} />
      <Route path="spare-parts/products" element={<SparePartsHub />} />
      <Route path="spare-parts/products/CreateProduct" element={<SparePartCreate />} />
      <Route path="spare-parts/reviews" element={<SparePartsHub />} />
      <Route path="spare-parts/orders" element={<SparePartsHub />} />
      <Route path="mechanic-service" element={<Dashboard />} />
      <Route path="emergency-sos" element={<Dashboard />} />
      <Route path="compare-vehicles" element={<Dashboard />} />
      <Route path="ev-fuel-stations" element={<Dashboard />} />
      <Route path="*" element={<Navigate to={fallbackPath} replace />} />
    </>
  );
}

function TitleUpdater() {
  const location = useLocation();
  useEffect(() => {
    const path = `${window.location.pathname} ${location.pathname}`.toLowerCase();
    document.title = path.includes('/superadmin') ? 'SART Super Admin' : 'SART Admin';
  }, [location.pathname]);
  return null;
}

function App() {
  const routerBasePath = getRouterBasePath();
  return (
    <AuthProvider>
      <BrowserRouter
        basename={routerBasePath}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <TitleUpdater />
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
            <Route index element={<Dashboard />} />
            {renderAdminChildRoutes('/dashboard', 'ADMIN')}
          </Route>

          <Route path="/superadmin/login" element={<SuperAdminLogin />} />
          <Route path="/superadmin/register" element={<SuperAdminRegister />} />
          <Route path="/superadmin/forgot-password" element={<SuperAdminForgotPassword />} />
          <Route path="/SuperAdmin" element={<Navigate to="/superadmin/dashboard" replace />} />
          <Route path="/superadmin" element={
            <SuperAdminProtectedRoute>
              <Layout isSuperAdmin />
            </SuperAdminProtectedRoute>
          }>
            <Route index element={<Navigate to="/superadmin/command-center/executive-dashboard" replace />} />
            <Route path="dashboard">
              <Route index element={<SuperAdminDashboard key="overview" />} />
              <Route path="admins" element={<SuperAdminDashboard key="admins" initialTab="admins" />} />
              {renderAdminChildRoutes('/superadmin/dashboard', 'SUPER_ADMIN')}
            </Route>
            <Route path=":mainId/:subId/*" element={<SuperAdminDashboard />} />
            <Route path="admins" element={<SuperAdminDashboard key="admins-direct" initialTab="admins" />} />
            <Route path="audit" element={<RbacRolesConsole />} />
            <Route path="roles" element={<RbacRolesConsole />} />
            <Route path="captains" element={<RideCaptainsPage />} />
            <Route path="users" element={<AllUsers />} />
            <Route path="partners" element={<BusinessPersons />} />
            <Route path="kyc" element={<BusinessPersons />} />
            <Route path="driver-hire" element={<Dashboard />} />
            <Route path="vehicles" element={<NewVehicleHub />} />
            <Route path="used-vehicles" element={<UsedVehiclesManager isSuperAdmin />} />
            <Route path="passes" element={<BusPassesManager isSuperAdmin />} />
            <Route path="pass-discounts" element={<RidePassManager isSuperAdmin />} />
            <Route path="notifications" element={<RbacRolesConsole />} />
            <Route path="auto-services" element={<SparePartsHub />} />
            <Route path="rides" element={<Dashboard />} />
            <Route path="metro-ops" element={<MetroManager isSuperAdmin />} />
            <Route path="bookings" element={<UnifiedOrdersPage />} />
            <Route path="carrier" element={<Carriers />} />
            <Route path="fleet-parking" element={<Dashboard />} />
            <Route path="support" element={<SuperAdminDashboard key="support" />} />
            <Route path="payouts" element={<RbacRolesConsole />} />
            <Route path="subscriptions" element={<BusinessPersons />} />
            <Route path="integrations" element={<SuperAdminDashboard key="integrations" />} />
            <Route path="environments" element={<SuperAdminDashboard key="environments" />} />
            <Route path="analytics" element={<SuperAdminDashboard key="analytics" />} />
            <Route path="security" element={<RbacRolesConsole />} />
          </Route>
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
