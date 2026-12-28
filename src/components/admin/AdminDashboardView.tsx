"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, MapPin, Search, ShieldCheck, Trash2, X } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import type {
  AdminManagedUserItem,
  AdminVendorCounts,
  AdminVendorListItem,
} from "@/lib/supabase/adminData";
import type { CategoryOption } from "@/lib/supabase/categories";
import { createClient } from "@/lib/supabase/client";
import { resolveVendorPhotoUrl } from "@/lib/utils/storageUrl";
import type { VendorType, VendorVerificationStatus } from "@/types/database";
import { AdminCategoriesManager } from "./AdminCategoriesManager";
import { AdminUsersManager } from "./AdminUsersManager";

type FilterTab = "all" | VendorVerificationStatus;

interface AdminDashboardViewProps {
  adminUser: {
    id: string;
    email: string;
    full_name: string;
  };
  initialVendors: AdminVendorListItem[];
  initialUsers: AdminManagedUserItem[];
  categories: CategoryOption[];
  initialMigrationRequired: boolean;
}

function formatShortDate(iso: string, locale: "en" | "kn"): string {
  try {
    return new Intl.DateTimeFormat(locale === "kn" ? "kn-IN" : "en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function AdminDashboardView({
  adminUser,
  initialVendors,
  initialUsers,
  categories,
  initialMigrationRequired,
}: AdminDashboardViewProps) {
  const router = useRouter();
  const { locale, t } = useTranslation();

  const [workspaceTab, setWorkspaceTab] = useState<
    "vendors" | "users" | "categories"
  >("vendors");
  const [vendors, setVendors] = useState<AdminVendorListItem[]>(initialVendors);
  const [migrationRequired, setMigrationRequired] = useState(
    initialMigrationRequired
  );
  const [activeTab, setActiveTab] = useState<FilterTab>("pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | VendorType>("all");

  const [selectedVendorId, setSelectedVendorId] = useState<string | null>(null);
  const [adminNote, setAdminNote] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [globalStatusMessage, setGlobalStatusMessage] = useState<string | null>(
    null
  );
  const [submittingDecision, setSubmittingDecision] = useState<
    "approved" | "rejected" | "deleted" | null
  >(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const dialogRef = useRef<HTMLDialogElement>(null);

  const counts = useMemo<AdminVendorCounts>(() => {
    return vendors.reduce<AdminVendorCounts>(
      (acc, v) => {
        acc.total += 1;
        if (v.verification_status === "pending") acc.pending += 1;
        else if (v.verification_status === "approved") acc.approved += 1;
        else if (v.verification_status === "rejected") acc.rejected += 1;
        return acc;
      },
      { total: 0, pending: 0, approved: 0, rejected: 0 }
    );
  }, [vendors]);

  const filteredVendors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vendors.filter((v) => {
      if (activeTab !== "all" && v.verification_status !== activeTab) {
        return false;
      }
      if (typeFilter !== "all" && v.vendor_type !== typeFilter) {
        return false;
      }
      if (categoryFilter && v.category_id !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        v.business_name.toLowerCase().includes(q) ||
        v.owner_name.toLowerCase().includes(q) ||
        v.locality.toLowerCase().includes(q) ||
        v.phone.includes(q) ||
        v.user_email.toLowerCase().includes(q)
      );
    });
  }, [vendors, activeTab, typeFilter, categoryFilter, searchQuery]);

  const selectedVendor = useMemo(
    () => vendors.find((v) => v.id === selectedVendorId) ?? null,
    [vendors, selectedVendorId]
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => setSelectedVendorId(null);
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, []);

  const openVendorModal = (vendor: AdminVendorListItem) => {
    setSelectedVendorId(vendor.id);
    setAdminNote(vendor.admin_note ?? "");
    setRejectionReason(vendor.rejection_reason ?? "");
    setConfirmDeleteOpen(false);
    setActionError(null);
    setActionSuccess(null);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  };

  const closeVendorModal = () => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
    setConfirmDeleteOpen(false);
    setSelectedVendorId(null);
  };

  const handleDeleteVendor = async () => {
    if (!selectedVendor) return;
    setActionError(null);
    setActionSuccess(null);
    setSubmittingDecision("deleted");

    try {
      const response = await fetch(`/api/admin/vendors/${selectedVendor.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          note: adminNote.trim() || rejectionReason.trim(),
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        if (payload?.errorCode === "unauthorized") {
          router.push("/admin/login");
          return;
        }
        setActionError(t.errors.generic);
        return;
      }

      if (payload?.migrationRequired) {
        setMigrationRequired(true);
      }

      const removedId = selectedVendor.id;
      setVendors((prev) => prev.filter((item) => item.id !== removedId));
      setGlobalStatusMessage(t.admin.modal.deletedSuccess);
      closeVendorModal();
      router.refresh();
    } catch {
      setActionError(t.errors.generic);
    } finally {
      setSubmittingDecision(null);
    }
  };

  const handleDecision = async (decision: "approved" | "rejected") => {
    if (!selectedVendor) return;
    setActionError(null);
    setActionSuccess(null);

    if (decision === "rejected" && rejectionReason.trim().length < 3) {
      setActionError(t.errors.rejectionReasonRequired);
      return;
    }

    setSubmittingDecision(decision);
    try {
      const response = await fetch("/api/admin/vendors/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vendorId: selectedVendor.id,
          decision,
          adminNote: adminNote.trim(),
          rejectionReason: decision === "rejected" ? rejectionReason.trim() : "",
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        if (payload?.errorCode === "unauthorized") {
          router.push("/admin/login");
          return;
        }
        if (payload?.errorCode === "forbidden") {
          router.push("/vendor/dashboard");
          return;
        }
        const key = payload?.errorCode as keyof typeof t.errors | undefined;
        setActionError((key && t.errors[key]) || t.errors.generic);
        return;
      }

      if (payload?.migrationRequired) {
        setMigrationRequired(true);
      }

      const updated = payload?.vendor;
      setVendors((prev) =>
        prev.map((item) =>
          item.id === selectedVendor.id
            ? {
                ...item,
                verification_status: updated?.verification_status ?? decision,
                rejection_reason:
                  updated?.rejection_reason ??
                  (decision === "rejected" ? rejectionReason.trim() : null),
                admin_note: updated?.admin_note ?? adminNote.trim(),
                verified_by: updated?.verified_by ?? adminUser.id,
                verified_at: updated?.verified_at ?? new Date().toISOString(),
              }
            : item
        )
      );

      setActionSuccess(
        decision === "approved"
          ? t.admin.modal.approvedSuccess
          : t.admin.modal.rejectedSuccess
      );
      router.refresh();
    } catch {
      setActionError(t.errors.generic);
    } finally {
      setSubmittingDecision(null);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/admin/login");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  };

  const getCategoryLabel = (vendor: AdminVendorListItem) => {
    const cat =
      vendor.category ??
      categories.find((c) => c.id === vendor.category_id) ??
      null;
    if (!cat) return "—";
    return locale === "kn" ? cat.name_kn : cat.name_en;
  };

  const emptyMessage =
    activeTab === "pending"
      ? t.admin.table.emptyPending
      : activeTab === "approved"
        ? t.admin.table.emptyApproved
        : activeTab === "rejected"
          ? t.admin.table.emptyRejected
          : t.admin.table.emptyAll;

  const hasFilters = Boolean(
    searchQuery.trim() || categoryFilter || typeFilter !== "all"
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#DED8CC] pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-[#8C4A27]">
            {t.admin.eyebrow}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#1A1D1B]">
            {t.admin.title}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#4F544E]">
            {t.admin.subtitle}
          </p>
          <p className="mt-2 text-xs font-medium text-[#4F544E]">
            {t.admin.signedInAs}{" "}
            <span className="font-semibold text-[#1A1D1B]">
              {adminUser.full_name}
            </span>{" "}
            ({adminUser.email})
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="inline-flex shrink-0 items-center justify-center self-start rounded-md border border-[#16422F] bg-white px-4 py-2 text-sm font-semibold text-[#16422F] transition-colors hover:bg-[#E8F0EC] disabled:opacity-60 cursor-pointer sm:self-auto"
        >
          {isLoggingOut
            ? t.vendorDashboard.loggingOut
            : t.vendorDashboard.logout}
        </button>
      </div>

      {migrationRequired && (
        <div
          role="status"
          className="mt-5 rounded-md border border-[#8C4A27]/40 bg-[#F6ECE6] px-4 py-3 text-xs font-medium text-[#1A1D1B]"
        >
          {t.errors.migrationRequired}
        </div>
      )}

      {globalStatusMessage && (
        <div
          role="status"
          className="mt-5 rounded-md border border-[#16422F]/30 bg-[#E8F0EC] px-4 py-3 text-sm font-semibold text-[#16422F]"
        >
          {globalStatusMessage}
        </div>
      )}

      {/* Workspace Tabs */}
      <nav
        aria-label={t.admin.title}
        className="mt-6 flex flex-wrap gap-2 border-b border-[#DED8CC]"
      >
        {(["vendors", "users", "categories"] as const).map((tabKey) => {
          const isCurrent = workspaceTab === tabKey;
          return (
            <button
              key={tabKey}
              type="button"
              onClick={() => setWorkspaceTab(tabKey)}
              className={`border-b-2 px-4 py-2.5 text-sm font-bold transition-colors cursor-pointer ${
                isCurrent
                  ? "border-[#16422F] text-[#16422F]"
                  : "border-transparent text-[#4F544E] hover:text-[#1A1D1B]"
              }`}
            >
              {t.admin.workspaceTabs[tabKey]}
            </button>
          );
        })}
      </nav>

      {workspaceTab === "users" && (
        <AdminUsersManager
          currentAdminId={adminUser.id}
          initialUsers={initialUsers}
        />
      )}

      {workspaceTab === "categories" && (
        <AdminCategoriesManager initialCategories={categories} />
      )}

      {workspaceTab === "vendors" && (
      <>

      {/* Real Summary Ledger */}
      <section
        aria-label={t.admin.title}
        className="mt-6 grid grid-cols-2 border-t border-l border-[#DED8CC] bg-white lg:grid-cols-4"
      >
        <div className="border-r border-b border-[#DED8CC] p-4 sm:p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-[#4F544E]">
            {t.admin.stats.total}
          </p>
          <p className="mt-1.5 font-display text-3xl font-bold text-[#1A1D1B]">
            {counts.total}
          </p>
        </div>
        <div className="border-r border-b border-[#DED8CC] p-4 sm:p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-[#8C4A27]">
            {t.admin.stats.pending}
          </p>
          <p className="mt-1.5 font-display text-3xl font-bold text-[#8C4A27]">
            {counts.pending}
          </p>
        </div>
        <div className="border-r border-b border-[#DED8CC] p-4 sm:p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-[#16422F]">
            {t.admin.stats.approved}
          </p>
          <p className="mt-1.5 font-display text-3xl font-bold text-[#16422F]">
            {counts.approved}
          </p>
        </div>
        <div className="border-r border-b border-[#DED8CC] p-4 sm:p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-[#991B1B]">
            {t.admin.stats.rejected}
          </p>
          <p className="mt-1.5 font-display text-3xl font-bold text-[#991B1B]">
            {counts.rejected}
          </p>
        </div>
      </section>

      {/* Tabs + Search & Category Filters */}
      <div className="mt-7 space-y-4">
        <div
          role="tablist"
          aria-label={t.admin.title}
          className="flex flex-wrap gap-2 border-b border-[#DED8CC] pb-3"
        >
          {(
            [
              { key: "pending", count: counts.pending },
              { key: "approved", count: counts.approved },
              { key: "rejected", count: counts.rejected },
              { key: "all", count: counts.total },
            ] as const
          ).map((tab) => {
            const isSelected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  isSelected
                    ? "border-[#16422F] bg-[#16422F] text-white"
                    : "border-[#DED8CC] bg-white text-[#1A1D1B] hover:bg-[#F2EFE8]"
                }`}
              >
                <span>{t.admin.tabs[tab.key]}</span>
                <span
                  className={`rounded-sm px-1.5 py-0.5 text-xs font-mono ${
                    isSelected
                      ? "bg-white/20 text-white"
                      : "bg-[#F2EFE8] text-[#4F544E]"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-md border border-[#DED8CC] bg-white p-4 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-4">
            <label
              htmlFor="admin-vendor-search"
              className="block text-xs font-bold uppercase tracking-wide text-[#4F544E]"
            >
              {t.admin.filters.searchLabel}
            </label>
            <div className="relative mt-1.5">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4F544E]"
                aria-hidden="true"
              />
              <input
                id="admin-vendor-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.admin.filters.searchPlaceholder}
                className="block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] py-2 pr-3 pl-9 text-sm text-[#1A1D1B]"
              />
            </div>
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="admin-type-filter"
              className="block text-xs font-bold uppercase tracking-wide text-[#4F544E]"
            >
              {t.admin.filters.typeLabel}
            </label>
            <select
              id="admin-type-filter"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as "all" | VendorType)
              }
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1A1D1B]"
            >
              <option value="all">{t.admin.filters.allTypes}</option>
              <option value="street_vendor">{t.common.vendorTypes.street_vendor}</option>
              <option value="service_provider">{t.common.vendorTypes.service_provider}</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="admin-category-filter"
              className="block text-xs font-bold uppercase tracking-wide text-[#4F544E]"
            >
              {t.admin.filters.categoryLabel}
            </label>
            <select
              id="admin-category-filter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1A1D1B]"
            >
              <option value="">{t.admin.filters.allCategories}</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {locale === "kn" ? cat.name_kn : cat.name_en}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setCategoryFilter("");
                setTypeFilter("all");
              }}
              disabled={!hasFilters}
              className="w-full rounded-md border border-[#DED8CC] bg-[#FAF8F4] px-3 py-2 text-xs font-semibold text-[#1A1D1B] hover:bg-[#F2EFE8] disabled:opacity-50 cursor-pointer"
            >
              {t.admin.filters.clear}
            </button>
          </div>
        </div>
      </div>

      {/* Vendor Table (Desktop) & Cards (Mobile) */}
      <section className="mt-6">
        {filteredVendors.length === 0 ? (
          <div className="rounded-md border border-[#DED8CC] bg-white px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#4F544E]">{emptyMessage}</p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto rounded-md border border-[#DED8CC] bg-white">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DED8CC] bg-[#F2EFE8] text-xs font-bold uppercase tracking-wide text-[#4F544E]">
                    <th className="px-4 py-3">{t.admin.table.vendorColumn}</th>
                    <th className="px-4 py-3">{t.admin.table.categoryColumn}</th>
                    <th className="px-4 py-3">{t.admin.table.locationColumn}</th>
                    <th className="px-4 py-3">
                      {t.admin.table.registeredColumn}
                    </th>
                    <th className="px-4 py-3">{t.admin.table.statusColumn}</th>
                    <th className="px-4 py-3 text-right">
                      {t.admin.table.actionColumn}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DED8CC]">
                  {filteredVendors.map((vendor) => (
                    <tr
                      key={vendor.id}
                      className="hover:bg-[#FAF8F4] transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-[#1A1D1B]">
                          {vendor.business_name}
                        </div>
                        <div className="text-xs text-[#4F544E]">
                          {vendor.owner_name} • {vendor.user_email}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#1A1D1B]">
                        <div>{getCategoryLabel(vendor)}</div>
                        <span
                          className={`mt-1 inline-block rounded-sm px-2 py-0.5 text-[10px] font-bold ${
                            vendor.vendor_type === "street_vendor"
                              ? "bg-[#E8F0EC] text-[#16422F]"
                              : "bg-[#FBF4EF] text-[#8C4A27]"
                          }`}
                        >
                          {t.common.vendorTypes[vendor.vendor_type]}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="text-[#1A1D1B]">{vendor.locality}</div>
                        <div className="font-mono text-xs text-[#4F544E]">
                          {vendor.phone}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#4F544E]">
                        {formatShortDate(vendor.created_at, locale)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          status={vendor.verification_status}
                          label={t.common.status[vendor.verification_status]}
                        />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => openVendorModal(vendor)}
                          className="rounded-md border border-[#16422F] bg-white px-3 py-1.5 text-xs font-semibold text-[#16422F] hover:bg-[#E8F0EC] cursor-pointer"
                        >
                          {t.admin.table.reviewButton}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked List */}
            <div className="space-y-3 md:hidden">
              {filteredVendors.map((vendor) => (
                <div
                  key={vendor.id}
                  className="rounded-md border border-[#DED8CC] bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-bold text-[#1A1D1B]">
                        {vendor.business_name}
                      </h3>
                      <p className="text-xs text-[#4F544E]">
                        {vendor.owner_name}
                      </p>
                    </div>
                    <StatusBadge
                      status={vendor.verification_status}
                      label={t.common.status[vendor.verification_status]}
                    />
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-[#DED8CC] pt-3 text-xs">
                    <div>
                      <dt className="text-[#4F544E]">
                        {t.admin.table.categoryColumn}
                      </dt>
                      <dd className="font-medium text-[#1A1D1B]">
                        {getCategoryLabel(vendor)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#4F544E]">
                        {t.admin.modal.phoneLabel}
                      </dt>
                      <dd className="font-mono text-[#1A1D1B]">
                        {vendor.phone}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#4F544E]">
                        {t.admin.modal.localityLabel}
                      </dt>
                      <dd className="text-[#1A1D1B]">{vendor.locality}</dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    onClick={() => openVendorModal(vendor)}
                    className="mt-4 w-full rounded-md bg-[#16422F] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0F3022] cursor-pointer"
                  >
                    {t.admin.table.reviewButton}
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Native <dialog> Vendor Profile Review & Verification Modal */}
      <dialog
        ref={dialogRef}
        aria-label={t.admin.modal.title}
        onClick={(e) => {
          if (e.target === dialogRef.current) closeVendorModal();
        }}
        className="m-auto max-h-[90dvh] w-[min(94vw,46rem)] rounded-md border border-[#DED8CC] bg-[#FAF8F4] p-0 text-[#1A1D1B] shadow-xl backdrop:bg-[#1A1D1B]/50"
      >
        {selectedVendor && (
          <div className="flex max-h-[90dvh] flex-col">
            <div className="flex items-start justify-between gap-4 border-b border-[#DED8CC] bg-white px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-[#8C4A27]">
                  {t.admin.modal.title}
                </p>
                <h2 className="mt-0.5 font-display text-xl font-bold text-[#1A1D1B]">
                  {selectedVendor.business_name}
                </h2>
                <p className="text-xs text-[#4F544E]">
                  {selectedVendor.owner_name} •{" "}
                  {getCategoryLabel(selectedVendor)}
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <StatusBadge
                  status={selectedVendor.verification_status}
                  label={t.common.status[selectedVendor.verification_status]}
                />
                <button
                  type="button"
                  onClick={closeVendorModal}
                  aria-label={t.admin.modal.close}
                  className="rounded-md p-1.5 text-[#4F544E] hover:bg-[#F2EFE8] hover:text-[#1A1D1B] cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="space-y-5 overflow-y-auto p-5 sm:p-6">
              {/* Contact & Location */}
              <div className="rounded-md border border-[#DED8CC] bg-white p-4">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#16422F]">
                  {t.admin.modal.contactHeading}
                </h3>
                <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-[#4F544E]">
                      {t.admin.modal.phoneLabel}
                    </dt>
                    <dd className="font-mono font-medium text-[#1A1D1B]">
                      {selectedVendor.phone}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#4F544E]">
                      {t.admin.modal.whatsappLabel}
                    </dt>
                    <dd className="font-mono text-[#1A1D1B]">
                      {selectedVendor.whatsapp_number || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#4F544E]">
                      {t.admin.modal.emailLabel}
                    </dt>
                    <dd className="break-all text-[#1A1D1B]">
                      {selectedVendor.user_email || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#4F544E]">
                      {t.admin.modal.localityLabel}
                    </dt>
                    <dd className="text-[#1A1D1B]">
                      {selectedVendor.locality}
                      {selectedVendor.city ? `, ${selectedVendor.city}` : ""}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#4F544E]">
                      {t.admin.modal.addressLabel}
                    </dt>
                    <dd className="text-[#1A1D1B]">
                      {selectedVendor.address || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#4F544E]">
                      {t.admin.modal.hoursLabel}
                    </dt>
                    <dd className="text-[#1A1D1B]">
                      {selectedVendor.working_hours || "—"}
                    </dd>
                  </div>
                  {selectedVendor.google_maps_url && (
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-[#4F544E]">
                        {t.admin.modal.mapsLinkLabel}
                      </dt>
                      <dd className="mt-0.5">
                        <a
                          href={selectedVendor.google_maps_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#16422F] hover:underline"
                        >
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{selectedVendor.google_maps_url}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              {/* Shop Photographs & Uploaded Verification Proof */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-md border border-[#DED8CC] bg-white p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#16422F]">
                    {t.admin.modal.shopPhotosHeading}
                  </h3>
                  {selectedVendor.shop_photos.length === 0 ? (
                    <p className="mt-2 text-xs text-[#4F544E]">
                      {t.admin.modal.noShopPhotos}
                    </p>
                  ) : (
                    <div className="mt-2.5 grid grid-cols-2 gap-2">
                      {selectedVendor.shop_photos.map((path, idx) => {
                        const url = resolveVendorPhotoUrl(path);
                        return url ? (
                          <a
                            key={path + idx}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="overflow-hidden rounded border border-[#DED8CC]"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={url}
                              alt={`${selectedVendor.business_name} ${idx + 1}`}
                              className="h-20 w-full object-cover"
                            />
                          </a>
                        ) : null;
                      })}
                    </div>
                  )}
                </div>

                <div className="rounded-md border border-[#DED8CC] bg-white p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#16422F]">
                    {t.admin.modal.verificationDocHeading}
                  </h3>
                  {selectedVendor.verification_proof_signed_url ? (
                    <div className="mt-3">
                      <a
                        href={selectedVendor.verification_proof_signed_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded border border-[#16422F] bg-[#E8F0EC] px-3 py-1.5 text-xs font-bold text-[#16422F] hover:bg-[#d8e7df]"
                      >
                        <span>{t.admin.modal.openVerificationDoc}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-[#4F544E]">
                      {t.admin.modal.noVerificationDoc}
                    </p>
                  )}
                </div>
              </div>

              {/* Descriptions */}
              <div className="rounded-md border border-[#DED8CC] bg-white p-4">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#16422F]">
                  {t.admin.modal.descriptionsHeading}
                </h3>
                <div className="mt-3 space-y-3 text-sm">
                  <div>
                    <p className="text-xs font-semibold text-[#4F544E]">
                      {t.admin.modal.bioEnLabel}
                    </p>
                    <p className="mt-0.5 text-[#1A1D1B]">
                      {selectedVendor.bio_en || t.admin.modal.noDescription}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#4F544E]">
                      {t.admin.modal.bioKnLabel}
                    </p>
                    <p className="mt-0.5 text-[#1A1D1B]">
                      {selectedVendor.bio_kn || t.admin.modal.noDescription}
                    </p>
                  </div>
                </div>
              </div>

              {/* Services & Products */}
              <div className="rounded-md border border-[#DED8CC] bg-white p-4">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#16422F]">
                  {t.admin.modal.servicesHeading}
                </h3>
                {selectedVendor.services.length === 0 ? (
                  <p className="mt-2 text-sm text-[#4F544E]">
                    {t.admin.modal.noServices}
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-[#DED8CC] text-sm">
                    {selectedVendor.services.map((svc) => (
                      <li
                        key={svc.id}
                        className="flex items-center justify-between gap-4 py-2"
                      >
                        <span className="font-medium text-[#1A1D1B]">
                          {locale === "kn" && svc.title_kn
                            ? svc.title_kn
                            : svc.title_en}
                        </span>
                        <span className="font-mono text-xs text-[#4F544E]">
                          ₹{svc.price_min}
                          {svc.price_max ? `–₹${svc.price_max}` : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                <h4 className="mt-4 border-t border-[#DED8CC] pt-3 text-xs font-bold uppercase tracking-wide text-[#16422F]">
                  {t.admin.modal.productsHeading}
                </h4>
                {selectedVendor.products.length === 0 ? (
                  <p className="mt-2 text-xs text-[#4F544E]">
                    {t.admin.modal.noProducts}
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-[#DED8CC] text-sm">
                    {selectedVendor.products.map((prod) => (
                      <li
                        key={prod.id}
                        className="flex items-center justify-between gap-4 py-2"
                      >
                        <span className="font-medium text-[#1A1D1B]">
                          {locale === "kn" && prod.title_kn
                            ? prod.title_kn
                            : prod.title_en}
                        </span>
                        <span className="font-mono text-xs text-[#4F544E]">
                          ₹{prod.price}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Admin Verification Decision */}
              <div className="rounded-md border border-[#DED8CC] bg-white p-4 sm:p-5">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#16422F]">
                  {t.admin.modal.verificationHeading}
                </h3>
                <p className="mt-2 rounded-sm border border-[#DED8CC] bg-[#E8F0EC] px-3 py-2 text-xs font-medium text-[#16422F]">
                  {t.admin.modal.platformNote}
                </p>

                {actionError && (
                  <div
                    role="alert"
                    className="mt-4 rounded-md border border-[#B91C1C]/30 bg-[#FEF2F2] px-3.5 py-2.5 text-sm font-medium text-[#991B1B]"
                  >
                    {actionError}
                  </div>
                )}

                {actionSuccess && (
                  <div
                    role="status"
                    className="mt-4 rounded-md border border-[#16422F]/30 bg-[#E8F0EC] px-3.5 py-2.5 text-sm font-semibold text-[#16422F]"
                  >
                    {actionSuccess}
                  </div>
                )}

                <div className="mt-4 space-y-4">
                  <div>
                    <label
                      htmlFor="admin-internal-note"
                      className="block text-xs font-semibold text-[#1A1D1B]"
                    >
                      {t.admin.modal.adminNoteLabel}
                    </label>
                    <textarea
                      id="admin-internal-note"
                      rows={2}
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      placeholder={t.admin.modal.adminNotePlaceholder}
                      className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1A1D1B]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-rejection-reason"
                      className="block text-xs font-semibold text-[#1A1D1B]"
                    >
                      {t.admin.modal.rejectionReasonLabel}
                    </label>
                    <textarea
                      id="admin-rejection-reason"
                      rows={2}
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder={t.admin.modal.rejectionReasonPlaceholder}
                      className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1A1D1B]"
                    />
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    disabled={submittingDecision !== null}
                    onClick={() => handleDecision("approved")}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#16422F] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#0F3022] disabled:opacity-60 cursor-pointer"
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    {submittingDecision === "approved"
                      ? t.admin.modal.approvingButton
                      : t.admin.modal.approveButton}
                  </button>

                  <button
                    type="button"
                    disabled={submittingDecision !== null}
                    onClick={() => handleDecision("rejected")}
                    className="inline-flex items-center justify-center rounded-md border border-[#991B1B] bg-white px-4 py-2.5 text-sm font-bold text-[#991B1B] transition-colors hover:bg-[#FEF2F2] disabled:opacity-60 cursor-pointer"
                  >
                    {submittingDecision === "rejected"
                      ? t.admin.modal.rejectingButton
                      : t.admin.modal.rejectButton}
                  </button>
                </div>

                {/* Delete Vendor Section */}
                <div className="mt-5 border-t border-[#DED8CC] pt-4">
                  {confirmDeleteOpen ? (
                    <div className="rounded-md border border-[#991B1B]/40 bg-[#FEF2F2] p-3.5">
                      <p className="text-xs font-semibold text-[#991B1B]">
                        {t.admin.modal.confirmDeletePrompt}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={submittingDecision !== null}
                          onClick={handleDeleteVendor}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#991B1B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#7F1D1D] disabled:opacity-60 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {submittingDecision === "deleted"
                              ? t.admin.modal.deletingButton
                              : t.admin.modal.confirmDeleteButton}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={submittingDecision !== null}
                          onClick={() => setConfirmDeleteOpen(false)}
                          className="rounded-md border border-[#CFC8B8] bg-white px-3 py-2 text-xs font-semibold text-[#1A1D1B] cursor-pointer"
                        >
                          {t.common.cancel}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={submittingDecision !== null}
                      onClick={() => setConfirmDeleteOpen(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#991B1B] hover:underline cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.admin.modal.deleteButton}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </dialog>
      </>
      )}
    </div>
  );
}

function StatusBadge({
  status,
  label,
}: {
  status: VendorVerificationStatus;
  label: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-bold ${
        status === "approved"
          ? "bg-[#16422F] text-white"
          : status === "rejected"
            ? "bg-[#991B1B] text-white"
            : "bg-[#F6ECE6] text-[#8C4A27] border border-[#8C4A27]/30"
      }`}
    >
      {status === "approved" && (
        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      {label}
    </span>
  );
}
