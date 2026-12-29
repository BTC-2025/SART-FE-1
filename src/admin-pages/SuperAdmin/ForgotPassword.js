import React, { useState } from 'react';
import Image from 'next/image';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { superAdminForgotPassword, superAdminResetPassword } from '../../services/superadminApi';
import { Spinner } from '../../components/UI';

export default function SuperAdminForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState('identifier'); // 'identifier' | 'reset'
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  const startResendTimer = () => {
    setResendIn(30);
    const t = setInterval(() => {
      setResendIn((s) => {
        if (s <= 1) { clearInterval(t); return 0; }
        return s - 1;
      });
    }, 1000);
  };

  const requestOtp = async () => {
    if (!identifier || !/(\S+@\S+\.\S+|^[6-9]\d{9}$)/.test(identifier)) {
      toast.error('Enter a valid email or 10-digit mobile number.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await superAdminForgotPassword({ identifier: identifier.trim() });
      toast.success(data?.message || 'OTP sent to your registered mobile number');
      setStep('reset');
      startResendTimer();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not find that account.');
    } finally {
      setLoading(false);
    }
  };

  const handleIdentifierSubmit = (ev) => {
    ev.preventDefault();
    requestOtp();
  };

  const handleResetSubmit = async (ev) => {
    ev.preventDefault();
    if (!/^\d{4}$/.test(otp)) { toast.error('Enter the 4-digit OTP.'); return; }
    if (!newPassword || newPassword.length < 6) { toast.error('Password must be at least 6 characters.'); return; }
    if (newPassword !== confirmPassword) { toast.error('Passwords do not match.'); return; }

    setLoading(true);
    try {
      const { data } = await superAdminResetPassword({
        identifier: identifier.trim(),
        otp,
        newPassword,
        confirmPassword,
      });
      const payload = data?.data || data;
      const token = payload?.accessToken;
      const superAdmin = payload?.superAdmin;

      if (!token) {
        toast.error(data?.message || 'Could not reset password.');
        return;
      }

      // Auto-login — password reset succeeded, drop straight into the dashboard
      localStorage.setItem('superadmin_token', token);
      localStorage.setItem('superadmin', JSON.stringify(superAdmin || {}));
      toast.success(data?.message || 'Password reset! You are now logged in.');
      navigate('/superadmin/dashboard');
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
            <h2 className="text-lg font-bold text-gray-800">Forgot Password</h2>
            <p className="text-xs text-gray-500 mt-1 text-center">
              {step === 'identifier'
                ? 'Enter your email or mobile number — we\u2019ll text an OTP to your registered mobile number'
                : 'Enter the OTP and choose a new password'}
            </p>
          </div>

          {step === 'identifier' ? (
            <form onSubmit={handleIdentifierSubmit} className="space-y-3">
              <input
                className="kanchira-input"
                placeholder="Email or Mobile Number"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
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
            <form onSubmit={handleResetSubmit} className="space-y-3">
              <input
                type="text"
                inputMode="numeric"
                className="kanchira-input text-center tracking-[0.5em] text-lg"
                placeholder="----"
                maxLength={4}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
              />
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  className="kanchira-input"
                  placeholder="New Password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 border-0 bg-transparent cursor-pointer"
                  onClick={() => setShowPwd((s) => !s)}
                >
                  <i className={`fa ${showPwd ? 'fa-eye-slash' : 'fa-eye'}`} />
                </button>
              </div>
              <input
                type={showPwd ? 'text' : 'password'}
                className="kanchira-input"
                placeholder="Confirm New Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg text-white font-medium"
                style={{ background: '#0f3460' }}
              >
                {loading ? <><Spinner /> Verifying...</> : 'Verify & Reset Password'}
              </button>
              <button
                type="button"
                disabled={resendIn > 0 || loading}
                className="w-full text-xs text-center text-gray-500 bg-transparent border-0 cursor-pointer disabled:opacity-50"
                onClick={requestOtp}
              >
                {resendIn > 0 ? `Resend OTP in ${resendIn}s` : 'Resend OTP'}
              </button>
              <button
                type="button"
                className="w-full text-xs text-center text-gray-400 bg-transparent border-0 cursor-pointer underline"
                onClick={() => setStep('identifier')}
              >
                Change email/mobile number
              </button>
            </form>
          )}

          <p className="text-center text-xs text-gray-400 mt-6">
            Remembered it? <Link to="/superadmin/login" className="underline">Back to Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
