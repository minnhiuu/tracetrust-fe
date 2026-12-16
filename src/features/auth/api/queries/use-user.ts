import { useQuery } from '@tanstack/react-query';
import authService from '../../../../services/auth';
import { getCookie } from '../../../../utils/cookie';
import { getCurrentUserSession } from '../../../../auth/access-control';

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
      const session = getCurrentUserSession();
      if (!session) {
        throw new Error('Missing organization mapping');
      }
      return {
        code: 1000,
        message: 'Current user session',
        result: {
          id: session.email,
          username: session.email,
          email: session.email,
          fullName: session.email,
          role: session.fabricMspId,
          organizationCode: session.organizationCode,
          fabricMspId: session.fabricMspId,
        },
      };
    },
    enabled: !!token,
    retry: false,
    staleTime: 1000 * 60 * 10,
  });
};
