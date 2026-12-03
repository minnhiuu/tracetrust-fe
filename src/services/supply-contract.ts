import api from './api';
import type {
  ContractDocument,
  ContractDocumentType,
  CreateSupplyContractPayload,
  SupplyContract,
} from '../types/supply-contract';

interface ApiEnvelope<T> {
  result?: T;
}

function unwrapResult<T>(value: T | ApiEnvelope<T>): T {
  if (value && typeof value === 'object' && 'result' in value) {
    return (value as ApiEnvelope<T>).result as T;
  }
  return value as T;
}

export const supplyContractService = {
  async getMyContracts(): Promise<SupplyContract[]> {
    const res = await api.get<unknown, ApiEnvelope<SupplyContract[]>>('/supply-contracts/my');
    return unwrapResult(res) || [];
  },

  async getByBatch(batchId: string): Promise<SupplyContract[]> {
    const res = await api.get<unknown, ApiEnvelope<SupplyContract[]>>(
      `/supply-contracts/batches/${encodeURIComponent(batchId)}`,
    );
    return unwrapResult(res) || [];
  },

  async create(payload: CreateSupplyContractPayload): Promise<SupplyContract> {
    const res = await api.post<unknown, ApiEnvelope<SupplyContract>>('/supply-contracts', payload);
    return unwrapResult(res);
  },

  async uploadDocument(
    contractId: string,
    documentType: ContractDocumentType,
    file: File,
  ): Promise<ContractDocument> {
    const formData = new FormData();
    formData.append('documentType', documentType);
    formData.append('file', file);
    const res = await api.post<unknown, ApiEnvelope<ContractDocument>>(
      `/supply-contracts/${contractId}/documents`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return unwrapResult(res);
  },

  documentDownloadUrl(documentId: string): string {
    return `/supply-contracts/documents/${encodeURIComponent(documentId)}/download`;
  },

  async downloadDocument(document: ContractDocument): Promise<void> {
    const blob = await api.get<unknown, Blob>(
      `/supply-contracts/documents/${encodeURIComponent(document.id)}/download`,
      { responseType: 'blob' },
    );
    const url = URL.createObjectURL(blob);
    const link = window.document.createElement('a');
    link.href = url;
    link.download = document.originalFileName || 'contract-document';
    link.click();
    URL.revokeObjectURL(url);
  },

  async verifyDocument(documentId: string): Promise<ContractDocument> {
    const res = await api.post<unknown, ApiEnvelope<ContractDocument>>(
      `/supply-contracts/documents/${documentId}/verify`,
    );
    return unwrapResult(res);
  },

  async rejectDocument(documentId: string, rejectionReason: string): Promise<ContractDocument> {
    const res = await api.post<unknown, ApiEnvelope<ContractDocument>>(
      `/supply-contracts/documents/${documentId}/reject`,
      { rejectionReason },
    );
    return unwrapResult(res);
  },

  async sign(contractId: string): Promise<SupplyContract> {
    const res = await api.post<unknown, ApiEnvelope<SupplyContract>>(
      `/supply-contracts/${contractId}/sign`,
    );
    return unwrapResult(res);
  },

  async activate(contractId: string): Promise<SupplyContract> {
    const res = await api.post<unknown, ApiEnvelope<SupplyContract>>(
      `/supply-contracts/${contractId}/activate`,
    );
    return unwrapResult(res);
  },

  async sellExternal(contractId: string, note?: string): Promise<SupplyContract> {
    const res = await api.post<unknown, ApiEnvelope<SupplyContract>>(
      `/supply-contracts/${contractId}/sell-external`,
      { note },
    );
    return unwrapResult(res);
  },

  async complete(contractId: string): Promise<SupplyContract> {
    const res = await api.post<unknown, ApiEnvelope<SupplyContract>>(
      `/supply-contracts/${contractId}/complete`,
    );
    return unwrapResult(res);
  },

  async cancel(contractId: string, reason: string): Promise<SupplyContract> {
    const res = await api.post<unknown, ApiEnvelope<SupplyContract>>(
      `/supply-contracts/${contractId}/cancel`,
      { reason },
    );
    return unwrapResult(res);
  },
};

export default supplyContractService;
