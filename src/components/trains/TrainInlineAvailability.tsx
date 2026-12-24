'use client';

import React, { useState } from 'react';
import { TrainItem, TrainClassOption } from '../trainData';

interface TrainInlineAvailabilityProps {
  train: TrainItem;
  selectedClass: TrainClassOption;
  allClasses: TrainClassOption[];
  dateOfJourney: string;
  onSelectBooking: (train: TrainItem, cls: TrainClassOption, date: string) => void;
  onClose?: () => void;
}

export default function TrainInlineAvailability({
  train,
  selectedClass,
  allClasses,
  dateOfJourney,
  onSelectBooking,
  onClose
}: TrainInlineAvailabilityProps) {
  const [activeQuota, setActiveQuota] = useState<'General' | 'Tatkal' | 'Senior Citizen' | 'Ladies'>(selectedClass.isTatkal ? 'Tatkal' : 'General');

  // Only the date the user picked, and only if this quota has tickets on it.
  const quotaClass =
    activeQuota === 'General' || activeQuota === 'Tatkal'
      ? allClasses.find(
          (c) => c.code === selectedClass.code && Boolean(c.isTatkal) === (activeQuota === 'Tatkal') && c.statusType === 'available'
        )
      : undefined;

  return (
    <div className="tb-inline-avail-container">
      {/* Top Quota Navigation Tabs (General, Tatkal, Senior Citizen, Ladies) */}
      <div className="tb-inline-quota-nav">
        {(['General', 'Tatkal', 'Senior Citizen', 'Ladies'] as const).map(q => {
          const isActive = activeQuota === q;
          return (
            <button
              key={q}
              type="button"
              className={`tb-inline-quota-btn ${isActive ? 'active' : ''} ${q === 'Senior Citizen' || q === 'Ladies' ? 'quota-green-style' : ''}`}
              onClick={() => setActiveQuota(q)}
            >
              {q}
            </button>
          );
        })}
      </div>

      <div className="tb-inline-dates-list">
        {quotaClass ? (
          <div className="tb-inline-date-row">
            <div className="tb-inline-date-left">
              <span className="tb-inline-date-str">{dateOfJourney}</span>
            </div>
            <div className="tb-inline-status-mid">
              <span className="tb-inline-status-text status-avail">{quotaClass.status}</span>
              <span className="tb-inline-subtext">Available</span>
            </div>
            <div className="tb-inline-action-right">
              <button type="button" className="tb-inline-book-btn" onClick={() => onSelectBooking(train, quotaClass, dateOfJourney)}>
                <span className="tb-inline-book-title">Book</span>
                <span className="tb-inline-book-fare">₹{quotaClass.fare}</span>
              </button>
            </div>
          </div>
        ) : (
          <div style={{ padding: '16px', fontSize: '13px', color: '#64748b', fontWeight: 600 }}>
            No {activeQuota} tickets available on {dateOfJourney}.
          </div>
        )}
      </div>

      {activeQuota === 'Senior Citizen' && (
        <div
          style={{
            marginTop: '12px',
            padding: '12px 14px',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            fontSize: '12px',
            color: '#1e293b',
            lineHeight: 1.5
          }}
        >
          <div style={{ fontWeight: 700, fontSize: '13px', marginBottom: '8px', color: '#0f172a' }}>
            Indian Railways Booking &amp; Ticket Codes Guide
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
            <div>
              <div style={{ fontWeight: 700, color: '#0369a1', marginBottom: '4px' }}>Ticket Status Codes</div>
              <ul style={{ margin: 0, paddingLeft: '16px' }}>
                <li><strong>CNF</strong>: Confirmed (a seat or berth is allotted).</li>
                <li><strong>RAC</strong>: Reservation Against Cancellation (shared berth allotted; can upgrade to CNF).</li>
                <li><strong>WL</strong>: Waiting List (no seat allotted yet).</li>
                <li><strong>GNWL</strong>: General Waiting List (highest confirmation priority).</li>
                <li><strong>RLWL</strong>: Remote Location Waiting List (for intermediate stations).</li>
                <li><strong>PQWL</strong>: Pooled Quota Waiting List (shared by several small stations).</li>
                <li><strong>TQWL</strong>: Tatkal Quota Waiting List (for emergency/last-minute bookings).</li>
                <li><strong>RSWL</strong>: Roadside Station Waiting List.</li>
                <li><strong>CAN</strong>: Cancelled ticket.</li>
                <li><strong>NOSB</strong>: No Seat Berth (children under 12 paying half fare without a separate berth).</li>
              </ul>
            </div>
            <div>
              <div style={{ fontWeight: 700, color: '#0369a1', marginBottom: '4px' }}>Coach &amp; Class Codes</div>
              <ul style={{ margin: 0, paddingLeft: '16px', marginBottom: '8px' }}>
                <li><strong>1A / 2A / 3A</strong>: First AC, Second AC, and Third AC.</li>
                <li><strong>3E</strong>: Third AC Economy.</li>
                <li><strong>EC / CC</strong>: Executive Chair Car and AC Chair Car.</li>
                <li><strong>SL</strong>: Sleeper Class.</li>
                <li><strong>2S</strong>: Second Sitting.</li>
              </ul>
              <div style={{ fontWeight: 700, color: '#0369a1', marginBottom: '4px' }}>Berth &amp; Preference Codes</div>
              <ul style={{ margin: 0, paddingLeft: '16px' }}>
                <li><strong>LB / MB / UB</strong>: Lower Berth, Middle Berth, Upper Berth.</li>
                <li><strong>SL / SU</strong>: Side Lower, Side Upper.</li>
                <li><strong>WS</strong>: Window Seat.</li>
                <li><strong>NC</strong>: No Choice (no berth preference selected during booking).</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

