export type OrganizationType =
  | 'FARM'
  | 'VETERINARY'
  | 'TRANSPORT'
  | 'SLAUGHTER'
  | 'WHOLESALE'
  | 'RETAIL'
  | 'REGULATOR';

export type OrganizationRegistrationStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'NEED_MORE_INFO';

export type SmartCaStatus = 'NOT_LINKED' | 'PENDING_LINK' | 'LINKED' | 'VERIFIED' | 'REVOKED';

export interface OrganizationRegistration {
  id: string;
  organizationType: OrganizationType;
  registrationStatus: OrganizationRegistrationStatus;
  businessName: string;
  taxCode?: string;
  address?: string;
  representativeName: string;
  representativeEmail: string;
  representativePhone?: string;
  businessLicenseUrl?: string;
  smartCaUserId?: string;
  smartCaCertificateSerial?: string;
  smartCaCertificateSubject?: string;
  smartCaCertificateIssuer?: string;
  smartCaCertificateFingerprint?: string;
  smartCaStatus?: SmartCaStatus;
  note?: string;
  submittedAt?: string;
  reviewedByEmail?: string;
  reviewedAt?: string;
  reviewNote?: string;
  approvedOrganizationId?: string;
  approvedAccountId?: string;
  approvedOrganizationCode?: string;
  approvedFabricMspId?: string;
  representativeInitialPassword?: string;
}

export interface CreateOrganizationRegistrationPayload {
  organizationType: OrganizationType;
  businessName: string;
  taxCode?: string;
  address?: string;
  representativeName: string;
  representativeEmail: string;
  representativePhone?: string;
  businessLicenseUrl?: string;
  smartCaUserId?: string;
  smartCaCertificateSerial?: string;
  smartCaCertificateSubject?: string;
  note?: string;
}

export interface ApproveOrganizationRegistrationPayload {
  id: string;
  organizationCode?: string;
  accountPassword?: string;
  smartCaUserId?: string;
  smartCaCertificateSerial?: string;
  smartCaCertificateSubject?: string;
  smartCaCertificateIssuer?: string;
  smartCaCertificateFingerprint?: string;
  smartCaStatus?: SmartCaStatus;
  reviewNote?: string;
}

export interface RejectOrganizationRegistrationPayload {
  id: string;
  reviewNote?: string;
}
