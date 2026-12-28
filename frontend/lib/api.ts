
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

// Track retried requests
interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

// Shared refresh promise prevents multiple simultaneous refresh calls
let refreshPromise: Promise<void> | null = null;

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
      // Reuse an existing refresh request if one is already running
      if (!refreshPromise) {
        refreshPromise = refreshApi
          .post("/auth/refresh")
          .then(() => undefined)
          .finally(() => {
            refreshPromise = null;
          });
      }

      await refreshPromise;

      // Retry original request after successful refresh
      return api(originalRequest);

    } catch (refreshError: unknown) {
      const refreshStatus = axios.isAxiosError(refreshError)
        ? refreshError.response?.status
        : undefined;

      // Redirect only when refresh token is actually unauthorized.
      // Do not redirect on 429, 500, network errors, etc.
      if (
        refreshStatus === 401 &&
        typeof window !== "undefined" &&
        window.location.pathname !== "/login"
      ) {
        window.location.assign(new URL("/login", window.location.origin).toString());
      }

      return Promise.reject(refreshError);
    }
  }
);

export default api;
