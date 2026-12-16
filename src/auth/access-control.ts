import type { LucideIcon } from 'lucide-react';
import { parseJwt } from '../utils/jwt';
import { getCookie } from '../utils/cookie';

export type FabricMspId =
  | 'FarmOrgMSP'
  | 'VeterinaryOrgMSP'
  | 'TransportOrgMSP'
  | 'SlaughterOrgMSP'
  | 'WholesaleOrgMSP'
  | 'RetailOrgMSP'
  | 'RegulatorOrgMSP';

export type FeatureId =
  | 'dashboard'
  | 'batches'
  | 'createBatch'
  | 'batchDetail'
  | 'inspection'
  | 'contracts'
  | 'transport'
  | 'receive'
  | 'slaughter'
  | 'retail'
  | 'recall'
  | 'organizationRegistrations'
  | 'account'
  | 'trace'
  | 'history';

export interface AuthSession {
  token: string;
  accountId?: string;
  email: string;
  fullName?: string;
  organizationId?: string;
  organizationCode?: string;
  roleInOrganization?: string;
  fabricMspId: FabricMspId;
  smartCaStatus?: string;
}

export interface NavigationItem {
  label: string;
  path: string;
  icon: LucideIcon;
  category: string;
  feature: FeatureId;
}

export const STAKEHOLDER_MSPS: FabricMspId[] = [
  'FarmOrgMSP',
  'VeterinaryOrgMSP',
  'TransportOrgMSP',
  'SlaughterOrgMSP',
  'WholesaleOrgMSP',
  'RetailOrgMSP',
  'RegulatorOrgMSP',
];

export const ROLE_LABELS: Record<FabricMspId, string> = {
  FarmOrgMSP: 'FarmOrgMSP (Trang trại)',
  VeterinaryOrgMSP: 'VeterinaryOrgMSP (Thú y)',
  TransportOrgMSP: 'TransportOrgMSP (Vận chuyển)',
  SlaughterOrgMSP: 'SlaughterOrgMSP (Lò mổ)',
  WholesaleOrgMSP: 'WholesaleOrgMSP (Bán buôn)',
  RetailOrgMSP: 'RetailOrgMSP (Bán lẻ)',
  RegulatorOrgMSP: 'RegulatorOrgMSP (Quản lý)',
};

export const FEATURE_ACCESS: Record<FeatureId, FabricMspId[]> = {
  dashboard: STAKEHOLDER_MSPS,
  batches: STAKEHOLDER_MSPS,
  batchDetail: STAKEHOLDER_MSPS,
  trace: ['VeterinaryOrgMSP', 'WholesaleOrgMSP', 'RetailOrgMSP', 'RegulatorOrgMSP'],
  history: STAKEHOLDER_MSPS,
  createBatch: ['FarmOrgMSP', 'RegulatorOrgMSP'],
  inspection: ['FarmOrgMSP', 'SlaughterOrgMSP', 'VeterinaryOrgMSP', 'RegulatorOrgMSP'],
  contracts: [
    'FarmOrgMSP',
    'TransportOrgMSP',
    'SlaughterOrgMSP',
    'WholesaleOrgMSP',
    'RetailOrgMSP',
    'RegulatorOrgMSP',
  ],
  transport: ['TransportOrgMSP', 'RegulatorOrgMSP'],
  receive: ['SlaughterOrgMSP', 'WholesaleOrgMSP', 'RetailOrgMSP', 'RegulatorOrgMSP'],
  slaughter: ['SlaughterOrgMSP', 'RegulatorOrgMSP'],
  retail: ['RetailOrgMSP', 'RegulatorOrgMSP'],
  recall: ['RegulatorOrgMSP'],
  organizationRegistrations: ['RegulatorOrgMSP'],
  account: STAKEHOLDER_MSPS,
};

export const ROLE_HOME: Record<FabricMspId, string> = {
  FarmOrgMSP: '/',
  VeterinaryOrgMSP: '/inspection',
  TransportOrgMSP: '/transport',
  SlaughterOrgMSP: '/receive',
  WholesaleOrgMSP: '/receive',
  RetailOrgMSP: '/receive',
  RegulatorOrgMSP: '/organization-registrations',
};

export function getCurrentUserSession(): AuthSession | null {
  const token = getCookie('token');
  const fabricMspId = getCookie('fabricMspId') as FabricMspId | null;

  if (!token || !isKnownMspId(fabricMspId)) {
    return null;
  }

  const payload = parseJwt(token);
  if (!payload || isJwtExpired(payload)) {
    return null;
  }

  return {
    token,
    accountId: getCookie('accountId') || undefined,
    fabricMspId,
    organizationId: getCookie('organizationId') || undefined,
    organizationCode: getCookie('organizationCode') || undefined,
    roleInOrganization: getCookie('roleInOrganization') || undefined,
    smartCaStatus: getCookie('smartCaStatus') || undefined,
    fullName: getCookie('fullName') || undefined,
    email: payload.sub || getCookie('email') || 'unknown@tracetrust.local',
  };
}

export function getDefaultPathForSession(session: AuthSession | null): string {
  if (!session) return '/login';
  return ROLE_HOME[session.fabricMspId] || '/';
}

export function canAccessFeature(session: AuthSession | null, feature: FeatureId): boolean {
  if (!session) return false;
  return FEATURE_ACCESS[feature]?.includes(session.fabricMspId) ?? false;
}

export function isKnownMspId(value: string | null | undefined): value is FabricMspId {
  return Boolean(value && STAKEHOLDER_MSPS.includes(value as FabricMspId));
}

function isJwtExpired(payload: { exp?: number }) {
  if (!payload.exp) return false;
  return payload.exp * 1000 <= Date.now();
}
