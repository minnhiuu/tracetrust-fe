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
