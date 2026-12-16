import api from './api';
import type { AccountProfile, UpdateAccountProfilePayload } from '../types/account-profile';

interface ApiEnvelope<T> {
  result?: T;
}

function unwrapResult<T>(value: T | ApiEnvelope<T>): T {
  if (value && typeof value === 'object' && 'result' in value) {
    return (value as ApiEnvelope<T>).result as T;
  }
  return value as T;
}

export const accountProfileService = {
  async getCurrentAccount(): Promise<AccountProfile> {
    const res = await api.get<unknown, ApiEnvelope<AccountProfile>>('/accounts/me');
    return unwrapResult(res);
  },

  async updateCurrentAccount(payload: UpdateAccountProfilePayload): Promise<AccountProfile> {
    const res = await api.put<unknown, ApiEnvelope<AccountProfile>>('/accounts/me', payload);
    return unwrapResult(res);
  },
};

export default accountProfileService;
