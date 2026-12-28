import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/supabase/requireAdmin";

type CategoryInput = {
  slug: string;
  nameEn: string;
  nameKn: string;
  descriptionEn: string;
  descriptionKn: string;
  iconName: string;
  subcategories: string[];
  searchKeywords: string[];
  sortOrder: number;
  isActive: boolean;
};

function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseList(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((x) => String(x ?? "").trim()).filter(Boolean);
  }
  if (typeof raw === "string") {
    return raw
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
  }
  return [];
}

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json(
      { errorCode: guard.errorCode },
      { status: guard.status }
    );
  }

  const fullTry = await guard.supabase
    .from("categories")
    .select(
      "id, slug, name_en, name_kn, description_en, description_kn, icon_name, subcategories, search_keywords, sort_order, is_active, created_at, updated_at"
    )
    .order("sort_order", { ascending: true });

  if (fullTry.error?.code === "42703") {
    const baseTry = await guard.supabase
      .from("categories")
      .select(
        "id, slug, name_en, name_kn, description_en, description_kn, sort_order, is_active, created_at, updated_at"
      )
      .order("sort_order", { ascending: true });

    if (baseTry.error) {
      return NextResponse.json({ errorCode: "generic" }, { status: 500 });
    }
    return NextResponse.json({
      categories: baseTry.data ?? [],
      migrationRequired: true,
    });
  }

  if (fullTry.error) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }

  return NextResponse.json({ categories: fullTry.data ?? [] });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json(
      { errorCode: guard.errorCode },
      { status: guard.status }
    );
  }

  let body: Partial<CategoryInput>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ errorCode: "generic" }, { status: 400 });
  }

  const nameEn = String(body.nameEn ?? "").trim();
  const nameKn = String(body.nameKn ?? "").trim() || nameEn;
  const slug = normalizeSlug(String(body.slug || nameEn));
  const descriptionEn = String(body.descriptionEn ?? "").trim();
  const descriptionKn = String(body.descriptionKn ?? "").trim() || descriptionEn;
  const iconName = String(body.iconName ?? "wrench").trim() || "wrench";
  const subcategories = parseList(body.subcategories);
  const searchKeywords = parseList(body.searchKeywords);
  const sortOrder = Number.isFinite(Number(body.sortOrder))
    ? Number(body.sortOrder)
    : 50;
  const isActive = body.isActive ?? true;

  if (!slug || !/^[a-z0-9-]+$/.test(slug) || nameEn.length < 2) {
    return NextResponse.json({ errorCode: "validation" }, { status: 400 });
  }

  const fullInsert = await guard.supabase
    .from("categories")
    .insert({
      slug,
      name_en: nameEn,
      name_kn: nameKn,
      description_en: descriptionEn,
      description_kn: descriptionKn,
      icon_name: iconName,
      subcategories,
      search_keywords: searchKeywords,
      sort_order: sortOrder,
      is_active: isActive,
    })
    .select(
      "id, slug, name_en, name_kn, description_en, description_kn, icon_name, subcategories, search_keywords, sort_order, is_active, created_at, updated_at"
    )
    .single();

  if (fullInsert.error?.code === "42703") {
    const baseInsert = await guard.supabase
      .from("categories")
      .insert({
        slug,
        name_en: nameEn,
        name_kn: nameKn,
        description_en: descriptionEn,
        description_kn: descriptionKn,
        sort_order: sortOrder,
        is_active: isActive,
      })
      .select(
        "id, slug, name_en, name_kn, description_en, description_kn, sort_order, is_active, created_at, updated_at"
      )
      .single();

    if (baseInsert.error || !baseInsert.data) {
      return NextResponse.json({ errorCode: "generic" }, { status: 500 });
    }
    return NextResponse.json(
      { category: baseInsert.data, migrationRequired: true },
      { status: 201 }
    );
  }

  if (fullInsert.error || !fullInsert.data) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }

  return NextResponse.json({ category: fullInsert.data }, { status: 201 });
}
