import api from './api';

export interface PublicTraceSummary {
  batchId: string;
  status: string;
  animalType: string;
  quantity: string;
  farmId: string;
  currentOwner: string;
  createdAt: string;
  updatedAt: string;
  healthRecord?: string;
  veterinaryResult?: string;
  inspectionResult?: string;
  transportInfo?: string;
  slaughterId?: string;
  slaughterInfo?: string;
  packageInfo?: string;
  wholesaleId?: string;
  retailId?: string;
  recallReason?: string;
}

export interface PublicTraceHistoryEntry {
  timestamp: string;
  deleted: boolean;
  status: string;
  currentOwner: string;
  veterinaryResult?: string;
  inspectionResult?: string;
  transportInfo?: string;
  slaughterInfo?: string;
  packageInfo?: string;
  recallReason?: string;
}

export interface PublicTraceData {
  summary: PublicTraceSummary;
  batch: any;
  history: PublicTraceHistoryEntry[];
}

export const publicTraceService = {
  async traceBatch(batchId: string): Promise<PublicTraceData | null> {
    const res = await api.get<any, any>(`/public/trace/${batchId}`);
    return res?.result || res || null;
  },

  async getBatchQrCode(batchId: string): Promise<any> {
    const res = await api.get<any, any>(`/public/trace/${batchId}/qr-code`);
    return res?.result || res || null;
  },
};

export default publicTraceService;
