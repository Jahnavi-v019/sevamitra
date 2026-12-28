import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/supabase/requireAdmin";
import { isValidUuid } from "@/lib/validators/vendorAuth";

type RouteContext = {
  params: Promise<{ id: string }>;
};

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

export async function PUT(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ errorCode: "notFound" }, { status: 400 });
  }

  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json(
      { errorCode: guard.errorCode },
      { status: guard.status }
    );
  }

  let body: {
    nameEn?: string;
    nameKn?: string;
    descriptionEn?: string;
    descriptionKn?: string;
    iconName?: string;
    subcategories?: string[] | string;
    searchKeywords?: string[] | string;
    sortOrder?: number;
    isActive?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ errorCode: "generic" }, { status: 400 });
  }

  const nameEn = String(body.nameEn ?? "").trim();
  if (nameEn.length < 2) {
    return NextResponse.json({ errorCode: "validation" }, { status: 400 });
  }

  const nameKn = String(body.nameKn ?? "").trim() || nameEn;
  const descriptionEn = String(body.descriptionEn ?? "").trim();
  const descriptionKn = String(body.descriptionKn ?? "").trim() || descriptionEn;
  const iconName = String(body.iconName ?? "wrench").trim() || "wrench";
  const subcategories = parseList(body.subcategories);
  const searchKeywords = parseList(body.searchKeywords);
  const sortOrder = Number.isFinite(Number(body.sortOrder))
    ? Number(body.sortOrder)
    : 0;
  const isActive = body.isActive ?? true;

  const fullUpdate = await guard.supabase
    .from("categories")
    .update({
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
    .eq("id", id)
    .select(
      "id, slug, name_en, name_kn, description_en, description_kn, icon_name, subcategories, search_keywords, sort_order, is_active, created_at, updated_at"
    )
    .maybeSingle();

  if (fullUpdate.error?.code === "42703") {
    const baseUpdate = await guard.supabase
      .from("categories")
      .update({
        name_en: nameEn,
        name_kn: nameKn,
        description_en: descriptionEn,
        description_kn: descriptionKn,
        sort_order: sortOrder,
        is_active: isActive,
      })
      .eq("id", id)
      .select(
        "id, slug, name_en, name_kn, description_en, description_kn, sort_order, is_active, created_at, updated_at"
      )
      .maybeSingle();

    if (baseUpdate.error) {
      return NextResponse.json({ errorCode: "generic" }, { status: 500 });
    }
    if (!baseUpdate.data) {
      return NextResponse.json({ errorCode: "notFound" }, { status: 404 });
    }
    return NextResponse.json({
      category: baseUpdate.data,
      migrationRequired: true,
    });
  }

  if (fullUpdate.error) {
    return NextResponse.json({ errorCode: "generic" }, { status: 500 });
  }

  if (!fullUpdate.data) {
    return NextResponse.json({ errorCode: "notFound" }, { status: 404 });
  }

  return NextResponse.json({ category: fullUpdate.data });
}
