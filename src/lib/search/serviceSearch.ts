import type { PublicVendorCard } from "@/lib/supabase/publicVendors";
import { getCanonicalCategoryBySlug } from "@/lib/constants/serviceTaxonomy";

const PROBLEM_SYNONYMS: [RegExp, string[]][] = [
  [/\bmix(er|i|ie|y)?\b/i, ["mixer", "grinder", "home-appliance-repair", "appliance"]],
  [/\bgrinder\b/i, ["grinder", "mixer", "home-appliance-repair"]],
  [/\b(fridge|refrigerator|freezer)\b/i, ["refrigerator", "fridge", "home-appliance-repair"]],
  [/\b(washing machine|washer)\b/i, ["washing machine", "home-appliance-repair"]],
  [/\b(tv|television)\b/i, ["television", "tv", "home-appliance-repair"]],
  [/\b(geyser|water heater)\b/i, ["water heater", "geyser", "home-appliance-repair"]],
  [/\b(ro|purifier|water filter)\b/i, ["water purifier", "home-appliance-repair"]],
  [/\b(gas stove|stove|burner|induction)\b/i, ["gas stove", "induction", "home-appliance-repair"]],
  [/\b(puncture|puncher|pancher|flat ty?re)\b/i, ["puncture", "tyre", "bicycle-repair", "bike", "car"]],
  [/\b(car wash|wash car|bike wash|washing)\b/i, ["car washing", "bike washing", "bicycle-repair"]],
  [/\b(bike|scooter|two wheeler|cycle|bicycle)\b/i, ["bike", "bicycle", "bicycle-repair", "servicing", "puncture"]],
  [/\b(slipper|chappal|sandal|shoe|footwear|heel|sole)\b/i, ["slipper", "sandal", "shoe", "cobbler", "sole"]],
  [/\b(bag|zip|zipper|school bag|backpack|belt)\b/i, ["bag", "zip", "cobbler", "tailor"]],
  [/\b(duplicate key|key|keys|lock|padlock)\b/i, ["key duplication", "lock", "other"]],
  [/\b(tap|faucet|pipe|leak|leaking|sink|drain|blockage|tank|motor)\b/i, ["tap", "pipe", "leakage", "plumber", "plumbing"]],
  [/\b(switch|socket|wiring|wire|bulb|light|inverter|fuse|mcb)\b/i, ["switch", "wiring", "light", "electrician"]],
  [/\b(blouse|saree|pant|dress|alter|stitch|tailor|uniform)\b/i, ["tailor", "stitching", "blouse", "alterations"]],
  [/\b(chair|table|door|cupboard|wardrobe|bed|wood|furniture)\b/i, ["carpenter", "furniture", "door", "chair"]],
  [/\b(clean|cleaning|sofa|mattress|pest|cockroach)\b/i, ["cleaning", "cleaning-services", "pest control"]],
  [/\b(decor|pottery|bamboo|lamp|flower|festival|handicraft)\b/i, ["decor", "handicraft", "home-decor-handicrafts"]],
  [/\b(iron|ironing|laundry|dry clean|dhobi|istree)\b/i, ["ironing", "laundry", "laundry-ironing"]],
  [/\b(mobile|phone|screen|display|charging|electronics)\b/i, ["mobile", "screen", "mobile-electronics"]],
  [/\b(print|xerox|photocopy|lamination|stationery|document)\b/i, ["printing", "photocopying", "printing-stationery"]],
  [/\b(garden|plant|plants|potting|nursery|trimming)\b/i, ["gardening", "plant", "gardening-plant-care"]],
  [/\b(watch|spectacle|glasses|umbrella|toy)\b/i, ["watch", "spectacle", "umbrella", "other"]],
  [/\b(fruit|fruits|vegetable|vegetables|sabzi|greens|banana|coconut|onion|tomato)\b/i, ["fruits", "vegetables", "fruits-vegetables", "fresh produce"]],
  [/\b(tea|chai|coffee|tiffin|idli|dosa|chaat|snacks|juice|sugarcane)\b/i, ["tea", "snacks", "street-food-beverages", "tiffin"]],
  [/\b(flower|flowers|garland|jasmine|mallige|puja|pooja|incense)\b/i, ["flower", "garland", "flowers-puja", "puja"]],
  [/\b(bangles|saree|utensils|kitchenware|garments)\b/i, ["garments", "bangles", "street-garments-goods"]],
];

export function expandSearchTokens(rawQuery: string): string[] {
  const clean = rawQuery.trim().toLowerCase();
  if (!clean) return [];

  const stopWords = new Set([
    "i",
    "need",
    "want",
    "looking",
    "for",
    "a",
    "an",
    "the",
    "my",
    "is",
    "not",
    "working",
    "broken",
    "near",
    "me",
    "nearby",
    "in",
    "service",
    "repair",
    "shop",
    "vendor",
    "help",
  ]);

  const tokens = new Set<string>();
  tokens.add(clean);

  for (const word of clean.split(/\s+/)) {
    const trimmedWord = word.replace(/[^a-z0-9\u0C80-\u0CFF-]/gi, "");
    if (trimmedWord.length >= 2 && !stopWords.has(trimmedWord)) {
      tokens.add(trimmedWord);
    }
  }

  for (const [pattern, expansions] of PROBLEM_SYNONYMS) {
    if (pattern.test(clean)) {
      for (const exp of expansions) {
        tokens.add(exp.toLowerCase());
      }
    }
  }

  return Array.from(tokens);
}

export function vendorMatchesSearch(
  vendor: PublicVendorCard,
  rawQuery: string
): boolean {
  const tokens = expandSearchTokens(rawQuery);
  if (tokens.length === 0) return true;

  const categoryTextParts: string[] = [];
  for (const cat of vendor.categories ?? (vendor.category ? [vendor.category] : [])) {
    categoryTextParts.push(
      cat.slug,
      cat.name_en,
      cat.name_kn,
      cat.description_en,
      cat.description_kn,
      ...(cat.subcategories ?? []),
      ...(cat.search_keywords ?? [])
    );
    const canonical = getCanonicalCategoryBySlug(cat.slug);
    if (canonical) {
      categoryTextParts.push(
        ...canonical.subcategories_en,
        ...canonical.subcategories_kn,
        ...canonical.search_keywords
      );
    }
  }

  const serviceParts = (vendor.services ?? []).flatMap((s) => [
    s.title_en,
    s.title_kn,
    s.description,
  ]);

  const productParts = (vendor.products ?? []).flatMap((p) => [
    p.title_en,
    p.title_kn,
    p.description,
  ]);

  const haystack = [
    vendor.business_name,
    vendor.owner_name,
    vendor.locality,
    vendor.address,
    vendor.city,
    vendor.bio_en,
    vendor.bio_kn,
    ...categoryTextParts,
    ...serviceParts,
    ...productParts,
  ]
    .join(" ")
    .toLowerCase();

  return tokens.some((tok) => haystack.includes(tok));
}

export function isValidGoogleMapsUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    return (
      host === "maps.google.com" ||
      host === "www.google.com" ||
      host === "google.com" ||
      host === "maps.app.goo.gl" ||
      host === "goo.gl"
    );
  } catch {
    return false;
  }
}

export function extractCoordinatesFromMapsUrl(rawUrl: string): {
  latitude: number | null;
  longitude: number | null;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { latitude: null, longitude: null };

  const patterns = [
    /@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/,
    /[?&](?:q|ll|center)=(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/,
    /!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/,
  ];

  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match) {
      const lat = Number(match[1]);
      const lng = Number(match[2]);
      if (
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        lat >= -90 &&
        lat <= 90 &&
        lng >= -180 &&
        lng <= 180
      ) {
        return { latitude: lat, longitude: lng };
      }
    }
  }

  return { latitude: null, longitude: null };
}

export function calculateDistanceKm(
  lat1: number | null | undefined,
  lon1: number | null | undefined,
  lat2: number | null | undefined,
  lon2: number | null | undefined
): number | null {
  if (
    typeof lat1 !== "number" ||
    typeof lon1 !== "number" ||
    typeof lat2 !== "number" ||
    typeof lon2 !== "number" ||
    !Number.isFinite(lat1) ||
    !Number.isFinite(lon1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lon2)
  ) {
    return null;
  }

  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}
