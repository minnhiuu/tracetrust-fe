import { useMutation, useQueryClient } from '@tanstack/react-query';
import authService, { type LoginCredentials } from '../../../../services/auth';
import { setCookie } from '../../../../utils/cookie';

export const useLogin = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (credentials: LoginCredentials) => authService.login(credentials),
    onSuccess: (response) => {
      const token = response?.result?.token;
      const refreshToken = response?.result?.refreshToken;
      if (token) {
        setCookie('token', token, 7);
      }
      if (refreshToken) {
        setCookie('refreshToken', refreshToken);
      }
      queryClient.invalidateQueries({ queryKey: ['auth', 'user'] });
    },
  });
};

export type { LoginCredentials };
