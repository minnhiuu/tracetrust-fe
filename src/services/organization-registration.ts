import api from './api';
import type {
  ApproveOrganizationRegistrationPayload,
  CreateOrganizationRegistrationPayload,
  OrganizationRegistration,
  OrganizationRegistrationStatus,
  RejectOrganizationRegistrationPayload,
} from '../types/organization-registration';

interface ApiEnvelope<T> {
  result?: T;
}

function unwrapResult<T>(value: T | ApiEnvelope<T>): T {
  if (value && typeof value === 'object' && 'result' in value) {
    return (value as ApiEnvelope<T>).result as T;
  }
  return value as T;
}

export const organizationRegistrationService = {
  async create(
    payload: CreateOrganizationRegistrationPayload,
  ): Promise<OrganizationRegistration> {
    const res = await api.post<unknown, ApiEnvelope<OrganizationRegistration>>(
      '/organization-registrations',
      payload,
    );
    return unwrapResult(res);
  },

  async getRegistrations(
    status?: OrganizationRegistrationStatus | 'ALL',
  ): Promise<OrganizationRegistration[]> {
    const query = status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : '';
    const res = await api.get<unknown, ApiEnvelope<OrganizationRegistration[]>>(
      `/organization-registrations${query}`,
    );
    return unwrapResult(res) || [];
  },

  async approve(
    payload: ApproveOrganizationRegistrationPayload,
  ): Promise<OrganizationRegistration> {
    const res = await api.post<unknown, ApiEnvelope<OrganizationRegistration>>(
      `/organization-registrations/${payload.id}/approve`,
      {
        organizationCode: payload.organizationCode || undefined,
        accountPassword: payload.accountPassword || undefined,
        smartCaUserId: payload.smartCaUserId || undefined,
        smartCaCertificateSerial: payload.smartCaCertificateSerial || undefined,
        smartCaCertificateSubject: payload.smartCaCertificateSubject || undefined,
        smartCaCertificateIssuer: payload.smartCaCertificateIssuer || undefined,
        smartCaCertificateFingerprint: payload.smartCaCertificateFingerprint || undefined,
        smartCaStatus: payload.smartCaStatus || undefined,
        reviewNote: payload.reviewNote || undefined,
      },
    );
    return unwrapResult(res);
  },

  async reject(payload: RejectOrganizationRegistrationPayload): Promise<OrganizationRegistration> {
    const res = await api.post<unknown, ApiEnvelope<OrganizationRegistration>>(
      `/organization-registrations/${payload.id}/reject`,
      {
        reviewNote: payload.reviewNote || undefined,
      },
    );
    return unwrapResult(res);
  },
};

export default organizationRegistrationService;
