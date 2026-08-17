import { useMutation, useQueryClient } from '@tanstack/react-query';
import batchService from '../../../../services/batch';
import type {
  AcceptTransportRequest,
  CreateBatchRequest,
  InspectMeatRequest,
  PackageMeatRequest,
  RecallBatchRequest,
  ReceiveAtSlaughterRequest,
  ReceiveRetailRequest,
  ReceiveWholesaleRequest,
  RecordSlaughterRequest,
  ReleaseBatchRequest,
  SuspendBatchRequest,
  TransportToRetailRequest,
  UpdateHealthRecordRequest,
  VerifyHealthRequest,
} from '../../types';

export const useCreateBatchMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateBatchRequest) => batchService.createBatch(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
    },
  });
};

export const useUpdateHealthRecordMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateHealthRecordRequest) => batchService.updateHealthRecord(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['batch', variables.batchId] });
    },
  });
};

export const useVerifyHealthMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: VerifyHealthRequest) => batchService.verifyHealth(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['batch', variables.batchId] });
    },
  });
};

export const useInspectMeatMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: InspectMeatRequest) => batchService.inspectMeat(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['batch', variables.batchId] });
    },
  });
};

export const useAcceptTransportMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AcceptTransportRequest) => batchService.acceptTransport(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['batch', variables.batchId] });
    },
  });
};

export const useTransportToRetailMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: TransportToRetailRequest) => batchService.transportToRetail(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['batch', variables.batchId] });
    },
  });
};

export const useRecordSlaughterMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: RecordSlaughterRequest) => batchService.recordSlaughter(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['batch', variables.batchId] });
    },
  });
};

export const usePackageMeatMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: PackageMeatRequest) => batchService.packageMeat(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['batch', variables.batchId] });
    },
  });
};

export const useReceiveSlaughterMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ReceiveAtSlaughterRequest) => batchService.receiveAtSlaughter(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['batch', variables.batchId] });
    },
  });
};

export const useReceiveWholesaleMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ReceiveWholesaleRequest) => batchService.receiveWholesale(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['batch', variables.batchId] });
    },
  });
};

export const useReceiveRetailMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ReceiveRetailRequest) => batchService.receiveRetail(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['batch', variables.batchId] });
    },
  });
};

export const usePutOnShelfMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (batchId: string) => batchService.putOnShelf(batchId),
    onSuccess: (_, batchId) => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['batch', batchId] });
    },
  });
};

export const useSellProductMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (batchId: string) => batchService.sellProduct(batchId),
    onSuccess: (_, batchId) => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['batch', batchId] });
    },
  });
};

export const useSuspendBatchMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SuspendBatchRequest) => batchService.suspendBatch(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['batch', variables.batchId] });
    },
  });
};

export const useRecallBatchMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: RecallBatchRequest) => batchService.recallBatch(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['batch', variables.batchId] });
    },
  });
};

export const useReleaseBatchMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ReleaseBatchRequest) => batchService.releaseBatch(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['batch', variables.batchId] });
    },
  });
};
