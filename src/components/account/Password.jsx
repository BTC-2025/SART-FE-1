import React from 'react';

export default function Password({ flashSaved }) {
  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
      <h2 className="text-lg font-bold text-slate-900">Password &amp; Keys</h2>
      <div className="space-y-3">
        <input type="password" placeholder="Current password" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
        <input type="password" placeholder="New password" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
        <button type="button" onClick={() => flashSaved('Password updated!')} className="px-5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer">
          Update Password
        </button>
      </div>
    </div>
  );
}
