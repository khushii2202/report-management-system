import { Role } from "./user";

export interface AccessibleTenant {
  tenantId: string;
  tenantName: string;
  role: Role;
}

export interface User {
  id: string;
  email: string;
  role: Role;
  tenantId: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken?: string;
  accessibleTenants: AccessibleTenant[];
}
