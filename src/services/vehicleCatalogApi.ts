/**
 * Vehicle catalog API client for the Store page.
 *
 * Only vehicles that were added by an Admin or a Business user are shown.
 * Nothing in here invents data: if a lister did not enter a value, the
 * normalised field stays empty and the UI simply does not render it.
 *
 * ---------------------------------------------------------------------------
 * Business  (SART-FE-2-Bussines, http://localhost:5000/api/business)
 *   GET /vehicles-catalog/products       all business new-vehicle products
 *   GET /vehicles-catalog/categories     vehicle type & brand
 *   GET /vehicles-catalog/subcategories  models
 *   -> called through the Next proxy  /api/business-catalog?resource=...
 *
 * Admin     (SART-AD-1-main, http://localhost:3005/AdminSart/api)
 *   GET /product/all                                  all admin new-vehicle products
 *   GET /products/sub-subcategory/:subsubcategoryId   products of one sub-subcategory
 *   GET /category/all                                 categories (type / brand lookup)
 * ---------------------------------------------------------------------------
 */
import type { UsedCarItem } from '@/components/tabs/store/usedCarsData';
import type { VehicleCategoryType } from '@/components/tabs/store/vehicleBrandsModelsData';

export const ADMIN_API_BASE = '/AdminSart/api';
export const BUSINESS_API_PROXY = '/api/business-catalog';
/** Where relative upload paths of business products are served from. */
const BUSINESS_ORIGIN = process.env.NEXT_PUBLIC_BUSINESS_ORIGIN || 'http://localhost:5000';

export type CatalogSource = 'admin' | 'business';
type Raw = Record<string, any>;

// ---------------------------------------------------------------------------
// GET helpers
// ---------------------------------------------------------------------------
async function getJson(url: string, signal?: AbortSignal): Promise<any | null> {
  try {
    const res = await fetch(url, { cache: 'no-store', signal });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/** Pull the array out of the usual `{ products | data | categories | ... }` envelopes. */
export function unwrapList(json: any): Raw[] {
  if (Array.isArray(json)) return json;
  if (!json || typeof json !== 'object') return [];
  const keys = ['products', 'vehicles', 'categories', 'subcategories', 'subCategories', 'items', 'results', 'data'];
  for (const k of keys) {
    const v = json[k];
    if (Array.isArray(v)) return v;
    if (v && typeof v === 'object') {
      const nested = unwrapList(v);
      if (nested.length) return nested;
    }
  }
  return [];
}

// Admin ------------------------------------------------------------------
export const fetchAdminProducts = (signal?: AbortSignal) =>
  getJson(`${ADMIN_API_BASE}/product/all`, signal).then(unwrapList);

export const fetchAdminProductsBySubSubcategory = (subsubcategoryId: string, signal?: AbortSignal) =>
  getJson(`${ADMIN_API_BASE}/products/sub-subcategory/${encodeURIComponent(subsubcategoryId)}`, signal).then(unwrapList);

export const fetchAdminCategories = (signal?: AbortSignal) =>
  getJson(`${ADMIN_API_BASE}/category/all`, signal).then(unwrapList);

// Business ---------------------------------------------------------------
const businessGet = (resource: 'products' | 'categories' | 'subcategories', signal?: AbortSignal) =>
  getJson(`${BUSINESS_API_PROXY}?resource=${resource}`, signal).then(unwrapList);

export const fetchBusinessProducts = (signal?: AbortSignal) => businessGet('products', signal);
export const fetchBusinessCategories = (signal?: AbortSignal) => businessGet('categories', signal);
export const fetchBusinessSubcategories = (signal?: AbortSignal) => businessGet('subcategories', signal);

// ---------------------------------------------------------------------------
// Small value helpers
// ---------------------------------------------------------------------------
function text(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  if (typeof v === 'object') {
    const o = v as Raw;
    return text(o.name ?? o.title ?? o.label ?? o.value ?? o.brandName ?? '');
  }
  return '';
}

function num(v: unknown): number | undefined {
  if (v === null || v === undefined || v === '') return undefined;
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'string') {
    const n = Number(v.replace(/[₹,\s]/g, '').replace(/km$/i, ''));
    return Number.isFinite(n) ? n : undefined;
  }
  return undefined;
}

function getPath(obj: Raw, path: string): unknown {
  return path.split('.').reduce<any>((acc, key) => (acc == null ? undefined : acc[key]), obj);
}

/** First non-empty value among candidate paths (supports `a.b.c`). */
function pick(obj: Raw, paths: string[]): unknown {
  for (const p of paths) {
    const v = getPath(obj, p);
    if (v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0)) return v;
  }
  return undefined;
}

const pickText = (obj: Raw, paths: string[]) => text(pick(obj, paths));
const pickNum = (obj: Raw, paths: string[]) => {
  for (const p of paths) {
    const n = num(getPath(obj, p));
    if (n !== undefined) return n;
  }
  return undefined;
};

const OBJECT_ID = /^[a-f0-9]{24}$/i;
const idOf = (v: unknown): string =>
  v && typeof v === 'object' ? String((v as Raw)._id ?? (v as Raw).id ?? '') : typeof v === 'string' ? v : '';

function titleCase(s: string): string {
  return s.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

// ---------------------------------------------------------------------------
// Category (vehicle type) detection - explicit fields win over the name
// ---------------------------------------------------------------------------
const TYPE_RULES: Array<[VehicleCategoryType, RegExp]> = [
  ['Bike', /bike|scooter|two.?wheeler|motorcycle|moped/],
  ['Truck', /truck|lorry|tipper|trailer|pickup|cargo/],
  ['Bus', /\bbus|coach|minibus|school\s*bus/],
  ['Van', /\bvan\b|tempo|minivan|traveller/],
  ['Tractor', /tractor|agri|harvester/],
  ['Auto', /\bauto\b|3.?wheeler|three.?wheeler|rickshaw|e-?rick/],
  ['Car', /\bcar\b|cars|suv|sedan|hatchback|muv|mpv|coupe|convertible/],
];

function classify(...parts: string[]): VehicleCategoryType | null {
  for (const part of parts) {
    const t = part.toLowerCase();
    if (!t) continue;
    for (const [cat, re] of TYPE_RULES) if (re.test(t)) return cat;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------
export function formatPrice(n: number): string {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Crore`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)} Lakh`;
  return `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function normalizeFuel(v: string): string {
  const t = v.toLowerCase();
  if (!t) return '';
  if (/electric|\bev\b|battery/.test(t)) return 'Electric';
  if (/cng/.test(t)) return 'CNG';
  if (/diesel/.test(t)) return 'Diesel';
  if (/petrol|gasoline/.test(t)) return 'Petrol';
  if (/hybrid/.test(t)) return 'Hybrid';
  return titleCase(v);
}

function normalizeTransmission(v: string): string {
  const t = v.toLowerCase();
  if (!t) return '';
  if (/manual|^mt$/.test(t)) return 'Manual';
  if (/auto|amt|cvt|dct|^at$/.test(t)) return 'Automatic';
  return titleCase(v);
}

function normalizeOwnership(v: string): string {
  const t = v.toLowerCase();
  if (!t) return '';
  if (/^1\b|first|single/.test(t)) return 'First owner';
  if (/^2\b|second/.test(t)) return 'Second owner';
  if (/^3|third|more/.test(t)) return 'Third owner or more';
  return titleCase(v);
}

function cabinLabel(v: string): string {
  if (!v) return '';
  if (/cabin/i.test(v)) return v;
  return /^\d+$/.test(v) ? `${v} Cabin` : v;
}

// ---------------------------------------------------------------------------
// Images
// ---------------------------------------------------------------------------
function imageUrl(v: unknown): string {
  if (!v) return '';
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'object') {
    const o = v as Raw;
    return imageUrl(o.url ?? o.secure_url ?? o.src ?? o.path ?? o.image ?? '');
  }
  return '';
}

function resolveImage(src: string, source: CatalogSource): string {
  if (!src) return '';
  if (/^(https?:|data:|blob:)/i.test(src)) return src;
  if (source === 'business' && /^\/?uploads\//i.test(src)) {
    return `${BUSINESS_ORIGIN}/${src.replace(/^\//, '')}`;
  }
  return src;
}

function collectImages(p: Raw, source: CatalogSource): string[] {
  const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : v ? [v] : []);
  const variants = list(p.variants).filter((x): x is Raw => !!x && typeof x === 'object');
  const all = [
    ...list(p.image),
    ...list(p.featuredImage),
    ...list(p.thumbnail),
    ...list(p.images),
    ...list(p.galleryImages),
    ...list(p.photos),
    ...variants.flatMap((v) => list(v.images)),
  ]
    .map(imageUrl)
    .map((s) => resolveImage(s, source))
    .filter(Boolean);
  return Array.from(new Set(all));
}

// ---------------------------------------------------------------------------
// Normalisation: raw Admin / Business product  ->  UsedCarItem
// ---------------------------------------------------------------------------
export interface CatalogLookups {
  /** category/subcategory _id -> raw doc (Admin categories + Business categories & models). */
  byId: Map<string, Raw>;
}

export function buildLookups(...lists: Raw[][]): CatalogLookups {
  const byId = new Map<string, Raw>();
  lists.flat().forEach((d) => {
    const id = idOf(d);
    if (id) byId.set(id, d);
  });
  return { byId };
}

const INACTIVE_STATUS = /^(deleted|inactive|archived|rejected)$/i;

function isListed(p: Raw): boolean {
  if (p.isActive === false || p.active === false || p.isDeleted === true || p.deleted === true) return false;
  return !INACTIVE_STATUS.test(text(p.status));
}

export function normalizeProduct(
  p: Raw,
  source: CatalogSource,
  lookups: CatalogLookups,
  index: number
): UsedCarItem {
  const specs: Raw = p.specs && typeof p.specs === 'object' ? p.specs : {};
  const doc = (v: unknown): Raw | undefined => {
    if (v && typeof v === 'object' && !Array.isArray(v)) return v as Raw;
    const hit = typeof v === 'string' ? lookups.byId.get(v) : undefined;
    return hit;
  };

  const categoryDoc = doc(p.categoryId ?? p.category ?? p.vehicleTypeId);
  const subDoc = doc(p.subcategoryId ?? p.subCategoryId ?? p.subcategory ?? p.modelId);
  const subSubDoc = doc(p.subsubcategoryId ?? p.subSubcategoryId ?? p.subsubcategory);

  const nameFromDoc = (d?: Raw) => (d ? text(d.name ?? d.title ?? d.label) : '');
  const categoryName = nameFromDoc(categoryDoc) || (typeof p.category === 'string' && !OBJECT_ID.test(p.category) ? p.category : '');
  const subName = nameFromDoc(subDoc);

  // ---- identity ----
  const brand =
    pickText(p, ['brand', 'brandName', 'make', 'manufacturer', 'specs.brand']) ||
    text(categoryDoc?.brand ?? categoryDoc?.brandName) ||
    nameFromDoc(subSubDoc);
  const model =
    pickText(p, ['name', 'model', 'modelName', 'title']) || subName || '';

  // ---- vehicle type: explicit fields first, name last ----
  const explicitType = pickText(p, ['vehicleType', 'type', 'specs.vehicleType', 'specs.category']) ||
    text(categoryDoc?.vehicleType ?? categoryDoc?.type ?? categoryDoc?.categoryType);
  // Unclassifiable listings stay '' (shown under "All Vehicles" only) instead of being guessed as cars.
  const vehicleCategory =
    classify(explicitType, categoryName, nameFromDoc(subSubDoc), pickText(p, ['bodyType', 'specs.bodyType'])) ??
    classify(model, subName, pickText(p, ['slug'])) ??
    '';
  const typeLabel = explicitType || categoryName;

  // ---- specs ----
  const fuel = normalizeFuel(pickText(p, ['fuelType', 'fuel', 'specs.fuelType', 'specs.fuel']));
  const transmission = normalizeTransmission(
    pickText(p, ['transmission', 'gearbox', 'specs.transmission', 'specs.gearbox'])
  );
  const seats = pickNum(p, ['seats', 'seatingCapacity', 'seatCapacity', 'specs.seats', 'specs.seatingCapacity']) ?? 0;
  const cabin = cabinLabel(pickText(p, ['cabin', 'cabinType', 'specs.cabin', 'specs.cabinType']));
  const bodyType = pickText(p, ['bodyType', 'specs.bodyType']) || typeLabel;
  const seatType = pickText(p, ['seatType', 'specs.seatType']);

  const yearRaw = pickNum(p, ['year', 'modelYear', 'manufacturingYear', 'specs.year', 'specs.modelYear']);
  const year = yearRaw && yearRaw >= 1950 && yearRaw <= 2100 ? Math.round(yearRaw) : 0;
  const kmsRaw = pickNum(p, ['km', 'kms', 'kmsDriven', 'kmDriven', 'odometer', 'specs.km', 'specs.kmsDriven']);
  const kms = kmsRaw !== undefined && kmsRaw >= 0 ? kmsRaw : 0;

  // ---- price: same lookup order the compare hub uses ----
  const variants: Raw[] = Array.isArray(p.variants) ? p.variants.filter((v: unknown) => v && typeof v === 'object') : [];
  const firstVariant = variants[0];
  const firstSize: Raw | undefined = Array.isArray(firstVariant?.sizes) ? firstVariant.sizes[0] : undefined;
  const priceCandidates = [
    num(p.price),
    num(p.exShowroomPrice),
    num(p.sellingPrice),
    num(specs.exShowroomPrice),
    num(specs.onRoadPrice),
    num(firstVariant?.price),
    num(firstSize?.finalPrice),
    num(firstSize?.price),
  ];
  const rawPrice = priceCandidates.find((n): n is number => n !== undefined && n > 0) ?? 0;

  // ---- images ----
  const images = collectImages(p, source);

  // ---- ownership / location / rto ----
  const ownership = normalizeOwnership(pickText(p, ['ownership', 'owner', 'ownerType', 'owners', 'specs.ownership']));
  const location = pickText(p, ['city', 'location', 'locationName', 'address.city', 'address', 'businessId.city', 'business.city']);
  const rto = pickText(p, ['rto', 'rtoCode', 'registrationNumber', 'specs.rto']);
  const rtoState = pickText(p, ['rtoState', 'registrationState', 'state', 'address.state']);

  // ---- emi: listed value only, or a plain price/60 estimate when there is a real price ----
  const listedEmi = num(p.emi);
  const emi =
    listedEmi !== undefined && listedEmi > 0
      ? `₹${Math.round(listedEmi).toLocaleString('en-IN')}/m`
      : rawPrice >= 10000
        ? `₹${Math.round(rawPrice / 60).toLocaleString('en-IN')}/m`
        : '';

  const rawId = String(p._id ?? p.id ?? p.slug ?? `${source}-${index}`);
  const sellerName = pickText(p, [
    'sellerName', 'dealerName', 'businessName', 'business.businessName', 'business.name',
    'businessId.businessName', 'businessId.name', 'seller.name', 'vendor.name',
  ]);

  return {
    id: source === 'business' ? `biz-${rawId}` : rawId,
    detailKey: rawId,
    source,
    vehicleCategory,
    name: `${brand && !model.toLowerCase().startsWith(brand.toLowerCase()) ? `${brand} ` : ''}${model}`.trim(),
    brand,
    model,
    year,
    hasYear: year > 0,
    variant: pickText(p, ['variant', 'specs.variant']) || text(firstVariant?.size ?? firstVariant?.label ?? firstVariant?.name),
    price: rawPrice > 0 ? formatPrice(rawPrice) : 'Price on request',
    rawPrice,
    hasPrice: rawPrice > 0,
    emi,
    kms,
    kmsDisplay: `${kms.toLocaleString('en-IN')} km`,
    hasKms: kmsRaw !== undefined,
    fuel,
    transmission,
    rto,
    rtoState,
    bodyType,
    ownership,
    sellerType: source === 'admin' ? 'Admin Listed' : 'Business Listed',
    partnerTag: source === 'admin' ? 'Admin Added' : 'Business Added',
    seats,
    seatType: seatType || undefined,
    cabin: cabin || undefined,
    badges: [],
    location,
    images,
    sellerDetails: {
      name: sellerName || (source === 'admin' ? 'SART Admin' : 'Business Partner'),
      phone: pickText(p, ['sellerPhone', 'phone', 'contactNumber', 'business.phone', 'businessId.phone']),
      type: source === 'admin' ? 'Admin Listing' : 'Business Listing',
      verified: false,
      rating: 0,
      address: location,
      inspectionScore: '',
    },
    isCertified: p.isCertified === true || p.certified === true,
    isPriceDrop: false,
    isLuxury: false,
  };
}

// ---------------------------------------------------------------------------
// One call for the Store page
// ---------------------------------------------------------------------------
export interface CatalogLoadResult {
  vehicles: UsedCarItem[];
  adminLoaded: boolean;
  businessLoaded: boolean;
}

export async function loadCatalogVehicles(signal?: AbortSignal): Promise<CatalogLoadResult> {
  const [adminRes, adminCats, bizRes, bizCats, bizSubs] = await Promise.all([
    getJson(`${ADMIN_API_BASE}/product/all`, signal),
    getJson(`${ADMIN_API_BASE}/category/all`, signal),
    getJson(`${BUSINESS_API_PROXY}?resource=products`, signal),
    getJson(`${BUSINESS_API_PROXY}?resource=categories`, signal),
    getJson(`${BUSINESS_API_PROXY}?resource=subcategories`, signal),
  ]);

  const lookups = buildLookups(unwrapList(adminCats), unwrapList(bizCats), unwrapList(bizSubs));

  const build = (list: Raw[], source: CatalogSource) =>
    list.filter(isListed).map((p, i) => normalizeProduct(p, source, lookups, i));

  const admin = build(unwrapList(adminRes), 'admin');
  const business = build(unwrapList(bizRes), 'business');

  const seen = new Set<string>();
  const vehicles = [...admin, ...business].filter((v) => {
    if (seen.has(v.id)) return false;
    seen.add(v.id);
    return true;
  });

  return { vehicles, adminLoaded: adminRes !== null, businessLoaded: bizRes !== null };
}
