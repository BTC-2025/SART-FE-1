import React, { useMemo } from "react";

/**
 * Shared "Vehicle Type -> Brand -> Model" selector used by every product wizard.
 *
 * Data model (see Category / SubCategory admin pages):
 *   - Category    = one vehicle TYPE + one BRAND   (category.name = type, category.brandName = brand)
 *   - SubCategory = one vehicle MODEL of a brand   (subCategory.categoryId -> category._id)
 *
 * So:   type   -> every category whose `name` equals the chosen type
 *       brand  -> one of those categories
 *       model  -> every sub-category whose categoryId is the chosen brand's _id
 *
 * It renders three fields (as a fragment, so the parent decides the grid) and
 * reports changes as a "patch" object: onChange({ vehicleType, categoryId, ... }).
 */

const norm = (s) => String(s || "").trim().toLowerCase();

export const getCategoryType = (c) => String(c?.name || c?.vehicleType || c?.type || "").trim();
export const getCategoryBrand = (c) => String(c?.brandName || c?.brand || c?.slug || c?.name || "").trim();
export const getSubCategoryCategoryId = (s) =>
  String(s?.categoryId?._id || s?.categoryId || s?.category?._id || s?.category || "");

/** Unique vehicle types, in the order the admin created them. */
export function getVehicleTypes(categories) {
  const seen = new Set();
  const out = [];
  (Array.isArray(categories) ? categories : []).forEach((c) => {
    const t = getCategoryType(c);
    if (t && !seen.has(norm(t))) {
      seen.add(norm(t));
      out.push(t);
    }
  });
  return out;
}

export default function VehicleSelector({
  categories = [],
  subCategories = [],
  value = {},
  onChange,
  required = true,
  fieldClassName = "",
  labelClassName = "pcm-label",
  selectClassName = "kanchira-input",
}) {
  const types = useMemo(() => getVehicleTypes(categories), [categories]);

  // The saved type might be spelled differently from the category's (e.g. "bus" vs "Buses");
  // resolve it to the real category type so the <select> shows it as selected.
  const selectedType = useMemo(() => {
    const v = norm(value.vehicleType);
    return types.find((t) => norm(t) === v) || "";
  }, [types, value.vehicleType]);

  const brands = useMemo(
    () =>
      selectedType
        ? (Array.isArray(categories) ? categories : []).filter((c) => norm(getCategoryType(c)) === norm(selectedType))
        : [],
    [categories, selectedType]
  );

  const models = useMemo(
    () =>
      value.categoryId
        ? (Array.isArray(subCategories) ? subCategories : []).filter(
            (s) => getSubCategoryCategoryId(s) === String(value.categoryId)
          )
        : [],
    [subCategories, value.categoryId]
  );

  const star = required ? " *" : "";

  const handleType = (e) => {
    const vehicleType = e.target.value;
    onChange({ vehicleType, categoryId: "", brandName: "", subCategoryId: "", brandModel: "" });
  };

  const handleBrand = (e) => {
    const id = e.target.value;
    const cat = brands.find((c) => String(c._id) === id);
    onChange({
      categoryId: id,
      brandName: cat ? getCategoryBrand(cat) : "",
      subCategoryId: "",
      brandModel: "",
    });
  };

  const handleModel = (e) => {
    const id = e.target.value;
    const sub = models.find((s) => String(s._id) === id);
    const model = sub ? String(sub.name || "").trim() : "";
    const patch = { subCategoryId: id, brandModel: model };
    // Suggest a product name once, but never overwrite one the admin already typed.
    if (model && !String(value.name || "").trim()) {
      patch.name = `${value.brandName || ""} ${model}`.trim();
    }
    onChange(patch);
  };

  return (
    <>
      <div className={fieldClassName}>
        <label className={labelClassName}>Vehicle Type{star}</label>
        <select className={selectClassName} value={selectedType} onChange={handleType} required={required}>
          <option value="">{types.length ? "Select Vehicle Type" : "No vehicle types added yet"}</option>
          {types.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      <div className={fieldClassName}>
        <label className={labelClassName}>Vehicle Brand{star}</label>
        <select
          className={selectClassName}
          value={value.categoryId || ""}
          onChange={handleBrand}
          disabled={!selectedType}
          required={required}
        >
          <option value="">
            {!selectedType
              ? "Select Vehicle Type first"
              : brands.length
              ? "Select Vehicle Brand"
              : "No brands added for this type"}
          </option>
          {brands.map((c) => (
            <option key={c._id} value={c._id}>
              {getCategoryBrand(c)}
            </option>
          ))}
        </select>
      </div>

      <div className={fieldClassName}>
        <label className={labelClassName}>Vehicle Model{star}</label>
        <select
          className={selectClassName}
          value={value.subCategoryId || ""}
          onChange={handleModel}
          disabled={!value.categoryId}
          required={required}
        >
          <option value="">
            {!value.categoryId
              ? "Select Vehicle Brand first"
              : models.length
              ? "Select Vehicle Model"
              : "No models added for this brand"}
          </option>
          {models.map((s) => (
            <option key={s._id} value={s._id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}
