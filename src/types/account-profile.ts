export interface AccountProfile {
  id: string;
  email: string;
  fullName?: string;
  phone?: string;
  employeeId?: string;
  organizationId?: string;
  organizationCode?: string;
  roleInOrganization?: string;
  fabricMspId?: string;
  smartCaUserId?: string;
  smartCaCertificateSerial?: string;
  smartCaCertificateSubject?: string;
  smartCaCertificateFingerprint?: string;
  smartCaStatus?: string;
  status?: string;
}

export interface UpdateAccountProfilePayload {
  fullName?: string;
  phone?: string;
  employeeId?: string;
}
