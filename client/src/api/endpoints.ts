export const HTTP = Object.freeze({
  GET: "GET",
  PUT: "PUT",
  POST: "POST",
  PATCH: "PATCH",
  DELETE: "DELETE",
});

export const API_ENDPOINTS = {
  LOGIN: "/auth/login",
  REGISTER: "/auth/register",
  REFRESH: "/auth/refresh",
  ACCEPT_INVITE: "/auth/accept-invite",
  SWITCH_TENANT: "/auth/switch-tenant",
  INVITE_USER: "/users/invite",
} as const;
