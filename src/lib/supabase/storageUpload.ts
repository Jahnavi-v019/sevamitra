import { createClient } from "@/lib/supabase/client";
import { resolveVendorPhotoUrl } from "@/lib/utils/storageUrl";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const ALLOWED_PROOF_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "application/pdf",
]);

const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // 2 MB (matches vendor-photos bucket limit)
const MAX_PROOF_BYTES = 3 * 1024 * 1024; // 3 MB (matches vendor-verification bucket limit)

export function inferMimeType(file: File, allowPdf: boolean): string {
  if (file.type) {
    if (file.type === "image/jpg") return "image/jpeg";
    return file.type.toLowerCase();
  }
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  if (allowPdf && ext === "pdf") return "application/pdf";
  return "";
}

function getFileExtension(file: File, resolvedMime: string): string {
  const fromName = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (/^[a-z0-9]{2,4}$/.test(fromName)) return fromName;
  if (resolvedMime === "image/png") return "png";
  if (resolvedMime === "image/webp") return "webp";
  if (resolvedMime === "application/pdf") return "pdf";
  return "jpg";
}

export async function uploadVendorImage(params: {
  userId: string;
  folder: "shop" | "products" | "services";
  file: File;
}): Promise<{ ok: true; path: string; publicUrl: string } | { ok: false; errorKey: "uploadTooLarge" | "invalidFileType" | "generic" }> {
  const { userId, folder, file } = params;
  const mime = inferMimeType(file, false);

  if (!ALLOWED_IMAGE_TYPES.has(mime)) {
    return { ok: false, errorKey: "invalidFileType" };
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return { ok: false, errorKey: "uploadTooLarge" };
  }

  const ext = getFileExtension(file, mime);
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const objectPath = `${userId}/${folder}/${uniqueName}`;

  const supabase = createClient();
  const { error } = await supabase.storage
    .from("vendor-photos")
    .upload(objectPath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: mime,
    });

  if (error) {
    return { ok: false, errorKey: "generic" };
  }

  return {
    ok: true,
    path: objectPath,
    publicUrl: resolveVendorPhotoUrl(objectPath) ?? objectPath,
  };
}

export async function uploadVerificationProof(params: {
  userId: string;
  file: File;
}): Promise<{ ok: true; path: string } | { ok: false; errorKey: "uploadTooLarge" | "invalidFileType" | "generic" }> {
  const { userId, file } = params;
  const mime = inferMimeType(file, true);

  if (!ALLOWED_PROOF_TYPES.has(mime)) {
    return { ok: false, errorKey: "invalidFileType" };
  }
  if (file.size > MAX_PROOF_BYTES) {
    return { ok: false, errorKey: "uploadTooLarge" };
  }

  const ext = getFileExtension(file, mime);
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const objectPath = `${userId}/proof/${uniqueName}`;

  const supabase = createClient();
  const { error } = await supabase.storage
    .from("vendor-verification")
    .upload(objectPath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: mime,
    });

  if (error) {
    return { ok: false, errorKey: "generic" };
  }

  return { ok: true, path: objectPath };
}
