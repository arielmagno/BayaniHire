/**
 * Client-side Philippine-biased place search (Photon / OSM). No API key required.
 */

export interface PlaceSuggestion {
  label: string;
  lat: number;
  lng: number;
}

/** Approximate bounding box — Philippines mainland + major islands */
const PH_BBOX = '116.0,5.5,127.5,21.5';

interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: {
    name?: string;
    street?: string;
    city?: string;
    locality?: string;
    county?: string;
    state?: string;
    country?: string;
    countrycode?: string;
    type?: string;
  };
}

interface PhotonReverseResponse {
  features?: PhotonFeature[];
}

function buildLabel(props: PhotonFeature['properties']): string {
  const chunks: string[] = [];
  const main = props.name || props.locality || props.city;
  if (main) chunks.push(main);
  if (props.city && props.city !== main) chunks.push(props.city);
  if (props.county || props.state) chunks.push(props.county || props.state || '');
  chunks.push('Philippines');
  return chunks.filter(Boolean).join(', ');
}

export async function searchPhilippinePlaces(query: string): Promise<PlaceSuggestion[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=10&lang=en&bbox=${PH_BBOX}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return [];

    const data = (await res.json()) as { features?: PhotonFeature[] };
    const features = data.features ?? [];

    const out: PlaceSuggestion[] = [];
    for (const f of features) {
      if (!f.geometry?.coordinates?.length) continue;
      const [lng, lat] = f.geometry.coordinates;
      const cc = (f.properties.countrycode || '').toLowerCase();
      if (cc && cc !== 'ph') continue;

      out.push({
        label: buildLabel(f.properties),
        lat,
        lng,
      });
    }

    const seen = new Set<string>();
    return out.filter((s) => {
      const k = `${s.lat.toFixed(4)},${s.lng.toFixed(4)},${s.label}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  } catch {
    return [];
  }
}

/**
 * Reverse-geocode coordinates to a human-readable label (Photon/Komoot — free, no key).
 */
export async function reverseGeocodePhilippines(lat: number, lng: number): Promise<string | null> {
  const photonUrl = `https://photon.komoot.io/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&lang=en`;
  try {
    const res = await fetch(photonUrl);
    if (res.ok) {
      const data = (await res.json()) as PhotonReverseResponse;
      const f = data.features?.[0];
      if (f?.properties) {
        const cc = (f.properties.countrycode || '').toLowerCase();
        if (!cc || cc === 'ph') {
          const label = buildLabel(f.properties);
          if (label) return label;
        }
      }
    }
  } catch {
    /* fall through */
  }

  const nomUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
    String(lat),
  )}&lon=${encodeURIComponent(String(lng))}&accept-language=en`;
  try {
    const res = await fetch(nomUrl, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'BayaniHire/1.0 (+https://github.com/bayanihire)',
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { display_name?: string; address?: Record<string, string> };
    if (typeof data.display_name === 'string' && data.display_name.trim()) {
      return data.display_name.trim();
    }
    return null;
  } catch {
    return null;
  }
}
