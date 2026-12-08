import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  getSpecialCoupons,
  createSpecialCoupon,
  updateSpecialCoupon,
  deleteSpecialCoupon,
} from '../../services/superadminApi';
import { DataTable, ConfirmModal, Field, Badge, Spinner } from '../../components/UI';

const emptyForm = {
  code: '',
  description: '',
  discountType: 'percentage',
  discountValue: '',
  minOrderAmount: 0,
  maxDiscountAmount: '',
  usageLimit: '',
  expiryDate: '',
};

export default function SuperAdminCoupons() {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await getSpecialCoupons();
      const list = r.data?.data?.coupons || r.data?.data || r.data?.coupons || [];
      setData(Array.isArray(list) ? list : []);
    } catch (err) {
      if (err?.response?.status === 401 || err?.response?.status === 403) {
        toast.error('Session expired. Please log in again.');
        navigate('/superadmin/login');
      } else {
        toast.error('Failed to load coupons.');
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (!localStorage.getItem('superadmin_token')) {
      navigate('/superadmin/login');
      return;
    }
    const timer = window.setTimeout(() => load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, navigate]);

  const openCreate = () => {
    setForm(emptyForm);
    setEditItem(null);
    setShowCreate(true);
  };

  const openEdit = (row) => {
    setForm({
      code: row.code || '',
      description: row.description || '',
      discountType: row.discountType || 'percentage',
      discountValue: row.discountValue ?? '',
      minOrderAmount: row.minOrderAmount ?? 0,
      maxDiscountAmount: row.maxDiscountAmount ?? '',
      usageLimit: row.usageLimit ?? '',
      expiryDate: row.expiryDate ? row.expiryDate.slice(0, 10) : '',
    });
    setEditItem(row);
    setShowCreate(true);
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        discountValue: Number(form.discountValue),
        minOrderAmount: Number(form.minOrderAmount) || 0,
        maxDiscountAmount: form.maxDiscountAmount ? Number(form.maxDiscountAmount) : null,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
      };
      if (editItem) {
        await updateSpecialCoupon(editItem._id, payload);
        toast.success('Coupon updated!');
      } else {
        await createSpecialCoupon(payload);
        toast.success('Coupon created!');
      }
      setShowCreate(false);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteSpecialCoupon(deleteId);
      toast.success('Deleted!');
      load();
    } catch {
      toast.error('Delete failed.');
    } finally {
      setDeleteId(null);
    }
  };

  const columns = [
    { key: 'code', label: 'Code', searchable: true },
    { key: 'description', label: 'Description', searchable: true },
    {
      key: 'discountValue',
      label: 'Discount',
      render: (r) => (r.discountType === 'percentage' ? `${r.discountValue}%` : `₹${r.discountValue}`),
    },
    {
      key: 'expiryDate',
      label: 'Expires',
      render: (r) => (r.expiryDate ? new Date(r.expiryDate).toLocaleDateString() : '—'),
    },
    { key: 'isActive', label: 'Status', render: (r) => <Badge value={r.isActive} /> },
  ];

  const handleLogout = () => {
    localStorage.removeItem('superadmin_token');
    localStorage.removeItem('superadmin');
    navigate('/superadmin/login');
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <button
            className="text-xs text-gray-500 hover:text-gray-700 mb-1"
            onClick={() => navigate('/superadmin/dashboard')}
          >
            <i className="fa fa-arrow-left mr-1" /> Back to Dashboard
          </button>
          <h1 className="text-xl font-bold text-gray-800">Super Admin — Special Coupons</h1>
          <p className="text-xs text-gray-500">Exclusive coupon management (Super Admin role only)</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-primary" onClick={openCreate}>+ New Coupon</button>
          <button className="btn-secondary" onClick={handleLogout}>Logout</button>
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="kanchira-card">
          <DataTable
            columns={columns}
            data={data}
            searchPlaceholder="Search coupons..."
            actions={(row) => (
              <>
                <button className="btn-edit btn-icon" onClick={() => openEdit(row)}>
                  <i className="fa fa-pencil text-xs" />
                </button>
                <button className="btn-danger btn-icon" onClick={() => setDeleteId(row._id)}>
                  <i className="fa fa-trash text-xs" />
                </button>
              </>
            )}
          />
        </div>
      )}

      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="bg-white rounded-xl shadow-2xl p-6 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-semibold text-gray-800 mb-4">{editItem ? 'Edit Coupon' : 'New Coupon'}</h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <Field label="Code" required>
                <input className="kanchira-input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} required />
              </Field>
              <Field label="Description" required>
                <input className="kanchira-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
              </Field>
              <Field label="Discount Type" required>
                <select className="kanchira-input" value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })}>
                  <option value="percentage">Percentage</option>
                  <option value="flat">Flat</option>
                </select>
              </Field>
              <Field label="Discount Value" required>
                <input type="number" className="kanchira-input" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} required />
              </Field>
              <Field label="Min Order Amount">
                <input type="number" className="kanchira-input" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })} />
              </Field>
              <Field label="Max Discount Amount">
                <input type="number" className="kanchira-input" value={form.maxDiscountAmount} onChange={(e) => setForm({ ...form, maxDiscountAmount: e.target.value })} />
              </Field>
              <Field label="Usage Limit">
                <input type="number" className="kanchira-input" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} />
              </Field>
              <Field label="Expiry Date" required>
                <input type="date" className="kanchira-input" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} required />
              </Field>
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" className="btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} />
    </div>
  );
}
