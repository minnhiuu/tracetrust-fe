import { useQuery } from '@tanstack/react-query';
import authService from '../../../../services/auth';
import { getCookie } from '../../../../utils/cookie';

export const useUserQuery = () => {
  const token = getCookie('token');

  return useQuery({
    queryKey: ['auth', 'user'],
    queryFn: async () => {
      if (!token) throw new Error('No token found');
      const verifyRes = await authService.verifyToken(token);
      if (!verifyRes.result?.valid) {
        throw new Error('Invalid token');
      }
      return authService.getUserProfile(token);
    },
    enabled: !!token,
    retry: false,
    staleTime: 1000 * 60 * 10,
  });
};
