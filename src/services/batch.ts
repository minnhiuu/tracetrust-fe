import api from './api';
import type {
  MeatBatch,
  BatchHistoryRecord,
  CreateBatchPayload,
  UpdateHealthRecordPayload,
  VerifyHealthPayload,
  InspectMeatPayload,
  AcceptTransportPayload,
  TransportToRetailPayload,
  ReceiveAtSlaughterPayload,
  RecordSlaughterPayload,
  PackageMeatPayload,
  ReceiveWholesalePayload,
  ReceiveRetailPayload,
  SuspendBatchPayload,
  RecallBatchPayload,
  ReleaseBatchPayload,
} from '../types/batch';

export const batchService = {
  async getAllBatches(): Promise<MeatBatch[]> {
    const res = await api.get<any, any>('/batches');
    const data = typeof res === 'string' ? JSON.parse(res) : res;
    return Array.isArray(data) ? data : [];
  },

  async getBatchById(batchId: string): Promise<MeatBatch | null> {
    const res = await api.get<any, any>(`/batches/${batchId}`);
    if (typeof res === 'string') {
      return JSON.parse(res);
    }
    return res || null;
  },

  async getBatchHistory(batchId: string): Promise<BatchHistoryRecord[]> {
    const res = await api.get<any, any>(`/batches/${batchId}/history`);
    if (typeof res === 'string') {
      return JSON.parse(res);
    }
    return Array.isArray(res) ? res : [];
  },

  async createBatch(payload: CreateBatchPayload): Promise<MeatBatch> {
    const res = await api.post<any, MeatBatch>('/batches', payload);
    return res;
  },

  async updateHealthRecord(payload: UpdateHealthRecordPayload): Promise<MeatBatch> {
    const res = await api.post<any, MeatBatch>(`/batches/${payload.batchId}/health-record`, payload);
    return res;
  },

  async requestTransport(batchId: string): Promise<MeatBatch> {
    const res = await api.post<any, MeatBatch>(`/batches/${batchId}/request-transport`);
    return res;
  },

  async verifyHealth(payload: VerifyHealthPayload): Promise<MeatBatch> {
    const res = await api.post<any, MeatBatch>(`/batches/${payload.batchId}/verify-health`, payload);
    return res;
  },

  async inspectMeat(payload: InspectMeatPayload): Promise<MeatBatch> {
    const res = await api.post<any, MeatBatch>(`/batches/${payload.batchId}/inspect-meat`, payload);
    return res;
  },

  async acceptTransport(payload: AcceptTransportPayload): Promise<MeatBatch> {
    const res = await api.post<any, MeatBatch>(`/batches/${payload.batchId}/accept-transport`, payload);
    return res;
  },

  async deliverToSlaughter(batchId: string): Promise<MeatBatch> {
    const res = await api.post<any, MeatBatch>(`/batches/${batchId}/deliver-slaughter`);
    return res;
  },

  async transportToRetail(payload: TransportToRetailPayload): Promise<MeatBatch> {
    const res = await api.post<any, MeatBatch>(`/batches/${payload.batchId}/transport-retail`, payload);
    return res;
  },

  async deliverToRetail(batchId: string): Promise<MeatBatch> {
    const res = await api.post<any, MeatBatch>(`/batches/${batchId}/deliver-retail`);
    return res;
  },

  async receiveAtSlaughter(payload: ReceiveAtSlaughterPayload): Promise<MeatBatch> {
    const res = await api.post<any, MeatBatch>(`/batches/${payload.batchId}/receive-slaughter`, payload);
    return res;
  },

  async recordSlaughter(payload: RecordSlaughterPayload): Promise<MeatBatch> {
    const res = await api.post<any, MeatBatch>(`/batches/${payload.batchId}/record-slaughter`, payload);
    return res;
  },

  async packageMeat(payload: PackageMeatPayload): Promise<MeatBatch> {
    const res = await api.post<any, MeatBatch>(`/batches/${payload.batchId}/package-meat`, payload);
    return res;
  },

  async transferToWholesale(batchId: string): Promise<MeatBatch> {
    const res = await api.post<any, MeatBatch>(`/batches/${batchId}/transfer-wholesale`);
    return res;
  },

  async receiveWholesale(payload: ReceiveWholesalePayload): Promise<MeatBatch> {
    const res = await api.post<any, MeatBatch>(`/batches/${payload.batchId}/receive-wholesale`, payload);
    return res;
  },

  async receiveRetail(payload: ReceiveRetailPayload): Promise<MeatBatch> {
    const res = await api.post<any, MeatBatch>(`/batches/${payload.batchId}/receive-retail`, payload);
    return res;
  },

  async putOnShelf(batchId: string): Promise<MeatBatch> {
    const res = await api.post<any, MeatBatch>(`/batches/${batchId}/put-on-shelf`);
    return res;
  },

  async sellProduct(batchId: string): Promise<MeatBatch> {
    const res = await api.post<any, MeatBatch>(`/batches/${batchId}/sell-product`);
    return res;
  },

  async suspendBatch(payload: SuspendBatchPayload): Promise<MeatBatch> {
    const res = await api.post<any, MeatBatch>(`/batches/${payload.batchId}/suspend`, payload);
    return res;
  },

  async recallBatch(payload: RecallBatchPayload): Promise<MeatBatch> {
    const res = await api.post<any, MeatBatch>(`/batches/${payload.batchId}/recall`, payload);
    return res;
  },

  async releaseBatch(payload: ReleaseBatchPayload): Promise<MeatBatch> {
    const res = await api.post<any, MeatBatch>(`/batches/${payload.batchId}/release`, payload);
    return res;
  },
};

export default batchService;
