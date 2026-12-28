import { NextResponse, type NextRequest } from "next/server";

type ReverseGeocodeResult = {
  resolved: boolean;
  area: string | null;
  city: string | null;
  displayLabel: string | null;
};

function cleanLocalityPart(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Never echo back numeric coordinate-like strings as a readable place name
  if (/^-?\d{1,3}\.\d+/.test(trimmed)) return null;
  return trimmed;
}

function buildDisplayLabel(area: string | null, city: string | null): string | null {
  if (area && city) {
    if (area.toLowerCase() === city.toLowerCase()) {
      return area;
    }
    return `${area}, ${city}`;
  }
  return area || city || null;
}

async function queryNominatim(lat: number, lng: number): Promise<ReverseGeocodeResult | null> {
  try {
    const url = new URL("https://nominatim.openstreetmap.org/reverse");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("lat", String(lat));
    url.searchParams.set("lon", String(lng));
    url.searchParams.set("zoom", "16");
    url.searchParams.set("addressdetails", "1");

    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent": "SevaMitra/1.0 (neighbourhood-service-directory)",
        "Accept-Language": "en",
      },
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });

    if (!res.ok) return null;
    const data = (await res.json()) as {
      address?: Record<string, string>;
    };
    const addr = data?.address;
    if (!addr) return null;

    const area =
      cleanLocalityPart(addr.suburb) ||
      cleanLocalityPart(addr.neighbourhood) ||
      cleanLocalityPart(addr.quarter) ||
      cleanLocalityPart(addr.residential) ||
      cleanLocalityPart(addr.city_district) ||
      cleanLocalityPart(addr.town) ||
      cleanLocalityPart(addr.village);

    const rawCity =
      cleanLocalityPart(addr.city) ||
      cleanLocalityPart(addr.town) ||
      cleanLocalityPart(addr.village) ||
      cleanLocalityPart(addr.state_district) ||
      cleanLocalityPart(addr.county);

    const city = rawCity ? rawCity.replace(/\s+District$/i, "").trim() : null;
    const displayLabel = buildDisplayLabel(area, city);

    if (!displayLabel) return null;
    return { resolved: true, area, city, displayLabel };
  } catch {
    return null;
  }
}

async function queryBigDataCloud(lat: number, lng: number): Promise<ReverseGeocodeResult | null> {
  try {
    const url = new URL("https://api.bigdatacloud.net/data/reverse-geocode-client");
    url.searchParams.set("latitude", String(lat));
    url.searchParams.set("longitude", String(lng));
    url.searchParams.set("localityLanguage", "en");

    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });

    if (!res.ok) return null;
    const data = (await res.json()) as {
      locality?: string;
      city?: string;
    };

    const area = cleanLocalityPart(data?.locality);
    const city = cleanLocalityPart(data?.city);
    const displayLabel = buildDisplayLabel(area, city);

    if (!displayLabel) return null;
    return { resolved: true, area, city, displayLabel };
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const latRaw = request.nextUrl.searchParams.get("lat");
  const lngRaw = request.nextUrl.searchParams.get("lng");

  const lat = Number(latRaw);
  const lng = Number(lngRaw);

  if (
    latRaw === null ||
    lngRaw === null ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return NextResponse.json({ errorCode: "invalidCoordinates" }, { status: 400 });
  }

  const primary = await queryNominatim(lat, lng);
  if (primary?.resolved) {
    return NextResponse.json(primary);
  }

  const fallback = await queryBigDataCloud(lat, lng);
  if (fallback?.resolved) {
    return NextResponse.json(fallback);
  }

  return NextResponse.json({
    resolved: false,
    area: null,
    city: null,
    displayLabel: null,
  } satisfies ReverseGeocodeResult);
}
