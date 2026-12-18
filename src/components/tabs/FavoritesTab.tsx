'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Trash2, ArrowRight, Car, ShoppingBag, ChevronDown, Heart } from 'lucide-react';
import { useSartStore } from '@/store/useSartStore';
import { ALL_STORE_PRODUCTS, StoreProduct } from '@/components/tabs/StoreTab';

type FavCategory =
  | 'ALL'
  | 'VEHICLES'
  | 'STORE'
  | 'RIDES'
  | 'CARRIERS'
  | 'RENTALS'
  | 'DRIVERS'
  | 'PARKINGS';

interface SavedCardItem {
  id: string;
  category: Exclude<FavCategory, 'ALL'>;
  categoryLabel: string;
  subBadge: string;
  title: string;
  specs: string;
  price: number;
  priceText: string;
  image?: string;
  bannerBg: string;
  actionHref?: string;
  rawStore?: StoreProduct;
}

const BANNER_COLORS = ['#0B3B78', '#3B0CA3', '#1E293B', '#0F4C5C'];

export default function FavoritesTab() {
  const router = useRouter();
  const { activeTab, wishlist, toggleWishlist, clearWishlist, markWishlistSeen, addToCart, setActiveTab } = useSartStore();

  const [filter, setFilter] = useState<FavCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'RECENT' | 'PRICE_ASC' | 'PRICE_DESC'>('RECENT');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [backendSpares, setBackendSpares] = useState<StoreProduct[]>([]);
  const [backendVehicles, setBackendVehicles] = useState<any[]>([]);

  useEffect(() => {
    if (activeTab !== 'favorites') return;
    markWishlistSeen();
    let active = true;

    Promise.allSettled([
      fetch('/api/spares', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
      fetch('/AdminSart/api/product/all', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
      fetch('http://localhost:5000/api/business/vehicles-catalog/products', { cache: 'no-store' }).then((r) =>
        r.ok ? r.json() : null
      ),
    ]).then(([sparesRes, adminVehRes, bizVehRes]) => {
      if (!active) return;

      if (sparesRes.status === 'fulfilled' && sparesRes.value?.success && Array.isArray(sparesRes.value.items)) {
        setBackendSpares(
          sparesRes.value.items.map((item: any) => ({
            id: item.id,
            name: item.name,
            brand: item.brand,
            category: item.systemCategory || 'Genuine Spares',
            vehicle: item.vehicleType === 'bike' ? 'Bike' : 'Car',
            price: Number(item.price) || 0,
            originalPrice: Number(item.originalPrice || item.price) || 0,
            rating: Number(item.rating || 4.8),
            reviews: Number(item.reviews || 1),
            desc: item.desc || '',
            compatibleWith: Array.isArray(item.compatible) ? item.compatible.join(', ') : '',
            image: item.image,
            inStock: item.inStock !== false,
            isService: false,
            deliveryType: 'Self-Ship',
          }))
        );
      }

      const adminList =
        adminVehRes.status === 'fulfilled'
          ? Array.isArray(adminVehRes.value?.products)
            ? adminVehRes.value.products
            : Array.isArray(adminVehRes.value?.data)
              ? adminVehRes.value.data
              : []
          : [];
      const bizList =
        bizVehRes.status === 'fulfilled'
          ? Array.isArray(bizVehRes.value?.products)
            ? bizVehRes.value.products
            : Array.isArray(bizVehRes.value?.data)
              ? bizVehRes.value.data
              : []
          : [];

      setBackendVehicles([...adminList, ...bizList]);
    });

    return () => {
      active = false;
    };
  }, [activeTab]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Only resolve items actually saved in user's wishlist (zero default/mock items)
  const savedItems = useMemo<SavedCardItem[]>(() => {
    const ids = Array.isArray(wishlist) ? wishlist : [];
    if (ids.length === 0) return [];

    const allSpares = [...backendSpares, ...ALL_STORE_PRODUCTS];
    const items: SavedCardItem[] = [];

    ids.forEach((id, idx) => {
      const veh = backendVehicles.find((v) => String(v._id || v.id) === String(id));
      if (veh) {
        const priceNum = Number(veh.price || 0);
        const specsParts = [
          veh.fuelType || veh.specs?.fuelType,
          veh.transmission || veh.specs?.transmission,
          veh.brand || veh.specs?.brandName,
        ].filter(Boolean);
        items.push({
          id: String(veh._id || veh.id),
          category: 'VEHICLES',
          categoryLabel: 'VEHICLES',
          subBadge: String(veh.vehicleType || 'VEHICLE').toUpperCase(),
          title: String(veh.name || veh.productName || 'Vehicle'),
          specs: specsParts.join(' • ') || String(veh.description || 'Verified Vehicle'),
          price: priceNum,
          priceText: `₹${priceNum.toLocaleString('en-IN')}`,
          image: veh.image,
          bannerBg: BANNER_COLORS[idx % BANNER_COLORS.length],
          actionHref: `/store/newvehicle/${encodeURIComponent(veh.slug || veh._id || veh.id)}`,
        });
        return;
      }

      const part = allSpares.find((p) => String(p.id) === String(id));
      if (part) {
        const priceNum = Number(part.price || 0);
        items.push({
          id: String(part.id),
          category: 'STORE',
          categoryLabel: 'STORE & PARTS',
          subBadge: String(part.category || 'SPARE PART').toUpperCase(),
          title: part.name,
          specs: [(part as any).brand, part.vehicle, part.compatibleWith].filter(Boolean).join(' • ') || part.desc,
          price: priceNum,
          priceText: `₹${priceNum.toLocaleString('en-IN')}`,
          image: part.image,
          bannerBg: BANNER_COLORS[idx % BANNER_COLORS.length],
          rawStore: part,
        });
      }
    });

    return items;
  }, [wishlist, backendVehicles, backendSpares]);

  const counts = useMemo(() => {
    const map: Record<FavCategory, number> = {
      ALL: savedItems.length,
      VEHICLES: 0,
      STORE: 0,
      RIDES: 0,
      CARRIERS: 0,
      RENTALS: 0,
      DRIVERS: 0,
      PARKINGS: 0,
    };
    savedItems.forEach((item) => {
      map[item.category] += 1;
    });
    return map;
  }, [savedItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = savedItems.filter((item) => {
      if (filter !== 'ALL' && item.category !== filter) return false;
      if (q) {
        return (
          item.title.toLowerCase().includes(q) ||
          item.specs.toLowerCase().includes(q) ||
          item.subBadge.toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (sortBy === 'PRICE_ASC') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === 'PRICE_DESC') {
      list = [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [savedItems, filter, searchQuery, sortBy]);

  if (activeTab !== 'favorites') return null;

  const tabs: Array<{ id: FavCategory; label: string }> = [
    { id: 'ALL', label: 'All Saved' },
    { id: 'VEHICLES', label: 'Vehicles' },
    { id: 'STORE', label: 'Store & Parts' },
    { id: 'RIDES', label: 'Rides & Transit' },
    { id: 'CARRIERS', label: 'Carriers & Logistics' },
    { id: 'RENTALS', label: 'Rentals' },
    { id: 'DRIVERS', label: 'Drivers' },
    { id: 'PARKINGS', label: 'Parkings' },
  ];

  const activeTabLabel = tabs.find((t) => t.id === filter)?.label || 'All Saved';

  const handleBookOrCart = (item: SavedCardItem) => {
    if (item.actionHref) {
      router.push(item.actionHref);
      return;
    }
    if (item.rawStore) {
      addToCart({
        id: `${item.rawStore.id}-${Date.now()}`,
        name: item.rawStore.name,
        price: item.rawStore.price,
        originalPrice: item.rawStore.originalPrice,
        image: item.rawStore.image,
        icon: item.rawStore.icon || 'fa-box',
        category: item.rawStore.category,
        quantity: 1,
      });
      showToast(`Added to cart: ${item.title}`);
      router.push('/home/cart');
    }
  };

  return (
    <div className="min-h-[85vh] bg-[#f8fafc] py-6 px-4 sm:px-6">
      <div className="max-w-[1240px] mx-auto space-y-6">
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 bg-[#0f172a] text-white px-5 py-3 rounded-xl shadow-lg text-sm font-semibold">
            {toastMessage}
          </div>
        )}

        {/* Search, Sort & Clear All Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search saved items, specs..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF5201]"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="appearance-none bg-white border border-slate-200 rounded-xl pl-3.5 pr-9 py-2.5 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#FF5201] cursor-pointer"
              >
                <option value="RECENT">Recently Saved</option>
                <option value="PRICE_ASC">Price: Low to High</option>
                <option value="PRICE_DESC">Price: High to Low</option>
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <button
              type="button"
              onClick={() => {
                clearWishlist();
                showToast('Cleared all saved items');
              }}
              disabled={savedItems.length === 0}
              className="inline-flex items-center gap-1.5 bg-white hover:bg-red-50 border border-slate-200 text-slate-700 hover:text-red-600 px-4 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-40 cursor-pointer transition"
            >
              <Trash2 className="w-4 h-4" />
              Clear All
            </button>
          </div>
        </div>

        {/* Section Heading */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-[#0f172a] tracking-tight">{activeTabLabel}</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Showing all saved vehicles, parts, rides, rentals, drivers, and parkings.
            </p>
          </div>
          <span className="bg-white border border-slate-200 text-slate-600 text-xs font-bold px-3 py-1.5 rounded-lg shrink-0">
            {filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {/* Cards Grid or Empty State */}
        {filteredItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#FF5201] flex items-center justify-center mx-auto">
              <Heart className="w-6 h-6" />
            </div>
            <h3 className="text-base font-extrabold text-slate-800">No saved items yet</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Save vehicles or store parts by tapping the heart icon, and they will appear here.
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('store')}
              className="mt-2 inline-flex items-center gap-2 bg-[#FF5201] hover:bg-orange-600 text-white text-sm font-bold px-5 py-2.5 rounded-xl cursor-pointer transition"
            >
              Explore Store
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition"
              >
                {/* Colored Banner Header */}
                <div
                  className="relative h-44 flex items-center justify-center overflow-hidden"
                  style={{
                    backgroundColor: item.bannerBg,
                    backgroundImage: 'radial-gradient(rgba(255,255,255,0.14) 1px, transparent 1px)',
                    backgroundSize: '14px 14px',
                  }}
                >
                  <span className="absolute top-3.5 left-3.5 bg-white text-[#0f172a] text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md shadow-sm">
                    {item.categoryLabel}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      toggleWishlist(item.id);
                      showToast(`Removed ${item.title}`);
                    }}
                    aria-label={`Remove ${item.title}`}
                    className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white text-slate-600 hover:text-red-600 flex items-center justify-center shadow-sm cursor-pointer transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.title}
                      className="h-32 w-auto object-contain drop-shadow-md"
                    />
                  ) : item.category === 'VEHICLES' ? (
                    <Car className="w-12 h-12 text-white/90" />
                  ) : (
                    <ShoppingBag className="w-12 h-12 text-white/90" />
                  )}
                </div>

                {/* Card Body */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <span className="inline-block bg-orange-50 text-[#FF5201] text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md">
                      {item.subBadge}
                    </span>
                    <h3 className="text-lg font-extrabold text-[#0f172a] leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2">{item.specs}</p>
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-3">
                    <div className="text-xl font-black text-[#0f172a]">{item.priceText}</div>
                    <button
                      type="button"
                      onClick={() => handleBookOrCart(item)}
                      className="inline-flex items-center gap-1.5 bg-[#FF5201] hover:bg-orange-600 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl shadow-sm cursor-pointer transition"
                    >
                      Book Now
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
