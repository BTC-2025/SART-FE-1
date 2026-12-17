'use client';

import React, { useEffect, useState } from 'react';
import { fetchAdminProducts, fetchBusinessProducts } from '@/services/vehicleCatalogApi';
import CarCompareDetailView from './CarCompareDetailView';
import { UsedCarItem } from './usedCarsData';

interface StoreCompareHubProps {
  showToast: (msg: string) => void;
  userLocationCity?: string;
  setActiveHubTab?: (tab: any) => void;
  compareSelectedVehicles?: UsedCarItem[];
  setCompareSelectedVehicles?: React.Dispatch<React.SetStateAction<UsedCarItem[]>>;
  openComparePickerForSlot?: (slotIndex: number) => void;
  isComparePickerOpen?: boolean;
  setIsComparePickerOpen?: (open: boolean) => void;
  activeCompareSlot?: number;
  fullVehiclePool?: UsedCarItem[];
  handleSelectVehicleForCompare?: (v: UsedCarItem) => void;
  onAddToCart?: (v: UsedCarItem) => void;
  onBookNow?: (v: UsedCarItem) => void;
}

type AdminVehicleProduct = Record<string, unknown>;

interface CompareVehicleDetail {
  id: string;
  name?: string;
  brand: string;
  model: string;
  price: string;
  image: string;
  altImage?: string;
  isTruck?: boolean;
  adminProduct?: AdminVehicleProduct;
}

const NAV_CATEGORIES = [
  'Bikes & Scooters',
  'Cars & SUVs',
  'Buses',
  'Trucks / Lorries',
  '3-Wheelers',
];

const PRICE_RANGES = [
  '₹ 30,000 - 50,000',
  '₹ 50,000 - 70,000',
  '₹ 70,000 - 1 Lakh',
  '₹ 1 Lakh - 2 Lakh',
  '₹ 2 Lakh - 5 Lakh',
  'Above ₹ 5 Lakh',
];

const PRICE_RANGE_LIMITS: Array<[number, number]> = [
  [30000, 50000],
  [50000, 70000],
  [70000, 100000],
  [100000, 200000],
  [200000, 500000],
  [500000, Number.POSITIVE_INFINITY],
];

function getVehiclePriceBounds(price: string): [number, number] | null {
  const normalizedPrice = price.replace(/,/g, '');
  const amountStrings = normalizedPrice.match(/\d+(?:\.\d+)?/g);
  if (!amountStrings?.length) return null;
  const multiplier = /crore|cr\b/i.test(normalizedPrice)
    ? 10000000
    : /lakh|lac\b/i.test(normalizedPrice)
      ? 100000
      : 1;
  const amounts = amountStrings.map((amount) => Number(amount) * multiplier);
  return [Math.min(...amounts), Math.max(...amounts)];
}

const POPULAR_BRANDS = [
  'Honda', 'Hyundai', 'Mahindra', 'Maruti Suzuki', 'Tata Motors',
  'Kia', 'Citroen', 'MG', 'Skoda', 'Toyota',
  'Bajaj', 'Audi', 'Bentley', 'BMW',
];

const BRAND_LOGO_MAP: Record<string, string> = {
  Honda: '/images/brands/honda.png',
  Hyundai: '/images/brands/hyundai.png',
  Mahindra: '/images/brands/mahindra.png',
  'Maruti Suzuki': '/images/brands/maruti-suzuki.png',
  'Tata Motors': '/images/brands/tata-motors.png',
  Kia: '/images/brands/kia.png',
  Citroen: '/images/brands/citroen.png',
  MG: '/images/brands/mg.png',
  Skoda: '/images/brands/skoda.jpg',
  Toyota: '/images/brands/toyota.png',
  Bajaj: '/images/brands/bajaj.png',
  Audi: '/images/brands/audi.jpg',
  Bentley: '/images/brands/bentley.jpg',
  BMW: '/images/brands/bmw.png',
};

const PUBLIC_BIKES = [
  { id: 'komaki-xone', brand: 'Komaki', model: 'X One', price: '39,999', image: '/bikes/komaki-xone.jpg' },
  { id: 'yakuza-rubie', brand: 'Yakuza', model: 'Rubie', price: '40,320', image: '/bikes/yakuza-rubie.jpg' },
  { id: 'komaki-xgtkm', brand: 'Komaki', model: 'XGT KM', price: '45,999', image: '/bikes/komaki-xgtkm.jpg' },
  { id: 'hero-splendor', brand: 'Hero', model: 'Splendor+', price: '75,441', image: '/bikes/hero-splendor.jpg' },
  { id: 'honda-sp125', brand: 'Honda', model: 'SP 125', price: '86,017', image: '/bikes/honda-sp125.jpg' },
  { id: 'tvs-raider', brand: 'TVS', model: 'Raider 125', price: '95,219', image: '/bikes/tvs-raider.jpg' },
];

const PUBLIC_CARS = [
  { id: 'tata-tiago-white', brand: 'Tata', model: 'Tiago', price: '5.51 - 9.88 Lakh', image: '/cars/tata-tiago-white.jpg', altImage: '/cars/tata-tiago-orange.jpg' },
  { id: 'tata-tiago-orange', brand: 'Tata', model: 'Tiago NRG', price: '6.20 - 8.90 Lakh', image: '/cars/tata-tiago-orange.jpg', altImage: '/cars/tata-tiago-white.jpg' },
];

const CAR_BRANDS = [
  { name: 'Tata', logo: '/car-brands/tata.png' },
  { name: 'Maruti Suzuki', logo: '/car-brands/maruti-suzuki.png' },
  { name: 'Hyundai', logo: '/car-brands/hyundai.png' },
  { name: 'Mahindra', logo: '/car-brands/mahindra.png' },
  { name: 'Kia', logo: '/car-brands/kia.png' },
  { name: 'Toyota', logo: '/car-brands/toyota.png' },
  { name: 'Honda', logo: '/car-brands/honda.png' },
  { name: 'MG', logo: '/car-brands/mg.png' },
  { name: 'Skoda', logo: '/car-brands/skoda.jpg' },
  { name: 'BMW', logo: '/car-brands/bmw.png' },
  { name: 'Audi', logo: '/car-brands/audi.jpg' },
  { name: 'Citroen', logo: '/car-brands/citroen.png' },
  { name: 'Bentley', logo: '/car-brands/bentley.jpg' },
  { name: 'Bajaj', logo: '/car-brands/bajaj.png' },
];

const CAR_BODY_TYPES = ['SUV', 'Hatchback', 'Sedan', 'MUV', 'Luxury'];

const TRUCK_BRANDS = [
  { name: 'Tata Motors', logo: '/truck-brands/tata-motors.jpg' },
  { name: 'Ashok Leyland', logo: '/truck-brands/ashok-leyland.jpg' },
  { name: 'Mahindra Truck and Bus', logo: '/truck-brands/mahindra-truck.png' },
  { name: 'Eicher', logo: '/truck-brands/eicher.jpg' },
  { name: 'BharatBenz', logo: '/truck-brands/bharatbenz.jpg' },
  { name: 'SML Mahindra', logo: '/truck-brands/sml-mahindra.png' },
  { name: 'Force Motors', logo: '/truck-brands/force-motors.png' },
  { name: 'AMW', logo: '/truck-brands/amw.png' },
  { name: 'Swaraj Mazda', logo: '/truck-brands/swaraj-mazda.png' },
  { name: 'Mercedes-Benz', logo: '/truck-brands/mercedes-benz.jpg' },
  { name: 'Volvo Trucks', logo: '/truck-brands/volvo-trucks.jpg' },
  { name: 'Scania', logo: '/truck-brands/scania.jpg' },
  { name: 'MAN', logo: '/truck-brands/man.jpg' },
];

const TRUCK_BODY_TYPES = ['Truck', 'Pick Up', 'Mini Truck', 'Tipper', 'Trailer', 'Transit Mixer'];

const PUBLIC_TRUCKS = [
  { id: 'mahindra-furio-10', brand: 'Mahindra', model: 'Furio 10', price: '18.44 - ₹20.28 Lakh', image: '/trucks/mahindra-furio-10.jpg', bodyType: 'Truck', isTruck: true },
  { id: 'tata-signa-2832k', brand: 'Tata Motors', model: 'Signa 2832.K', price: '44.50 - ₹48.20 Lakh', image: '/trucks/tata-signa-2832k.jpg', bodyType: 'Tipper', isTruck: true },
  { id: 'tata-signa-transit-mixer', brand: 'Tata Motors', model: 'Signa 2823.K RMC', price: '41.20 - ₹45.00 Lakh', image: '/trucks/tata-signa-transit-mixer.png', bodyType: 'Transit Mixer', isTruck: true },
  { id: 'tata-signa-4223s-trailer', brand: 'Tata Motors', model: 'Signa 4223.S', price: '39.80 - ₹43.60 Lakh', image: '/trucks/tata-signa-4223s-trailer.jpg', bodyType: 'Trailer', isTruck: true },
  { id: 'tata-azura-709g', brand: 'Tata Motors', model: 'Azura 709g', price: '17.40 - ₹19.50 Lakh', image: '/trucks/tata-azura-709g.jpg', bodyType: 'Truck', isTruck: true },
  { id: 'tata-ultra-e7', brand: 'Tata Motors', model: 'Ultra E.7 EV', price: '24.50 - ₹27.80 Lakh', image: '/trucks/tata-ultra-e7.jpg', bodyType: 'Mini Truck', isTruck: true },
  { id: 'tata-ultra-e9-container', brand: 'Tata Motors', model: 'Ultra E.9 Container', price: '26.90 - ₹29.90 Lakh', image: '/trucks/tata-ultra-e9-container.jpg', bodyType: 'Pick Up', isTruck: true },
];

function slugify(value: string): string {
  return value
    .replace(/\+/g, ' plus ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function getVehicleTitle(vehicle: Pick<CompareVehicleDetail, 'brand' | 'model'>): string {
  const model = vehicle.model.replace(/\+$/, ' Plus');
  return model.toLowerCase().startsWith(vehicle.brand.toLowerCase())
    ? model
    : `${vehicle.brand} ${model}`.trim();
}

function getProductImage(value: unknown): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    for (const image of value) {
      const url = getProductImage(image);
      if (url) return url;
    }
  }
  if (value && typeof value === 'object' && 'url' in value) {
    return typeof value.url === 'string' ? value.url : '';
  }
  return '';
}

function getProductImages(product: AdminVehicleProduct): string[] {
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const variantImages = variants.flatMap((variant) => {
    if (!variant || typeof variant !== 'object' || !('images' in variant)) return [];
    return Array.isArray(variant.images)
      ? variant.images.map(getProductImage)
      : [getProductImage(variant.images)];
  });
  const galleryImages = Array.isArray(product.galleryImages)
    ? product.galleryImages.map(getProductImage)
    : [getProductImage(product.galleryImages)];
  const collectNestedImages = (obj: unknown): string[] => {
    if (!obj) return [];
    if (typeof obj === 'string') return [obj];
    if (Array.isArray(obj)) return obj.flatMap(collectNestedImages);
    if (typeof obj === 'object') return Object.values(obj as Record<string, unknown>).flatMap(collectNestedImages);
    return [];
  };
  const specsObj = product.specs && typeof product.specs === 'object' ? (product.specs as Record<string, unknown>) : {};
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

  return Array.from(new Set([
    getProductImage(product.image),
    getProductImage(product.featuredImage),
    ...collectNestedImages(product.images),
    ...galleryImages,
    getProductImage(specsObj.image),
    getProductImage(specsObj.featuredImage),
    ...collectNestedImages(specsObj.images),
    ...collectNestedImages(specsObj.galleryImages),
    ...variantImages,
  ].filter(Boolean)));
}

function getAdminProductPrice(product: AdminVehicleProduct): string {
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const firstVariant = variants.find((variant) => variant && typeof variant === 'object') as AdminVehicleProduct | undefined;
  const sizes = Array.isArray(firstVariant?.sizes) ? firstVariant.sizes : [];
  const firstSize = sizes.find((size) => size && typeof size === 'object') as AdminVehicleProduct | undefined;
  const rawPrice = [
    product.price,
    product.specs && typeof product.specs === 'object' ? (product.specs as AdminVehicleProduct).exShowroomPrice : undefined,
    firstVariant?.price,
    firstSize?.finalPrice,
    firstSize?.price,
  ].find((price) => price !== null && price !== undefined && price !== '' && Number(price) > 0);
  if (typeof rawPrice === 'number' && Number.isFinite(rawPrice)) {
    return `₹${rawPrice.toLocaleString('en-IN')}`;
  }
  if (typeof rawPrice === 'string' && rawPrice.trim()) return rawPrice.trim();
  return 'Price on request';
}

function formatListingPrice(price: string): string {
  if (/price on request/i.test(price)) return price;
  return price.startsWith('₹') ? price : `₹${price}`;
}

function getAdminVehicleType(product: AdminVehicleProduct): string {
  const category = product.category && typeof product.category === 'object'
    ? (product.category as AdminVehicleProduct).name
    : product.category;
  const specs = product.specs && typeof product.specs === 'object'
    ? product.specs as AdminVehicleProduct
    : {};
  return [
    product.vehicleType,
    category,
    product.bodyType,
    specs.vehicleType,
    specs.category,
    product.name,
    product.model,
  ].filter(Boolean).join(' ').toLowerCase();
}

function toDisplayLabel(value: string): string {
  return value
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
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
      if (/^(?:_id|id|__v|createdAt|updatedAt|image|images|galleryImages|categorizedImages|exteriorImages|sideProfileImages|interiorImages|heroTransparent|exteriorGallery|interiorGallery|outsideThreeQuarter|outsideExterior|cockpitCloseUp|insideInterior|url|slug)$/i.test(key)) return [];
      return getProductDetailRows(child, prefix ? `${prefix} ${key}` : key);
    });
  }
  return [];
}

function getVehicleCategorySlugLabel(slug: string): string {
  const choices = NAV_CATEGORIES.flatMap((category) => [
    ...getNewDropdownItems(category),
    ...getUsedDropdownItems(category),
  ]);
  return choices.find((item) => slugify(item) === slug) || slug.replace(/-/g, ' ');
}

const getNewDropdownItems = (cat: string) => [
  `Explore New ${cat}`,
  `Electric ${cat}`,
  `Popular ${cat}`,
  `Upcoming ${cat}`,
  'New Launches',
  'Popular Brands',
  `Compare ${cat}`,
  `New ${cat} Offers & Discounts`,
  `Find ${cat} Dealers`,
  'Find EV Charging Stations',
  'Find Fuel Stations',
  'Check Fuel Prices',
];

const getUsedDropdownItems = (cat: string) => [
  `Buy Used ${cat}`,
  `Used ${cat} In Your City`,
  `Sell My ${cat}`,
  `Used ${cat} Valuation`,
  'Dealership Near Me',
];

export default function StoreCompareHub(_props: StoreCompareHubProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Bikes');
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [openSubMenu, setOpenSubMenu] = useState<'new' | 'used' | null>('new');
  const [selectedSubItem, setSelectedSubItem] = useState<string | null>(null);
  const [latestFilter, setLatestFilter] = useState<string>('All');
  const [popularFilter, setPopularFilter] = useState<string>('Cars');
  const [brandFilter, setBrandFilter] = useState('');
  const [modelFilter, setModelFilter] = useState('');
  const [priceRangeIdx, setPriceRangeIdx] = useState(-1);
  const [carBodyType, setCarBodyType] = useState('');
  const [truckBodyType, setTruckBodyType] = useState('');
  const [carBrandTab, setCarBrandTab] = useState<'Current' | 'Upcoming' | 'Brands'>('Current');
  const [detailVehicle, setDetailVehicle] = useState<CompareVehicleDetail | null>(null);
  const [detailTruckTab, setDetailTruckTab] = useState<string>('Overview');
  const [detailColorIdx, setDetailColorIdx] = useState(0);
  const [detailTab, setDetailTab] = useState('Overview');
  const [detailCity, setDetailCity] = useState(_props.userLocationCity || 'Ahmedabad');
  const [showImageViewer, setShowImageViewer] = useState(false);
  const [showPriceBreakup, setShowPriceBreakup] = useState(false);
  const [showAllCarBrands, setShowAllCarBrands] = useState(false);
  const [showDetailCompare, setShowDetailCompare] = useState(false);
  const [selectedBrandPage, setSelectedBrandPage] = useState<string | null>(null);
  const [compareVehiclesList, setCompareVehiclesList] = useState<Array<{ brand: string; model: string; price: string; image: string; variant?: string }> | null>(null);
  const [showAddCarPicker, setShowAddCarPicker] = useState(false);
  const [addCarBrand, setAddCarBrand] = useState('');
  const [addCarModel, setAddCarModel] = useState('');
  const [compareTab, setCompareTab] = useState('Basic Information');
  const [compareSearch, setCompareSearch] = useState('');
  const [hideCommon, setHideCommon] = useState(false);
  const [highlightDiff, setHighlightDiff] = useState(false);
  const [liveAdminProducts, setLiveAdminProducts] = useState<AdminVehicleProduct[]>([]);
  const [adminProductsUnavailable, setAdminProductsUnavailable] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    // Vehicles added by Admin and by Business users share one detail lookup.
    Promise.all([
      fetchAdminProducts(controller.signal),
      fetchBusinessProducts(controller.signal),
    ])
      .then(([admin, business]) => {
        if (controller.signal.aborted) return;
        setLiveAdminProducts([...admin, ...business]);
        setAdminProductsUnavailable(admin.length === 0 && business.length === 0);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        console.error('Unable to load vehicle inventory', error);
        setAdminProductsUnavailable(true);
      });
    return () => controller.abort();
  }, []);

  const matchesVehicleSubItem = (p: AdminVehicleProduct, subItem: string, isCar: boolean, isTruck: boolean): boolean => {
    const vt = getAdminVehicleType(p);
    const fuelText = `${vt} ${String(p.fuelType || '')} ${String(p.name || '')} ${Array.isArray(p.tags) ? p.tags.join(' ') : ''}`;
    if (/electric/i.test(subItem) && !/electric|ev/i.test(fuelText)) return false;
    if (isTruck || /truck|lorr|tipper/i.test(subItem)) return /truck|lorr|tipper/i.test(vt);
    if (isCar || /car|suv/i.test(subItem)) return /car|suv/i.test(vt);
    if (/bus|coach/i.test(subItem)) return /bus|coach/i.test(vt);
    if (/3-wheel|three|auto|rickshaw/i.test(subItem)) return /3-wheel|three|auto|rickshaw/i.test(vt);
    if (/bike/i.test(subItem) && /scoot/i.test(subItem)) return /bike|scoot/i.test(vt);
    if (/scoot/i.test(subItem)) return /scoot/i.test(vt);
    if (/bike/i.test(subItem)) return /bike/i.test(vt);
    return true;
  };

  const vehicleDetailFromAdminProduct = (product: AdminVehicleProduct): CompareVehicleDetail => {
    const brand = String(product.brand || product.brandName || 'SART');
    const model = String(product.model || product.name || 'Vehicle');
    const imageList = getProductImages(product);
    const vehicleType = String(product.vehicleType || '');
    return {
      id: String(product._id || product.id || product.slug || slugify(`${brand} ${model}`)),
      brand,
      model,
      price: getAdminProductPrice(product),
      image: imageList[0] || '/bikes/hero-splendor.jpg',
      altImage: imageList[1],
      isTruck: /truck|lorry|tipper/i.test(vehicleType),
      adminProduct: product,
    };
  };

  const findVehicleBySlug = (vehicleSlug: string): CompareVehicleDetail | null => {
    const adminVehicle = liveAdminProducts
      .map(vehicleDetailFromAdminProduct)
      .find((vehicle) => slugify(getVehicleTitle(vehicle)) === vehicleSlug || slugify(vehicle.id) === vehicleSlug);
    return adminVehicle || null;
  };

  const openVehicleDetail = (vehicle: CompareVehicleDetail) => {
    const typeText = `${vehicle.brand} ${vehicle.model} ${String(vehicle.adminProduct?.vehicleType || '')} ${vehicle.image}`.toLowerCase();
    const defaultCategory = vehicle.isTruck || /truck|lorry|tipper/.test(typeText)
      ? 'Explore New Trucks / Lorries'
      : /bus|coach/.test(typeText)
        ? 'Explore New Buses'
        : /\/cars\/|car|suv/.test(typeText)
          ? 'Explore New Cars & SUVs'
          : /\/bikes\/|bike/.test(typeText)
            ? 'Explore New Bikes'
            : 'Explore New Scooters';
    const categoryLabel = selectedSubItem || defaultCategory;
    const categorySlug = slugify(categoryLabel);
    const vehicleSlug = slugify(getVehicleTitle(vehicle));
    setSelectedSubItem(categoryLabel);
    setSelectedBrandPage(null);
    setDetailVehicle(vehicle);
    setDetailColorIdx(0);
    setDetailTab('Overview');
    setShowDetailCompare(false);
    setShowPriceBreakup(false);
    setShowImageViewer(false);
    if (typeof window !== 'undefined') {
      window.history.pushState(
        { storeTab: 'finance_insurance' },
        '',
        `/store/CompareVehicles/${categorySlug}/${vehicleSlug}`
      );
    }
  };

  const backToVehicleList = () => {
    const categorySlug = slugify(selectedSubItem || 'Explore New Scooters');
    setDetailVehicle(null);
    setDetailTab('Overview');
    setShowDetailCompare(false);
    setShowImageViewer(false);
    setShowPriceBreakup(false);
    if (typeof window !== 'undefined') {
      window.history.pushState(
        { storeTab: 'finance_insurance' },
        '',
        `/store/CompareVehicles/${categorySlug}`
      );
    }
  };

  useEffect(() => {
    const syncRoute = () => {
      const pathSegments = window.location.pathname
        .split('/')
        .filter(Boolean)
        .map((segment) => decodeURIComponent(segment));
      if (pathSegments[0] !== 'store' || pathSegments[1]?.toLowerCase() !== 'comparevehicles') return;

      const categorySlug = pathSegments[2];
      if (!categorySlug) {
        setSelectedSubItem(null);
        setDetailVehicle(null);
        return;
      }

      const routeCategory = getVehicleCategorySlugLabel(slugify(categorySlug));
      setSelectedSubItem(routeCategory);
      const vehicleSlug = pathSegments[3] ? slugify(pathSegments[3]) : '';
      const brandChoices = [...CAR_BRANDS, ...TRUCK_BRANDS, ...POPULAR_BRANDS.map((name) => ({ name, logo: '' }))];
      const routeBrand = brandChoices.find((brand) => slugify(brand.name) === vehicleSlug);
      if (routeBrand && vehicleSlug && !vehicleSlug.startsWith('compare-')) {
        setSelectedBrandPage(routeBrand.name);
        setDetailVehicle(null);
        return;
      }
      setSelectedBrandPage(null);
      if (vehicleSlug && !vehicleSlug.startsWith('compare-')) {
        const vehicle = findVehicleBySlug(vehicleSlug);
        setDetailVehicle(vehicle);
        setDetailColorIdx(0);
      } else {
        setDetailVehicle(null);
      }
    };

    syncRoute();
    window.addEventListener('popstate', syncRoute);
    return () => window.removeEventListener('popstate', syncRoute);
  }, [liveAdminProducts]);

  if (compareVehiclesList && compareVehiclesList.length >= 2) {
    const COMPARE_TABS = ['Basic Information', 'Engine', 'Performance', 'Ride & Control', 'Dimensions', 'Comfort', 'Interior', 'Exterior', 'Safety', 'ADAS', 'Advance Internet', 'Entertainment'];
    const isTruckCompare = /truck|lorr/i.test(selectedSubItem || '') || compareVehiclesList.some((v) => v.image.includes('/trucks/'));
    const EXTRA_POOL = liveAdminProducts
      .map(vehicleDetailFromAdminProduct)
      .filter((v) => (isTruckCompare ? v.isTruck : !v.isTruck))
      .map((v) => ({
        brand: v.brand,
        model: v.model,
        price: v.price,
        image: v.image,
        variant: `${v.model} Standard`,
      }));
    const addableBrands = Array.from(new Set(EXTRA_POOL.map((x) => x.brand)));
    const addableModels = EXTRA_POOL.filter((x) => !addCarBrand || x.brand === addCarBrand);

    const SPEC_ROWS: Record<string, Array<{ label: string; getVal: (v: { brand: string; model: string; price: string; variant?: string }, idx: number) => string }>> = {
      'Basic Information': [
        { label: 'Variant', getVal: (v) => v.variant || `${v.model} Standard` },
        { label: 'On-Road Price in Vellore', getVal: (v) => `₹${v.price}*` },
        { label: 'Finance Available (EMI)', getVal: (_v, i) => (i === 0 ? '₹15,420/month' : i === 1 ? '₹14,980/month' : '₹16,110/month') },
        { label: 'Insurance', getVal: (_v, i) => (i === 0 ? '₹34,804' : i === 1 ? '₹32,342' : '₹36,400') },
        { label: 'User Rating', getVal: (_v, i) => (i === 0 ? '4.6 ★ (Based on 70 Reviews)' : i === 1 ? '4.7 ★ (Based on 359 Reviews)' : '4.5 ★ (Based on 128 Reviews)') },
      ],
      Engine: [
        { label: 'Engine Type', getVal: (v) => (v.brand === 'Tata' ? '1.2L Revotron / Kryojet' : '1.2L K-Series DualJet') },
        { label: 'Max Power', getVal: (_v, i) => (i === 0 ? '118 bhp @ 5500 rpm' : '89 bhp @ 6000 rpm') },
        { label: 'Max Torque', getVal: (_v, i) => (i === 0 ? '170 Nm @ 1750 rpm' : '113 Nm @ 4400 rpm') },
        { label: 'Transmission', getVal: () => '5-Speed Manual / AMT' },
      ],
      Performance: [
        { label: 'Mileage (ARAI)', getVal: (_v, i) => (i === 0 ? '19.01 kmpl' : '22.38 kmpl') },
        { label: 'Top Speed', getVal: () => '165 kmph' },
      ],
      'Ride & Control': [
        { label: 'Front Suspension', getVal: () => 'MacPherson Strut' },
        { label: 'ABS with EBD', getVal: () => 'Yes' },
      ],
      Dimensions: [
        { label: 'Boot Space', getVal: (_v, i) => (i === 0 ? '382 Litres' : '268 Litres') },
        { label: 'Ground Clearance', getVal: (_v, i) => (i === 0 ? '208 mm' : '187 mm') },
      ],
      Comfort: [
        { label: 'Air Conditioning', getVal: () => 'Automatic Climate Control' },
        { label: 'Cruise Control', getVal: (_v, i) => (i === 0 ? 'Yes' : 'No') },
      ],
      Interior: [
        { label: 'Touchscreen Infotainment', getVal: () => '10.25-inch Display' },
        { label: 'Sunroof', getVal: (_v, i) => (i === 0 ? 'Electric Sunroof' : 'No') },
      ],
      Exterior: [
        { label: 'Headlamps', getVal: () => 'LED Projector' },
        { label: 'Alloy Wheels', getVal: () => '16-inch Diamond Cut' },
      ],
      Safety: [
        { label: 'Airbags', getVal: () => '6 Airbags' },
        { label: 'NCAP Rating', getVal: (_v, i) => (i === 0 ? '5 Star (Global NCAP)' : '4 Star') },
      ],
      ADAS: [
        { label: 'Level 2 ADAS', getVal: (_v, i) => (i === 0 ? 'Available' : 'No') },
        { label: 'Lane Keep Assist', getVal: (_v, i) => (i === 0 ? 'Yes' : 'No') },
      ],
      'Advance Internet': [
        { label: 'Connected Car Tech', getVal: () => 'iRA / Suzuki Connect' },
        { label: 'OTA Updates', getVal: () => 'Yes' },
      ],
      Entertainment: [
        { label: 'Speakers', getVal: (_v, i) => (i === 0 ? '8 Speakers (Harman)' : '6 Speakers') },
        { label: 'Apple CarPlay / Android Auto', getVal: () => 'Wireless' },
      ],
    };

    const currentRows = (SPEC_ROWS[compareTab] || SPEC_ROWS['Basic Information']).filter((row) => {
      if (compareSearch && !row.label.toLowerCase().includes(compareSearch.toLowerCase())) return false;
      if (hideCommon) {
        const vals = compareVehiclesList.map((v, i) => row.getVal(v, i));
        if (vals.every((x) => x === vals[0])) return false;
      }
      return true;
    });

    return (
      <section style={{ minHeight: '60vh', background: '#ffffff', padding: '18px 24px 40px', maxWidth: '1280px', margin: '0 auto' }}>
        <div style={{ marginBottom: '14px' }}>
          <button
            type="button"
            onClick={() => {
              setCompareVehiclesList(null);
              if (typeof window !== 'undefined' && selectedSubItem) {
                const subSlug = encodeURIComponent(selectedSubItem.replace(/\s*&\s*/g, '-').replace(/\s*\/\s*/g, '-').replace(/\s+/g, '-'));
                window.history.pushState({ storeTab: 'finance_insurance' }, '', `/store/CompareVehicles/${subSlug}`);
              }
            }}
            style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '6px 12px', fontSize: '12.5px', fontWeight: 600, color: '#0f172a', cursor: 'pointer' }}
          >
            &larr; Back
          </button>
        </div>

        {/* Top Comparison Header */}
        <div style={{ display: 'grid', gridTemplateColumns: `190px repeat(${compareVehiclesList.length}, minmax(0, 1fr)) ${compareVehiclesList.length < 3 ? '180px' : ''}`, gap: '14px', alignItems: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12.5px', color: '#334155' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input type="checkbox" checked={hideCommon} onChange={(e) => setHideCommon(e.target.checked)} />
              <span>Hide Common Features</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input type="checkbox" checked={highlightDiff} onChange={(e) => setHighlightDiff(e.target.checked)} />
              <span>Highlight Differences</span>
            </label>
          </div>

          {compareVehiclesList.map((v, idx) => (
            <div key={`${v.brand}-${v.model}-${idx}`} style={{ position: 'relative', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', background: '#ffffff' }}>
              {compareVehiclesList.length > 2 && (
                <button
                  type="button"
                  onClick={() => setCompareVehiclesList((prev) => (prev ? prev.filter((_, i) => i !== idx) : null))}
                  style={{ position: 'absolute', top: '6px', right: '6px', background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '22px', height: '22px', cursor: 'pointer', fontSize: '12px' }}
                >
                  &times;
                </button>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                <img src={v.image} alt={v.model} style={{ width: '78px', height: '54px', objectFit: 'contain', background: '#f8fafc', borderRadius: '6px' }} />
                <div>
                  <div style={{ fontSize: '11.5px', color: '#64748b' }}>{v.brand} {v.model}</div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>{v.variant || `${v.model} Standard`}</div>
                  <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#334155' }}>&#8377;{v.price}*</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { setCompareVehiclesList(null); openVehicleDetail({ id: v.model, brand: v.brand, model: v.model, price: v.price, image: v.image }); }}
                style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #ea580c', background: '#ffffff', color: '#ea580c', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
              >
                View December Offers
              </button>
            </div>
          ))}

          {compareVehiclesList.length < 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
              <button
                type="button"
                onClick={() => { setShowAddCarPicker((s) => !s); setAddCarBrand(''); setAddCarModel(''); }}
                style={{ width: '56px', height: '56px', borderRadius: '50%', border: '1.5px dashed #cbd5e1', background: '#ffffff', fontSize: '22px', color: '#64748b', cursor: 'pointer' }}
              >
                +
              </button>
              <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#64748b', marginTop: '6px' }}>Add Car</span>

              {showAddCarPicker && (
                <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: '8px', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '12px', boxShadow: '0 10px 24px rgba(15,23,42,0.14)', width: '240px', zIndex: 50, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <select
                    value={addCarBrand}
                    onChange={(e) => { setAddCarBrand(e.target.value); setAddCarModel(''); }}
                    style={{ padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                  >
                    <option value="">Select Brand</option>
                    {addableBrands.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                  <select
                    value={addCarModel}
                    disabled={!addCarBrand}
                    onChange={(e) => setAddCarModel(e.target.value)}
                    style={{ padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                  >
                    <option value="">Select Model</option>
                    {addableModels.map((m) => <option key={m.model} value={m.model}>{m.model}</option>)}
                  </select>
                  <button
                    type="button"
                    disabled={!addCarModel}
                    onClick={() => {
                      const picked = EXTRA_POOL.find((x) => x.brand === addCarBrand && x.model === addCarModel);
                      if (picked) {
                        setCompareVehiclesList((prev) => (prev ? [...prev, picked] : [picked]));
                        setShowAddCarPicker(false);
                      }
                    }}
                    style={{ background: '#ea580c', color: '#ffffff', border: 'none', borderRadius: '6px', padding: '7px', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer', opacity: addCarModel ? 1 : 0.5 }}
                  >
                    Add to Compare
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Spec Tabs + Search */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px', marginBottom: '16px', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '18px', overflowX: 'auto' }}>
            {COMPARE_TABS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setCompareTab(t)}
                style={{
                  background: 'none',
                  border: 'none',
                  borderBottom: compareTab === t ? '2.5px solid #ea580c' : '2.5px solid transparent',
                  padding: '6px 2px',
                  fontSize: '13px',
                  fontWeight: compareTab === t ? 700 : 500,
                  color: compareTab === t ? '#ea580c' : '#475569',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {t}
              </button>
            ))}
          </div>
          <input
            type="text"
            placeholder="Search a feature or spec e.g. Sunroof"
            value={compareSearch}
            onChange={(e) => setCompareSearch(e.target.value)}
            style={{ padding: '7px 14px', borderRadius: '999px', border: '1px solid #cbd5e1', fontSize: '12.5px', minWidth: '240px', outline: 'none' }}
          />
        </div>

        {/* Spec Table Card */}
        <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', background: '#ffffff' }}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0', fontSize: '15px', fontWeight: 700, color: '#0f172a', background: '#f8fafc' }}>
            {compareTab}
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
            <tbody>
              {currentRows.map((row) => {
                const vals = compareVehiclesList.map((v, i) => row.getVal(v, i));
                const isDiff = vals.some((x) => x !== vals[0]);
                return (
                  <tr key={row.label} style={{ borderBottom: '1px solid #f1f5f9', background: highlightDiff && isDiff ? '#fff7ed' : '#ffffff' }}>
                    <td style={{ padding: '14px 18px', fontWeight: 600, color: '#475569', width: '210px', borderRight: '1px solid #f1f5f9' }}>{row.label}</td>
                    {vals.map((val, i) => (
                      <td key={i} style={{ padding: '14px 18px', color: '#0f172a', fontWeight: 500, borderRight: i < vals.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                        {val}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (detailVehicle) {
    const adminProduct = detailVehicle.adminProduct;
    const adminVariants = Array.isArray(adminProduct?.variants)
      ? adminProduct.variants.filter((variant): variant is AdminVehicleProduct => Boolean(variant) && typeof variant === 'object')
      : [];
    const activeVariant = adminVariants.length ? adminVariants[detailColorIdx % adminVariants.length] : null;
    const galleryImages = adminProduct ? getProductImages(adminProduct) : [detailVehicle.image, detailVehicle.altImage].filter((image): image is string => Boolean(image));
    const activeImg = getProductImage(activeVariant?.images) || galleryImages[detailColorIdx % Math.max(galleryImages.length, 1)] || detailVehicle.image;
    const activePrice = activeVariant?.price !== undefined && activeVariant.price !== null
      ? formatListingPrice(typeof activeVariant.price === 'number' ? activeVariant.price.toLocaleString('en-IN') : String(activeVariant.price))
      : formatListingPrice(detailVehicle.price);
    const productDetails = adminProduct
      ? Object.entries(adminProduct)
        .filter(([key]) => !/^(?:_id|id|__v|createdAt|updatedAt|slug|image|images|galleryImages|categorizedImages|exteriorImages|sideProfileImages|interiorImages|variants|specs|categoryId|subcategoryId|subCategoryId|available|isDeleted|discountPercentage|publishStatus|speciality|source|businessTier|ownerId|ownerName|businessId|createdBy|updatedBy)$/i.test(key))
        .flatMap(([key, value]) => {
          const cleanPrefix = /^(?:specifications|pricing)$/i.test(key) ? '' : key;
          return getProductDetailRows(value, cleanPrefix);
        })
      : [];
    const seenLabels = new Set<string>();
    const uniqueProductDetails = productDetails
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
        const normKey = `${label.toLowerCase()}::${value.toLowerCase()}`;
        const labelKey = label.toLowerCase();
        if (seenLabels.has(normKey) || seenLabels.has(labelKey)) return false;
        seenLabels.add(normKey);
        seenLabels.add(labelKey);
        return true;
      });
    const isTwoWheeler = /bike|scoot/i.test(`${selectedSubItem || ''} ${String(adminProduct?.vehicleType || '')}`);
    const comparisonCandidates = liveAdminProducts
      .map(vehicleDetailFromAdminProduct)
      .filter((vehicle) => {
        const vt = String(vehicle.adminProduct?.vehicleType || '');
        if (detailVehicle.isTruck) return vehicle.isTruck;
        if (isTwoWheeler) return /bike|scoot/i.test(vt);
        return !vehicle.isTruck && !/bike|scoot/i.test(vt);
      })
      .filter((vehicle) => slugify(getVehicleTitle(vehicle)) !== slugify(getVehicleTitle(detailVehicle)))
      .slice(0, 3);
    if (detailVehicle.isTruck) {
      return (
        <section style={{ minHeight: '60vh', background: '#ffffff', padding: '16px 24px 40px', maxWidth: '1280px', margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '22px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px', marginBottom: '20px', overflowX: 'auto' }}>
            <button
              type="button"
              onClick={backToVehicleList}
              style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '6px 12px', fontSize: '12.5px', fontWeight: 600, color: '#0f172a', cursor: 'pointer', whiteSpace: 'nowrap' }}
            >
              &larr; Back
            </button>
            {[detailVehicle.model, 'Price', 'Variants', 'Specifications', 'Mileage', 'Compare', 'Expert Review', 'Pictures', 'Dealers', 'More'].map((tab, i) => {
              const isActive = tab === 'Compare' ? showDetailCompare : (detailTruckTab === tab || (i === 0 && detailTruckTab === 'Overview' && !showDetailCompare));
              return (
                <span
                  key={tab}
                  onClick={() => {
                    if (tab === 'Compare') {
                      setShowDetailCompare((v) => !v);
                    } else {
                      setShowDetailCompare(false);
                      setDetailTruckTab(i === 0 ? 'Overview' : tab);
                    }
                  }}
                  style={{
                    fontSize: '12.5px',
                    fontWeight: isActive ? 700 : 600,
                    color: isActive ? '#ea580c' : '#334155',
                    borderBottom: isActive ? '2px solid #ea580c' : '2px solid transparent',
                    paddingBottom: '6px',
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                  }}
                >
                  {tab}
                </span>
              );
            })}
          </div>

          {showDetailCompare && (
            <div style={{ marginBottom: '26px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '16px' }}>
                {[
                  { bBrand: 'Tata Motors', bModel: 'Signa 2832.K', bPrice: '44.50 - ₹48.20 Lakh', bCap: '28,000 kg GVW', bImg: '/trucks/tata-signa-2832k.jpg' },
                  { bBrand: 'Tata Motors', bModel: 'Azura 709g', bPrice: '17.40 - ₹19.50 Lakh', bCap: '7,490 kg GVW', bImg: '/trucks/tata-azura-709g.jpg' },
                  { bBrand: 'Tata Motors', bModel: 'Signa 4223.S', bPrice: '39.80 - ₹43.60 Lakh', bCap: '42,000 kg GCW', bImg: '/trucks/tata-signa-4223s-trailer.jpg' },
                ].map((rival) => (
                  <div key={rival.bModel} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', background: '#ffffff' }}>
                    <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: '1fr 1fr', background: '#f8fafc', height: '130px', alignItems: 'center' }}>
                      <img src={activeImg} alt={detailVehicle.model} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <img src={rival.bImg} alt={rival.bModel} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <span
                        style={{
                          position: 'absolute',
                          left: '50%',
                          top: '50%',
                          transform: 'translate(-50%, -50%)',
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          background: '#1e293b',
                          color: '#ffffff',
                          fontSize: '11px',
                          fontWeight: 800,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        VS
                      </span>
                    </div>
                    <div style={{ padding: '12px 14px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                        <div>
                          <div style={{ fontSize: '11px', color: '#64748b' }}>{detailVehicle.brand}</div>
                          <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>{detailVehicle.model}</div>
                          <div style={{ fontSize: '12px', fontWeight: 600, color: '#334155', marginTop: '2px' }}>&#8377;{detailVehicle.price}*</div>
                          <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>10,350 kg GVW</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '11px', color: '#64748b' }}>{rival.bBrand}</div>
                          <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>{rival.bModel}</div>
                          <div style={{ fontSize: '12px', fontWeight: 600, color: '#334155', marginTop: '2px' }}>&#8377;{rival.bPrice}*</div>
                          <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>{rival.bCap}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCompareVehiclesList([
                            { brand: detailVehicle.brand, model: detailVehicle.model, price: detailVehicle.price, image: activeImg, variant: '10,350 kg GVW' },
                            { brand: rival.bBrand, model: rival.bModel, price: rival.bPrice, image: rival.bImg, variant: rival.bCap },
                          ]);
                          if (typeof window !== 'undefined') {
                            const subSlug = encodeURIComponent(
                              (selectedSubItem || 'Explore-New-Trucks-Lorries').replace(/\s*&\s*/g, '-').replace(/\s*\/\s*/g, '-').replace(/\s+/g, '-')
                            );
                            const cmpSlug = encodeURIComponent(`compare-${detailVehicle.model}-vs-${rival.bModel}`.replace(/\s+/g, '-'));
                            window.history.pushState({ storeTab: 'finance_insurance' }, '', `/store/CompareVehicles/${subSlug}/${cmpSlug}`);
                          }
                        }}
                        style={{
                          width: '100%',
                          padding: '8px 10px',
                          borderRadius: '6px',
                          border: '1px solid #ea580c',
                          background: '#ffffff',
                          color: '#ea580c',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {detailVehicle.model} vs {rival.bModel}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: '12px' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#ea580c', cursor: 'pointer' }}>
                  Compare any two trucks &rsaquo;
                </span>
              </div>
            </div>
          )}

          <h1 style={{ margin: '0 0 6px', fontSize: '26px', fontWeight: 800, color: '#0f172a' }}>
            {detailVehicle.brand} {detailVehicle.model}
          </h1>
          <div style={{ fontSize: '13px', color: '#64748b', marginBottom: '18px' }}>
            &bull; Truck &bull; 6 tyres &bull; 2 seats
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.15fr) minmax(0, 1fr)', gap: '28px', alignItems: 'start', marginBottom: '28px' }}>
            <div style={{ background: '#f8fafc', borderRadius: '12px', overflow: 'hidden', height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <img src={activeImg} alt={`${detailVehicle.brand} ${detailVehicle.model}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>

            <div>
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#0f172a', marginBottom: '4px' }}>
                &#8377;{detailVehicle.price}*
              </div>
              <div style={{ fontSize: '12.5px', color: '#64748b', marginBottom: '10px' }}>
                *Ex-showroom price in India &bull; 2 variants &bull; Diesel
              </div>
              <div style={{ fontSize: '13px', color: '#475569', marginBottom: '18px' }}>
                On-road price adds RTO, road tax and insurance. Get it from the dealer below.
              </div>

              <div style={{ display: 'flex', gap: '12px', marginBottom: '18px', flexWrap: 'wrap' }}>
                <button type="button" style={{ flex: 1, background: '#ea580c', color: '#ffffff', border: 'none', borderRadius: '8px', padding: '12px 18px', fontSize: '13.5px', fontWeight: 700, cursor: 'pointer' }}>
                  Get On Road Price
                </button>
                <button type="button" style={{ flex: 1, background: '#ffffff', color: '#ea580c', border: '1px solid #ea580c', borderRadius: '8px', padding: '12px 18px', fontSize: '13.5px', fontWeight: 700, cursor: 'pointer' }}>
                  Talk to Dealer
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden' }}>
                <div style={{ padding: '12px 14px', borderRight: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '11.5px', color: '#64748b' }}>EMI starts</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>&#8377;35,671<span style={{ fontSize: '12px', fontWeight: 500 }}>/mo</span></div>
                </div>
                <div style={{ padding: '12px 14px', borderBottom: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '11.5px', color: '#64748b' }}>Mileage</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>6.5 <span style={{ fontSize: '12px', fontWeight: 500 }}>km/l</span></div>
                </div>
                <div style={{ padding: '12px 14px', borderRight: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '11.5px', color: '#64748b' }}>Fuel cost</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>from &#8377;14.6<span style={{ fontSize: '12px', fontWeight: 500 }}>/km</span></div>
                </div>
                <div style={{ padding: '12px 14px', background: '#f8fafc' }} />
              </div>
            </div>
          </div>

          <h2 style={{ margin: '0 0 4px', fontSize: '19px', fontWeight: 800, color: '#0f172a' }}>
            {detailVehicle.model} specifications
          </h2>
          <div style={{ fontSize: '12.5px', color: '#64748b', marginBottom: '14px' }}>Key specs across all 2 variants.</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', background: '#ffffff' }}>
            {[
              ['NUMBER OF TYRE', '6'],
              ['POWER', '91.50 kW'],
              ['GVW', '10,350 kg'],
              ['MILEAGE', '6.50 kmpl'],
              ['WHEELBASE', '3,450 - 4,000 mm'],
              ['ENGINE', '3,500 cc'],
              ['FUEL TANK', '185 Ltr'],
              ['CHASSIS TYPE', 'Chassis with Cabin'],
              ['BODY OPTION', 'Deck Body · Box body · Customizable body'],
              ['FUEL TYPE', 'Diesel'],
              ['TRANSMISSION TYPE', 'Manual'],
              ['BATTERY CAPACITY', '100 Ah'],
              ['CATEGORY', 'L5N (High Speed Goods Carrier)'],
            ].map(([lbl, val], i) => (
              <div key={lbl} style={{ padding: '12px 16px', borderBottom: '1px solid #f1f5f9', borderRight: i % 2 === 0 ? '1px solid #f1f5f9' : 'none' }}>
                <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', marginBottom: '2px' }}>{lbl}</div>
                <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>{val}</div>
              </div>
            ))}
          </div>
        </section>
      );
    }
    const detailSections = [
      { label: 'Overview', id: 'vehicle-overview' },
      { label: 'Price', id: 'vehicle-price' },
      { label: 'Variants', id: 'vehicle-variants' },
      { label: 'Compare', id: 'vehicle-compare' },
      { label: 'User Reviews', id: 'vehicle-reviews' },
      { label: 'Specs', id: 'vehicle-specs' },
      { label: 'Images', id: 'vehicle-images' },
      { label: 'News', id: 'vehicle-news' },
      { label: 'Videos', id: 'vehicle-videos' },
      { label: 'More', id: 'vehicle-more' },
    ];
    const jumpToSection = (section: { label: string; id: string }) => {
      setDetailTab(section.label);
      setShowDetailCompare(section.label === 'Compare');
      document.getElementById(section.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const compareWithVehicle = (rival: (typeof comparisonCandidates)[number]) => {
      setCompareVehiclesList([
        { brand: detailVehicle.brand, model: detailVehicle.model, price: activePrice.replace(/^₹/, ''), image: activeImg },
        { brand: rival.brand, model: rival.model, price: rival.price, image: rival.image },
      ]);
      const categorySlug = slugify(selectedSubItem || 'Explore New Scooters');
      const compareSlug = slugify(`compare-${getVehicleTitle(detailVehicle)}-vs-${getVehicleTitle(rival)}`);
      if (typeof window !== 'undefined') {
        window.history.pushState(
          { storeTab: 'finance_insurance' },
          '',
          `/store/CompareVehicles/${categorySlug}/${compareSlug}`
        );
      }
    };
    const formatVariantPrice = (price: unknown): string => {
      if (typeof price === 'number' && Number.isFinite(price)) return formatListingPrice(price.toLocaleString('en-IN'));
      return formatListingPrice(typeof price === 'string' && price.trim() ? price : detailVehicle.price);
    };

    return (
      <section style={{ minHeight: '60vh', background: '#f8fafc', padding: '16px 24px 40px', maxWidth: '1280px', margin: '0 auto' }}>
        <nav aria-label="Vehicle detail navigation" style={{ display: 'flex', alignItems: 'center', gap: '22px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px', marginBottom: '20px', overflowX: 'auto', background: '#ffffff' }}>
          <button
            type="button"
            onClick={backToVehicleList}
            style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '6px 12px', fontSize: '12.5px', fontWeight: 600, color: '#0f172a', cursor: 'pointer', whiteSpace: 'nowrap' }}
          >
            &larr; Back
          </button>
          {detailSections.map((section) => (
            <button
              key={section.id}
              type="button"
              onClick={() => jumpToSection(section)}
              aria-current={detailTab === section.label ? 'page' : undefined}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: detailTab === section.label ? '2px solid #ea580c' : '2px solid transparent',
                padding: '6px 0',
                color: detailTab === section.label ? '#ea580c' : '#475569',
                fontSize: '12px',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                cursor: 'pointer',
              }}
            >
              {section.label === 'Overview' ? getVehicleTitle(detailVehicle).toUpperCase() : section.label.toUpperCase()}
            </button>
          ))}
        </nav>

        <div id="vehicle-overview" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 1fr)', gap: '28px', alignItems: 'center', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', scrollMarginTop: '20px' }}>
          <div>
            <button
              type="button"
              aria-label={`Open ${getVehicleTitle(detailVehicle)} image viewer`}
              onClick={() => setShowImageViewer(true)}
              style={{ display: 'block', width: '100%', height: '300px', padding: 0, background: '#f8fafc', border: 'none', borderRadius: '10px', overflow: 'hidden', cursor: 'zoom-in' }}
            >
              <img src={activeImg} alt={getVehicleTitle(detailVehicle)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </button>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginTop: '12px' }}>
              <button
                type="button"
                onClick={() => setShowImageViewer(true)}
                style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '6px 10px', fontSize: '12px', fontWeight: 600, color: '#334155', cursor: 'pointer' }}
              >
                360 View
              </button>
              {adminVariants.length > 1 && (
                <div role="group" aria-label="Vehicle color variants" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  {adminVariants.map((variant, idx) => (
                    <button
                      key={String(variant._id || variant.color || idx)}
                      type="button"
                      aria-label={`Select ${String(variant.color || `variant ${idx + 1}`)}`}
                      aria-pressed={detailColorIdx === idx}
                      title={String(variant.color || `Variant ${idx + 1}`)}
                      onClick={() => setDetailColorIdx(idx)}
                      style={{
                        width: '22px',
                        height: '22px',
                        borderRadius: '50%',
                        background: String(variant.colorCode || '#94a3b8'),
                        border: detailColorIdx === idx ? '2px solid #0f172a' : '1px solid #cbd5e1',
                        cursor: 'pointer',
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          <div>
            <h1 style={{ margin: '0 0 8px', fontSize: '28px', fontWeight: 800, color: '#0f172a' }}>{getVehicleTitle(detailVehicle)}</h1>
            <div style={{ fontSize: '13px', color: '#64748b', marginBottom: '16px' }}>
              {typeof activeVariant?.rating === 'number' && activeVariant.rating > 0
                ? <><span style={{ color: '#eab308' }}>&#9733;</span> {activeVariant.rating.toFixed(1)} <span>Admin rating</span></>
                : 'No rating information provided'}
            </div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: '#0f172a', marginBottom: '10px' }}>{activePrice}</div>
            <button
              type="button"
              onClick={() => { setShowPriceBreakup((shown) => !shown); jumpToSection(detailSections[1]); }}
              style={{ padding: 0, border: 'none', background: 'none', color: '#2563eb', fontSize: '13px', fontWeight: 600, cursor: 'pointer', textAlign: 'left' }}
            >
              {showPriceBreakup ? 'Hide' : 'View'} On-Road Price Breakup
            </button>
            <div style={{ margin: '12px 0', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '13px', color: '#64748b' }}>
              <label htmlFor="vehicle-price-city">On Road Price in</label>
              <select
                id="vehicle-price-city"
                value={detailCity}
                onChange={(event) => setDetailCity(event.target.value)}
                aria-label="Select city for on-road pricing"
                style={{ border: '1px solid #cbd5e1', borderRadius: '5px', padding: '4px 8px', color: '#2563eb', background: '#ffffff' }}
              >
                {Array.from(new Set([_props.userLocationCity || 'Ahmedabad', detailCity, 'Ahmedabad', 'Vellore', 'Chennai', 'Bengaluru'])).map((city) => <option key={city}>{city}</option>)}
              </select>
            </div>
            <button
              type="button"
              onClick={() => jumpToSection(detailSections[1])}
              style={{ marginBottom: '18px', padding: 0, border: 'none', background: 'none', color: '#2563eb', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
            >
              Explore EMI options &rsaquo;
            </button>
            <div>
              <button
                type="button"
                onClick={() => jumpToSection({ label: 'More', id: 'vehicle-more' })}
                style={{ background: '#ea580c', color: '#ffffff', border: 'none', borderRadius: '8px', padding: '12px 30px', fontSize: '14px', fontWeight: 700, cursor: 'pointer' }}
              >
                View Offers
              </button>
            </div>
          </div>
        </div>

        {showImageViewer && (
          <div role="dialog" aria-modal="true" aria-label={`${getVehicleTitle(detailVehicle)} image viewer`} onClick={() => setShowImageViewer(false)} style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15, 23, 42, .88)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
            <button type="button" aria-label="Close image viewer" onClick={() => setShowImageViewer(false)} style={{ position: 'absolute', top: '20px', right: '24px', border: '1px solid #ffffff', background: '#ffffff', borderRadius: '6px', padding: '8px 12px', cursor: 'pointer' }}>Close</button>
            {galleryImages.length > 1 && (
              <button type="button" aria-label="Previous image" onClick={(event) => { event.stopPropagation(); setDetailColorIdx((idx) => (idx + galleryImages.length - 1) % galleryImages.length); }} style={{ position: 'absolute', left: '24px', padding: '10px 14px', cursor: 'pointer' }}>&larr;</button>
            )}
            <img src={activeImg} alt={getVehicleTitle(detailVehicle)} onClick={(event) => event.stopPropagation()} style={{ maxWidth: '90vw', maxHeight: '85vh', objectFit: 'contain' }} />
            {galleryImages.length > 1 && (
              <button type="button" aria-label="Next image" onClick={(event) => { event.stopPropagation(); setDetailColorIdx((idx) => (idx + 1) % galleryImages.length); }} style={{ position: 'absolute', right: '24px', padding: '10px 14px', cursor: 'pointer' }}>&rarr;</button>
            )}
          </div>
        )}

        <div id="vehicle-price" style={{ marginTop: '18px', scrollMarginTop: '20px' }}>
          <CarCompareDetailView
            vehicles={[
              {
                ...(detailVehicle as any),
                name: detailVehicle?.name || 'Vehicle',
                price: activePrice,
                raw: detailVehicle,
              },
            ]}
            onBack={() => setDetailVehicle(null)}
            showToast={_props?.showToast}
          />
        </div>

        <div id="vehicle-variants" style={{ marginTop: '18px', padding: '20px', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', scrollMarginTop: '20px' }}>
          <h2 style={{ margin: '0 0 12px', fontSize: '20px', color: '#0f172a' }}>Available variants</h2>
          {adminVariants.length ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
              {adminVariants.map((variant, idx) => (
                <button key={String(variant._id || variant.color || idx)} type="button" onClick={() => { setDetailColorIdx(idx); setDetailTab('Variants'); }} style={{ textAlign: 'left', padding: '14px', border: detailColorIdx === idx ? '2px solid #ea580c' : '1px solid #e2e8f0', borderRadius: '8px', background: '#ffffff', cursor: 'pointer' }}>
                  <strong style={{ display: 'block', color: '#0f172a' }}>{String(variant.color || `Variant ${idx + 1}`)}</strong>
                  <span style={{ display: 'block', marginTop: '6px', color: '#334155' }}>{formatVariantPrice(variant.price ?? (Array.isArray(variant.sizes) ? (variant.sizes[0] as AdminVehicleProduct | undefined)?.price : undefined))}</span>
                  {typeof variant.rating === 'number' && variant.rating > 0 && <span style={{ display: 'block', marginTop: '4px', color: '#64748b', fontSize: '12px' }}>Rating: {variant.rating.toFixed(1)}</span>}
                </button>
              ))}
            </div>
          ) : <p style={{ margin: 0, color: '#64748b' }}>No variants have been added to this vehicle.</p>}
        </div>

        <div id="vehicle-compare" style={{ marginTop: '18px', padding: '20px', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', scrollMarginTop: '20px' }}>
          <h2 style={{ margin: '0 0 12px', fontSize: '20px', color: '#0f172a' }}>Compare {getVehicleTitle(detailVehicle)}</h2>
          {comparisonCandidates.length ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
              {comparisonCandidates.map((rival) => (
                <article key={rival.id} style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
                  <img src={rival.image} alt={getVehicleTitle(rival)} style={{ width: '100%', height: '130px', objectFit: 'contain', background: '#f8fafc' }} />
                  <div style={{ padding: '12px' }}>
                    <strong style={{ color: '#0f172a' }}>{getVehicleTitle(rival)}</strong>
                    <p style={{ margin: '6px 0 10px', color: '#475569' }}>₹{rival.price}</p>
                    <button type="button" onClick={() => compareWithVehicle(rival)} style={{ width: '100%', padding: '8px', border: '1px solid #ea580c', borderRadius: '6px', background: '#ffffff', color: '#ea580c', fontWeight: 600, cursor: 'pointer' }}>Compare vehicles</button>
                  </div>
                </article>
              ))}
            </div>
          ) : <p style={{ margin: 0, color: '#64748b' }}>No comparable vehicles are available right now.</p>}
        </div>

        <div id="vehicle-reviews" style={{ marginTop: '18px', padding: '20px', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', scrollMarginTop: '20px' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: '20px', color: '#0f172a' }}>User reviews</h2>
          <p style={{ margin: 0, color: '#64748b' }}>{typeof activeVariant?.rating === 'number' && activeVariant.rating > 0 ? `Admin-provided rating: ${activeVariant.rating.toFixed(1)} / 5. No written reviews are available.` : 'No user reviews have been added for this vehicle yet.'}</p>
        </div>

        <div id="vehicle-specs" style={{ marginTop: '18px', padding: '20px', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', scrollMarginTop: '20px' }}>
          <h2 style={{ margin: '0 0 12px', fontSize: '20px', color: '#0f172a' }}>Complete specifications and details</h2>
          {uniqueProductDetails.length ? (
            <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '0', margin: 0, border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
              {uniqueProductDetails.map(([label, value], idx) => (
                <div key={`${label}-${idx}`} style={{ padding: '12px 14px', borderBottom: '1px solid #f1f5f9', borderRight: '1px solid #f1f5f9' }}>
                  <dt style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{label}</dt>
                  <dd style={{ margin: '4px 0 0', fontSize: '13px', fontWeight: 600, color: '#0f172a', overflowWrap: 'anywhere' }}>{value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p style={{ margin: 0, color: '#64748b' }}>Detailed specifications have not been added for this featured vehicle yet.</p>
          )}
        </div>

        <div id="vehicle-images" style={{ marginTop: '18px', padding: '20px', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', scrollMarginTop: '20px' }}>
          <h2 style={{ margin: '0 0 12px', fontSize: '20px', color: '#0f172a' }}>Images</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
            {galleryImages.map((image, idx) => (
              <button key={`${image}-${idx}`} type="button" aria-label={`View vehicle image ${idx + 1}`} onClick={() => { setDetailColorIdx(idx); setShowImageViewer(true); }} style={{ padding: 0, border: '1px solid #e2e8f0', borderRadius: '8px', background: '#f8fafc', overflow: 'hidden', cursor: 'pointer' }}>
                <img src={image} alt={`${getVehicleTitle(detailVehicle)} view ${idx + 1}`} style={{ width: '100%', height: '120px', objectFit: 'contain' }} />
              </button>
            ))}
          </div>
        </div>

        <div id="vehicle-news" style={{ marginTop: '18px', padding: '20px', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', scrollMarginTop: '20px' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: '20px', color: '#0f172a' }}>News</h2>
          <p style={{ margin: 0, color: '#64748b' }}>{adminProduct?.news ? String(adminProduct.news) : 'No vehicle news has been added by the admin.'}</p>
        </div>

        <div id="vehicle-videos" style={{ marginTop: '18px', padding: '20px', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', scrollMarginTop: '20px' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: '20px', color: '#0f172a' }}>Videos</h2>
          <p style={{ margin: 0, color: '#64748b' }}>{adminProduct?.videos ? String(adminProduct.videos) : 'No vehicle videos have been added by the admin.'}</p>
        </div>

        <div id="vehicle-more" style={{ marginTop: '18px', padding: '20px', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', scrollMarginTop: '20px' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: '20px', color: '#0f172a' }}>More about {getVehicleTitle(detailVehicle)}</h2>
          <p style={{ margin: 0, color: '#475569', whiteSpace: 'pre-wrap' }}>
            {typeof adminProduct?.description === 'string' && adminProduct.description.trim()
              ? adminProduct.description
              : 'No additional description or offer information has been provided by the admin.'}
          </p>
        </div>
      </section>
    );
  }

  if (selectedBrandPage && selectedSubItem) {
    const isCarPage = /car|suv/i.test(selectedSubItem);
    const isTruckPage = /truck|lorr/i.test(selectedSubItem);
    const brandObj = (isTruckPage ? TRUCK_BRANDS : CAR_BRANDS).find((b) => b.name.toLowerCase() === selectedBrandPage.toLowerCase());
    const liveBrandModels = liveAdminProducts
      .filter((p) => {
        const b = String(p.brand || p.brandName || '').toLowerCase();
        const brandMatch =
          b === selectedBrandPage.toLowerCase() ||
          (selectedBrandPage.toLowerCase().includes(b) && b.length > 1);
        if (!brandMatch) return false;
        return matchesVehicleSubItem(p, selectedSubItem, isCarPage, isTruckPage);
      })
      .map((p) => ({
        ...vehicleDetailFromAdminProduct(p),
        brand: String(p.brand || p.brandName || selectedBrandPage),
        isTruck: isTruckPage,
      }));
    const brandModels = liveBrandModels;

    return (
      <section style={{ minHeight: '60vh', background: '#f8fafc', padding: '20px 24px 40px', maxWidth: '1280px', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '20px', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px 20px' }}>
          <button
            type="button"
            onClick={() => {
              setSelectedBrandPage(null);
              if (typeof window !== 'undefined') {
                const itemSlug = encodeURIComponent(
                  selectedSubItem.replace(/\s*&\s*/g, '-').replace(/\s*\/\s*/g, '-').replace(/\s+/g, '-')
                );
                window.history.pushState({ storeTab: 'finance_insurance' }, '', `/store/CompareVehicles/${itemSlug}`);
              }
            }}
            style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '7px 14px', fontSize: '13px', fontWeight: 600, color: '#0f172a', cursor: 'pointer' }}
          >
            &larr; Back
          </button>
          {brandObj?.logo && (
            <img src={brandObj.logo} alt={selectedBrandPage} style={{ height: '36px', width: 'auto', objectFit: 'contain' }} />
          )}
          <div>
            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: '#0f172a' }}>
              {selectedBrandPage} Models
            </h2>
            <div style={{ fontSize: '12.5px', color: '#64748b' }}>
              {selectedSubItem} &bull; {brandModels.length} model{brandModels.length !== 1 ? 's' : ''} available
            </div>
          </div>
        </div>

        {brandModels.length === 0 ? (
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '32px', textAlign: 'center', color: '#64748b', fontSize: '14px' }}>
            No models added yet for {selectedBrandPage}.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '14px' }}>
            {brandModels.map((v) => (
              <div key={v.id} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', background: '#ffffff' }}>
                <div style={{ height: '145px', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <img src={v.image} alt={`${v.brand} ${v.model}`} style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '6px' }} />
                </div>
                <div style={{ padding: '12px' }}>
                  <button type="button" onClick={() => openVehicleDetail(v)} style={{ display: 'block', padding: 0, border: 'none', background: 'none', textAlign: 'left', fontSize: '14px', fontWeight: 700, color: '#0f172a', cursor: 'pointer' }}>{getVehicleTitle(v)}</button>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#334155', margin: '4px 0 10px' }}>{v.price}</div>
                  <button
                    type="button"
                    onClick={() => openVehicleDetail(v)}
                    style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #ea580c', background: '#ffffff', color: '#ea580c', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    View Offers
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  if (selectedSubItem) {
    const isCarPage = /car|suv/i.test(selectedSubItem);
    const isTruckPage = /truck|lorr/i.test(selectedSubItem);
    const availableBrands = Array.from(new Set([
      ...POPULAR_BRANDS,
      ...liveAdminProducts.map((product) => String(product.brand || product.brandName || '')).filter(Boolean),
    ]));
    const liveMapped = liveAdminProducts
      .filter((p) => matchesVehicleSubItem(p, selectedSubItem, isCarPage, isTruckPage))
      .map((p) => ({
        ...vehicleDetailFromAdminProduct(p),
        isTruck: isTruckPage,
      }));
    const sourceList = liveMapped;
    const filteredCards = sourceList.filter((v) => {
      if (brandFilter && v.brand.toLowerCase() !== brandFilter.toLowerCase()) return false;
      if (modelFilter && !v.model.toLowerCase().includes(modelFilter.toLowerCase())) return false;
      if (priceRangeIdx >= 0) {
        const priceBounds = getVehiclePriceBounds(v.price);
        const [rangeMin, rangeMax] = PRICE_RANGE_LIMITS[priceRangeIdx];
        if (!priceBounds || priceBounds[1] < rangeMin || priceBounds[0] > rangeMax) return false;
      }
      return true;
    });

    const bannerMeta = isTruckPage
      ? { headline: 'Powering your fleet & cargo?\nCheck Now!', bg: '/trucks/tata-signa-2832k.jpg' }
      : /bus|coach/i.test(selectedSubItem)
        ? { headline: 'Looking for commercial buses?\nCheck Now!', bg: '/STARBUS SKL 34+A+D_1.jpg' }
        : /3-wheel|three|auto/i.test(selectedSubItem)
          ? { headline: 'Upgrade your 3-wheeler today?\nCheck Now!', bg: '/trucks/tata-azura-709g.jpg' }
          : /scoot/i.test(selectedSubItem)
            ? { headline: 'Buying your dream scooter?\nCheck Now!', bg: '/bikes/komaki-xone.jpg' }
            : /bike/i.test(selectedSubItem)
              ? { headline: 'Buying your dream bike?\nCheck Now!', bg: '/bikes/hero-splendor.jpg' }
              : { headline: 'Buying your dream car?\nCheck Now!', bg: '/cars/tata-tiago-orange.jpg' };

    return (
      <section style={{ minHeight: '60vh', background: '#f8fafc', padding: '20px 24px 40px', maxWidth: '1280px', margin: '0 auto' }}>
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '300px',
            borderRadius: '14px',
            overflow: 'hidden',
            marginBottom: '18px',
            backgroundImage: `linear-gradient(95deg, rgba(15, 23, 42, 0.88) 0%, rgba(234, 88, 12, 0.72) 55%, rgba(15, 23, 42, 0.45) 100%), url('${bannerMeta.bg}')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '16px 22px',
            boxShadow: '0 10px 24px rgba(15, 23, 42, 0.12)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '24px', lineHeight: 1.18, fontWeight: 800, color: '#ffffff', whiteSpace: 'pre-line', textShadow: '0 2px 8px rgba(0,0,0,0.35)' }}>
                {bannerMeta.headline}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedSubItem(null);
                if (typeof window !== 'undefined') {
                  window.history.pushState({ storeTab: 'finance_insurance' }, '', '/store/CompareVehicles');
                }
              }}
              style={{ background: 'rgba(255,255,255,0.92)', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '7px 14px', fontSize: '12.5px', fontWeight: 700, color: '#0f172a', cursor: 'pointer', whiteSpace: 'nowrap' }}
            >
              &larr; Back
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '5px 6px', gap: '6px', maxWidth: '640px', width: '100%', boxShadow: '0 6px 18px rgba(15, 23, 42, 0.16)' }}>
            <select
              value={brandFilter}
              onChange={(e) => { setBrandFilter(e.target.value); setModelFilter(''); }}
              style={{ border: 'none', padding: '8px 12px', fontSize: '13px', fontWeight: 600, color: '#334155', background: 'transparent', outline: 'none', flex: 1, minWidth: '130px' }}
            >
              <option value="">Select Brand</option>
              {(isTruckPage ? TRUCK_BRANDS.map((b) => b.name) : isCarPage ? CAR_BRANDS.map((b) => b.name) : availableBrands).map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Select Model"
              value={modelFilter}
              onChange={(e) => setModelFilter(e.target.value)}
              style={{ border: 'none', borderLeft: '1px solid #e2e8f0', padding: '8px 12px', fontSize: '13px', color: '#334155', outline: 'none', flex: 1, minWidth: '130px' }}
            />
            <button
              type="button"
              onClick={() => document.getElementById('vehicle-search-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              style={{ background: '#f97316', color: '#ffffff', border: 'none', borderRadius: '8px', padding: '9px 24px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}
            >
              Search
            </button>
          </div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '18px 20px', marginBottom: '16px' }}>
          <h2 style={{ margin: '0 0 6px', fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>{selectedSubItem} in India</h2>
          <p style={{ margin: 0, fontSize: '12.5px', color: '#64748b' }}>
            Explore complete range of {selectedSubItem.toLowerCase()} in India by budget, brand, body type, and features.
          </p>
        </div>

        {isTruckPage ? (
          <>
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '18px 20px', marginBottom: '16px' }}>
              <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>Explore Vehicle By Body Type</h3>
              <div style={{ display: 'flex', gap: '24px', borderBottom: '1px solid #e2e8f0', marginBottom: '16px', overflowX: 'auto' }}>
                {TRUCK_BODY_TYPES.map((bt) => {
                  const activeBt = (truckBodyType || 'Truck') === bt;
                  return (
                    <button
                      key={bt}
                      type="button"
                      onClick={() => setTruckBodyType(bt)}
                      style={{
                        background: 'none',
                        border: 'none',
                        borderBottom: activeBt ? '2.5px solid #ea580c' : '2.5px solid transparent',
                        padding: '8px 2px',
                        fontSize: '13px',
                        fontWeight: activeBt ? 700 : 500,
                        color: activeBt ? '#0f172a' : '#64748b',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {bt}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '14px' }}>
                {liveMapped.filter((t) => !truckBodyType || `${t.brand} ${t.model} ${String(t.adminProduct?.bodyType || '')}`.toLowerCase().includes(truckBodyType.toLowerCase())).map((trk) => (
                  <div key={trk.id} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', background: '#ffffff' }}>
                    <div style={{ height: '135px', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <img src={trk.image} alt={`${trk.brand} ${trk.model}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                    <div style={{ padding: '12px' }}>
                      <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>{trk.brand} {trk.model}</div>
                      <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155', margin: '4px 0 10px' }}>&#8377; {trk.price}</div>
                      <button
                        type="button"
                        onClick={() => openVehicleDetail(trk)}
                        style={{
                          width: '100%',
                          padding: '7px 10px',
                          borderRadius: '6px',
                          border: '1px solid #ea580c',
                          background: '#ffffff',
                          color: '#ea580c',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        View December Offers
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: '14px' }}>
                <button
                  type="button"
                  onClick={() => setTruckBodyType('')}
                  style={{ background: 'none', border: 'none', padding: 0, fontSize: '13px', fontWeight: 600, color: '#ea580c', cursor: 'pointer' }}
                >
                  View All {truckBodyType || 'Truck'}s &rsaquo;
                </button>
              </div>
            </div>

            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '18px 20px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>Explore New Trucks / Lorries By Brand</h3>
                <div style={{ display: 'flex', gap: '14px' }}>
                  {(['Current', 'Upcoming', 'Brands'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setCarBrandTab(t)}
                      style={{
                        background: 'none',
                        border: 'none',
                        borderBottom: carBrandTab === t ? '2px solid #dc2626' : '2px solid transparent',
                        padding: '4px 2px',
                        fontSize: '12.5px',
                        fontWeight: carBrandTab === t ? 700 : 500,
                        color: carBrandTab === t ? '#dc2626' : '#64748b',
                        cursor: 'pointer',
                      }}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '12px' }}>
                {(showAllCarBrands ? TRUCK_BRANDS : TRUCK_BRANDS.slice(0, 10)).map((b) => (
                  <button
                    key={b.name}
                    type="button"
                    onClick={() => {
                      setSelectedBrandPage(b.name);
                      if (typeof window !== 'undefined' && selectedSubItem) {
                        const subSlug = encodeURIComponent(selectedSubItem.replace(/\s*&\s*/g, '-').replace(/\s*\/\s*/g, '-').replace(/\s+/g, '-'));
                        const brandSlug = encodeURIComponent(b.name.replace(/\s+/g, '-'));
                        window.history.pushState({ storeTab: 'finance_insurance' }, '', `/store/CompareVehicles/${subSlug}/${brandSlug}`);
                      }
                    }}
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      padding: '12px 8px',
                      background: '#ffffff',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      color: '#1e293b',
                      cursor: 'pointer',
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <img src={b.logo} alt={b.name} style={{ height: '38px', width: 'auto', objectFit: 'contain' }} />
                    <span>{b.name}</span>
                  </button>
                ))}
              </div>
              {TRUCK_BRANDS.length > 10 && (
                <div style={{ marginTop: '14px', textAlign: 'center' }}>
                  <button
                    type="button"
                    onClick={() => setShowAllCarBrands((v) => !v)}
                    style={{
                      background: 'none',
                      border: '1px solid #dc2626',
                      borderRadius: '6px',
                      padding: '6px 18px',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      color: '#dc2626',
                      cursor: 'pointer',
                    }}
                  >
                    {showAllCarBrands ? 'Show Less' : 'View More'}
                  </button>
                </div>
              )}
            </div>
          </>
        ) : isCarPage ? (
          <>
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '18px 20px', marginBottom: '16px' }}>
              <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>Explore Vehicle By Body Type</h3>
              <div style={{ display: 'flex', gap: '24px', borderBottom: '1px solid #e2e8f0', marginBottom: '16px', overflowX: 'auto' }}>
                {CAR_BODY_TYPES.map((bt) => {
                  const activeBt = (carBodyType || 'SUV') === bt;
                  return (
                    <button
                      key={bt}
                      type="button"
                      onClick={() => setCarBodyType(bt)}
                      style={{
                        background: 'none',
                        border: 'none',
                        borderBottom: activeBt ? '2.5px solid #ea580c' : '2.5px solid transparent',
                        padding: '8px 2px',
                        fontSize: '13px',
                        fontWeight: activeBt ? 700 : 500,
                        color: activeBt ? '#0f172a' : '#64748b',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {bt}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '14px' }}>
                {liveMapped.filter((c) => !carBodyType || `${c.brand} ${c.model} ${String(c.adminProduct?.subCategory || c.adminProduct?.bodyType || '')}`.toLowerCase().includes(carBodyType.toLowerCase())).map((car) => (
                  <div key={car.id} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', background: '#ffffff' }}>
                    <div style={{ height: '135px', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <img src={car.image} alt={`${car.brand} ${car.model}`} style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '6px' }} />
                    </div>
                    <div style={{ padding: '12px' }}>
                      <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>{car.brand} {car.model}</div>
                      <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155', margin: '4px 0 10px' }}>&#8377; {car.price}</div>
                      <button
                        type="button"
                        onClick={() => openVehicleDetail(car)}
                        style={{
                          width: '100%',
                          padding: '7px 10px',
                          borderRadius: '6px',
                          border: '1px solid #ea580c',
                          background: '#ffffff',
                          color: '#ea580c',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        View December Offers
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: '14px' }}>
                <button
                  type="button"
                  onClick={() => setCarBodyType('')}
                  style={{ background: 'none', border: 'none', padding: 0, fontSize: '13px', fontWeight: 600, color: '#ea580c', cursor: 'pointer' }}
                >
                  View All {carBodyType || 'SUV'}s &rsaquo;
                </button>
              </div>
            </div>

            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '18px 20px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>Explore New Vehicle By Brand</h3>
                <div style={{ display: 'flex', gap: '14px' }}>
                  {(['Current', 'Upcoming', 'Brands'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setCarBrandTab(t)}
                      style={{
                        background: 'none',
                        border: 'none',
                        borderBottom: carBrandTab === t ? '2px solid #dc2626' : '2px solid transparent',
                        padding: '4px 2px',
                        fontSize: '12.5px',
                        fontWeight: carBrandTab === t ? 700 : 500,
                        color: carBrandTab === t ? '#dc2626' : '#64748b',
                        cursor: 'pointer',
                      }}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '12px' }}>
                {(showAllCarBrands ? CAR_BRANDS : CAR_BRANDS.slice(0, 10)).map((b) => (
                  <button
                    key={b.name}
                    type="button"
                    onClick={() => {
                      setSelectedBrandPage(b.name);
                      if (typeof window !== 'undefined' && selectedSubItem) {
                        const subSlug = encodeURIComponent(selectedSubItem.replace(/\s*&\s*/g, '-').replace(/\s*\/\s*/g, '-').replace(/\s+/g, '-'));
                        const brandSlug = encodeURIComponent(b.name.replace(/\s+/g, '-'));
                        window.history.pushState({ storeTab: 'finance_insurance' }, '', `/store/CompareVehicles/${subSlug}/${brandSlug}`);
                      }
                    }}
                    style={{
                      border: brandFilter === b.name ? '1.5px solid #dc2626' : '1px solid #e2e8f0',
                      borderRadius: '8px',
                      padding: '12px 8px',
                      background: brandFilter === b.name ? '#fef2f2' : '#ffffff',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      color: '#1e293b',
                      cursor: 'pointer',
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <img src={b.logo} alt={b.name} style={{ height: '38px', width: 'auto', objectFit: 'contain' }} />
                    <span>{b.name}</span>
                  </button>
                ))}
              </div>
              {CAR_BRANDS.length > 10 && (
                <div style={{ marginTop: '14px', textAlign: 'center' }}>
                  <button
                    type="button"
                    onClick={() => setShowAllCarBrands((v) => !v)}
                    style={{
                      background: 'none',
                      border: '1px solid #dc2626',
                      borderRadius: '6px',
                      padding: '6px 18px',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      color: '#dc2626',
                      cursor: 'pointer',
                    }}
                  >
                    {showAllCarBrands ? 'Show Less' : 'View More'}
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '18px 20px', marginBottom: '16px' }}>
            <h3 style={{ margin: '0 0 14px', fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>Search {selectedSubItem} By Brand</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '12px' }}>
              {(() => {
                const isTwoWheelerBrandSection = /bike|scoot/i.test(selectedSubItem || '');
                const isBusOrThreeWheeler = /bus|coach|3-wheel|three|auto/i.test(selectedSubItem || '');
                const liveBrandsForSection = Array.from(
                  new Set(liveMapped.map((v) => v.brand).filter(Boolean))
                );
                const brandItems: Array<{ name: string; logo?: string }> = isTwoWheelerBrandSection
                  ? [
                    ...['Honda', 'Bajaj', 'BMW', 'Mahindra'].map((name) => ({
                      name,
                      logo: BRAND_LOGO_MAP[name],
                    })),
                    ...liveBrandsForSection
                      .filter((name) => !['Honda', 'Bajaj', 'BMW', 'Mahindra'].some((k) => k.toLowerCase() === name.toLowerCase()))
                      .map((name) => ({ name, logo: BRAND_LOGO_MAP[name] })),
                  ]
                  : isBusOrThreeWheeler
                    ? [
                      ...TRUCK_BRANDS.slice(0, 5),
                      ...liveBrandsForSection
                        .filter((name) => !TRUCK_BRANDS.slice(0, 5).some((tb) => tb.name.toLowerCase() === name.toLowerCase()))
                        .map((name) => ({ name, logo: BRAND_LOGO_MAP[name] })),
                    ]
                    : POPULAR_BRANDS.map((name) => ({ name, logo: BRAND_LOGO_MAP[name] }));

                return brandItems.map(({ name: b, logo }) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => {
                      setSelectedBrandPage(b);
                      if (typeof window !== 'undefined' && selectedSubItem) {
                        const subSlug = encodeURIComponent(selectedSubItem.replace(/\s*&\s*/g, '-').replace(/\s*\/\s*/g, '-').replace(/\s+/g, '-'));
                        const brandSlug = encodeURIComponent(b.replace(/\s+/g, '-'));
                        window.history.pushState({ storeTab: 'finance_insurance' }, '', `/store/CompareVehicles/${subSlug}/${brandSlug}`);
                      }
                    }}
                    style={{
                      border: brandFilter === b ? '1.5px solid #dc2626' : '1px solid #e2e8f0',
                      borderRadius: '8px',
                      padding: '14px 8px',
                      background: brandFilter === b ? '#fef2f2' : '#ffffff',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      color: '#1e293b',
                      cursor: 'pointer',
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                    }}
                  >
                    {logo && (
                      <img
                        src={logo}
                        alt={b}
                        style={{ height: '36px', width: 'auto', maxWidth: '72px', objectFit: 'contain' }}
                      />
                    )}
                    <span>{b}</span>
                  </button>
                ));
              })()}
            </div>
          </div>
        )}

        <div id="vehicle-search-results" style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '18px 20px', scrollMarginTop: '20px' }}>
          <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>{selectedSubItem} By Price</h3>
          <div style={{ display: 'flex', gap: '20px', borderBottom: '1px solid #e2e8f0', marginBottom: '16px', overflowX: 'auto' }}>
            <button type="button" onClick={() => setPriceRangeIdx(-1)} aria-pressed={priceRangeIdx === -1} style={{ background: 'none', border: 'none', borderBottom: priceRangeIdx === -1 ? '2px solid #dc2626' : '2px solid transparent', padding: '8px 2px', fontSize: '12.5px', fontWeight: priceRangeIdx === -1 ? 700 : 500, color: priceRangeIdx === -1 ? '#0f172a' : '#64748b', cursor: 'pointer', whiteSpace: 'nowrap' }}>All Prices</button>
            {PRICE_RANGES.map((r, i) => (
              <button
                key={r}
                type="button"
                onClick={() => setPriceRangeIdx(i)}
                style={{
                  background: 'none',
                  border: 'none',
                  borderBottom: priceRangeIdx === i ? '2px solid #dc2626' : '2px solid transparent',
                  padding: '8px 2px',
                  fontSize: '12.5px',
                  fontWeight: priceRangeIdx === i ? 700 : 500,
                  color: priceRangeIdx === i ? '#0f172a' : '#64748b',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {r}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '14px' }}>
            {filteredCards.map((v) => (
              <div key={v.id} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', background: '#ffffff' }}>
                <div style={{ height: '140px', background: '#f1f5f9' }}>
                  <img src={v.image} alt={v.model} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <div style={{ padding: '12px' }}>
                  <button type="button" onClick={() => openVehicleDetail(v)} style={{ display: 'block', padding: 0, border: 'none', background: 'none', textAlign: 'left', fontSize: '13.5px', fontWeight: 700, color: '#0f172a', cursor: 'pointer' }}>{getVehicleTitle(v)}</button>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#334155', margin: '4px 0 10px' }}>{formatListingPrice(v.price)} Onwards</div>
                  <button
                    type="button"
                    onClick={() => openVehicleDetail(v)}
                    style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #dc2626', background: '#ffffff', color: '#dc2626', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    View Offers
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section style={{ minHeight: '60vh', background: '#ffffff' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 24px',
          borderBottom: '1px solid #e2e8f0',
          background: '#ffffff',
          gap: '16px',
          position: 'relative',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
          {NAV_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            const isOpen = openDropdown === cat;
            return (
              <div key={cat} style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setOpenDropdown(isOpen ? null : cat);
                    setOpenSubMenu('new');
                    if (typeof window !== 'undefined') {
                      const slug = encodeURIComponent(
                        cat.replace(/\s*&\s*/g, '-').replace(/\s*\/\s*/g, '-').replace(/\s+/g, '-')
                      );
                      window.history.pushState({ storeTab: 'finance_insurance' }, '', `/store/CompareVehicles/${slug}`);
                    }
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    borderBottom: active ? '2px solid #1e3a8a' : '2px solid transparent',
                    padding: '12px 2px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    color: active ? '#1e3a8a' : '#1e293b',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  <span>{cat}</span>
                  <span style={{ fontSize: '10px', color: '#64748b' }}>&#9662;</span>
                </button>

                {isOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 8px 20px rgba(15,23,42,0.1)',
                      minWidth: '200px',
                      zIndex: 50,
                    }}
                  >
                    {(
                      [
                        { key: 'new' as const, label: `New ${cat}`, items: getNewDropdownItems(cat) },
                        { key: 'used' as const, label: `Used ${cat}`, items: getUsedDropdownItems(cat) },
                      ]
                    ).map((group, gi) => {
                      const subOpen = openSubMenu === group.key;
                      return (
                        <div
                          key={group.key}
                          style={{ position: 'relative' }}
                          onMouseEnter={() => setOpenSubMenu(group.key)}
                        >
                          <button
                            type="button"
                            onClick={() => setOpenSubMenu(subOpen ? null : group.key)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              width: '100%',
                              textAlign: 'left',
                              padding: '12px 16px',
                              background: subOpen ? '#f8fafc' : '#ffffff',
                              border: 'none',
                              borderBottom: gi === 0 ? '1px solid #f1f5f9' : 'none',
                              fontSize: '13px',
                              fontWeight: 600,
                              color: subOpen ? '#1e3a8a' : '#334155',
                              cursor: 'pointer',
                            }}
                          >
                            <span>{group.label}</span>
                            <span style={{ fontSize: '14px', color: '#64748b' }}>&rsaquo;</span>
                          </button>

                          {subOpen && (
                            <div
                              style={{
                                position: 'absolute',
                                top: 0,
                                left: '100%',
                                background: '#ffffff',
                                border: '1px solid #e2e8f0',
                                boxShadow: '0 8px 20px rgba(15,23,42,0.1)',
                                minWidth: '240px',
                                maxHeight: '300px',
                                overflowY: 'auto',
                                zIndex: 60,
                              }}
                            >
                              {group.items.map((item, idx, arr) => (
                                <button
                                  key={item}
                                  type="button"
                                  onClick={() => {
                                    setSelectedSubItem(item);
                                    setOpenDropdown(null);
                                    setOpenSubMenu(null);
                                    if (typeof window !== 'undefined') {
                                      const itemSlug = encodeURIComponent(
                                        item.replace(/\s*&\s*/g, '-').replace(/\s*\/\s*/g, '-').replace(/\s+/g, '-')
                                      );
                                      window.history.pushState({ storeTab: 'finance_insurance' }, '', `/store/CompareVehicles/${itemSlug}`);
                                    }
                                  }}
                                  style={{
                                    display: 'block',
                                    width: '100%',
                                    textAlign: 'left',
                                    padding: '10px 16px',
                                    background: '#ffffff',
                                    border: 'none',
                                    borderBottom: idx < arr.length - 1 ? '1px solid #f1f5f9' : 'none',
                                    fontSize: '13px',
                                    fontWeight: 500,
                                    color: '#334155',
                                    cursor: 'pointer',
                                  }}
                                >
                                  {item}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', fontWeight: 500, color: '#64748b', whiteSpace: 'nowrap', padding: '10px 0' }}>
          <i className="fa-solid fa-location-dot"></i>
          <span>Delhi</span>
          <span style={{ fontSize: '10px' }}>&#9662;</span>
        </div>
      </div>

      {/* BELOW TOP BAR: LATEST VEHICLES, POPULAR VEHICLES, POPULAR BRANDS, TOOLS & SERVICES */}
      <div style={{ maxWidth: '1320px', margin: '0 auto', padding: '20px 24px 40px', display: 'flex', flexDirection: 'column', gap: '20px', background: '#f8fafc' }}>
        {/* 1. LATEST VEHICLES */}
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>Latest Vehicles</h2>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Cars & SUVs');
                setSelectedSubItem('Explore New Cars & SUVs');
              }}
              style={{ background: 'none', border: 'none', color: '#ea580c', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer' }}
            >
              View All Latest Vehicles &rsaquo;
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '14px' }}>
            {['All', 'Cars', 'Bikes', 'Buses', 'Trucks', 'Commercial Trucks'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setLatestFilter(tab)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '8px',
                  border: latestFilter === tab ? '1px solid #fdba74' : '1px solid #e2e8f0',
                  background: latestFilter === tab ? '#fff7ed' : '#ffffff',
                  color: latestFilter === tab ? '#ea580c' : '#475569',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {tab}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '14px' }}>
            {liveAdminProducts
              .map((p: any) => ({
                name: p.productName || p.name || `${p.brand || ''} ${p.model || ''}`.trim() || 'Vehicle',
                price: p.price ? `₹${p.price}` : 'Price Coming Soon',
                image: getProductImages(p)[0] || '',
                type: getAdminVehicleType(p),
                cta: 'View Offers',
                product: p,
              }))
              .filter((v) => {
                if (latestFilter === 'All') return true;
                if (latestFilter === 'Cars') return /car|suv/i.test(v.type);
                if (latestFilter === 'Bikes') return /bike|scoot/i.test(v.type);
                if (latestFilter === 'Buses') return /bus|coach/i.test(v.type);
                if (latestFilter === 'Trucks') return /truck|lorr|tipper/i.test(v.type);
                if (latestFilter === 'Commercial Trucks') return /commercial|truck|lorr|tipper|3-wheel|auto|van/i.test(v.type);
                return String(v.type).toLowerCase().includes(latestFilter.toLowerCase());
              })
              .map((v) => (
                <div key={`${v.product?._id || v.product?.id || v.name}`} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden', background: '#ffffff', display: 'flex', flexDirection: 'column' }}>
                  <div style={{ height: '132px', background: '#f8fafc', overflow: 'hidden' }}>
                    <img src={v.image} alt={v.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
                    <button type="button" onClick={() => openVehicleDetail(vehicleDetailFromAdminProduct(v.product))} style={{ padding: 0, border: 'none', background: 'none', textAlign: 'left', fontSize: '13px', fontWeight: 600, color: '#0f172a', cursor: 'pointer' }}>{v.name}</button>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>{v.price}</div>
                    <button
                      type="button"
                      onClick={() => openVehicleDetail(vehicleDetailFromAdminProduct(v.product))}
                      style={{
                        marginTop: 'auto',
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: '1px solid #f97316',
                        background: '#ffffff',
                        color: '#ea580c',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {v.cta}
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* 2. POPULAR VEHICLES */}
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>Popular Vehicles</h2>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Cars & SUVs');
                setSelectedSubItem('Popular Cars & SUVs');
              }}
              style={{ background: 'none', border: 'none', color: '#ea580c', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer' }}
            >
              View All Popular Vehicles &rsaquo;
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '14px' }}>
            {['Cars', 'Bikes', 'Buses', 'Trucks', 'Commercial Vehicles'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setPopularFilter(tab)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '8px',
                  border: popularFilter === tab ? '1px solid #fdba74' : '1px solid #e2e8f0',
                  background: popularFilter === tab ? '#fff7ed' : '#ffffff',
                  color: popularFilter === tab ? '#ea580c' : '#475569',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {tab}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '14px' }}>
            {liveAdminProducts
              .map((p: any) => ({
                name: p.productName || p.name || `${p.brand || ''} ${p.model || ''}`.trim() || 'Vehicle',
                price: p.price ? `₹${p.price}` : 'Price Coming Soon',
                image: getProductImages(p)[0] || '',
                type: p.vehicleType || p.category || p.type || 'Cars',
                cta: 'View Offers',
                product: p,
              }))
              .filter((v) => !popularFilter || String(v.type).toLowerCase().includes(popularFilter.replace(/s$/i, '').toLowerCase()))
              .map((v) => (
                <div key={`${v.product?._id || v.product?.id || v.name}`} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden', background: '#ffffff', display: 'flex', flexDirection: 'column' }}>
                  <div style={{ height: '132px', background: '#f8fafc', overflow: 'hidden' }}>
                    <img src={v.image} alt={v.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
                    <button type="button" onClick={() => openVehicleDetail(vehicleDetailFromAdminProduct(v.product))} style={{ padding: 0, border: 'none', background: 'none', textAlign: 'left', fontSize: '13px', fontWeight: 600, color: '#0f172a', cursor: 'pointer' }}>{v.name}</button>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>{v.price}</div>
                    <button
                      type="button"
                      onClick={() => openVehicleDetail(vehicleDetailFromAdminProduct(v.product))}
                      style={{
                        marginTop: 'auto',
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: '1px solid #f97316',
                        background: '#ffffff',
                        color: '#ea580c',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {v.cta}
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* 3. POPULAR BRANDS */}
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>Popular Brands</h2>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Cars & SUVs');
                setSelectedSubItem('Popular Brands');
              }}
              style={{ background: 'none', border: 'none', color: '#ea580c', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer' }}
            >
              View All Brands &rsaquo;
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(105px, 1fr))', gap: '12px' }}>
            {[
              { name: 'Maruti Suzuki', logo: '/car-brands/maruti-suzuki.png' },
              { name: 'Tata Motors', logo: '/car-brands/tata.png' },
              { name: 'Mahindra', logo: '/car-brands/mahindra.png' },
              { name: 'Ashok Leyland', logo: '/truck-brands/ashok-leyland.jpg' },
              { name: 'Hyundai', logo: '/car-brands/hyundai.png' },
              { name: 'Eicher', logo: '/truck-brands/eicher.jpg' },
              { name: 'Honda', logo: '/car-brands/honda.png' },
              { name: 'BharatBenz', logo: '/truck-brands/bharatbenz.jpg' },
            ].map((b) => (
              <button
                key={b.name}
                type="button"
                onClick={() => setSelectedBrandPage(b.name)}
                style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '10px 8px',
                  background: '#ffffff',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                }}
              >
                <img src={b.logo} alt={b.name} style={{ width: '48px', height: '48px', objectFit: 'contain' }} />
                <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#334155', textAlign: 'center' }}>{b.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 4. TOOLS & SERVICES */}
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px 20px' }}>
          <h2 style={{ margin: '0 0 16px', fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>Tools &amp; Services</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(115px, 1fr))', gap: '12px' }}>
            {[
              { label: 'Dealers', img: '/tools-icons/dealers.png' },
              { label: 'Service Centers', img: '/tools-icons/service-centers.png' },
              { label: 'Spare Parts', img: '/tools-icons/spare-parts.png' },
              { label: 'Body Makers', img: '/tools-icons/body-makers.png' },
              { label: 'EMI Calculator', img: '/tools-icons/emi-calculator.png' },
              { label: 'Compare Vehicles', img: '/tools-icons/compare-vehicles.png' },
              { label: 'Ask For Price', img: '/tools-icons/ask-for-price.png' },
            ].map((tool) => (
              <button
                key={tool.label}
                type="button"
                onClick={() => {
                  if (tool.label === 'Compare Vehicles') {
                    setSelectedCategory('Cars & SUVs');
                    setSelectedSubItem('Compare Cars & SUVs');
                  } else {
                    setSelectedCategory('Cars & SUVs');
                    setSelectedSubItem('Explore New Cars & SUVs');
                  }
                }}
                style={{
                  border: 'none',
                  background: 'transparent',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  padding: '6px',
                }}
              >
                {tool.img ? (
                  <img
                    src={tool.img}
                    alt={tool.label}
                    style={{ width: '68px', height: '68px', objectFit: 'contain', borderRadius: '9999px' }}
                  />
                ) : (
                  <div
                    style={{
                      width: '68px',
                      height: '68px',
                      borderRadius: '9999px',
                      background: 'linear-gradient(180deg, #fff4eb 0%, #faf8f5 100%)',
                      border: '1px solid #fed7aa',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#ea580c',
                      fontSize: '22px',
                    }}
                  >
                    <i className={`fa-solid ${(tool as { icon?: string }).icon || 'fa-circle-info'}`}></i>
                  </div>
                )}
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155', textAlign: 'center' }}>{tool.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
