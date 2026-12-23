'use client';

import React, { useState, useRef } from 'react';
import { getCurrentUserId } from '@/lib/currentUser';

interface AddUsedVehicleModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPlate?: string;
  userLocationCity?: string;
  showToast: (msg: string) => void;
  onSubmitted?: (vehicle: any) => void;
}

export default function AddUsedVehicleModal({
  isOpen,
  onClose,
  defaultPlate = '',
  userLocationCity = 'Chennai',
  showToast,
  onSubmitted,
}: AddUsedVehicleModalProps) {
  const [ownerName, setOwnerName] = useState(() => {
    if (typeof window === 'undefined') return 'SAI kumar';
    try {
      const raw = localStorage.getItem('sart_user_session') || localStorage.getItem('user');
      if (raw) {
        const u = JSON.parse(raw);
        return u.fullName || u.name || 'SAI kumar';
      }
    } catch { }
    return 'SAI kumar';
  });
  const [vehicleType, setVehicleType] = useState<'Car' | 'Bike' | 'Truck'>('Car');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [modelVariant, setModelVariant] = useState('');
  const [vehicleName, setVehicleName] = useState('');
  const [plateNumber, setPlateNumber] = useState(defaultPlate || '');
  const [rcNumber, setRcNumber] = useState('');
  const [drivingLicenseNumber, setDrivingLicenseNumber] = useState('');
  const [kilometersTraveled, setKilometersTraveled] = useState('');
  const [expectedPrice, setExpectedPrice] = useState('');
  const [purchasedOn, setPurchasedOn] = useState('');
  const [fuelType, setFuelType] = useState('Petrol');
  const [seatingCapacity, setSeatingCapacity] = useState('5 Seater');
  const [description, setDescription] = useState('');

  const [rcFile, setRcFile] = useState<File | null>(null);
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const rcInputRef = useRef<HTMLInputElement>(null);
  const photosInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files || []);
    if (incoming.length > 0) {
      setPhotoFiles((prev) => [...prev, ...incoming]);
    }
    e.target.value = '';
  };

  const handleRemovePhoto = (index: number) => {
    setPhotoFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerName.trim() || !brand.trim() || !model.trim() || !vehicleName.trim() || !plateNumber.trim() || !rcNumber.trim()) {
      showToast('Please fill all required vehicle and RC details.');
      return;
    }

    setSubmitting(true);
    try {
      let rcCopyUrl = '/uploads/used-vehicles/rc-copy.pdf';
      let photoUrls: string[] = [];

      // 1. Upload RC Copy & Photos (1st photo becomes Main Image)
      if (rcFile || photoFiles.length > 0) {
        const fd = new FormData();
        if (rcFile) fd.append('rcCopy', rcFile);
        photoFiles.forEach((f) => fd.append('photos', f));
        const upRes = await fetch('/api/used-vehicles/upload', {
          method: 'POST',
          body: fd,
        });
        if (upRes.ok) {
          const upData = await upRes.json();
          if (upData.rcCopyUrl) rcCopyUrl = upData.rcCopyUrl;
          if (Array.isArray(upData.photoUrls)) photoUrls = upData.photoUrls;
        }
      }

      // 2. Submit Used Vehicle for Admin & Super Admin approval
      const userId = getCurrentUserId();
      const cleanKms = Number(String(kilometersTraveled).replace(/[^0-9]/g, '')) || 0;
      const cleanPrice = Number(String(expectedPrice).replace(/[^0-9]/g, '')) || 0;

      const res = await fetch('/api/used-vehicles/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          ownerName: ownerName.trim(),
          vehicleType,
          brand: brand.trim(),
          model: model.trim(),
          modelVariant: modelVariant.trim(),
          vehicleName: vehicleName.trim(),
          plateNumber: plateNumber.trim().toUpperCase(),
          rcNumber: rcNumber.trim().toUpperCase(),
          drivingLicenseNumber: drivingLicenseNumber.trim().toUpperCase(),
          kilometersTraveled: cleanKms,
          expectedPrice: cleanPrice,
          purchasedOn: purchasedOn.trim(),
          fuelType: fuelType.trim(),
          seatingCapacity: seatingCapacity.trim(),
          description: description.trim(),
          rcCopyUrl,
          photoUrls,
          city: userLocationCity,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.message || 'Failed to submit vehicle for approval.');
        return;
      }

      showToast(`Submitted ${data.vehicleId} for Admin & Super Admin approval!`);
      onSubmitted?.(data.data);
      onClose();
    } catch {
      showToast('Network error submitting used vehicle.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    padding: '8px 11px',
    fontSize: '13px',
    color: '#0f172a',
    background: '#ffffff',
    outline: 'none',
    boxSizing: 'border-box',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '11.5px',
    fontWeight: 700,
    color: '#334155',
    marginBottom: '4px',
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(3px)',
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '660px',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: '#ffffff',
          borderRadius: '14px',
          boxShadow: '0 24px 50px rgba(0, 0, 0, 0.28)',
          padding: '20px 22px',
          boxSizing: 'border-box',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: '#0f172a' }}>
              Add Used Vehicle for Sale
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: '#64748b' }}>
              List your vehicle on SART Store • Pending Admin &amp; Super Admin Approval
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ border: 'none', background: 'transparent', fontSize: '18px', color: '#64748b', cursor: 'pointer' }}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Row 1: Owner Name + Vehicle Type */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', alignItems: 'end' }}>
            <div>
              <label style={labelStyle}>Vehicle Owner Name</label>
              <input
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g., SAI kumar"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Vehicle Type</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                {(['Car', 'Bike', 'Truck'] as const).map((vt) => {
                  const active = vehicleType === vt;
                  const icon = vt === 'Car' ? 'fa-car' : vt === 'Bike' ? 'fa-motorcycle' : 'fa-truck';
                  return (
                    <button
                      key={vt}
                      type="button"
                      onClick={() => setVehicleType(vt)}
                      style={{
                        flex: 1,
                        padding: '8px 10px',
                        borderRadius: '20px',
                        border: active ? '1.5px solid #2a1373' : '1px solid #cbd5e1',
                        background: active ? '#f5f3ff' : '#ffffff',
                        color: active ? '#2a1373' : '#475569',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '5px',
                      }}
                    >
                      <i className={`fa-solid ${icon}`} />
                      <span>{vt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Row 2: Brand, Model, Variant */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
            <div>
              <label style={labelStyle}>Vehicle Brand</label>
              <input type="text" required value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="TATA" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Vehicle Model</label>
              <input type="text" required value={model} onChange={(e) => setModel(e.target.value)} placeholder="Tata Tiago" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Model Number / Variant</label>
              <input type="text" value={modelVariant} onChange={(e) => setModelVariant(e.target.value)} placeholder="Revotron XZ+ (2021)" style={inputStyle} />
            </div>
          </div>

          {/* Row 3: Vehicle Name, Plate Number, RC Number */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
            <div>
              <label style={labelStyle}>Vehicle Name</label>
              <input type="text" required value={vehicleName} onChange={(e) => setVehicleName(e.target.value)} placeholder="Tata Tiago XZ Plus Petrol" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Vehicle Plate Number</label>
              <input type="text" required value={plateNumber} onChange={(e) => setPlateNumber(e.target.value.toUpperCase())} placeholder="TN-10-EF-7821" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>RC Number</label>
              <input type="text" required value={rcNumber} onChange={(e) => setRcNumber(e.target.value.toUpperCase())} placeholder="RC-TN10-2025-9912" style={inputStyle} />
            </div>
          </div>

          {/* Row 4: Driving License, Kilometers Traveled, Expected Price */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
            <div>
              <label style={labelStyle}>Driving License Number</label>
              <input type="text" required value={drivingLicenseNumber} onChange={(e) => setDrivingLicenseNumber(e.target.value.toUpperCase())} placeholder="DL-TN10202100456" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Kilometers Traveled</label>
              <input type="text" required value={kilometersTraveled} onChange={(e) => setKilometersTraveled(e.target.value)} placeholder="34,500 km" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Expected Selling Price</label>
              <input type="text" required value={expectedPrice} onChange={(e) => setExpectedPrice(e.target.value)} placeholder="₹5,60,000" style={inputStyle} />
            </div>
          </div>

          {/* Row 5: Purchased On, Fuel Type, Seating Capacity */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
            <div>
              <label style={labelStyle}>Vehicle Purchased On</label>
              <input type="text" value={purchasedOn} onChange={(e) => setPurchasedOn(e.target.value)} placeholder="e.g., Mar 2021" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Fuel Type</label>
              <select value={fuelType} onChange={(e) => setFuelType(e.target.value)} style={inputStyle}>
                <option value="Petrol">Petrol</option>
                <option value="Diesel">Diesel</option>
                <option value="CNG">CNG</option>
                <option value="Electric">Electric</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>Seating Capacity</label>
              <input type="text" value={seatingCapacity} onChange={(e) => setSeatingCapacity(e.target.value)} placeholder="e.g., 5 Seater" style={inputStyle} />
            </div>
          </div>

          {/* Row 6: More Details */}
          <div>
            <label style={labelStyle}>Additional Details (Optional)</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Single owner, full service history, insurance valid..."
              style={inputStyle}
            />
          </div>

          {/* Row 7: Upload Documents & Photos (4+ Photos supported, 1st = Main Image) */}
          <div>
            <label style={labelStyle}>Upload Documents &amp; Photos (Add 4+ Photos — 1st image is Main Image)</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <input
                ref={rcInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                style={{ display: 'none' }}
                onChange={(e) => setRcFile(e.target.files?.[0] || null)}
              />
              <button
                type="button"
                onClick={() => rcInputRef.current?.click()}
                style={{
                  border: '1px dashed #cbd5e1',
                  borderRadius: '10px',
                  padding: '12px 14px',
                  background: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <i className="fa-regular fa-file-lines" style={{ fontSize: '16px', color: '#475569' }} />
                <div>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a' }}>
                    {rcFile ? rcFile.name : 'Upload RC Copy'}
                  </div>
                  <div style={{ fontSize: '10.5px', color: '#64748b' }}>Upload RC Copy</div>
                </div>
              </button>

              <input
                ref={photosInputRef}
                type="file"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                onChange={handlePhotoChange}
              />
              <button
                type="button"
                onClick={() => photosInputRef.current?.click()}
                style={{
                  border: '1px dashed #cbd5e1',
                  borderRadius: '10px',
                  padding: '12px 14px',
                  background: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <i className="fa-regular fa-images" style={{ fontSize: '16px', color: '#475569' }} />
                <div>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a' }}>
                    {photoFiles.length > 0 ? `${photoFiles.length} photo(s) added (+ Add More)` : 'Upload Vehicle Photos (4+)'}
                  </div>
                  <div style={{ fontSize: '10.5px', color: '#64748b' }}>Front (Main), Side, Rear, Interior...</div>
                </div>
              </button>
            </div>

            {photoFiles.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
                {photoFiles.map((f, idx) => (
                  <div
                    key={`${f.name}-${idx}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '4px 9px',
                      borderRadius: '9999px',
                      background: idx === 0 ? '#ede9fe' : '#f1f5f9',
                      border: idx === 0 ? '1px solid #2a1373' : '1px solid #cbd5e1',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: idx === 0 ? '#2a1373' : '#334155',
                    }}
                  >
                    <span>{idx === 0 ? `★ Main: ${f.name}` : `${idx + 1}. ${f.name}`}</span>
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(idx)}
                      style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer', fontWeight: 800, padding: 0 }}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer Buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '9px 18px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#334155',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: '9px 18px',
                borderRadius: '8px',
                border: 'none',
                background: '#f97316',
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {submitting ? 'Submitting...' : '+ Add Vehicle for Approval'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
