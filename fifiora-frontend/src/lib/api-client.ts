function getApiBaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!url) {
    throw new Error("Missing NEXT_PUBLIC_API_BASE_URL in environment.");
  }
  const normalized = url.replace(/\/+$/, "");
  return normalized.endsWith("/api/v1")
    ? normalized
    : `${normalized}/api/v1`;
}

export class ApiError extends Error {
  status: number;
  data?: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const API_BASE_URL = getApiBaseUrl();
  const { body, headers, ...rest } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60_000);

  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;

  const adminToken =
    typeof window !== "undefined" && endpoint.startsWith("/admin")
      ? window.localStorage.getItem("fifiora_admin_token")
      : null;

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...rest,
    signal: rest.signal ?? controller.signal,
    credentials: "include",
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
      ...headers,
    },
    body: body
      ? isFormData
        ? (body as FormData)
        : JSON.stringify(body)
      : undefined,
  }).finally(() => clearTimeout(timeout));

  let data: unknown = null;
  const contentType = response.headers.get("content-type");

  if (contentType && contentType.includes("application/json")) {
    data = await response.json().catch(() => null);
  }

  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof (data as { message?: unknown }).message === "string"
        ? (data as { message: string }).message
        : response.statusText || "Request failed";

    throw new ApiError(message, response.status, data);
  }

  return data as T;
}