import api from './api';
import type { Organization, UpdateOrganizationPayload } from '../types/organization';
import type { OrganizationType } from '../types/organization-registration';

interface ApiEnvelope<T> {
  result?: T;
}

function unwrapResult<T>(value: T | ApiEnvelope<T>): T {
  if (value && typeof value === 'object' && 'result' in value) {
    return (value as ApiEnvelope<T>).result as T;
  }
  return value as T;
}

export const organizationService = {
  async getOrganizations(type?: OrganizationType): Promise<Organization[]> {
    const query = type ? `?type=${encodeURIComponent(type)}` : '';
    const res = await api.get<unknown, ApiEnvelope<Organization[]>>(`/organizations${query}`);
    return unwrapResult(res) || [];
  },

  async getCurrentOrganization(): Promise<Organization> {
    const res = await api.get<unknown, ApiEnvelope<Organization>>('/organizations/me');
    return unwrapResult(res);
  },

  async updateCurrentOrganization(payload: UpdateOrganizationPayload): Promise<Organization> {
    const res = await api.put<unknown, ApiEnvelope<Organization>>('/organizations/me', payload);
    return unwrapResult(res);
  },
};

export default organizationService;
