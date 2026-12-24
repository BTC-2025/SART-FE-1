import React, { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
    getCategories,
    getSubCategories,
    updateProduct,
    uploadImage,
} from "../../services/api";
import "./ProductCreateMaroon.css"; // shared pcm-* look (same theme as Create Product)
import "./TruckProductForm.css";

/* ------------------------------------------------------------------ */
/* Config — Trucks / Lorries only                                      */
/* ------------------------------------------------------------------ */
export const TRUCK_RE = /truck|lorr/i;

const PRODUCTS_PATH = "/dashboard/New/category/sub-category/products";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_PDF_BYTES = 10 * 1024 * 1024;

const STEPS = [
    { id: 1, label: "1. Vehicle Type & Brand" },
    { id: 2, label: "2. Key Specs" },
    { id: 3, label: "3. Engine & Transmission" },
    { id: 4, label: "4. Cabin & Seating" },
    { id: 5, label: "5. Performance & Safety" },
    { id: 6, label: "6. Media & Publish" },
];

type FieldType = "text" | "number" | "select" | "combo" | "multi" | "toggle" | "power";
interface FieldDef {
    k: string;
    label: string;
    t: FieldType;
    options?: string[];
    ph?: string;
    optional?: boolean;
    wide?: boolean;
}
interface GroupDef {
    title: string;
    when?: (s: Specs) => boolean;
    fields: FieldDef[];
}
type Specs = Record<string, any>;
type AnyObj = Record<string, any>;
interface GalleryItem {
    url: string;
    angle: string;
}
interface ColorRow {
    name: string;
    hex: string;
}
type ListingStatus = "Active" | "Draft" | "Inactive";

const YNO = ["Yes", "No", "Optional"];

/*
 * Field types
 *  text | number | select | combo (dropdown + free text) | multi (chips)
 *  toggle (Yes/No switch) | tri (Yes / No / Optional) | power (value + hp/kW)
 */
const STAGE_2: GroupDef[] = [
    {
        title: "Classification",
        fields: [
            { k: "productType", label: "Product Type / Category", t: "select", options: ["L5N (High Speed Goods Carrier)", "N1 (LCV < 3.5T)", "N2 (ICV 3.5T–12T)", "N3 (HCV > 12T)", "Tractor Trailer"] },
            { k: "carrierType", label: "Carrier Type", t: "select", options: ["Goods Carrier", "Tractor Trailer", "Tipper / Dumper", "Tanker", "Container"] },
            { k: "chassisType", label: "Chassis Type", t: "select", options: ["Chassis with Cabin", "Cowl & Chassis", "Fully Built"] },
            { k: "chassisVariantCode", label: "Chassis Variant Code", t: "text", ph: "e.g. 3320/CAB (Diesel)", optional: true },
            { k: "bodyOption", label: "Body Option", t: "multi", options: ["Box body", "Deck Body", "Flatbed", "Container", "Tipper", "Customizable body"], wide: true },
        ],
    },
    {
        title: "Weight & Load",
        fields: [
            { k: "gvw", label: "GVW / GCW (kg)", t: "number", ph: "e.g. 10350 / 55000" },
            { k: "payload", label: "Payload Capacity (kg)", t: "number", ph: "e.g. 40000", optional: true },
            { k: "kerbWeight", label: "Kerb Weight (kg)", t: "number", ph: "e.g. 15000", optional: true },
        ],
    },
    {
        title: "Dimensions",
        fields: [
            { k: "wheelbase", label: "Wheelbase (mm)", t: "text", ph: "e.g. 3320 or 3450 – 4000" },
            { k: "length", label: "Overall Length (mm)", t: "number", ph: "e.g. 5653 / 7255" },
            { k: "width", label: "Overall Width (mm)", t: "number", ph: "e.g. 2565 / 2280" },
            { k: "height", label: "Overall Height (mm)", t: "number", ph: "e.g. 3020 / 2990" },
            { k: "groundClearance", label: "Ground Clearance (mm)", t: "number", ph: "e.g. 295 / 220" },
        ],
    },
    {
        title: "Cargo Deck",
        // hidden for tractor heads (no loading deck)
        when: (s: Specs) => s.carrierType !== "Tractor Trailer" && s.productType !== "Tractor Trailer",
        fields: [
            { k: "cargoSize", label: "Cargo Size / Deck Length", t: "text", ph: "e.g. 17.5 ft" },
            { k: "loadingLength", label: "Loading Length (mm)", t: "number", ph: "e.g. 5334" },
            { k: "loadingWidth", label: "Loading Width (mm)", t: "number", ph: "e.g. 2135" },
            { k: "loadingHeight", label: "Loading Height (mm)", t: "number", ph: "e.g. 2990" },
        ],
    },
    {
        title: "Tyres",
        fields: [
            { k: "tyreCount", label: "Number of Tyres", t: "select", options: ["4", "6", "10", "12", "14", "16", "18", "22"] },
            { k: "frontTyre", label: "Front Tyre Size", t: "text", ph: "e.g. 8.25 R 16 16PR / 295/90R20" },
            { k: "rearTyre", label: "Rear Tyre Size", t: "text", ph: "e.g. 8.25 R 16 16PR / 295/90R20" },
            { k: "tubelessTyres", label: "Tubeless Tyres", t: "select", options: YNO },
        ],
    },
];

const STAGE_3: GroupDef[] = [
    {
        title: "Engine",
        fields: [
            { k: "engineName", label: "Engine Name / Model", t: "text", ph: "e.g. Cummins ISBe 6.7L" },
            { k: "displacement", label: "Engine Displacement (cc)", t: "number", ph: "e.g. 6692 / 3500" },
            { k: "cylinders", label: "Engine Cylinders", t: "select", options: ["2", "3", "4", "6", "8"] },
            { k: "fuelType", label: "Fuel Type", t: "select", options: ["Diesel", "CNG", "LNG", "Electric (EV)", "Hydrogen"] },
            { k: "emissionNorms", label: "Emission Norms", t: "select", options: ["BS-VI", "BS-VI OBD2", "BS-IV", "Zero Emission"] },
            { k: "maxPower", label: "Max Power", t: "power", ph: "e.g. 300 hp or 91.5 kW" },
            { k: "maxTorque", label: "Max Torque (Nm)", t: "number", ph: "e.g. 1100 / 375" },
            { k: "fuelTankCapacity", label: "Fuel Tank Capacity (Ltr)", t: "number", ph: "e.g. 365 / 185" },
        ],
    },
    {
        title: "Transmission & Axles",
        fields: [
            { k: "transmissionType", label: "Transmission Type", t: "select", options: ["Manual", "AMT (Automated Manual)", "Automatic"] },
            { k: "gearBox", label: "Gear Box", t: "text", ph: "e.g. TATA G1150 8F + 1C + 1R" },
            { k: "clutch", label: "Clutch", t: "text", ph: "e.g. 430 mm Single Plate Dry Friction" },
            { k: "axleConfig", label: "Axle Configuration", t: "select", options: ["4x2", "4x4", "6x2", "6x4", "8x2", "8x4", "10x2"] },
            { k: "frontAxle", label: "Front Axle", t: "text", ph: "e.g. TATA 7T Reverse Elliot Type", optional: true },
            { k: "rearAxle", label: "Rear Axle", t: "text", ph: "e.g. Dana RA RAR:5.13" },
        ],
    },
];

const CABIN_FEATURES: [string, string][] = [
    ["featAC", "A/C"],
    ["featArmRest", "Arm-rest"],
    ["featDriverDisplay", "Driver Information Display"],
    ["featNavigation", "Navigation System"],
    ["featCruiseControl", "Cruise Control"],
    ["featTelematics", "Telematics"],
];

const STAGE_4: GroupDef[] = [
    {
        title: "Cabin Structure",
        fields: [
            { k: "cabinType", label: "Cabin Type", t: "select", options: ["Day Cabin", "Sleeper Cabin", "Day and Sleeper Cabin", "AC Cabin", "High-Roof Cabin"] },
            { k: "cabinVariant", label: "Cabin Variant / Width", t: "text", ph: "e.g. 2.05m Furio Cabin", optional: true },
            { k: "tiltableCabin", label: "Tiltable Cabin", t: "toggle" },
            { k: "chassisIncluded", label: "Chassis Included", t: "toggle" },
        ],
    },
    {
        title: "Seating & Steering",
        fields: [
            { k: "seatingCapacity", label: "Seating Capacity", t: "select", options: ["D+1", "D+2", "D+3"] },
            { k: "seatType", label: "Seat Type", t: "select", options: ["Standard", "Suspended / Air Seat", "Ergonomic Fabric"] },
            { k: "adjustableDriverSeat", label: "Adjustable Driver Seat", t: "toggle" },
            { k: "steeringType", label: "Steering Type", t: "select", options: ["Power Steering", "Manual Steering", "Hydraulic Power Assisted"] },
            { k: "tiltableSteering", label: "Tiltable Steering", t: "select", options: ["No", "Yes", "Tilt", "Tilt & Telescopic"] },
        ],
    },
];

const STAGE_5: GroupDef[] = [
    {
        title: "Mileage & Dynamics",
        fields: [
            { k: "mileageOverall", label: "Overall Mileage (kmpl)", t: "text", ph: "e.g. 2.25 - 3.25 / 6.5 - 7.5" },
            { k: "mileageCity", label: "Mileage — City (kmpl)", t: "text", ph: "e.g. 2.25 - 3", optional: true },
            { k: "mileageHighway", label: "Mileage — Highway (kmpl)", t: "text", ph: "e.g. 2.75 - 3.25", optional: true },
            { k: "gradeability", label: "Gradeability (%)", t: "number", ph: "e.g. 20 / 29" },
            { k: "maxSpeed", label: "Max Speed (km/h)", t: "number", ph: "e.g. 80" },
            { k: "turningRadius", label: "Turning Radius (mm)", t: "number", ph: "e.g. 14900", optional: true },
        ],
    },
    {
        title: "Brakes & Suspension",
        fields: [
            { k: "brakesType", label: "Brakes Type", t: "combo", options: ["Air Brakes", "New iCGT Brakes", "Hydraulic Brakes", "Drum Brakes"] },
            { k: "parkingBrakes", label: "Parking Brakes", t: "combo", options: ["Yes", "No", "Graduated valve controlled spring brake on rear axle"] },
            { k: "frontSuspension", label: "Front Suspension", t: "combo", options: ["Parabolic Leaf Spring", "Semi-Elliptic Leaf Spring", "Air Suspension"] },
            { k: "rearSuspension", label: "Rear Suspension", t: "combo", options: ["Semi-elliptical multi leaf spring", "Parabolic Leaf Spring", "Bogie Suspension", "Air Suspension"] },
        ],
    },
    {
        title: "Electrical & Safety",
        fields: [
            { k: "batteryVoltage", label: "Battery Voltage (Volts)", t: "select", options: ["12 V", "24 V"] },
            { k: "batteryCapacity", label: "Battery Capacity (Ah)", t: "number", ph: "e.g. 150 / 100" },
            { k: "abs", label: "ABS", t: "toggle" },
            { k: "seatBelts", label: "Seat Belts", t: "toggle" },
            { k: "hillHold", label: "Hill Hold", t: "toggle" },
            { k: "fogLights", label: "Fog Lights", t: "toggle" },
        ],
    },
];

const ANGLES = ["Front", "Side cabin", "Chassis / Deck", "Interior dashboard", "Other"];
const LISTING_STATUS: ListingStatus[] = ["Active", "Draft", "Inactive"];

// every spec key that lives in product.truckSpecs
const SPEC_KEYS = [
    ...[STAGE_2, STAGE_3, STAGE_4, STAGE_5].flatMap((st) => st.flatMap((g) => g.fields.map((f) => f.k))),
    ...CABIN_FEATURES.map(([k]) => k),
];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const idOf = (v: any): string => (v && typeof v === "object" ? v._id : v) || "";
const catTypeName = (c: AnyObj | undefined): string => String(c?.vehicleType || c?.type || c?.categoryType || c?.name || "").trim();
const extractCats = (res: AnyObj): AnyObj[] => (Array.isArray(res?.data) ? res.data : res?.data?.categories || []);
const extractSubCats = (res: AnyObj): AnyObj[] =>
    Array.isArray(res?.data?.SubCategories) ? res.data.SubCategories : Array.isArray(res?.data) ? res.data : [];

const slugify = (s: unknown): string =>
    String(s || "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

function buildInitialSpecs(item: AnyObj | undefined): Specs {
    const saved = item?.truckSpecs || {};
    const specs: Specs = { maxPowerUnit: "hp", ...saved };
    SPEC_KEYS.forEach((k) => {
        if (specs[k] === undefined || specs[k] === null) specs[k] = k === "bodyOption" ? [] : "";
    });
    if (!Array.isArray(specs.bodyOption)) specs.bodyOption = specs.bodyOption ? [specs.bodyOption] : [];
    return specs;
}

function initialPrice(item: AnyObj | undefined): string {
    if (item?.truckSpecs?.exShowroomPrice !== undefined) return String(item.truckSpecs.exShowroomPrice ?? "");
    const prices = (item?.variants || [])
        .flatMap((v: AnyObj) => (v.sizes || []).map((x: AnyObj) => Number(x.price)))
        .filter((n: number) => n > 0);
    return prices.length ? String(Math.min(...prices)) : "";
}

function initialGallery(item: AnyObj | undefined): GalleryItem[] {
    if (Array.isArray(item?.truckSpecs?.gallery)) return item.truckSpecs.gallery;
    return (Array.isArray(item?.galleryImages) ? item.galleryImages : [])
        .map((g: any) => (typeof g === "string" ? { url: g, angle: "Other" } : { url: g?.url, angle: g?.angle || "Other" }))
        .filter((g: GalleryItem) => g.url);
}

/* ------------------------------------------------------------------ */
/* Presentational pieces                                               */
/* ------------------------------------------------------------------ */
const UploadIcon = () => (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 16V4" />
        <path d="M7 9l5-5 5 5" />
        <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
    </svg>
);

function Card({ title, children }: { title: string; children: React.ReactNode }) {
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

function DropZone({ label, required, error, accept, hintText, multiple, onFiles, children }: DropZoneProps) {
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

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function TruckProductForm({ item }: { item: AnyObj }) {
    const navigate = useNavigate();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, boolean>>({});

    const [categories, setCategories] = useState<AnyObj[]>([]);
    const [allSubCats, setAllSubCats] = useState<AnyObj[]>([]);

    // Stage 1 (core product fields)
    const [core, setCore] = useState({
        vehicleType: item?.vehicleType || "",
        categoryId: idOf(item?.categoryId),
        subcategoryId: idOf(item?.subcategoryId),
        name: item?.name || "",
    });
    // Stages 2-5 (spec fields) + Stage 6
    const [specs, setSpecs] = useState<Specs>(() => buildInitialSpecs(item));
    const [image, setImage] = useState(item?.image || "");
    const [gallery, setGallery] = useState<GalleryItem[]>(() => initialGallery(item));
    const [brochureUrl, setBrochureUrl] = useState(item?.truckSpecs?.brochureUrl || "");
    const [colors, setColors] = useState<ColorRow[]>(() =>
        (item?.variants || []).map((v: AnyObj) => ({ name: v.color || "", hex: v.colorCode || "#1e3a8a" }))
    );
    const [price, setPrice] = useState(() => initialPrice(item));
    const [description, setDescription] = useState(item?.description || "");
    const [listingStatus, setListingStatus] = useState<ListingStatus>(() => {
        const saved = item?.truckSpecs?.listingStatus;
        if (LISTING_STATUS.includes(saved)) return saved as ListingStatus;
        return item?.available === false ? "Inactive" : "Active";
    });

    const setCoreField = (k: string, v: string) => {
        setCore((p) => ({ ...p, [k]: v }));
        setErrors((p) => (p[k] ? { ...p, [k]: false } : p));
    };
    const setSpec = (k: string, v: any) => setSpecs((p) => ({ ...p, [k]: v }));

    /* ----- master data ----- */
    useEffect(() => {
        Promise.all([getCategories(), getSubCategories()])
            .then(([c, sc]) => {
                const cats = extractCats(c);
                setCategories(cats);
                setAllSubCats(extractSubCats(sc));
                // legacy docs without vehicleType: derive it from the saved brand category
                setCore((p) => {
                    if (p.vehicleType) return p;
                    const own = cats.find((x) => x._id === p.categoryId);
                    return own ? { ...p, vehicleType: catTypeName(own) } : p;
                });
            })
            .catch(() => toast.error("Could not load category master"));
    }, []);

    const truckCategories = useMemo(() => categories.filter((c) => TRUCK_RE.test(catTypeName(c))), [categories]);
    const vehicleTypes = useMemo(() => {
        const set = new Set(truckCategories.map(catTypeName));
        if (core.vehicleType) set.add(core.vehicleType);
        return Array.from(set);
    }, [truckCategories, core.vehicleType]);
    const brands = useMemo(
        () => truckCategories.filter((c) => catTypeName(c) === core.vehicleType),
        [truckCategories, core.vehicleType]
    );
    const models = useMemo(
        () => allSubCats.filter((s) => idOf(s.categoryId) === core.categoryId || idOf(s.category) === core.categoryId),
        [allSubCats, core.categoryId]
    );

    const brandCat = categories.find((c) => c._id === core.categoryId);
    const brandName = brandCat ? brandCat.brandName || brandCat.name : item?.brand || "";
    const modelName = models.find((m) => m._id === core.subcategoryId)?.name || "";
    const nameSuggestions = [`${brandName} ${modelName}`.trim(), `${brandName} ${modelName} ${specs.chassisVariantCode || ""}`.trim()].filter(
        (s, i, a) => s && a.indexOf(s) === i
    );

    /* ----- uploads ----- */
    const upload = async (file: File, { pdf }: { pdf?: boolean } = {}): Promise<string> => {
        const okType = pdf ? file.type === "application/pdf" : /^image\/(png|jpe?g)$/i.test(file.type);
        if (!okType) {
            toast.error(`${file.name}: ${pdf ? "only PDF allowed" : "only JPG / PNG allowed"}`);
            return "";
        }
        if (file.size > (pdf ? MAX_PDF_BYTES : MAX_IMAGE_BYTES)) {
            toast.error(`${file.name}: larger than ${pdf ? 10 : 5}MB`);
            return "";
        }
        try {
            const fd = new FormData();
            fd.append("file", file);
            const res = await uploadImage(fd);
            const url = res?.data?.imageUrl || res?.data?.url || res?.data?.data?.url || "";
            if (!url) throw new Error("no url");
            return url;
        } catch {
            toast.error(`${file.name}: upload failed`);
            return "";
        }
    };

    const onPrimary = async (files: File[]) => {
        const url = files[0] ? await upload(files[0]) : "";
        if (url) {
            setImage(url);
            setErrors((p) => ({ ...p, image: false }));
        }
    };
    const onGallery = async (files: File[]) => {
        const urls = (await Promise.all(files.map((f) => upload(f)))).filter(Boolean);
        if (urls.length) setGallery((g) => [...g, ...urls.map((url) => ({ url, angle: "Other" }))]);
    };
    const onBrochure = async (files: File[]) => {
        const url = files[0] ? await upload(files[0], { pdf: true }) : "";
        if (url) setBrochureUrl(url);
    };

    /* ----- field renderers (plain functions -> no remount / focus loss) ----- */
    const wrap = (key: string, label: string, required: boolean, control: React.ReactNode, hint?: string) => (
        <div className={`pcm-field ${errors[key] ? "has-error" : ""}`} key={key}>
            <label className="pcm-label">
                {label}
                {required && <span className="pcm-req">*</span>}
                {hint && <span className="pcm-hint"> {hint}</span>}
            </label>
            {control}
            {errors[key] && <span className="pcm-error-text">{label} is required</span>}
        </div>
    );

    const renderField = (f: FieldDef) => {
        const v = specs[f.k];
        const hint = f.optional ? "(Optional)" : "";
        switch (f.t) {
            case "select": {
                const opts = v && !f.options!.includes(v) ? [...f.options!, v] : f.options!; // keep legacy values
                return wrap(
                    f.k,
                    f.label,
                    false,
                    <select className="pcm-select" value={v} onChange={(e) => setSpec(f.k, e.target.value)}>
                        <option value="">Select</option>
                        {opts.map((o) => (
                            <option key={o} value={o}>
                                {o}
                            </option>
                        ))}
                    </select>,
                    hint
                );
            }
            case "combo": {
                const listId = `tpf-list-${f.k}`;
                return wrap(
                    f.k,
                    f.label,
                    false,
                    <>
                        <input
                            className="pcm-input is-combo"
                            list={listId}
                            placeholder="Select or type"
                            value={v}
                            onChange={(e) => setSpec(f.k, e.target.value)}
                        />
                        <datalist id={listId}>
                            {f.options!.map((o) => (
                                <option key={o} value={o} />
                            ))}
                        </datalist>
                    </>,
                    hint
                );
            }
            case "multi":
                return (
                    <div className="pcm-field tpf-wide" key={f.k}>
                        <label className="pcm-label">{f.label}</label>
                        <div className="tpf-chips">
                            {f.options!.map((o) => {
                                const on = (v as string[]).includes(o);
                                return (
                                    <button
                                        key={o}
                                        type="button"
                                        aria-pressed={on}
                                        className={`tpf-chip ${on ? "is-on" : ""}`}
                                        onClick={() => setSpec(f.k, on ? (v as string[]).filter((x) => x !== o) : [...v, o])}
                                    >
                                        {on && <span aria-hidden="true">&#10003; </span>}
                                        {o}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                );
            case "toggle": {
                const on = v === "Yes";
                return (
                    <div className="pcm-field" key={f.k}>
                        <label className="pcm-label">{f.label}</label>
                        <div className="pcm-toggle-row">
                            <button
                                type="button"
                                role="switch"
                                aria-checked={on}
                                aria-label={f.label}
                                className={`pcm-toggle ${on ? "is-on" : ""}`}
                                onClick={() => setSpec(f.k, on ? "No" : "Yes")}
                            >
                                {on ? "Yes" : "No"}
                            </button>
                        </div>
                    </div>
                );
            }
            case "power":
                return wrap(
                    f.k,
                    f.label,
                    false,
                    <div className="tpf-power">
                        <input
                            className="pcm-input"
                            type="number"
                            min="0"
                            step="any"
                            placeholder={f.ph}
                            value={v}
                            onChange={(e) => setSpec(f.k, e.target.value)}
                        />
                        <Segmented
                            value={specs.maxPowerUnit}
                            options={["hp", "kW"]}
                            label="Power unit"
                            onChange={(u: string) => setSpec("maxPowerUnit", u)}
                        />
                    </div>
                );
            default:
                return wrap(
                    f.k,
                    f.label,
                    false,
                    <input
                        className="pcm-input"
                        type={f.t === "number" ? "number" : "text"}
                        min={f.t === "number" ? "0" : undefined}
                        step={f.t === "number" ? "any" : undefined}
                        placeholder={f.ph || ""}
                        value={v}
                        onChange={(e) => setSpec(f.k, e.target.value)}
                    />,
                    hint
                );
        }
    };

    const renderGroups = (groups: GroupDef[]) =>
        groups
            .filter((g) => !g.when || g.when(specs))
            .map((g) => (
                <Card key={g.title} title={g.title}>
                    <div className="pcm-grid-4">{g.fields.map(renderField)}</div>
                </Card>
            ));

    /* ----- navigation / validation ----- */
    const REQUIRED: Record<number, [string, string, string][]> = {
        1: [
            ["vehicleType", "Vehicle Type", core.vehicleType],
            ["categoryId", "Brand Name", core.categoryId],
            ["subcategoryId", "Brand Model", core.subcategoryId],
            ["name", "Product Name", core.name],
        ],
        6: [["image", "Primary Truck Image", image]],
    };
    const validate = (n: number) => {
        const missing = (REQUIRED[n] || []).filter(([, , v]) => !String(v || "").trim());
        if (missing.length) {
            setErrors((p) => ({ ...p, ...Object.fromEntries(missing.map(([k]) => [k, true])) }));
            toast.error(`Please fill: ${missing.map(([, l]) => l).join(", ")}`);
            return false;
        }
        return true;
    };
    const goNext = () => {
        if (!validate(step)) return;
        setStep((s) => Math.min(6, s + 1));
        window.scrollTo({ top: 0, behavior: "smooth" });
    };
    const goBack = () => setStep((s) => Math.max(1, s - 1));

    /* ----- save ----- */
    const handleSubmit = async () => {
        // Draft only needs a name; Active / Inactive need the required fields
        if (listingStatus === "Draft") {
            if (!core.name.trim()) {
                setErrors((p) => ({ ...p, name: true }));
                toast.error("Please enter Product Name");
                setStep(1);
                return;
            }
        } else {
            for (const n of [1, 6]) {
                if (!validate(n)) {
                    setStep(n);
                    return;
                }
            }
        }

        // colour repeater -> variants (keeps images / sizes / SKUs of variants that already exist)
        const oldVariants: AnyObj[] = item?.variants || [];
        const priceNum = Number(price);
        const rows: ColorRow[] = colors.filter((c) => c.name.trim());
        const rowsOrDefault: ColorRow[] = rows.length ? rows : price.trim() ? [{ name: "Standard", hex: "#1e3a8a" }] : [];
        const variants = rowsOrDefault.map((row: ColorRow) => {
            const old = oldVariants.find((v: AnyObj) => (v.color || "").toLowerCase() === row.name.trim().toLowerCase());
            const base: AnyObj = old
                ? { ...old }
                : { color: row.name.trim(), images: image ? [{ url: image, alt: core.name }] : [], sizes: [] };
            base.color = row.name.trim();
            base.colorCode = row.hex || "";
            let sizes: AnyObj[] = (base.sizes || []).map((x: AnyObj) => ({ ...x }));
            if (price.trim() && priceNum >= 0) {
                if (!sizes.length) sizes = [{ size: "None", price: priceNum, stock: 0, left: 0, isAvailable: true }];
                sizes = sizes.map((s) => ({
                    ...s,
                    price: priceNum,
                    finalPrice: priceNum - (priceNum * (Number(s.discountPercentage) || 0)) / 100,
                }));
            }
            base.sizes = sizes.map(({ sku, ...s }: AnyObj) => (sku ? { ...s, sku } : s)); // empty sku would break the unique index
            return base;
        });

        const truckSpecs: Specs = {
            ...(item?.truckSpecs || {}),
            ...specs,
            brochureUrl,
            gallery,
            exShowroomPrice: price.trim() ? priceNum : "",
            listingStatus,
        };
        // cargo deck is meaningless for tractor heads — don't keep stale values
        if (specs.carrierType === "Tractor Trailer" || specs.productType === "Tractor Trailer") {
            ["cargoSize", "loadingLength", "loadingWidth", "loadingHeight"].forEach((k) => (truckSpecs[k] = ""));
        }

        setLoading(true);
        try {
            await updateProduct({
                ...item,
                name: core.name.trim(),
                description,
                categoryId: core.categoryId,
                subcategoryId: core.subcategoryId,
                brand: brandName,
                vehicleType: core.vehicleType,
                image,
                galleryImages: gallery.map((g) => g.url),
                variants,
                available: listingStatus === "Active",
                slug: item?.slug || slugify(core.name),
                truckSpecs,
            });
            toast.success("Product updated!");
            navigate(PRODUCTS_PATH);
        } catch (err: any) {
            toast.error(err?.response?.data?.message || "Update failed.");
        } finally {
            setLoading(false);
        }
    };

    const nextBtn = (
        <button type="button" className="pcm-btn pcm-btn-primary" onClick={goNext}>
            Save &amp; Next
        </button>
    );
    const bottomActions = (
        <div className="pcm-actions">
            <button type="button" className="pcm-btn pcm-btn-ghost" onClick={goBack}>
                Back
            </button>
            {nextBtn}
        </div>
    );

    /* ------------------------------------------------------------------ */
    return (
        <div className="pcm-page">
            <header className="pcm-header">
                <button type="button" className="pcm-back" onClick={() => navigate(PRODUCTS_PATH)} aria-label="Back">
                    &larr;
                </button>
                <h1 className="pcm-title">Update Product — Truck / Lorry</h1>
            </header>

            <nav className="pcm-stepper-wrap" aria-label="Update truck steps">
                <div className="pcm-stepper">
                    {STEPS.map((s) => {
                        const active = step === s.id;
                        const done = step > s.id;
                        return (
                            <div key={s.id} className={`pcm-step ${active ? "is-active" : done ? "is-done" : ""}`} style={{ zIndex: active ? 2 : 1 }}>
                                <button type="button" className="pcm-step-btn" aria-current={active ? "step" : undefined} onClick={() => setStep(s.id)}>
                                    <span>{s.label}</span>
                                    {done && <span className="pcm-step-check">&#10003;</span>}
                                </button>
                                {active && <span className="pcm-step-dot" />}
                            </div>
                        );
                    })}
                </div>
            </nav>

            <div className="pcm-container">
                {/* ---------- Stage 1 (entry card) / summary on later steps ---------- */}
                {step === 1 ? (
                    <Card title="Vehicle Type & Brand & Model">
                        <div className="pcm-grid-4">
                            {wrap(
                                "vehicleType",
                                "Vehicle Type",
                                true,
                                <select
                                    className="pcm-select"
                                    value={core.vehicleType}
                                    onChange={(e) => {
                                        setCore((p) => ({ ...p, vehicleType: e.target.value, categoryId: "", subcategoryId: "" }));
                                        setErrors((p) => ({ ...p, vehicleType: false }));
                                    }}
                                >
                                    <option value="">Select Vehicle Type</option>
                                    {vehicleTypes.map((t) => (
                                        <option key={t} value={t}>
                                            {t}
                                        </option>
                                    ))}
                                </select>
                            )}
                            {wrap(
                                "categoryId",
                                "Brand Name",
                                true,
                                <select
                                    className="pcm-select"
                                    value={core.categoryId}
                                    disabled={!core.vehicleType}
                                    onChange={(e) => {
                                        setCore((p) => ({ ...p, categoryId: e.target.value, subcategoryId: "" }));
                                        setErrors((p) => ({ ...p, categoryId: false }));
                                    }}
                                >
                                    <option value="">{core.vehicleType ? "Select Brand" : "Select Vehicle Type first"}</option>
                                    {brands.map((c) => (
                                        <option key={c._id} value={c._id}>
                                            {c.brandName || c.name}
                                        </option>
                                    ))}
                                </select>
                            )}
                            {wrap(
                                "subcategoryId",
                                "Brand Model",
                                true,
                                <select
                                    className="pcm-select"
                                    value={core.subcategoryId}
                                    disabled={!core.categoryId}
                                    onChange={(e) => setCoreField("subcategoryId", e.target.value)}
                                >
                                    <option value="">{core.categoryId ? "Select Model" : "Select Brand first"}</option>
                                    {models.map((s) => (
                                        <option key={s._id} value={s._id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </select>
                            )}
                            {wrap(
                                "name",
                                "Product Name",
                                true,
                                <>
                                    <input
                                        className="pcm-input"
                                        list="tpf-product-names"
                                        placeholder="e.g. Tata Signa 5530.S 4x2 - 3320/CAB (Diesel)"
                                        value={core.name}
                                        onChange={(e) => setCoreField("name", e.target.value)}
                                    />
                                    <datalist id="tpf-product-names">
                                        {nameSuggestions.map((s) => (
                                            <option key={s} value={s} />
                                        ))}
                                    </datalist>
                                </>
                            )}
                        </div>
                        <div className="pcm-actions pcm-mt">{nextBtn}</div>
                    </Card>
                ) : (
                    <Card title="Vehicle Type & Brand & Model">
                        <div className="pcm-summary">
                            {[
                                ["Vehicle Type", core.vehicleType],
                                ["Brand Name", brandName],
                                ["Model", modelName],
                                ["Product Name", core.name],
                            ].map(([l, v]) => (
                                <div key={l}>
                                    <div className="pcm-summary-label">{l}</div>
                                    <div className="pcm-summary-value">{v || "-"}</div>
                                </div>
                            ))}
                        </div>
                    </Card>
                )}

                {/* ---------- Stage 2 ---------- */}
                {step === 2 && (
                    <>
                        {renderGroups(STAGE_2)}
                        {bottomActions}
                    </>
                )}

                {/* ---------- Stage 3 ---------- */}
                {step === 3 && (
                    <>
                        {renderGroups(STAGE_3)}
                        {bottomActions}
                    </>
                )}

                {/* ---------- Stage 4 ---------- */}
                {step === 4 && (
                    <>
                        {renderGroups(STAGE_4)}
                        <Card title="Cabin Comfort">
                            <div className="tpf-features">
                                {CABIN_FEATURES.map(([k, label]) => (
                                    <div className="tpf-feature" key={k}>
                                        <span className="tpf-feature-label">{label}</span>
                                        <Segmented value={specs[k]} options={YNO} label={label} allowClear onChange={(val: string) => setSpec(k, val)} />
                                    </div>
                                ))}
                            </div>
                        </Card>
                        {bottomActions}
                    </>
                )}

                {/* ---------- Stage 5 ---------- */}
                {step === 5 && (
                    <>
                        {renderGroups(STAGE_5)}
                        {bottomActions}
                    </>
                )}

                {/* ---------- Stage 6 ---------- */}
                {step === 6 && (
                    <>
                        <Card title="Media">
                            <div className="pcm-grid-3">
                                <DropZone
                                    label="Primary Truck Image"
                                    required
                                    error={errors.image}
                                    accept="image/png,image/jpeg"
                                    hintText="(Max 5MB, JPG/PNG)"
                                    onFiles={onPrimary}
                                >
                                    <div className="pcm-thumbs">
                                        <div className="pcm-thumb">
                                            {image && <img src={image} alt="Primary truck" />}
                                            {image && (
                                                <button type="button" className="pcm-thumb-x" aria-label="Remove image" onClick={() => setImage("")}>
                                                    &times;
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </DropZone>

                                <DropZone label="Gallery & Angle Views" multiple accept="image/png,image/jpeg" hintText="(Max 5MB each, JPG/PNG)" onFiles={onGallery}>
                                    <p className="pcm-note">Front, side cabin, chassis / deck and interior dashboard views.</p>
                                </DropZone>

                                <DropZone
                                    label="Brochure / Spec Sheet PDF"
                                    accept="application/pdf"
                                    hintText="(Optional, PDF up to 10MB)"
                                    onFiles={onBrochure}
                                >
                                    {brochureUrl && (
                                        <div className="tpf-file">
                                            <a href={brochureUrl} target="_blank" rel="noreferrer">
                                                View uploaded brochure
                                            </a>
                                            <button type="button" className="pcm-icon-btn" aria-label="Remove brochure" onClick={() => setBrochureUrl("")}>
                                                &times;
                                            </button>
                                        </div>
                                    )}
                                </DropZone>
                            </div>

                            {gallery.length > 0 && (
                                <div className="tpf-gallery">
                                    {gallery.map((g, i) => (
                                        <div className="tpf-gallery-item" key={g.url + i}>
                                            <div className="pcm-thumb tpf-gallery-thumb">
                                                <img src={g.url} alt={g.angle} />
                                                <button
                                                    type="button"
                                                    className="pcm-thumb-x"
                                                    aria-label="Remove image"
                                                    onClick={() => setGallery((x) => x.filter((_, j) => j !== i))}
                                                >
                                                    &times;
                                                </button>
                                            </div>
                                            <select
                                                className="pcm-select"
                                                aria-label="Image angle"
                                                value={g.angle}
                                                onChange={(e) => setGallery((x) => x.map((y, j) => (j === i ? { ...y, angle: e.target.value } : y)))}
                                            >
                                                {ANGLES.map((a) => (
                                                    <option key={a} value={a}>
                                                        {a}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Card>

                        <Card title="Variants & Pricing">
                            <div className="tpf-colors">
                                {colors.length === 0 && <p className="pcm-note">No colour / body variants yet.</p>}
                                {colors.map((c, i) => (
                                    <div className="tpf-color-row" key={i}>
                                        <div className="pcm-field">
                                            <label className="pcm-label">Color / Body Variant Name</label>
                                            <input
                                                className="pcm-input"
                                                placeholder="e.g. White"
                                                value={c.name}
                                                onChange={(e) => setColors((x) => x.map((y, j) => (j === i ? { ...y, name: e.target.value } : y)))}
                                            />
                                        </div>
                                        <div className="pcm-field">
                                            <label className="pcm-label">Hex</label>
                                            <input
                                                className="pcm-input tpf-hex"
                                                type="color"
                                                value={/^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : "#1e3a8a"}
                                                onChange={(e) => setColors((x) => x.map((y, j) => (j === i ? { ...y, hex: e.target.value } : y)))}
                                            />
                                        </div>
                                        <button
                                            type="button"
                                            className="pcm-icon-btn"
                                            aria-label="Remove colour"
                                            onClick={() => setColors((x) => x.filter((_, j) => j !== i))}
                                        >
                                            &times;
                                        </button>
                                    </div>
                                ))}
                                <button
                                    type="button"
                                    className="pcm-btn pcm-btn-gold"
                                    onClick={() => setColors((x) => [...x, { name: "", hex: "#1e3a8a" }])}
                                >
                                    + Add Color
                                </button>
                            </div>
                            <div className="pcm-grid-4 pcm-mt">
                                <div className="pcm-field">
                                    <label className="pcm-label">
                                        Ex-Showroom Price (from) (₹)
                                        <span className="pcm-hint"> (leave blank for —)</span>
                                    </label>
                                    <input
                                        className="pcm-input"
                                        type="number"
                                        min="0"
                                        placeholder="e.g. 2450000"
                                        value={price}
                                        onChange={(e) => setPrice(e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="pcm-field pcm-mt">
                                <label className="pcm-label">Description</label>
                                <textarea
                                    className="pcm-textarea"
                                    rows={3}
                                    placeholder="Enter product description"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                />
                            </div>
                        </Card>

                        <Card title="Publish">
                            <div className="pcm-approval">
                                <div className="pcm-field tpf-status">
                                    <label className="pcm-label">Listing Status</label>
                                    <Segmented value={listingStatus} options={LISTING_STATUS} label="Listing status" onChange={(v: string) => setListingStatus(v as ListingStatus)} />
                                </div>
                                <div className="pcm-actions">
                                    <button type="button" className="pcm-btn pcm-btn-ghost" onClick={goBack}>
                                        Back
                                    </button>
                                    <button type="button" className="pcm-btn pcm-btn-gold" disabled={loading} onClick={handleSubmit}>
                                        {loading ? "Saving..." : "Save & Publish Product"}
                                    </button>
                                </div>
                            </div>
                        </Card>
                    </>
                )}
            </div>
        </div>
    );
}

/* Segmented control (hp/kW, Yes/No/Optional, listing status) */
interface SegmentedProps {
    value: string;
    options: string[];
    onChange: (v: string) => void;
    label: string;
    allowClear?: boolean;
}

function Segmented({ value, options, onChange, label, allowClear }: SegmentedProps) {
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