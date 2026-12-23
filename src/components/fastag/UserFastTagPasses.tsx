'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { getAuthHeaders, getCurrentUserId } from '@/lib/currentUser';
import FastTagStickerCard, { FastTagOrderView } from './FastTagStickerCard';

export default function UserFastTagPasses() {
  const [tags, setTags] = useState<FastTagOrderView[]>([]);
  const userId = getCurrentUserId();

  useEffect(() => {
    if (!userId || userId === 'guest-user') return;
    fetch(`/api/fastag/orders?userId=${encodeURIComponent(userId)}`, {
      headers: {
        ...getAuthHeaders(),
        'x-user-id': userId,
      },
      cache: 'no-store',
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.orders)) setTags(d.orders);
      })
      .catch(() => {});
  }, [userId]);

  if (tags.length === 0) return null;

  return (
    <section className="max-w-5xl mx-auto px-4 mt-6">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#2A1373]">
              My FASTag Passes &amp; Tags ({tags.length})
            </h2>
            <p className="text-xs text-slate-500">
              Your issued NHAI / TollGate FASTags linked to your User ID.
            </p>
          </div>
          <Link
            href="/FastTag"
            className="px-3 py-1.5 rounded-xl bg-indigo-50 text-[#2A1373] text-xs font-bold hover:bg-indigo-100"
          >
            Manage / Buy FASTag
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {tags.map((tag) => (
            <FastTagStickerCard key={tag.id} order={tag} />
          ))}
        </div>
      </div>
    </section>
  );
}
