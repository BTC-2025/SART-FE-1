import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { CategoryList } from "./Category/index";
import { SubCategoryList } from "./SubCategory/index";
import SparePartsList from "./Product/SparePartsList";
import { Reviews, Orders } from "./OtherPages";

const TABS = [
  { key: "category", label: "Category", icon: "fa-th-large", path: "/dashboard/spare-parts/categories" },
  { key: "sub-category", label: "Sub-Category", icon: "fa-indent", path: "/dashboard/spare-parts/subcategories" },
  { key: "products", label: "Products", icon: "fa-cube", path: "/dashboard/spare-parts/products" },
  { key: "reviews", label: "Reviews", icon: "fa-star-half-o", path: "/dashboard/spare-parts/reviews" },
  { key: "orders", label: "Orders", icon: "fa-shopping-cart", path: "/dashboard/spare-parts/orders" },
];

export default function SparePartsHub() {
  const navigate = useNavigate();
  const location = useLocation();

  const currentPath = location.pathname;
  const activeTab =
    TABS.find((t) => t.path === currentPath)?.key || "category";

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

      {/* Active Tab Content (starts on Category) */}
      <div>
        {activeTab === "category" && <CategoryList />}
        {activeTab === "sub-category" && <SubCategoryList />}
        {activeTab === "products" && <SparePartsList />}
        {activeTab === "reviews" && <Reviews />}
        {activeTab === "orders" && <Orders />}
      </div>
    </div>
  );
}
