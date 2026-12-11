'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import './CaptainRegisterPage.css';

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

function formatDobToDdMmYyyy(dob) {
  const iso = String(dob || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return `${iso[3]}${iso[2]}${iso[1]}`;
  return String(dob || '').replace(/\D/g, '');
}

function previewGeneratedEmail(fullName, dob) {
  const cleaned = String(fullName || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  const digits = formatDobToDdMmYyyy(dob);
  if (!cleaned || digits.length !== 8) return '';
  return `${cleaned}${digits}@bnxmail.com`;
}

export default function CaptainRegisterPage({
  onLoginSuccess,
  initialTab = 'login',
  targetCategory: propCategory,
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlCategory = (propCategory || searchParams?.get('category') || 'bike').toUpperCase();
  const normalizedCategory = ['BIKE', 'AUTO', 'CAR'].includes(urlCategory) ? urlCategory : 'BIKE';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [registrationNotice, setRegistrationNotice] = useState(null);

  // Registration state
  const [formData, setFormData] = useState({
    vehicleCategory: normalizedCategory,
    fullName: '',
    dateOfBirth: '',
    mobileNumber: '',
    aadhaarNumber: '',
    vehicleNumber: '',
    rcNumber: '',
    licenseNumber: '',
    password: '',
    livePhotoUrl: '',
  });

  // Live Camera refs & state (navigator.mediaDevices.getUserMedia -> canvas, no file upload)
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    setCameraError('');
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError('Live camera API is not available in this browser.');
      return;
    }
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => { });
        }
      }, 50);
    } catch (err) {
      setCameraError(err?.message || 'Camera permission denied. Please allow camera access.');
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth || 480;
    canvas.height = video.videoHeight || 360;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    setFormData((prev) => ({ ...prev, livePhotoUrl: dataUrl }));
    stopCamera();
  };

  const generatedEmailPreview = useMemo(
    () => previewGeneratedEmail(formData.fullName, formData.dateOfBirth),
    [formData.fullName, formData.dateOfBirth],
  );

  // Captain Login (Enforces APPROVED + category match)
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setErrorMessage('Please enter both your generated @bnxmail.com email and password.');
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/captain/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          requestedCategory: normalizedCategory,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        setErrorMessage(data.message || 'Login failed. Please verify your email, password, and approval status.');
        return;
      }

      const captainUser = data.captain || data.user || {};
      const actualCategory = String(
        captainUser?.captainProfile?.vehicleCategory ||
        captainUser?.serviceType ||
        normalizedCategory,
      ).toLowerCase();

      const sessionObj = {
        ...captainUser,
        role: 'CAPTAIN',
        serviceType: actualCategory,
        vehicleCategory: actualCategory.toUpperCase(),
        verificationStatus: 'APPROVED',
        token: data.token,
      };

      if (data.token) {
        localStorage.setItem('sart_captain_jwt_token', data.token);
      }
      localStorage.setItem('sart_captain_session', JSON.stringify(sessionObj));

      if (onLoginSuccess) {
        onLoginSuccess(sessionObj);
      } else {
        router.push(`/ride/captain/dashboard/${actualCategory}`);
      }
    } catch {
      setErrorMessage('Unable to reach backend server. Ensure http://localhost:5000 is running.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Captain Registration (Live camera required, saves PENDING, shows generated email & switches to Login)
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!formData.livePhotoUrl) {
      setErrorMessage('Live camera photo capture is required. Click "Start Camera" and "Capture Photo".');
      return;
    }
    if (!formData.fullName.trim() || !formData.dateOfBirth) {
      setErrorMessage('Full Name and Date of Birth are required.');
      return;
    }
    if (formData.mobileNumber.replace(/\D/g, '').length < 10) {
      setErrorMessage('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (formData.aadhaarNumber.replace(/\D/g, '').length < 12) {
      setErrorMessage('Please enter a valid 12-digit Aadhaar number.');
      return;
    }
    if (!formData.vehicleNumber.trim() || !formData.rcNumber.trim() || !formData.licenseNumber.trim()) {
      setErrorMessage('Vehicle Number, RC Number, and Driving License Number are required.');
      return;
    }
    if (!formData.password || formData.password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/captain/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicleCategory: formData.vehicleCategory,
          fullName: formData.fullName.trim(),
          dateOfBirth: formData.dateOfBirth,
          mobileNumber: formData.mobileNumber.replace(/\D/g, '').slice(-10),
          aadhaarNumber: formData.aadhaarNumber.replace(/\D/g, ''),
          vehicleNumber: formData.vehicleNumber.trim().toUpperCase(),
          rcNumber: formData.rcNumber.trim().toUpperCase(),
          licenseNumber: formData.licenseNumber.trim().toUpperCase(),
          livePhotoUrl: formData.livePhotoUrl,
          password: formData.password,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        setErrorMessage(data.message || 'Captain registration failed.');
        return;
      }

      const genEmail = data.generatedEmail || generatedEmailPreview;
      setRegistrationNotice({
        generatedEmail: genEmail,
        vehicleCategory: formData.vehicleCategory,
      });
      setEmail(genEmail);
      setPassword('');
      stopCamera();
      setActiveTab('login');
    } catch {
      setErrorMessage('Unable to reach backend server. Ensure http://localhost:5000 is running.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="c-auth-page-wrapper">
      <header className="navbar">
        <div
          className="brand"
          style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px' }}
          onClick={() => router.push('/')}
        >
          <span style={{ fontWeight: 800, fontSize: '18px', color: '#ffffff' }}>
            SART Captain Portal
          </span>
        </div>
      </header>

      <main className="c-auth-center-container">
        <div className="c-auth-card" style={{ maxWidth: activeTab === 'register' ? '680px' : '480px' }}>
          {/* Tabs: Sign In vs Register */}
          <div className="c-auth-tabs-header">
            <button
              type="button"
              className={`c-auth-tab-btn ${activeTab === 'login' ? 'active' : ''}`}
              onClick={() => {
                stopCamera();
                setActiveTab('login');
                setErrorMessage('');
              }}
            >
              <i className="fa-solid fa-right-to-bracket"></i>
              <span>Sign In ({normalizedCategory})</span>
            </button>
            <button
              type="button"
              className={`c-auth-tab-btn ${activeTab === 'register' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('register');
                setErrorMessage('');
              }}
            >
              <i className="fa-solid fa-user-plus"></i>
              <span>Register Captain</span>
            </button>
          </div>

          {activeTab === 'login' ? (
            <div className="c-auth-step-box">
              <div className="c-auth-header-row">
                <div className="c-auth-icon-circle">
                  <i className="fa-solid fa-shield-halved"></i>
                </div>
                <div>
                  <h2 className="c-auth-title">Captain Sign In </h2>
                  <p className="c-auth-subtitle">
                    Enter your generated @bnxmail.com email &amp; password
                  </p>
                </div>
              </div>

              {registrationNotice && (
                <div
                  style={{
                    background: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    borderRadius: '10px',
                    padding: '12px 14px',
                    marginBottom: '14px',
                    fontSize: '13px',
                    color: '#1e3a8a',
                  }}
                >
                  <strong>Registration Submitted (PENDING Approval)</strong>
                  <div style={{ marginTop: '4px' }}>
                    Your generated login email:{' '}
                    <code style={{ fontWeight: 700, background: '#dbeafe', padding: '2px 6px', borderRadius: '4px' }}>
                      {registrationNotice.generatedEmail}
                    </code>
                  </div>
                  <div style={{ marginTop: '4px', fontSize: '12px' }}>
                    Once Admin / Super Admin approves your {registrationNotice.vehicleCategory} account, you can sign in below.
                  </div>
                </div>
              )}

              {errorMessage && <div className="c-auth-error-banner">{errorMessage}</div>}

              <form onSubmit={handleLoginSubmit} className="c-auth-form">
                <div>
                  <label className="c-auth-label">Generated Captain Email *</label>
                  <input
                    type="email"
                    id="captain-login-email"
                    className="c-auth-input-field"
                    placeholder="e.g. ravikumar15081998@bnxmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="c-auth-label">Password *</label>
                  <input
                    type="password"
                    id="captain-login-password"
                    className="c-auth-input-field"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  id="captain-email-login-btn"
                  className="c-auth-primary-btn"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Verifying Approval & Category...' : `Sign In to ${normalizedCategory} Dashboard`}
                </button>

                <div className="c-auth-switch-link">
                  <span>New Captain?</span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('register');
                      setErrorMessage('');
                    }}
                  >
                    Register Captain Account
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="c-auth-step-box">
              <div className="c-auth-header-row">
                <div className="c-auth-icon-circle reg">
                  <i className="fa-solid fa-id-card"></i>
                </div>
                <div>
                  <h2 className="c-auth-title">Captain Registration</h2>
                  <p className="c-auth-subtitle">
                    Capture live camera photo &amp; submit KYC details for Super Admin / Admin approval
                  </p>
                </div>
              </div>

              {errorMessage && <div className="c-auth-error-banner">{errorMessage}</div>}

              <form onSubmit={handleRegisterSubmit} className="c-auth-form">
                {/* 1. Vehicle Category */}
                <div className="c-category-picker-wrap">
                  <label className="c-auth-label">Select Vehicle Category *</label>
                  <div className="c-category-cards">
                    {[
                      { key: 'BIKE', label: 'Bike / Moto', sub: '2 Wheeler', icon: 'fa-motorcycle' },
                      { key: 'AUTO', label: 'Auto Rickshaw', sub: '3 Wheeler', icon: 'fa-taxi' },
                      { key: 'CAR', label: 'Cab / Car', sub: '4 Wheeler', icon: 'fa-car' },
                    ].map((cat) => (
                      <div
                        key={cat.key}
                        className={`c-cat-card ${formData.vehicleCategory === cat.key ? 'selected' : ''}`}
                        onClick={() => setFormData({ ...formData, vehicleCategory: cat.key })}
                      >
                        <i className={`fa-solid ${cat.icon}`}></i>
                        <div className="cat-title">{cat.label}</div>
                        <div className="cat-sub">{cat.sub}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Live Camera Capture (No file upload fallback) */}
                <div
                  style={{
                    border: '1px solid #cbd5e1',
                    borderRadius: '10px',
                    padding: '12px',
                    background: '#f8fafc',
                  }}
                >
                  <label className="c-auth-label">Live Camera Photo (Required — Camera Only) *</label>
                  {cameraError && (
                    <div style={{ color: '#dc2626', fontSize: '12px', marginBottom: '8px' }}>
                      {cameraError}
                    </div>
                  )}

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
                    {cameraActive && (
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        style={{
                          width: '220px',
                          height: '165px',
                          borderRadius: '8px',
                          background: '#0f172a',
                          objectFit: 'cover',
                        }}
                      />
                    )}

                    {formData.livePhotoUrl && !cameraActive && (
                      <img
                        src={formData.livePhotoUrl}
                        alt="Captured Captain Live Photo"
                        style={{
                          width: '140px',
                          height: '140px',
                          borderRadius: '10px',
                          objectFit: 'cover',
                          border: '2px solid #16a34a',
                        }}
                      />
                    )}

                    <canvas ref={canvasRef} style={{ display: 'none' }} />

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {!cameraActive ? (
                        <button
                          type="button"
                          onClick={startCamera}
                          className="c-auth-secondary-btn"
                          style={{ margin: 0 }}
                        >
                          <i className="fa-solid fa-camera"></i>{' '}
                          {formData.livePhotoUrl ? 'Retake Live Photo' : 'Start Live Camera'}
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={capturePhoto}
                            className="c-auth-primary-btn"
                            style={{ margin: 0, padding: '8px 14px' }}
                          >
                            <i className="fa-solid fa-circle-dot"></i> Capture Photo
                          </button>
                          <button
                            type="button"
                            onClick={stopCamera}
                            className="c-auth-secondary-btn"
                            style={{ margin: 0 }}
                          >
                            Cancel Camera
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* 3. Personal & Document Details */}
                <div className="c-form-grid">
                  <div>
                    <label className="c-auth-label">Full Name *</label>
                    <input
                      type="text"
                      className="c-auth-input-field"
                      placeholder="e.g. Ravi Kumar"
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="c-auth-label">Date of Birth *</label>
                    <input
                      type="date"
                      className="c-auth-input-field"
                      value={formData.dateOfBirth}
                      onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                      required
                    />
                  </div>
                </div>

                {generatedEmailPreview && (
                  <div
                    style={{
                      background: '#f0fdf4',
                      border: '1px solid #bbf7d0',
                      borderRadius: '8px',
                      padding: '8px 12px',
                      fontSize: '12.5px',
                      color: '#166534',
                    }}
                  >
                    Auto-generated login email: <strong>{generatedEmailPreview}</strong>
                  </div>
                )}

                <div className="c-form-grid">
                  <div>
                    <label className="c-auth-label">Mobile Number *</label>
                    <input
                      type="tel"
                      maxLength={10}
                      className="c-auth-input-field"
                      placeholder="10-digit mobile"
                      value={formData.mobileNumber}
                      onChange={(e) =>
                        setFormData({ ...formData, mobileNumber: e.target.value.replace(/\D/g, '') })
                      }
                      required
                    />
                  </div>
                  <div>
                    <label className="c-auth-label">Aadhaar Number *</label>
                    <input
                      type="text"
                      maxLength={12}
                      className="c-auth-input-field"
                      placeholder="12-digit Aadhaar"
                      value={formData.aadhaarNumber}
                      onChange={(e) =>
                        setFormData({ ...formData, aadhaarNumber: e.target.value.replace(/\D/g, '') })
                      }
                      required
                    />
                  </div>
                </div>

                <div className="c-form-grid">
                  <div>
                    <label className="c-auth-label">Vehicle Number *</label>
                    <input
                      type="text"
                      className="c-auth-input-field"
                      placeholder="e.g. KA01AB1234"
                      value={formData.vehicleNumber}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          vehicleNumber: e.target.value.toUpperCase().replace(/[^A-Z0-9 ]/g, ''),
                        })
                      }
                      required
                    />
                  </div>
                  <div>
                    <label className="c-auth-label">RC Number *</label>
                    <input
                      type="text"
                      className="c-auth-input-field"
                      placeholder="e.g. RC1234567890"
                      value={formData.rcNumber}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          rcNumber: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''),
                        })
                      }
                      required
                    />
                  </div>
                </div>

                <div className="c-form-grid">
                  <div>
                    <label className="c-auth-label">Driving License Number *</label>
                    <input
                      type="text"
                      className="c-auth-input-field"
                      placeholder="e.g. DL042022009214"
                      value={formData.licenseNumber}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          licenseNumber: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''),
                        })
                      }
                      required
                    />
                  </div>
                  <div>
                    <label className="c-auth-label">Password *</label>
                    <input
                      type="password"
                      className="c-auth-input-field"
                      placeholder="Min 6 characters"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  id="captain-complete-register-btn"
                  className="c-auth-primary-btn"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Submitting Registration...' : 'Submit Captain Registration (PENDING)'}
                </button>
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
