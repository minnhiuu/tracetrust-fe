export type TransportDestinationType = 'SLAUGHTER' | 'WHOLESALE' | 'RETAIL';

export type TransportOrderStatus = 'REQUESTED' | 'ACCEPTED' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED';

export interface TransportOrder {
  id: string;
  batchId: string;
  contractId?: string;
  requestedByOrgId: string;
  requestedByOrgCode: string;
  requestedByOrgName: string;
  requestedByMspId: string;
  requestedByEmail: string;
  requestedAt: string;
  assignedTransportOrgId: string;
  assignedTransportOrgCode: string;
  assignedTransportOrgName: string;
  assignedTransportMspId: string;
  destinationOrgId: string;
  destinationOrgCode: string;
  destinationOrgName: string;
  destinationMspId: string;
  destinationType: TransportDestinationType;
  status: TransportOrderStatus;
  transportInfo?: string;
  assignedDriverAccountId?: string;
  assignedDriverEmail?: string;
  assignedDriverName?: string;
  vehiclePlate?: string;
  acceptedByEmail?: string;
  acceptedAt?: string;
  deliveredByEmail?: string;
  deliveredAt?: string;
}

export interface TransportDriver {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  vehiclePlate: string;
  available: boolean;
}

export interface CreateTransportOrderPayload {
  batchId: string;
  contractId?: string;
  assignedTransportOrgId: string;
  destinationOrgId: string;
  destinationType: TransportDestinationType;
  transportInfo?: string;
}
