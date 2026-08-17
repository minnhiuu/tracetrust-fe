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

export interface CreateBatchPayload {
  batchId: string;
  farmId: string;
  animalType: string;
  quantity: string;
  currentOwner: string;
  createdAt: string;
}

export interface UpdateHealthRecordPayload {
  batchId: string;
  healthRecord: string;
}

export interface VerifyHealthPayload {
  batchId: string;
  result: 'PASS' | 'FAIL';
}

export interface InspectMeatPayload {
  batchId: string;
  result: 'PASS' | 'FAIL';
}

export interface AcceptTransportPayload {
  batchId: string;
  transportInfo: string;
}

export interface TransportToRetailPayload {
  batchId: string;
  transportInfo: string;
}

export interface ReceiveAtSlaughterPayload {
  batchId: string;
  slaughterId: string;
}

export interface RecordSlaughterPayload {
  batchId: string;
  slaughterInfo: string;
}

export interface PackageMeatPayload {
  batchId: string;
  packageInfo: string;
}

export interface ReceiveWholesalePayload {
  batchId: string;
  wholesaleId: string;
}

export interface ReceiveRetailPayload {
  batchId: string;
  retailId: string;
}

export interface SuspendBatchPayload {
  batchId: string;
  reason: string;
}

export interface RecallBatchPayload {
  batchId: string;
  reason: string;
}

export interface ReleaseBatchPayload {
  batchId: string;
  targetStatus: MeatBatchStatus;
}
