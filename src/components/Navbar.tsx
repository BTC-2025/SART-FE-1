'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import './Navbar.css';
import './UserSideBitTool.css';
import UserAuthModal from './UserAuthModal';
import CitySelectorModal from './modals/CitySelectorModal';
import { useSartStore } from '../store/useSartStore';

export default function Navbar() {
  const { wallet, activeTab, setActiveTab, wishlistUnseenCount, markWishlistSeen, cart, isBitToolOpen, toggleBitTool } = useSartStore();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isBittoolOpen, setIsBittoolOpen] = useState(false);
  const bittoolRef = useRef<HTMLDivElement>(null);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchRef = useRef<HTMLDivElement>(null);
  const [currentLocation, setCurrentLocation] = useState('Chennai');
  const profileRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const SEARCH_OPTIONS = [
    { title: 'Road Ride Booking', kw: ['ride', 'taxi', 'car', 'cab', 'economy', 'suv'], modal: 'modal-ride', icon: 'fa-car', color: 'var(--primary)' },
    { title: 'Logistics Cargo Truck', kw: ['carrier', 'truck', 'logistics', 'delivery', 'cargo'], modal: 'modal-carrier', icon: 'fa-truck', color: 'var(--secondary)' },
    { title: 'Hourly Vehicle Rental', kw: ['rental', 'key', 'nexon', 'himalayan', 'bike', 'motorcycle'], modal: 'modal-rental', icon: 'fa-key', color: 'var(--accent)' },
    { title: 'Personal Chauffeur Hire', kw: ['driver', 'chauffeur', 'verified'], modal: 'modal-drivers', icon: 'fa-user-tie', color: 'var(--warning)' },
    { title: 'Shared Parking Spot', kw: ['parking', 'slot', 'ev slot'], modal: 'modal-parking', icon: 'fa-square-p', color: '#8b5cf6' },
    { title: 'Mechanic Diagnostic Visit', kw: ['mechanic', 'repair', 'wheel', 'overhaul'], modal: 'modal-mechanic', icon: 'fa-screwdriver-wrench', color: '#64748b' },
    { title: 'Ferry & Yacht Sea Booking', kw: ['sea', 'ferry', 'yacht', 'maritime', 'boat', 'water'], modal: 'modal-sea', icon: 'fa-ship', color: 'var(--success)' },
    { title: 'Flight & Heli Air Booking', kw: ['air', 'flight', 'helicopter', 'chopper', 'plane', 'sky'], modal: 'modal-air', icon: 'fa-plane', color: 'var(--warning)' },
    { title: 'Train Vande Bharat Book', kw: ['train', 'express', 'metro', 'railway', 'vande', 'rajdhani'], modal: 'modal-train', icon: 'fa-train', color: '#c864ff' }
  ];

  const [captainProfile, setCaptainProfile] = useState<{ name?: string; email?: string; phone?: string } | null>(null);
  const [userSession, setUserSession] = useState<{ id?: string; name?: string; email?: string; phone?: string; avatar?: string; token?: string } | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isCityModalOpen, setIsCityModalOpen] = useState(false);

  useEffect(() => {
    const loadSession = () => {
      try {
        const stored = localStorage.getItem('sart_user_session');
        if (stored) {
          const parsed = JSON.parse(stored);
          setUserSession(parsed);
          if (!parsed.name || !parsed.email || parsed.name === 'User') {
            const token = parsed.token || localStorage.getItem('sart_user_token') || localStorage.getItem('sart_admin_token') || '';
            if (token) {
              const matchPhone = String(parsed.phone || '').replace(/\D/g, '').slice(-10);
              fetch('/AdminSart/api/user/all', {
                headers: { Authorization: `Bearer ${token}` },
              })
              .then((r) => (r.ok ? r.json() : null))
              .then((d) => {
                const list = d?.users || d?.data?.users || d?.data || (Array.isArray(d) ? d : []);
                if (!Array.isArray(list)) return;
                const found = list.find((u: any) => {
                  const uPhone = String(u.phone || '').replace(/\D/g, '').slice(-10);
                  return (matchPhone && uPhone === matchPhone) || (parsed.email && u.email === parsed.email);
                });
                if (!found) return;
                const next = {
                  ...parsed,
                  name: found.name || parsed.name,
                  email: found.email || parsed.email,
                  phone: found.phone || parsed.phone,
                  avatar: found.avatar || parsed.avatar,
                  createdAt: found.createdAt || parsed.createdAt,
                };
                setUserSession(next);
                localStorage.setItem('sart_user_session', JSON.stringify(next));
              })
              .catch(() => { });
            }
          }
          const qParams = new URLSearchParams();
          if (parsed.token) qParams.append('token', parsed.token);
          if (parsed.phone) qParams.append('phone', parsed.phone);
          if (parsed.email) qParams.append('email', parsed.email);

          const headers: HeadersInit = {
            'Content-Type': 'application/json'
          };
          if (parsed.token) {
            headers['Authorization'] = `Bearer ${parsed.token}`;
          }

          fetch(`http://localhost:5000/api/user/profile?${qParams.toString()}`, { headers })
            .then(res => {
              if (!res.ok) return null;
              return res.json();
            })
            .then(data => {
              if (data && data.success && data.data && (data.data.name || data.data.email || data.data.phone)) {
                const merged = { ...parsed, ...data.data };
                setUserSession(merged);
                localStorage.setItem('sart_user_session', JSON.stringify(merged));
              }
            })
            .catch(() => { });
        } else {
          setUserSession(null);
        }
      } catch (e) {
        setUserSession(null);
      }
    };
    loadSession();

    const handleSessionChange = () => loadSession();
    window.addEventListener('user-session-changed', handleSessionChange);
    window.addEventListener('storage', handleSessionChange);
    return () => {
      window.removeEventListener('user-session-changed', handleSessionChange);
      window.removeEventListener('storage', handleSessionChange);
    };
  }, []);

  useEffect(() => {
    if (!userSession) return;
    const uid =
      userSession.userId ||
      userSession.id ||
      userSession._id ||
      `USR-${String(userSession.phone || userSession.email || '001').replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase()}`;
    fetch('/api/superadmin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: uid,
        name: userSession.name || userSession.fullName || '',
        email: userSession.email || userSession.primaryEmail || '',
        phone: userSession.phone || '',
        avatar: userSession.avatar || '',
        createdAt: userSession.createdAt,
      }),
    }).catch(() => {});
  }, [userSession]);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('sart_captain_session');
        if (stored) {
          setCaptainProfile(JSON.parse(stored));
        }
      }
    } catch (e) { }
  }, []);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        const storedLoc = localStorage.getItem('sart_user_location');
        if (storedLoc) {
          setCurrentLocation(storedLoc);
        }
      }
    } catch (e) { }

    const handleLocationUpdate = (e: any) => {
      setCurrentLocation(e.detail);
    };
    window.addEventListener('updateLocation', handleLocationUpdate);
    return () => window.removeEventListener('updateLocation', handleLocationUpdate);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
      if (bittoolRef.current && !bittoolRef.current.contains(event.target as Node)) {
        setIsBittoolOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        // Don't close or clear search if user is interacting with the Virtual Keyboard panel
        const isClickInsideVk = (event.target as HTMLElement)?.closest('.bnx-vk-panel');
        if (!isClickInsideVk) {
          setIsSearchExpanded(false);
          setSearchQuery('');
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);



  const searchQueryRef = useRef(searchQuery);
  useEffect(() => {
    searchQueryRef.current = searchQuery;
  }, [searchQuery]);

  const handleSearchSubmit = (rawQuery: string) => {
    const q = (rawQuery || '').trim().toLowerCase();
    if (!q) return;

    // 1. Carriers & Freight Logistics (truck, cargo, tempo, parcel, etc.)
    if (
      q.includes('carrier') ||
      q.includes('truck') ||
      q.includes('cargo') ||
      q.includes('logistics') ||
      q.includes('tempo') ||
      q.includes('lorry') ||
      q.includes('freight') ||
      q.includes('parcel') ||
      q.includes('delivery') ||
      q.includes('transport')
    ) {
      setActiveTab('carrier');
      router.push('/home/carrier', { scroll: false });
      if (typeof window !== 'undefined' && (window as any).openModal) {
        (window as any).openModal('modal-carrier');
      }
    }
    // 2. Rides, Cabs & Transport (ride, cab, taxi, auto, car, bike, flight, train, etc.)
    else if (
      q.includes('ride') ||
      q.includes('cab') ||
      q.includes('taxi') ||
      q.includes('auto') ||
      q.includes('uber') ||
      q.includes('ola') ||
      q.includes('car') ||
      q.includes('flight') ||
      q.includes('heli') ||
      q.includes('train') ||
      q.includes('rail') ||
      q.includes('ferry') ||
      q.includes('sea') ||
      q.includes('yacht')
    ) {
      setActiveTab('ride');
      router.push('/home/ride', { scroll: false });
      if (typeof window !== 'undefined' && (window as any).openModal) {
        (window as any).openModal('modal-ride');
      }
    }
    // 3. Hourly & Daily Vehicle Rentals (rental, rent, scooter, bike, etc.)
    else if (
      q.includes('rental') ||
      q.includes('rent') ||
      q.includes('hire') ||
      q.includes('self drive') ||
      q.includes('scooter') ||
      q.includes('motorcycle') ||
      q.includes('bike') ||
      q.includes('nexon') ||
      q.includes('himalayan') ||
      q.includes('activa')
    ) {
      setActiveTab('rental');
      router.push('/home/rental', { scroll: false });
      if (typeof window !== 'undefined' && (window as any).openModal) {
        (window as any).openModal('modal-rental');
      }
    }
    // 4. Safe Parking Slots & EV Slots
    else if (
      q.includes('parking') ||
      q.includes('park') ||
      q.includes('slot') ||
      q.includes('ev slot') ||
      q.includes('valet') ||
      q.includes('space')
    ) {
      setActiveTab('parking');
      router.push('/home/parking', { scroll: false });
      if (typeof window !== 'undefined' && (window as any).openModal) {
        (window as any).openModal('modal-parking');
      }
    }
    // 5. Community Hub & Union Directory
    else if (
      q.includes('community') ||
      q.includes('union') ||
      q.includes('social') ||
      q.includes('voice') ||
      q.includes('bulletin') ||
      q.includes('chat') ||
      q.includes('forum') ||
      q.includes('member')
    ) {
      setActiveTab('community');
      router.push('/home/community', { scroll: false });
      if (typeof window !== 'undefined' && (window as any).openModal) {
        (window as any).openModal('modal-community');
      }
    }
    // 6. Professional Drivers & Chauffeurs
    else if (
      q.includes('driver') ||
      q.includes('chauffeur') ||
      q.includes('pilot') ||
      q.includes('captain')
    ) {
      setActiveTab('drivers');
      router.push('/home/drivers', { scroll: false });
      if (typeof window !== 'undefined' && (window as any).openModal) {
        (window as any).openModal('modal-drivers');
      }
    }
    // 7. Mechanic & Vehicle Repairs
    else if (
      q.includes('mechanic') ||
      q.includes('repair') ||
      q.includes('service') ||
      q.includes('puncture') ||
      q.includes('overhaul')
    ) {
      setActiveTab('mechanic');
      router.push('/home/mechanic', { scroll: false });
      if (typeof window !== 'undefined' && (window as any).openModal) {
        (window as any).openModal('modal-mechanic');
      }
    }
    // 8. Store / Shop / Products
    else if (
      q.includes('store') ||
      q.includes('shop') ||
      q.includes('buy') ||
      q.includes('parts') ||
      q.includes('spares') ||
      q.includes('accessories')
    ) {
      setActiveTab('store');
      router.push('/store', { scroll: false });
    }
    // 9. Tracks / Orders / Bookings
    else if (
      q.includes('track') ||
      q.includes('booking') ||
      q.includes('order') ||
      q.includes('history')
    ) {
      setActiveTab('booking');
      router.push('/booking', { scroll: false });
    }
    // 10. Fallback matching against SEARCH_OPTIONS
    else {
      const match = SEARCH_OPTIONS.find(opt =>
        opt.title.toLowerCase().includes(q) ||
        opt.kw.some(k => k.includes(q) || q.includes(k))
      );
      if (match) {
        if (typeof window !== 'undefined' && (window as any).openModal) {
          (window as any).openModal(match.modal);
        }
      } else {
        // Default to rides if generic
        setActiveTab('ride');
        router.push('/home/ride', { scroll: false });
      }
    }

    setIsSearchExpanded(false);
    setSearchQuery('');
  };

  // Listen for virtual keyboard typing from Bit-Tool
  useEffect(() => {
    const handleVirtualKey = (e: any) => {
      const key = e.detail?.key;
      if (!key) return;

      setIsSearchExpanded(true);

      if (key === 'Backspace') {
        setSearchQuery(prev => prev.slice(0, -1));
      } else if (key === 'Enter') {
        handleSearchSubmit(searchQueryRef.current);
      } else if (key === 'Space') {
        setSearchQuery(prev => prev + ' ');
      } else if (key === 'Esc') {
        setIsSearchExpanded(false);
        setSearchQuery('');
      } else if (key.length === 1) {
        setSearchQuery(prev => prev + key);
      }
    };

    window.addEventListener('sart-virtual-keypress', handleVirtualKey);
    return () => window.removeEventListener('sart-virtual-keypress', handleVirtualKey);
  }, []);

  return (
    <header className="web-navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div className="nav-brand" onClick={() => {
          if (typeof window !== 'undefined') {
            const { useSartStore } = require('@/store/useSartStore');
            useSartStore.getState().setActiveTab('home');
          }
        }} style={{ cursor: 'pointer' }}>
          <i className="fa-solid fa-compass-drafting brand-icon"></i>
          <span>SART</span>
          <span className="brand-badge">UNIVERSAL</span>
        </div>

        <div className="location-nav-btn" style={{ flexShrink: 0, alignSelf: 'center', cursor: 'pointer' }} onClick={() => {
          setIsCityModalOpen(true);
        }}>
          <i className="fa-solid fa-location-dot"></i>
          <span id="nav-location-txt" >{currentLocation}</span>
          <i className="fa-solid fa-chevron-down" style={{ fontSize: '10px' }}></i>
        </div>
      </div>

      <nav className="nav-links">
        <div
          className={`nav-link ${['home', 'ride', 'carrier', 'rental', 'drivers', 'community', 'mechanic', 'parking'].includes(activeTab) ? 'active' : ''}`}
          id="nav-btn-home"
          onClick={() => {
            setActiveTab('home');
            router.push('/', { scroll: false });
          }}
        >
          <span>Home</span>
        </div>
        <div
          className={`nav-link ${activeTab === 'store' ? 'active' : ''}`}
          id="nav-btn-store"
          onClick={() => {
            setActiveTab('store');
            router.push('/store', { scroll: false });
          }}
        >
          <span>Store</span>
        </div>
        <div
          className={`nav-link ${activeTab === 'booking' ? 'active' : ''}`}
          id="nav-btn-booking"
          onClick={() => {
            setActiveTab('booking');
            router.push('/booking', { scroll: false });
          }}
        >
          <span>Tracks</span>
        </div>
      </nav>

      <div className="nav-controls">
        <div ref={searchRef} className={`search-control-slot ${isSearchExpanded ? 'search-open' : ''}`}>
          {!isSearchExpanded ? (
            <div
              className="ctrl-btn search-trigger-btn"
              onClick={() => setIsSearchExpanded(true)}
              title="Search"
            >
              <i className="fa-solid fa-magnifying-glass"></i>
            </div>
          ) : (
            <div className="expanded-search-container in-place">
              <i
                className="fa-solid fa-magnifying-glass search-icon-left"
                style={{ cursor: 'pointer', pointerEvents: 'auto' }}
                onClick={() => handleSearchSubmit(searchQuery)}
                title="Search"
              ></i>
              <input
                type="text"
                className="expanded-search-input"
                placeholder="Search rides, carriers, rentals, parkings..."
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setIsSearchExpanded(false);
                    setSearchQuery('');
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSearchSubmit(searchQuery);
                  }
                }}
              />
            </div>
          )}
        </div>
        <div className={`ctrl-btn ${activeTab === "favorites" ? "active" : ""}`}
          title="Favorites & Wishlist"
          onClick={() => {
            markWishlistSeen();
            setActiveTab("favorites");
            router.push('/favorites', { scroll: false });
          }}
        >
          <i className="fa-solid fa-heart"></i>
          {wishlistUnseenCount > 0 && <span className="ctrl-badge">{wishlistUnseenCount}</span>}
        </div>

        <div
          className="ctrl-btn"
          onClick={() => {
            if (typeof window !== 'undefined') {
              window.location.href = '/home/cart';
            }
          }}
          title="Shopping Cart"
        >
          <i className="fa-solid fa-bag-shopping"></i>
          {cart.length > 0 && <span className="ctrl-badge">{cart.length}</span>}
        </div>





        <div ref={bittoolRef} style={{ position: 'relative' }}>


          {/* Vertical Dropdown Strip with Captain Vehicle Icons & Business tools */}
          {isBittoolOpen && (
            <div className="captain-bittool-dropdown">
              <div className="bittool-dropdown-header">
                <span>CAPTAIN DISPATCH</span>
              </div>

              {/* 1. Bike Captain (Helmet Icon) -> Route: /ride/captain/bike */}
              <button
                type="button"
                className="bittool-vehicle-item bike"
                onClick={() => {
                  setIsBittoolOpen(false);
                  router.push('/ride/captain/login?category=bike');
                }}
                title="Bike Captain (Helmet)"
              >
                <div className="vehicle-icon-pill yellow">
                  <i className="fa-solid fa-helmet-safety"></i>
                </div>
                <div className="vehicle-info-text">
                  <strong>Bike Captain</strong>
                  <span>/ride/captain/login?category=bike</span>
                </div>
              </button>

              {/* 2. Auto Captain (Auto Rickshaw Icon) -> Route: /ride/captain/auto */}
              <button
                type="button"
                className="bittool-vehicle-item auto"
                onClick={() => {
                  setIsBittoolOpen(false);
                  router.push('/ride/captain/login?category=auto');
                }}
                title="Auto Captain (Auto Rickshaw)"
              >
                <div className="vehicle-icon-pill green">
                  <i className="fa-solid fa-taxi"></i>
                </div>
                <div className="vehicle-info-text">
                  <strong>Auto Captain</strong>
                  <span>/ride/captain/login?category=auto</span>
                </div>
              </button>

              {/* 3. Cab Captain (Car Seat Icon) -> Route: /ride/captain/car */}
              <button
                type="button"
                className="bittool-vehicle-item car"
                onClick={() => {
                  setIsBittoolOpen(false);
                  router.push('/ride/captain/login?category=car');
                }}
                title="Cab Captain (Car Seat)"
              >
                <div className="vehicle-icon-pill blue">
                  <i className="fa-solid fa-chair"></i>
                </div>
                <div className="vehicle-info-text">
                  <strong>Cab Captain</strong>
                  <span>/ride/captain/login?category=car</span>
                </div>
              </button>

              <div className="bittool-dropdown-divider"></div>

              {/* Business Portal Quick Launch */}
              <button
                type="button"
                className="bittool-vehicle-item business"
                onClick={() => {
                  setIsBittoolOpen(false);
                  window.open('http://localhost:3007', '_blank');
                }}
                title="SART Business Portal"
              >
                <div className="vehicle-icon-pill brand">
                  <span style={{ fontFamily: 'serif', fontWeight: 800 }}>B</span>
                </div>
                <div className="vehicle-info-text">
                  <strong>SART Business Portal</strong>
                  <span>Fleet & Rental Partner</span>
                </div>
              </button>
            </div>
          )}
        </div>

        <div ref={profileRef}>
          {!userSession ? (
            /* Logged-out state: Navigate to /home/login */
            <button
              type="button"
              className="nav-login-signup-btn"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.location.href = '/home/login';
                }
              }}
            >
              <span className="login-circle-avatar">
                <i className="fa-solid fa-user"></i>
              </span>
              <span>Login/Sign up</span>
            </button>
          ) : (
            /* Logged-in state: Image 2 */
            <div
              className="profile-nav-btn"
              onClick={() => setIsProfileOpen(!isProfileOpen)}
            >
              <i className="fa-solid fa-circle-user"></i>
              <span className="profile-name">{userSession.name || ''}</span>
              <i className="fa-solid fa-chevron-down"></i>
            </div>
          )}

          {userSession && isProfileOpen && (
            /* Image 1 Dropdown */
            <div className="profile-dropdown-menu show" style={{ width: '320px', marginTop: '30px', marginRight: '40px', padding: '0 0 12px', borderRadius: '20px', textAlign: 'center', background: '#ffffff', border: '1px solid #e5e7eb', boxShadow: '0 4px 16px rgba(0, 0, 0, 0.14)', color: '#000000', overflow: 'hidden' }}>
              <div style={{ background: 'linear-gradient(180deg, #eef2f9 0%, #f5f7fc 100%)', padding: '20px 16px 18px' }}>
                <div style={{ position: 'relative', width: '76px', height: '76px', margin: '0 auto 12px' }}>
                  {userSession.avatar ? (
                    <img
                      src={userSession.avatar}
                      alt={userSession.name || 'Avatar'}
                      style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: '#1a73e8', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '34px', fontWeight: 600 }}>
                      {(userSession.name || 'S').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <label style={{ position: 'absolute', bottom: 0, right: 0, background: 'white', color: 'black', width: '26px', height: '26px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', boxShadow: '0 1px 3px rgba(0,0,0,0.2)', cursor: 'pointer' }}>
                    <i className="fa-solid fa-camera"></i>
                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = async () => {
                        const base64 = reader.result as string;
                        try {
                          await fetch('http://localhost:5000/api/user/profile/photo', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ image: base64 })
                          });
                        } catch (err) { }
                        const updated = { ...userSession, avatar: base64 };
                        setUserSession(updated);
                        localStorage.setItem('sart_user_session', JSON.stringify(updated));
                        window.dispatchEvent(new CustomEvent('user-photo-updated', { detail: base64 }));
                        fetch('/api/superadmin/users', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            userId: updated.userId || updated.id || updated._id,
                            name: updated.name || updated.fullName,
                            email: updated.email || updated.primaryEmail,
                            phone: updated.phone,
                            avatar: base64,
                          }),
                        }).catch(() => {});
                      };
                      reader.readAsDataURL(file);
                    }} />
                  </label>
                </div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#111827' }}>
                  {userSession.name || userSession.fullName || '—'}
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '13px', fontWeight: 700, color: '#2563eb' }}>
                  User ID : {userSession.userId || userSession.id || userSession._id || `USR-${String(userSession.phone || userSession.email || '001').replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase()}`}
                </p>
                <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#4b5563' }}>
                  Email Id : {userSession.email || userSession.primaryEmail || '—'}
                </p>
                {userSession.phone && (
                  <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#4b5563' }}>
                    Mobile Number : {userSession.phone}
                  </p>
                )}
                {/* <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#4b5563' }}>
                  Joined : {userSession.createdAt ? new Date(userSession.createdAt).toLocaleDateString() : '12/9/2026'}
                </p> */}
              </div>

              <a className="dropdown-item" style={{ padding: '12px 24px', textAlign: 'left', fontSize: '14px', fontWeight: 500, color: '#000000', display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', marginTop: '6px' }} onClick={() => { router.push('/Manageyouraccount'); setIsProfileOpen(false); }}>
                <i className="fa-solid fa-user-gear" style={{ fontSize: '18px', color: '#4b5563' }}></i> Manage your account
              </a>

              <a className="dropdown-item" style={{ padding: '12px 24px', textAlign: 'left', fontSize: '14px', fontWeight: 500, color: '#000000', display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }} onClick={() => setIsLoginModalOpen(true)}>
                <i className="fa-solid fa-user-plus" style={{ fontSize: '18px', color: '#4b5563' }}></i> Add another account
              </a>

              <a className="dropdown-item" style={{ padding: '12px 24px', textAlign: 'left', fontSize: '14px', fontWeight: 500, color: '#000000', display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }} onClick={() => { setActiveTab('profile'); router.push('/profile', { scroll: false }); setIsProfileOpen(false); }}>
                <i className="fa-solid fa-gear" style={{ fontSize: '18px', color: '#4b5563' }}></i> Settings
              </a>
              <a className="dropdown-item signout-btn" style={{ padding: '12px 24px', textAlign: 'left', fontSize: '14px', fontWeight: 500, color: '#000000', display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }} onClick={async () => {
                try {
                  const token = userSession?.token;
                  if (token) {
                    await fetch('http://localhost:5000/api/user/auth/logout', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ token })
                    });
                  }
                } catch (e) { }
                localStorage.removeItem('sart_user_session');
                setUserSession(null);
                setIsProfileOpen(false);
                window.dispatchEvent(new CustomEvent('user-session-changed', { detail: null }));
              }}>
                <i className="fa-solid fa-arrow-right-from-bracket" style={{ fontSize: '18px', color: '#4b5563' }}></i> Sign out of this account
              </a>
            </div>
          )}
        </div>

        {/* User Mobile + OTP Login Modal */}
        <UserAuthModal
          isOpen={isLoginModalOpen}
          onClose={() => setIsLoginModalOpen(false)}
          onSuccess={(u) => {
            setUserSession(u);
            setIsLoginModalOpen(false);
          }}
        />

        {/* Global City Selector Modal available on all pages from Navbar */}
        <CitySelectorModal
          isOpen={isCityModalOpen}
          onClose={() => setIsCityModalOpen(false)}
        />

        {/* 4. Bit-tool / Sliders Toggle Button matching Image 1 & 4 (Circular White Button with BNX blue logo) */}
        <div className="h-6 w-[1px] bg-white/20 ml-0.5 sm:ml-1 hidden sm:block shrink-0"></div>
        <button
          type="button"
          className={`h-8 sm:h-9 px-1.5 sm:px-2 rounded-full bg-white dark:hover:bg-white/10 transition-colors flex items-center justify-center shrink-0 border border-transparent hover:border-gray-200 dark:hover:border-gray-700 cursor-pointer nav-bittool-slider-btn bnx-toggle ${isBitToolOpen ? 'active' : ''}`}
          title="Toggle Right Side Utilities"
          onClick={toggleBitTool}
        >
          <img
            src="/images/bnx_slider_icon.png"
            alt="Toggle"
            className="h-4 sm:h-5 object-contain opacity-80 hover:opacity-100 bnx-slider-icon-img"
          />
        </button>
      </div>
    </header >
  );
}
