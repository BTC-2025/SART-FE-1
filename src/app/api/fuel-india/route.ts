import { NextRequest, NextResponse } from "next/server";

const FUEL_API_BASE = "https://fuelprice-api-india.herokuapp.com";

const FALLBACK_DATA: Record<
  string,
  Record<string, { petrol: string; diesel: string; cng?: string }>
> = {
  "Tamil Nadu": {
    Vellore: { petrol: "₹101.68", diesel: "₹93.31", cng: "₹84.50" },
    Chennai: { petrol: "₹100.75", diesel: "₹92.34", cng: "₹83.90" },
    Coimbatore: { petrol: "₹101.12", diesel: "₹92.71", cng: "₹84.20" },
    Madurai: { petrol: "₹101.45", diesel: "₹93.05" },
  },
  Maharashtra: {
    Mumbai: { petrol: "₹103.44", diesel: "₹89.97", cng: "₹75.00" },
    Pune: { petrol: "₹103.85", diesel: "₹90.38", cng: "₹86.00" },
    Nagpur: { petrol: "₹104.12", diesel: "₹90.65" },
  },
  Karnataka: {
    Bengaluru: { petrol: "₹102.86", diesel: "₹88.94", cng: "₹82.50" },
    Mysuru: { petrol: "₹102.40", diesel: "₹88.50" },
  },
  Delhi: {
    "New Delhi": { petrol: "₹94.72", diesel: "₹87.62", cng: "₹75.09" },
    "South Delhi": { petrol: "₹94.72", diesel: "₹87.62", cng: "₹75.09" },
  },
  Telangana: {
    Hyderabad: { petrol: "₹107.41", diesel: "₹95.65", cng: "₹91.00" },
    Warangal: { petrol: "₹107.10", diesel: "₹95.35" },
  },
  "Andhra Pradesh": {
    Tirupati: { petrol: "₹109.15", diesel: "₹97.02" },
    Vijayawada: { petrol: "₹108.95", diesel: "₹96.82" },
    Visakhapatnam: { petrol: "₹108.60", diesel: "₹96.48" },
  },
};

function handleFallback(cleanPath: string) {
  const parts = cleanPath.split("/").filter(Boolean).map(decodeURIComponent);

  if (parts[0] === "states") {
    return NextResponse.json({ states: Object.keys(FALLBACK_DATA), source: "fallback" });
  }

  if (parts.length === 2 && parts[1] === "districts") {
    const state = parts[0];
    const districts = FALLBACK_DATA[state] ? Object.keys(FALLBACK_DATA[state]) : [];
    return NextResponse.json({ state, districts, source: "fallback" });
  }

  if (parts[0] === "price" && parts.length === 2) {
    const state = parts[1];
    return NextResponse.json({
      state,
      prices: FALLBACK_DATA[state] || {},
      source: "fallback",
    });
  }

  if (parts[0] === "price" && parts.length === 3) {
    const [, state, district] = parts;
    const districtPrice = FALLBACK_DATA[state]?.[district] || null;
    return NextResponse.json({
      state,
      district,
      price: districtPrice,
      source: "fallback",
    });
  }

  return NextResponse.json({ error: "Unknown path" }, { status: 404 });
}

export async function GET(req: NextRequest) {
  const path = req.nextUrl.searchParams.get("path") || "/states";
  const cleanPath = path.startsWith("/") ? path : `/${path}`;

  try {
    const upstream = await fetch(`${FUEL_API_BASE}${cleanPath}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (upstream.ok) {
      const data = await upstream.json().catch(() => null);
      if (data) return NextResponse.json(data, { status: 200 });
    }
  } catch {
    // Heroku app is down/unreachable; serve fallback data
  }

  return handleFallback(cleanPath);
}
