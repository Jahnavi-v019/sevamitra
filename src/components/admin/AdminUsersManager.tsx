"use client";

import { useMemo, useState } from "react";
import { Search, ShieldCheck, UserCheck, UserX } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import type { AdminManagedUserItem } from "@/lib/supabase/adminData";

interface AdminUsersManagerProps {
  currentAdminId: string;
  initialUsers: AdminManagedUserItem[];
}

export function AdminUsersManager({
  currentAdminId,
  initialUsers,
}: AdminUsersManagerProps) {
  const { locale, t } = useTranslation();
  const um = t.admin.usersManager;

  const [users, setUsers] = useState<AdminManagedUserItem[]>(initialUsers);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">(
    "all"
  );
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter === "active" && !u.is_active) return false;
      if (statusFilter === "inactive" && u.is_active) return false;
      if (!q) return true;
      return (
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.phone ?? "").includes(q) ||
        (u.vendor_business_name ?? "").toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery, statusFilter]);

  const handleToggleActive = async (target: AdminManagedUserItem) => {
    if (target.id === currentAdminId || target.role === "admin") return;

    setUpdatingId(target.id);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const nextActive = !target.is_active;
      const response = await fetch(`/api/admin/users/${target.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });

      const payload = await response.json();
      if (!response.ok || !payload?.user) {
        setErrorMessage(t.errors.generic);
        return;
      }

      setUsers((prev) =>
        prev.map((u) =>
          u.id === target.id ? { ...u, is_active: nextActive } : u
        )
      );
      setStatusMessage(nextActive ? um.activatedSuccess : um.deactivatedSuccess);
    } catch {
      setErrorMessage(t.errors.generic);
    } finally {
      setUpdatingId(null);
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(locale === "kn" ? "kn-IN" : "en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 10);
    }
  };

  return (
    <div className="mt-7 space-y-6">
      <div className="rounded-md border border-[#DED8CC] bg-white p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold text-[#1A1D1B]">
          {um.heading}
        </h2>
        <p className="mt-1 text-sm text-[#4F544E]">{um.subtitle}</p>

        {statusMessage && (
          <div
            role="status"
            className="mt-4 rounded-md border border-[#B7D4C3] bg-[#E8F0EC] px-4 py-2.5 text-sm font-semibold text-[#16422F]"
          >
            {statusMessage}
          </div>
        )}
        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-md border border-[#E4B8B8] bg-[#FDF2F2] px-4 py-2.5 text-sm font-medium text-[#991B1B]"
          >
            {errorMessage}
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-8">
            <label
              htmlFor="admin-user-search"
              className="block text-xs font-bold uppercase tracking-wide text-[#4F544E]"
            >
              {um.searchLabel}
            </label>
            <div className="relative mt-1.5">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4F544E]"
                aria-hidden="true"
              />
              <input
                id="admin-user-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={um.searchPlaceholder}
                className="block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] py-2 pr-3 pl-9 text-sm text-[#1A1D1B]"
              />
            </div>
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="admin-user-status"
              className="block text-xs font-bold uppercase tracking-wide text-[#4F544E]"
            >
              {um.statusFilterLabel}
            </label>
            <select
              id="admin-user-status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | "active" | "inactive")
              }
              className="mt-1.5 block w-full rounded-md border border-[#CFC8B8] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1A1D1B]"
            >
              <option value="all">{um.filterAll}</option>
              <option value="active">{um.filterActive}</option>
              <option value="inactive">{um.filterInactive}</option>
            </select>
          </div>
        </div>
      </div>

      {filteredUsers.length === 0 ? (
        <div className="rounded-md border border-[#DED8CC] bg-white px-6 py-10 text-center text-sm text-[#4F544E]">
          {um.empty}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border border-[#DED8CC] bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#DED8CC] bg-[#F2EFE8] text-xs font-bold uppercase tracking-wide text-[#4F544E]">
                <th className="px-4 py-3">{um.colUser}</th>
                <th className="px-4 py-3">{um.colRole}</th>
                <th className="px-4 py-3">{um.colLinkedProfile}</th>
                <th className="px-4 py-3">{um.colJoined}</th>
                <th className="px-4 py-3">{um.colStatus}</th>
                <th className="px-4 py-3 text-right">{um.colAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DED8CC]">
              {filteredUsers.map((u) => {
                const isSelfOrAdmin =
                  u.id === currentAdminId || u.role === "admin";
                return (
                  <tr key={u.id} className="hover:bg-[#FAF8F4]">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#1A1D1B]">
                        {u.full_name}
                      </p>
                      <p className="text-xs text-[#4F544E]">{u.email}</p>
                      {u.phone && (
                        <p className="font-mono text-xs text-[#4F544E]">
                          {u.phone}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-bold ${
                          u.role === "admin"
                            ? "bg-[#16422F] text-white"
                            : "bg-[#FBF4EF] text-[#8C4A27]"
                        }`}
                      >
                        {u.role === "admin" && (
                          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        )}
                        {u.role === "admin" ? um.roleAdmin : um.roleVendor}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#1A1D1B]">
                      {u.vendor_business_name ? (
                        <div>
                          <p className="font-semibold">
                            {u.vendor_business_name}
                          </p>
                          {u.vendor_status && (
                            <p className="text-[#4F544E]">
                              {t.common.status[u.vendor_status]}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-[#4F544E]">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#4F544E]">
                      {formatDate(u.created_at)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-sm px-2.5 py-0.5 text-xs font-bold ${
                          u.is_active
                            ? "bg-[#E8F0EC] text-[#16422F]"
                            : "bg-[#FEF2F2] text-[#991B1B]"
                        }`}
                      >
                        {u.is_active ? um.statusActive : um.statusInactive}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {isSelfOrAdmin ? (
                        <span className="text-xs font-medium text-[#4F544E]">
                          {um.protectedAdmin}
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={updatingId === u.id}
                          onClick={() => handleToggleActive(u)}
                          className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60 ${
                            u.is_active
                              ? "border-[#991B1B]/40 bg-white text-[#991B1B] hover:bg-[#FEF2F2]"
                              : "border-[#16422F] bg-[#E8F0EC] text-[#16422F] hover:bg-[#d8e7df]"
                          }`}
                        >
                          {u.is_active ? (
                            <>
                              <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{um.deactivateBtn}</span>
                            </>
                          ) : (
                            <>
                              <UserCheck
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>{um.activateBtn}</span>
                            </>
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
