import { NextRequest, NextResponse } from 'next/server';

const TAMIL_NADU_DISTRICTS: Record<string, { petrol: string; diesel: string; cng?: string }> = {
  Ariyalur: { petrol: '₹101.85', diesel: '₹93.48', cng: '₹84.70' },
  Chengalpattu: { petrol: '₹100.92', diesel: '₹92.51', cng: '₹84.00' },
  Chennai: { petrol: '₹100.75', diesel: '₹92.34', cng: '₹83.90' },
  Coimbatore: { petrol: '₹101.12', diesel: '₹92.71', cng: '₹84.20' },
  Cuddalore: { petrol: '₹101.64', diesel: '₹93.26', cng: '₹84.50' },
  Dharmapuri: { petrol: '₹101.78', diesel: '₹93.40', cng: '₹84.60' },
  Dindigul: { petrol: '₹101.56', diesel: '₹93.18', cng: '₹84.45' },
  Erode: { petrol: '₹101.34', diesel: '₹92.95', cng: '₹84.30' },
  Kallakurichi: { petrol: '₹101.82', diesel: '₹93.44', cng: '₹84.65' },
  Kanchipuram: { petrol: '₹100.98', diesel: '₹92.58', cng: '₹84.05' },
  Kanniyakumari: { petrol: '₹102.25', diesel: '₹93.86', cng: '₹85.10' },
  Karur: { petrol: '₹101.48', diesel: '₹93.10', cng: '₹84.40' },
  Krishnagiri: { petrol: '₹101.72', diesel: '₹93.35', cng: '₹84.55' },
  Madurai: { petrol: '₹101.45', diesel: '₹93.05', cng: '₹84.35' },
  Mayiladuthurai: { petrol: '₹101.70', diesel: '₹93.32', cng: '₹84.55' },
  Nagapattinam: { petrol: '₹101.76', diesel: '₹93.38', cng: '₹84.60' },
  Namakkal: { petrol: '₹101.42', diesel: '₹93.04', cng: '₹84.35' },
  Nilgiris: { petrol: '₹102.18', diesel: '₹93.79', cng: '₹85.00' },
  Perambalur: { petrol: '₹101.66', diesel: '₹93.28', cng: '₹84.50' },
  Pudukkottai: { petrol: '₹101.62', diesel: '₹93.24', cng: '₹84.48' },
  Ramanathapuram: { petrol: '₹102.05', diesel: '₹93.66', cng: '₹84.90' },
  Ranipet: { petrol: '₹101.52', diesel: '₹93.14', cng: '₹84.42' },
  Salem: { petrol: '₹101.38', diesel: '₹93.00', cng: '₹84.32' },
  Sivaganga: { petrol: '₹101.88', diesel: '₹93.50', cng: '₹84.72' },
  Tenkasi: { petrol: '₹102.10', diesel: '₹93.71', cng: '₹84.95' },
  Thanjavur: { petrol: '₹101.54', diesel: '₹93.16', cng: '₹84.44' },
  Theni: { petrol: '₹101.92', diesel: '₹93.54', cng: '₹84.78' },
  Thoothukudi: { petrol: '₹101.96', diesel: '₹93.58', cng: '₹84.82' },
  Tiruchirappalli: { petrol: '₹101.32', diesel: '₹92.94', cng: '₹84.28' },
  Tirunelveli: { petrol: '₹102.02', diesel: '₹93.63', cng: '₹84.88' },
  Tirupathur: { petrol: '₹101.74', diesel: '₹93.36', cng: '₹84.58' },
  Tiruppur: { petrol: '₹101.24', diesel: '₹92.85', cng: '₹84.24' },
  Tiruvallur: { petrol: '₹100.89', diesel: '₹92.48', cng: '₹83.98' },
  Tiruvannamalai: { petrol: '₹101.79', diesel: '₹93.41', cng: '₹84.62' },
  Tiruvarur: { petrol: '₹101.68', diesel: '₹93.30', cng: '₹84.52' },
  Vellore: { petrol: '₹101.68', diesel: '₹93.31', cng: '₹84.50' },
  Viluppuram: { petrol: '₹101.60', diesel: '₹93.22', cng: '₹84.46' },
  Virudhunagar: { petrol: '₹101.84', diesel: '₹93.46', cng: '₹84.68' },
};

export async function GET(req: NextRequest) {
  const path = req.nextUrl.searchParams.get('path') || '/states';
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const parts = cleanPath.split('/').filter(Boolean).map(decodeURIComponent);

  if (parts[0] === 'states') {
    return NextResponse.json({ states: ['Tamil Nadu'], source: 'tamil-nadu-local' });
  }

  if (parts.length === 2 && parts[1] === 'districts') {
    const state = parts[0];
    const districts = state.toLowerCase() === 'tamil nadu' ? Object.keys(TAMIL_NADU_DISTRICTS) : [];
    return NextResponse.json({ state, districts, source: 'tamil-nadu-local' });
  }

  if (parts[0] === 'price' && parts.length === 2) {
    const state = parts[1];
    return NextResponse.json({
      state,
      prices: state.toLowerCase() === 'tamil nadu' ? TAMIL_NADU_DISTRICTS : {},
      source: 'tamil-nadu-local',
    });
  }

  if (parts[0] === 'price' && parts.length === 3) {
    const [, state, district] = parts;
    const districtPrice =
      state.toLowerCase() === 'tamil nadu' ? TAMIL_NADU_DISTRICTS[district] || null : null;
    return NextResponse.json({
      state,
      district,
      price: districtPrice,
      source: 'tamil-nadu-local',
    });
  }

  return NextResponse.json({ error: 'Unknown path' }, { status: 404 });
}
