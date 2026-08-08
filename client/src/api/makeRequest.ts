import axios, { AxiosRequestConfig, AxiosError } from "axios";
import { useAuthStore } from "../store/authStore";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api/v1",
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  const { accessToken, tenant } = useAuthStore.getState();

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  const isAuthRoute = config.url?.startsWith("/auth/");

  if (tenant?.tenantId && !isAuthRoute) {
    config.headers["X-Tenant-ID"] = tenant.tenantId;
  }

  return config;
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token as string);
    }
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      // Don't intercept 401s that occur DURING the refresh itself
      if (originalRequest.url === "/auth/refresh") {
        useAuthStore.getState().clearAuth();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Trigger zustand refresh action (which sets the new token in state)
        await new Promise<void>((resolve, reject) => {
          useAuthStore.getState().refresh({
            successCallback: () => resolve(),
            errorCallback: (err) => reject(err),
          });
        });

        // Refresh was successful, grab the newly minted token from store
        const { accessToken } = useAuthStore.getState();

        processQueue(null, accessToken);

        // Retry the original request
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return apiClient(originalRequest);
      } catch (err) {
        processQueue(err, null);
        useAuthStore.getState().clearAuth();
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

export interface ApiError {
  statusCode: number;
  message: string;
}

export async function makeRequest<T>(config: AxiosRequestConfig): Promise<T> {
  try {
    const response = await apiClient.request<T>(config);
    return response.data;
  } catch (error) {
    if (error instanceof AxiosError && error.response) {
      // Assuming backend format: { status: 'error', message: '...' }
      const message =
        error.response.data?.message || "An unexpected error occurred";
      const statusCode = error.response.status;

      throw { message, statusCode } as ApiError;
    }

    throw {
      message: "Network error or unreachable server",
      statusCode: 500,
    } as ApiError;
  }
}
