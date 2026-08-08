import axios, { AxiosRequestConfig, AxiosError } from 'axios';
import { useAuthStore } from '../store/authStore';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1',
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  const { accessToken, tenant } = useAuthStore.getState();

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  const authRoutes = ['/auth/login', '/auth/register', '/auth/refresh'];
  const isAuthRoute = config.url && authRoutes.some((route) => config.url?.includes(route));

  if (tenant?.id && !isAuthRoute) {
    config.headers['X-Tenant-ID'] = tenant.id;
  }

  return config;
});

// TODO: 401 refresh-and-retry logic goes here
// apiClient.interceptors.response.use(
//   (response) => response,
//   async (error) => { ... }
// );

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
      const message = error.response.data?.message || 'An unexpected error occurred';
      const statusCode = error.response.status;
      
      throw { message, statusCode } as ApiError;
    }
    
    throw { message: 'Network error or unreachable server', statusCode: 500 } as ApiError;
  }
}
