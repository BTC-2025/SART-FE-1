'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';

export interface MapPlaceOption {
  name: string;
  city: string;
  subtitle: string;
  lat: number;
  lng: number;
}

const AVAILABLE_MAP_PLACES: MapPlaceOption[] = [
  { name: 'Chennai', city: 'Chennai', subtitle: 'Tamil Nadu, India', lat: 13.0827, lng: 80.2707 },
  { name: 'Anna Nagar, Chennai', city: 'Anna Nagar, Chennai', subtitle: 'Chennai West, Tamil Nadu', lat: 13.085, lng: 80.2101 },
  { name: 'T. Nagar, Chennai', city: 'T. Nagar, Chennai', subtitle: 'Central Chennai, Tamil Nadu', lat: 13.0418, lng: 80.2341 },
  { name: 'Guindy, Chennai', city: 'Guindy, Chennai', subtitle: 'Anna Salai / GST Road, Chennai', lat: 13.0067, lng: 80.2206 },
  { name: 'Velachery, Chennai', city: 'Velachery, Chennai', subtitle: 'South Chennai, Tamil Nadu', lat: 12.9815, lng: 80.218 },
  { name: 'Adyar, Chennai', city: 'Adyar, Chennai', subtitle: 'South East Chennai, Tamil Nadu', lat: 13.0012, lng: 80.2565 },
  { name: 'Tambaram, Chennai', city: 'Tambaram, Chennai', subtitle: 'South Chennai Suburban, Tamil Nadu', lat: 12.9249, lng: 80.1 },
  { name: 'OMR Sholinganallur, Chennai', city: 'Sholinganallur, Chennai', subtitle: 'IT Corridor, Chennai', lat: 12.901, lng: 80.2279 },
  { name: 'Bengaluru', city: 'Bengaluru', subtitle: 'Karnataka, India', lat: 12.9716, lng: 77.5946 },
  { name: 'Indiranagar, Bengaluru', city: 'Indiranagar, Bengaluru', subtitle: 'East Bengaluru, Karnataka', lat: 12.9784, lng: 77.6408 },
  { name: 'Whitefield, Bengaluru', city: 'Whitefield, Bengaluru', subtitle: 'ITPL, Bengaluru, Karnataka', lat: 12.9698, lng: 77.75 },
  { name: 'Hyderabad', city: 'Hyderabad', subtitle: 'Telangana, India', lat: 17.385, lng: 78.4867 },
  { name: 'Hitech City, Hyderabad', city: 'Hitech City, Hyderabad', subtitle: 'Madhapur, Hyderabad, Telangana', lat: 17.4435, lng: 78.3772 },
  { name: 'Mumbai', city: 'Mumbai', subtitle: 'Maharashtra, India', lat: 19.076, lng: 72.8777 },
  { name: 'Andheri West, Mumbai', city: 'Andheri West, Mumbai', subtitle: 'Mumbai Suburban, Maharashtra', lat: 19.1136, lng: 72.8697 },
  { name: 'Delhi NCR', city: 'Delhi NCR', subtitle: 'New Delhi / NCR, India', lat: 28.6139, lng: 77.209 },
  { name: 'Gurugram', city: 'Gurugram', subtitle: 'Haryana, Delhi NCR', lat: 28.4595, lng: 77.0266 },
  { name: 'Pune', city: 'Pune', subtitle: 'Maharashtra, India', lat: 18.5204, lng: 73.8567 },
  { name: 'Coimbatore', city: 'Coimbatore', subtitle: 'Tamil Nadu, India', lat: 11.0168, lng: 76.9558 },
  { name: 'Vellore', city: 'Vellore', subtitle: 'Tamil Nadu, India', lat: 12.9165, lng: 79.1325 },
  { name: 'Madurai', city: 'Madurai', subtitle: 'Tamil Nadu, India', lat: 9.9252, lng: 78.1198 },
  { name: 'Kochi', city: 'Kochi', subtitle: 'Kerala, India', lat: 9.9312, lng: 76.2673 },
  { name: 'Kolkata', city: 'Kolkata', subtitle: 'West Bengal, India', lat: 22.5726, lng: 88.3639 },
  { name: 'Ahmedabad', city: 'Ahmedabad', subtitle: 'Gujarat, India', lat: 23.0225, lng: 72.5714 },
  { name: 'Jaipur', city: 'Jaipur', subtitle: 'Rajasthan, India', lat: 26.9124, lng: 75.7873 },
];

interface LocationMapPickerModalProps {
  isOpen: boolean;
  currentCity: string;
  onClose: () => void;
  onSelectLocation: (cityName: string) => void;
}

export default function LocationMapPickerModal({
  isOpen,
  currentCity,
  onClose,
  onSelectLocation,
}: LocationMapPickerModalProps) {
  const [inputValue, setInputValue] = useState<string>(currentCity || 'Chennai');
  const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lng: number }>({
    lat: 13.0827,
    lng: 80.2707,
  });
  const [remoteResults, setRemoteResults] = useState<MapPlaceOption[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [isLocatingGps, setIsLocatingGps] = useState<boolean>(false);
  const [showDropdown, setShowDropdown] = useState<boolean>(false);
  const [zoomLevel, setZoomLevel] = useState<number>(12);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<any>(null);
  const mainMarkerRef = useRef<any>(null);

  // Sync initial location when modal opens
  useEffect(() => {
    if (!isOpen) return;
    const initial = currentCity || 'Chennai';
    setInputValue(initial);
    setShowDropdown(false);
    const matched = AVAILABLE_MAP_PLACES.find(
      (p) =>
        p.name.toLowerCase() === initial.toLowerCase() ||
        p.city.toLowerCase() === initial.toLowerCase() ||
        initial.toLowerCase().includes(p.name.toLowerCase())
    );
    if (matched) {
      setSelectedCoords({ lat: matched.lat, lng: matched.lng });
      setZoomLevel(12);
    }
  }, [isOpen, currentCity]);

  // Filter curated places + query live map places as the user enters input
  const filteredLocalPlaces = useMemo(() => {
    const q = inputValue.trim().toLowerCase();
    if (!q) return AVAILABLE_MAP_PLACES;
    return AVAILABLE_MAP_PLACES.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q)
    );
  }, [inputValue]);

  useEffect(() => {
    if (!isOpen) return;
    const q = inputValue.trim();
    if (q.length < 2) {
      setRemoteResults([]);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            q
          )}&countrycodes=in&limit=10&addressdetails=1`,
          {
            headers: { 'Accept-Language': 'en' },
            signal: controller.signal,
          }
        );
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) {
            const mapped: MapPlaceOption[] = data.map((item: any) => {
              const addr = item.address || {};
              const shortCity =
                addr.suburb ||
                addr.city ||
                addr.town ||
                addr.village ||
                addr.state_district ||
                item.name ||
                item.display_name.split(',')[0];
              const parentCity = addr.city || addr.state_district || '';
              const label =
                parentCity && !shortCity.toLowerCase().includes(parentCity.toLowerCase())
                  ? `${shortCity}, ${parentCity}`
                  : shortCity;
              return {
                name: label,
                city: label,
                subtitle: item.display_name,
                lat: parseFloat(item.lat),
                lng: parseFloat(item.lon),
              };
            });
            const unique = mapped.filter(
              (place, idx, arr) =>
                arr.findIndex((x) => x.name.toLowerCase() === place.name.toLowerCase()) === idx
            );
            setRemoteResults(unique);
          }
        }
      } catch {
        // Ignore aborted / offline nominatim lookup gracefully
      } finally {
        setIsSearching(false);
      }
    }, 280);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [inputValue, isOpen]);

  const combinedSuggestions = useMemo(() => {
    const merged = [...filteredLocalPlaces];
    for (const remote of remoteResults) {
      const exists = merged.some(
        (m) => m.name.toLowerCase() === remote.name.toLowerCase()
      );
      if (!exists) merged.push(remote);
    }
    return merged.slice(0, 14);
  }, [filteredLocalPlaces, remoteResults]);

  const selectPlace = (place: MapPlaceOption) => {
    setInputValue(place.city);
    setSelectedCoords({ lat: place.lat, lng: place.lng });
    setZoomLevel(13);
    setShowDropdown(false);

    if (leafletMapRef.current && mainMarkerRef.current) {
      leafletMapRef.current.flyTo([place.lat, place.lng], 13, { animate: true, duration: 0.7 });
      mainMarkerRef.current.setLatLng([place.lat, place.lng]);
    }
  };

  // Initialize interactive Leaflet Map with Google Maps road tiles + clickable city markers
  useEffect(() => {
    if (!isOpen) {
      if (leafletMapRef.current) {
        try {
          leafletMapRef.current.remove();
        } catch {}
        leafletMapRef.current = null;
      }
      return;
    }

    let isMounted = true;

    const initMap = async () => {
      let L: any = (window as any).L;
      if (!L) {
        try {
          const leafletMod = await import('leaflet');
          L = leafletMod.default || leafletMod;
        } catch {
          return;
        }
      }
      if (!isMounted || !mapContainerRef.current || !L) return;

      if (leafletMapRef.current) {
        try {
          leafletMapRef.current.remove();
        } catch {}
        leafletMapRef.current = null;
      }

      const map = L.map(mapContainerRef.current, {
        center: [selectedCoords.lat, selectedCoords.lng],
        zoom: zoomLevel,
        zoomControl: true,
        attributionControl: false,
      });

      // Google Maps Road Layer
      L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
        attribution: 'Google Maps',
        maxZoom: 20,
      }).addTo(map);

      const mainPinIcon = L.divIcon({
        className: 'sart-map-active-pin',
        html: `
          <div style="transform: translate(-50%, -100%); display:flex; flex-direction:column; align-items:center;">
            <div style="
              background:#ea4335; color:#fff; width:34px; height:34px;
              border-radius:50% 50% 50% 0; transform:rotate(-45deg);
              display:flex; align-items:center; justify-content:center;
              border:2.5px solid #fff; box-shadow:0 4px 12px rgba(234,67,53,0.45);
            ">
              <div style="width:11px; height:11px; background:#fff; border-radius:50%; transform:rotate(45deg);"></div>
            </div>
          </div>
        `,
        iconSize: [34, 40],
        iconAnchor: [17, 40],
      });

      const marker = L.marker([selectedCoords.lat, selectedCoords.lng], {
        draggable: true,
        icon: mainPinIcon,
      }).addTo(map);

      // Plot clickable preset city markers (including Chennai, Bengaluru, etc.) right on the map
      AVAILABLE_MAP_PLACES.slice(0, 12).forEach((place) => {
        const chipIcon = L.divIcon({
          className: 'sart-map-city-chip',
          html: `<div style="
            background:#ffffff; color:#0f172a; border:1px solid #cbd5e1;
            padding:2px 8px; border-radius:9999px; font-size:11px; font-weight:700;
            box-shadow:0 2px 6px rgba(15,23,42,0.18); white-space:nowrap; cursor:pointer;
          ">${place.name}</div>`,
          iconSize: [0, 0],
        });
        const cityMarker = L.marker([place.lat, place.lng], { icon: chipIcon }).addTo(map);
        cityMarker.on('click', (ev: any) => {
          L.DomEvent.stopPropagation(ev);
          setInputValue(place.city);
          setSelectedCoords({ lat: place.lat, lng: place.lng });
          marker.setLatLng([place.lat, place.lng]);
          map.flyTo([place.lat, place.lng], 13, { animate: true, duration: 0.6 });
          setShowDropdown(false);
        });
      });

      const resolveCoordsToInput = async (lat: number, lng: number) => {
        setSelectedCoords({ lat, lng });

        // Fast nearby match first
        let nearest: MapPlaceOption | null = null;
        let minDist = Infinity;
        for (const p of AVAILABLE_MAP_PLACES) {
          const d = Math.hypot(p.lat - lat, p.lng - lng);
          if (d < minDist) {
            minDist = d;
            nearest = p;
          }
        }
        if (nearest && minDist < 0.08) {
          setInputValue(nearest.city);
        }

        try {
          const revRes = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
            { headers: { 'Accept-Language': 'en' } }
          );
          if (revRes.ok) {
            const rev = await revRes.json();
            const addr = rev.address || {};
            const resolved =
              addr.suburb && addr.city
                ? `${addr.suburb}, ${addr.city}`
                : addr.city || addr.town || addr.village || addr.state_district || addr.state;
            if (resolved) {
              setInputValue(resolved);
            }
          }
        } catch {
          // Keep local nearest city if reverse geocoding unavailable
        }
      };

      marker.on('dragend', (e: any) => {
        const { lat, lng } = e.target.getLatLng();
        resolveCoordsToInput(lat, lng);
      });

      map.on('click', (e: any) => {
        const { lat, lng } = e.latlng;
        marker.setLatLng([lat, lng]);
        resolveCoordsToInput(lat, lng);
      });

      mainMarkerRef.current = marker;
      leafletMapRef.current = map;

      setTimeout(() => map.invalidateSize(), 150);
      setTimeout(() => map.invalidateSize(), 400);
    };

    const timer = setTimeout(initMap, 80);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      if (leafletMapRef.current) {
        try {
          leafletMapRef.current.remove();
        } catch {}
        leafletMapRef.current = null;
      }
    };
  }, [isOpen]);

  const handleUseGps = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) return;
    setIsLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setSelectedCoords({ lat, lng });
        if (leafletMapRef.current && mainMarkerRef.current) {
          leafletMapRef.current.flyTo([lat, lng], 14, { animate: true });
          mainMarkerRef.current.setLatLng([lat, lng]);
        }
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
            { headers: { 'Accept-Language': 'en' } }
          );
          if (res.ok) {
            const data = await res.json();
            const addr = data.address || {};
            const resolved =
              addr.suburb && addr.city
                ? `${addr.suburb}, ${addr.city}`
                : addr.city || addr.town || addr.village || addr.state_district || 'Chennai';
            setInputValue(resolved);
          }
        } catch {
          // Fallback to existing value
        } finally {
          setIsLocatingGps(false);
        }
      },
      () => {
        setIsLocatingGps(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleApplyLocation = () => {
    const cleanCity = inputValue.trim() || 'Chennai';
    onSelectLocation(cleanCity);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="cb360-map-modal-backdrop" onClick={onClose}>
      <div className="cb360-map-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="cb360-map-modal-header">
          <div className="cb360-map-modal-title-group">
            <div className="cb360-map-modal-icon">
              <i className="fa-solid fa-map-location-dot"></i>
            </div>
            <div>
              <h3>Select Place on Google Map</h3>
              <p>Click on Chennai / any location on the map or enter a place below</p>
            </div>
          </div>
          <button
            type="button"
            className="cb360-map-modal-close"
            onClick={onClose}
            aria-label="Close location modal"
          >
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        {/* Input + Available Places Search + GPS */}
        <div className="cb360-map-search-bar">
          <div className="cb360-map-input-wrap">
            <i className="fa-solid fa-magnifying-glass cb360-map-input-icon"></i>
            <input
              type="text"
              className="cb360-map-place-input"
              placeholder="Enter place or city (e.g. Chennai, Velachery, Bengaluru)..."
              value={inputValue}
              onFocus={() => setShowDropdown(true)}
              onChange={(e) => {
                setInputValue(e.target.value);
                setShowDropdown(true);
              }}
            />
            {inputValue && (
              <button
                type="button"
                className="cb360-map-clear-btn"
                onClick={() => {
                  setInputValue('');
                  setShowDropdown(true);
                }}
                aria-label="Clear place input"
              >
                <i className="fa-solid fa-circle-xmark"></i>
              </button>
            )}

            {/* Dropdown showing all available places on the map matching the input */}
            {showDropdown && (
              <div className="cb360-map-places-dropdown">
                <div className="cb360-map-places-dropdown-head">
                  <span>
                    <i className="fa-solid fa-location-dot"></i> Available Map Places (
                    {combinedSuggestions.length})
                  </span>
                  {isSearching && (
                    <span className="cb360-map-searching-tag">
                      <i className="fa-solid fa-spinner fa-spin"></i> Searching map...
                    </span>
                  )}
                </div>
                {combinedSuggestions.length > 0 ? (
                  <div className="cb360-map-places-list">
                    {combinedSuggestions.map((place, idx) => (
                      <button
                        type="button"
                        key={`${place.name}-${idx}`}
                        className="cb360-map-place-option"
                        onClick={() => selectPlace(place)}
                      >
                        <div className="cb360-map-place-option-main">
                          <i className="fa-solid fa-map-pin"></i>
                          <div>
                            <div className="cb360-map-place-name">{place.name}</div>
                            <div className="cb360-map-place-sub">{place.subtitle}</div>
                          </div>
                        </div>
                        <span className="cb360-map-place-set-pill">Set on Map</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="cb360-map-places-empty">
                    No matching map place found. You can still confirm &ldquo;{inputValue}&rdquo;.
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            className="cb360-map-gps-btn"
            onClick={handleUseGps}
            disabled={isLocatingGps}
          >
            <i className={`fa-solid ${isLocatingGps ? 'fa-spinner fa-spin' : 'fa-crosshairs'}`}></i>
            <span>{isLocatingGps ? 'Detecting...' : 'Use GPS'}</span>
          </button>
        </div>

        {/* Quick Select Popular Map Cities Strip */}
        <div className="cb360-map-quick-cities">
          <span className="cb360-map-quick-label">Quick Map Pins:</span>
          {AVAILABLE_MAP_PLACES.slice(0, 7).map((place) => {
            const isSelected = inputValue.trim().toLowerCase() === place.city.toLowerCase();
            return (
              <button
                type="button"
                key={place.name}
                className={`cb360-map-quick-chip ${isSelected ? 'active' : ''}`}
                onClick={() => selectPlace(place)}
              >
                <i className="fa-solid fa-location-dot"></i> {place.name}
              </button>
            );
          })}
        </div>

        {/* Interactive Google Map Canvas */}
        <div className="cb360-map-canvas-shell">
          <div ref={mapContainerRef} className="cb360-map-leaflet-canvas" />
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${selectedCoords.lat},${selectedCoords.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="cb360-map-open-gmaps-link"
          >
            <i className="fa-solid fa-up-right-from-square"></i> Open in Google Maps
          </a>
        </div>

        {/* Modal Footer */}
        <div className="cb360-map-modal-footer">
          <div className="cb360-map-selected-preview">
            <i className="fa-solid fa-location-dot"></i>
            <div>
              <span className="cb360-map-selected-label">Selected Location</span>
              <strong>{inputValue.trim() || 'Chennai'}</strong>
            </div>
          </div>
          <div className="cb360-map-footer-actions">
            <button type="button" className="cb360-map-cancel-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="cb360-map-confirm-btn" onClick={handleApplyLocation}>
              <i className="fa-solid fa-check"></i> Set Location
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
