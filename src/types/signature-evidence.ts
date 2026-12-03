export interface SignatureEvidence {
  transactionId: string;
  provider?: string;
  signaturePurpose?: string;
  action?: string;
  batchId?: string;
  signerAccountId?: string;
  signerEmail?: string;
  signerName?: string;
  organizationId?: string;
  organizationCode?: string;
  organizationName?: string;
  fabricMspId?: string;
  businessPayloadHash?: string;
  signatureHash?: string;
  certificateSerial?: string;
  certificateSubject?: string;
  signatureStatus?: string;
  signedTime?: string;
}
