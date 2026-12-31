
const API_URL = process.env.NEXT_PUBLIC_API_URL;

const CSRF_ENDPOINT = "/auth/csrf-token";
const CSRF_TOKEN_TTL = 2 * 60 * 60 * 1000;

const AUTH_ENDPOINTS = [
  "/auth/signup",
  "/auth/login",
  "/auth/refresh",
  "/auth/logout",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/verify-email",
  "/auth/resend-verification-otp",
];

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

// CSRF token remains in memory, never localStorage.
let csrfToken: string | null = null;
let csrfTokenFetchedAt = 0;
let csrfTokenPromise: Promise<string> | null = null;

// Prevent simultaneous refresh requests.
let refreshPromise: Promise<boolean> | null = null;

function isSafeMethod(method?: string): boolean {
  return ["GET", "HEAD", "OPTIONS"].includes(
    (method || "GET").toUpperCase()
  );
}

// Validate token structure without comparing its timestamp
// against the device clock.
function isCSRFTokenValid(token: string | null): boolean {
  if (!token) return false;

  return /^\d{13}\.[a-f0-9]{64}\.[a-f0-9]{64}$/i.test(token);
}

// Cache expiry is based on when the token was received.
function isCachedCSRFTokenValid(): boolean {
  if (!isCSRFTokenValid(csrfToken)) return false;

  const age = Date.now() - csrfTokenFetchedAt;

  return age >= 0 && age < CSRF_TOKEN_TTL - 60_000;
}

// Shared CSRF token function used by both API clients.
export async function getCSRFToken(): Promise<string> {
  if (!API_URL) {
    throw new Error("API URL is not configured.");
  }

  if (isCachedCSRFTokenValid()) {
    return csrfToken!;
  }

  if (!csrfTokenPromise) {
    const tokenPromise = (async (): Promise<string> => {
      try {
        const response = await fetch(`${API_URL}${CSRF_ENDPOINT}`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        });

        const data = await response.json();

        if (
          !response.ok ||
          typeof data?.csrfToken !== "string" ||
          !isCSRFTokenValid(data.csrfToken)
        ) {
          throw new ApiError(
            data?.message || "Unable to initialize request security.",
            response.status || 500
          );
        }

        csrfToken = data.csrfToken;
        csrfTokenFetchedAt = Date.now();

        return data.csrfToken;
      } catch (error) {
        csrfToken = null;
        csrfTokenFetchedAt = 0;
        throw error;
      } finally {
        csrfTokenPromise = null;
      }
    })();

    csrfTokenPromise = tokenPromise;
  }

  return csrfTokenPromise;
}

async function sendRequest(
  endpoint: string,
  options: RequestInit
): Promise<Response> {
  if (!API_URL) {
    throw new Error("API URL is not configured.");
  }

  const headers = new Headers(options.headers);
  const method = (options.method || "GET").toUpperCase();

  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  headers.set("Accept", "application/json");

  if (!isSafeMethod(method)) {
    const token = await getCSRFToken();
    headers.set("X-CSRF-Token", token);
  }

  return fetch(`${API_URL}${endpoint}`, {
    ...options,
    method,
    headers,
    credentials: "include",
    cache: "no-store",
  });
}

// Retry only when the backend explicitly identifies a CSRF failure.
async function sendRequestWithCSRFRecovery(
  endpoint: string,
  options: RequestInit
): Promise<Response> {
  const response = await sendRequest(endpoint, options);

  if (response.status !== 403) {
    return response;
  }

  let errorData: { code?: string } | null = null;

  try {
    errorData = await response.clone().json();
  } catch {
    return response;
  }

  if (errorData?.code !== "CSRF_INVALID") {
    return response;
  }

  // Invalidate the old token and fetch a fresh one.
  csrfToken = null;
  csrfTokenFetchedAt = 0;
  csrfTokenPromise = null;

  // Retry exactly once.
  return sendRequest(endpoint, options);
}

function shouldRefresh(endpoint: string): boolean {
  return !AUTH_ENDPOINTS.some(
    (path) => endpoint === path || endpoint.startsWith(`${path}?`)
  );
}

async function refreshSession(): Promise<boolean> {
  if (!API_URL) {
    return false;
  }

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await sendRequestWithCSRFRecovery(
          "/auth/refresh",
          {
            method: "POST",
          }
        );

        return response.ok;
      } catch {
        return false;
      }
    })();
  }

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  let response = await sendRequestWithCSRFRecovery(endpoint, options);

  // Retry protected requests once after refreshing an expired access token.
  if (response.status === 401 && shouldRefresh(endpoint)) {
    const refreshed = await refreshSession();

    if (refreshed) {
      response = await sendRequestWithCSRFRecovery(endpoint, options);
    }
  }

  const contentType = response.headers.get("content-type");

  const data = contentType?.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    throw new ApiError(
      data?.message || "Something went wrong. Please try again.",
      response.status,
      data?.code
    );
  }

  return data as T;
}
