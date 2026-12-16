import type { ApiResponse } from '../../../types';

export interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: string;
  organizationId?: string;
  organizationCode?: string;
  roleInOrganization?: string;
  fabricMspId?: string;
  smartCaStatus?: string;
}

export interface LoginResponse {
  token: string;
  refreshToken?: string;
  accountId?: string;
  email?: string;
  fullName?: string;
  organizationId?: string;
  organizationCode?: string;
  roleInOrganization?: string;
  fabricMspId?: string;
  smartCaStatus?: string;
  user?: User;
}

export type { ApiResponse };
