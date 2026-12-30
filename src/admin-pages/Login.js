import React, { useState } from 'react';
import Image from 'next/image';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { loginAdmin, registerAdmin } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Spinner } from '../components/UI';
import logo from '../assets/logo1.png';


export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [regForm, setRegForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [regLoading, setRegLoading] = useState(false);
  const logoClickCount = React.useRef(0);
  const logoClickTimer = React.useRef(null);

  const handleLogoClick = () => {
    logoClickCount.current += 1;
    if (logoClickTimer.current) clearTimeout(logoClickTimer.current);
    if (logoClickCount.current >= 6) {
      logoClickCount.current = 0;
      navigate('/superadmin/login');
      return;
    }
    // Reset the count if the clicks aren't rapid enough (2s window)
    logoClickTimer.current = setTimeout(() => { logoClickCount.current = 0; }, 2000);
  };

  const validate = () => {
    const e = {};
    if (!form.email) e.email = 'Email is required.';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Please enter a valid email.';
    if (!form.password) e.password = 'Password is required.';
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    if (form.email.trim().toLowerCase() === 'balajiravi@bnxmail.com') {
      toast.error('Super Admin cannot enter the Admin portal. Please use Super Admin Login.');
      return;
    }
    setLoading(true);
    try {
      // 1. Check SuperAdmin-provisioned RBAC admins first (/api/admin/rbac)
      try {
        const rbacRes = await fetch('/api/admin/rbac', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'ADMIN_LOGIN',
            email: form.email.trim().toLowerCase(),
            password: form.password,
          }),
        });
        const rbacData = await rbacRes.json().catch(() => ({}));
        if (rbacRes.ok && rbacData?.success && rbacData?.token && rbacData?.admin) {
          localStorage.removeItem('superadmin_token');
          localStorage.removeItem('superadmin');
          login({
            ...rbacData,
            email: rbacData.admin.email,
            name: rbacData.admin.name,
            role: rbacData.admin.role || 'ADMIN',
            adminRole: rbacData.admin.adminRole,
            department: rbacData.admin.department,
            permissions: rbacData.admin.permissions || [],
            assignedVehicleTypes: rbacData.admin.assignedVehicleTypes || ['ALL'],
          });
          toast.success('Login successful!');
          const firstPath =
            Array.isArray(rbacData.admin.allowedPaths) && rbacData.admin.allowedPaths.length > 0
              ? rbacData.admin.allowedPaths[0]
              : '/dashboard';
          navigate(firstPath);
          return;
        }
        if (rbacRes.status === 401 || rbacRes.status === 403) {
          toast.error(rbacData?.message || 'Invalid email or password.');
          return;
        }
      } catch {
        // fall through to legacy loginAdmin
      }

      const { data } = await loginAdmin(form);
      if (data?.responseCode !== 200 || !data?.token) {
        toast.error(data?.error || data?.message || 'Invalid email or password.');
        return;
      }
      const roleUpper = String(data.admin?.role || data.role || '').toUpperCase();
      if (roleUpper === 'SUPER_ADMIN' || roleUpper === 'SUPERADMIN') {
        toast.error('Super Admin cannot enter the Admin portal. Please use Super Admin Login.');
        return;
      }
      localStorage.removeItem('superadmin_token');
      localStorage.removeItem('superadmin');
      login({
        ...data,
        email: data.admin?.email || form.email.trim().toLowerCase(),
        name: data.admin?.name || form.email.split('@')[0],
      });
      toast.success('Login successful!');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Invalid email or password.');
    } finally { setLoading(false); }
  };

  const handleRegister = async (ev) => {
    ev.preventDefault();
    setRegLoading(true);
    try {
      const { data } = await registerAdmin(regForm);
      if (data?.responseCode && data.responseCode !== 200 && data.responseCode !== 201) {
        toast.error(data?.message || 'Registration failed. Please try again.');
        return;
      }
      toast.success('Registration successful! You can now login.');
      setShowRegister(false);
      setRegForm({ name: '', email: '', phone: '', password: '' });
    } catch {
      toast.error('Registration failed. Please try again.');
    } finally { setRegLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #52378A 0%, #810202 50%, #975607 100%)' }}>
      <div className="w-full max-w-sm mx-4">
        {/* Logo */}
        <div className="text-center mb-8">
          <div
            className="w-32 h-32 rounded-2xl flex items-center justify-center mx-auto mb-3 cursor-pointer select-none"
            onClick={handleLogoClick}
            title=""
          >
            <Image
              src="/sart-logo.jpg"
              alt="SART Logo"
              width={128}
              height={128}
              className="w-full h-full object-cover rounded-2xl"
              draggable={false}
            />
          </div>

          <h1 className="text-white font-black text-3xl tracking-wide">SART</h1>
          <p className="text-yellow-200 text-sm mt-1">Admin Dashboard</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <h2 className="text-center text-xl font-bold mb-6" style={{ color: '#52378A' }}>Admin Login</h2>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                className="kanchira-input w-full"
                style={{ width: '100%' }}
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                onBlur={() => setErrors(validate())}
                placeholder="admin@kanchira.com"
              />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  className="kanchira-input pr-10 w-full"
                  style={{ width: '100%' }}
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                />
                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 border-0 bg-transparent cursor-pointer" onClick={() => setShowPwd(s => !s)}>
                  <i className={`fa ${showPwd ? 'fa-eye' : 'fa-eye-slash'}`} />
                </button>
              </div>
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
            </div>

            <button type="submit" className="btn-primary w-full flex items-center justify-center gap-2 py-2.5" disabled={loading}>
              {loading ? <><Spinner /> Signing in...</> : 'Login'}
            </button>
          </form>




        </div>
      </div>
    </div>
  );
}
