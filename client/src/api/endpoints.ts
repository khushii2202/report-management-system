export const HTTP = Object.freeze({
  GET: "GET",
  PUT: "PUT",
  POST: "POST",
  PATCH: "PATCH",
  DELETE: "DELETE",
});

export const API_ENDPOINTS = {
  LOGIN: "/auth/login",
  LOGOUT: "/auth/logout",
  REGISTER: "/auth/register",
  REFRESH: "/auth/refresh",
  ACCEPT_INVITE: "/auth/accept-invite",
  SWITCH_TENANT: "/auth/switch-tenant",
  INVITE_USER: "/users/invite",
  FILES: "/files",
  FILE_UPLOAD: "/files/upload",
  FILE_DOWNLOAD: (id: string) => `/files/${id}/download`,
  FILE_STATUS: (id: string) => `/files/${id}/status`,
} as const;
