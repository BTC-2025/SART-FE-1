import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { getCategories, createCategory, updateCategory, deleteCategory, uploadImage } from '../../services/api';
import { DataTable, PageHeader, ConfirmModal, FormCard, Field, ImageUpload, Badge } from '../../components/UI';

const VEHICLE_TYPES = [
  'Bikes',
  'Scooters',
  'Cars & SUVs',
  'Buses',
  'Trucks / Lorries',

  '3-Wheelers',
  'Electric',
];

const createCategorySlug = (vehicleType, brandName) =>
  `${vehicleType}-${brandName}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function VehicleTypeCombobox({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const filteredTypes = VEHICLE_TYPES.filter(type =>
    type.toLowerCase().includes(value.trim().toLowerCase())
  );
  const listId = 'vehicle-category-options';

  const selectType = type => {
    onChange(type);
    setIsOpen(false);
  };

  const handleKeyDown = event => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex(index => Math.min(index + 1, filteredTypes.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex(index => Math.max(index - 1, 0));
    } else if (event.key === 'Enter' && isOpen && filteredTypes.length > 0) {
      event.preventDefault();
      selectType(filteredTypes[activeIndex] || filteredTypes[0]);
    } else if (event.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div className="relative">
      <input
        className="kanchira-input"
        placeholder="Type or select vehicle type"
        value={value}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={listId}
        onFocus={() => {
          setIsOpen(true);
          setActiveIndex(0);
        }}
        onBlur={() => setTimeout(() => setIsOpen(false), 100)}
        onKeyDown={handleKeyDown}
        onChange={event => {
          onChange(event.target.value);
          setActiveIndex(0);
          setIsOpen(true);
        }}
      />
      {isOpen && (
        <div
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
        >
          {filteredTypes.length > 0 ? filteredTypes.map((type, index) => (
            <button
              key={type}
              type="button"
              role="option"
              aria-selected={index === activeIndex}
              className={`block w-full px-3 py-2 text-left text-sm ${index === activeIndex ? 'bg-amber-50 text-red-900' : 'text-gray-700'
                } hover:bg-amber-50`}
              onMouseDown={event => event.preventDefault()}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => selectType(type)}
            >
              {type}
            </button>
          )) : (
            <p className="px-3 py-2 text-sm text-gray-500">No matching vehicle types</p>
          )}
        </div>
      )}
    </div>
  );
}

// ── Category List ─────────────────────────────────────────────────
export function CategoryList() {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState(null);

  const load = async () => {
    setLoading(true);
    try { const r = await getCategories(); setData(Array.isArray(r.data) ? r.data : []); }
    catch { toast.error('Failed to load categories.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async () => {
    try {
      await deleteCategory(deleteId);
      toast.success('Category deleted successfully!');
      load();
    } catch { toast.error('Failed to delete category.'); }
  };

  const columns = [
    { key: 'image', label: 'Brand Image', render: r => r.image ? <img src={r.image} alt={r.brandName || r.slug || 'Vehicle brand'} className="img-preview w-16 h-11 object-contain rounded-md border border-slate-200 bg-white p-0.5" /> : <span className="text-gray-300">—</span> },
    { key: 'name', label: 'Vehicle Type', searchable: true, render: r => <span className="font-medium capitalize">{r.name}</span> },
    { key: 'brandName', label: 'Brand Name', searchable: true, value: r => r.brandName || r.slug || '—' },
    { key: 'available', label: 'Available', render: r => <Badge value={r.available} /> },
    { key: 'updatedAt', label: 'Updated On', render: r => r.updatedAt ? new Date(r.updatedAt).toLocaleDateString() : '—' },
  ];

  return (
    <div>
      <PageHeader title="Category List" buttonLabel="Create Category" onButtonClick={() => {
        const p = window.location.pathname.toLowerCase();
        if (p.includes('/superadmin/vehicles-services/catalog-category')) {
          navigate('/superadmin/vehicles-services/catalog-category/create');
        } else if (p.includes('/superadmin')) {
          navigate('/superadmin/dashboard/New/category/create');
        } else {
          navigate(p.includes('/dashboard/new') ? '/dashboard/New/category/create' : '/dashboard/category/create');
        }
      }} />
      {loading ? (
        <div className="flex justify-center py-12"><div className="spinner" style={{ width: 40, height: 40, borderTopColor: '#52378A', borderColor: 'rgba(100,1,1,0.2)', borderWidth: 4 }} /></div>
      ) : (
        <div className="kanchira-card">
          <DataTable
            columns={columns}
            data={data}
            searchPlaceholder="Search categories..."
            actions={row => (
              <>
                <button className="btn-edit btn-icon" onClick={() => {
                  const p = window.location.pathname.toLowerCase();
                  if (p.includes('/superadmin/vehicles-services')) {
                    navigate('/superadmin/vehicles-services/catalog-category/edit', { state: { item: row } });
                  } else if (p.includes('/superadmin')) {
                    navigate('/superadmin/dashboard/New/category/update', { state: { item: row } });
                  } else {
                    navigate(p.includes('/dashboard/new') ? '/dashboard/New/category/update' : '/dashboard/category/update', { state: { item: row } });
                  }
                }}><i className="fa fa-pencil text-xs" /></button>
                <button
                  type="button"
                  title="Delete Category"
                  className="btn-danger btn-icon bg-red-600 hover:bg-red-700 text-white rounded-md px-2 py-1.5 border-0 cursor-pointer"
                  onClick={() => setDeleteId(row._id || row.id)}
                >
                  <i className="fa fa-trash text-xs" />
                </button>
              </>
            )}
          />
        </div>
      )}
      <ConfirmModal open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} />
    </div>
  );
}

// ── Category Create ───────────────────────────────────────────────
export function CategoryCreate() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', brandName: '', description: '', slug: '', image: '' });
  const [errors, setErrors] = useState({});
  const [imgLoading, setImgLoading] = useState(false);
  const [preview, setPreview] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!VEHICLE_TYPES.includes(form.name)) e.name = 'Select a vehicle type from the list.';
    if (!form.brandName.trim()) e.brandName = 'Brand name is required.';
    return e;
  };

  const handleImage = async (ev) => {
    const file = ev.target.files[0];
    if (!file) return;
    setImgLoading(true);
    try {
      const fd = new FormData(); fd.append('file', file);
      const { data } = await uploadImage(fd);
      setForm(f => ({ ...f, image: data.imageUrl }));
      setPreview(data.imageUrl);
      toast.success('Image uploaded!');
    } catch { toast.error('Image upload failed.'); }
    finally { setImgLoading(false); }
  };

  const getListPath = () => {
    const p = window.location.pathname.toLowerCase();
    if (p.includes('/superadmin/vehicles-services/catalog-category')) {
      return '/superadmin/vehicles-services/catalog-category';
    }
    if (p.includes('/superadmin')) return '/superadmin/dashboard/New/category';
    return p.includes('/dashboard/new') ? '/dashboard/New/category' : '/dashboard/category';
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setLoading(true);
    try {
      await createCategory(form);
      toast.success('Category created!');
      navigate(getListPath());
    } catch { toast.error('Failed to create category.'); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <PageHeader title="Create Category" backPath={getListPath()} navigate={navigate} />
      <FormCard title="New Category" onSubmit={handleSubmit} onCancel={() => navigate(getListPath())} submitLabel="Create Category" loading={loading}>
        <Field label="Vehicle Type" required error={errors.name}>
          <VehicleTypeCombobox
            value={form.name}
            onChange={name => setForm(f => ({ ...f, name, slug: createCategorySlug(name, f.brandName) }))}
          />
        </Field>
        <Field label="Brand Name" required error={errors.brandName}>
          <input
            className="kanchira-input w-full"
            placeholder="Enter brand name"
            value={form.brandName}
            onChange={event => {
              const brandName = event.target.value;
              setForm(f => ({ ...f, brandName, slug: createCategorySlug(f.name, brandName) }));
            }}
          />
        </Field>
        <ImageUpload preview={preview} onChange={handleImage} loading={imgLoading} label="Brand Image" />
        <Field label="Description">
          <textarea className="kanchira-input w-full" rows={3} placeholder="Enter description" value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })} />
        </Field>
      </FormCard>
    </div>
  );
}

// ── Category Update ───────────────────────────────────────────────
export function CategoryUpdate() {
  const navigate = useNavigate();
  const location = useLocation();
  const item = location.state?.item;
  const [form, setForm] = useState(() => item
    ? { ...item, brandName: item.brandName || item.slug || '' }
    : { name: '', brandName: '', description: '', slug: '', image: '' });
  const [errors, setErrors] = useState({});
  const [imgLoading, setImgLoading] = useState(false);
  const [preview, setPreview] = useState(item?.image || '');
  const [loading, setLoading] = useState(false);

  const handleImage = async (ev) => {
    const file = ev.target.files[0];
    if (!file) return;
    setImgLoading(true);
    try {
      const fd = new FormData(); fd.append('file', file);
      const { data } = await uploadImage(fd);
      setForm(f => ({ ...f, image: data.imageUrl }));
      setPreview(data.imageUrl);
    } catch { toast.error('Image upload failed.'); }
    finally { setImgLoading(false); }
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const nextErrors = {};
    if (!VEHICLE_TYPES.includes(form.name) && form.name !== item?.name) {
      nextErrors.name = 'Select a vehicle type from the list.';
    }
    if (!form.brandName.trim()) nextErrors.brandName = 'Brand name is required.';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    setLoading(true);
    try {
      await updateCategory({
        ...form,
        slug: createCategorySlug(form.name, form.brandName),
      });
      toast.success('Category updated!');
      const p = window.location.pathname.toLowerCase();
      navigate(
        p.includes('/superadmin/vehicles-services')
          ? '/superadmin/vehicles-services/catalog-category'
          : p.includes('/superadmin/dashboard')
            ? '/superadmin/dashboard/New/category'
            : p.startsWith('/dashboard/new')
              ? '/dashboard/New/category'
              : '/dashboard/category'
      );
    } catch { toast.error('Failed to update category.'); }
    finally { setLoading(false); }
  };

  const backTarget = (() => {
    const p = window.location.pathname.toLowerCase();
    if (p.includes('/superadmin/vehicles-services')) return '/superadmin/vehicles-services/catalog-category';
    if (p.includes('/superadmin/dashboard')) return '/superadmin/dashboard/New/category';
    return p.startsWith('/dashboard/new') ? '/dashboard/New/category' : '/dashboard/category';
  })();

  return (
    <div>
      <PageHeader title="Update Category" backPath={backTarget} navigate={navigate} />
      <FormCard title="Edit Category" onSubmit={handleSubmit} onCancel={() => navigate(backTarget)} submitLabel="Update Category" loading={loading}>
        <Field label="Vehicle Type" required error={errors.name}>
          <VehicleTypeCombobox
            value={form.name}
            onChange={name => setForm(f => ({
              ...f,
              name,
              slug: createCategorySlug(name, f.brandName),
            }))}
          />
        </Field>
        <Field label="Brand Name" required error={errors.brandName}>
          <input
            className="kanchira-input"
            placeholder="Enter brand name"
            value={form.brandName}
            onChange={event => {
              const brandName = event.target.value;
              setForm(f => ({ ...f, brandName, slug: createCategorySlug(f.name, brandName) }));
            }}
          />
        </Field>
        <ImageUpload preview={preview} onChange={handleImage} loading={imgLoading} label="Brand Image" />
        <Field label="Description">
          <textarea className="kanchira-input" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
        </Field>
      </FormCard>
    </div>
  );
}
