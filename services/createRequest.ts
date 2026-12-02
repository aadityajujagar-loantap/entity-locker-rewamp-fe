import { getPortalApiBaseUrl, handleUnauthorizedStatus } from "@/lib/auth";

export interface GenerateAuthUrlParams {
  entity_id?: string;
  entity_name?: string;
  entity_type?: string;
  entity_mobile?: string;
  entity_email?: string;
  doi?: string;
  entitylockerid?: string;
  dl_flow?: string;
  acr?: string;
  purpose?: string;
  doc_category?: string;
  notes?: string;
  consent_valid_till?: number;
}

export interface AuthUrlData {
  authorization_url: string;
  state?: string | null;
  code_challenge?: string | null;
  consent_created_at?: string | null;
  consent_valid_till?: string | null;
  [key: string]: unknown;
}

export interface GenerateAuthUrlApiResponse {
  status: string;
  statusCode: number;
  responseData: AuthUrlData;
  success: boolean;
  message: string;
  meta?: {
    timestamp?: string;
    request_id?: string;
  };
}

export class GenerateAuthUrlApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode?: number,
    public readonly errors?: Record<string, string[]>
  ) {
    super(message);
    this.name = "GenerateAuthUrlApiError";
  }
}

export async function generateAuthorizationUrl(
  params: GenerateAuthUrlParams,
  accessToken: string
): Promise<AuthUrlData> {
  const baseUrl = getPortalApiBaseUrl();
  const queryParts: string[] = [];

  if (params.entity_id) {
    queryParts.push(`entity_id=${encodeURIComponent(params.entity_id)}`);
  }
  if (params.entity_name) {
    queryParts.push(`entity_name=${encodeURIComponent(params.entity_name)}`);
  }
  if (params.entity_type) {
    queryParts.push(`entity_type=${encodeURIComponent(params.entity_type)}`);
  }
  if (params.entity_mobile) {
    queryParts.push(`entity_mobile=${encodeURIComponent(params.entity_mobile)}`);
  }
  if (params.entity_email) {
    queryParts.push(`entity_email=${encodeURIComponent(params.entity_email)}`);
  }
  if (params.doi) {
    queryParts.push(`doi=${encodeURIComponent(params.doi)}`);
  }
  if (params.entitylockerid) {
    queryParts.push(`entitylockerid=${encodeURIComponent(params.entitylockerid)}`);
  }
  if (params.dl_flow) {
    queryParts.push(`dl_flow=${encodeURIComponent(params.dl_flow)}`);
  }
  if (params.acr) {
    queryParts.push(`acr=${encodeURIComponent(params.acr)}`);
  }
  if (params.purpose) {
    queryParts.push(`purpose=${encodeURIComponent(params.purpose)}`);
  }

  if (params.doc_category) {
    queryParts.push(`doc_category=${encodeURIComponent(params.doc_category)}`);
  }
  if (params.notes) {
    queryParts.push(`notes=${encodeURIComponent(params.notes)}`);
  }

  if (params.consent_valid_till) {
    queryParts.push(`consent_valid_till=${encodeURIComponent(String(params.consent_valid_till))}`);
  }

  const url = `${baseUrl}/providers/entity-locker/authorization-url?${queryParts.join("&")}`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (handleUnauthorizedStatus(response.status)) {
    throw new GenerateAuthUrlApiError("Session expired or unauthorized. Redirecting to login...", response.status);
  }

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    let errorMsg = `Error ${response.status}: Failed to generate authorization URL.`;
    let fieldErrors: Record<string, string[]> | undefined = undefined;

    if (payload && typeof payload === "object") {
      const obj = payload as Record<string, unknown>;
      if (typeof obj.message === "string" && obj.message.trim()) {
        errorMsg = obj.message;
      }
      if (obj.errors && typeof obj.errors === "object") {
        fieldErrors = obj.errors as Record<string, string[]>;
      }
    }
    throw new GenerateAuthUrlApiError(errorMsg, response.status, fieldErrors);
  }

  const apiRes = payload as GenerateAuthUrlApiResponse;
  if (!apiRes || !apiRes.responseData) {
    throw new GenerateAuthUrlApiError("Invalid response format received from authorization url endpoint.");
  }

  return apiRes.responseData;
}
