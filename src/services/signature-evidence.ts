import api from './api';
import type { SignatureEvidence } from '../types/signature-evidence';

interface ApiEnvelope<T> {
  result?: T;
}

function unwrapResult<T>(value: T | ApiEnvelope<T>): T {
  if (value && typeof value === 'object' && 'result' in value) {
    return (value as ApiEnvelope<T>).result as T;
  }
  return value as T;
}

export const signatureEvidenceService = {
  async getBatchEvidence(batchId: string): Promise<SignatureEvidence[]> {
    const res = await api.get<unknown, ApiEnvelope<SignatureEvidence[]>>(
      `/signatures/batches/${batchId}`,
    );
    return unwrapResult(res) || [];
  },
};

export default signatureEvidenceService;
