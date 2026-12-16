import api from './api';
import type {
  CreateQualityAlertPayload,
  QualityAlert,
  QualityAlertStatus,
  ReviewQualityAlertPayload,
} from '../types/quality-alert';

interface ApiEnvelope<T> {
  result?: T;
}

function unwrapResult<T>(value: T | ApiEnvelope<T>): T | undefined {
  if (value && typeof value === 'object' && 'result' in value) {
    return (value as ApiEnvelope<T>).result;
  }
  return value as T;
}

export const qualityAlertService = {
  async report(payload: CreateQualityAlertPayload): Promise<QualityAlert> {
    const res = await api.post<unknown, ApiEnvelope<QualityAlert>>('/public/quality-alerts', payload);
    return unwrapResult(res) as QualityAlert;
  },

  async getAlerts(status?: QualityAlertStatus): Promise<QualityAlert[]> {
    const res = await api.get<unknown, ApiEnvelope<QualityAlert[]>>('/quality-alerts', {
      params: status ? { status } : undefined,
    });
    return unwrapResult(res) || [];
  },

  async review(alertId: string, payload: ReviewQualityAlertPayload): Promise<QualityAlert> {
    const res = await api.post<unknown, ApiEnvelope<QualityAlert>>(
      `/quality-alerts/${alertId}/review`,
      payload,
    );
    return unwrapResult(res) as QualityAlert;
  },

  async recall(alertId: string, reason: string): Promise<QualityAlert> {
    const res = await api.post<unknown, ApiEnvelope<QualityAlert>>(
      `/quality-alerts/${alertId}/recall`,
      { reason },
    );
    return unwrapResult(res) as QualityAlert;
  },
};

export default qualityAlertService;
