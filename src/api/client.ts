import axios from "axios";
import { config } from "../config";
import { useAuthStore } from "../stores/authStore";

export const apiClient = axios.create({
  baseURL: config.apiBaseUrl,
  // Do not set a global Content-Type header here. Setting
  // "Content-Type" globally can force a CORS preflight (OPTIONS)
  // for simple GET requests on some browsers/servers. Let
  // axios set the appropriate header per-request when a body
  // is present (e.g. POST/PUT), or set it explicitly on calls
  // that need it.
});

// Attach access token to every request
apiClient.interceptors.request.use((req) => {
  const token = useAuthStore.getState().tokens?.access_token;
  if (token) req.headers.Authorization = `Bearer ${token}`;
  return req;
});

// Auto-refresh on 401
apiClient.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refresh_token = useAuthStore.getState().tokens?.refresh_token;
      if (!refresh_token) {
        useAuthStore.getState().logout();
        window.location.href = "/login";
        return Promise.reject(error);
      }
      try {
        const { data } = await axios.post(`${config.apiBaseUrl}/auth/refresh`, { refresh_token });
        if (data.access_token) {
          useAuthStore.getState().updateTokens({ ...useAuthStore.getState().tokens!, access_token: data.access_token });
          original.headers.Authorization = `Bearer ${data.access_token}`;
          return apiClient(original);
        } else {
           throw new Error("No token returned");
        }
      } catch (err) {
         useAuthStore.getState().logout();
         window.location.href = "/login";
         return Promise.reject(err);
      }
    }
    return Promise.reject(error);
  }
);
