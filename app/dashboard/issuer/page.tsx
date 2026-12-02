"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Database,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  RefreshCw,
  DownloadCloud,
  Eye,
  Download,
  Calendar,
  X,
  AlertCircle,
  FileText,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { getAuthSession } from "@/lib/auth";
import {
  fetchIssuerRequests,
  fetchIssuerDocument,
  IssuerRequestItem,
  IssuerSummary,
  IssuerDocumentData,
} from "@/services/issuerService";

const PAGE_SIZE = 15;

function formatDateTime(isoString?: string | null): string {
  if (!isoString) return "-";
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return isoString;
  }
}

function formatFilterDateDisplay(isoDate: string): string {
  if (!isoDate) return "dd/mm/yyyy";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export default function IssuerPanelPage() {
  const [records, setRecords] = useState<IssuerRequestItem[]>([]);
  const [summary, setSummary] = useState<IssuerSummary>({
    total: 0,
    success: 0,
    pending: 0,
    failed: 0,
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All Status");
  const [selectedDocType, setSelectedDocType] = useState("All Document Type");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);

  // PDF Preview Modal State
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [loadingDoc, setLoadingDoc] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [activeDoc, setActiveDoc] = useState<IssuerDocumentData | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const previewBlobUrl = useMemo(() => {
    if (!activeDoc?.base64_content) return null;
    try {
      const cleanBase64 = activeDoc.base64_content.replace(/\s/g, "");
      const byteCharacters = atob(cleanBase64);
      const byteNumbers = new Uint8Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const blob = new Blob([byteNumbers], { type: activeDoc.mime || "application/pdf" });
      return URL.createObjectURL(blob);
    } catch (e) {
      console.error("Failed to create PDF blob URL:", e);
      return null;
    }
  }, [activeDoc]);

  useEffect(() => {
    return () => {
      if (previewBlobUrl) {
        URL.revokeObjectURL(previewBlobUrl);
      }
    };
  }, [previewBlobUrl]);

  const loadIssuerData = useCallback(async () => {
    const session = getAuthSession();
    if (!session?.accessToken) {
      setError("User session expired or not authenticated. Please log in.");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetchIssuerRequests(session.accessToken);
      setRecords(res.records || []);
      setSummary(
        res.summary || {
          total: res.records?.length || 0,
          success: 0,
          pending: 0,
          failed: 0,
        }
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to fetch issuer requests.";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadIssuerData();
  }, [loadIssuerData]);

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedStatus, selectedDocType, startDate, endDate]);

  // Dynamic Doc Type options
  const availableDocTypes = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (r.doc_type && r.doc_type.trim()) {
        set.add(r.doc_type.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [records]);

  // Client-side filtering
  const filteredRecords = useMemo(() => {
    return records.filter((item) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.erapp_id.toLowerCase().includes(q) ||
        item.doc_label.toLowerCase().includes(q) ||
        item.doc_type.toLowerCase().includes(q) ||
        item.full_name.toLowerCase().includes(q);

      const matchesStatus =
        selectedStatus === "All Status" ||
        item.status.toLowerCase() === selectedStatus.toLowerCase();

      const matchesDocType =
        selectedDocType === "All Document Type" ||
        item.doc_type.toLowerCase() === selectedDocType.toLowerCase();

      let matchesDate = true;
      if ((startDate || endDate) && item.created_at) {
        const d = new Date(item.created_at);
        if (!isNaN(d.getTime())) {
          if (startDate) {
            const [y, m, day] = startDate.split("-").map(Number);
            const start = new Date(y, m - 1, day, 0, 0, 0, 0);
            if (d < start) matchesDate = false;
          }
          if (endDate) {
            const [y, m, day] = endDate.split("-").map(Number);
            const end = new Date(y, m - 1, day, 23, 59, 59, 999);
            if (d > end) matchesDate = false;
          }
        }
      }

      return matchesSearch && matchesStatus && matchesDocType && matchesDate;
    });
  }, [records, searchQuery, selectedStatus, selectedDocType, startDate, endDate]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredRecords.slice(start, start + PAGE_SIZE);
  }, [filteredRecords, currentPage]);

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case "success":
        return "bg-emerald-50 text-emerald-700 border border-emerald-200";
      case "pending":
        return "bg-orange-50 text-orange-700 border border-orange-200";
      case "failed":
        return "bg-red-50 text-red-700 border border-red-200";
      default:
        return "bg-neutral-100 text-neutral-700 border border-neutral-200";
    }
  };

  const handleViewDocument = async (item: IssuerRequestItem) => {
    const session = getAuthSession();
    if (!session?.accessToken) return;

    setIsPreviewOpen(true);
    setLoadingDoc(true);
    setDocError(null);
    setActiveDoc(null);

    try {
      const doc = await fetchIssuerDocument(session.accessToken, item.erapp_id);
      setActiveDoc(doc);
    } catch (err: unknown) {
      setDocError(err instanceof Error ? err.message : "Failed to load document PDF.");
    } finally {
      setLoadingDoc(false);
    }
  };

  const triggerPdfDownload = (doc: IssuerDocumentData) => {
    try {
      const cleanBase64 = doc.base64_content.replace(/\s/g, "");
      const byteCharacters = atob(cleanBase64);
      const byteNumbers = new Uint8Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const blob = new Blob([byteNumbers], { type: doc.mime || "application/pdf" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", doc.file_name || `${doc.erapp_id}.pdf`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Failed to download PDF:", e);
      alert("Unable to decode PDF file.");
    }
  };

  const handleDirectDownload = async (item: IssuerRequestItem) => {
    const session = getAuthSession();
    if (!session?.accessToken) return;

    setDownloadingId(item.erapp_id);
    try {
      const doc = await fetchIssuerDocument(session.accessToken, item.erapp_id);
      triggerPdfDownload(doc);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to download PDF.");
    } finally {
      setDownloadingId(null);
    }
  };

  const handleExportCsv = () => {
    if (filteredRecords.length === 0) {
      alert("No issuer records available to export.");
      return;
    }

    const headers = [
      "Sr. No",
      "Erapp ID",
      "Doc Name",
      "Doc Type",
      "Name",
      "Status",
      "Date",
    ];

    const escapeCsv = (val?: string | number | null) => {
      if (val === null || val === undefined) return '""';
      return `"${String(val).replace(/"/g, '""')}"`;
    };

    const csvRows = [
      headers.join(","),
      ...filteredRecords.map((item, idx) =>
        [
          escapeCsv(idx + 1),
          escapeCsv(item.erapp_id),
          escapeCsv(item.doc_label),
          escapeCsv(item.doc_type),
          escapeCsv(item.full_name),
          escapeCsv(item.status.toUpperCase()),
          escapeCsv(formatDateTime(item.created_at)),
        ].join(",")
      ),
    ];

    const blob = new Blob(["\uFEFF" + csvRows.join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStr = new Date().toISOString().split("T")[0];
    link.href = url;
    link.setAttribute("download", `Issuer_Requests_Report_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-2 mx-auto space-y-3 animate-fade-in font-manrope">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-[19px] sm:text-[20px] font-extrabold text-[#10142d] tracking-tight flex items-center gap-2">
            <Database size={20} className="text-[#0089CF] shrink-0" />
            <span>Issuer Panel</span>
          </h2>
          <p className="text-[12px] font-semibold text-text-mid mt-0.5">
            Read-only overview of issued Entity Locker requests and generated certificates
          </p>
        </div>

        <button
          onClick={loadIssuerData}
          disabled={isLoading}
          className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-1.5 border border-[#e3e4ee] hover:bg-neutral-50 rounded-[10px] text-[12px] font-bold text-[#10142d] bg-white transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw size={13} className={isLoading ? "animate-spin text-[#0089CF]" : "text-text-mid"} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-[12px] text-red-700 text-[12.5px] font-semibold">
          <AlertCircle size={16} className="shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: "Total Requests",
            value: summary.total,
            icon: FileText,
            color: "text-blue-600",
            bg: "bg-blue-50",
          },
          {
            label: "Success",
            value: summary.success,
            icon: CheckCircle2,
            color: "text-emerald-600",
            bg: "bg-emerald-50",
          },
          {
            label: "Pending",
            value: summary.pending,
            icon: Clock,
            color: "text-orange-500",
            bg: "bg-orange-50",
          },
          {
            label: "Failed",
            value: summary.failed,
            icon: XCircle,
            color: "text-red-500",
            bg: "bg-red-50",
          },
        ].map((card, idx) => (
          <div
            key={idx}
            className="bg-white border border-[#e3e4ee] rounded-[16px] p-4 flex flex-col justify-between shadow-[0_2px_8px_rgba(18,22,46,0.015)]"
          >
            <div className="flex items-center gap-2.5">
              <div className={`w-9 h-9 rounded-[10px] ${card.bg} ${card.color} flex items-center justify-center shrink-0`}>
                <card.icon size={16} />
              </div>
              <span className="text-[10.5px] font-bold text-text-mid uppercase tracking-wide leading-tight">
                {card.label}
              </span>
            </div>
            <div className="mt-3">
              <span className="text-[20px] font-extrabold text-[#10142d] leading-none">
                {isLoading ? "..." : card.value.toLocaleString()}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Main Table Card */}
      <div className="bg-white border border-[#e3e4ee] rounded-[16px] p-4 sm:p-5 shadow-[0_2px_12px_rgba(18,22,46,0.03)] space-y-4">
        {/* Filters Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            {/* DD/MM/YYYY Calendar Filter */}
            <div className="flex items-center gap-1.5 px-2.5 h-[38px] border border-[#e3e4ee] rounded-[10px] bg-white text-[12px] font-semibold text-[#10142d]">
              <Calendar size={14} className="text-text-mid shrink-0" />
              <div className="relative flex items-center px-1 h-full cursor-pointer">
                <span className={`text-[12px] font-bold whitespace-nowrap ${startDate ? "text-[#10142d]" : "text-[#9094a8]"}`}>
                  {formatFilterDateDisplay(startDate)}
                </span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  onClick={(e) => {
                    const el = e.currentTarget as HTMLInputElement & { showPicker?: () => void };
                    el.showPicker?.();
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  title="From Date (DD/MM/YYYY)"
                />
              </div>
              <span className="text-[#9094a8] text-[11px] font-bold">to</span>
              <div className="relative flex items-center px-1 h-full cursor-pointer">
                <span className={`text-[12px] font-bold whitespace-nowrap ${endDate ? "text-[#10142d]" : "text-[#9094a8]"}`}>
                  {formatFilterDateDisplay(endDate)}
                </span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  onClick={(e) => {
                    const el = e.currentTarget as HTMLInputElement & { showPicker?: () => void };
                    el.showPicker?.();
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  title="To Date (DD/MM/YYYY)"
                />
              </div>
              {(startDate || endDate) && (
                <button
                  onClick={() => {
                    setStartDate("");
                    setEndDate("");
                  }}
                  className="p-1 text-neutral-400 hover:text-red-500 rounded transition-colors cursor-pointer"
                  title="Clear Date Filter"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Status Filter */}
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 h-[38px] border border-[#e3e4ee] rounded-[10px] text-[12.5px] font-bold text-[#10142d] bg-white outline-none cursor-pointer"
            >
              <option value="All Status">All Status</option>
              <option value="success">Success</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>

            {/* Dynamic Document Type Filter */}
            <select
              value={selectedDocType}
              onChange={(e) => setSelectedDocType(e.target.value)}
              className="px-3 h-[38px] border border-[#e3e4ee] rounded-[10px] text-[12.5px] font-bold text-[#10142d] bg-white outline-none cursor-pointer"
            >
              <option value="All Document Type">All Document Type</option>
              {availableDocTypes.map((dt) => (
                <option key={dt} value={dt}>
                  {dt}
                </option>
              ))}
            </select>

            {/* Search Input */}
            <div className="relative flex items-center flex-1 min-w-[200px] max-w-sm h-[38px] border border-[#e3e4ee] rounded-[10px] focus-within:border-[#0089CF] bg-white">
              <Search size={15} className="absolute left-3 text-text-mid" />
              <input
                type="text"
                placeholder="Search Erapp ID, Name, Doc Type..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-full pl-9 pr-3 text-[12.5px] font-semibold text-[#10142d] placeholder-[#9094a8] bg-transparent border-0 outline-none"
              />
            </div>
          </div>

          {/* Export Button */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCsv}
              className="flex items-center gap-2 px-3.5 h-[38px] border border-[#e3e4ee] rounded-[10px] text-[12.5px] font-bold text-[#10142d] hover:bg-neutral-50 cursor-pointer bg-white transition-colors"
              title="Export Filtered Issuer Records to CSV"
            >
              <DownloadCloud size={14} />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Responsive Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-[#e3e4ee] text-[11px] font-bold text-text-mid uppercase text-left whitespace-nowrap">
                <th className="py-3 px-3">Sr. No</th>
                <th className="py-3 px-3">Erapp ID</th>
                <th className="py-3 px-3">Doc Name</th>
                <th className="py-3 px-3">Doc Type</th>
                <th className="py-3 px-3">Name</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f5f9]">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-text-mid font-semibold">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw size={24} className="animate-spin text-[#0089CF]" />
                      <span>Loading Issuer Panel records...</span>
                    </div>
                  </td>
                </tr>
              ) : paginatedRecords.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-text-mid font-semibold">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <FileText size={28} className="text-neutral-300" />
                      <span>No issuer records found matching your filter criteria.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((item, idx) => (
                  <tr
                    key={`${item.erapp_id}-${item.id}`}
                    className="text-[12.5px] font-semibold text-[#10142d] hover:bg-neutral-50 transition-colors"
                  >
                    <td className="py-3 px-3 text-[#5e6272]">
                      {(currentPage - 1) * PAGE_SIZE + idx + 1}
                    </td>
                    <td className="py-3 px-3 font-extrabold text-[#0089CF] whitespace-nowrap">
                      {item.erapp_id}
                    </td>
                    <td className="py-3 px-3 font-bold text-[#10142d]">{item.doc_label}</td>
                    <td className="py-3 px-3 text-[#5e6272] whitespace-nowrap">{item.doc_type}</td>
                    <td className="py-3 px-3 font-bold text-[#10142d]">{item.full_name}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded-[6px] capitalize ${getStatusBadge(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[#5e6272] whitespace-nowrap">
                      {formatDateTime(item.created_at)}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          disabled={!item.has_document}
                          onClick={() => handleViewDocument(item)}
                          className={`p-1.5 rounded-md hover:bg-neutral-100 transition-colors cursor-pointer shrink-0 ${
                            !item.has_document
                              ? "text-neutral-300 pointer-events-none"
                              : "text-[#5e6272] hover:text-[#0089CF]"
                          }`}
                          title={item.has_document ? "View Document PDF" : "PDF Not Available"}
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          disabled={!item.has_document || downloadingId === item.erapp_id}
                          onClick={() => handleDirectDownload(item)}
                          className={`p-1.5 rounded-md hover:bg-neutral-100 transition-colors cursor-pointer shrink-0 ${
                            !item.has_document
                              ? "text-neutral-300 pointer-events-none"
                              : "text-[#5e6272] hover:text-[#0089CF]"
                          }`}
                          title={item.has_document ? "Download PDF" : "PDF Not Available"}
                        >
                          {downloadingId === item.erapp_id ? (
                            <RefreshCw size={15} className="animate-spin text-[#0089CF]" />
                          ) : (
                            <Download size={15} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!isLoading && filteredRecords.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between border-t border-[#f1f5f9] pt-3 text-[12px] font-bold text-[#5e6272] gap-2">
            <span>
              Showing {(currentPage - 1) * PAGE_SIZE + 1} to{" "}
              {Math.min(currentPage * PAGE_SIZE, filteredRecords.length)} of {filteredRecords.length} entries
              {filteredRecords.length !== records.length && ` (filtered from ${records.length} total)`}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="w-7 h-7 rounded-lg border border-[#e3e4ee] hover:bg-neutral-50 flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="Previous Page"
              >
                <ChevronLeft size={14} />
              </button>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                .slice(Math.max(0, currentPage - 3), currentPage + 2)
                .map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-7 h-7 rounded-lg text-[11.5px] font-bold flex items-center justify-center transition-all ${
                      currentPage === page
                        ? "bg-[#0089CF] text-white shadow-xs"
                        : "border border-[#e3e4ee] hover:bg-neutral-50 text-[#10142d] cursor-pointer"
                    }`}
                  >
                    {page}
                  </button>
                ))}
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="w-7 h-7 rounded-lg border border-[#e3e4ee] hover:bg-neutral-50 flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="Next Page"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* PDF Preview Modal */}
      {isPreviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-6">
          <div className="bg-white rounded-[18px] border border-[#e3e4ee] w-full max-w-4xl h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e3e4ee]">
              <div>
                <h3 className="text-[15px] font-extrabold text-[#10142d]">
                  {activeDoc ? `${activeDoc.doc_label} (${activeDoc.erapp_id})` : "Issuer Document Preview"}
                </h3>
                {activeDoc && (
                  <p className="text-[11.5px] font-semibold text-text-mid">
                    Entity: {activeDoc.full_name} • Type: {activeDoc.doc_type}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {activeDoc && (
                  <button
                    onClick={() => triggerPdfDownload(activeDoc)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0089CF] hover:bg-[#0072ad] text-white text-[12px] font-bold cursor-pointer transition-colors"
                  >
                    <Download size={14} />
                    <span>Download PDF</span>
                  </button>
                )}
                <button
                  onClick={() => {
                    setIsPreviewOpen(false);
                    setActiveDoc(null);
                  }}
                  className="p-1.5 rounded-lg hover:bg-neutral-100 text-[#5e6272] cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-neutral-100 p-3 overflow-hidden flex items-center justify-center">
              {loadingDoc ? (
                <div className="flex flex-col items-center gap-2 text-[#0089CF] font-bold text-[13px]">
                  <RefreshCw size={24} className="animate-spin" />
                  <span>Loading PDF document...</span>
                </div>
              ) : docError ? (
                <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-[13px] font-semibold">
                  <AlertCircle size={18} />
                  <span>{docError}</span>
                </div>
              ) : previewBlobUrl ? (
                <iframe
                  src={previewBlobUrl}
                  title="Issuer Document Preview"
                  className="w-full h-full rounded-xl border border-[#e3e4ee] bg-white"
                />
              ) : (
                <span className="text-[13px] font-semibold text-text-mid">
                  Unable to render PDF preview.
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
