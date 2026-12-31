
import axios, { InternalAxiosRequestConfig } from "axios";

// Main API instance
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Separate instance for refreshing tokens
const refreshApi = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Separate instance for fetching CSRF token
const csrfApi = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api",
  withCredentials: true,
});

// Track retried requests
interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

// Shared refresh promise
let refreshPromise: Promise<void> | null = null;

// Shared CSRF request promise
let csrfPromise: Promise<string> | null = null;

// Fetch CSRF token
const getCSRFToken = async (): Promise<string> => {
  if (!csrfPromise) {
    csrfPromise = csrfApi
      .get("/auth/csrf-token", {
        headers: {
          Accept: "application/json",
        },
      })
      .then((response) => {
        const token = response.data?.csrfToken;

        if (typeof token !== "string" || !token) {
          throw new Error("Unable to obtain CSRF token.");
        }

        return token;
      })
      .finally(() => {
        csrfPromise = null;
      });
  }

  return csrfPromise;
};

// Attach CSRF token to unsafe requests
api.interceptors.request.use(
  async (config) => {
    const safeMethods = ["get", "head", "options"];
    const method = (config.method || "get").toLowerCase();

    if (!safeMethods.includes(method)) {
      const token = await getCSRFToken();

      config.headers.set("X-CSRF-Token", token);
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Handle expired access tokens
api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config as RetryConfig | undefined;

    if (!originalRequest || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    const requestUrl = originalRequest.url || "";

    // Do not refresh login, signup, refresh or logout requests
    const excludedUrls = [
      "/auth/login",
      "/auth/signup",
      "/auth/refresh",
      "/auth/logout",
    ];

    if (
      originalRequest._retry ||
      excludedUrls.some((url) => requestUrl.includes(url))
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      if (!refreshPromise) {
        refreshPromise = (async () => {
          const token = await getCSRFToken();

          await refreshApi.post(
            "/auth/refresh",
            {},
            {
              headers: {
                "X-CSRF-Token": token,
              },
            }
          );
        })().finally(() => {
          refreshPromise = null;
        });
      }

      await refreshPromise;

      // Retry original request
      return api(originalRequest);

    } catch (refreshError: unknown) {
      const refreshStatus = axios.isAxiosError(refreshError)
        ? refreshError.response?.status
        : undefined;

      if (
        refreshStatus === 401 &&
        typeof window !== "undefined" &&
        window.location.pathname !== "/login"
      ) {
        window.location.assign(
          new URL("/login", window.location.origin).toString()
        );
      }

      return Promise.reject(refreshError);
    }
  }
);

export default api;
