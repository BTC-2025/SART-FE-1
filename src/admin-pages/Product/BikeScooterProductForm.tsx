import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { getCategories, getSubCategories, updateProduct, uploadImage } from "../../services/api";
import "./ProductCreateMaroon.css"; // shared pcm-* look
import "./TruckProductForm.css"; // shared tpf-* extras (segmented control, gallery, colour rows)
import "./BikeScooterProductForm.css";
import {
    Card,
    DropZone,
    Segmented,
    YNO,
    MAX_IMAGE_BYTES,
    MAX_PDF_BYTES,
    PRODUCTS_PATH,
    idOf,
    catTypeName,
    extractCats,
    extractSubCats,
    slugify,
} from "./vehicleFormShared";
import type { FieldDef, GroupDef, Specs, AnyObj, GalleryItem, ColorRow, ListingStatus } from "./vehicleFormShared";

/* ------------------------------------------------------------------ */
/* Config — Bikes & Scooters only                                      */
/* ------------------------------------------------------------------ */
export const BIKE_RE = /bike|scoot/i;

type Kind = "bike" | "scooter" | "both";
const kindOf = (vehicleType: string): Kind => {
    const bike = /bike/i.test(vehicleType);
    const scooter = /scoot/i.test(vehicleType);
    return bike && !scooter ? "bike" : scooter && !bike ? "scooter" : "both";
};

const STEPS = [
    { id: 1, label: "1. Vehicle & Pricing" },
    { id: 2, label: "2. Key Specs" },
    { id: 3, label: "3. Engine & Transmission" },
    { id: 4, label: "4. Console, Seating & Features" },
    { id: 5, label: "5. Performance & Electricals" },
    { id: 6, label: "6. Media & Publish" },
];

const BODY_TYPES: Record<Exclude<Kind, "both">, string[]> = {
    bike: ["Commuter Bike", "Roadster Bike", "Cruiser", "Sports", "Adventure"],
    scooter: ["Gearless Scooter", "Maxi Scooter", "Electric Scooter"],
};

const N = (k: string, label: string, ph: string, extra: Partial<FieldDef> = {}): FieldDef => ({ k, label, t: "number", ph, ...extra });
const S = (k: string, label: string, options: string[], extra: Partial<FieldDef> = {}): FieldDef => ({ k, label, t: "select", options, ...extra });
const X = (k: string, label: string, ph: string, extra: Partial<FieldDef> = {}): FieldDef => ({ k, label, t: "text", ph, ...extra });
const T = (k: string, label: string, extra: Partial<FieldDef> = {}): FieldDef => ({ k, label, t: "toggle", ...extra });

const PRICE_FIELDS: FieldDef[] = [
    N("exShowroomPrice", "Ex-Showroom Price (₹)", "e.g. 76358, 199969"),
    N("onRoadPrice", "On-Road Price (₹)", "e.g. 90870, 229089"),
    N("insuranceAmount", "Insurance Amount (₹)", "e.g. 6170, 11498"),
    N("emiFrom", "EMI Starts From (₹/month)", "e.g. 2630, 5604"),
];

const STAGE_2: GroupDef[] = [
    {
        title: "Capacity & Weight",
        fields: [
            N("fuelTank", "Fuel Tank Capacity (L)", "e.g. 5.3, 13, 12.5"),
            N("fuelReserve", "Fuel Tank Reserve Capacity (L)", "e.g. 1.3, 2"),
            N("underseatStorage", "Underseat Storage (L)", "e.g. 18, 33", { only: "scooter", optional: true }),
            N("kerbWeight", "Kerb Weight (kg)", "e.g. 106, 195"),
            N("grossWeight", "Gross Weight (kg)", "e.g. 256, 375", { optional: true }),
            N("loadCapacity", "Load Carrying Capacity (kg)", "e.g. 150", { optional: true }),
        ],
    },
    {
        title: "Dimensions",
        fields: [
            N("seatHeight", "Seat Height (mm)", "e.g. 764, 790, 805"),
            N("groundClearance", "Ground Clearance (mm)", "e.g. 162, 171"),
            N("wheelbase", "Wheelbase (mm)", "e.g. 1260, 1390, 1440"),
            N("length", "Overall Length (mm)", "e.g. 1833, 2110"),
            N("width", "Overall Width (mm)", "e.g. 677, 785"),
            N("height", "Overall Height (mm)", "e.g. 1165, 1125"),
            N("seatLength", "Seat Length (mm)", "e.g. 692", { optional: true }),
            N("frontLegSpace", "Front Leg Space (mm)", "e.g. 380", { only: "scooter", optional: true }),
        ],
    },
];

const STAGE_3: GroupDef[] = [
    {
        title: "Engine",
        fields: [
            X("engineType", "Engine Type / Description", "e.g. Single Cylinder, 4 Stroke, Air-oil Cooled"),
            N("displacement", "Displacement (cc)", "e.g. 109.51, 349, 334"),
            S("cylinders", "Number of Cylinders", ["1", "2", "3", "4"]),
            S("valves", "Valves per Cylinder", ["2", "4"]),
            S("cooling", "Cooling System", ["Air Cooled", "Air & Oil Cooled", "Liquid Cooled"]),
            S("fuelSystem", "Fuel Supply System", ["Fuel Injection", "Electronic Fuel Injection", "Carburetor"]),
            S("emissionNorm", "Emission Norm Compliance", ["BS6.2 (BS-VI Phase 2)", "BS-VI", "Electric (Zero Emission)"]),
            X("maxPower", "Max Power (PS @ rpm)", "e.g. 7.99 PS @ 8000 rpm"),
            X("maxTorque", "Max Torque (Nm @ rpm)", "e.g. 9.05 Nm @ 5500 rpm"),
        ],
    },
    {
        title: "Transmission & Internals",
        fields: [
            S("gearbox", "Gearbox", ["CVT (Automatic)", "4 Speed", "5 Speed", "6 Speed"]),
            S("clutch", "Clutch Type", ["Dry - Centrifugal Clutch", "Multiplate Wet Type", "Assist & Slipper Clutch"]),
            S("starting", "Starting System", ["Kick and Self Start", "Self Start Only", "Kick Start Only", "ACG Silent Start"]),
            X("ignition", "Ignition System", "e.g. ECU - Controlled Ignition", { optional: true }),
            N("bore", "Bore (mm)", "e.g. 47.10, 72, 81"),
            N("stroke", "Stroke (mm)", "e.g. 63.1, 85.8, 65"),
            X("compression", "Compression Ratio", "e.g. 10.0:1, 11:1"),
            N("oilCapacity", "Engine Oil Capacity (ml)", "e.g. 700", { optional: true }),
        ],
    },
];

const STAGE_4: GroupDef[] = [
    {
        title: "Seating & Console",
        fields: [
            S("seatType", "Seat Type", ["Single", "Split", "Single with Detachable Pillion Seat"]),
            S("handlebar", "Handlebar Type", ["Single Piece", "Clip-On", "Raised / Cruiser"], { only: "bike" }),
            S("consoleType", "Instrument Console Type", ["Analogue", "Analogue and Digital", "Digital", "TFT Smart Display"]),
            S("speedometer", "Speedometer", ["Analogue", "Digital"]),
            S("tachometer", "Tachometer", ["None (-)", "Analogue", "Digital"]),
            S("tripmeter", "Tripmeter", ["None (-)", "Analogue", "Digital"]),
            S("odometer", "Odometer", ["Analogue", "Digital"]),
            S("fuelGauge", "Fuel Gauge", ["Analog", "Digital"]),
            S("usbCharging", "USB Charging Port", YNO),
            S("ridingModes", "Riding Modes", ["None (-)", "Eco / Power", "Rain / Road / Off-Road"]),
            X("notes", "Additional Features / Notes", "e.g. Idling Stop System, ACG Silent Start, Twin Exhausts", { wide: true }),
        ],
    },
    {
        title: "Features",
        fields: [
            T("externalFuelFilling", "External Fuel Filling"),
            T("seatOpeningSwitch", "Seat Opening Switch"),
            T("carryHook", "Carry Hook", { only: "scooter" }),
            T("rearFootpegs", "Rear Footpegs"),
            T("digitalClock", "Digital Clock"),
            T("distanceToEmpty", "Distance to Empty Indicator"),
            T("serviceDue", "Service Due Indicator"),
            T("bluetooth", "Mobile App / Bluetooth Connectivity"),
            T("bodyGraphics", "Body Graphics"),
            T("roadsideAssistance", "Roadside Assistance Included"),
        ],
    },
];

const STAGE_5: GroupDef[] = [
    {
        title: "Performance",
        fields: [
            N("mileageOverall", "Overall Mileage (kmpl)", "e.g. 59.5, 70, 37"),
            N("mileageCity", "City Mileage (kmpl)", "e.g. 59.5, 61.2", { optional: true }),
            N("mileageHighway", "Highway Mileage (kmpl)", "e.g. 55.9", { optional: true }),
            N("topSpeed", "Claimed Top Speed (kmph)", "e.g. 85, 110, 120"),
        ],
    },
    {
        title: "Brakes & Tyres",
        fields: [
            S("brakingType", "Braking Type", [
                "Combi Brake System (CBS)",
                "Synchronized Braking System (SBS)",
                "Integrated Braking System (IBS)",
                "Single-Channel ABS",
                "Dual-Channel ABS",
            ]),
            N("frontBrake", "Front Brake Size (mm)", "e.g. 130, 300, 320"),
            N("rearBrake", "Rear Brake Size (mm)", "e.g. 130, 153, 240"),
            N("frontPsiRider", "Front Tyre Pressure — Rider (psi)", "e.g. 22, 24, 32"),
            N("frontPsiPillion", "Front Tyre Pressure — Rider & Pillion (psi)", "e.g. 22, 24, 32"),
            N("rearPsiRider", "Rear Tyre Pressure — Rider (psi)", "e.g. 29, 32"),
            N("rearPsiPillion", "Rear Tyre Pressure — Rider & Pillion (psi)", "e.g. 36"),
            T("tubelessTyres", "Tubeless Tyres"),
            T("parkingBrakes", "Parking Brakes", { only: "scooter" }),
        ],
    },
    {
        title: "Frame & Lighting",
        fields: [
            S("frame", "Frame / Underpinnings", [
                "Under Bone",
                "High Rigidity Underbone Type",
                "Tubular Double Cradle",
                "Twin Downtube Spine Frame",
                "Double Cradle",
            ]),
            S("headlight", "Headlight Type", ["Halogen", "LED", "Projector LED"]),
            S("taillight", "Taillight Type", ["Bulb", "LED"]),
            S("indicators", "Indicators Type", ["Bulb", "LED"]),
            T("drl", "Daytime Running Lamps (DRLs)"),
            T("lowFuelIndicator", "Low Fuel Indicator"),
        ],
    },
];

const ANGLES = ["Side profile", "Console", "Headlight", "Underseat / Engine", "Other"];
const LISTING_STATUS: ListingStatus[] = ["Active", "Draft", "Inactive"];
const PRICE_KEYS = PRICE_FIELDS.map((f) => f.k);
const ARRAY_KEYS = ["pros", "cons"];

const SPEC_KEYS: string[] = [
    ...PRICE_FIELDS.map((f) => f.k),
    "bodyType",
    ...[STAGE_2, STAGE_3, STAGE_4, STAGE_5].flatMap((st) => st.flatMap((g) => g.fields.map((f) => f.k))),
];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
function buildInitialSpecs(item: AnyObj | undefined): Specs {
    const specs: Specs = { ...(item?.bikeSpecs || {}) };
    SPEC_KEYS.forEach((k) => {
        if (specs[k] === undefined || specs[k] === null) specs[k] = "";
        else if (typeof specs[k] === "number") specs[k] = String(specs[k]);
    });
    ARRAY_KEYS.forEach((k) => {
        if (!Array.isArray(specs[k])) specs[k] = [];
    });
    if (!specs.exShowroomPrice) {
        const prices = (item?.variants || [])
            .flatMap((v: AnyObj) => (v.sizes || []).map((x: AnyObj) => Number(x.price)))
            .filter((n: number) => n > 0);
        if (prices.length) specs.exShowroomPrice = String(Math.min(...prices));
    }
    return specs;
}

function initialGallery(item: AnyObj | undefined): GalleryItem[] {
    if (Array.isArray(item?.bikeSpecs?.gallery)) return item!.bikeSpecs.gallery;
    return (Array.isArray(item?.galleryImages) ? item!.galleryImages : [])
        .map((g: any) => (typeof g === "string" ? { url: g, angle: "Other" } : { url: g?.url, angle: g?.angle || "Other" }))
        .filter((g: GalleryItem) => g.url);
}

/* Short bullet points (Enter or comma adds one) */
function TagInput({ label, values, onChange, placeholder }: { label: string; values: string[]; onChange: (v: string[]) => void; placeholder: string }) {
    const [draft, setDraft] = useState("");
    const add = () => {
        const t = draft.trim();
        if (t && !values.includes(t)) onChange([...values, t]);
        setDraft("");
    };
    return (
        <div className="pcm-field">
            <label className="pcm-label">{label}</label>
            <input
                className="pcm-input"
                placeholder={placeholder}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        add();
                    }
                }}
                onBlur={add}
            />
            {values.length > 0 && (
                <ul className="bsf-tags">
                    {values.map((v) => (
                        <li className="bsf-tag" key={v}>
                            <span>{v}</span>
                            <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((x) => x !== v))}>
                                &times;
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function BikeScooterProductForm({ item }: { item: AnyObj }) {
    const navigate = useNavigate();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, boolean>>({});

    const [categories, setCategories] = useState<AnyObj[]>([]);
    const [allSubCats, setAllSubCats] = useState<AnyObj[]>([]);

    const [core, setCore] = useState({
        vehicleType: item?.vehicleType || "",
        categoryId: idOf(item?.categoryId),
        subcategoryId: idOf(item?.subcategoryId),
        name: item?.name || "",
    });
    const [specs, setSpecs] = useState<Specs>(() => buildInitialSpecs(item));
    const [image, setImage] = useState<string>(item?.image || "");
    const [gallery, setGallery] = useState<GalleryItem[]>(() => initialGallery(item));
    const [brochureUrl, setBrochureUrl] = useState<string>(item?.bikeSpecs?.brochureUrl || "");
    const [colors, setColors] = useState<ColorRow[]>(() =>
        (item?.variants || []).map((v: AnyObj) => ({ name: v.color || "", hex: v.colorCode || "#1e3a8a" }))
    );
    const [description, setDescription] = useState<string>(item?.description || "");
    const [listingStatus, setListingStatus] = useState<ListingStatus>(() => {
        const saved = item?.bikeSpecs?.listingStatus;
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
            .then(([c, sc]: any[]) => {
                const cats = extractCats(c);
                setCategories(cats);
                setAllSubCats(extractSubCats(sc));
                setCore((p) => {
                    if (p.vehicleType) return p;
                    const own = cats.find((x) => x._id === p.categoryId);
                    return own ? { ...p, vehicleType: catTypeName(own) } : p;
                });
            })
            .catch(() => toast.error("Could not load category master"));
    }, []);

    const bikeCategories = useMemo(() => categories.filter((c) => BIKE_RE.test(catTypeName(c))), [categories]);
    const vehicleTypes = useMemo(() => {
        const set = new Set(bikeCategories.map(catTypeName));
        if (core.vehicleType) set.add(core.vehicleType);
        return Array.from(set);
    }, [bikeCategories, core.vehicleType]);
    const brands = useMemo(() => bikeCategories.filter((c) => catTypeName(c) === core.vehicleType), [bikeCategories, core.vehicleType]);
    const models = useMemo(
        () => allSubCats.filter((s) => idOf(s.categoryId) === core.categoryId || idOf(s.category) === core.categoryId),
        [allSubCats, core.categoryId]
    );

    const kind = kindOf(core.vehicleType);
    const bodyTypeOptions = kind === "both" ? [...BODY_TYPES.bike, ...BODY_TYPES.scooter] : BODY_TYPES[kind];
    const brandCat = categories.find((c) => c._id === core.categoryId);
    const brandName = brandCat ? brandCat.brandName || brandCat.name : item?.brand || "";
    const modelName = models.find((m) => m._id === core.subcategoryId)?.name || "";
    const nameSuggestions = [`${brandName} ${modelName}`.trim()].filter(Boolean);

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
            const res: any = await uploadImage(fd);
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
            default:
                return wrap(
                    f.k,
                    f.label,
                    false,
                    <input
                        className={`pcm-input ${f.t === "number" ? "" : ""}`}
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

    const visible = (f: FieldDef) => !f.only || kind === "both" || kind === f.only;
    const renderGroups = (groups: GroupDef[]) =>
        groups
            .filter((g) => !g.when || g.when(specs))
            .map((g) => (
                <Card key={g.title} title={g.title}>
                    <div className="pcm-grid-4">
                        {g.fields.filter(visible).map((f) => (f.wide ? <div className="tpf-wide" key={f.k}>{renderField(f)}</div> : renderField(f)))}
                    </div>
                </Card>
            ));

    /* ----- navigation / validation ----- */
    const REQUIRED: Record<number, [string, string, string][]> = {
        1: [
            ["vehicleType", "Vehicle Type", core.vehicleType],
            ["categoryId", "Brand Name", core.categoryId],
            ["subcategoryId", "Brand Model", core.subcategoryId],
            ["name", "Product / Variant Name", core.name],
        ],
        6: [["image", "Primary Two-Wheeler Image", image]],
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
        if (listingStatus === "Draft") {
            if (!core.name.trim()) {
                setErrors((p) => ({ ...p, name: true }));
                toast.error("Please enter Product / Variant Name");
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
        const priceStr = String(specs.exShowroomPrice ?? "").trim();
        const priceNum = Number(priceStr);
        const rows: ColorRow[] = colors.filter((c) => c.name.trim());
        const rowsOrDefault: ColorRow[] = rows.length ? rows : priceStr ? [{ name: "Standard", hex: "#1e3a8a" }] : [];
        const variants = rowsOrDefault.map((row: ColorRow) => {
            const old = oldVariants.find((v: AnyObj) => (v.color || "").toLowerCase() === row.name.trim().toLowerCase());
            const base: AnyObj = old ? { ...old } : { color: row.name.trim(), images: image ? [{ url: image, alt: core.name }] : [], sizes: [] };
            base.color = row.name.trim();
            base.colorCode = row.hex || "";
            let sizes: AnyObj[] = (base.sizes || []).map((x: AnyObj) => ({ ...x }));
            if (priceStr && priceNum >= 0) {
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

        const bikeSpecs: Specs = { ...(item?.bikeSpecs || {}), ...specs, brochureUrl, gallery, listingStatus };
        PRICE_KEYS.forEach((k) => {
            const raw = String(specs[k] ?? "").trim();
            bikeSpecs[k] = raw === "" ? "" : Number(raw);
        });
        // drop values of fields that don't apply to this vehicle kind
        [...STAGE_2, ...STAGE_4, ...STAGE_5].forEach((g) => g.fields.filter((f) => !visible(f)).forEach((f) => (bikeSpecs[f.k] = "")));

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
                bikeSpecs,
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
                <h1 className="pcm-title">Update Product — Bike / Scooter</h1>
            </header>

            <nav className="pcm-stepper-wrap" aria-label="Update bike or scooter steps">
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
                {/* ---------- Stage 1: vehicle selection & pricing / summary on later steps ---------- */}
                {step === 1 ? (
                    <>
                        <Card title="Vehicle Selection">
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
                                            setSpec("bodyType", "");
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
                                    "bodyType",
                                    "Body Type",
                                    false,
                                    <select className="pcm-select" value={specs.bodyType} onChange={(e) => setSpec("bodyType", e.target.value)}>
                                        <option value="">Select Body Type</option>
                                        {(specs.bodyType && !bodyTypeOptions.includes(specs.bodyType) ? [...bodyTypeOptions, specs.bodyType] : bodyTypeOptions).map((o) => (
                                            <option key={o} value={o}>
                                                {o}
                                            </option>
                                        ))}
                                    </select>
                                )}
                                {wrap(
                                    "name",
                                    "Product / Variant Name",
                                    true,
                                    <>
                                        <input
                                            className="pcm-input"
                                            list="bsf-product-names"
                                            placeholder="e.g. Honda Activa Standard"
                                            value={core.name}
                                            onChange={(e) => setCoreField("name", e.target.value)}
                                        />
                                        <datalist id="bsf-product-names">
                                            {nameSuggestions.map((s) => (
                                                <option key={s} value={s} />
                                            ))}
                                        </datalist>
                                    </>
                                )}
                            </div>
                        </Card>
                        <Card title="Basic Pricing">
                            <div className="pcm-grid-4">{PRICE_FIELDS.map(renderField)}</div>
                            <div className="pcm-actions pcm-mt">{nextBtn}</div>
                        </Card>
                    </>
                ) : (
                    <Card title="Vehicle Selection">
                        <div className="pcm-summary">
                            {[
                                ["Vehicle Type", core.vehicleType],
                                ["Brand Name", brandName],
                                ["Model", modelName],
                                ["Body Type", specs.bodyType],
                                ["Product / Variant Name", core.name],
                            ].map(([l, v]) => (
                                <div key={l}>
                                    <div className="pcm-summary-label">{l}</div>
                                    <div className="pcm-summary-value">{v || "-"}</div>
                                </div>
                            ))}
                        </div>
                    </Card>
                )}

                {step === 2 && (
                    <>
                        {renderGroups(STAGE_2)}
                        {bottomActions}
                    </>
                )}
                {step === 3 && (
                    <>
                        {renderGroups(STAGE_3)}
                        {bottomActions}
                    </>
                )}
                {step === 4 && (
                    <>
                        {renderGroups(STAGE_4)}
                        {bottomActions}
                    </>
                )}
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
                                    label="Primary Two-Wheeler Image"
                                    required
                                    error={errors.image}
                                    accept="image/png,image/jpeg"
                                    hintText="(Max 5MB, JPG/PNG)"
                                    onFiles={onPrimary}
                                >
                                    <div className="pcm-thumbs">
                                        <div className="pcm-thumb">
                                            {image && <img src={image} alt="Primary two-wheeler" />}
                                            {image && (
                                                <button type="button" className="pcm-thumb-x" aria-label="Remove image" onClick={() => setImage("")}>
                                                    &times;
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </DropZone>

                                <DropZone label="Gallery Images" multiple accept="image/png,image/jpeg" hintText="(Max 5MB each, JPG/PNG)" onFiles={onGallery}>
                                    <p className="pcm-note">Side profile, console, headlight, underseat / engine angles.</p>
                                </DropZone>

                                <DropZone label="Official Brochure (PDF)" accept="application/pdf" hintText="(Optional, PDF up to 10MB)" onFiles={onBrochure}>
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
                                                <button type="button" className="pcm-thumb-x" aria-label="Remove image" onClick={() => setGallery((x) => x.filter((_, j) => j !== i))}>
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

                        <Card title="Color Variants">
                            <div className="tpf-colors">
                                {colors.length === 0 && <p className="pcm-note">No colour variants yet.</p>}
                                {colors.map((c, i) => (
                                    <div className="tpf-color-row" key={i}>
                                        <div className="pcm-field">
                                            <label className="pcm-label">Color Name</label>
                                            <input
                                                className="pcm-input"
                                                placeholder="e.g. Smoke Grey, Pearl Precious White"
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
                                        <button type="button" className="pcm-icon-btn" aria-label="Remove colour" onClick={() => setColors((x) => x.filter((_, j) => j !== i))}>
                                            &times;
                                        </button>
                                    </div>
                                ))}
                                <button type="button" className="pcm-btn pcm-btn-gold" onClick={() => setColors((x) => [...x, { name: "", hex: "#1e3a8a" }])}>
                                    + Add Color
                                </button>
                            </div>
                        </Card>

                        <Card title="Pros & Cons Highlights">
                            <div className="pcm-grid-3">
                                <TagInput label="Pros" placeholder="Type a pro and press Enter" values={specs.pros} onChange={(v) => setSpec("pros", v)} />
                                <TagInput label="Cons" placeholder="Type a con and press Enter" values={specs.cons} onChange={(v) => setSpec("cons", v)} />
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
                                    <label className="pcm-label">Status</label>
                                    <Segmented value={listingStatus} options={LISTING_STATUS} label="Status" onChange={(v: string) => setListingStatus(v as ListingStatus)} />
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