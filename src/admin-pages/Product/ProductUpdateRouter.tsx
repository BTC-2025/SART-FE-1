import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { getCategories } from "../../services/api";
import { Spinner } from "../../components/UI";
import { ProductUpdate } from "./index";
import TruckProductForm, { TRUCK_RE } from "./TruckProductForm";

const idOf = (v: any): string => (v && typeof v === "object" ? v._id : v) || "";
const typeName = (c: any): string => String(c?.vehicleType || c?.type || c?.categoryType || c?.name || "");

/**
 * /dashboard/New/products/update
 *  - Trucks / Lorries  -> new 6-stage TruckProductForm
 *  - everything else (Buses, ...) -> the existing ProductUpdate form, unchanged
 */
export default function ProductUpdateRouter() {
    const item = (useLocation().state as { item?: any } | null)?.item;
    const [cats, setCats] = useState<any[] | null>(null); // null = loading

    const decidedWithoutLookup = !item || item.truckSpecs || TRUCK_RE.test(item.vehicleType || "");

    useEffect(() => {
        if (decidedWithoutLookup) return;
        getCategories()
            .then((res: any) => setCats(Array.isArray(res.data) ? res.data : res.data?.categories || []))
            .catch(() => setCats([]));
    }, [decidedWithoutLookup]);

    if (!item) return <ProductUpdate />; // shows its own "No product data found"
    if (item.truckSpecs || TRUCK_RE.test(item.vehicleType || "")) return <TruckProductForm item={item} />;
    if (cats === null) return <Spinner />;

    const own = cats.find((c: any) => c._id === idOf(item.categoryId));
    return TRUCK_RE.test(typeName(own)) ? <TruckProductForm item={item} /> : <ProductUpdate />;
}