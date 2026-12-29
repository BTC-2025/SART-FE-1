import React, { useState } from 'react';
import Image from 'next/image';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { superAdminLogin } from '../../services/superadminApi';
import { Spinner } from '../../components/UI';

export default function SuperAdminLogin() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.username || !form.username.trim()) e.username = 'Username is required.';
    if (!form.password) e.password = 'Password is required.';
    return e;
  };

  const handleCredentialsSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({});
    setLoading(true);
    try {
      const { data } = await superAdminLogin(form);
      const payload = data?.data || data;
      const token = payload?.accessToken;
      const superAdmin = payload?.superAdmin;
      if (!data?.success && !token) {
        toast.error(data?.message || 'Invalid username or password.');
        return;
      }
      const roleUpper = String(superAdmin?.role || 'SUPERADMIN').toUpperCase();
      if (roleUpper !== 'SUPERADMIN' && roleUpper !== 'SUPER_ADMIN') {
        toast.error('Admins cannot enter the Super Admin portal. Please use Admin Login.');
        return;
      }
      localStorage.removeItem('token');
      localStorage.removeItem('admin');
      localStorage.setItem('superadmin_token', token);
      localStorage.setItem('superadmin', JSON.stringify(superAdmin || {}));
      toast.success('Super Admin login successful!');
      navigate('/superadmin/command-center/executive-dashboard');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Invalid username or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)' }}>
      <div className="w-full max-w-sm mx-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="flex flex-col items-center mb-6">
            <Image src="/sart-logo.jpg" alt="SART" width={64} height={64} className="w-16 h-16 object-cover rounded-2xl mb-3" loading="eager" />
            <h2 className="text-lg font-bold text-gray-800">Super Admin Portal</h2>
            <p className="text-xs text-gray-500 mt-1 text-center">
              Exclusive access — special coupon management
            </p>
          </div>

          <form onSubmit={handleCredentialsSubmit} className="space-y-3">
            <div>
              <input
                type="text"
                className="kanchira-input w-full"
                style={{ width: '100%' }}
                placeholder="Username"
                autoCapitalize="none"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
              {errors.username && <p className="text-xs text-red-600 mt-1">{errors.username}</p>}
            </div>
            <div className="relative">
              <input
                type={showPwd ? 'text' : 'password'}
                className="kanchira-input w-full pr-10"
                style={{ width: '100%' }}
                placeholder="Password"
                autoComplete="current-password"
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
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg text-white font-medium"
              style={{ background: '#0f3460' }}
            >
              {loading ? <><Spinner /> Signing in...</> : 'Sign in'}
            </button>
          </form>

          <div className="flex items-center justify-between mt-4 text-xs">
            <button
              type="button"
              className="text-[#0f3460] underline bg-transparent border-0 cursor-pointer p-0"
              onClick={() => navigate('/superadmin/forgot-password')}
            >
              Forgot password?
            </button>
            <button
              type="button"
              className="text-[#0f3460] underline bg-transparent border-0 cursor-pointer p-0"
              onClick={() => navigate('/superadmin/register')}
            >
              New Super Admin? Register
            </button>
          </div>

          <p className="text-center text-xs text-gray-400 mt-6">
            Regular admin? <Link to="/login" className="underline">Go to Admin Login</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
