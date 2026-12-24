"use client";

import React, { useState, useRef } from "react";
import { Plus, Search, Power, ChevronDown, X, Pencil, Trash2, Settings } from "lucide-react";
import "./CategoryGroups.css";

interface CategoryItem {
  id: number;
  title: string;
  description: string;
  subCategories: number;
  products: number;
  date: string;
  iconBg: string;
  iconColor: string;
  iconLabel: string;
  imageUrl?: string;
}

const VEHICLE_TYPES = [
  "Bike",
  "Car",
  "Bus",
  "Truck",
  "Auto",
  "JCB",
  "Tractors",
  "Farming Vehicles",
] as const;

const INITIAL_CATEGORIES: CategoryItem[] = [];

export function CategoryGroups() {
  const [searchQuery, setSearchQuery] = useState("");
  const [categories, setCategories] =
    useState<CategoryItem[]>(INITIAL_CATEGORIES);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [vehicleType, setVehicleType] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [brandName, setBrandName] = useState("");
  const [brandImage, setBrandImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = categories.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const resetModal = () => {
    setVehicleType("");
    setIsDropdownOpen(false);
    setBrandName("");
    setBrandImage(null);
    setIsModalOpen(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setBrandImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicleType.trim() || !brandName.trim()) return;

    const newItem: CategoryItem = {
      id: categories.length + 1,
      title: brandName.trim(),
      description: vehicleType,
      subCategories: 0,
      products: 0,
      date: new Date().toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      iconBg: "#e0f2fe",
      iconColor: "#0369a1",
      iconLabel: "🚗",
      imageUrl: brandImage || undefined,
    };

    setCategories((prev) => [...prev, newItem]);
    resetModal();
  };

  return (
    <section className="cg-wrapper">
      {/* Header */}
      <div className="cg-header-card">
        <div>
          <h1 className="cg-title">Category Groups</h1>
          <p className="cg-subtitle">Manage vehicle category groups</p>
        </div>

        <div className="cg-header-actions">
          <span className="cg-pill-active">{categories.length} Active</span>
          <span className="cg-pill-inactive">0 Inactive</span>
          <button
            type="button"
            className="cg-add-btn"
            onClick={() => setIsModalOpen(true)}
          >
            <Plus size={16} />
            <span>Add Category</span>
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="cg-content">
        <div className="cg-search-box">
          <Search size={16} className="cg-search-icon" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search categories..."
            className="cg-search-input"
          />
        </div>

        <div className="cg-section-header">
          <div className="cg-power-icon">
            <Power size={18} />
          </div>
          <div>
            <div className="cg-section-title-row">
              <h2 className="cg-section-title">Active</h2>
              <span className="cg-count-badge">{filtered.length}</span>
            </div>
            <p className="cg-section-subtitle">
              Visible on store — click Off to deactivate
            </p>
          </div>
        </div>

        <div className="cg-grid">
          {filtered.map((item) => (
            <div key={item.id} className="cg-card">
              <span className="cg-card-index">#{item.id}</span>

              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="cg-card-img"
                />
              ) : (
                <div
                  className="cg-card-icon-box"
                  style={{
                    backgroundColor: item.iconBg,
                    color: item.iconColor,
                  }}
                >
                  {item.iconLabel}
                </div>
              )}

              <div>
                <h3 className="cg-card-title cg-card-center">{item.title}</h3>
                <p className="cg-card-desc cg-card-center">{item.description}</p>
              </div>

              <button type="button" className="cg-subcat-btn">
                <ChevronDown size={14} />
                <span>{item.subCategories} sub-categories</span>
              </button>

              <div className="cg-card-footer">
                <span>{item.products} products</span>
                <span>{item.date}</span>
              </div>

              <div className="cg-card-actions">
                <button
                  type="button"
                  className="cg-card-action-btn"
                  aria-label="Edit category"
                >
                  <Pencil size={16} />
                </button>
                <button
                  type="button"
                  className="cg-card-action-btn"
                  aria-label="Delete category"
                  onClick={() =>
                    setCategories((prev) => prev.filter((c) => c.id !== item.id))
                  }
                >
                  <Trash2 size={16} />
                </button>

              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Category Modal */}
      {isModalOpen && (
        <div className="cg-modal-backdrop" onClick={resetModal}>
          <div className="cg-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cg-modal-header">
              <h2 className="cg-modal-title">Add Category</h2>
              <button
                type="button"
                className="cg-modal-close"
                onClick={resetModal}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddCategory}>
              {/* Vehicle Type Dropdown Input */}
              <div className="cg-field">
                <label className="cg-label">Vehicle Type</label>
                <div className="cg-input-wrap">
                  <input
                    type="text"
                    readOnly
                    value={vehicleType}
                    placeholder="Select vehicle type"
                    onClick={() => setIsDropdownOpen((o) => !o)}
                    className="cg-input cg-input-select"
                  />
                  <ChevronDown size={16} className="cg-input-chevron" />
                </div>

                {isDropdownOpen && (
                  <div className="cg-dropdown">
                    {VEHICLE_TYPES.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          setVehicleType(type);
                          setIsDropdownOpen(false);
                        }}
                        className={`cg-dropdown-item ${vehicleType === type ? "selected" : ""
                          }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Brand Name Input */}
              <div className="cg-field">
                <label className="cg-label">Brand Name</label>
                <input
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="Enter brand name"
                  className="cg-input"
                />
              </div>

              {/* Brand Image Upload */}
              <div className="cg-field">
                <label className="cg-label">Brand Image</label>
                <div className="cg-upload-row">
                  {brandImage && (
                    <div className="cg-upload-preview-card">
                      <img
                        src={brandImage}
                        alt="Brand preview"
                        className="cg-upload-preview-img"
                      />
                      <button
                        type="button"
                        className="cg-remove-img-btn"
                        onClick={() => setBrandImage(null)}
                        aria-label="Remove image"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    className="cg-upload-box"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <span className="cg-upload-circle">
                      <Plus size={20} />
                    </span>
                    <span className="cg-upload-text">
                      Add {vehicleType ? vehicleType.toLowerCase() : "image"}
                    </span>
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    hidden
                  />
                </div>
              </div>

              <div className="cg-modal-actions">
                <button
                  type="button"
                  className="cg-cancel-btn"
                  onClick={resetModal}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="cg-submit-btn"
                  disabled={!vehicleType || !brandName.trim()}
                >
                  Add Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
