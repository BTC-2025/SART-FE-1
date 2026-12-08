"use client";

import React from "react";
import {
  Briefcase,
  ChevronDown,
  Headphones,
  Settings,
} from "lucide-react";
import Link from "next/link";
import "./SubNavbar.css";

export function SubNavbar() {
  return (
    <div className="sart-subnav">
      <div className="sart-subnav-inner">
        {/* Left: Quick Categories & Shortcut */}
        <div className="sart-subnav-group">
          <Link href="/buyVehicals" className="sart-buy-sell-link">
            Buy &amp; Sell Vehicles
          </Link>
        </div>

        {/* Right: Utility Links */}
        <div className="sart-subnav-group">
          <button type="button" className="sart-subnav-link">
            <Briefcase size={16} />
            <span>My Serve</span>
            <ChevronDown size={16} color="#6b7280" />
          </button>

          <button type="button" className="sart-subnav-link">
            <Headphones size={16} />
            <span>Help &amp; Support</span>
          </button>

          <button type="button" className="sart-subnav-link">
            <Settings size={16} />
            <span>Settings</span>
          </button>
        </div>
      </div>
    </div>
  );
}
