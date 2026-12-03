import {
  Building2,
  CheckCircle2,
  ClipboardList,
  Navigation,
  PackageCheck,
  Send,
  Store,
  Truck,
  Warehouse,
} from 'lucide-react';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getCurrentUserSession } from '../auth/access-control';
import MainLayout from '../components/layout/MainLayout';
import batchService from '../services/batch';
import organizationService from '../services/organization';
import transportOrderService from '../services/transport-order';
import type { MeatBatch, MeatBatchStatus } from '../types/batch';
import type { Organization } from '../types/organization';
import type {
  TransportDestinationType,
  TransportOrder,
  TransportOrderStatus,
} from '../types/transport-order';
import type { OrganizationType } from '../types/organization-registration';

interface FlowConfig {
  title: string;
  description: string;
  sourceLabel: string;
  destinationLabel: string;
  destinationType: TransportDestinationType;
  destinationOrganizationType: OrganizationType;
  readyStatuses: MeatBatchStatus[];
}

const flowByMsp: Record<string, FlowConfig> = {
  FarmOrgMSP: {
    title: 'Tạo chuyến từ Farm tới Lò mổ',
    description: 'Farm chọn lô, đội vận chuyển và lò mổ cụ thể để giao gia súc/lô thịt.',
    sourceLabel: 'Trang trại',
    destinationLabel: 'Lò mổ nhận lô',
    destinationType: 'SLAUGHTER',
    destinationOrganizationType: 'SLAUGHTER',
    readyStatuses: ['VETERINARY_APPROVED'],
  },
  SlaughterOrgMSP: {
    title: 'Giao lô đã đóng gói tới Nhà bán sỉ',
    description: 'Lò mổ chọn nhà bán sỉ và đội vận chuyển cụ thể sau khi lô đã đóng gói.',
    sourceLabel: 'Lò mổ',
    destinationLabel: 'Nhà bán sỉ nhận lô',
    destinationType: 'WHOLESALE',
    destinationOrganizationType: 'WHOLESALE',
    readyStatuses: ['PACKAGED'],
  },
  WholesaleOrgMSP: {
    title: 'Giao lô từ Nhà bán sỉ tới Bán lẻ',
    description: 'Nhà bán sỉ chọn cửa hàng bán lẻ và đội vận chuyển cụ thể cho chặng cuối.',
    sourceLabel: 'Nhà bán sỉ',
    destinationLabel: 'Cửa hàng bán lẻ nhận lô',
    destinationType: 'RETAIL',
    destinationOrganizationType: 'RETAIL',
    readyStatuses: ['RECEIVED_BY_WHOLESALE'],
  },
};

const destinationLabels: Record<TransportDestinationType, string> = {
  SLAUGHTER: 'Lò mổ',
  WHOLESALE: 'Nhà bán sỉ',
  RETAIL: 'Bán lẻ',
};

const statusLabels: Record<TransportOrderStatus, string> = {
  REQUESTED: 'Chờ đơn vị vận chuyển',
  ACCEPTED: 'Đã nhận chuyến',
  IN_TRANSIT: 'Đang vận chuyển',
  DELIVERED: 'Đã giao',
  CANCELLED: 'Đã hủy',
};

export const TransportTrackingScreen: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const batchIdParam = searchParams.get('batchId') || '';
  const session = getCurrentUserSession();
  const flowConfig = session ? flowByMsp[session.fabricMspId] : undefined;

  const [batches, setBatches] = useState<MeatBatch[]>([]);
  const [orders, setOrders] = useState<TransportOrder[]>([]);
  const [transportOrganizations, setTransportOrganizations] = useState<Organization[]>([]);
  const [destinationOrganizations, setDestinationOrganizations] = useState<Organization[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState(batchIdParam);
  const [selectedTransportOrgId, setSelectedTransportOrgId] = useState('');
  const [selectedDestinationOrgId, setSelectedDestinationOrgId] = useState('');
  const [transportInfo, setTransportInfo] = useState(
    'Xe đông lạnh chuyên dụng, nhiệt độ bảo quản 2°C - 4°C, GPS giám sát 24/7.',
  );
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const canCreateOrder = Boolean(flowConfig);
  const canOperateTransport = session?.fabricMspId === 'TransportOrgMSP';
  const canReceiveInbound =
    session?.fabricMspId === 'SlaughterOrgMSP' ||
    session?.fabricMspId === 'WholesaleOrgMSP' ||
    session?.fabricMspId === 'RetailOrgMSP';

  const createReadyBatches = useMemo(() => {
    if (!flowConfig) return [];
    const assignedBatchIds = new Set(
      orders
        .filter((order) => order.destinationType === flowConfig.destinationType)
        .map((order) => order.batchId),
    );
    return batches.filter(
      (batch) =>
        flowConfig.readyStatuses.includes(batch.status) && !assignedBatchIds.has(batch.batchId),
    );
  }, [batches, flowConfig, orders]);

  const inboundOrders = useMemo(() => {
    if (!session?.organizationId) return [];
    return orders.filter((order) => order.destinationOrgId === session.organizationId);
  }, [orders, session?.organizationId]);

  const outboundOrders = useMemo(() => {
    if (!session?.organizationId) return [];
    return orders.filter((order) => order.requestedByOrgId === session.organizationId);
  }, [orders, session?.organizationId]);

  useEffect(() => {
    let mounted = true;

    async function loadWorkspace() {
      setLoading(true);
      setError('');
      try {
        const [allBatches, myOrders, transportOrgs, destinationOrgs] = await Promise.all([
          batchService.getAllBatches().catch(() => []),
          transportOrderService.getMyOrders().catch(() => []),
          canCreateOrder ? organizationService.getOrganizations('TRANSPORT').catch(() => []) : [],
          flowConfig
            ? organizationService
                .getOrganizations(flowConfig.destinationOrganizationType)
                .catch(() => [])
            : [],
        ]);

        if (!mounted) return;

        setBatches(allBatches);
        setOrders(myOrders);
        setTransportOrganizations(transportOrgs);
        setDestinationOrganizations(destinationOrgs);
        setSelectedTransportOrgId((current) => current || transportOrgs[0]?.id || '');
        setSelectedDestinationOrgId((current) => current || destinationOrgs[0]?.id || '');
        setSelectedBatchId((current) => {
          if (!flowConfig) return '';
          const assignedBatchIds = new Set(
            myOrders
              .filter((order) => order.destinationType === flowConfig.destinationType)
              .map((order) => order.batchId),
          );
          const readyBatches = allBatches.filter(
            (batch) =>
              flowConfig.readyStatuses.includes(batch.status) &&
              !assignedBatchIds.has(batch.batchId),
          );
          if (current && readyBatches.some((batch) => batch.batchId === current)) return current;
          if (batchIdParam && readyBatches.some((batch) => batch.batchId === batchIdParam)) {
            return batchIdParam;
          }
          return readyBatches[0]?.batchId || '';
        });
      } catch {
        if (mounted) setError('Không tải được dữ liệu điều phối vận chuyển.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadWorkspace();

    return () => {
      mounted = false;
    };
  }, [batchIdParam, canCreateOrder, flowConfig]);

  const refreshOrders = async () => {
    setOrders(await transportOrderService.getMyOrders().catch(() => []));
  };

  const handleCreateTransportOrder = async () => {
    if (!flowConfig || !selectedBatchId || !selectedTransportOrgId || !selectedDestinationOrgId) {
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await transportOrderService.create({
        batchId: selectedBatchId,
        assignedTransportOrgId: selectedTransportOrgId,
        destinationOrgId: selectedDestinationOrgId,
        destinationType: flowConfig.destinationType,
        transportInfo,
      });
      await refreshOrders();
      alert('Đã tạo chuyến và giao cho đơn vị vận chuyển đã chọn.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Lỗi tạo chuyến vận chuyển.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAccept = async (order: TransportOrder) => {
    setSubmitting(true);
    setError('');
    try {
      await transportOrderService.accept(order.id, transportInfo || order.transportInfo || '');
      await refreshOrders();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Lỗi nhận chuyến.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartRetailTransport = async (order: TransportOrder) => {
    setSubmitting(true);
    setError('');
    try {
      await transportOrderService.transportToRetail(
        order.id,
        transportInfo || order.transportInfo || '',
      );
      await refreshOrders();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Lỗi bắt đầu vận chuyển tới bán lẻ.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeliver = async (order: TransportOrder) => {
    setSubmitting(true);
    setError('');
    try {
      if (order.destinationType === 'SLAUGHTER') {
        await transportOrderService.deliverToSlaughter(order.id);
      } else if (order.destinationType === 'WHOLESALE') {
        await transportOrderService.deliverToWholesale(order.id);
      } else {
        await transportOrderService.deliverToRetail(order.id);
      }
      await refreshOrders();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Lỗi cập nhật giao hàng.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="rounded-2xl border border-slate-800 bg-slate-950 p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Điều phối chuỗi cung ứng
              </p>
              <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold text-white">
                <Truck className="text-cyan-400" /> Vận Chuyển Theo Tổ Chức Cụ Thể
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Mỗi chuyến có tổ chức yêu cầu, đơn vị vận chuyển và điểm nhận riêng.
              </p>
            </div>

            {session && (
              <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 text-right">
                <p className="text-xs text-slate-500">Đang đăng nhập</p>
                <p className="text-sm font-bold text-slate-100">
                  {session.organizationCode || session.fabricMspId}
                </p>
                <p className="text-xs text-slate-400">{session.email}</p>
              </div>
            )}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-4">
            <StepTile icon={Building2} title="Farm" active={session?.fabricMspId === 'FarmOrgMSP'} />
            <StepTile
              icon={Warehouse}
              title="Slaughter"
              active={session?.fabricMspId === 'SlaughterOrgMSP'}
            />
            <StepTile
              icon={Store}
              title="Wholesale"
              active={session?.fabricMspId === 'WholesaleOrgMSP'}
            />
            <StepTile icon={Store} title="Retail" active={session?.fabricMspId === 'RetailOrgMSP'} />
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm font-semibold text-rose-200">
            {error}
          </div>
        )}

        {canCreateOrder && flowConfig && (
          <section className="rounded-2xl border border-slate-800 bg-slate-950 p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                  <Send size={18} className="text-emerald-400" /> {flowConfig.title}
                </h2>
                <p className="mt-1 text-sm text-slate-400">{flowConfig.description}</p>
              </div>
              <span className="w-fit rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-bold text-cyan-300">
                {flowConfig.sourceLabel} -&gt; {destinationLabels[flowConfig.destinationType]}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
              <SelectField label="Lô sẵn sàng giao" value={selectedBatchId} onChange={setSelectedBatchId}>
                {createReadyBatches.map((batch) => (
                  <option key={batch.batchId} value={batch.batchId}>
                    {batch.batchId} - {batch.animalType} ({batch.status})
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="Đơn vị vận chuyển"
                value={selectedTransportOrgId}
                onChange={setSelectedTransportOrgId}
              >
                {transportOrganizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.code} - {organization.name}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label={flowConfig.destinationLabel}
                value={selectedDestinationOrgId}
                onChange={setSelectedDestinationOrgId}
              >
                {destinationOrganizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.code} - {organization.name}
                  </option>
                ))}
              </SelectField>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_180px]">
              <textarea
                rows={3}
                value={transportInfo}
                onChange={(event) => setTransportInfo(event.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm text-slate-200 outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={handleCreateTransportOrder}
                disabled={
                  submitting ||
                  loading ||
                  !selectedBatchId ||
                  !selectedTransportOrgId ||
                  !selectedDestinationOrgId
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-black text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                <Send size={17} />
                Tạo Chuyến
              </button>
            </div>

            {createReadyBatches.length === 0 && (
              <p className="mt-3 text-xs text-amber-300">
                Chưa có lô ở trạng thái phù hợp hoặc lô đã có chuyến cho chặng này.
              </p>
            )}
          </section>
        )}

        {canOperateTransport && (
          <section className="rounded-2xl border border-slate-800 bg-slate-950 p-5">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Navigation size={18} className="text-purple-400" /> Thông Tin Phương Tiện
            </h2>
            <textarea
              rows={3}
              value={transportInfo}
              onChange={(event) => setTransportInfo(event.target.value)}
              className="mt-4 w-full rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm text-slate-200 outline-none focus:border-purple-500"
            />
          </section>
        )}

        {canReceiveInbound && inboundOrders.length > 0 && (
          <OrderSection
            title="Chuyến Giao Tới Tổ Chức Của Bạn"
            icon={PackageCheck}
            orders={inboundOrders}
            navigate={navigate}
          />
        )}

        {canCreateOrder && outboundOrders.length > 0 && (
          <OrderSection
            title="Chuyến Bạn Đã Tạo"
            icon={ClipboardList}
            orders={outboundOrders}
            navigate={navigate}
          />
        )}

        <section className="rounded-2xl border border-slate-800 bg-slate-950 p-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <ClipboardList size={18} className="text-blue-400" /> Danh Sách Chuyến Liên Quan
          </h2>

          {loading ? (
            <p className="mt-4 text-sm text-slate-400">Đang tải dữ liệu vận chuyển...</p>
          ) : orders.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">
              Chưa có chuyến nào được tạo hoặc giao cho tổ chức hiện tại.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3">
              {orders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  canOperateTransport={canOperateTransport}
                  submitting={submitting}
                  onAccept={handleAccept}
                  onStartRetailTransport={handleStartRetailTransport}
                  onDeliver={handleDeliver}
                  onViewBatch={() => navigate(`/batches/${order.batchId}`)}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </MainLayout>
  );
};

function StepTile({
  icon: Icon,
  title,
  active,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  title: string;
  active: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-3 ${
        active
          ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200'
          : 'border-slate-800 bg-slate-900 text-slate-400'
      }`}
    >
      <Icon size={18} className={active ? 'text-emerald-300' : 'text-slate-500'} />
      <p className="mt-2 text-sm font-bold">{title}</p>
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 outline-none focus:border-emerald-500"
      >
        {children}
      </select>
    </label>
  );
}

function OrderSection({
  title,
  icon: Icon,
  orders,
  navigate,
}: {
  title: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  orders: TransportOrder[];
  navigate: (path: string) => void;
}) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-950 p-5">
      <h2 className="flex items-center gap-2 text-lg font-bold text-white">
        <Icon size={18} className="text-cyan-400" /> {title}
      </h2>
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {orders.slice(0, 4).map((order) => (
          <button
            key={order.id}
            type="button"
            onClick={() => navigate(`/batches/${order.batchId}`)}
            className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-left hover:border-cyan-500/50"
          >
            <p className="text-sm font-bold text-white">{order.batchId}</p>
            <p className="mt-1 text-xs text-slate-400">
              {order.requestedByOrgCode} -&gt; {order.assignedTransportOrgCode} -&gt;{' '}
              {order.destinationOrgCode}
            </p>
            <p className="mt-2 text-xs font-bold text-cyan-300">{statusLabels[order.status]}</p>
          </button>
        ))}
      </div>
    </section>
  );
}

function OrderCard({
  order,
  canOperateTransport,
  submitting,
  onAccept,
  onStartRetailTransport,
  onDeliver,
  onViewBatch,
}: {
  order: TransportOrder;
  canOperateTransport: boolean;
  submitting: boolean;
  onAccept: (order: TransportOrder) => void;
  onStartRetailTransport: (order: TransportOrder) => void;
  onDeliver: (order: TransportOrder) => void;
  onViewBatch: () => void;
}) {
  return (
    <article className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-base font-bold text-white">{order.batchId}</p>
            <StatusBadge status={order.status} />
            <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-300">
              {destinationLabels[order.destinationType]}
            </span>
          </div>
          <p className="mt-2 text-sm text-slate-300">
            {order.requestedByOrgCode} -&gt; {order.assignedTransportOrgCode} -&gt;{' '}
            {order.destinationOrgCode}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Nguồn: {order.requestedByOrgName} | Vận chuyển: {order.assignedTransportOrgName} |
            Đích: {order.destinationOrgName}
          </p>
        </div>

        <button
          type="button"
          onClick={onViewBatch}
          className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-bold text-slate-200 hover:border-blue-500/60 hover:text-blue-300"
        >
          Xem Lô
        </button>
      </div>

      {order.transportInfo && (
        <p className="mt-3 border-t border-slate-800 pt-3 text-xs text-slate-400">
          {order.transportInfo}
        </p>
      )}

      {canOperateTransport && (
        <div className="mt-4 flex flex-wrap gap-2">
          {order.status === 'REQUESTED' && order.destinationType !== 'RETAIL' && (
            <ActionButton
              label="Nhận Chuyến"
              disabled={submitting}
              onClick={() => onAccept(order)}
            />
          )}
          {order.status === 'REQUESTED' && order.destinationType === 'RETAIL' && (
            <ActionButton
              label="Bắt Đầu Vận Chuyển"
              disabled={submitting}
              onClick={() => onStartRetailTransport(order)}
            />
          )}
          {order.status === 'ACCEPTED' && order.destinationType !== 'RETAIL' && (
            <ActionButton
              label="Xác Nhận Đã Giao"
              disabled={submitting}
              onClick={() => onDeliver(order)}
            />
          )}
          {order.status === 'IN_TRANSIT' && order.destinationType === 'RETAIL' && (
            <ActionButton
              label="Giao Tới Bán Lẻ"
              disabled={submitting}
              onClick={() => onDeliver(order)}
            />
          )}
        </div>
      )}
    </article>
  );
}

function StatusBadge({ status }: { status: TransportOrderStatus }) {
  const styles: Record<TransportOrderStatus, string> = {
    REQUESTED: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    ACCEPTED: 'border-purple-500/30 bg-purple-500/10 text-purple-300',
    IN_TRANSIT: 'border-blue-500/30 bg-blue-500/10 text-blue-300',
    DELIVERED: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    CANCELLED: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  };

  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold ${styles[status]}`}>
      {status === 'DELIVERED' && <CheckCircle2 size={13} />}
      {statusLabels[status]}
    </span>
  );
}

function ActionButton({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="rounded-lg bg-emerald-500 px-3 py-2 text-xs font-black text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
    >
      {label}
    </button>
  );
}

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

export default TransportTrackingScreen;
