import React, { useState } from 'react';
import Image from 'next/image';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { superAdminRegister, superAdminVerifyRegisterOtp } from '../../services/superadminApi';
import { Spinner } from '../../components/UI';

export default function SuperAdminRegister() {
  const navigate = useNavigate();
  const [step, setStep] = useState('details'); // 'details' | 'otp'
  const [form, setForm] = useState({ name: '', username: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [otp, setOtp] = useState('');
  const [errors, setErrors] = useState({});
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [maskedPhone, setMaskedPhone] = useState('');
  const [resendIn, setResendIn] = useState(0);

  const validateDetails = () => {
    const e = {};
    if (!form.name || form.name.trim().length < 2) e.name = 'Enter your full name.';
    if (!form.username || !/^[a-zA-Z0-9_.]{3,}$/.test(form.username)) e.username = 'Username must be at least 3 characters (letters, numbers, dots, underscores only).';
    if (!form.email || !/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email.';
    if (!form.phone || !/^[6-9]\d{9}$/.test(form.phone)) e.phone = 'Enter a valid 10-digit mobile number.';
    if (!form.password || form.password.length < 6) e.password = 'Password must be at least 6 characters.';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match.';
    return e;
  };

  const startResendTimer = () => {
    setResendIn(30);
    const t = setInterval(() => {
      setResendIn((s) => {
        if (s <= 1) { clearInterval(t); return 0; }
        return s - 1;
      });
    }, 1000);
  };

  const sendOtp = async () => {
    setLoading(true);
    try {
      const { data } = await superAdminRegister({
        name: form.name.trim(),
        username: form.username.trim().toLowerCase(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      const payload = data?.data || data;
      setMaskedPhone(payload?.phone ? `+91 ${payload.phone}`.replace(/\d(?=\d{4})/g, '*') : form.phone);
      toast.success(data?.message || 'OTP sent to your mobile number');
      setStep('otp');
      startResendTimer();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDetailsSubmit = async (ev) => {
    ev.preventDefault();
    const e = validateDetails();
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({});
    await sendOtp();
  };

  const handleOtpSubmit = async (ev) => {
    ev.preventDefault();
    if (!/^\d{4}$/.test(otp)) {
      toast.error('Enter the 4-digit OTP.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await superAdminVerifyRegisterOtp({ phone: form.phone.trim(), otp });
      toast.success(data?.message || 'Registered successfully. Please log in.');
      navigate('/superadmin/login');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Invalid or expired OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)' }}>
      <div className="w-full max-w-sm mx-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="flex flex-col items-center mb-6">
            <Image src="/sart-logo.jpg" alt="SART" width={64} height={64} className="w-16 h-16 object-cover rounded-2xl mb-3" />
            <h2 className="text-lg font-bold text-gray-800">
              {step === 'details' ? 'Register Super Admin' : 'Verify Mobile Number'}
            </h2>
            <p className="text-xs text-gray-500 mt-1 text-center">
              {step === 'details'
                ? 'Create a new Super Admin account'
                : `Enter the 4-digit code sent to ${maskedPhone}`}
            </p>
          </div>

          {step === 'details' ? (
            <form onSubmit={handleDetailsSubmit} className="space-y-3">
              <div>
                <input
                  className="kanchira-input"
                  placeholder="Full Name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
                {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
              </div>
              <div>
                <input
                  className="kanchira-input"
                  placeholder="Username"
                  autoCapitalize="none"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value.replace(/\s/g, '') })}
                />
                {errors.username && <p className="text-xs text-red-600 mt-1">{errors.username}</p>}
              </div>
              <div>
                <input
                  type="email"
                  className="kanchira-input"
                  placeholder="Email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
                {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
              </div>
              <div>
                <input
                  type="tel"
                  className="kanchira-input"
                  placeholder="Mobile Number (10 digits)"
                  maxLength={10}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                />
                {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
              </div>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  className="kanchira-input"
                  placeholder="Password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 border-0 bg-transparent cursor-pointer"
                  onClick={() => setShowPwd((s) => !s)}
                >
                  <i className={`fa ${showPwd ? 'fa-eye-slash' : 'fa-eye'}`} />
                </button>
                {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password}</p>}
              </div>
              <div>
                <input
                  type={showPwd ? 'text' : 'password'}
                  className="kanchira-input"
                  placeholder="Confirm Password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                />
                {errors.confirmPassword && <p className="text-xs text-red-600 mt-1">{errors.confirmPassword}</p>}
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg text-white font-medium"
                style={{ background: '#0f3460' }}
              >
                {loading ? <><Spinner /> Sending OTP...</> : 'Send OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleOtpSubmit} className="space-y-3">
              <input
                type="text"
                inputMode="numeric"
                className="kanchira-input text-center tracking-[0.5em] text-lg"
                placeholder="----"
                maxLength={4}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg text-white font-medium"
                style={{ background: '#0f3460' }}
              >
                {loading ? <><Spinner /> Verifying...</> : 'Verify & Create Account'}
              </button>
              <button
                type="button"
                disabled={resendIn > 0 || loading}
                className="w-full text-xs text-center text-gray-500 bg-transparent border-0 cursor-pointer disabled:opacity-50"
                onClick={sendOtp}
              >
                {resendIn > 0 ? `Resend OTP in ${resendIn}s` : 'Resend OTP'}
              </button>
              <button
                type="button"
                className="w-full text-xs text-center text-gray-400 bg-transparent border-0 cursor-pointer underline"
                onClick={() => setStep('details')}
              >
                Edit details
              </button>
            </form>
          )}

          <p className="text-center text-xs text-gray-400 mt-6">
            Already have an account? <Link to="/superadmin/login" className="underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
