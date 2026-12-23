'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSartStore } from '@/store/useSartStore';

interface AdminVehicleProduct {
  _id?: string;
  id?: string;
  name?: string;
  productName?: string;
  brand?: string;
  brandName?: string;
  vehicleBrand?: string;
  model?: string;
  brandModel?: string;
  vehicleModel?: string;
  slug?: string;
  vehicleType?: string;
  category?: string | { name?: string };
  fuelType?: string;
  price?: number | string;
  priceMin?: number | string;
  image?: string | { url?: string };
  featuredImage?: string | { url?: string };
  galleryImages?: unknown;
  exteriorImages?: unknown;
  sideProfileImages?: unknown;
  interiorImages?: unknown;
  categorizedImages?: unknown;
  variants?: Array<Record<string, unknown>>;
  pricing?: Record<string, unknown>;
  specifications?: Record<string, unknown>;
  specs?: Record<string, unknown>;
  businessTier?: string;
  [key: string]: unknown;
}

function slugify(value: string): string {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/\+/g, '-plus-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getProductImage(value: unknown): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    for (const item of value) {
      const url = getProductImage(item);
      if (url) return url;
    }
  }
  if (value && typeof value === 'object' && 'url' in value) {
    return typeof (value as { url?: unknown }).url === 'string' ? (value as { url: string }).url : '';
  }
  return '';
}

function collectNestedImages(obj: unknown): string[] {
  if (!obj) return [];
  if (typeof obj === 'string') return [obj];
  if (Array.isArray(obj)) return obj.flatMap(collectNestedImages);
  if (typeof obj === 'object') return Object.values(obj as Record<string, unknown>).flatMap(collectNestedImages);
  return [];
}

function getProductImages(product: AdminVehicleProduct): string[] {
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const variantImages = variants.flatMap((v) =>
    v && typeof v === 'object' && 'images' in v ? collectNestedImages(v.images) : []
  );
  const specsObj = product.specs && typeof product.specs === 'object' ? product.specs : {};
  const topCatImages = collectNestedImages(product.categorizedImages).filter(Boolean);
  const specCatImages = collectNestedImages(specsObj.categorizedImages).filter(Boolean);
  const catImages = topCatImages.length > 0 ? topCatImages : specCatImages;

  const topDirectImages = [
    ...collectNestedImages(product.exteriorImages),
    ...collectNestedImages(product.sideProfileImages),
    ...collectNestedImages(product.interiorImages),
  ].filter(Boolean);
  const specDirectImages = [
    ...collectNestedImages(specsObj.exteriorImages),
    ...collectNestedImages(specsObj.sideProfileImages),
    ...collectNestedImages(specsObj.interiorImages),
  ].filter(Boolean);
  const directSlotImages = topDirectImages.length > 0 ? topDirectImages : specDirectImages;
  const slotImages = catImages.length > 0 ? catImages : directSlotImages;

  if (slotImages.length > 0) {
    return [...slotImages, ...variantImages.filter(Boolean)];
  }

  return Array.from(
    new Set(
      [
        getProductImage(product.image),
        getProductImage(product.featuredImage),
        ...collectNestedImages(product.images),
        ...collectNestedImages(product.galleryImages),
        getProductImage(specsObj.image),
        getProductImage(specsObj.featuredImage),
        ...collectNestedImages(specsObj.images),
        ...collectNestedImages(specsObj.galleryImages),
        ...variantImages,
      ].filter(Boolean)
    )
  );
}

function getNumericPrice(product: AdminVehicleProduct): number {
  const raw =
    product.price ??
    product.priceMin ??
    product.pricing?.exShowroomMin ??
    product.specs?.exShowroomPrice ??
    0;
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  const cleaned = Number(String(raw).replace(/[^0-9.]/g, ''));
  return Number.isFinite(cleaned) ? cleaned : 0;
}

function formatPriceLabel(product: AdminVehicleProduct): string {
  const n = getNumericPrice(product);
  if (n > 0) return `₹${n.toLocaleString('en-IN')}`;
  return 'Price on request';
}

function toDisplayLabel(value: string): string {
  return value
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .trim();
}

function getProductDetailRows(value: unknown, prefix = ''): Array<[string, string]> {
  if (value === null || value === undefined || value === '') return [];
  if (typeof value === 'string' && value.trim().startsWith('data:image/')) return [];
  if (typeof value === 'boolean' || typeof value === 'number' || typeof value === 'string') {
    return [[toDisplayLabel(prefix), String(value)]];
  }
  if (Array.isArray(value)) {
    const primitiveValues = value.filter(
      (item) => ['string', 'number', 'boolean'].includes(typeof item) && !String(item).trim().startsWith('data:image/')
    );
    if (primitiveValues.length === value.length && primitiveValues.length > 0) {
      return [[toDisplayLabel(prefix), primitiveValues.join(', ')]];
    }
    return value.flatMap((item, index) => getProductDetailRows(item, `${prefix} ${index + 1}`.trim()));
  }
  if (typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) => {
      if (
        /^(?:_id|id|__v|createdAt|updatedAt|image|images|galleryImages|categorizedImages|exteriorImages|sideProfileImages|interiorImages|heroTransparent|exteriorGallery|interiorGallery|outsideThreeQuarter|outsideExterior|cockpitCloseUp|insideInterior|url|slug)$/i.test(
          key
        )
      ) {
        return [];
      }
      return getProductDetailRows(child, prefix ? `${prefix} ${key}` : key);
    });
  }
  return [];
}

function getVehicleTitle(p: AdminVehicleProduct): string {
  const brand = String(p.brand || p.brandName || p.vehicleBrand || '').trim();
  const model = String(p.name || p.productName || p.model || p.brandModel || p.vehicleModel || 'Vehicle').trim();
  if (brand && model.toLowerCase().startsWith(brand.toLowerCase())) return model;
  return `${brand} ${model}`.trim();
}

function getTypeText(p: AdminVehicleProduct): string {
  const cat = p.category && typeof p.category === 'object' ? (p.category as { name?: string }).name : p.category;
  return [p.vehicleType, cat, p.specs?.vehicleType, p.specs?.category].filter(Boolean).join(' ').toLowerCase();
}

export default function NewVehicleDetailView({ slug }: { slug: string }) {
  const router = useRouter();
  const { addToCart } = useSartStore();
  const [products, setProducts] = useState<AdminVehicleProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [show360, setShow360] = useState(false);
  const [showPriceBreakup, setShowPriceBreakup] = useState(false);
  const [city, setCity] = useState('Ward 33');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedCity = localStorage.getItem('sart_user_location');
      if (savedCity) setCity(savedCity);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    Promise.allSettled([
      fetch('/AdminSart/api/product/all', { signal: controller.signal, cache: 'no-store' }).then((r) =>
        r.ok ? r.json() : Promise.reject(r.status)
      ),
      fetch('http://localhost:5000/api/business/vehicles-catalog/products', {
        signal: controller.signal,
        cache: 'no-store',
      }).then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
      fetch('/api/used-vehicles', { signal: controller.signal, cache: 'no-store' }).then((r) =>
        r.ok ? r.json() : Promise.reject(r.status)
      ),
    ])
      .then(([adminRes, bizRes, usedRes]) => {
        const adminList: AdminVehicleProduct[] =
          adminRes.status === 'fulfilled'
            ? Array.isArray(adminRes.value?.products)
              ? adminRes.value.products
              : Array.isArray(adminRes.value?.data)
                ? adminRes.value.data
                : Array.isArray(adminRes.value)
                  ? adminRes.value
                  : []
            : [];

        const bizRaw: AdminVehicleProduct[] =
          bizRes.status === 'fulfilled'
            ? Array.isArray(bizRes.value?.products)
              ? bizRes.value.products
              : Array.isArray(bizRes.value?.data)
                ? bizRes.value.data
                : Array.isArray(bizRes.value)
                  ? bizRes.value
                  : []
            : [];

        const primaryBiz = bizRaw.filter(
          (p) => String(p?.businessTier || '').toUpperCase() === 'PRIMARY'
        );

        const usedRaw: any[] =
          usedRes.status === 'fulfilled' && Array.isArray(usedRes.value?.data)
            ? usedRes.value.data
            : [];

        const mappedUsed: AdminVehicleProduct[] = usedRaw.map((u: any) => ({
          id: u.vehicleId,
          _id: u.vehicleId,
          slug: slugify(u.model || u.vehicleName || u.vehicleId),
          name: u.vehicleName || `${u.brand || ''} ${u.model || ''}`.trim(),
          brand: u.brand || 'Used',
          model: u.model || u.vehicleName || '',
          vehicleType: u.vehicleType || 'Car',
          fuelType: u.fuelType || 'Petrol',
          price: Number(u.expectedPrice || 0),
          images:
            Array.isArray(u.photoUrls) && u.photoUrls.length > 0
              ? u.photoUrls
              : ['https://images.unsplash.com/photo-1549317661-bd82c8377279?auto=format&fit=crop&w=800&q=80'],
          specifications: {
            ...(u.description ? { Description: u.description } : {}),
            ...(u.purchasedOn ? { 'Purchased On': u.purchasedOn } : {}),
            ...(u.seatingCapacity ? { 'Seating Capacity': u.seatingCapacity } : {}),
            'Owner Name': u.ownerName || 'Verified Owner',
            'User ID': u.userId || 'N/A',
            'Plate Number': u.plateNumber || 'N/A',
            'RC Number': u.rcNumber || 'N/A',
            'Kilometers Traveled': `${Number(u.kilometersTraveled || 0).toLocaleString('en-IN')} km`,
            Variant: u.modelVariant || 'Standard',
            City: u.city || 'Chennai',
            'Approval ID': u.vehicleId,
          },
        }));

        setProducts([...adminList, ...primaryBiz, ...mappedUsed]);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, []);

  const decodedSlug = useMemo(() => slugify(decodeURIComponent(slug || '')), [slug]);

  const vehicle = useMemo(() => {
    if (!products.length) return null;
    return (
      products.find((p) => {
        const candidates = [
          p.slug,
          p.name,
          p.productName,
          p.model,
          p.brandModel,
          p.vehicleModel,
          getVehicleTitle(p),
          p._id,
          p.id,
        ]
          .filter(Boolean)
          .map((x) => slugify(String(x)));
        return candidates.includes(decodedSlug);
      }) || null
    );
  }, [products, decodedSlug]);

  useEffect(() => {
    const id = vehicle?._id;
    if (!id || !/^[a-fA-F0-9]{24}$/.test(String(id))) return;
    if ((Array.isArray(vehicle.galleryImages) && vehicle.galleryImages.length > 0) || vehicle.categorizedImages) return;
    const controller = new AbortController();
    fetch(`/AdminSart/api/product/${id}`, { signal: controller.signal, cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        const full = res?.product || res?.data;
        if (full && full._id) {
          setProducts((prev) => prev.map((p) => (String(p._id) === String(full._id) ? { ...p, ...full } : p)));
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [vehicle?._id, vehicle?.galleryImages, vehicle?.categorizedImages]);

  const relatedVehicles = useMemo(() => {
    if (!vehicle) return [];
    const targetType = getTypeText(vehicle);
    const targetId = String(vehicle._id || vehicle.id || getVehicleTitle(vehicle));
    return products
      .filter((p) => String(p._id || p.id || getVehicleTitle(p)) !== targetId)
      .filter((p) => {
        const pt = getTypeText(p);
        if (!targetType || !pt) return true;
        if (/bike|scoot/.test(targetType)) return /bike|scoot/.test(pt);
        if (/car|suv/.test(targetType)) return /car|suv/.test(pt);
        if (/bus|coach/.test(targetType)) return /bus|coach/.test(pt);
        if (/truck|lorr|tipper/.test(targetType)) return /truck|lorr|tipper/.test(pt);
        return pt === targetType;
      })
      .slice(0, 4);
  }, [products, vehicle]);

  const uniqueSpecs = useMemo(() => {
    if (!vehicle) return [];
    const rows = Object.entries(vehicle)
      .filter(
        ([key]) =>
          !/^(?:_id|id|__v|createdAt|updatedAt|slug|image|images|galleryImages|categorizedImages|exteriorImages|sideProfileImages|interiorImages|variants|specs|categoryId|subcategoryId|subCategoryId|available|isDeleted|discountPercentage|publishStatus|speciality|source|businessTier|ownerId|ownerName|businessId|createdBy|updatedBy)$/i.test(
            key
          )
      )
      .flatMap(([key, value]) => {
        const cleanPrefix = /^(?:specifications|pricing)$/i.test(key) ? '' : key;
        return getProductDetailRows(value, cleanPrefix);
      });

    const seen = new Set<string>();
    return rows
      .map(([label, value]): [string, string] => {
        let cleanLabel = label.replace(
          /^(?:Performance And Dimensions|Engine Transmission And Chassis|Ergonomics Console And Lighting|Brakes Tyres And Safety|Headline Specs And Performance|Engine Transmission And Dimensions|Sunroof Comfort And Infotainment|Camera Safety And Adas|Payload Gvw And Axle|Engine Gearbox Suspension And Dimensions|Cabin Comfort And Load Body|Braking Telematics And Safety|Capacity Dimensions And Fuel|Engine Powertrain And Suspension|Body Hvac And Passenger Comfort|Braking Safety And Compliance)\s+/i,
          ''
        );
        if (/^price min$/i.test(cleanLabel)) cleanLabel = 'Ex Showroom Min';
        else if (/^price max$/i.test(cleanLabel)) cleanLabel = 'Ex Showroom Max';
        else if (/^on road price$/i.test(cleanLabel)) cleanLabel = 'On Road Estimate';
        return [cleanLabel, value];
      })
      .filter(([label, value]) => {
        if (/^min price$/i.test(label)) return false;
        const lk = label.toLowerCase();
        const nk = `${lk}::${value.toLowerCase()}`;
        if (seen.has(lk) || seen.has(nk)) return false;
        seen.add(lk);
        seen.add(nk);
        return true;
      });
  }, [vehicle]);

  const flashToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  if (loading) {
    return (
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '40px 24px', color: '#475569' }}>
        Loading vehicle details...
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div style={{ maxWidth: 960, margin: '40px auto', padding: '32px 24px', background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', textAlign: 'center' }}>
        <h2 style={{ margin: '0 0 8px', color: '#0f172a' }}>Vehicle not found</h2>
        <p style={{ color: '#64748b', marginBottom: 20 }}>
          This vehicle may have been removed or is not published.
        </p>
        <button
          type="button"
          onClick={() => router.push('/store')}
          style={{ padding: '10px 20px', borderRadius: 8, border: 'none', background: '#f97316', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
        >
          Back to Store
        </button>
      </div>
    );
  }

  const title = getVehicleTitle(vehicle);
  const images = getProductImages(vehicle);
  const activeImg = images[activeImageIdx % Math.max(images.length, 1)] || '';
  const priceNum = getNumericPrice(vehicle);
  const priceLabel = formatPriceLabel(vehicle);

  const handleCartAction = (goToCart: boolean) => {
    addToCart({
      id: String(vehicle._id || vehicle.id || slugify(title)),
      name: title,
      price: priceNum,
      originalPrice: priceNum,
      icon: /bike|scoot/.test(getTypeText(vehicle)) ? 'fa-motorcycle' : 'fa-car-side',
      image: activeImg || undefined,
      quantity: 1,
      category: String(vehicle.vehicleType || 'New Vehicle'),
      brand: String(vehicle.brand || vehicle.brandName || ''),
      description: String(vehicle.description || ''),
      inStock: true,
    });
    if (goToCart) {
      router.push('/home/cart');
    } else {
      flashToast(`Added ${title} to Cart`);
    }
  };

  return (
    <div style={{ maxWidth: 1220, margin: '0 auto', padding: '20px 24px 48px', background: '#ffffff' }}>
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1000, background: '#0f172a', color: '#fff', padding: '10px 18px', borderRadius: 10, fontSize: 13, fontWeight: 600, boxShadow: '0 8px 24px rgba(0,0,0,0.2)' }}>
          {toast}
        </div>
      )}

      {/* Top Back Bar */}
      <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <button
          type="button"
          onClick={() => router.back()}
          style={{ padding: '7px 14px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#f8fafc', color: '#0f172a', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
        >
          &larr; Back to Store
        </button>
        <span style={{ fontSize: 12.5, color: '#64748b', fontWeight: 600 }}>
          {String(vehicle.vehicleType || 'New Vehicle')}
        </span>
      </div>

      {/* IMAGE 2 HERO SECTION */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.35fr) minmax(0, 1fr)', gap: 28, alignItems: 'start', marginBottom: 28 }}>
        <div>
          <div style={{ border: '1px solid #e2e8f0', borderRadius: 14, background: '#f8fafc', height: 340, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' }}>
            {activeImg ? (
              <img
                src={activeImg}
                alt={title}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  padding: 12,
                  transform: show360 ? 'rotateY(180deg)' : 'none',
                  transition: 'transform 0.45s ease',
                }}
              />
            ) : (
              <span style={{ color: '#94a3b8', fontSize: 14 }}>No image available</span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setShow360((v) => !v)}
              style={{ padding: '6px 14px', borderRadius: 8, border: '1px solid #cbd5e1', background: show360 ? '#0f172a' : '#ffffff', color: show360 ? '#ffffff' : '#0f172a', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}
            >
              360 View
            </button>
            {images.map((img, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActiveImageIdx(i)}
                style={{
                  width: 58,
                  height: 44,
                  borderRadius: 8,
                  border: i === activeImageIdx ? '2px solid #ea580c' : '1px solid #e2e8f0',
                  overflow: 'hidden',
                  background: '#f8fafc',
                  padding: 2,
                  cursor: 'pointer',
                }}
              >
                <img src={img} alt={`${title} ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              </button>
            ))}
          </div>
        </div>

        <div style={{ paddingTop: 6 }}>
          <h1 style={{ margin: '0 0 8px', fontSize: 28, fontWeight: 800, color: '#0f172a' }}>{title}</h1>
          <div style={{ fontSize: 13.5, color: '#64748b', marginBottom: 16 }}>
            {String(vehicle.description || 'No rating information provided')}
          </div>

          <div style={{ fontSize: 26, fontWeight: 800, color: '#0f172a', marginBottom: 10 }}>{priceLabel}</div>

          <button
            type="button"
            onClick={() => setShowPriceBreakup((v) => !v)}
            style={{ background: 'none', border: 'none', padding: 0, color: '#2563eb', fontSize: 13.5, fontWeight: 600, cursor: 'pointer', marginBottom: 14, display: 'block' }}
          >
            View On-Road Price Breakup
          </button>

          {showPriceBreakup && (
            <div style={{ marginBottom: 14, padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', fontSize: 12.5, color: '#334155', display: 'grid', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Ex-Showroom Price</span>
                <strong>{priceLabel}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Estimated On-Road ({city})</span>
                <strong>{String(vehicle.pricing?.onRoadEstimate || vehicle.onRoadPrice || priceLabel)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Starting EMI</span>
                <strong>{String(vehicle.pricing?.startingEmi || vehicle.startingEmi || 'Contact Dealer')}</strong>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <span style={{ fontSize: 13.5, color: '#64748b' }}>On Road Price in</span>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              style={{ border: '1px solid #cbd5e1', borderRadius: 8, padding: '6px 12px', fontSize: 13, color: '#2563eb', fontWeight: 600, background: '#fff' }}
            >
              {['Ward 33', 'Chennai', 'Bengaluru', 'Hyderabad', 'Delhi', 'Mumbai'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div style={{ color: '#2563eb', fontSize: 13.5, fontWeight: 600, marginBottom: 18 }}>
            Explore EMI options &rsaquo; {String(vehicle.pricing?.startingEmi || vehicle.startingEmi || '')}
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => handleCartAction(true)}
              style={{ padding: '12px 26px', borderRadius: 10, border: 'none', background: '#ea580c', color: '#fff', fontSize: 14.5, fontWeight: 700, cursor: 'pointer' }}
            >
              View Offers
            </button>
            <button
              type="button"
              onClick={() => handleCartAction(false)}
              style={{ padding: '12px 20px', borderRadius: 10, border: '1px solid #cbd5e1', background: '#fff', color: '#0f172a', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}
            >
              Add to Cart
            </button>
          </div>
        </div>
      </div>

      {/* IMAGE 3 COMPLETE SPECIFICATIONS AND DETAILS */}
      <div style={{ border: '1px solid #e2e8f0', borderRadius: 14, padding: 20, marginBottom: 28, background: '#ffffff' }}>
        <h2 style={{ margin: '0 0 14px', fontSize: 20, fontWeight: 800, color: '#0f172a' }}>
          Complete specifications and details
        </h2>
        {uniqueSpecs.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
            {uniqueSpecs.map(([label, value]) => (
              <div key={label} style={{ border: '1px solid #f1f5f9', borderRadius: 8, padding: '10px 12px', background: '#f8fafc' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 4 }}>
                  {label}
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', wordBreak: 'break-word' }}>
                  {value}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>No additional specifications added.</p>
        )}
      </div>

      {/* RELATED VEHICLES */}
      {relatedVehicles.length > 0 && (
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 14, padding: 20, background: '#ffffff' }}>
          <h2 style={{ margin: '0 0 14px', fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
            Related Vehicles
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
            {relatedVehicles.map((rel) => {
              const relTitle = getVehicleTitle(rel);
              const relSlug = slugify(String(rel.slug || relTitle || rel._id || 'vehicle'));
              const relImg = getProductImages(rel)[0] || '';
              return (
                <div
                  key={String(rel._id || rel.id || relSlug)}
                  onClick={() => router.push(`/store/newvehicle/${relSlug}`)}
                  style={{ border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden', background: '#fff', cursor: 'pointer' }}
                >
                  <div style={{ height: 140, background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 8 }}>
                    {relImg && <img src={relImg} alt={relTitle} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />}
                  </div>
                  <div style={{ padding: 12 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>{relTitle}</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#ea580c', marginTop: 4 }}>{formatPriceLabel(rel)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
