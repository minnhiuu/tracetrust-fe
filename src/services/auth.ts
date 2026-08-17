import api from './api';
import type { ApiResponse, User, LoginResponse } from '../features/auth/types';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  email: string;
  password: string;
  fullName?: string;
  role?: string;
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<ApiResponse<LoginResponse>> {
    return api.post<any, ApiResponse<LoginResponse>>('/auth/login', credentials);
  },

  async register(credentials: RegisterCredentials): Promise<ApiResponse<User>> {
    return api.post<any, ApiResponse<User>>('/auth/register', credentials);
  },

  async verifyToken(token: string): Promise<ApiResponse<{ valid: boolean }>> {
    return api.post<any, ApiResponse<{ valid: boolean }>>('/auth/verify', { token });
  },

  async getUserProfile(): Promise<ApiResponse<User>> {
    return api.get<any, ApiResponse<User>>('/auth/me');
  },
};

export default authService;
