import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { CategoryList } from './Category/index';
import { SubCategoryList } from './SubCategory/index';
import { ProductList } from './Product/index';
import { Reviews, Orders } from './OtherPages';

const TABS = [
  { key: 'category', label: 'Category', icon: 'fa-th-large', path: '/dashboard/New/category' },
  { key: 'sub-category', label: 'Sub-Category', icon: 'fa-indent', path: '/dashboard/New/category/sub-category' },
  { key: 'products', label: 'Products', icon: 'fa-cube', path: '/dashboard/New/category/sub-category/products' },
  { key: 'reviews', label: 'Reviews', icon: 'fa-star-half-o', path: '/dashboard/New/Reviews' },
  { key: 'orders', label: 'Orders', icon: 'fa-shopping-cart', path: '/dashboard/New/Orders' },
];

export default function NewVehicleHub() {
  const navigate = useNavigate();
  const location = useLocation();

  const currentPath = location.pathname;
  const activeTab =
    TABS.find((t) => t.path === currentPath)?.key || 'category';

  return (
    <div className="w-full">
      {/* Glassmorphic Segmented Capsule Tab Bar */}
      <div className="sart-glass-capsule mb-4">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => navigate(tab.path)}
              className={`sart-glass-tab ${isActive ? 'active' : ''}`}
            >
              <i className={`fa ${tab.icon}`} style={{ fontSize: '13px' }} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      <div>
        {activeTab === 'category' && <CategoryList />}
        {activeTab === 'sub-category' && <SubCategoryList />}
        {activeTab === 'products' && <ProductList />}
        {activeTab === 'reviews' && <Reviews />}
        {activeTab === 'orders' && <Orders />}
      </div>
    </div>
  );
}
