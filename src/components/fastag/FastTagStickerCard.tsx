'use client';

import React, { useMemo, useRef } from 'react';
import { Download } from 'lucide-react';

export interface FastTagOrderView {
  id: string;
  fastagId: string;
  userId: string;
  userName: string;
  mobile: string;
  planName: string;
  fastagClass: string;
  tagColorName: string;
  tagColorHex: string;
  vehicleType: string;
  vehicleBrand: string;
  vehicleModel: string;
  rcNumber: string;
  plateNumber: string;
  bank: string;
  amountPaid: number;
  qrPayload: string;
  barcodeValue: string;
  status: string;
  createdAt: string;
  validUntil: string;
}

function UniqueQrSvg({ payload }: { payload: string }) {
  const size = 21;
  const cells = useMemo(() => {
    let hash = 2166136261;
    for (let i = 0; i < payload.length; i += 1) {
      hash ^= payload.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const grid: boolean[][] = [];
    for (let r = 0; r < size; r += 1) {
      const row: boolean[] = [];
      for (let c = 0; c < size; c += 1) {
        const inTL = r < 7 && c < 7;
        const inTR = r < 7 && c >= size - 7;
        const inBL = r >= size - 7 && c < 7;
        if (inTL || inTR || inBL) {
          const lr = r >= size - 7 ? r - (size - 7) : r;
          const lc = c >= size - 7 ? c - (size - 7) : c;
          row.push(lr === 0 || lr === 6 || lc === 0 || lc === 6 || (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4));
        } else {
          const bit = (hash ^ Math.imul(r * 37 + c * 19, 2654435761)) >>> 0;
          row.push(bit % 100 < 48);
        }
      }
      grid.push(row);
    }
    return grid;
  }, [payload]);

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-28 h-28 bg-white border border-slate-200 p-1">
      {cells.map((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c} y={r} width={0.96} height={0.96} fill="#0f172a" /> : null
        )
      )}
    </svg>
  );
}

function UniqueBarcodeSvg({ value }: { value: string }) {
  const bars = useMemo(() => {
    const out: { x: number; w: number }[] = [];
    let x = 2;
    for (let i = 0; i < value.length; i += 1) {
      const code = value.charCodeAt(i);
      const widths = [(code % 2) + 1, ((code >> 1) % 2) + 1, ((code >> 2) % 2) + 2];
      for (let j = 0; j < widths.length; j += 1) {
        if (j % 2 === 0) out.push({ x, w: widths[j] });
        x += widths[j] + 1.2;
      }
    }
    return { items: out, totalWidth: x + 2 };
  }, [value]);

  return (
    <svg viewBox={`0 0 ${bars.totalWidth} 38`} className="w-full h-11 bg-white">
      {bars.items.map((b, idx) => (
        <rect key={idx} x={b.x} y={2} width={b.w} height={34} fill="#0f172a" />
      ))}
    </svg>
  );
}

export default function FastTagStickerCard({ order }: { order: FastTagOrderView }) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  const handleDownload = async () => {
    if (!cardRef.current) return;
    try {
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(cardRef.current, { scale: 2, backgroundColor: '#ffffff' });
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `FASTag-${order.plateNumber || order.fastagId}.png`;
      a.click();
    } catch {
      /* ignore */
    }
  };

  const stripeColor = order.tagColorHex || '#2563EB';

  return (
    <div className="space-y-2.5">
      <div
        ref={cardRef}
        className="bg-white rounded-2xl border-2 shadow-md overflow-hidden"
        style={{ borderColor: stripeColor }}
      >
        {/* Top Tag-Colour Stripe */}
        <div className="h-2.5 w-full" style={{ backgroundColor: stripeColor }} />

        <div className="p-4 space-y-3">
          {/* Header Row: FASTag Logo + Class Number */}
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xl font-black tracking-tight italic">
                <span className="text-orange-500">FAS</span>
                <span className="text-emerald-600">Tag</span>
              </div>
              <div className="text-[10px] font-bold text-slate-500 -mt-1">Easy to Cruise</div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-black tracking-wider" style={{ color: stripeColor }}>
                {order.fastagClass}
              </div>
              <div className="text-[10px] font-bold uppercase text-slate-500">
                {order.tagColorName} Tag
              </div>
            </div>
          </div>

          {/* Main 3-Column Sticker Body */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            {/* Left: Unique UPI/Tag QR */}
            <div className="sm:col-span-4 flex flex-col items-center">
              <div className="text-[9px] font-extrabold text-slate-700 uppercase mb-1 text-center">
                SCAN UPI QR FOR EASY RECHARGE
              </div>
              <UniqueQrSvg payload={order.qrPayload} />
            </div>

            {/* Center: NETC + User & Vehicle Details */}
            <div className="sm:col-span-4 text-center space-y-1.5 border-y sm:border-y-0 sm:border-x border-slate-100 py-2 sm:px-2">
              <div className="text-lg font-black tracking-wider text-slate-700">
                NETC<span className="text-orange-500">▶</span>
              </div>
              <div className="text-[8px] font-bold uppercase text-slate-500 tracking-wide">
                NATIONAL ELECTRONIC TOLL COLLECTION
              </div>
              <div className="text-[11px] font-extrabold text-slate-900 pt-1">
                {order.userName} ({order.userId.slice(0, 10)})
              </div>
              <div className="text-[11px] font-bold text-[#2A1373]">
                {order.plateNumber} • {order.vehicleBrand} {order.vehicleModel}
              </div>
              <div className="text-[10px] font-semibold text-slate-500">
                RC: {order.rcNumber} • {order.vehicleType}
              </div>
            </div>

            {/* Right: Unique Barcode + FASTag ID */}
            <div className="sm:col-span-4 flex flex-col items-center">
              <div
                className="w-full border-2 rounded-lg p-1.5 bg-white text-center"
                style={{ borderColor: stripeColor }}
              >
                <UniqueBarcodeSvg value={order.barcodeValue} />
                <div className="text-[11px] font-mono font-extrabold text-slate-900 tracking-wider mt-0.5">
                  {order.fastagId}
                </div>
              </div>
              <div className="flex items-center gap-2 mt-2 text-[9px] font-extrabold text-slate-600">
                <span className="px-1.5 py-0.5 rounded bg-slate-100">NHAI</span>
                <span className="px-1.5 py-0.5 rounded bg-slate-100">IHMCL</span>
                <span className="px-1.5 py-0.5 rounded bg-slate-100">NPCI</span>
              </div>
            </div>
          </div>

          <div
            className="text-center text-[10px] font-semibold pt-1 border-t"
            style={{ color: stripeColor, borderColor: '#e2e8f0' }}
          >
            Please do not peel off the tag, as it would permanently damage the tag.
          </div>
        </div>

        {/* Bottom Tag-Colour Stripe */}
        <div className="h-2 w-full" style={{ backgroundColor: stripeColor }} />
      </div>

      <div className="flex items-center justify-between gap-2 px-1">
        <span className="text-[11px] text-slate-500 font-medium">
          {order.planName} • Paid ₹{order.amountPaid}
        </span>
        <button
          type="button"
          onClick={handleDownload}
          className="px-3.5 py-1.5 rounded-xl bg-[#2A1373] hover:bg-[#381d8f] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Download FASTag
        </button>
      </div>
    </div>
  );
}
