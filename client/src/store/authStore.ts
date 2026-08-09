import { create } from "zustand";
import { User, AuthResponse, AccessibleTenant } from "../types/auth";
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
  tenant: AccessibleTenant | null;
  accessibleTenants: AccessibleTenant[];
  accessToken: string | null;
  isAuthenticated: boolean;
  setAuth: (
    user: User,
    accessToken: string,
    accessibleTenants: AccessibleTenant[],
  ) => void;
  clearAuth: () => void;

  // Async actions
  logout: () => Promise<void>;
  login: (payload: ActionPayload<any>) => Promise<void>;
  register: (payload: ActionPayload<any>) => Promise<void>;
  refresh: (payload: ActionPayload<void>) => Promise<void>;
  acceptInvite: (payload: ActionPayload<any>) => Promise<void>;
  switchTenant: (payload: ActionPayload<{ tenantId: string }>) => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  tenant: null,
  accessibleTenants: [],
  accessToken: null,
  isAuthenticated: false,

  setAuth: (user, accessToken, accessibleTenants = []) => {
    const tenant =
      accessibleTenants.find((t) => t.tenantId === user.tenantId) || null;
    set({
      user,
      accessToken,
      tenant,
      accessibleTenants,
      isAuthenticated: true,
    });
  },
  clearAuth: () =>
    set({
      user: null,
      tenant: null,
      accessibleTenants: [],
      accessToken: null,
      isAuthenticated: false,
    }),

  logout: async () => {
    try {
      await makeRequest({
        method: HTTP.POST,
        url: API_ENDPOINTS.LOGOUT,
      });
    } catch (error) {
      console.error("Logout request failed", error);
    } finally {
      set({
        user: null,
        tenant: null,
        accessibleTenants: [],
        accessToken: null,
        isAuthenticated: false,
      });
    }
  },

  login: async ({ data, successCallback, errorCallback }) => {
    useLoadingStore.getState().setLoading(true);
    try {
      const response = await makeRequest<{ data: AuthResponse }>({
        method: HTTP.POST,
        url: API_ENDPOINTS.LOGIN,
        data,
      });

      const { user, accessToken, accessibleTenants } = response.data;
      const tenant =
        accessibleTenants.find((t) => t.tenantId === user.tenantId) || null;
      set({
        user,
        accessToken,
        tenant,
        accessibleTenants: accessibleTenants || [],
        isAuthenticated: true,
      });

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

      const { user, accessToken, accessibleTenants } = response.data;
      const tenant =
        accessibleTenants.find((t) => t.tenantId === user.tenantId) || null;
      set({
        user,
        accessToken,
        tenant,
        accessibleTenants: accessibleTenants || [],
        isAuthenticated: true,
      });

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

      const { user, accessToken, accessibleTenants } = response.data;
      const tenant =
        accessibleTenants.find((t) => t.tenantId === user.tenantId) || null;
      set({
        user,
        accessToken,
        tenant,
        accessibleTenants: accessibleTenants || [],
        isAuthenticated: true,
      });

      if (successCallback) successCallback();
    } catch (error) {
      if (errorCallback) errorCallback(error);
    }
  },

  acceptInvite: async ({ data, successCallback, errorCallback }) => {
    useLoadingStore.getState().setLoading(true);
    try {
      const response = await makeRequest<{ data: AuthResponse }>({
        method: HTTP.POST,
        url: API_ENDPOINTS.ACCEPT_INVITE,
        data,
      });

      const { user, accessToken, accessibleTenants } = response.data;
      const tenant =
        accessibleTenants.find((t) => t.tenantId === user.tenantId) || null;
      set({
        user,
        accessToken,
        tenant,
        accessibleTenants: accessibleTenants || [],
        isAuthenticated: true,
      });

      if (successCallback) successCallback();
    } catch (error) {
      if (errorCallback) errorCallback(error);
    } finally {
      useLoadingStore.getState().setLoading(false);
    }
  },

  switchTenant: async ({ data, successCallback, errorCallback }) => {
    useLoadingStore.getState().setLoading(true);
    try {
      const response = await makeRequest<{ data: AuthResponse }>({
        method: HTTP.POST,
        url: API_ENDPOINTS.SWITCH_TENANT,
        data,
      });

      const { user, accessToken, accessibleTenants } = response.data;
      const tenant =
        accessibleTenants.find((t) => t.tenantId === user.tenantId) || null;
      set({
        user,
        accessToken,
        tenant,
        accessibleTenants: accessibleTenants || [],
        isAuthenticated: true,
      });

      if (successCallback) successCallback();
    } catch (error) {
      if (errorCallback) errorCallback(error);
    } finally {
      useLoadingStore.getState().setLoading(false);
    }
  },
}));
