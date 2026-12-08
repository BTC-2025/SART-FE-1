import React, { useRef, useState } from "react";

export const PRODUCTS_PATH = "/dashboard/New/category/sub-category/products";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_PDF_BYTES = 10 * 1024 * 1024;
export const YNO = ["Yes", "No", "Optional"];

export type FieldType = "text" | "number" | "select" | "combo" | "multi" | "toggle" | "power";

export interface FieldDef {
  k: string;
  label: string;
  t: FieldType;
  options?: string[];
  ph?: string;
  optional?: boolean;
  wide?: boolean;
  kind?: "bike" | "scooter" | "both";
  only?: "bike" | "scooter" | "both";
}

export interface GroupDef {
  title: string;
  when?: (s: Specs) => boolean;
  fields: FieldDef[];
}

export type Specs = Record<string, any>;
export type AnyObj = Record<string, any>;

export interface GalleryItem {
  url: string;
  angle: string;
}

export interface ColorRow {
  name: string;
  hex: string;
}

export type ListingStatus = "Active" | "Draft" | "Inactive";

export const idOf = (v: any): string => (v && typeof v === "object" ? v._id : v) || "";
export const catTypeName = (c: AnyObj | undefined): string =>
  String(c?.vehicleType || c?.type || c?.categoryType || c?.name || "").trim();
export const extractCats = (res: AnyObj): AnyObj[] =>
  Array.isArray(res?.data) ? res.data : res?.data?.categories || [];
export const extractSubCats = (res: AnyObj): AnyObj[] =>
  Array.isArray(res?.data?.SubCategories)
    ? res.data.SubCategories
    : Array.isArray(res?.data?.subCategories)
    ? res.data.subCategories
    : Array.isArray(res?.data)
    ? res.data
    : [];

export const slugify = (s: unknown): string =>
  String(s || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const UploadIcon = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 16V4" />
    <path d="M7 9l5-5 5 5" />
    <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
  </svg>
);

export function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="pcm-card">
      <div className="pcm-card-head">
        <h3 className="pcm-card-title">{title}</h3>
      </div>
      {children}
    </section>
  );
}

interface DropZoneProps {
  label: string;
  required?: boolean;
  error?: boolean;
  accept: string;
  hintText: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  children?: React.ReactNode;
}

export function DropZone({ label, required, error, accept, hintText, multiple, onFiles, children }: DropZoneProps) {
  const [over, setOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className={`pcm-field ${error ? "has-error" : ""}`}>
      <label className="pcm-label">
        {label}
        {required && <span className="pcm-req">*</span>}
      </label>
      <div
        className={`pcm-drop ${over ? "is-over" : ""}`}
        role="button"
        tabIndex={0}
        onClick={() => fileRef.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          onFiles(Array.from(e.dataTransfer.files || []));
        }}
      >
        <UploadIcon />
        <span>Click or Drag files to upload</span>
        <small>{hintText}</small>
        <input
          ref={fileRef}
          type="file"
          accept={accept}
          multiple={multiple}
          hidden
          onChange={(e) => {
            onFiles(Array.from(e.target.files || []));
            e.target.value = "";
          }}
        />
      </div>
      {children}
      {error && <span className="pcm-error-text">{label} is required</span>}
    </div>
  );
}

interface SegmentedProps {
  value: string;
  options: string[];
  onChange: (v: string) => void;
  label: string;
  allowClear?: boolean;
}

export function Segmented({ value, options, onChange, label, allowClear }: SegmentedProps) {
  return (
    <div className="tpf-seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={value === o}
          className={`tpf-seg-btn ${value === o ? "is-on" : ""}`}
          onClick={() => onChange(allowClear && value === o ? "" : o)}
        >
          {o}
        </button>
      ))}
    </div>
  );
}
