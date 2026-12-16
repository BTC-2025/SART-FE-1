import React from 'react';
import { ShieldCheck } from 'lucide-react';

export default function Security({ twoFactor, setTwoFactor, profileForm, onNavigateTab, flashSaved }) {
  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <h2 className="text-2xl font-bold text-slate-900">Security &amp; sign-in</h2>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center gap-3">
        <span className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
          <ShieldCheck className="w-5 h-5" />
        </span>
        <div>
          <p className="text-sm font-semibold text-slate-900">Your account is protected</p>
          <p className="text-xs text-slate-500">No suspicious activity detected in the last 28 days.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
        <h3 className="text-sm font-bold text-slate-900">How you sign in</h3>
        <div className="flex items-center justify-between py-2 border-b border-slate-100">
          <div>
            <p className="text-sm font-medium text-slate-900">2-Step Verification</p>
            <p className="text-xs text-slate-500">Extra security for {profileForm.email}</p>
          </div>
          <button
            type="button"
            onClick={() => { setTwoFactor(!twoFactor); flashSaved('2-Step Verification updated'); }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
              twoFactor ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'
            }`}
          >
            {twoFactor ? 'On' : 'Off'}
          </button>
        </div>
        <div className="flex items-center justify-between py-2 border-b border-slate-100 text-xs">
          <span className="text-slate-600">Recovery phone</span>
          <span className="font-semibold text-slate-900">{profileForm.phone}</span>
        </div>
        <div className="flex items-center justify-between py-2 border-b border-slate-100 text-xs">
          <span className="text-slate-600">Recovery email</span>
          <span className="font-semibold text-slate-900">{profileForm.email}</span>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('password')}
          className="w-full flex items-center justify-between py-2 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
        >
          <span>Password</span>
          <span>Change password &gt;</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Your devices</h3>
            <p className="text-xs text-slate-500">Where you&apos;re signed in with {profileForm.email}</p>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-xs font-semibold text-slate-700">1 active</span>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
          <div>
            <p className="font-semibold text-slate-900">
              {typeof navigator !== 'undefined' && navigator.userAgent.includes('Windows') ? 'Windows Computer (Current Session)' : 'Current Browser Session'}
            </p>
            <p className="text-slate-500 mt-0.5">Signed in now • {new Date().toLocaleString()}</p>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold">This device</span>
        </div>
      </div>
    </div>
  );
}
