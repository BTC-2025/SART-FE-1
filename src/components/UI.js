import React, { useState } from 'react';

// ── Spinner ───────────────────────────────────────────────────────
export function Spinner({ fullScreen = false }) {
  if (fullScreen) return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20">
      <div className="bg-white rounded-xl p-8 flex flex-col items-center gap-3 shadow-xl">
        <div className="spinner" style={{ borderTopColor: '#52378A', borderColor: 'rgba(100,1,1,0.2)', width: 40, height: 40, borderWidth: 4 }} />
        <p className="text-sm text-gray-500">Loading...</p>
      </div>
    </div>
  );
  return <div className="spinner" />;
}

// ── Confirm Delete Modal ──────────────────────────────────────────
export function ConfirmModal({ open, onClose, onConfirm, message = 'Are you sure you want to delete this item? This action cannot be undone.' }) {
  if (!open) return null;
  return (
    <div className="modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl p-6 max-w-sm w-full mx-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
            <i className="fa fa-exclamation-triangle text-red-600" />
          </div>
          <h3 className="font-semibold text-gray-800">Confirm Delete</h3>
        </div>
        <p className="text-sm text-gray-600 mb-6">{message}</p>
        <div className="flex gap-3 justify-end">
          <button type="button" className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border-0 cursor-pointer" onClick={onClose}>Cancel</button>
          <button type="button" className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold border-0 cursor-pointer" onClick={() => { onConfirm(); onClose(); }}>Delete</button>
        </div>
      </div>
    </div>
  );
}

// ── Data Table with search + pagination ──────────────────────────
export function DataTable({ columns, data, searchPlaceholder = 'Search...', actions, emptyMessage = 'No records found.' }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const filtered = data.filter(row =>
    columns.some(col => {
      if (!col.searchable) return false;
      const val = col.value ? col.value(row) : row[col.key];
      return String(val ?? '').toLowerCase().includes(search.toLowerCase());
    })
  );

  const totalPages = Math.ceil(filtered.length / pageSize);
  const paged = filtered.slice(page * pageSize, page * pageSize + pageSize);

  return (
    <div>
      {/* Search bar */}
      <div className="mb-4 flex gap-2 items-center justify-end">
        <div className="relative w-60">
          <i className="fa fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-600 text-sm" />
          <input
            className="kanchira-input pl-9 w-full border border-slate-300 rounded-lg py-1.5 pr-3 text-xs bg-white"
            placeholder={searchPlaceholder}
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(0); }}
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto w-full">
        <table className="kanchira-table w-full text-xs" style={{ width: '100%' }}>
          <thead>
            <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 text-[11px] uppercase">
              <th className="px-4 py-3 text-left font-semibold w-12">#</th>
              {columns.map(col => (
                <th key={col.key} className="px-4 py-3 text-left font-semibold">{col.label}</th>
              ))}
              {actions && <th className="px-4 py-3 text-left font-semibold">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr><td colSpan={columns.length + 2} className="text-center py-10 text-gray-400">{emptyMessage}</td></tr>
            ) : paged.map((row, i) => (
              <tr key={row._id || i}>
                <td className="px-4 py-3 text-sm text-gray-500">{page * pageSize + i + 1}</td>
                {columns.map(col => (
                  <td key={col.key} className="px-4 py-3 text-sm text-gray-700">
                    {col.render ? col.render(row) : col.value ? col.value(row) : row[col.key] ?? '—'}
                  </td>
                ))}
                {actions && (
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">{actions(row)}</div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between mt-4 text-sm text-gray-600">
        <span>Showing {page * pageSize + 1}–{Math.min((page + 1) * pageSize, filtered.length)} of {filtered.length}</span>
        <div className="flex gap-2">
          <button
            className="px-3 py-1 rounded border border-gray-200 hover:bg-gray-50 disabled:opacity-40"
            disabled={page === 0}
            onClick={() => setPage(p => p - 1)}
          >‹ Prev</button>
          {Array.from({ length: Math.min(totalPages, 5) }, (_, idx) => {
            const pg = totalPages <= 5 ? idx : Math.max(0, Math.min(page - 2, totalPages - 5)) + idx;
            return (
              <button
                key={pg}
                className={`px-3 py-1 rounded border ${pg === page ? 'text-white border-transparent' : 'border-gray-200 hover:bg-gray-50'}`}
                style={pg === page ? { backgroundColor: '#52378A' } : {}}
                onClick={() => setPage(pg)}
              >{pg + 1}</button>
            );
          })}
          <button
            className="px-3 py-1 rounded border border-gray-200 hover:bg-gray-50 disabled:opacity-40"
            disabled={page >= totalPages - 1}
            onClick={() => setPage(p => p + 1)}
          >Next ›</button>
        </div>
      </div>
    </div>
  );
}

// ── Page wrapper ──────────────────────────────────────────────────
export function PageHeader({ title, buttonLabel, onButtonClick, backPath, navigate }) {
  return (
    <div className="page-header flex flex-wrap items-center justify-between gap-3 mb-4">
      <div className="flex items-center gap-3">
        {backPath && (
          <button
            type="button"
            className="text-gray-500 hover:text-gray-700 cursor-pointer"
            onClick={() => {
              if (typeof window !== 'undefined' && window.history.length > 1) {
                navigate(-1);
              } else {
                navigate(backPath);
              }
            }}
          >
            <i className="fa fa-arrow-left" />
          </button>
        )}
        <h1 className="page-title">{title}</h1>
      </div>
      {buttonLabel && (
        <button
          type="button"
          className="sart-neon-pill-btn px-5 py-2 text-xs flex items-center gap-2 cursor-pointer ml-auto"
          onClick={onButtonClick}
        >
          <i className="fa fa-plus" /> {buttonLabel}
        </button>
      )}
    </div>
  );
}

// ── Form Card ─────────────────────────────────────────────────────
export function FormCard({ title, children, onSubmit, onCancel, submitLabel = 'Save', loading }) {
  return (
    <div className="kanchira-card max-w-5xl p-6 sm:p-8 bg-white">
      <h2 className="text-lg font-bold mb-6" style={{ color: '#2a1373' }}>{title}</h2>
      <form onSubmit={onSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">{children}</div>
        <div className="flex gap-3 justify-end mt-7 pt-5 border-t border-purple-100">
          {onCancel && (
            <button
              type="button"
              className="sart-neon-outline-pill px-5 py-2 text-xs font-bold cursor-pointer"
              onClick={onCancel}
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            className="sart-neon-pill-btn px-5 py-2 text-xs flex items-center gap-2 cursor-pointer"
            disabled={loading}
          >
            {loading && <Spinner />} {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

// ── Form Field ────────────────────────────────────────────────────
export function Field({ label, required, error, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
}

// ── Badge ─────────────────────────────────────────────────────────
export function Badge({ value, truthy = 'Active', falsy = 'Inactive' }) {
  const isTrue = value === true || value === 'true' || value === 1;
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${isTrue ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
      {isTrue ? truthy : falsy}
    </span>
  );
}

// ── Image Upload ──────────────────────────────────────────────────
export function ImageUpload({ label = 'Upload Image', preview, onChange, loading }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <div className="flex items-center gap-4">
        <label className="cursor-pointer flex items-center gap-2 border-2 border-dashed border-gray-300 rounded-lg px-4 py-3 hover:border-yellow-500 transition">
          {loading ? <Spinner /> : <i className="fa fa-upload text-gray-400" />}
          <span className="text-sm text-gray-500">{loading ? 'Uploading...' : 'Choose file'}</span>
          <input type="file" accept="image/*" className="hidden" onChange={onChange} disabled={loading} />
        </label>
        {preview && (
          <img
            src={preview}
            alt="preview"
            className="img-preview shrink-0"
            style={{
              width: '150px',
              height: '150px',
              objectFit: 'contain',
              borderRadius: '14px',
              border: '1.5px solid rgba(168, 85, 247, 0.45)',
              background: '#ffffff',
              padding: '4px',
            }}
          />
        )}
      </div>
    </div>
  );
}

// ── Discount Value Input (₹ prefix for Rupees / % suffix for Percentage) ──
export function DiscountValueInput({ discountType, value, onChange, required = false }) {
  const isPercentage = discountType === 'percentage';
  return (
    <div className="flex items-center w-full border border-gray-300 rounded-lg overflow-hidden bg-white focus-within:ring-2 focus-within:ring-yellow-500 focus-within:border-transparent transition">
      {!isPercentage && (
        <span className="px-3 py-2 text-sm font-semibold text-gray-600 bg-gray-50 border-r border-gray-200 select-none">
          ₹
        </span>
      )}
      <input
        type="number"
        min="0"
        max={isPercentage ? 100 : undefined}
        step="any"
        className="w-full px-3 py-2 text-sm focus:outline-none border-0 bg-transparent"
        placeholder={isPercentage ? '20' : '100'}
        value={value}
        onChange={onChange}
        required={required}
      />
      {isPercentage && (
        <span className="px-3 py-2 text-sm font-semibold text-gray-600 bg-gray-50 border-l border-gray-200 select-none">
          %
        </span>
      )}
    </div>
  );
}
