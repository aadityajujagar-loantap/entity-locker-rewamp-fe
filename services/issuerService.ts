import { getPortalApiBaseUrl, handleUnauthorizedStatus } from "@/lib/auth";

export interface IssuerSummary {
  total: number;
  success: number;
  pending: number;
  failed: number;
}

export interface IssuerRequestItem {
  id: number;
  erapp_id: string;
  document_uri?: string | null;
  org_id?: string | null;
  doc_type: string;
  doc_label: string;
  full_name: string;
  status: "success" | "pending" | "failed" | string;
  has_document: boolean;
  created_at?: string | null;
}

export interface IssuerRequestsResponseData {
  summary: IssuerSummary;
  records: IssuerRequestItem[];
}

export interface IssuerDocumentData {
  erapp_id: string;
  doc_type: string;
  doc_label: string;
  full_name: string;
  status: string;
  mime: string;
  file_name: string;
  base64_content: string;
  created_at?: string | null;
}

export interface IssuerFilters {
  status?: string;
  doc_type?: string;
  from_date?: string;
  to_date?: string;
  search?: string;
}

export async function fetchIssuerRequests(
  accessToken: string,
  filters?: IssuerFilters
): Promise<IssuerRequestsResponseData> {
  const baseUrl = getPortalApiBaseUrl();
  const queryParts: string[] = [];

  if (filters?.status && filters.status !== "All Status") {
    queryParts.push(`status=${encodeURIComponent(filters.status.toLowerCase())}`);
  }
  if (filters?.doc_type && filters.doc_type !== "All Document Type") {
    queryParts.push(`doc_type=${encodeURIComponent(filters.doc_type)}`);
  }
  if (filters?.from_date) {
    queryParts.push(`from_date=${encodeURIComponent(filters.from_date)}`);
  }
  if (filters?.to_date) {
    queryParts.push(`to_date=${encodeURIComponent(filters.to_date)}`);
  }
  if (filters?.search && filters.search.trim()) {
    queryParts.push(`search=${encodeURIComponent(filters.search.trim())}`);
  }

  const url = `${baseUrl}/issuer/requests${queryParts.length > 0 ? `?${queryParts.join("&")}` : ""}`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (handleUnauthorizedStatus(response.status)) {
    throw new Error("Session expired or unauthorized. Redirecting to login...");
  }

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    let errorMsg = `Error ${response.status}: Failed to fetch issuer requests.`;
    if (payload && typeof payload === "object" && "message" in payload && typeof payload.message === "string") {
      errorMsg = payload.message;
    }
    throw new Error(errorMsg);
  }

  const obj = payload as { responseData?: IssuerRequestsResponseData };
  if (!obj || !obj.responseData) {
    throw new Error("Invalid response format received from issuer requests endpoint.");
  }

  return obj.responseData;
}

export async function fetchIssuerDocument(
  accessToken: string,
  erappId: string
): Promise<IssuerDocumentData> {
  const baseUrl = getPortalApiBaseUrl();
  const url = `${baseUrl}/issuer/document?erapp_id=${encodeURIComponent(erappId)}`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (handleUnauthorizedStatus(response.status)) {
    throw new Error("Session expired or unauthorized. Redirecting to login...");
  }

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    let errorMsg = `Error ${response.status}: Failed to fetch issuer document.`;
    if (payload && typeof payload === "object" && "message" in payload && typeof payload.message === "string") {
      errorMsg = payload.message;
    }
    throw new Error(errorMsg);
  }

  const obj = payload as { responseData?: IssuerDocumentData };
  if (!obj || !obj.responseData) {
    throw new Error("Invalid response format received from issuer document endpoint.");
  }

  return obj.responseData;
}
