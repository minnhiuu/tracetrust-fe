import { useQuery } from '@tanstack/react-query';
import { api } from '../../../../services/api';
import { getCookie } from '../../../../utils/cookie';
import { parseJwt } from '../../../../utils/jwt';
import type { ApiResponse, User } from '../../types';

export const getUserProfile = async (token: string): Promise<ApiResponse<User>> => {
  // Call introspect to check validity
  const introspectRes = await api.post<{ token: string }, ApiResponse<{ valid: boolean }>>(
    '/auth/verify',
    {
      token,
    },
  );

  if (!introspectRes.result.valid) {
    throw new Error('Invalid token');
  }

  const claims = parseJwt(token);
  const email = claims?.sub || 'user@example.com';

  return {
    code: 1000,
    result: {
      id: claims?.jti || '1',
      username: email,
      email: email,
      fullName: email.split('@')[0],
      role: 'ADMIN_ROLE',
    },
  };
};

export const useUserQuery = () => {
  const token = getCookie('token');

  return useQuery({
    queryKey: ['auth', 'user'],
    queryFn: () => getUserProfile(token || ''),
    enabled: !!token,
    retry: false,
    staleTime: 1000 * 60 * 10,
  });
};
