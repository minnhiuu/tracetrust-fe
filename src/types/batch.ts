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

export interface BatchQrCode {
  id: string;
  batchId: string;
  traceUrl: string;
  qrCodeImageBase64: string;
  qrCodeDataUrl: string;
  statusAtGeneration: string;
  generatedByMspId: string;
  generatedAt: string;
}

export interface BatchDetail {
  batchId: string;
  farmOrgId?: string;
  farmOrgCode?: string;
  farmOrgName?: string;
  species?: string;
  breed?: string;
  headCount?: string;
  productionArea?: string;
  penCode?: string;
  feedProgram?: string;
  certificate?: string;
  expectedShippingDate?: string;
  initialHealthNote?: string;
  slaughterHeadCount?: string;
  liveWeightKg?: string;
  carcassWeightKg?: string;
  slaughterTemp?: string;
  slaughterLine?: string;
  lotCode?: string;
  packageDate?: string;
  expiryDate?: string;
  storageCondition?: string;
  packageCount?: string;
  unitWeightKg?: string;
  packagingType?: string;
  vetCertificateNumber?: string;
  vetClinicalFindings?: string;
  vetResidueCheck?: string;
  vetDecisionNote?: string;
  meatCertificateNumber?: string;
  meatInspectionFindings?: string;
  meatMicrobiologyCheck?: string;
  meatDecisionNote?: string;
}

export interface CreateBatchPayload {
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
  slaughterHeadCount?: string;
  liveWeightKg?: string;
  carcassWeightKg?: string;
  slaughterTemp?: string;
  slaughterLine?: string;
  lotCode?: string;
  packageDate?: string;
  expiryDate?: string;
  storageCondition?: string;
  packageCount?: string;
  unitWeightKg?: string;
  packagingType?: string;
  vetCertificateNumber?: string;
  vetClinicalFindings?: string;
  vetResidueCheck?: string;
  vetDecisionNote?: string;
  meatCertificateNumber?: string;
  meatInspectionFindings?: string;
  meatMicrobiologyCheck?: string;
  meatDecisionNote?: string;
}

export interface UpdateHealthRecordPayload {
  batchId: string;
  healthRecord: string;
}

export interface VerifyHealthPayload {
  batchId: string;
  result: 'PASS' | 'FAIL';
  vetCertificateNumber?: string;
  vetClinicalFindings?: string;
  vetResidueCheck?: string;
  vetDecisionNote?: string;
}

export interface InspectMeatPayload {
  batchId: string;
  result: 'PASS' | 'FAIL';
  meatCertificateNumber?: string;
  meatInspectionFindings?: string;
  meatMicrobiologyCheck?: string;
  meatDecisionNote?: string;
}

export interface AcceptTransportPayload {
  batchId: string;
  transportInfo: string;
}

export interface TransportToRetailPayload {
  batchId: string;
  transportInfo: string;
}

export interface ReceiveInspectionFields {
  actualQuantity?: string;
  receivedTemperature?: string;
  warehouseZone?: string;
  sealStatus?: string;
  receiveNote?: string;
}

export interface ReceiveAtSlaughterPayload extends ReceiveInspectionFields {
  batchId: string;
  slaughterId: string;
}

export interface RecordSlaughterPayload {
  batchId: string;
  slaughterInfo: string;
  slaughterHeadCount?: string;
  liveWeightKg?: string;
  carcassWeightKg?: string;
  slaughterTemp?: string;
  slaughterLine?: string;
}

export interface PackageMeatPayload {
  batchId: string;
  packageInfo: string;
  lotCode?: string;
  packageDate?: string;
  expiryDate?: string;
  storageCondition?: string;
  packageCount?: string;
  unitWeightKg?: string;
  packagingType?: string;
  vetCertificateNumber?: string;
  vetClinicalFindings?: string;
  vetResidueCheck?: string;
  vetDecisionNote?: string;
  meatCertificateNumber?: string;
  meatInspectionFindings?: string;
  meatMicrobiologyCheck?: string;
  meatDecisionNote?: string;
}

export interface ReceiveWholesalePayload extends ReceiveInspectionFields {
  batchId: string;
  wholesaleId: string;
}

export interface ReceiveRetailPayload extends ReceiveInspectionFields {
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

export type InspectionRequestStatus =
  | 'PENDING'
  | 'HEALTH_APPROVED'
  | 'HEALTH_REJECTED'
  | 'MEAT_APPROVED'
  | 'MEAT_REJECTED';

export interface OrganizationOption {
  id: string;
  code: string;
  name: string;
  type?: string;
  fabricMspId: string;
}

export interface InspectionRequest {
  id: string;
  batchId: string;
  type?: 'HEALTH_INSPECTION' | 'MEAT_INSPECTION';
  requesterOrgId?: string;
  requesterOrgCode?: string;
  requesterOrgName?: string;
  requesterMspId?: string;
  targetOrgId?: string;
  targetOrgCode?: string;
  targetOrgName?: string;
  targetMspId?: string;
  farmOrgId?: string;
  farmOrgCode: string;
  farmMspId: string;
  requestedByEmail: string;
  requestedAt: string;
  requestNote?: string;
  veterinaryOrganizationId?: string;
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

export interface RequestInspectionPayload {
  batchId: string;
  type?: 'HEALTH_INSPECTION' | 'MEAT_INSPECTION';
  veterinaryOrganizationId?: string;
  veterinaryMspId?: string;
  targetOrgId?: string;
  note?: string;
}
