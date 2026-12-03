export type MeatBatchStatus =
  | 'CREATED'
  | 'RAISING'
  | 'VETERINARY_APPROVED'
  | 'WAITING_FOR_TRANSPORT'
  | 'IN_TRANSPORT_TO_SLAUGHTER'
  | 'DELIVERED_TO_SLAUGHTER'
  | 'RECEIVED_AT_SLAUGHTER'
  | 'SLAUGHTERED'
  | 'INSPECTION_PASSED'
  | 'PACKAGED'
  | 'WAITING_FOR_WHOLESALE'
  | 'RECEIVED_BY_WHOLESALE'
  | 'IN_TRANSPORT_TO_RETAIL'
  | 'DELIVERED_TO_RETAIL'
  | 'RECEIVED_BY_RETAIL'
  | 'ON_SHELF'
  | 'SOLD'
  | 'SOLD_EXTERNAL'
  | 'SUSPENDED'
  | 'RECALLED';

export interface MeatBatch {
  batchId: string;
  farmId: string;
  animalType: string;
  quantity: string;
  currentOwner: string;
  currentOwnerMsp: string;
  status: MeatBatchStatus;
  createdAt: string;
  updatedAt: string;
  healthRecord?: string;
  veterinaryResult?: string;
  inspectionResult?: string;
  transportInfo?: string;
  slaughterInfo?: string;
  packageInfo?: string;
  recallReason?: string;
}

export interface BatchHistoryRecord {
  txId: string;
  timestamp: string;
  deleted: boolean;
  value?: MeatBatch;
}

export interface CreateBatchRequest {
  batchId: string;
  farmId: string;
  animalType: string;
  quantity: string;
  currentOwner: string;
  createdAt: string;
  species?: string;
  breed?: string;
  headCount?: string;
  productionArea?: string;
  penCode?: string;
  feedProgram?: string;
  certificate?: string;
  expectedShippingDate?: string;
  initialHealthNote?: string;
}

export interface UpdateHealthRecordRequest {
  batchId: string;
  healthRecord: string;
}

export interface VerifyHealthRequest {
  batchId: string;
  result: 'PASS' | 'FAIL';
}

export interface InspectMeatRequest {
  batchId: string;
  result: 'PASS' | 'FAIL';
}

export interface AcceptTransportRequest {
  batchId: string;
  transportInfo: string;
}

export interface TransportToRetailRequest {
  batchId: string;
  transportInfo: string;
}

export interface ReceiveAtSlaughterRequest {
  batchId: string;
  slaughterId: string;
}

export interface RecordSlaughterRequest {
  batchId: string;
  slaughterInfo: string;
}

export interface PackageMeatRequest {
  batchId: string;
  packageInfo: string;
}

export interface ReceiveWholesaleRequest {
  batchId: string;
  wholesaleId: string;
}

export interface ReceiveRetailRequest {
  batchId: string;
  retailId: string;
}

export interface SuspendBatchRequest {
  batchId: string;
  reason: string;
}

export interface RecallBatchRequest {
  batchId: string;
  reason: string;
}

export interface ReleaseBatchRequest {
  batchId: string;
  targetStatus: MeatBatchStatus;
}

export type InspectionRequestStatus =
  | 'PENDING'
  | 'HEALTH_APPROVED'
  | 'HEALTH_REJECTED'
  | 'MEAT_APPROVED'
  | 'MEAT_REJECTED';

export interface OrganizationOption {
  code: string;
  name: string;
  fabricMspId: string;
}

export interface InspectionRequest {
  id: string;
  batchId: string;
  farmOrgCode: string;
  farmMspId: string;
  requestedByEmail: string;
  requestedAt: string;
  requestNote?: string;
  veterinaryOrgCode: string;
  veterinaryOrgName: string;
  veterinaryMspId: string;
  inspectionStatus: InspectionRequestStatus;
  healthResult?: 'PASS' | 'FAIL';
  healthApprovedByEmail?: string;
  healthApprovedByOrgCode?: string;
  healthApprovedByMspId?: string;
  healthApprovedAt?: string;
  meatInspectionResult?: 'PASS' | 'FAIL';
  meatInspectedByEmail?: string;
  meatInspectedByOrgCode?: string;
  meatInspectedByMspId?: string;
  meatInspectedAt?: string;
}

export interface RequestInspectionRequest {
  batchId: string;
  veterinaryMspId: string;
  note?: string;
}
