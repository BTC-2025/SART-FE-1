import { NextResponse } from 'next/server';

/**
 * Server-side proxy for the Business vehicle catalog (SART-FE-2-Bussines).
 *
 *   GET /api/business-catalog?resource=products
 *     -> GET {BUSINESS_API}/vehicles-catalog/products        (all business new-vehicle products)
 *   GET /api/business-catalog?resource=categories
 *     -> GET {BUSINESS_API}/vehicles-catalog/categories      (vehicle type & brand)
 *   GET /api/business-catalog?resource=subcategories
 *     -> GET {BUSINESS_API}/vehicles-catalog/subcategories   (models)
 *
 * BUSINESS_API defaults to http://localhost:5000/api/business
 */
const BUSINESS_API =
  process.env.BUSINESS_API_URL || 'http://localhost:5000/api/business';

const RESOURCES = new Set(['products', 'categories', 'subcategories']);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const resource = searchParams.get('resource') || 'products';

  if (!RESOURCES.has(resource)) {
    return NextResponse.json(
      { success: false, message: `Unknown business catalog resource "${resource}"` },
      { status: 400 }
    );
  }

  const targetUrl = `${BUSINESS_API}/vehicles-catalog/${resource}`;

  try {
    const res = await fetch(targetUrl, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { success: false, message: `Business API ${resource} returned status ${res.status}` },
        { status: res.status }
      );
    }

    return NextResponse.json(await res.json(), {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (err: any) {
    console.error(`[Next.js API /api/business-catalog] ${resource} proxy error:`, err?.message);
    return NextResponse.json(
      { success: false, message: 'Business vehicle catalog service is currently unreachable.' },
      { status: 503 }
    );
  }
}
