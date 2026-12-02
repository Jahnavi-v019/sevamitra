import { isValidUuid } from "./vendorAuth";

export type AdminVerifyDecision = "approved" | "rejected";

export type AdminVerifyInput = {
  vendorId: string;
  decision: AdminVerifyDecision;
  adminNote: string;
  rejectionReason: string;
};

export type AdminVerifyErrorKey =
  | "invalidVendorId"
  | "invalidDecision"
  | "rejectionReasonRequired"
  | "noteTooLong";

export function validateAdminVerifyInput(
  raw: Partial<AdminVerifyInput>
): {
  valid: boolean;
  sanitized?: AdminVerifyInput;
  errorKey?: AdminVerifyErrorKey;
} {
  const vendorId = String(raw.vendorId ?? "").trim();
  if (!isValidUuid(vendorId)) {
    return { valid: false, errorKey: "invalidVendorId" };
  }

  if (raw.decision !== "approved" && raw.decision !== "rejected") {
    return { valid: false, errorKey: "invalidDecision" };
  }

  const adminNote = String(raw.adminNote ?? "").trim();
  const rejectionReason = String(raw.rejectionReason ?? "").trim();

  if (adminNote.length > 500 || rejectionReason.length > 500) {
    return { valid: false, errorKey: "noteTooLong" };
  }

  if (raw.decision === "rejected" && rejectionReason.length < 3) {
    return { valid: false, errorKey: "rejectionReasonRequired" };
  }

  return {
    valid: true,
    sanitized: {
      vendorId,
      decision: raw.decision,
      adminNote,
      rejectionReason: raw.decision === "rejected" ? rejectionReason : "",
    },
  };
}
