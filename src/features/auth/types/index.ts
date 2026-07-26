import type { ApiResponse } from '../../../types';

export interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: string;
}

export interface LoginResponse {
  token: string;
  refreshToken?: string;
  user?: User;
}

export type { ApiResponse };
