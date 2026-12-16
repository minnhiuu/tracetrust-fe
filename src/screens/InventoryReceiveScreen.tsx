import { CheckCircle2, Eye, PackageCheck, Truck, X } from 'lucide-react';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getCurrentUserSession } from '../auth/access-control';
import MainLayout from '../components/layout/MainLayout';
import { notify } from '../components/ui/NotificationHost';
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
  RetailOrgMSP: 'Bán lẻ tiếp nhận lô thịt đóng gói từ Lò mổ',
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
  const isRetail = session?.fabricMspId === 'RetailOrgMSP';

  const [activeTab, setActiveTab] = useState<'pending' | 'received'>('pending');
  const [batches, setBatches] = useState<MeatBatch[]>([]);
  const [orders, setOrders] = useState<TransportOrder[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState(batchIdParam);
  const [inspectingBatchId, setInspectingBatchId] = useState<string | null>(batchIdParam || null);
  const [actualQuantity, setActualQuantity] = useState('');
  const [receivedTemperature, setReceivedTemperature] = useState('');
  const [warehouseZone, setWarehouseZone] = useState('');
  const [sealStatus, setSealStatus] = useState<'INTACT' | 'MINOR_LOSS'>('INTACT');
  const [receiveNote, setReceiveNote] = useState('');
  const [verifiedCheck, setVerifiedCheck] = useState(false);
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

  const receivedBatches = useMemo(() => {
    const receivedStatusesByMsp: Record<string, MeatBatchStatus[]> = {
      SlaughterOrgMSP: ['RECEIVED_AT_SLAUGHTER', 'SLAUGHTERED', 'PACKAGED'],
      WholesaleOrgMSP: ['RECEIVED_BY_WHOLESALE'],
      RetailOrgMSP: ['RECEIVED_BY_RETAIL', 'ON_SHELF'],
    };
    const allowed = session ? receivedStatusesByMsp[session.fabricMspId] || [] : [];
    const orgOrderBatchIds = new Set(
      orders
        .filter((o) => o.destinationOrgId === session?.organizationId && o.status === 'DELIVERED')
        .map((o) => o.batchId),
    );
    return batches.filter(
      (b) => allowed.includes(b.status) && (orgOrderBatchIds.size === 0 || orgOrderBatchIds.has(b.batchId)),
    );
  }, [batches, orders, session]);

  const orderByBatchId = useMemo(
    () => new Map(deliveredInboundOrders.map((order) => [order.batchId, order])),
    [deliveredInboundOrders],
  );

  const inspectingBatch = batches.find((batch) => batch.batchId === inspectingBatchId) || null;
  const inspectingOrder = inspectingBatchId ? orderByBatchId.get(inspectingBatchId) : undefined;

  const openInspectModal = (batch: MeatBatch) => {
    setSelectedBatchId(batch.batchId);
    setInspectingBatchId(batch.batchId);
    const summary = formatBatchSupplySummary(batch, isRetail);
    setActualQuantity(isRetail ? (batch.packageInfo ? summary.quantityLabel : '') : (batch.quantity || ''));
    setReceivedTemperature(isRetail ? '2.5°C · Đạt chuẩn' : 'Đạt chuẩn kiểm dịch');
    setWarehouseZone(
      isRetail
        ? 'Kho lạnh siêu thị A1 (0°C – 4°C)'
        : session?.fabricMspId === 'SlaughterOrgMSP'
          ? 'Chuồng chờ mổ A1'
          : 'Kho mát trung chuyển B1',
    );
    setSealStatus('INTACT');
    setReceiveNote(
      isRetail
        ? 'Đã đối chiếu tem QR, số khay và bao bì MAP nguyên vẹn.'
        : 'Đã đối chiếu hồ sơ kiểm dịch và số lượng thực tế.',
    );
    setVerifiedCheck(true);
    if (isRetail) {
      batchService
        .getBatchDetailFields(batch.batchId)
        .then((detail) => {
          if (!detail) return;
          if (!batch.packageInfo && (detail.packageCount || detail.unitWeightKg)) {
            const parts = [
              detail.packageCount ? `${detail.packageCount} khay` : '',
              detail.unitWeightKg ? `${detail.unitWeightKg} kg` : '',
            ].filter(Boolean);
            if (parts.length > 0) setActualQuantity(parts.join(' · '));
          }
          if (detail.storageCondition) {
            setReceivedTemperature(detail.storageCondition);
          }
        })
        .catch(() => {});
    }
  };

  const handleReceive = async (targetBatchId?: string) => {
    const batchIdToReceive = targetBatchId || selectedBatchId;
    if (!batchIdToReceive || !session?.organizationCode) return;

    const qcFields = {
      actualQuantity: actualQuantity.trim(),
      receivedTemperature: receivedTemperature.trim(),
      warehouseZone: warehouseZone.trim(),
      sealStatus,
      receiveNote: receiveNote.trim() || undefined,
    };

    setSubmitting(true);
    setError('');
    try {
      if (session.fabricMspId === 'SlaughterOrgMSP') {
        await batchService.receiveAtSlaughter({
          batchId: batchIdToReceive,
          slaughterId: session.organizationCode,
          ...qcFields,
        });
      } else if (session.fabricMspId === 'WholesaleOrgMSP') {
        await batchService.receiveWholesale({
          batchId: batchIdToReceive,
          wholesaleId: session.organizationCode,
          ...qcFields,
        });
      } else if (session.fabricMspId === 'RetailOrgMSP') {
        await batchService.receiveRetail({
          batchId: batchIdToReceive,
          retailId: session.organizationCode,
          ...qcFields,
        });
      }

      notify('Đã lập biên bản kiểm tra và ghi nhận nhập kho thành công.');
      if (session.fabricMspId === 'SlaughterOrgMSP') {
        navigate(`/slaughter?batchId=${encodeURIComponent(batchIdToReceive)}`);
      } else if (session.fabricMspId === 'RetailOrgMSP') {
        navigate(`/retail?batchId=${encodeURIComponent(batchIdToReceive)}`);
      } else {
        navigate(`/batches/${batchIdToReceive}`);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Lỗi nhập kho.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Header + Tabs */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#111827]">Quản Lý Nhập Kho</h1>
            <p className="text-xs text-[#6B7280] mt-0.5">
              {session ? receiveTitleByMsp[session.fabricMspId] : 'Kiểm tra & tiếp nhận lô hàng đã giao tới kho.'}
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab('pending')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === 'pending' ? 'bg-[#1EB35A] text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <PackageCheck size={14} /> Chờ nhập kho ({readyBatches.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('received')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === 'received' ? 'bg-[#1EB35A] text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Đã nhập kho ({receivedBatches.length})
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
            {error}
          </div>
        )}

        {/* Transparent Inbound Table */}
        {activeTab === 'pending' && (
          <section className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
            {loading ? (
              <p className="p-6 text-sm text-[#6B7280]">Đang tải danh sách lô chờ nhập kho...</p>
            ) : readyBatches.length === 0 ? (
              <div className="p-10 text-center space-y-1">
                <p className="text-sm font-semibold text-[#374151]">Chưa có lô nào chờ nhập kho</p>
                <p className="text-xs text-[#6B7280]">
                  Lô hàng chỉ hiển thị ở đây sau khi tài xế xác nhận đã bàn giao tới tổ chức của bạn.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr>
                      <th className="px-4 py-3 font-bold">Mã lô & Sản phẩm</th>
                      <th className="px-4 py-3 font-bold">Đơn vị giao & Tài xế</th>
                      <th className="px-4 py-3 font-bold">Số lượng</th>
                      <th className="px-4 py-3 font-bold">Thời gian giao</th>
                      <th className="px-4 py-3 font-bold text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {readyBatches.map((batch) => {
                      const order = orderByBatchId.get(batch.batchId);
                      return (
                        <tr key={batch.batchId}>
                          <td className="px-4 py-3">
                            <p className="font-mono font-bold text-[#148A43]">{batch.batchId}</p>
                            <p className="text-[#374151] font-medium">
                              {formatBatchSupplySummary(batch, isRetail).productLabel}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#111827]">
                              {order?.requestedByOrgName || batch.farmId || '—'}
                            </p>
                            <p className="text-[11px] text-[#6B7280] flex items-center gap-1 mt-0.5">
                              <Truck size={12} className="text-[#148A43]" />
                              {order?.assignedDriverName
                                ? `${order.assignedDriverName}${order.vehiclePlate ? ` · ${order.vehiclePlate}` : ''}`
                                : order?.deliveredByEmail || 'Đã xác nhận giao'}
                            </p>
                          </td>
                          <td className="px-4 py-3 font-semibold text-[#111827]">
                            {formatBatchSupplySummary(batch, isRetail).quantityLabel}
                          </td>
                          <td className="px-4 py-3 text-[#6B7280]">
                            {order?.deliveredAt
                              ? new Date(order.deliveredAt).toLocaleString('vi-VN')
                              : '—'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openInspectModal(batch)}
                                className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg bg-[#1EB35A] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#16A34A] transition"
                              >
                                <CheckCircle2 size={13} /> Kiểm tra & Nhập kho
                              </button>
                              <button
                                type="button"
                                onClick={() => navigate(`/batches/${batch.batchId}`)}
                                className="whitespace-nowrap inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#1EB35A] hover:text-[#148A43] transition"
                              >
                                <Eye size={13} /> Xem lô
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeTab === 'received' && (
          <section className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
            {receivedBatches.length === 0 ? (
              <p className="p-8 text-center text-sm text-[#6B7280]">Chưa có lô nào đã nhập kho.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr>
                      <th className="px-4 py-3 font-bold">Mã lô</th>
                      <th className="px-4 py-3 font-bold">Sản phẩm</th>
                      <th className="px-4 py-3 font-bold">Số lượng</th>
                      <th className="px-4 py-3 font-bold">Trạng thái hiện tại</th>
                      <th className="px-4 py-3 font-bold text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {receivedBatches.map((batch) => {
                      const summary = formatBatchSupplySummary(batch, isRetail);
                      return (
                        <tr key={batch.batchId}>
                          <td className="px-4 py-3 font-mono font-bold text-[#148A43]">{batch.batchId}</td>
                          <td className="px-4 py-3 font-medium text-[#111827]">{summary.productLabel}</td>
                          <td className="px-4 py-3 text-[#374151]">{summary.quantityLabel}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex rounded-full bg-[#E8F8EE] px-2.5 py-0.5 text-[11px] font-bold text-[#148A43]">
                            {batch.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => navigate(`/batches/${batch.batchId}`)}
                            className="whitespace-nowrap inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#1EB35A] hover:text-[#148A43]"
                          >
                            <Eye size={13} /> Xem lô
                          </button>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* Inspection & Verification Modal before Receiving */}
        {inspectingBatch && (
          <div
            onClick={() => setInspectingBatchId(null)}
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <span className="inline-flex rounded-full bg-[#E8F8EE] px-2.5 py-0.5 text-[11px] font-bold text-[#148A43]">
                    Biên bản kiểm tra & tiếp nhận kho
                  </span>
                  <h2 className="text-lg font-bold text-[#111827] mt-1">
                    Nhập kho · {inspectingBatch.batchId}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectingBatchId(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-4 text-xs space-y-1.5">
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500">Chứng từ giao hàng:</span>
                  <span className="font-bold text-slate-900 text-right">
                    {formatBatchSupplySummary(inspectingBatch, isRetail).productLabel} ·{' '}
                    {formatBatchSupplySummary(inspectingBatch, isRetail).quantityLabel}
                  </span>
                </div>
                {isRetail && inspectingBatch.packageInfo && (
                  <div className="pt-1 text-[11px] text-slate-700 border-t border-slate-200/80">
                    <strong>Chi tiết khay đóng gói:</strong>{' '}
                    {inspectingBatch.packageInfo.split('|')[0]?.trim()}
                  </div>
                )}
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500">Đơn vị giao & Tài xế:</span>
                  <span className="font-semibold text-[#148A43] text-right">
                    {inspectingOrder?.requestedByOrgName || inspectingBatch.farmId || '—'} ·{' '}
                    {inspectingOrder?.assignedDriverName || inspectingOrder?.deliveredByEmail || '—'}
                    {inspectingOrder?.vehiclePlate ? ` (${inspectingOrder.vehiclePlate})` : ''}
                  </span>
                </div>
                {inspectingOrder?.transportInfo && (
                  <div className="pt-1.5 border-t border-slate-200 text-slate-700">
                    <strong>Ghi chú vận chuyển:</strong> {inspectingOrder.transportInfo}
                  </div>
                )}
              </div>

              {/* Practical QC Receiving Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="block">
                  <span className="font-semibold text-slate-700 block mb-1">
                    Số lượng / Trọng lượng thực nhận *
                  </span>
                  <input
                    type="text"
                    value={actualQuantity}
                    onChange={(e) => setActualQuantity(e.target.value)}
                    placeholder={isRetail ? 'VD: 1.655 khay (2.055 kg)' : 'VD: 50 con (5.180 kg)'}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-[#1EB35A]"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700 block mb-1">
                    Nhiệt độ / Tình trạng tiếp nhận *
                  </span>
                  <input
                    type="text"
                    value={receivedTemperature}
                    onChange={(e) => setReceivedTemperature(e.target.value)}
                    placeholder="VD: 2.8°C hoặc Đạt chuẩn"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-[#1EB35A]"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700 block mb-1">
                    {isRetail ? 'Kho lạnh / Quầy bảo quản *' : 'Khu vực lưu trữ / Chuồng tiếp nhận *'}
                  </span>
                  <input
                    type="text"
                    value={warehouseZone}
                    onChange={(e) => setWarehouseZone(e.target.value)}
                    placeholder={isRetail ? 'VD: Kho lạnh siêu thị A1 (0°C – 4°C)' : 'VD: Chuồng chờ mổ A1'}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-[#1EB35A]"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700 block mb-1">
                    Niêm phong & Cảm quan
                  </span>
                  <select
                    value={sealStatus}
                    onChange={(e) => setSealStatus(e.target.value as 'INTACT' | 'MINOR_LOSS')}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-[#1EB35A]"
                  >
                    <option value="INTACT">Nguyên vẹn · Đạt chuẩn</option>
                    <option value="MINOR_LOSS">Có hao hụt nhẹ (kèm ghi chú)</option>
                  </select>
                </label>
                <label className="block sm:col-span-2">
                  <span className="font-semibold text-slate-700 block mb-1">
                    Ghi chú biên bản nhập kho
                  </span>
                  <textarea
                    rows={2}
                    value={receiveNote}
                    onChange={(e) => setReceiveNote(e.target.value)}
                    placeholder={
                      isRetail
                        ? 'VD: Đã đối chiếu tem QR, số khay, bao bì MAP nguyên vẹn...'
                        : 'VD: Đã đối chiếu tai số, hồ sơ kiểm dịch hợp lệ...'
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-[#1EB35A]"
                  />
                </label>
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#14532D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={verifiedCheck}
                  onChange={(e) => setVerifiedCheck(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1EB35A]"
                />
                <span>
                  Tôi xác nhận đã cân đo/kiểm tra thực tế và chịu trách nhiệm lưu biên bản nhập kho
                  lên hệ thống TraceTrust.
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setInspectingBatchId(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  disabled={
                    submitting ||
                    !verifiedCheck ||
                    !actualQuantity.trim() ||
                    !receivedTemperature.trim() ||
                    !warehouseZone.trim()
                  }
                  onClick={() => handleReceive(inspectingBatch.batchId)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1EB35A] px-4 py-2 text-xs font-bold text-white hover:bg-[#16A34A] disabled:opacity-50"
                >
                  <CheckCircle2 size={14} />
                  {session ? actionLabelByMsp[session.fabricMspId] : 'Xác nhận nhập kho'}
                </button>
              </div>
            </div>
          </div>
        )}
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

function formatBatchSupplySummary(batch: MeatBatch, isRetail: boolean) {
  if (!isRetail || !batch.packageInfo) {
    return {
      productLabel: batch.animalType,
      quantityLabel: batch.quantity || '—',
    };
  }
  const parts = batch.packageInfo.split('|').map((p) => p.trim());
  const cuts = parts[0]
    ? parts[0]
        .split(';')
        .map((seg) => seg.replace(/\([^)]*\)/g, '').trim())
        .filter(Boolean)
        .join(', ')
    : batch.animalType;
  const totalPart = parts.find((p) => p.toLowerCase().startsWith('tổng:'));
  const quantityLabel = totalPart
    ? totalPart.replace(/^tổng:\s*/i, '').trim()
    : batch.quantity || '—';
  return {
    productLabel: cuts || batch.animalType,
    quantityLabel,
  };
}

export default InventoryReceiveScreen;
