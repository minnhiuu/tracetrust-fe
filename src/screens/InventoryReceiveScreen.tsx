import { Building, ClipboardCheck, PackageCheck, Warehouse } from 'lucide-react';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getCurrentUserSession } from '../auth/access-control';
import MainLayout from '../components/layout/MainLayout';
import batchService from '../services/batch';
import transportOrderService from '../services/transport-order';
import type { MeatBatch, MeatBatchStatus } from '../types/batch';
import type { TransportOrder } from '../types/transport-order';

const readyStatusByMsp: Record<string, MeatBatchStatus> = {
  SlaughterOrgMSP: 'DELIVERED_TO_SLAUGHTER',
  WholesaleOrgMSP: 'WAITING_FOR_WHOLESALE',
  RetailOrgMSP: 'DELIVERED_TO_RETAIL',
};

const receiveTitleByMsp: Record<string, string> = {
  SlaughterOrgMSP: 'Lò mổ tiếp nhận lô từ Farm',
  WholesaleOrgMSP: 'Nhà bán sỉ tiếp nhận lô từ Lò mổ',
  RetailOrgMSP: 'Bán lẻ tiếp nhận lô từ Nhà bán sỉ',
};

const actionLabelByMsp: Record<string, string> = {
  SlaughterOrgMSP: 'Nhập Kho Lò Mổ',
  WholesaleOrgMSP: 'Nhập Kho Bán Sỉ',
  RetailOrgMSP: 'Nhập Kho Bán Lẻ',
};

export const InventoryReceiveScreen: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const batchIdParam = searchParams.get('batchId') || '';
  const session = getCurrentUserSession();
  const readyStatus = session ? readyStatusByMsp[session.fabricMspId] : undefined;

  const [batches, setBatches] = useState<MeatBatch[]>([]);
  const [orders, setOrders] = useState<TransportOrder[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState(batchIdParam);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const batchById = useMemo(
    () => new Map(batches.map((batch) => [batch.batchId, batch])),
    [batches],
  );

  const deliveredInboundOrders = useMemo(() => {
    if (!session?.organizationId) return [];
    return orders.filter(
      (order) =>
        order.destinationOrgId === session.organizationId &&
        order.status === 'DELIVERED' &&
        (!readyStatus || batchById.get(order.batchId)?.status === readyStatus),
    );
  }, [batchById, orders, readyStatus, session?.organizationId]);

  const readyBatches = useMemo(() => {
    if (!readyStatus) return [];
    const inboundBatchIds = new Set(deliveredInboundOrders.map((order) => order.batchId));
    return batches.filter(
      (batch) => batch.status === readyStatus && inboundBatchIds.has(batch.batchId),
    );
  }, [batches, deliveredInboundOrders, readyStatus]);

  const selectedBatch = batches.find((batch) => batch.batchId === selectedBatchId);
  const canSubmit = Boolean(
    session?.organizationCode && selectedBatch && (!readyStatus || selectedBatch.status === readyStatus),
  );

  useEffect(() => {
    let mounted = true;

    async function loadWorkspace() {
      setLoading(true);
      setError('');
      try {
        const [allBatches, myOrders] = await Promise.all([
          batchService.getAllBatches().catch(() => []),
          transportOrderService.getMyOrders().catch(() => []),
        ]);

        if (!mounted) return;

        setBatches(allBatches);
        setOrders(myOrders);
        setSelectedBatchId((current) => {
          const preferredIds = new Set(
            myOrders
              .filter(
                (order) =>
                  order.destinationOrgId === session?.organizationId && order.status === 'DELIVERED',
              )
              .map((order) => order.batchId),
          );
          const preferred = allBatches.find(
            (batch) =>
              (!readyStatus || batch.status === readyStatus) &&
              (preferredIds.size === 0 || preferredIds.has(batch.batchId)),
          );
          const readyCandidates = allBatches.filter(
            (batch) =>
              (!readyStatus || batch.status === readyStatus) &&
              preferredIds.has(batch.batchId),
          );
          if (current && readyCandidates.some((batch) => batch.batchId === current)) return current;
          if (batchIdParam && readyCandidates.some((batch) => batch.batchId === batchIdParam)) {
            return batchIdParam;
          }
          return preferred?.batchId || readyCandidates[0]?.batchId || '';
        });
      } catch {
        if (mounted) setError('Không tải được dữ liệu nhập kho.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadWorkspace();

    return () => {
      mounted = false;
    };
  }, [batchIdParam, readyStatus, session?.organizationId]);

  const handleReceive = async () => {
    if (!selectedBatchId || !session?.organizationCode) return;

    setSubmitting(true);
    setError('');
    try {
      if (session.fabricMspId === 'SlaughterOrgMSP') {
        await batchService.receiveAtSlaughter({
          batchId: selectedBatchId,
          slaughterId: session.organizationCode,
        });
      } else if (session.fabricMspId === 'WholesaleOrgMSP') {
        await batchService.receiveWholesale({
          batchId: selectedBatchId,
          wholesaleId: session.organizationCode,
        });
      } else if (session.fabricMspId === 'RetailOrgMSP') {
        await batchService.receiveRetail({
          batchId: selectedBatchId,
          retailId: session.organizationCode,
        });
      }

      alert('Đã ghi nhận nhập kho cho tổ chức hiện tại.');
      navigate(`/batches/${selectedBatchId}`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Lỗi nhập kho.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="mx-auto max-w-5xl space-y-6">
        <section className="rounded-2xl border border-slate-800 bg-slate-950 p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Nhập kho theo chuyến được giao
              </p>
              <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold text-white">
                <Warehouse className="text-cyan-400" /> Quản Lý Nhập Kho
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Chỉ ưu tiên các lô được giao tới đúng tổ chức đang đăng nhập.
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 text-right">
              <p className="text-xs text-slate-500">Tổ chức tiếp nhận</p>
              <p className="text-sm font-bold text-white">
                {session?.organizationCode || session?.fabricMspId || 'N/A'}
              </p>
              <p className="text-xs text-slate-400">{session?.email}</p>
            </div>
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm font-semibold text-rose-200">
            {error}
          </div>
        )}

        {deliveredInboundOrders.length > 0 && (
          <section className="rounded-2xl border border-slate-800 bg-slate-950 p-5">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <PackageCheck size={18} className="text-emerald-400" /> Chuyến Đã Giao Tới Bạn
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {deliveredInboundOrders.slice(0, 4).map((order) => (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => setSelectedBatchId(order.batchId)}
                  className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-left hover:border-emerald-500/50"
                >
                  <p className="text-sm font-bold text-white">{order.batchId}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {order.requestedByOrgCode} -&gt; {order.assignedTransportOrgCode} -&gt;{' '}
                    {order.destinationOrgCode}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="rounded-2xl border border-slate-800 bg-slate-950 p-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <ClipboardCheck size={18} className="text-cyan-400" />{' '}
            {session ? receiveTitleByMsp[session.fabricMspId] : 'Chọn lô nhập kho'}
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_220px]">
            <label>
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Lô có thể nhập kho
              </span>
              <select
                value={selectedBatchId}
                onChange={(event) => setSelectedBatchId(event.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm font-bold text-emerald-300 outline-none focus:border-cyan-500"
              >
                {readyBatches.map((batch) => (
                  <option key={batch.batchId} value={batch.batchId}>
                    {batch.batchId} - {batch.animalType} ({batch.status})
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={handleReceive}
              disabled={loading || submitting || !canSubmit}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-3 text-sm font-black text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
            >
              <Building size={17} />
              {session ? actionLabelByMsp[session.fabricMspId] : 'Nhập kho'}
            </button>
          </div>

          {selectedBatch && readyStatus && selectedBatch.status !== readyStatus && (
            <p className="mt-3 text-xs font-semibold text-amber-300">
              Lô đang chọn có trạng thái {selectedBatch.status}; cần {readyStatus} để nhập kho ở vai
              trò hiện tại.
            </p>
          )}

          {!loading && readyBatches.length === 0 && (
            <p className="mt-3 text-xs text-slate-400">
              Chưa có lô nào ở trạng thái nhập kho phù hợp với tổ chức hiện tại.
            </p>
          )}
        </section>
      </div>
    </MainLayout>
  );
};

function getApiErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object' && 'response' in error) {
    const response = (error as { response?: { data?: { message?: string } } }).response;
    return response?.data?.message || fallback;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}

export default InventoryReceiveScreen;
