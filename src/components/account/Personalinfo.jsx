import React from 'react';
import { UserSquare2, Share2, ShieldCheck, Home, KeyRound } from 'lucide-react';

export default function Personalinfo({ profileForm, setProfileForm, initial, onNavigateTab, flashSaved }) {
  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Personal info</h2>
        <p className="text-sm text-slate-600 mt-1">
          Basic info, like your name and photo, that you use on SART services.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 hover:bg-slate-50">
          <div className="flex items-center gap-4">
            <span className="w-9 h-9 rounded-full bg-purple-600 text-white flex items-center justify-center flex-shrink-0">
              <UserSquare2 className="w-4 h-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900">Profile picture</p>
              <p className="text-xs text-slate-500">A photo helps personalize your account</p>
            </div>
          </div>
          <div className="w-10 h-10 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center text-sm">
            {initial}
          </div>
        </div>

        <div className="flex items-center justify-between px-5 py-4 hover:bg-slate-50">
          <div className="flex items-center gap-4 flex-1">
            <span className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center flex-shrink-0">
              <UserSquare2 className="w-4 h-4" />
            </span>
            <div className="flex-1 max-w-md">
              <p className="text-xs font-medium text-slate-500">Name</p>
              <input
                className="w-full text-sm font-semibold text-slate-900 bg-transparent border-b border-transparent focus:border-indigo-500 focus:outline-none py-0.5"
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              />
            </div>
          </div>
          <span className="text-slate-400 text-sm">&gt;</span>
        </div>

        <div className="flex items-center justify-between px-5 py-4 hover:bg-slate-50">
          <div className="flex items-center gap-4 flex-1">
            <span className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center flex-shrink-0">
              <Share2 className="w-4 h-4" />
            </span>
            <div className="flex-1 max-w-md">
              <p className="text-xs font-medium text-slate-500">Email</p>
              <input
                className="w-full text-sm font-semibold text-slate-900 bg-transparent border-b border-transparent focus:border-indigo-500 focus:outline-none py-0.5"
                value={profileForm.email}
                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
              />
            </div>
          </div>
          <span className="text-slate-400 text-sm">&gt;</span>
        </div>

        <div className="flex items-center justify-between px-5 py-4 hover:bg-slate-50">
          <div className="flex items-center gap-4 flex-1">
            <span className="w-9 h-9 rounded-full bg-orange-500 text-white flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <div className="flex-1 max-w-md">
              <p className="text-xs font-medium text-slate-500">Phone</p>
              <input
                className="w-full text-sm font-semibold text-slate-900 bg-transparent border-b border-transparent focus:border-indigo-500 focus:outline-none py-0.5"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              />
            </div>
          </div>
          <span className="text-slate-400 text-sm">&gt;</span>
        </div>

        <div className="flex items-center justify-between px-5 py-4 hover:bg-slate-50">
          <div className="flex items-center gap-4">
            <span className="w-9 h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center flex-shrink-0">
              <Home className="w-4 h-4" />
            </span>
            <div>
              <p className="text-xs font-medium text-slate-500">Account Type</p>
              <p className="text-sm font-semibold text-slate-900">{profileForm.accountType}</p>
            </div>
          </div>
          <span className="text-slate-400 text-sm">&gt;</span>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('password')}
          className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50 text-left cursor-pointer"
        >
          <div className="flex items-center gap-4">
            <span className="w-9 h-9 rounded-full bg-indigo-700 text-white flex items-center justify-center flex-shrink-0">
              <KeyRound className="w-4 h-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900">Password</p>
              <p className="text-xs text-slate-500">Manage your account password</p>
            </div>
          </div>
          <span className="text-slate-400 text-sm">&gt;</span>
        </button>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => flashSaved('Personal info saved!')}
          className="px-5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer hover:bg-indigo-700"
        >
          Save Changes
        </button>
      </div>
    </div>
  );
}
