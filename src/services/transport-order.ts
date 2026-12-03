import api from './api';
import type { CreateTransportOrderPayload, TransportOrder } from '../types/transport-order';

interface ApiEnvelope<T> {
  result?: T;
}

function unwrapResult<T>(value: T | ApiEnvelope<T>): T {
  if (value && typeof value === 'object' && 'result' in value) {
    return (value as ApiEnvelope<T>).result as T;
  }
  return value as T;
}

export const transportOrderService = {
  async getMyOrders(): Promise<TransportOrder[]> {
    const res = await api.get<unknown, ApiEnvelope<TransportOrder[]>>('/transport-orders/my');
    return unwrapResult(res) || [];
  },

  async create(payload: CreateTransportOrderPayload): Promise<TransportOrder> {
    const res = await api.post<unknown, ApiEnvelope<TransportOrder>>('/transport-orders', payload);
    return unwrapResult(res);
  },

  async accept(orderId: string, transportInfo: string): Promise<TransportOrder> {
    const res = await api.post<unknown, ApiEnvelope<TransportOrder>>(
      `/transport-orders/${orderId}/accept`,
      { transportInfo },
    );
    return unwrapResult(res);
  },

  async deliverToSlaughter(orderId: string): Promise<TransportOrder> {
    const res = await api.post<unknown, ApiEnvelope<TransportOrder>>(
      `/transport-orders/${orderId}/deliver-slaughter`,
    );
    return unwrapResult(res);
  },

  async deliverToWholesale(orderId: string): Promise<TransportOrder> {
    const res = await api.post<unknown, ApiEnvelope<TransportOrder>>(
      `/transport-orders/${orderId}/deliver-wholesale`,
    );
    return unwrapResult(res);
  },

  async transportToRetail(orderId: string, transportInfo: string): Promise<TransportOrder> {
    const res = await api.post<unknown, ApiEnvelope<TransportOrder>>(
      `/transport-orders/${orderId}/transport-retail`,
      { transportInfo },
    );
    return unwrapResult(res);
  },

  async deliverToRetail(orderId: string): Promise<TransportOrder> {
    const res = await api.post<unknown, ApiEnvelope<TransportOrder>>(
      `/transport-orders/${orderId}/deliver-retail`,
    );
    return unwrapResult(res);
  },
};

export default transportOrderService;
