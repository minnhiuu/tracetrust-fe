export type ContractType =
  | 'FARM_TO_SLAUGHTER'
  | 'SLAUGHTER_TO_WHOLESALE'
  | 'SLAUGHTER_TO_RETAIL'
  | 'WHOLESALE_TO_RETAIL'
  | 'FARM_TO_EXTERNAL_BUYER'
  | 'SLAUGHTER_TO_EXTERNAL_BUYER'
  | 'WHOLESALE_TO_EXTERNAL_BUYER';

export type ContractStatus =
  | 'DRAFT'
  | 'PARTIALLY_SIGNED'
  | 'SIGNED'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'CANCELLED';

export type ContractDocumentType =
  | 'PAPER_CONTRACT'
  | 'DELIVERY_NOTE'
  | 'INVOICE'
  | 'QC_CERTIFICATE'
  | 'OTHER';

export type ContractDocumentVerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export interface ContractDocument {
  id: string;
  contractId: string;
  batchId: string;
  documentType: ContractDocumentType;
  originalFileName: string;
  contentType?: string;
  fileSize: number;
  fileHash: string;
  uploadedByEmail?: string;
  uploadedByOrgCode?: string;
  uploadedByMspId?: string;
  verificationStatus: ContractDocumentVerificationStatus;
  verifiedByEmail?: string;
  verifiedByMspId?: string;
  uploadedAt?: string;
  verifiedAt?: string;
  rejectionReason?: string;
}

export interface ContractSignature {
  id: string;
  contractId: string;
  batchId: string;
  signerName?: string;
  signerEmail?: string;
  signerOrgCode?: string;
  signerOrgName?: string;
  signerMspId?: string;
  signatureTransactionId?: string;
  signedPayloadHash?: string;
  signatureImageDataUrl?: string;
  signedAt?: string;
}

export interface ContractLedgerEvent {
  id: string;
  contractId: string;
  batchId: string;
  eventType: string;
  payloadHash: string;
  actorEmail?: string;
  actorOrgCode?: string;
  actorMspId?: string;
  signatureTransactionId?: string;
  fabricTxId?: string;
  syncStatus: 'PENDING' | 'SYNCED' | 'FAILED' | 'SKIPPED';
  occurredAt?: string;
}

export interface SupplyContract {
  id: string;
  contractCode: string;
  batchId: string;
  contractType: ContractType;
  fromOrgId: string;
  fromOrgCode: string;
  fromOrgName: string;
  fromMspId: string;
  toOrgId: string;
  toOrgCode: string;
  toOrgName: string;
  toMspId: string;
  transportOrgId?: string;
  transportOrgCode?: string;
  transportOrgName?: string;
  transportMspId?: string;
  externalCounterparty: boolean;
  externalCounterpartyName?: string;
  externalCounterpartyTaxCode?: string;
  externalCounterpartyAddress?: string;
  externalCounterpartyRepresentative?: string;
  externalCounterpartyPhone?: string;
  externalCounterpartyEmail?: string;
  contractStatus: ContractStatus;
  terms: Record<string, unknown>;
  contractHash: string;
  requiresPaperDocument: boolean;
  createdByEmail?: string;
  issuedAt?: string;
  activatedAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  documents: ContractDocument[];
  signatures: ContractSignature[];
  ledgerEvents: ContractLedgerEvent[];
}

export interface CreateSupplyContractPayload {
  contractCode?: string;
  batchId: string;
  contractType: ContractType;
  toOrgId?: string;
  transportOrgId?: string;
  externalCounterparty?: boolean;
  externalCounterpartyName?: string;
  externalCounterpartyTaxCode?: string;
  externalCounterpartyAddress?: string;
  externalCounterpartyRepresentative?: string;
  externalCounterpartyPhone?: string;
  externalCounterpartyEmail?: string;
  requiresPaperDocument: boolean;
  terms: Record<string, unknown>;
}
