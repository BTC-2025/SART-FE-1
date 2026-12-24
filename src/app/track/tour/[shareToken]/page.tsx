'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function GuardianTourTrackPage() {
  const params = useParams<{ shareToken: string }>();
  const shareToken = Array.isArray(params?.shareToken) ? params.shareToken[0] : params?.shareToken || '';
  const [tour, setTour] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!shareToken) return;
    fetch(`/api/tours/track/${encodeURIComponent(shareToken)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.success && d.data) setTour(d.data);
      })
      .finally(() => setLoading(false));
  }, [shareToken]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f8fafc' }}>
      <Navbar />
      <main style={{ flex: 1, maxWidth: '900px', width: '100%', margin: '24px auto', padding: '0 16px' }}>
        {loading ? (
          <div style={{ background: '#fff', borderRadius: '16px', padding: '40px', textAlign: 'center', color: '#64748b' }}>
            Loading live tour timeline...
          </div>
        ) : !tour ? (
          <div style={{ background: '#fff', borderRadius: '16px', padding: '40px', textAlign: 'center', color: '#64748b' }}>
            Tour tracking link not found or expired.
          </div>
        ) : (
          <div style={{ background: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', padding: '22px 24px', boxShadow: '0 4px 16px rgba(15,23,42,0.06)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', paddingBottom: '16px', borderBottom: '1px solid #f1f5f9', marginBottom: '18px' }}>
              <div>
                <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 700 }}>
                  Tour ID: <strong style={{ color: '#2a1373' }}>{tour.tourBookingId}</strong> • Scheduled Trip ({tour.startDate} → {tour.endDate})
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '4px' }}>
                  <h1 style={{ margin: 0, fontSize: '21px', fontWeight: 800, color: '#0f172a' }}>
                    {tour.tourTitle}
                  </h1>
                  <span style={{ fontSize: '11px', fontWeight: 800, padding: '3px 10px', borderRadius: '9999px', background: '#dcfce7', color: '#166534' }}>
                    {tour.overallStatus}
                  </span>
                </div>
                <div style={{ fontSize: '12.5px', color: '#64748b', marginTop: '4px' }}>
                  {tour.planWindow === '1_MONTH' ? '1 Month Tour Plan (30 Days)' : '1 Week Tour Plan (7 Days)'} • {(tour.legs || []).length} Legs
                </div>
              </div>
              {typeof tour.totalFare === 'number' && (
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '18px', fontWeight: 900, color: '#0f172a' }}>
                    Total Paid: ₹{Number(tour.totalFare).toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>All-in-One Single Payment</div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {(tour.legs || []).map((leg: any, idx: number, arr: any[]) => {
                const isVisit = leg.mode === 'VISIT_STOP';
                const iconClass =
                  leg.mode === 'TRAIN' ? 'fa-train' :
                  leg.mode === 'BIKE' ? 'fa-motorcycle' :
                  leg.mode === 'AUTO' ? 'fa-taxi' :
                  leg.mode === 'CAR' ? 'fa-car' :
                  leg.mode === 'BUS' ? 'fa-bus' :
                  leg.mode === 'METRO' ? 'fa-train-subway' :
                  leg.mode === 'FLIGHT' ? 'fa-plane' :
                  leg.mode === 'SHIP' ? 'fa-ship' : 'fa-location-dot';
                return (
                  <div key={leg.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', position: 'relative' }}>
                    {idx < arr.length - 1 && (
                      <div style={{ position: 'absolute', left: '24px', top: '52px', bottom: '-16px', width: '2px', background: '#e2e8f0' }} />
                    )}
                    <div
                      style={{
                        width: '48px',
                        height: '52px',
                        borderRadius: '10px',
                        border: isVisit ? '1px solid #fed7aa' : '1px solid #cbd5e1',
                        background: isVisit ? '#fff7ed' : '#f8fafc',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        color: isVisit ? '#c2410c' : '#2a1373',
                        gap: '2px',
                      }}
                    >
                      <i className={`fa-solid ${iconClass}`} style={{ fontSize: '15px' }} />
                      <span style={{ fontSize: '9px', fontWeight: 700, textAlign: 'center', lineHeight: 1.1 }}>
                        {isVisit ? 'Stop' : leg.mode}
                      </span>
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 600 }}>
                        {isVisit ? 'Stop — VISIT / SIGHTSEEING STOP' : `Leg ${leg.legOrder} — ${leg.mode}`} ({leg.startTime} - {leg.reachTime}) • Day {leg.dayNumber || 1}
                      </div>
                      <div style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>
                        {leg.fromName} → {leg.toName}
                      </div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                        Start: {leg.startTime} • Reach: {leg.reachTime}
                        {leg.bookingRef ? ` • Reference: ${leg.bookingRef}` : ''}
                      </div>
                    </div>

                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '4px 10px',
                        borderRadius: '9999px',
                        border: '1px solid #86efac',
                        background: '#ecfdf5',
                        color: '#15803d',
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}
                    >
                      {leg.bookingStatus}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
