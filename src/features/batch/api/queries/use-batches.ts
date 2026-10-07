import { useQuery } from '@tanstack/react-query';
import batchService from '../../../../services/batch';
import type { MeatBatch } from '../../types';

export const useBatches = () => {
  return useQuery<MeatBatch[]>({
    queryKey: ['batches'],
    queryFn: () => batchService.getAllBatches(),
  });
};

export const useBatchDetail = (batchId?: string) => {
  return useQuery<MeatBatch | null>({
    queryKey: ['batch', batchId],
    queryFn: () => (batchId ? batchService.getBatchById(batchId) : Promise.resolve(null)),
    enabled: !!batchId,
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 3000),
  });
};

export const useBatchHistory = (batchId?: string) => {
  return useQuery({
    queryKey: ['batch-history', batchId],
    queryFn: () => (batchId ? batchService.getBatchHistory(batchId) : Promise.resolve([])),
    enabled: !!batchId,
  });
};
