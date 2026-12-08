"use client";

import React, { useState } from "react";
import {
  MapPin,
  ChevronDown,
  Search,
  Heart,
  ShoppingBag,
  User,
  SlidersHorizontal,
} from "lucide-react";
import "./Navbar.css";

const NAV_TABS = ["Home", "Store", "Tracks"] as const;
type NavTab = (typeof NAV_TABS)[number];

export function Navbar() {
  const [activeTab, setActiveTab] = useState<NavTab>("Store");

  return (
    <header className="sart-navbar">
      <div className="sart-navbar-inner">
        {/* Left: Brand & Location */}
        <div className="sart-navbar-left">
          <div className="sart-brand-pill">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3v3" />
              <path d="M5 20L12 6l7 14" />
              <path d="M7.5 15h9" />
            </svg>
            <span className="sart-brand-text">SART</span>
            <span className="sart-universal-badge">UNIVERSAL</span>
          </div>

          <button type="button" className="sart-location-btn">
            <MapPin size={16} />
            <span>Vellore</span>
            <ChevronDown size={16} color="#4b5563" />
          </button>
        </div>

        {/* Center: Primary Navigation Tabs */}
        <nav aria-label="Primary Navigation" className="sart-navbar-tabs">
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`sart-nav-tab ${isActive ? "active" : ""}`}
              >
                {tab}
              </button>
            );
          })}
        </nav>

        {/* Right: Actions & Profile */}
        <div className="sart-navbar-right">
          <button type="button" aria-label="Search" className="sart-icon-btn">
            <Search size={16} />
          </button>

          <button type="button" aria-label="Wishlist" className="sart-icon-btn">
            <Heart size={16} fill="#ffffff" />
            <span className="sart-wishlist-badge">1</span>
          </button>

          <button type="button" aria-label="Cart" className="sart-icon-btn">
            <ShoppingBag size={16} />
          </button>

          <button type="button" className="sart-profile-btn">
            <span className="sart-profile-avatar">
              <User size={14} />
            </span>
            <span className="sart-profile-name">sai</span>
            <ChevronDown size={16} color="#4b5563" />
          </button>

          <div className="sart-divider" />

          <button
            type="button"
            aria-label="Controls"
            className="sart-controls-btn"
          >
            <SlidersHorizontal size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}
