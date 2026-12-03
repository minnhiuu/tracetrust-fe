import { useMutation, useQueryClient } from '@tanstack/react-query';
import authService, { type LoginCredentials } from '../../../../services/auth';
import { setCookie } from '../../../../utils/cookie';
import { parseJwt } from '../../../../utils/jwt';

export const useLogin = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (credentials: LoginCredentials) => authService.login(credentials),
    onSuccess: (response) => {
      const token = response?.result?.token;
      const refreshToken = response?.result?.refreshToken;
      const accountId = response?.result?.accountId;
      const email = response?.result?.email;
      const fullName = response?.result?.fullName;
      const organizationId = response?.result?.organizationId;
      const organizationCode = response?.result?.organizationCode;
      const roleInOrganization = response?.result?.roleInOrganization;
      const fabricMspId = response?.result?.fabricMspId;
      const smartCaStatus = response?.result?.smartCaStatus;
      if (token) {
        setCookie('token', token, 7);
        const payload = parseJwt(token);
        if (email || payload?.sub) {
          setCookie('email', email || payload.sub, 7);
        }
      }
      if (fullName) {
        setCookie('fullName', fullName, 7);
      }
      if (refreshToken) {
        setCookie('refreshToken', refreshToken);
      }
      if (accountId) {
        setCookie('accountId', accountId, 7);
      }
      if (organizationId) {
        setCookie('organizationId', organizationId, 7);
      }
      if (organizationCode) {
        setCookie('organizationCode', organizationCode, 7);
      }
      if (roleInOrganization) {
        setCookie('roleInOrganization', roleInOrganization, 7);
      }
      if (fabricMspId) {
        setCookie('fabricMspId', fabricMspId, 7);
      }
      if (smartCaStatus) {
        setCookie('smartCaStatus', smartCaStatus, 7);
      }
      queryClient.invalidateQueries({ queryKey: ['auth', 'user'] });
    },
  });
};

export type { LoginCredentials };
