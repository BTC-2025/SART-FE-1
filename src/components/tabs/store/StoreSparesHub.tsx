'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import './StoreSparesCardActions.css';
import {
  StoreProduct,
  formatPrice,
  ALL_STORE_PRODUCTS,
  VEHICLE_TYPES,
  YEARS_LIST
} from '../storeProductsData';
import {
  BIKE_DETAILED_CATEGORIES,
  CAR_DETAILED_CATEGORIES,
  EXTENDED_ACCESSORIES_CATALOG,
  VehicleSpareCategory,
  getVehicleDetailedCategories
} from '../storeSparesAccessoriesData';

interface StoreSparesHubProps {
  showToast: (msg: string) => void;
  setSelectedProductModal: (product: StoreProduct) => void;
  handleAddToCart: (product: StoreProduct) => void;
  wishlist: string[];
  toggleWishlist: (id: string) => void;
  selectedVehicleType: string;
  selectedBrand: string;
  selectedModel: string;
  selectedYear: string;
  selectedFuel: string;
  setSelectedFuel: (fuel: string) => void;
  garageActive: boolean;
  setShowAddVehicleModal: (open: boolean) => void;
  appliedVehicleSearch: {
    type: string;
    brand: string;
    model: string;
    year: string;
    fuel: string;
    category: string;
  } | null;
  handleVehicleTypeChange: (type: string) => void;
  availableBrands: string[];
  handleBrandChange: (brand: string) => void;
  setSelectedModel: (model: string) => void;
  availableModels: string[];
  setSelectedYear: (year: string) => void;
  handleApplyVehicleSearch: () => void;
  search: string;
  setSearch: (s: string) => void;
  onOpenAccessoriesPointModal?: () => void;
}

export default function StoreSparesHub({
  showToast,
  setSelectedProductModal,
  handleAddToCart,
  wishlist,
  toggleWishlist,
  selectedVehicleType,
  selectedBrand,
  selectedModel,
  selectedYear,
  selectedFuel,
  setSelectedFuel,
  appliedVehicleSearch,
  handleVehicleTypeChange,
  availableBrands,
  handleBrandChange,
  setSelectedModel,
  availableModels,
  setSelectedYear,
  handleApplyVehicleSearch,
  search,
  setSearch,
  onOpenAccessoriesPointModal
}: StoreSparesHubProps) {
  const router = useRouter();
  // Selected category filter
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [selectedSubItem, setSelectedSubItem] = useState<string | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    bike_engine: true,
    bike_aftermarket: false,
    car_engine_fluids: true
  });

  // Customizable Quick Filter Pills (Brand, Price Budget, Tyre & Gear filter)
  const [budgetFilter, setBudgetFilter] = useState<string>('all');
  const [customTagFilter, setCustomTagFilter] = useState<string>('all');

  // Toggle Category Accordion in Sidebar
  const toggleCategoryExpand = (catId: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [catId]: !prev[catId]
    }));
  };

  // Determine which detailed categories to show based on selected vehicle
  const activeDetailedCategories: VehicleSpareCategory[] = useMemo(() => {
    const effectiveType = appliedVehicleSearch ? appliedVehicleSearch.type : selectedVehicleType;
    return getVehicleDetailedCategories(effectiveType);
  }, [appliedVehicleSearch, selectedVehicleType]);

  const [backendSpares, setBackendSpares] = useState<StoreProduct[]>([]);
  const [backendGuides, setBackendGuides] = useState<any[]>([]);
  const [showAddHubPage, setShowAddHubPage] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const p = decodeURIComponent(window.location.pathname).toLowerCase();
    return p.includes('add products');
  });
  const [addHubTab, setAddHubTab] = useState<'products' | 'point'>('products');
  const [accessoriesPoints, setAccessoriesPoints] = useState<any[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem('sart_accessories_points');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [vendorForm, setVendorForm] = useState({
    shopName: '',
    ownerName: '',
    mobile: '',
    address: '',
    mapPin: '',
    businessCategory: 'Both',
    taxId: ''
  });

  const [productForm, setProductForm] = useState({
    name: '',
    category: 'Spare Part',
    vehicleType: 'Car',
    brand: '',
    model: '',
    sku: '',
    price: '',
    stock: '10',
    image: ''
  });

  const [isRegisteredVendor, setIsRegisteredVendor] = useState(false);
  const [showVendorRegModal, setShowVendorRegModal] = useState(false);
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [showAddPointModal, setShowAddPointModal] = useState(false);
  const [pendingVendorAction, setPendingVendorAction] = useState<'add_product' | 'add_point' | null>(null);

  const [pointForm, setPointForm] = useState({
    storeName: '',
    services: 'Installation, Audio, Tyres, Custom Fittings',
    hours: '9:00 AM - 9:00 PM',
    contact: '',
    coordinates: ''
  });

  const handleVendorActionClick = (action: 'add_product' | 'add_point') => {
    if (isRegisteredVendor) {
      if (action === 'add_product') setShowAddProductModal(true);
      else setShowAddPointModal(true);
    } else {
      setPendingVendorAction(action);
      setShowVendorRegModal(true);
    }
  };

  const handleVendorRegSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorForm.shopName.trim() || !vendorForm.ownerName.trim() || !vendorForm.mobile.trim() || !vendorForm.address.trim()) {
      showToast('Please fill in all required vendor registration fields.');
      return;
    }
    localStorage.setItem('sart_spares_vendor_registered', 'true');
    setIsRegisteredVendor(true);
    setShowVendorRegModal(false);
    showToast('Vendor registered & verified!');
    if (pendingVendorAction === 'add_product') setShowAddProductModal(true);
    if (pendingVendorAction === 'add_point') setShowAddPointModal(true);
    setPendingVendorAction(null);
  };

  const handleAddProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.name.trim() || !productForm.price.trim()) {
      showToast('Product Name and Price are required.');
      return;
    }
    try {
      const res = await fetch('/api/spares', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: productForm.name.trim(),
          brand: productForm.brand.trim() || 'OEM Genuine',
          vehicleType: productForm.vehicleType.toLowerCase().includes('bike') ? 'bike' : 'car',
          compatible: [productForm.model.trim(), productForm.brand.trim(), productForm.vehicleType].filter(Boolean),
          systemCategory: productForm.category,
          subSystem: productForm.sku.trim() || 'OEM',
          price: Number(productForm.price) || 0,
          desc: `SKU: ${productForm.sku.trim() || 'OEM'} • Stock: ${productForm.stock || 10}`,
          image: productForm.image.trim() || undefined
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.item) {
          setBackendSpares((prev) => [
            {
              id: data.item.id,
              name: data.item.name,
              brand: data.item.brand,
              category: data.item.systemCategory,
              vehicle: data.item.vehicleType === 'bike' ? 'Bike' : 'Car',
              price: Number(data.item.price),
              originalPrice: Number(data.item.price),
              rating: 4.8,
              reviews: 1,
              desc: data.item.desc,
              compatibleWith: Array.isArray(data.item.compatible) ? data.item.compatible.join(', ') : '',
              image: data.item.image,
              inStock: true,
              isService: false,
              deliveryType: 'Self-Ship',
              icon: 'fa-gears',
              section: 'spares'
            },
            ...prev
          ]);
        }
        setShowAddProductModal(false);
        setProductForm({ name: '', category: 'Spare Part', vehicleType: 'Car', brand: '', model: '', sku: '', price: '', stock: '10', image: '' });
        showToast('Product added to Spare Parts & Accessories catalog!');
      }
    } catch {
      showToast('Failed to add product.');
    }
  };

  const handleAddPointSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pointForm.storeName.trim() || !pointForm.contact.trim()) {
      showToast('Point/Store Name and Contact Info are required.');
      return;
    }
    const newPoint = { id: `pt-${Date.now()}`, ...pointForm };
    const updated = [newPoint, ...accessoriesPoints];
    setAccessoriesPoints(updated);
    localStorage.setItem('sart_accessories_points', JSON.stringify(updated));
    setShowAddPointModal(false);
    setPointForm({ storeName: '', services: 'Installation, Audio, Tyres, Custom Fittings', hours: '9:00 AM - 9:00 PM', contact: '', coordinates: '' });
    showToast('Accessories Point added to store locator!');
  };

  useEffect(() => {
    const rawType = (appliedVehicleSearch?.type || selectedVehicleType || 'all').toLowerCase();
    const params = new URLSearchParams();
    if (rawType && rawType !== 'all') {
      params.set('vehicleType', rawType);
    }

    let active = true;
    fetch(`/api/spares?${params.toString()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.success || !Array.isArray(data.items)) return;
        const mapped: StoreProduct[] = data.items.map((item: any) => ({
          id: item.id,
          name: item.name,
          brand: item.brand,
          category: item.systemCategory,
          vehicle: item.vehicleType === 'bike' ? 'Bike' : 'Car',
          price: Number(item.price),
          originalPrice: Number(item.originalPrice || item.price),
          rating: Number(item.rating || 4.7),
          reviews: Number(item.reviews || 50),
          desc: item.desc,
          compatibleWith: Array.isArray(item.compatible) ? item.compatible.join(', ') : '',
          image: item.image,
          inStock: item.inStock !== false,
          isService: false,
          deliveryType: 'Self-Ship'
        }));
        setBackendSpares(mapped);
        setBackendGuides(Array.isArray(data.guides) ? data.guides : []);
      })
      .catch(() => {
        if (active) setBackendSpares([]);
      });
    return () => {
      active = false;
    };
  }, [appliedVehicleSearch?.type, selectedVehicleType]);

  if (showAddHubPage) {
    return (
      <section className="store-hub-section fade-in" style={{ padding: '24px', maxWidth: '900px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              onClick={() => {
                setShowAddHubPage(false);
                if (typeof window !== 'undefined') {
                  window.history.pushState({}, '', '/store/SpareParts');
                }
              }}
              style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', fontWeight: 700, cursor: 'pointer' }}
            >
              &larr; Back
            </button>
            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: '#456cc9ff' }}>
              Add Products &amp; Accessories Point
            </h2>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              onClick={() => setAddHubTab('products')}
              style={{
                padding: '9px 16px',
                borderRadius: '8px',
                border: addHubTab === 'products' ? 'none' : '1px solid #cbd5e1',
                background: addHubTab === 'products' ? '#2563eb' : '#ffffff',
                color: addHubTab === 'products' ? '#ffffff' : '#334155',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Add Products
            </button>
            <button
              type="button"
              onClick={() => setAddHubTab('point')}
              style={{
                padding: '9px 16px',
                borderRadius: '8px',
                border: addHubTab === 'point' ? 'none' : '1px solid #cbd5e1',
                background: addHubTab === 'point' ? '#0f172a' : '#ffffff',
                color: addHubTab === 'point' ? '#ffffff' : '#334155',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Add Accessories Point
            </button>
          </div>
        </div>

        {addHubTab === 'products' ? (
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '22px' }}>
            <h3 style={{ margin: '0 0 14px 0', fontSize: '17px', fontWeight: 800 }}>Add Product (Spare Parts &amp; Accessories)</h3>
            <form onSubmit={handleAddProductSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <select
                  value={productForm.vehicleType}
                  onChange={(e) => setProductForm((p) => ({ ...p, vehicleType: e.target.value, brand: '' }))}
                  style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                >
                  {VEHICLE_TYPES.map((vt) => (
                    <option key={vt.id} value={vt.id}>{vt.label}</option>
                  ))}
                </select>
                <input
                  required
                  placeholder="Brand (e.g. Maruti Suzuki, Bajaj) *"
                  value={productForm.brand}
                  onChange={(e) => setProductForm((p) => ({ ...p, brand: e.target.value }))}
                  style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input
                  placeholder="Model (e.g. Swift, Pulsar 150)"
                  value={productForm.model}
                  onChange={(e) => setProductForm((p) => ({ ...p, model: e.target.value }))}
                  style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
                <select
                  value={productForm.category}
                  onChange={(e) => setProductForm((p) => ({ ...p, category: e.target.value }))}
                  style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                >
                  <option value="Spare Part">Spare Part</option>
                  <option value="Accessory">Accessory</option>
                </select>
              </div>
              <input
                required
                placeholder="Product Name *"
                value={productForm.name}
                onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))}
                style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <input
                  placeholder="Part Number / SKU"
                  value={productForm.sku}
                  onChange={(e) => setProductForm((p) => ({ ...p, sku: e.target.value }))}
                  style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
                <input
                  required
                  type="number"
                  placeholder="Price (₹) *"
                  value={productForm.price}
                  onChange={(e) => setProductForm((p) => ({ ...p, price: e.target.value }))}
                  style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
                <input
                  type="number"
                  placeholder="Stock Quantity"
                  value={productForm.stock}
                  onChange={(e) => setProductForm((p) => ({ ...p, stock: e.target.value }))}
                  style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <input
                placeholder="Product Image URL"
                value={productForm.image}
                onChange={(e) => setProductForm((p) => ({ ...p, image: e.target.value }))}
                style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
              <button
                type="submit"
                style={{ padding: '11px', borderRadius: '8px', border: 'none', background: '#2563eb', color: '#ffffff', fontWeight: 700, cursor: 'pointer' }}
              >
                Publish Product
              </button>
            </form>
          </div>
        ) : (
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '22px' }}>
            <h3 style={{ margin: '0 0 14px 0', fontSize: '17px', fontWeight: 800 }}>Add Accessories Point (Store / Service Location)</h3>
            <form onSubmit={handleAddPointSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input required placeholder="Point / Store Name *" value={pointForm.storeName} onChange={(e) => setPointForm((p) => ({ ...p, storeName: e.target.value }))} style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input placeholder="Services Offered (Installation, Audio, Tyres, Custom Fittings)" value={pointForm.services} onChange={(e) => setPointForm((p) => ({ ...p, services: e.target.value }))} style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input placeholder="Operating Hours" value={pointForm.hours} onChange={(e) => setPointForm((p) => ({ ...p, hours: e.target.value }))} style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input required placeholder="Contact Info (Phone / Email) *" value={pointForm.contact} onChange={(e) => setPointForm((p) => ({ ...p, contact: e.target.value }))} style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input placeholder="Exact Map Coordinates (e.g. 12.9716, 77.5946)" value={pointForm.coordinates} onChange={(e) => setPointForm((p) => ({ ...p, coordinates: e.target.value }))} style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <button type="submit" style={{ padding: '11px', borderRadius: '8px', border: 'none', background: '#0f172a', color: '#ffffff', fontWeight: 700, cursor: 'pointer' }}>
                Save Accessories Point
              </button>
            </form>
          </div>
        )}
      </section>
    );
  }

  // Backend-driven spares catalog (no frontend hardcoded default list)
  const combinedCatalog: StoreProduct[] = backendSpares;

  // Filtered products list
  const filteredProducts = useMemo(() => {
    return combinedCatalog.filter(item => {
      // 1. If fitment is active, check vehicle match or universal
      if (appliedVehicleSearch && appliedVehicleSearch.type) {
        const appliedTypeLower = appliedVehicleSearch.type.toLowerCase();
        const itemVehLower = (item.vehicle || '').toLowerCase();
        const compatLower = (item.compatibleWith || '').toLowerCase();
        const isMatch = itemVehLower === 'universal' || itemVehLower === appliedTypeLower || compatLower.includes(appliedTypeLower) || compatLower.includes('all');
        if (!isMatch) {
          return false;
        }
      }

      // 2. Category & Subcategory filter
      if (selectedSubItem) {
        const query = selectedSubItem.toLowerCase().trim();
        const blob = `${item.name} ${item.desc} ${item.section} ${item.category} ${item.compatibleWith || ''}`.toLowerCase();
        // search for subcategory keyword
        const words = query.split(/\s+/);
        const match = words.some(w => w.length > 3 && blob.includes(w));
        if (!match && !blob.includes(query.slice(0, 4))) return false;
      } else if (selectedCategoryId !== 'all') {
        const cat = activeDetailedCategories.find(c => c.id === selectedCategoryId);
        if (cat) {
          const blob = `${item.name} ${item.desc} ${item.section} ${item.category} ${item.compatibleWith || ''}`.toLowerCase();
          // match keywords of the main category
          const cleanName = cat.name.replace(/[0-9.]/g, '').toLowerCase();
          const keys = cleanName.split(/[,&/]+/).map(s => s.trim()).filter(Boolean);
          const hasMatch = keys.some(k => blob.includes(k.slice(0, 4)));
          if (!hasMatch) return false;
        }
      }

      // 3. Customizable Budget Filter
      if (budgetFilter !== 'all') {
        if (budgetFilter === 'under_1k' && item.price > 1000) return false;
        if (budgetFilter === '1k_3k' && (item.price < 1000 || item.price > 3000)) return false;
        if (budgetFilter === '3k_7k' && (item.price < 3000 || item.price > 7000)) return false;
        if (budgetFilter === 'above_7k' && item.price < 7000) return false;
      }

      // 4. Customizable Item Types (Tyres, Helmets, Goggles, Dashcam)
      if (customTagFilter !== 'all') {
        const text = `${item.name} ${item.desc} ${item.section}`.toLowerCase();
        if (customTagFilter === 'tyre' && !text.includes('tyre') && !text.includes('wheel')) return false;
        if (customTagFilter === 'helmet' && !text.includes('helmet') && !text.includes('visor')) return false;
        if (customTagFilter === 'goggles' && !text.includes('goggle') && !text.includes('glasses')) return false;
        if (customTagFilter === 'dash' && !text.includes('dashcam') && !text.includes('mount') && !text.includes('display')) return false;
        if (customTagFilter === 'wear' && !text.includes('jacket') && !text.includes('glove') && !text.includes('boot')) return false;
      }

      // 5. Text Search query
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return `${item.name} ${item.desc} ${item.vehicle} ${item.compatibleWith || ''}`.toLowerCase().includes(q);
      }

      return true;
    });
  }, [combinedCatalog, appliedVehicleSearch, selectedCategoryId, selectedSubItem, budgetFilter, customTagFilter, search, activeDetailedCategories]);

  if (showAddHubPage) {
    return (
      <section className="store-hub-section fade-in" style={{ padding: '24px', maxWidth: '900px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              onClick={() => {
                setShowAddHubPage(false);
                if (typeof window !== 'undefined') {
                  window.history.pushState({}, '', '/store/SpareParts');
                }
              }}
              style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', fontWeight: 700, cursor: 'pointer' }}
            >
              &larr; Back
            </button>

          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              onClick={() => setAddHubTab('products')}
              style={{
                padding: '9px 16px',
                borderRadius: '8px',
                border: addHubTab === 'products' ? 'none' : '1px solid #cbd5e1',
                background: addHubTab === 'products' ? '#2563eb' : '#ffffff',
                color: addHubTab === 'products' ? '#ffffff' : '#334155',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Add Products
            </button>
            <button
              type="button"
              onClick={() => setAddHubTab('point')}
              style={{
                padding: '9px 16px',
                borderRadius: '8px',
                border: addHubTab === 'point' ? 'none' : '1px solid #cbd5e1',
                background: addHubTab === 'point' ? '#0f172a' : '#ffffff',
                color: addHubTab === 'point' ? '#ffffff' : '#334155',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Add Accessories Point
            </button>
          </div>
        </div>

        {addHubTab === 'products' ? (
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '22px' }}>
            <h3 style={{ margin: '0 0 14px 0', fontSize: '17px', fontWeight: 800 }}>Add Product (Spare Parts &amp; Accessories)</h3>
            <form onSubmit={handleAddProductSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <select
                  value={productForm.vehicleType}
                  onChange={(e) => setProductForm((p) => ({ ...p, vehicleType: e.target.value, brand: '' }))}
                  style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                >
                  {VEHICLE_TYPES.map((vt) => (
                    <option key={vt.id} value={vt.id}>{vt.label}</option>
                  ))}
                </select>
                <input
                  required
                  placeholder="Brand (e.g. Maruti Suzuki, Bajaj) *"
                  value={productForm.brand}
                  onChange={(e) => setProductForm((p) => ({ ...p, brand: e.target.value }))}
                  style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input
                  placeholder="Model (e.g. Swift, Pulsar 150)"
                  value={productForm.model}
                  onChange={(e) => setProductForm((p) => ({ ...p, model: e.target.value }))}
                  style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
                <select
                  value={productForm.category}
                  onChange={(e) => setProductForm((p) => ({ ...p, category: e.target.value }))}
                  style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                >
                  <option value="Spare Part">Spare Part</option>
                  <option value="Accessory">Accessory</option>
                </select>
              </div>
              <input
                required
                placeholder="Product Name *"
                value={productForm.name}
                onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))}
                style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <input
                  placeholder="Part Number / SKU"
                  value={productForm.sku}
                  onChange={(e) => setProductForm((p) => ({ ...p, sku: e.target.value }))}
                  style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
                <input
                  required
                  type="number"
                  placeholder="Price (₹) *"
                  value={productForm.price}
                  onChange={(e) => setProductForm((p) => ({ ...p, price: e.target.value }))}
                  style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
                <input
                  type="number"
                  placeholder="Stock Quantity"
                  value={productForm.stock}
                  onChange={(e) => setProductForm((p) => ({ ...p, stock: e.target.value }))}
                  style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <input
                placeholder="Product Image URL"
                value={productForm.image}
                onChange={(e) => setProductForm((p) => ({ ...p, image: e.target.value }))}
                style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
              <button
                type="submit"
                style={{ padding: '11px', borderRadius: '8px', border: 'none', background: '#2563eb', color: '#ffffff', fontWeight: 700, cursor: 'pointer' }}
              >
                Publish Product
              </button>
            </form>
          </div>
        ) : (
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '22px' }}>
            <h3 style={{ margin: '0 0 14px 0', fontSize: '17px', fontWeight: 800 }}>Add Accessories Point (Store / Service Location)</h3>
            <form onSubmit={handleAddPointSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input required placeholder="Point / Store Name *" value={pointForm.storeName} onChange={(e) => setPointForm((p) => ({ ...p, storeName: e.target.value }))} style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input placeholder="Services Offered (Installation, Audio, Tyres, Custom Fittings)" value={pointForm.services} onChange={(e) => setPointForm((p) => ({ ...p, services: e.target.value }))} style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input placeholder="Operating Hours" value={pointForm.hours} onChange={(e) => setPointForm((p) => ({ ...p, hours: e.target.value }))} style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input required placeholder="Contact Info (Phone / Email) *" value={pointForm.contact} onChange={(e) => setPointForm((p) => ({ ...p, contact: e.target.value }))} style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input placeholder="Exact Map Coordinates (e.g. 12.9716, 77.5946)" value={pointForm.coordinates} onChange={(e) => setPointForm((p) => ({ ...p, coordinates: e.target.value }))} style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <button type="submit" style={{ padding: '11px', borderRadius: '8px', border: 'none', background: '#0f172a', color: '#ffffff', fontWeight: 700, cursor: 'pointer' }}>
                Save Accessories Point
              </button>
            </form>
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="">
      {/* 1. BOODMO VEHICLE FITMENT SELECTOR BAR: Type, Brand, Model, Year, Fuel (Default Empty Option) */}
      <div className="boodmo-fitment-selector-card">
        <div className="fitment-header-row">
          <div className="fitment-title-wrap">
            <i className="fa-solid fa-car-tunnel"></i>
            <div>
              <h3>Select Your Vehicle for 100% Guaranteed Fitment</h3>
              <p>Enter make, model &amp; year to see compatible OEM &amp; OES genuine spare parts &amp; direct-seller accessories.</p>
            </div>
          </div>

          <div className="fitment-actions-wrap">
            {appliedVehicleSearch && (
              <div className="active-fitment-badge">
                <i className="fa-solid fa-circle-check"></i>
                <span>Fitment Active: <strong>{appliedVehicleSearch.year} {appliedVehicleSearch.brand} {appliedVehicleSearch.model}</strong></span>
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setAddHubTab('products')}
                style={{
                  padding: '9px 16px',
                  borderRadius: '8px',
                  border: addHubTab === 'products' ? 'none' : '1px solid #cbd5e1',
                  background: addHubTab === 'products' ? '#2563eb' : '#ffffff',
                  color: addHubTab === 'products' ? '#ffffff' : '#334155',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Add Products &amp; Accessories Point
              </button>
            </div>
          </div>
        </div>

        <div className="boodmo-dropdown-row">
          {/* 1. Vehicle Type */}
          <div className="boodmo-select-col">
            <label><i className="fa-solid fa-shapes"></i> 1. Vehicle Type</label>
            <select
              value={selectedVehicleType}
              onChange={(e) => handleVehicleTypeChange(e.target.value)}
            >
              <option value="">Select Vehicle Type</option>
              {VEHICLE_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Brand / Make */}
          <div className="boodmo-select-col">
            <label><i className="fa-solid fa-copyright"></i> 2. Brand / Make</label>
            <select
              value={selectedBrand}
              onChange={(e) => handleBrandChange(e.target.value)}
              disabled={!selectedVehicleType}
            >
              <option value="">Select Brand</option>
              {availableBrands.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>

          {/* 3. Model */}
          <div className="boodmo-select-col">
            <label><i className="fa-solid fa-car-rear"></i> 3. Model</label>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              disabled={!selectedBrand}
            >
              <option value="">Select Model</option>
              {availableModels.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          {/* 4. Year */}
          <div className="boodmo-select-col">
            <label><i className="fa-regular fa-calendar"></i> 4. Year</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              disabled={!selectedModel}
            >
              <option value="">Select Year</option>
              {YEARS_LIST.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          {/* 5. Variant / Fuel */}
          <div className="boodmo-select-col">
            <label><i className="fa-solid fa-gas-pump"></i> 5. Fuel / Variant</label>
            <select
              value={selectedFuel}
              onChange={(e) => setSelectedFuel(e.target.value)}
              disabled={!selectedYear}
            >
              <option value="">Select Fuel</option>
              {['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid'].map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>

          {/* Apply Button */}
          <div className="boodmo-btn-col">
            <button
              type="button"
              className="btn-boodmo-find-parts"
              onClick={handleApplyVehicleSearch}
            >
              <i className="fa-solid fa-magnifying-glass"></i>
              <span>Find Parts</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. SPLIT LAYOUT: Left Spare Categories Sidebar + Right E-Commerce Grid */}
      <div className="store-split-layout" style={{ display: 'block', marginTop: 0, paddingTop: 0 }}>
        {/* LEFT SIDEBAR: Detailed Categories based on user reference image */}

        {/* RIGHT CONTENT: Products Grid */}
        <main className="store-right-content" style={{ width: '100%' }}>

          {/* Product E-Commerce Cards Grid */}
          <div
            className="boodmo-products-grid"
            style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '18px' }}
          >
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="boodmo-product-card cursor-pointer"
                onClick={() => setSelectedProductModal(product)}
              >
                <div className="boodmo-card-media">
                  {product.badge && (
                    <span className="boodmo-badge-ribbon">{product.badge}</span>
                  )}
                  <button
                    type="button"
                    className={`btn-card-wishlist ${wishlist.includes(product.id) ? 'active' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleWishlist(product.id);
                      showToast(
                        wishlist.includes(product.id)
                          ? `Removed from Wishlist: ${product.name}`
                          : `Added to Wishlist: ${product.name}`
                      );
                    }}
                  >
                    <i className={wishlist.includes(product.id) ? 'fa-solid fa-heart' : 'fa-regular fa-heart'}></i>
                  </button>
                  <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=600&q=80';
                    }}
                  />
                  <div className="boodmo-fitment-indicator">
                    <i className="fa-solid fa-shield-check"></i>
                    <span>Compatible: {product.compatibleWith || product.vehicle || 'Universal'}</span>
                  </div>
                </div>

                <div className="boodmo-card-content">
                  <div className="boodmo-rating-row">
                    <div className="rating-badge">
                      <i className="fa-solid fa-star"></i> {product.rating || 4.8} <span>({product.reviewsCount || 150})</span>
                    </div>
                    <span className="direct-seller-tag">
                      <i className="fa-solid fa-box-open"></i> Self-Ship
                    </span>
                  </div>

                  <h4 className="boodmo-product-title" title={product.name}>{product.name}</h4>
                  <p className="boodmo-product-desc">{product.desc}</p>

                  <div className="boodmo-price-row">
                    <div className="price-info">
                      <span className="current-price">{formatPrice(product.price)}</span>
                      {product.originalPrice && (
                        <span className="original-price">{formatPrice(product.originalPrice)}</span>
                      )}
                    </div>
                  </div>

                  <div className="boodmo-card-actions-grid">
                    <button
                      type="button"
                      className="btn-boodmo-add-cart"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAddToCart(product);
                      }}
                    >
                      <i className="fa-solid fa-cart-shopping"></i>
                      <span>Add to Cart</span>
                    </button>

                    <button
                      type="button"
                      className="btn-boodmo-pay"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAddToCart(product);
                        router.push('/home/cart');
                      }}
                    >
                      <i className="fa-regular fa-credit-card"></i>
                      <span>Pay</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filteredProducts.length === 0 && (
            <div className="text-center" style={{ padding: '48px 20px', background: '#f8fafc', borderRadius: '16px', border: '1px dashed #cbd5e1' }}>
              <i className="fa-solid fa-box-open" style={{ fontSize: '36px', color: '#94a3b8', marginBottom: '12px' }}></i>
              <h4 style={{ fontSize: '16px', fontWeight: 800, color: '#1e293b', margin: '0 0 6px' }}>No Spares or Accessories Found</h4>
              <p style={{ fontSize: '13px', color: '#64748b', margin: '0 0 14px' }}>Try resetting the filters or searching for another keyword like 'tyre', 'helmet', 'spark plug'.</p>
              <button
                type="button"
                className="btn-modal-primary"
                onClick={() => {
                  setSelectedCategoryId('all');
                  setSelectedSubItem(null);
                  setBudgetFilter('all');
                  setCustomTagFilter('all');
                  setSearch('');
                }}
              >
                Clear All Filters
              </button>
            </div>
          )}
        </main>
      </div>

      {/* BACKEND-DRIVEN BODY PARTS & FAILURE REPLACEMENT GUIDE */}
      {backendGuides.length > 0 && (
        <div style={{ marginTop: '28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {backendGuides.map((guide: any) => (
            <div
              key={guide.vehicleType}
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '16px',
                padding: '22px 24px',
                boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)'
              }}
            >
              <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: 800, color: '#0f172a' }}>
                {guide.title}
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '16px', marginBottom: '18px' }}>
                <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '14px 16px', border: '1px solid #e2e8f0' }}>
                  <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>
                    A. Outside Body Parts (Exterior)
                  </h4>
                  {(guide.outsideSections || []).map((sec: any) => (
                    <p key={sec.group} style={{ margin: '0 0 8px 0', fontSize: '12.5px', lineHeight: 1.5, color: '#334155' }}>
                      <strong>{sec.group}:</strong> {sec.items}
                    </p>
                  ))}
                </div>

                <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '14px 16px', border: '1px solid #e2e8f0' }}>
                  <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>
                    B. Inside / Under-Body Parts
                  </h4>
                  {(guide.insideSections || []).map((sec: any) => (
                    <p key={sec.group} style={{ margin: '0 0 8px 0', fontSize: '12.5px', lineHeight: 1.5, color: '#334155' }}>
                      <strong>{sec.group}:</strong> {sec.items}
                    </p>
                  ))}
                </div>
              </div>

              <h4 style={{ margin: '0 0 10px 0', fontSize: '14.5px', fontWeight: 700, color: '#0f172a' }}>
                C. When a Part Stops Working Ã¢â€ â€™ What to Change &amp; Extra Parts to Add
              </h4>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                  <thead>
                    <tr style={{ background: '#f1f5f9', textAlign: 'left' }}>
                      <th style={{ padding: '10px 12px', borderBottom: '1px solid #e2e8f0' }}>What Stopped Working</th>
                      <th style={{ padding: '10px 12px', borderBottom: '1px solid #e2e8f0' }}>Main Part to Change (Replace)</th>
                      <th style={{ padding: '10px 12px', borderBottom: '1px solid #e2e8f0' }}>Extra Parts to Add Alongside It</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(guide.failureRows || []).map((row: any) => (
                      <tr key={row.issue} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '9px 12px', fontWeight: 600, color: '#0f172a' }}>{row.issue}</td>
                        <td style={{ padding: '9px 12px', color: '#dc2626', fontWeight: 600 }}>{row.mainPart}</td>
                        <td style={{ padding: '9px 12px', color: '#334155' }}>{row.extraParts}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
      {accessoriesPoints.length > 0 && (
        <div style={{ marginTop: '24px', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px' }}>
          <h4 style={{ margin: '0 0 12px 0', fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>
            Accessories Points &amp; Nearby Fitting Centers
          </h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
            {accessoriesPoints.map((pt) => (
              <div key={pt.id} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', background: '#f8fafc' }}>
                <div style={{ fontWeight: 700, fontSize: '14px', color: '#0f172a' }}>{pt.storeName}</div>
                <div style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>{pt.services}</div>
                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>Hours: {pt.hours} • {pt.contact}</div>
                {pt.coordinates && <div style={{ fontSize: '11.5px', color: '#2563eb', marginTop: '4px' }}>Map: {pt.coordinates}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Seller / Vendor Registration Gate Modal */}
      {showVendorRegModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '16px' }}>
          <div style={{ background: '#fff', borderRadius: '14px', maxWidth: '500px', width: '100%', padding: '20px', maxHeight: '88vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800 }}>Spare Parts &amp; Accessories Seller Registration</h3>
              <button type="button" onClick={() => setShowVendorRegModal(false)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer' }}>×</button>
            </div>
            <form onSubmit={handleVendorRegSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input required placeholder="Business / Shop Name *" value={vendorForm.shopName} onChange={(e) => setVendorForm((p) => ({ ...p, shopName: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input required placeholder="Owner / Contact Person Name *" value={vendorForm.ownerName} onChange={(e) => setVendorForm((p) => ({ ...p, ownerName: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input required placeholder="Verified Mobile Number *" value={vendorForm.mobile} onChange={(e) => setVendorForm((p) => ({ ...p, mobile: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input required placeholder="Store / Workshop Address *" value={vendorForm.address} onChange={(e) => setVendorForm((p) => ({ ...p, address: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input placeholder="Google Maps Location Pin / Coordinates" value={vendorForm.mapPin} onChange={(e) => setVendorForm((p) => ({ ...p, mapPin: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <select value={vendorForm.businessCategory} onChange={(e) => setVendorForm((p) => ({ ...p, businessCategory: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                <option value="Spare Parts Seller">Spare Parts Seller</option>
                <option value="Accessories Point">Accessories Point</option>
                <option value="Both">Both (Spare Parts &amp; Accessories Point)</option>
              </select>
              <input placeholder="Tax / Business ID (GSTIN / PAN / Shop License - Optional)" value={vendorForm.taxId} onChange={(e) => setVendorForm((p) => ({ ...p, taxId: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <button type="submit" style={{ padding: '10px', borderRadius: '8px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                Complete Registration &amp; Continue
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Product Modal */}
      {showAddProductModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '16px' }}>
          <div style={{ background: '#fff', borderRadius: '14px', maxWidth: '500px', width: '100%', padding: '20px', maxHeight: '88vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800 }}>Add Product (Spare Parts &amp; Accessories)</h3>
              <button type="button" onClick={() => setShowAddProductModal(false)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer' }}>×</button>
            </div>
            <form onSubmit={handleAddProductSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input required placeholder="Product Name *" value={productForm.name} onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <select value={productForm.category} onChange={(e) => setProductForm((p) => ({ ...p, category: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                <option value="Spare Part">Spare Part</option>
                <option value="Accessory">Accessory</option>
              </select>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                <select value={productForm.vehicleType} onChange={(e) => setProductForm((p) => ({ ...p, vehicleType: e.target.value }))} style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                  <option value="Car">Car</option>
                  <option value="Bike">Bike</option>
                </select>
                <input placeholder="Brand" value={productForm.brand} onChange={(e) => setProductForm((p) => ({ ...p, brand: e.target.value }))} style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                <input placeholder="Model" value={productForm.model} onChange={(e) => setProductForm((p) => ({ ...p, model: e.target.value }))} style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                <input placeholder="Part Number / SKU" value={productForm.sku} onChange={(e) => setProductForm((p) => ({ ...p, sku: e.target.value }))} style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                <input required type="number" placeholder="Price (₹) *" value={productForm.price} onChange={(e) => setProductForm((p) => ({ ...p, price: e.target.value }))} style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                <input type="number" placeholder="Stock" value={productForm.stock} onChange={(e) => setProductForm((p) => ({ ...p, stock: e.target.value }))} style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              </div>
              <input placeholder="Image URL" value={productForm.image} onChange={(e) => setProductForm((p) => ({ ...p, image: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <button type="submit" style={{ padding: '10px', borderRadius: '8px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                Publish Product
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Accessories Point Modal */}
      {showAddPointModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '16px' }}>
          <div style={{ background: '#fff', borderRadius: '14px', maxWidth: '500px', width: '100%', padding: '20px', maxHeight: '88vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800 }}>Add Accessories Point (Store / Service Location)</h3>
              <button type="button" onClick={() => setShowAddPointModal(false)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer' }}>×</button>
            </div>
            <form onSubmit={handleAddPointSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input required placeholder="Point / Store Name *" value={pointForm.storeName} onChange={(e) => setPointForm((p) => ({ ...p, storeName: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input placeholder="Services Offered (Installation, Audio, Tyres, Custom Fittings)" value={pointForm.services} onChange={(e) => setPointForm((p) => ({ ...p, services: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input placeholder="Operating Hours" value={pointForm.hours} onChange={(e) => setPointForm((p) => ({ ...p, hours: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input required placeholder="Contact Info (Phone / Email) *" value={pointForm.contact} onChange={(e) => setPointForm((p) => ({ ...p, contact: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input placeholder="Exact Map Coordinates (e.g. 12.9716, 77.5946)" value={pointForm.coordinates} onChange={(e) => setPointForm((p) => ({ ...p, coordinates: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <button type="submit" style={{ padding: '10px', borderRadius: '8px', border: 'none', background: '#0f172a', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                Save Accessories Point
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
