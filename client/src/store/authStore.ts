import { create } from "zustand";
import { User, AuthResponse, Tenant } from "../types/auth";
import { makeRequest } from "../api/makeRequest";
import { HTTP, API_ENDPOINTS } from "../api/endpoints";
import { useLoadingStore } from "./loadingStore";

interface ActionPayload<T = any> {
  data?: T;
  successCallback?: () => void;
  errorCallback?: (error: any) => void;
}

interface AuthState {
  user: User | null;
  tenant: Tenant | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, accessToken: string, tenant: Tenant) => void;
  clearAuth: () => void;

  // Async actions
  login: (payload: ActionPayload<any>) => Promise<void>;
  register: (payload: ActionPayload<any>) => Promise<void>;
  refresh: (payload: ActionPayload<void>) => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  tenant: null,
  accessToken: null,
  isAuthenticated: false,

  setAuth: (user, accessToken, tenant) =>
    set({ user, accessToken, tenant, isAuthenticated: true }),
  clearAuth: () =>
    set({
      user: null,
      tenant: null,
      accessToken: null,
      isAuthenticated: false,
    }),

  login: async ({ data, successCallback, errorCallback }) => {
    useLoadingStore.getState().setLoading(true);
    try {
      const response = await makeRequest<{ data: AuthResponse }>({
        method: HTTP.POST,
        url: API_ENDPOINTS.LOGIN,
        data,
      });

      const { user, accessToken, tenant } = response.data;
      set({ user, accessToken, tenant, isAuthenticated: true });

      if (successCallback) successCallback();
    } catch (error) {
      if (errorCallback) errorCallback(error);
    } finally {
      useLoadingStore.getState().setLoading(false);
    }
  },

  register: async ({ data, successCallback, errorCallback }) => {
    useLoadingStore.getState().setLoading(true);
    try {
      const response = await makeRequest<{ data: AuthResponse }>({
        method: HTTP.POST,
        url: API_ENDPOINTS.REGISTER,
        data,
      });

      const { user, accessToken, tenant } = response.data;
      set({ user, accessToken, tenant, isAuthenticated: true });

      if (successCallback) successCallback();
    } catch (error) {
      if (errorCallback) errorCallback(error);
    } finally {
      useLoadingStore.getState().setLoading(false);
    }
  },

  refresh: async ({ successCallback, errorCallback }) => {
    // Note: Do not set global loading here because refresh runs on app boot quietly
    try {
      const response = await makeRequest<{ data: AuthResponse }>({
        method: HTTP.POST,
        url: API_ENDPOINTS.REFRESH,
      });

      const { user, accessToken, tenant } = response.data;
      set({ user, accessToken, tenant, isAuthenticated: true });

      if (successCallback) successCallback();
    } catch (error) {
      if (errorCallback) errorCallback(error);
    }
  },
}));
