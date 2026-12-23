'use client';

import React, { useEffect, useState } from 'react';
import { TrainItem } from '../trainData';
import TrainLiveRouteMap, { RouteMapLive, RouteMapStop } from './TrainLiveRouteMap';

interface TrainRouteModalProps {
  train: TrainItem;
  onClose: () => void;
}

export default function TrainRouteModal({ train, onClose }: TrainRouteModalProps) {
  const [modalTab, setModalTab] = useState<'timeline' | 'map'>('timeline');
  const [mapStops, setMapStops] = useState<RouteMapStop[]>([]);
  const [mapLive, setMapLive] = useState<RouteMapLive | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/trains/${encodeURIComponent(train.number)}/route`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (d.success && Array.isArray(d.stops) && d.stops.length > 0) {
          setMapStops(d.stops);
          setMapLive(d.live || null);
        } else {
          // Fallback coordinate interpolation for corridor trains not yet in master JSON
          const fallbackStops: RouteMapStop[] = train.stops.map((s, idx) => ({
            stopOrder: idx + 1,
            stationCode: s.code,
            stationName: s.station,
            stateCode: 'IN',
            arrivalTime: s.arr,
            departureTime: s.dep,
            haltMinutes: parseInt(s.halt, 10) || 2,
            distanceKm: parseInt(s.distance, 10) || idx * 65,
            lat: 13.0827 - idx * 0.28,
            lng: 80.2707 - idx * 0.45,
          }));
          setMapStops(fallbackStops);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [train]);

  const serviceDays = (train.runningDays || 'M T W T F S S').split(' ');

  // Compute total distance or fallback
  const totalDistance = train.distance || '2684 kms';
  const totalStops = train.stops.length;
  const classesList = Array.from(new Set(train.classes.map(c => c.code))).join(', ') || '2A, 3A, 1A, 3E, SL';

  return (
    <div className="tb-route-modal-backdrop" onClick={onClose}>
      <div className="tb-route-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Top Header */}
        <div className="tb-route-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <h2 className="tb-route-modal-title">
              {train.number} {train.name.toUpperCase()}
            </h2>
            <div style={{ display: 'inline-flex', background: '#f1f5f9', padding: '3px', borderRadius: '8px', gap: '4px' }}>
              <button
                type="button"
                onClick={() => setModalTab('timeline')}
                style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: 700,
                  border: 'none',
                  cursor: 'pointer',
                  background: modalTab === 'timeline' ? '#2A1373' : 'transparent',
                  color: modalTab === 'timeline' ? '#ffffff' : '#475569',
                }}
              >
                Route Timeline
              </button>
              <button
                type="button"
                onClick={() => setModalTab('map')}
                style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: 700,
                  border: 'none',
                  cursor: 'pointer',
                  background: modalTab === 'map' ? '#2A1373' : 'transparent',
                  color: modalTab === 'map' ? '#ffffff' : '#475569',
                }}
              >
                Live Map &amp; Directions
              </button>
            </div>
          </div>
          <button className="tb-route-modal-close" onClick={onClose} aria-label="Close modal">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        {modalTab === 'map' ? (
          <div style={{ padding: '16px', overflowY: 'auto' }}>
            <TrainLiveRouteMap
              trainNumber={train.number}
              trainName={train.name}
              stops={mapStops}
              initialLive={mapLive}
            />
          </div>
        ) : (
        <div className="tb-route-modal-body">
          {/* Left: Interactive Timeline */}
          <div className="tb-route-timeline-container">
            {/* Date pill above timeline */}
            <div className="tb-route-date-pill-wrapper">
              <span className="tb-route-date-pill">Sat, 14 Nov</span>
            </div>

            <div className="tb-route-timeline">
              {train.stops.map((stop, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === train.stops.length - 1;

                return (
                  <div key={idx} className="tb-route-stop-row">
                    {/* Vertical line and node */}
                    <div className="tb-route-track">
                      <div className={`tb-route-node ${isFirst ? 'start' : isLast ? 'end' : ''}`}></div>
                      {!isLast && <div className="tb-route-line"></div>}
                    </div>

                    {/* Stop Details Card */}
                    <div className="tb-route-stop-card">
                      <div className="tb-route-stop-top">
                        <div className="tb-route-station-meta">
                          <span className="tb-route-station-code">{stop.code}</span>
                          <span className="tb-route-station-name">{stop.station.toUpperCase()}</span>
                        </div>
                        <div className="tb-route-halt-info">
                          {isFirst ? (
                            <span className="tb-route-tag-pill">Train source • 0 km</span>
                          ) : isLast ? (
                            <span className="tb-route-tag-pill">Last station • {stop.distance || totalDistance}</span>
                          ) : (
                            <span className="tb-route-tag-pill">
                              {stop.halt.includes('halt') ? stop.halt : `${stop.halt} halt`} • {stop.distance || `${(idx + 1) * 35} km`}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="tb-route-times-grid">
                        <div className="tb-route-time-col">
                          <span className="tb-route-label">Arrival</span>
                          <span className="tb-route-time-val">{stop.arr === '--' ? '—' : stop.arr}</span>
                        </div>
                        <div className="tb-route-time-col">
                          <span className="tb-route-label">Departure</span>
                          <span className="tb-route-time-val dep">{stop.dep === '--' ? '—' : stop.dep}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Train Details Grid */}
          <div className="tb-route-details-sidebar">
            <h3 className="tb-route-sidebar-title">Train details</h3>

            {/* Service days */}
            <div className="tb-route-detail-box">
              <span className="tb-route-box-label">Service days</span>
              <div className="tb-service-days-row">
                {serviceDays.map((d, i) => (
                  <span key={i} className="tb-service-day active">{d}</span>
                ))}
              </div>
            </div>

            {/* Train type */}
            <div className="tb-route-detail-box">
              <span className="tb-route-box-label">Train type</span>
              <span className="tb-route-box-val">{train.trainType || 'SUF'}</span>
            </div>

            {/* Classes available */}
            <div className="tb-route-detail-box">
              <span className="tb-route-box-label">Classes available</span>
              <span className="tb-route-box-val">{classesList}</span>
            </div>

            {/* Travel time */}
            <div className="tb-route-detail-box">
              <span className="tb-route-box-label">Travel time</span>
              <span className="tb-route-box-val">{train.duration}</span>
            </div>

            {/* Distance */}
            <div className="tb-route-detail-box">
              <span className="tb-route-box-label">Distance</span>
              <span className="tb-route-box-val">{train.distance || totalDistance}</span>
            </div>

            {/* Total stops */}
            <div className="tb-route-detail-box">
              <span className="tb-route-box-label">Total stops</span>
              <span className="tb-route-box-val">{totalStops}</span>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}

