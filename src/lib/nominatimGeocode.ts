/** OpenStreetMap Nominatim — Philippines-focused address search & validation. */

export interface NominatimHit {
  displayName: string;
  lat: number;
  lng: number;
  city?: string;
}

function nominatimHeaders(): HeadersInit {
  return {
    Accept: 'application/json',
    'Accept-Language': 'en',
    'User-Agent': 'BayaniHire/1.0',
  };
}

export async function searchPhilippinesPlaces(query: string, limit = 8): Promise<NominatimHit[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  const params = new URLSearchParams({
    q: `${q}, Philippines`,
    format: 'json',
    limit: String(limit),
    countrycodes: 'ph',
    addressdetails: '1',
  });
  const url = `https://nominatim.openstreetmap.org/search?${params}`;
  const res = await fetch(url, { headers: nominatimHeaders() });
  if (!res.ok) return [];
  const data = (await res.json()) as Array<{
    display_name: string;
    lat: string;
    lon: string;
    address?: Record<string, string | undefined>;
  }>;
  return data.map((row) => {
    const addr = row.address ?? {};
    const city =
      addr.city ||
      addr.town ||
      addr.municipality ||
      addr.village ||
      addr.suburb ||
      addr.state ||
      undefined;
    return {
      displayName: row.display_name,
      lat: Number(row.lat),
      lng: Number(row.lon),
      city,
    };
  });
}

/** True when Nominatim returns at least one Philippines result for the query. */
export async function isRecognizedPhilippinesPlace(query: string): Promise<boolean> {
  const hits = await searchPhilippinesPlaces(query, 1);
  return hits.length > 0;
}

/** Reverse geocodes a latitude and longitude pair to find a display name in the Philippines. */
export async function reverseGeocodePhilippines(lat: number, lng: number): Promise<string> {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lng),
    format: 'json',
    addressdetails: '1',
  });
  const url = `https://nominatim.openstreetmap.org/reverse?${params}`;
  try {
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'Accept-Language': 'en',
        'User-Agent': 'BayaniHire/1.0',
      },
    });
    if (!res.ok) return 'Aking Lokasyon';
    const data = await res.json();
    if (data && data.display_name) {
      // Return a slightly cleaner/shorter version if possible, e.g. city or city, region
      const addr = data.address || {};
      const place = addr.city || addr.town || addr.municipality || addr.village || addr.suburb || addr.province || '';
      if (place) {
        return `${place}, PH`;
      }
      return data.display_name.split(',').slice(0, 2).join(',').trim();
    }
    return 'Aking Lokasyon';
  } catch (err) {
    console.error('Error reverse geocoding:', err);
    return 'Aking Lokasyon';
  }
}

