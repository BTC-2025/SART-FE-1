import { NextResponse } from 'next/server';

const BACKEND_BASE =
  process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const classCode = (searchParams.get('classCode') || 'SL').toUpperCase().trim();

  try {
    const res = await fetch(`${BACKEND_BASE}/api/trains/tatkal-status?classCode=${encodeURIComponent(classCode)}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000)
    });
    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data);
    }
  } catch {
    // Fallback to IST calculation if backend unreachable
  }

  const isAcClass = ['1A', '2A', '3A', '3E', 'CC', 'EC', 'EA'].includes(classCode);
  const openHourIST = isAcClass ? 10 : 11;
  const now = new Date();
  const istNow = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  const currentHour = istNow.getUTCHours();
  const currentMinute = istNow.getUTCMinutes();
  const isOpen = currentHour >= openHourIST;
  const opensAtLabel = isAcClass ? '10:00 AM IST' : '11:00 AM IST';

  return NextResponse.json({
    success: true,
    classCode,
    classGroup: isAcClass ? 'AC' : 'SL',
    openHourIST,
    opensAtLabel,
    currentISTTime: `${String(currentHour).padStart(2, '0')}:${String(currentMinute).padStart(2, '0')} IST`,
    isOpen,
    message: isOpen
      ? `Tatkal ${isAcClass ? 'AC' : 'Sleeper/Non-AC'} booking is OPEN (${opensAtLabel} onwards).`
      : `Tatkal ${isAcClass ? 'AC' : 'Sleeper/Non-AC'} booking opens at ${opensAtLabel}.`
  });
}
