import React, { useEffect, useState, useCallback } from 'react';
import { toast } from 'react-toastify';
import { maskMobile, maskPan, maskGstin } from '../../utils/masking';
import './SuperAdminPage.css';

const API_BASE =
  process.env.NEXT_PUBLIC_ADMIN_API_BASE ||
  '';

const MAIN_ADMIN_EMAIL = 'balajiravi@bnxmail.com';

function getAuthToken() {
  if (typeof window === 'undefined') return '';
  return (
    localStorage.getItem('superadmin_token') ||
    localStorage.getItem('token') ||
    ''
  );
}

function getAuthHeaders() {
  const token = getAuthToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function loadSuperAdminPayloads() {
  const headers = getAuthHeaders();
  const [adminsRes, bizRes] = await Promise.all([
    fetch(`${API_BASE}/api/superadmin/admins`, { headers, credentials: 'include' }),
    fetch(`${API_BASE}/api/superadmin/businesses`, { headers, credentials: 'include' }),
  ]);

  const adminBody = await adminsRes.json().catch(() => ({}));
  const bizBody = await bizRes.json().catch(() => ({}));
  return { adminsRes, adminBody, bizRes, bizBody };
}

export default function SuperAdminPage() {
  const [admins, setAdmins] = useState([]);
  const [slots, setSlots] = useState({ used: 0, max: 3, remaining: 3 });
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
  });

  const applyPayloads = useCallback(({ adminsRes, adminBody, bizRes, bizBody }) => {
    if (
      adminsRes.status === 401 ||
      adminsRes.status === 403 ||
      bizRes.status === 401 ||
      bizRes.status === 403
    ) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('superadmin_token');
        localStorage.removeItem('superadmin');
        const prefix = window.location.pathname.startsWith('/AdminSart') ? '/AdminSart' : '';
        window.location.replace(`${prefix}/superadmin/login`);
      }
      return;
    }

    if (adminsRes.ok) {
      setAdmins(adminBody.admins || adminBody.data || []);
      setSlots({
        used: adminBody.used ?? 0,
        max: adminBody.max ?? 3,
        remaining: adminBody.remaining ?? 3,
      });
    } else {
      toast.error(adminBody.message || 'Failed to load admins');
    }

    if (bizRes.ok) {
      setBusinesses(bizBody.businesses || bizBody.data || []);
    } else {
      toast.error(bizBody.message || 'Failed to load businesses');
    }
  }, []);

  const fetchDashboardData = useCallback(async () => {
    try {
      const payloads = await loadSuperAdminPayloads();
      applyPayloads(payloads);
    } catch (err) {
      toast.error(err.message || 'Network error loading Super Admin data');
    } finally {
      setLoading(false);
    }
  }, [applyPayloads]);

  useEffect(() => {
    let active = true;
    loadSuperAdminPayloads()
      .then((payloads) => {
        if (active) applyPayloads(payloads);
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Network error loading Super Admin data');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [applyPayloads]);

  const handleAddAdmin = async (e) => {
    e.preventDefault();
    if (slots.used >= slots.max) {
      toast.error(`Admin slot limit reached (${slots.max}/${slots.max})`);
      return;
    }

    const token = getAuthToken();
    try {
      setSubmitting(true);
      const res = await fetch(`${API_BASE}/api/superadmin/admins`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify(form),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || 'Failed to add admin');
        return;
      }

      toast.success('Standard admin added');
      setForm({ name: '', email: '', password: '' });
      fetchDashboardData();
    } catch (err) {
      toast.error(err.message || 'Failed to add admin');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveAdmin = async (admin) => {
    if (
      admin.isDefault ||
      admin.role === 'SUPER_ADMIN' ||
      admin.email?.toLowerCase() === MAIN_ADMIN_EMAIL
    ) {
      toast.error('Main Super Admin cannot be removed');
      return;
    }

    const token = getAuthToken();
    const id = admin._id || admin.id;
    try {
      const res = await fetch(`${API_BASE}/api/superadmin/admins/${id}`, {
        method: 'DELETE',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || 'Failed to remove admin');
        return;
      }

      toast.success('Admin removed');
      fetchDashboardData();
    } catch (err) {
      toast.error(err.message || 'Failed to remove admin');
    }
  };

  const handleBusinessStatus = async (bizId, verificationStatus) => {
    const token = getAuthToken();
    try {
      const res = await fetch(
        `${API_BASE}/api/admin/businesses/${bizId}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          credentials: 'include',
          body: JSON.stringify({ verificationStatus }),
        }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || 'Failed to update business status');
        return;
      }

      toast.success(`Business marked ${verificationStatus}`);
      fetchDashboardData();
    } catch (err) {
      toast.error(err.message || 'Failed to update business status');
    }
  };

  return (
    <div className="superadmin-page">

    </div>
  );
}

