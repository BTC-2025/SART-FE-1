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
      {/* 40px Full-Width Horizontal Tab Bar */}
      <div
        className="flex items-center w-full bg-white border border-gray-200 rounded mb-3 overflow-x-auto"
        style={{ height: "40px" }}
      >
        {TABS.map((tab, idx) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => navigate(tab.path)}
              className={`flex-1 flex items-center justify-center gap-2 px-3 h-full text-sm font-medium whitespace-nowrap cursor-pointer border-0 transition-colors ${
                isActive
                  ? "bg-gray-100 text-gray-900 font-semibold"
                  : "bg-white text-gray-700 hover:bg-gray-50"
              }`}
              style={{
                borderRight: idx < TABS.length - 1 ? "1px solid #e5e7eb" : "none",
              }}
            >
              <span
                className="flex items-center justify-center rounded text-white flex-shrink-0"
                style={{
                  width: "22px",
                  height: "22px",
                  backgroundColor: "#131b63",
                  fontSize: "11px",
                }}
              >
                <i className={`fa ${tab.icon}`} />
              </span>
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
