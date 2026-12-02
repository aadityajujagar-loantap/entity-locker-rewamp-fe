"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  UserPlus,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Building2,
  Mail,
  Phone,
  Lock,
  User,
  Shield,
} from "lucide-react";
import { getAuthSession, getPortalApiBaseUrl } from "@/lib/auth";

export default function CreateUserPage() {
  const router = useRouter();

  const [formData, setFormData] = useState({
    employee_id: "",
    pf_number: "",
    name: "",
    email: "",
    mobile: "",
    branch_code: "",
    branch_name: "",
    status: "ACTIVE",
    password: "",
    role: "branch_user",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    let sanitizedValue = value;

    if (name === "employee_id") {
      /* [OLD CODE - COMMENTED OUT]: sanitizedValue = value.replace(/\D/g, "").slice(0, 5); */
      // Allow numeric digits only, max 4 digits (1 to 9998)
      sanitizedValue = value.replace(/\D/g, "").slice(0, 4);
    } else if (name === "name") {
      // Allow letters and spaces only, max length 100
      sanitizedValue = value.replace(/[^A-Za-z\s]/g, "").slice(0, 100);
    } else if (name === "mobile") {
      // Allow numeric digits only, max length 10
      sanitizedValue = value.replace(/\D/g, "").slice(0, 10);
    } else if (name === "branch_code") {
      // Allow numeric digits only, max length 4
      sanitizedValue = value.replace(/\D/g, "").slice(0, 4);
    } else if (name === "branch_name") {
      sanitizedValue = value.slice(0, 100);
    }

    /* [OLD CODE - COMMENTED OUT]
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    */
    setFormData((prev) => ({
      ...prev,
      [name]: sanitizedValue,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    /* [OLD CODE - COMMENTED OUT]
    if (!/^\d{5}$/.test(formData.employee_id)) {
      setError("Employee ID must be exactly 5 numeric digits.");
      setLoading(false);
      return;
    }
    */
    const empIdNum = Number(formData.employee_id);
    if (!/^\d{1,4}$/.test(formData.employee_id) || empIdNum <= 0 || empIdNum >= 9999) {
      setError("Employee ID must be a number greater than 0 and less than 9999.");
      setLoading(false);
      return;
    }

    const trimmedName = formData.name.trim();
    if (!trimmedName || !/^[A-Za-z ]+$/.test(trimmedName)) {
      setError("Full Name must contain only letters and spaces (no numbers or special characters).");
      setLoading(false);
      return;
    }

    if (trimmedName.length > 100) {
      setError("Full Name must not exceed 100 characters.");
      setLoading(false);
      return;
    }

    const trimmedEmail = formData.email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      setLoading(false);
      return;
    }

    if (formData.mobile && !/^\d{10}$/.test(formData.mobile)) {
      setError("Mobile Number must be exactly 10 numeric digits.");
      setLoading(false);
      return;
    }

    if (!formData.password || formData.password.length < 8) {
      setError("Password must be at least 8 characters long.");
      setLoading(false);
      return;
    }

    if (formData.branch_code && !/^\d{4}$/.test(formData.branch_code)) {
      setError("Branch Code must be exactly 4 numeric digits.");
      setLoading(false);
      return;
    }

    const session = getAuthSession();
    if (!session?.accessToken) {
      setError("Active session not found. Please log in.");
      setLoading(false);
      return;
    }

    try {
      const baseUrl = getPortalApiBaseUrl();
      const response = await fetch(`${baseUrl}/users`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify({
          employee_id: formData.employee_id,
          pf_number: formData.employee_id,
          name: formData.name,
          email: formData.email,
          mobile: formData.mobile || null,
          branch_code: formData.branch_code || null,
          branch_name: formData.branch_name || null,
          status: formData.status,
          password: formData.password,
          roles: [formData.role],
        }),
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        let msg = "Failed to create user.";
        if (payload && typeof payload === "object") {
          if (typeof payload.message === "string") msg = payload.message;
          if (payload.errors && typeof payload.errors === "object") {
            const firstErr = Object.values(payload.errors as Record<string, string[]>).flat()[0];
            if (firstErr) msg = firstErr;
          }
        }
        throw new Error(msg);
      }

      setSuccess("User created successfully!");
      setTimeout(() => {
        router.push("/users");
      }, 1500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 mx-auto space-y-4 font-manrope animate-fade-in">
      {/* Header Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => router.push("/users")}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e3e4ee] bg-white hover:bg-neutral-50 text-[12.5px] font-bold text-[#10142d] transition-colors cursor-pointer"
        >
          <ArrowLeft size={15} />
          <span>Back to Users</span>
        </button>
      </div>

      {/* Main Card */}
      <div className="p-6 rounded-2xl bg-white border border-[#e3e4ee] shadow-[0_2px_12px_rgba(18,22,46,0.03)] space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0089CF]/10 text-[#0089CF] flex items-center justify-center shrink-0">
            <UserPlus size={22} />
          </div>
          <div>
            <h2 className="text-[18px] font-extrabold text-[#10142d]">Create New User</h2>
            <p className="text-[12px] font-medium text-[#5e6272]">
              Register a new portal user with branch assignments and role permissions
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[12.5px] flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-[12.5px] flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0 text-emerald-500" />
            <span>{success} Redirecting...</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[12.5px]">
            <div>
              <label className="block font-bold text-[#10142d] mb-1">Employee ID *</label>
              {/* [OLD CODE - COMMENTED OUT]: placeholder="e.g. EMP-1002" */}
              <input
                type="text"
                name="employee_id"
                inputMode="numeric"
                maxLength={4}
                pattern="\d{1,4}"
                title="Employee ID must be a number greater than 0 and less than 9999"
                required
                value={formData.employee_id}
                onChange={handleChange}
                placeholder="e.g. 1002 (1 - 9998)"
                className="w-full px-3 py-2 rounded-lg bg-neutral-50 border border-[#e3e4ee] outline-none focus:border-[#0089CF] focus:bg-white text-[12.5px]"
              />
            </div>

            {/* <div>
              <label className="block font-bold text-[#10142d] mb-1">PF Number *</label>
              <input
                type="text"
                name="pf_number"
                required
                value={formData.pf_number}
                onChange={handleChange}
                placeholder="e.g. PF-1002"
                className="w-full px-3 py-2 rounded-lg bg-neutral-50 border border-[#e3e4ee] outline-none focus:border-[#0089CF] focus:bg-white text-[12.5px]"
              />
            </div> */}

            <div>
              <label className="block font-bold text-[#10142d] mb-1">Full Name *</label>
              <input
                type="text"
                name="name"
                maxLength={100}
                pattern="[A-Za-z ]+"
                title="Full Name must contain only letters and spaces (max 100 characters)"
                required
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Amit Sharma"
                className="w-full px-3 py-2 rounded-lg bg-neutral-50 border border-[#e3e4ee] outline-none focus:border-[#0089CF] focus:bg-white text-[12.5px]"
              />
            </div>

            <div>
              <label className="block font-bold text-[#10142d] mb-1">Email Address *</label>
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="e.g. amit.sharma@mahabank.com"
                className="w-full px-3 py-2 rounded-lg bg-neutral-50 border border-[#e3e4ee] outline-none focus:border-[#0089CF] focus:bg-white text-[12.5px]"
              />
            </div>

            <div>
              <label className="block font-bold text-[#10142d] mb-1">Mobile Number</label>
              <input
                type="tel"
                name="mobile"
                inputMode="numeric"
                maxLength={10}
                pattern="\d{10}"
                title="Mobile Number must be exactly 10 numeric digits"
                value={formData.mobile}
                onChange={handleChange}
                placeholder="e.g. 9876543210"
                className="w-full px-3 py-2 rounded-lg bg-neutral-50 border border-[#e3e4ee] outline-none focus:border-[#0089CF] focus:bg-white text-[12.5px]"
              />
            </div>

            <div>
              <label className="block font-bold text-[#10142d] mb-1">Password *</label>
              <input
                type="password"
                name="password"
                minLength={8}
                required
                value={formData.password}
                onChange={handleChange}
                placeholder="Minimum 8 characters"
                className="w-full px-3 py-2 rounded-lg bg-neutral-50 border border-[#e3e4ee] outline-none focus:border-[#0089CF] focus:bg-white text-[12.5px]"
              />
            </div>

            <div>
              <label className="block font-bold text-[#10142d] mb-1">Branch Code</label>
              {/* [OLD CODE - COMMENTED OUT]: placeholder="e.g. BOM001" */}
              <input
                type="text"
                name="branch_code"
                inputMode="numeric"
                maxLength={4}
                pattern="\d{4}"
                title="Branch Code must be exactly 4 numeric digits"
                value={formData.branch_code}
                onChange={handleChange}
                placeholder="e.g. 0001 (4 digits)"
                className="w-full px-3 py-2 rounded-lg bg-neutral-50 border border-[#e3e4ee] outline-none focus:border-[#0089CF] focus:bg-white text-[12.5px]"
              />
            </div>

            <div>
              <label className="block font-bold text-[#10142d] mb-1">Branch Name</label>
              <input
                type="text"
                name="branch_name"
                maxLength={100}
                value={formData.branch_name}
                onChange={handleChange}
                placeholder="e.g. Pune Main Branch"
                className="w-full px-3 py-2 rounded-lg bg-neutral-50 border border-[#e3e4ee] outline-none focus:border-[#0089CF] focus:bg-white text-[12.5px]"
              />
            </div>

            <div>
              <label className="block font-bold text-[#10142d] mb-1">Role *</label>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="w-full px-3 py-2 rounded-lg bg-neutral-50 border border-[#e3e4ee] outline-none focus:border-[#0089CF] focus:bg-white text-[12.5px]"
              >
                {/* [OLD CODE - COMMENTED OUT]
                <option value="branch_user">User</option>
                <option value="admin">Administrator</option>
                <option value="branch_manager">Requester</option>
                */}
                <option value="branch_user">Branch User</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-[#10142d] mb-1">Status *</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full px-3 py-2 rounded-lg bg-neutral-50 border border-[#e3e4ee] outline-none focus:border-[#0089CF] focus:bg-white text-[12.5px]"
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => router.push("/users")}
              className="px-4 py-2 rounded-xl border border-[#e3e4ee] bg-white hover:bg-neutral-50 text-[12.5px] font-bold text-[#10142d] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-xl bg-[#0089CF] hover:bg-[#0072ad] text-white text-[12.5px] font-extrabold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer disabled:opacity-50"
            >
              {loading && <RefreshCw size={14} className="animate-spin" />}
              <span>{loading ? "Creating User..." : "Save User"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

