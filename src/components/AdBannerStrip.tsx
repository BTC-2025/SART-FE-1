'use client';
import React, { useEffect, useState } from 'react';

interface AdItem {
  id: string;
  title: string;
  mediaType: 'IMAGE' | 'VIDEO';
  mediaUrl: string;
  targetPortal: string;
  slot: string;
  city: string;
  linkUrl?: string;
}

interface BrandLogo {
  id: string;
  name: string;
  logoUrl: string;
  tier: string;
}

export default function AdBannerStrip({ portal = 'USER_APP' }: { portal?: 'USER_APP' | 'BUSINESS_PORTAL' }) {
  const [ads, setAds] = useState<AdItem[]>([]);
  const [logos, setLogos] = useState<BrandLogo[]>([]);

  useEffect(() => {
    fetch(`/api/ads/active?portal=${encodeURIComponent(portal)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d?.success) {
          setAds(d.ads || []);
          setLogos(d.brandLogos || []);
        }
      })
      .catch(() => {});
  }, [portal]);

  if (ads.length === 0 && logos.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 py-3 space-y-3">
      {ads.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ads.map((ad) => (
            <div key={ad.id} className="rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm">
              {ad.mediaType === 'VIDEO' ? (
                <video src={ad.mediaUrl} controls muted className="w-full h-44 object-cover" />
              ) : (
                <img src={ad.mediaUrl} alt={ad.title} className="w-full h-44 object-cover" />
              )}
              <div className="px-3 py-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800">{ad.title}</span>
                <span className="text-[10px] uppercase font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                  Sponsored
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {logos.length > 0 && (
        <div className="flex items-center gap-4 overflow-x-auto py-2 px-3 bg-white border border-slate-200 rounded-xl">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
            Partners
          </span>
          {logos.map((logo) => (
            <div key={logo.id} className="flex items-center gap-2 shrink-0">
              <img src={logo.logoUrl} alt={logo.name} className="h-7 w-auto object-contain" />
              <span className="text-xs font-semibold text-slate-700">{logo.name}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
