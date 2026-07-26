import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../../services/api';
import { setCookie } from '../../../../utils/cookie';
import type { ApiResponse, LoginResponse } from '../../types';

export interface LoginCredentials {
  email: string;
  password?: string;
}

const loginFn = async (credentials: LoginCredentials): Promise<ApiResponse<LoginResponse>> => {
  // Call the actual Spring Boot auth endpoint
  return api.post('/auth/login', credentials);
};

export const useLogin = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: loginFn,
    onSuccess: (response) => {
      const { token, refreshToken } = response.result;
      if (token) {
        setCookie('token', token);
      }
      if (refreshToken) {
        setCookie('refreshToken', refreshToken);
      }
      // Invalidate the user profile query to fetch new credentials automatically
      queryClient.invalidateQueries({ queryKey: ['auth', 'user'] });
    },
  });
};
