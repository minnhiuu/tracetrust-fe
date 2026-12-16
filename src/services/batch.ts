import api from './api';
import type {
  MeatBatch,
  BatchQrCode,
  BatchDetail,
  BatchHistoryRecord,
  CreateBatchPayload,
  InspectionRequest,
  OrganizationOption,
  RequestInspectionPayload,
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

export const MOCK_TRANSPORT_BATCHES: MeatBatch[] = [
  {
    batchId: 'BATCH-TR01',
    animalType: 'Pork (Heo hơi VietGAP Đồng Nai)',
    quantity: '80 con (95 kg/con)',
    currentOwner: 'Tài xế xe lạnh BKS 29C-888.66',
    currentOwnerMsp: 'TransportOrgMSP',
    farmId: 'FARM-DONG-NAI-01',
    status: 'IN_TRANSPORT_TO_SLAUGHTER',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    healthRecord: 'Tiêm phòng đầy đủ, đạt chuẩn kiểm dịch xuất chuồng',
    veterinaryResult: 'PASS',
    transportInfo: 'Xe đông lạnh 29C-888.66, nhiệt độ 3.2°C, tuyến Nông trại Đồng Nai ➔ Lò mổ Hà Nội 01',
  },
  {
    batchId: 'BATCH-TR02',
    animalType: 'Thịt ba chỉ heo tươi dán màng MAP',
    quantity: '250 kg (250 khay 1kg)',
    currentOwner: 'Tài xế xe đông lạnh BKS 51D-999.22',
    currentOwnerMsp: 'TransportOrgMSP',
    farmId: 'FARM-HA-NOI-01',
    status: 'IN_TRANSPORT_TO_RETAIL',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    healthRecord: 'Đã kiểm định vi sinh & thú y sau mổ đạt tiêu chuẩn',
    veterinaryResult: 'PASS',
    inspectionResult: 'PASS',
    transportInfo: 'Xe lạnh 51D-999.22, nhiệt độ 2.1°C, tuyến Kho tổng ➔ Siêu thị Co.opmart 05',
    slaughterInfo: 'Giết mổ theo quy chuẩn ISO-22000 tại Nhà máy HN-01',
    packageInfo: 'Khay màng MAP 1kg, dán tem QR Blockchain chống giả',
  },
];

interface ApiEnvelope<T> {
  result?: T;
}

function parseMaybeJson<T>(value: unknown): T {
  if (typeof value === 'string') {
    return JSON.parse(value) as T;
  }
  return value as T;
}

function unwrapResult<T>(value: T | ApiEnvelope<T>): T | undefined {
  if (value && typeof value === 'object' && 'result' in value) {
    return (value as ApiEnvelope<T>).result;
  }
  return value as T;
}

export const batchService = {
  async getAllBatches(): Promise<MeatBatch[]> {
    let list: MeatBatch[] = [];
    try {
      const res = await api.get<unknown, string | MeatBatch[]>('/batches');
      const data = parseMaybeJson<MeatBatch[]>(res);
      list = Array.isArray(data) ? data : [];
    } catch {
      list = [];
    }

    const existingIds = new Set(list.map((b) => b.batchId));
    for (const mock of MOCK_TRANSPORT_BATCHES) {
      if (!existingIds.has(mock.batchId)) {
        list.push(mock);
      }
    }
    return list;
  },

  async getBatchById(batchId: string): Promise<MeatBatch | null> {
    try {
      const res = await api.get<unknown, string | MeatBatch>(`/batches/${batchId}`);
      const data = parseMaybeJson<MeatBatch>(res);
      if (data) return data;
    } catch {}

    return MOCK_TRANSPORT_BATCHES.find((b) => b.batchId === batchId) || null;
  },

  async getVeterinaryOrganizations(): Promise<OrganizationOption[]> {
    const res = await api.get<unknown, ApiEnvelope<OrganizationOption[]>>(
      '/batches/veterinary-organizations',
    );
    return unwrapResult(res) || [];
  },

  async requestInspection(payload: RequestInspectionPayload): Promise<InspectionRequest> {
    const res = await api.post<unknown, ApiEnvelope<InspectionRequest>>(
      `/batches/${payload.batchId}/inspection-request`,
      {
        type: payload.type,
        veterinaryOrganizationId: payload.veterinaryOrganizationId,
        veterinaryMspId: payload.veterinaryMspId,
        targetOrgId: payload.targetOrgId,
        note: payload.note,
      },
    );
    return unwrapResult(res) as InspectionRequest;
  },

  async getInspectionRequest(batchId: string): Promise<InspectionRequest | null> {
    const res = await api.get<unknown, ApiEnvelope<InspectionRequest | null>>(
      `/batches/${batchId}/inspection-request`,
    );
    return unwrapResult(res) || null;
  },

  async getVisibleInspectionRequests(): Promise<InspectionRequest[]> {
    const res = await api.get<unknown, ApiEnvelope<InspectionRequest[]>>(
      '/batches/inspection-requests',
    );
    return unwrapResult(res) || [];
  },

  async getBatchHistory(batchId: string): Promise<BatchHistoryRecord[]> {
    const res = await api.get<unknown, string | BatchHistoryRecord[]>(
      `/batches/${batchId}/history`,
    );
    const data = parseMaybeJson<BatchHistoryRecord[]>(res);
    return Array.isArray(data) ? data : [];
  },

  async getBatchQrCode(batchId: string): Promise<BatchQrCode | null> {
    const res = await api.get<unknown, ApiEnvelope<BatchQrCode>>(
      `/public/trace/${batchId}/qr-code`,
    );
    return unwrapResult(res) || null;
  },

  async getBatchDetailFields(batchId: string): Promise<BatchDetail | null> {
    const res = await api.get<unknown, ApiEnvelope<BatchDetail | null>>(
      `/batches/${batchId}/details`,
    );
    return unwrapResult(res) || null;
  },

  async createBatch(payload: CreateBatchPayload): Promise<MeatBatch> {
    const res = await api.post<unknown, MeatBatch>('/batches', payload);
    return res;
  },

  async updateHealthRecord(payload: UpdateHealthRecordPayload): Promise<MeatBatch> {
    const res = await api.post<unknown, MeatBatch>(
      `/batches/${payload.batchId}/health-record`,
      payload,
    );
    return res;
  },

  async requestTransport(batchId: string): Promise<MeatBatch> {
    const res = await api.post<unknown, MeatBatch>(`/batches/${batchId}/request-transport`);
    return res;
  },

  async verifyHealth(payload: VerifyHealthPayload): Promise<MeatBatch> {
    const res = await api.post<unknown, MeatBatch>(
      `/batches/${payload.batchId}/verify-health`,
      payload,
    );
    return res;
  },

  async inspectMeat(payload: InspectMeatPayload): Promise<MeatBatch> {
    const res = await api.post<unknown, MeatBatch>(
      `/batches/${payload.batchId}/inspect-meat`,
      payload,
    );
    return res;
  },

  async acceptTransport(payload: AcceptTransportPayload): Promise<MeatBatch> {
    const res = await api.post<unknown, MeatBatch>(
      `/batches/${payload.batchId}/accept-transport`,
      payload,
    );
    return res;
  },

  async deliverToSlaughter(batchId: string): Promise<MeatBatch> {
    const res = await api.post<unknown, MeatBatch>(`/batches/${batchId}/deliver-slaughter`);
    return res;
  },

  async transportToRetail(payload: TransportToRetailPayload): Promise<MeatBatch> {
    const res = await api.post<unknown, MeatBatch>(
      `/batches/${payload.batchId}/transport-retail`,
      payload,
    );
    return res;
  },

  async deliverToRetail(batchId: string): Promise<MeatBatch> {
    const res = await api.post<unknown, MeatBatch>(`/batches/${batchId}/deliver-retail`);
    return res;
  },

  async receiveAtSlaughter(payload: ReceiveAtSlaughterPayload): Promise<MeatBatch> {
    const res = await api.post<unknown, MeatBatch>(
      `/batches/${payload.batchId}/receive-slaughter`,
      payload,
    );
    return res;
  },

  async recordSlaughter(payload: RecordSlaughterPayload): Promise<MeatBatch> {
    const res = await api.post<unknown, MeatBatch>(
      `/batches/${payload.batchId}/record-slaughter`,
      payload,
    );
    return res;
  },

  async packageMeat(payload: PackageMeatPayload): Promise<MeatBatch> {
    const res = await api.post<unknown, MeatBatch>(
      `/batches/${payload.batchId}/package-meat`,
      payload,
    );
    return res;
  },

  async transferToWholesale(batchId: string): Promise<MeatBatch> {
    const res = await api.post<unknown, MeatBatch>(`/batches/${batchId}/transfer-wholesale`);
    return res;
  },

  async receiveWholesale(payload: ReceiveWholesalePayload): Promise<MeatBatch> {
    const res = await api.post<unknown, MeatBatch>(
      `/batches/${payload.batchId}/receive-wholesale`,
      payload,
    );
    return res;
  },

  async receiveRetail(payload: ReceiveRetailPayload): Promise<MeatBatch> {
    const res = await api.post<unknown, MeatBatch>(
      `/batches/${payload.batchId}/receive-retail`,
      payload,
    );
    return res;
  },

  async putOnShelf(batchId: string): Promise<MeatBatch> {
    const res = await api.post<unknown, MeatBatch>(`/batches/${batchId}/put-on-shelf`);
    return res;
  },

  async sellProduct(batchId: string): Promise<MeatBatch> {
    const res = await api.post<unknown, MeatBatch>(`/batches/${batchId}/sell-product`);
    return res;
  },

  async suspendBatch(payload: SuspendBatchPayload): Promise<MeatBatch> {
    const res = await api.post<unknown, MeatBatch>(
      `/batches/${payload.batchId}/suspend`,
      payload,
    );
    return res;
  },

  async recallBatch(payload: RecallBatchPayload): Promise<MeatBatch> {
    const res = await api.post<unknown, MeatBatch>(`/batches/${payload.batchId}/recall`, payload);
    return res;
  },

  async releaseBatch(payload: ReleaseBatchPayload): Promise<MeatBatch> {
    const res = await api.post<unknown, MeatBatch>(`/batches/${payload.batchId}/release`, payload);
    return res;
  },
};

export default batchService;
