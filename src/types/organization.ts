import type { OrganizationType, SmartCaStatus } from './organization-registration';

export interface Organization {
  id: string;
  code: string;
  name: string;
  type?: OrganizationType;
  taxCode?: string;
  address?: string;
  representativeName?: string;
  representativeEmail?: string;
  representativePhone?: string;
  businessLicenseUrl?: string;
  fabricMspId: string;
  smartCaUserId?: string;
  smartCaCertificateSerial?: string;
  smartCaCertificateSubject?: string;
  smartCaCertificateIssuer?: string;
  smartCaCertificateFingerprint?: string;
  smartCaStatus?: SmartCaStatus;
  status?: 'ACTIVE' | 'INACTIVE';
}

export interface UpdateOrganizationPayload {
  name?: string;
  taxCode?: string;
  address?: string;
  representativeName?: string;
  representativeEmail?: string;
  representativePhone?: string;
  businessLicenseUrl?: string;
}
