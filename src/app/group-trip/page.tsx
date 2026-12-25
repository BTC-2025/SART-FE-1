'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Users } from 'lucide-react';
import GroupTripsTab from '@/components/tabs/GroupTripsTab';
import { getCurrentUserId } from '@/lib/currentUser';
import type { Booking } from '@/data/mockBookings';

export default function GroupTripPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState('guest');
  const [userName, setUserName] = useState('Traveler');
  const [userBookings, setUserBookings] = useState<Booking[]>([]);

  useEffect(() => {
    const uid = getCurrentUserId() || 'guest';
    setUserId(uid);
    try {
      const rawSession = localStorage.getItem('sart_user_session');
      if (rawSession) {
        const parsed = JSON.parse(rawSession);
        const u = parsed?.user || parsed;
        const resolvedName =
          u?.name ||
          u?.fullName ||
          u?.username ||
          (typeof u?.email === 'string' && u.email.includes('@') ? u.email.split('@')[0] : '') ||
          'Traveler';
        setUserName(String(resolvedName));
      }
      const rawGlobal = localStorage.getItem(`sart_global_bookings_${uid}`);
      if (rawGlobal) {
        const list = JSON.parse(rawGlobal);
        if (Array.isArray(list)) setUserBookings(list);
      }
    } catch {}
    setReady(true);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl px-5 py-4 shadow-xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.push('/booking')}
              className="w-9 h-9 rounded-full border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
              title="Back to Bookings"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-lg font-extrabold text-[#2A1373] flex items-center gap-2">
                <Users className="w-5 h-5 text-[#FF5201]" />
                <span>Group Trip Planner</span>
              </h1>
              <p className="text-xs text-slate-500">
                Plan shared trips with 2+ travelers, link bookings or add expenses, and settle balances automatically.
              </p>
            </div>
          </div>
        </div>

        {/* Group Trip Content */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-xs">
          {ready ? (
            <GroupTripsTab
              userId={userId}
              userName={userName}
              userBookings={userBookings}
            />
          ) : (
            <div className="py-8 text-center text-xs text-slate-500">Loading group trip...</div>
          )}
        </div>
      </div>
    </div>
  );
}
