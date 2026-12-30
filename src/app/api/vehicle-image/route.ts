import { NextResponse } from 'next/server';

const imageCache = new Map<string, { url: string; ts: number }>();
const inFlightRequests = new Map<string, Promise<string>>();
const CACHE_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

// Concurrency limiter to avoid Wikimedia API 429 burst rejections
let activeFetches = 0;
const MAX_CONCURRENT = 4;
const waitQueue: Array<() => void> = [];

async function withConcurrencyLimit<T>(fn: () => Promise<T>): Promise<T> {
  if (activeFetches >= MAX_CONCURRENT) {
    await new Promise<void>((resolve) => waitQueue.push(resolve));
  }
  activeFetches++;
  try {
    return await fn();
  } finally {
    activeFetches--;
    const next = waitQueue.shift();
    if (next) next();
  }
}

const LANDSCAPE_CAR_POOL = [
  'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=640&h=400&q=80',
  'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=640&h=400&q=80',
  'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=640&h=400&q=80',
  'https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?auto=format&fit=crop&w=640&h=400&q=80',
  'https://images.unsplash.com/photo-1590362891988-f7780470208b?auto=format&fit=crop&w=640&h=400&q=80',
  'https://images.unsplash.com/photo-1617469767053-d3b523a0b982?auto=format&fit=crop&w=640&h=400&q=80',
  'https://images.unsplash.com/photo-1541348263662-e0c866659c88?auto=format&fit=crop&w=640&h=400&q=80',
  'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=640&h=400&q=80',
  'https://images.unsplash.com/photo-1619682817481-e994891cd1f5?auto=format&fit=crop&w=640&h=400&q=80',
  'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=640&h=400&q=80',
  'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=640&h=400&q=80',
  'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=640&h=400&q=80'
];

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getCategoryFallbackUrl(type: string, seedStr: string): string {
  const t = type.toLowerCase();
  if (t.includes('bike') || t.includes('scooter') || t.includes('moto')) {
    const bikes = [
      'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=640&h=400&q=80',
      'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=640&h=400&q=80',
      'https://images.unsplash.com/photo-1609630875171-b1321377ee65?auto=format&fit=crop&w=640&h=400&q=80',
      'https://images.unsplash.com/photo-1591637333184-19aa84b3e01f?auto=format&fit=crop&w=640&h=400&q=80'
    ];
    return bikes[hashSeed(seedStr) % bikes.length];
  }
  if (t.includes('truck') || t.includes('lorry')) {
    return 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=640&h=400&q=80';
  }
  if (t.includes('bus')) {
    return 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=640&h=400&q=80';
  }
  if (t.includes('tractor') || t.includes('jcb')) {
    return 'https://images.unsplash.com/photo-1592805144716-feeccccef5ac?auto=format&fit=crop&w=640&h=400&q=80';
  }
  if (t.includes('auto') || t.includes('3-wheeler')) {
    const autos = [
      '/images/auto-bajaj-re.jpg',
      '/images/auto-piaggio-ape.jpg',
      '/images/auto-mahindra-alfa.jpg'
    ];
    return autos[hashSeed(seedStr) % autos.length];
  }
  return LANDSCAPE_CAR_POOL[hashSeed(seedStr) % LANDSCAPE_CAR_POOL.length];
}

function cleanQueryTerm(val: string): string {
  return val
    .replace(/\(Used Market\)/gi, '')
    .replace(/\(Morris Garages\)/gi, '')
    .replace(/\(Hero\)/gi, '')
    .replace(/\(OSM\)/gi, '')
    .replace(/\(TAFE\)/gi, '')
    .replace(/\(Earthmovers\)/gi, '')
    .replace(/\(Farmtrac \/ Powertrac\)/gi, '')
    .replace(/\(Electric\)/gi, '')
    .replace(/\(formerly.*?\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isRealPhotoUrl(url?: string): boolean {
  if (!url) return false;
  const lower = url.toLowerCase();
  if (
    lower.endsWith('.svg') ||
    lower.includes('.svg/') ||
    lower.includes('flag_') ||
    lower.includes('logo') ||
    lower.includes('emblem') ||
    lower.includes('wordmark')
  ) {
    return false;
  }
  return (
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.png') ||
    lower.endsWith('.webp') ||
    lower.includes('.jpg?') ||
    lower.includes('.png?')
  );
}

async function resolveFromWikipedia(query: string): Promise<string | null> {
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=4&prop=pageimages&piprop=thumbnail&pithumbsize=640&format=json&origin=*`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'SART-Mobility-App/1.0 (https://sart-fe-1.vercel.app)' },
      signal: AbortSignal.timeout(6000)
    });
    if (!res.ok) return null;
    const data = await res.json();
    const pages = data?.query?.pages ? (Object.values(data.query.pages) as any[]) : [];
    pages.sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
    for (const p of pages) {
      const src = p?.thumbnail?.source;
      if (isRealPhotoUrl(src)) {
        return src;
      }
    }
  } catch {
    // ignore timeout
  }
  return null;
}

async function resolveFromCommons(query: string): Promise<string | null> {
  try {
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(query)}&gsrlimit=5&prop=imageinfo&iiprop=url|mime&iiurlwidth=640&format=json&origin=*`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'SART-Mobility-App/1.0 (https://sart-fe-1.vercel.app)' },
      signal: AbortSignal.timeout(6000)
    });
    if (!res.ok) return null;
    const data = await res.json();
    const pages = data?.query?.pages ? (Object.values(data.query.pages) as any[]) : [];
    pages.sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
    for (const p of pages) {
      const info = p?.imageinfo?.[0];
      const thumb = info?.thumburl || info?.url;
      const mime = String(info?.mime || '').toLowerCase();
      if (mime.startsWith('image/') && mime !== 'image/svg+xml' && isRealPhotoUrl(thumb)) {
        return thumb;
      }
    }
  } catch {
    // ignore timeout
  }
  return null;
}

async function resolveVehicleImage(
  brand: string,
  model: string,
  vehicleType: string,
  cacheKey: string
): Promise<string> {
  const searchQuery = model ? `${brand} ${model}` : brand;
  let resolvedUrl: string | null = null;

  if (searchQuery) {
    resolvedUrl = await withConcurrencyLimit(async () => {
      const wikiHit = await resolveFromWikipedia(searchQuery);
      if (wikiHit) return wikiHit;
      const commonsHit = await resolveFromCommons(searchQuery);
      if (commonsHit) return commonsHit;
      if (brand) {
        const typeSuffix = vehicleType === 'All' ? 'vehicle' : vehicleType;
        const brandWiki = await resolveFromWikipedia(`${brand} ${typeSuffix}`);
        if (brandWiki) return brandWiki;
        const brandCommons = await resolveFromCommons(`${brand} ${typeSuffix}`);
        if (brandCommons) return brandCommons;
      }
      return null;
    });
  }

  const finalUrl = resolvedUrl || getCategoryFallbackUrl(vehicleType, cacheKey);
  imageCache.set(cacheKey, { url: finalUrl, ts: Date.now() });
  return finalUrl;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawBrand = searchParams.get('brand') || '';
  const rawModel = searchParams.get('model') || '';
  const vehicleType = searchParams.get('type') || 'Car';

  const brand = cleanQueryTerm(rawBrand);
  const model = cleanQueryTerm(rawModel);
  const cacheKey = `${brand.toLowerCase()}|${model.toLowerCase()}|${vehicleType.toLowerCase()}`;

  // Serve real local uploaded Auto Rickshaw images immediately for 3-Wheelers/Auto
  const typeLower = vehicleType.toLowerCase();
  if (typeLower.includes('auto') || typeLower.includes('3-wheeler')) {
    const localAutoPath = getCategoryFallbackUrl(vehicleType, cacheKey);
    return NextResponse.redirect(new URL(localAutoPath, request.url), {
      status: 307,
      headers: { 'Cache-Control': 'public, max-age=86400' }
    });
  }

  const cached = imageCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    const targetUrl = cached.url.startsWith('/') ? new URL(cached.url, request.url) : cached.url;
    return NextResponse.redirect(targetUrl, {
      status: 307,
      headers: { 'Cache-Control': 'public, max-age=86400' }
    });
  }

  let promise = inFlightRequests.get(cacheKey);
  if (!promise) {
    promise = resolveVehicleImage(brand, model, vehicleType, cacheKey).finally(() => {
      inFlightRequests.delete(cacheKey);
    });
    inFlightRequests.set(cacheKey, promise);
  }

  const finalUrl = await promise;
  const resolvedTarget = finalUrl.startsWith('/') ? new URL(finalUrl, request.url) : finalUrl;
  return NextResponse.redirect(resolvedTarget, {
    status: 307,
    headers: { 'Cache-Control': 'public, max-age=86400' }
  });
}
