export type QualityAlertStatus = 'OPEN' | 'UNDER_REVIEW' | 'RECALLED' | 'DISMISSED';

export interface QualityAlert {
  id: string;
  batchId: string;
  batchStatusAtReport?: string;
  currentOwnerAtReport?: string;
  reporterName?: string;
  reporterContact?: string;
  purchaseLocation?: string;
  issueCategory?: string;
  description: string;
  alertStatus: QualityAlertStatus;
  reportedAt: string;
  reviewedByEmail?: string;
  reviewedByOrgCode?: string;
  reviewedAt?: string;
  regulatorNote?: string;
  recallReason?: string;
  recallTransactionId?: string;
}

export interface CreateQualityAlertPayload {
  batchId: string;
  reporterName?: string;
  reporterContact?: string;
  purchaseLocation?: string;
  issueCategory?: string;
  description: string;
}

export interface ReviewQualityAlertPayload {
  alertStatus: Exclude<QualityAlertStatus, 'RECALLED'>;
  regulatorNote?: string;
}
