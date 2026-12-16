import {
  CheckCircle2,
  Eye,
  Plus,
  Send,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getCurrentUserSession } from '../auth/access-control';
import MainLayout from '../components/layout/MainLayout';
import { notify } from '../components/ui/NotificationHost';
import batchService from '../services/batch';
import organizationService from '../services/organization';
import transportOrderService from '../services/transport-order';
import type { MeatBatch, MeatBatchStatus } from '../types/batch';
import type { Organization } from '../types/organization';
import type {
  TransportDestinationType,
  TransportDriver,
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
    title: 'Giao lô đã đóng gói tới Siêu thị',
    description: 'Lò mổ chọn siêu thị và đội vận chuyển cụ thể sau khi lô đã đóng gói.',
    sourceLabel: 'Lò mổ',
    destinationLabel: 'Siêu thị nhận lô',
    destinationType: 'RETAIL',
    destinationOrganizationType: 'RETAIL',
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
  const [activeTab, setActiveTab] = useState<'list' | 'create' | 'drivers'>('list');
  const [viewingOrderId, setViewingOrderId] = useState<string | null>(null);
  const [orders, setOrders] = useState<TransportOrder[]>([]);
  const [drivers, setDrivers] = useState<TransportDriver[]>([]);
  const [showAddDriver, setShowAddDriver] = useState(false);
  const [newDriverName, setNewDriverName] = useState('');
  const [newDriverEmail, setNewDriverEmail] = useState('');
  const [newDriverPassword, setNewDriverPassword] = useState('');
  const [newDriverPlate, setNewDriverPlate] = useState('');
  const [newDriverPhone, setNewDriverPhone] = useState('');
  const [selectedDriverByOrder, setSelectedDriverByOrder] = useState<Record<string, string>>({});
  const [transportOrganizations, setTransportOrganizations] = useState<Organization[]>([]);
  const [destinationOrganizations, setDestinationOrganizations] = useState<Organization[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState(batchIdParam);
  const [selectedTransportOrgId, setSelectedTransportOrgId] = useState('');
  const [selectedDestinationOrgId, setSelectedDestinationOrgId] = useState('');
  const [transportInfo, setTransportInfo] = useState('');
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
        const [allBatches, myOrders, transportOrgs, destinationOrgs, myDrivers] = await Promise.all([
          batchService.getAllBatches().catch(() => []),
          transportOrderService.getMyOrders().catch(() => []),
          canCreateOrder ? organizationService.getOrganizations('TRANSPORT').catch(() => []) : [],
          flowConfig
            ? organizationService
                .getOrganizations(flowConfig.destinationOrganizationType)
                .catch(() => [])
            : [],
          canOperateTransport ? transportOrderService.getDrivers().catch(() => []) : [],
        ]);

        if (!mounted) return;
        setDrivers(myDrivers);

        setBatches(allBatches);
        setOrders(myOrders);
        setTransportOrganizations(transportOrgs);
        setDestinationOrganizations(destinationOrgs);
        setSelectedTransportOrgId((current) =>
          transportOrgs.some((org) => org.id === current) ? current : '',
        );
        setSelectedDestinationOrgId((current) =>
          destinationOrgs.some((org) => org.id === current) ? current : '',
        );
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
    const [myOrders, myDrivers] = await Promise.all([
      transportOrderService.getMyOrders().catch(() => []),
      canOperateTransport ? transportOrderService.getDrivers().catch(() => []) : Promise.resolve([]),
    ]);
    setOrders(myOrders);
    if (canOperateTransport) setDrivers(myDrivers);
  };

  const handleCreateDriver = async () => {
    if (!newDriverName.trim() || !newDriverEmail.trim() || !newDriverPassword || !newDriverPlate.trim()) {
      setError('Vui lòng nhập đủ Họ tên, Email, Mật khẩu và Biển số xe của tài xế.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await transportOrderService.createDriver({
        fullName: newDriverName.trim(),
        email: newDriverEmail.trim(),
        password: newDriverPassword,
        vehiclePlate: newDriverPlate.trim(),
        phone: newDriverPhone.trim() || undefined,
      });
      setNewDriverName('');
      setNewDriverEmail('');
      setNewDriverPassword('');
      setNewDriverPlate('');
      setNewDriverPhone('');
      setShowAddDriver(false);
      await refreshOrders();
      notify('Đã tạo tài khoản tài xế mới. Tài xế có thể đăng nhập trên Mobile App ngay.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không tạo được tài khoản tài xế.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignDriver = async (orderId: string) => {
    const driverId = selectedDriverByOrder[orderId];
    if (!driverId) return;
    setSubmitting(true);
    setError('');
    try {
      await transportOrderService.assignDriver(orderId, driverId);
      await refreshOrders();
      notify('Đã phân công tài xế cho chuyến vận chuyển.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không phân công được tài xế.'));
    } finally {
      setSubmitting(false);
    }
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
        transportInfo: transportInfo.trim() || undefined,
      });
      await refreshOrders();
      setActiveTab('list');
      notify('Đã tạo chuyến và giao cho đơn vị vận chuyển đã chọn.');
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
      await transportOrderService.accept(order.id, transportInfo.trim() || order.transportInfo || '');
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
        transportInfo.trim() || order.transportInfo || '',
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

  const displayedOrders = useMemo(
    () => (canCreateOrder && !canOperateTransport ? outboundOrders : orders),
    [canCreateOrder, canOperateTransport, orders, outboundOrders],
  );

  const viewingOrder = useMemo(
    () => orders.find((o) => o.id === viewingOrderId) || null,
    [orders, viewingOrderId],
  );

  return (
    <MainLayout>
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Header + Tabs */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#111827]">Quản Lý Vận Chuyển</h1>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Điều phối chuyến hàng, phân công tài xế và theo dõi tiến trình bàn giao.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === 'list'
                  ? 'bg-[#1EB35A] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Danh sách chuyến
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  activeTab === 'list' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {displayedOrders.length}
              </span>
            </button>
            {canCreateOrder && (
              <button
                type="button"
                onClick={() => setActiveTab('create')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  activeTab === 'create'
                    ? 'bg-[#1EB35A] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Plus size={14} /> Tạo chuyến
              </button>
            )}
            {canOperateTransport && (
              <button
                type="button"
                onClick={() => setActiveTab('drivers')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  activeTab === 'drivers'
                    ? 'bg-[#1EB35A] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Users size={14} /> Đội tài xế ({drivers.length})
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
            {error}
          </div>
        )}

        {activeTab === 'create' && canCreateOrder && flowConfig && (
          <section className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-[#111827]">{flowConfig.title}
                </h2>
                <p className="mt-1 text-sm text-[#6B7280]">{flowConfig.description}</p>
              </div>
              <span className="w-fit rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 text-xs font-bold text-cyan-700">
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
                <option value="">-- Chọn đơn vị vận chuyển --</option>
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
                <option value="">-- Chọn điểm nhận hàng --</option>
                {destinationOrganizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.code} - {organization.name}
                  </option>
                ))}
              </SelectField>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_180px]">
              <textarea
                rows={2}
                value={transportInfo}
                onChange={(event) => setTransportInfo(event.target.value)}
                placeholder="Ghi chú giao nhận, yêu cầu niêm phong..."
                className="w-full rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3 text-sm text-[#1F2937] outline-none focus:border-[#1EB35A]"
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
              <p className="mt-3 text-xs text-amber-700">
                Chưa có lô ở trạng thái phù hợp hoặc lô đã có chuyến cho chặng này.
              </p>
            )}
          </section>
        )}

        {activeTab === 'drivers' && canOperateTransport && (
          <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[#111827]">Đội Tài Xế & Phương Tiện</h2>
                <p className="text-xs text-[#6B7280]">
                  Tạo tài khoản tài xế kèm biển số xe để phân công chuyến và đăng nhập Mobile App.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddDriver((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1EB35A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#16A34A]"
              >
                <UserPlus size={15} />
                {showAddDriver ? 'Đóng form' : '+ Thêm tài xế'}
              </button>
            </div>

            {showAddDriver && (
              <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <input
                    type="text"
                    value={newDriverName}
                    onChange={(e) => setNewDriverName(e.target.value)}
                    placeholder="Họ tên tài xế *"
                    className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs outline-none focus:border-[#1EB35A]"
                  />
                  <input
                    type="email"
                    value={newDriverEmail}
                    onChange={(e) => setNewDriverEmail(e.target.value)}
                    placeholder="Email đăng nhập *"
                    className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs outline-none focus:border-[#1EB35A]"
                  />
                  <input
                    type="password"
                    value={newDriverPassword}
                    onChange={(e) => setNewDriverPassword(e.target.value)}
                    placeholder="Mật khẩu *"
                    className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs outline-none focus:border-[#1EB35A]"
                  />
                  <input
                    type="text"
                    value={newDriverPlate}
                    onChange={(e) => setNewDriverPlate(e.target.value)}
                    placeholder="Biển số xe *"
                    className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs outline-none focus:border-[#1EB35A]"
                  />
                  <input
                    type="text"
                    value={newDriverPhone}
                    onChange={(e) => setNewDriverPhone(e.target.value)}
                    placeholder="Số điện thoại"
                    className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-xs outline-none focus:border-[#1EB35A]"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleCreateDriver}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#148A43] px-4 py-2 text-xs font-bold text-white hover:bg-[#166534] disabled:opacity-50"
                  >
                    <Plus size={14} /> Tạo tài khoản tài xế
                  </button>
                </div>
              </div>
            )}

            <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr>
                    <th className="px-4 py-2.5 font-bold">Họ tên</th>
                    <th className="px-4 py-2.5 font-bold">Email (Mobile Login)</th>
                    <th className="px-4 py-2.5 font-bold">Biển số xe</th>
                    <th className="px-4 py-2.5 font-bold">SĐT</th>
                    <th className="px-4 py-2.5 font-bold">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {drivers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-4 text-center text-[#6B7280]">
                        Chưa có tài xế nào. Bấm "+ Thêm tài xế" để tạo tài khoản cấp cho tài xế.
                      </td>
                    </tr>
                  ) : (
                    drivers.map((d) => (
                      <tr key={d.id}>
                        <td className="px-4 py-2.5 font-semibold text-[#111827]">{d.fullName}</td>
                        <td className="px-4 py-2.5 font-mono text-[#374151]">{d.email}</td>
                        <td className="px-4 py-2.5 font-mono font-bold text-[#148A43]">{d.vehiclePlate}</td>
                        <td className="px-4 py-2.5 text-[#6B7280]">{d.phone || '—'}</td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              d.available
                                ? 'bg-[#E8F8EE] text-[#148A43]'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {d.available ? 'Sẵn sàng' : 'Đang chạy chuyến'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === 'list' && (
          <section className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
            {loading ? (
              <p className="p-6 text-sm text-[#6B7280]">Đang tải dữ liệu vận chuyển...</p>
            ) : displayedOrders.length === 0 ? (
              <p className="p-6 text-sm text-[#6B7280]">
                Chưa có chuyến nào được tạo hoặc giao cho tổ chức hiện tại.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr>
                      <th className="px-4 py-3 font-bold">Mã lô</th>
                      <th className="px-4 py-3 font-bold">Tuyến vận chuyển</th>
                      <th className="px-4 py-3 font-bold">Tài xế & Xe</th>
                      <th className="px-4 py-3 font-bold">Trạng thái</th>
                      <th className="px-4 py-3 font-bold text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {displayedOrders.map((order) => (
                      <tr key={order.id}>
                        <td className="px-4 py-3 font-mono font-bold text-[#148A43]">
                          {order.batchId}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#111827]">
                            {order.requestedByOrgCode} → {order.assignedTransportOrgCode} →{' '}
                            {order.destinationOrgCode}
                          </p>
                          <p className="text-[11px] text-[#6B7280]">
                            {destinationLabels[order.destinationType]} · {order.destinationOrgName}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-[#374151]">
                          {order.assignedDriverName ? (
                            <>
                              <p className="font-semibold">{order.assignedDriverName}</p>
                              {order.vehiclePlate && (
                                <p className="font-mono text-[11px] text-[#148A43]">
                                  {order.vehiclePlate}
                                </p>
                              )}
                            </>
                          ) : (
                            <span className="text-[#9CA3AF]">Chưa phân công</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={order.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setViewingOrderId(order.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#E8F8EE] px-2.5 py-1.5 text-xs font-bold text-[#148A43] hover:bg-[#DCFCE7]"
                            >
                              <Eye size={13} /> Xử lý
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(`/batches/${order.batchId}`)}
                              className="rounded-lg border border-[#D1D5DB] px-2.5 py-1.5 text-xs font-semibold text-[#374151] hover:bg-slate-50"
                            >
                              Xem lô
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {viewingOrder && (
          <div
            onClick={() => setViewingOrderId(null)}
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-bold text-[#111827]">
                    Chi tiết chuyến · {viewingOrder.batchId}
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    {viewingOrder.requestedByOrgName} → {viewingOrder.destinationOrgName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingOrderId(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={18} />
                </button>
              </div>

              <OrderCard
                order={viewingOrder}
                canOperateTransport={canOperateTransport}
                drivers={drivers}
                selectedDriverId={selectedDriverByOrder[viewingOrder.id] || ''}
                onSelectDriver={(driverId) =>
                  setSelectedDriverByOrder((prev) => ({ ...prev, [viewingOrder.id]: driverId }))
                }
                onAssignDriver={() => handleAssignDriver(viewingOrder.id)}
                submitting={submitting}
                onAccept={handleAccept}
                onStartRetailTransport={handleStartRetailTransport}
                onDeliver={handleDeliver}
                onViewBatch={() => navigate(`/batches/${viewingOrder.batchId}`)}
              />
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

function StepTile({
  icon: StepIcon,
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
          ? 'border-[#1EB35A]/50 bg-[#F0FDF4] text-[#166534]'
          : 'border-[#E5E7EB] bg-[#F8FAFC] text-[#6B7280]'
      }`}
    >
      <StepIcon size={18} className={active ? 'text-[#148A43]' : 'text-[#6B7280]'} />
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
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-[#1F2937] outline-none focus:border-[#1EB35A]"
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
    <section className="rounded-xl border border-[#E5E7EB] bg-white p-5">
      <h2 className="flex items-center gap-2 text-lg font-bold text-[#111827]">{title}
      </h2>
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {orders.slice(0, 4).map((order) => (
          <button
            key={order.id}
            type="button"
            onClick={() => navigate(`/batches/${order.batchId}`)}
            className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4 text-left hover:border-cyan-500/50"
          >
            <p className="text-sm font-bold text-[#111827]">{order.batchId}</p>
            <p className="mt-1 text-xs text-[#6B7280]">
              {order.requestedByOrgCode} -&gt; {order.assignedTransportOrgCode} -&gt;{' '}
              {order.destinationOrgCode}
            </p>
            <p className="mt-2 text-xs font-bold text-cyan-700">{statusLabels[order.status]}</p>
          </button>
        ))}
      </div>
    </section>
  );
}

function OrderCard({
  order,
  canOperateTransport,
  drivers = [],
  selectedDriverId = '',
  onSelectDriver,
  onAssignDriver,
  submitting,
  onAccept,
  onStartRetailTransport,
  onDeliver,
  onViewBatch,
}: {
  order: TransportOrder;
  canOperateTransport: boolean;
  drivers?: TransportDriver[];
  selectedDriverId?: string;
  onSelectDriver?: (driverId: string) => void;
  onAssignDriver?: () => void;
  submitting: boolean;
  onAccept: (order: TransportOrder) => void;
  onStartRetailTransport: (order: TransportOrder) => void;
  onDeliver: (order: TransportOrder) => void;
  onViewBatch: () => void;
}) {
  const availableDrivers = drivers.filter((d) => d.available);
  return (
    <article className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-base font-bold text-[#111827]">{order.batchId}</p>
            <StatusBadge status={order.status} />
            <span className="rounded-full bg-[#F3F4F6] px-2.5 py-1 text-xs font-bold text-[#374151]">
              {destinationLabels[order.destinationType]}
            </span>
          </div>
          <p className="mt-2 text-sm text-[#374151]">
            {order.requestedByOrgCode} -&gt; {order.assignedTransportOrgCode} -&gt;{' '}
            {order.destinationOrgCode}
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Nguồn: {order.requestedByOrgName} | Vận chuyển: {order.assignedTransportOrgName} |
            Đích: {order.destinationOrgName}
          </p>
        </div>

        <button
          type="button"
          onClick={onViewBatch}
          className="whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#1EB35A] hover:text-[#148A43] transition"
        >
          Xem Lô
        </button>
      </div>

      {order.transportInfo && (
        <p className="mt-3 border-t border-[#E5E7EB] pt-3 text-xs text-[#374151]">
          <strong className="text-[#111827]">Phương tiện & Ghi chú:</strong> {order.transportInfo}
        </p>
      )}

      {/* 3-Step Transparent Progress */}
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3 border-t border-[#E5E7EB] pt-3 text-[11px]">
        <div className="rounded-lg bg-white border border-[#E5E7EB] p-2">
          <p className="font-bold text-[#148A43]">1. Đã điều phối</p>
          <p className="text-[#6B7280] truncate">{order.requestedByEmail || '—'}</p>
          <p className="text-[#9CA3AF]">
            {order.requestedAt ? new Date(order.requestedAt).toLocaleString('vi-VN') : '—'}
          </p>
        </div>
        <div
          className={`rounded-lg border p-2 ${
            order.status === 'ACCEPTED' || order.status === 'IN_TRANSIT' || order.status === 'DELIVERED'
              ? 'bg-white border-[#BBF7D0]'
              : 'bg-slate-50 border-[#E5E7EB] opacity-75'
          }`}
        >
          <p className="font-bold text-[#111827]">2. Tài xế nhận & giao</p>
          <p className="text-[#374151] font-medium truncate">
            {order.assignedDriverName
              ? `${order.assignedDriverName}${order.vehiclePlate ? ` · ${order.vehiclePlate}` : ''}`
              : order.acceptedByEmail || 'Chờ tài xế nhận trên Mobile App'}
          </p>
          <p className="text-[#9CA3AF]">
            {order.acceptedAt ? new Date(order.acceptedAt).toLocaleString('vi-VN') : '—'}
          </p>
        </div>
        <div
          className={`rounded-lg border p-2 ${
            order.status === 'DELIVERED'
              ? 'bg-[#F0FDF4] border-[#BBF7D0]'
              : 'bg-slate-50 border-[#E5E7EB] opacity-75'
          }`}
        >
          <p className="font-bold text-[#111827]">3. Hoàn tất bàn giao</p>
          <p className="text-[#6B7280] truncate">
            {order.status === 'DELIVERED'
              ? order.assignedDriverName || order.deliveredByEmail || 'Đã bàn giao'
              : 'Chờ tài xế bàn giao trên App'}
          </p>
          <p className="text-[#9CA3AF]">
            {order.deliveredAt ? new Date(order.deliveredAt).toLocaleString('vi-VN') : '—'}
          </p>
        </div>
      </div>

      {order.assignedDriverName && (
        <p className="mt-2 text-xs font-semibold text-[#148A43]">
          Tài xế phân công: {order.assignedDriverName}
          {order.vehiclePlate ? ` · Xe ${order.vehiclePlate}` : ''}
        </p>
      )}

      {canOperateTransport && order.status === 'REQUESTED' && onSelectDriver && onAssignDriver && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#E5E7EB] pt-3">
          <select
            value={selectedDriverId}
            onChange={(e) => onSelectDriver(e.target.value)}
            className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs text-[#1F2937] outline-none focus:border-[#1EB35A]"
          >
            <option value="">-- Chọn tài xế đang sẵn sàng ({availableDrivers.length}) --</option>
            {availableDrivers.map((d) => (
              <option key={d.id} value={d.id}>
                {d.fullName} · {d.vehiclePlate}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={submitting || !selectedDriverId}
            onClick={onAssignDriver}
            className="rounded-lg bg-[#1EB35A] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#16A34A] disabled:opacity-50"
          >
            Phân công tài xế
          </button>
        </div>
      )}

      {canOperateTransport && order.status === 'REQUESTED' && (
        <div className="mt-4 flex flex-wrap gap-2">
          {order.destinationType !== 'RETAIL' && (
            <ActionButton
              label="Nhận Chuyến"
              disabled={submitting}
              onClick={() => onAccept(order)}
            />
          )}
          {order.destinationType === 'RETAIL' && (
            <ActionButton
              label="Bắt Đầu Vận Chuyển"
              disabled={submitting}
              onClick={() => onStartRetailTransport(order)}
            />
          )}
        </div>
      )}
    </article>
  );
}

function StatusBadge({ status }: { status: TransportOrderStatus }) {
  const styles: Record<TransportOrderStatus, string> = {
    REQUESTED: 'border-amber-200 bg-amber-50 text-amber-700',
    ACCEPTED: 'border-purple-200 bg-purple-50 text-purple-700',
    IN_TRANSIT: 'border-blue-200 bg-blue-50 text-blue-700',
    DELIVERED: 'border-[#BBF7D0] bg-[#F0FDF4] text-[#148A43]',
    CANCELLED: 'border-rose-200 bg-rose-50 text-rose-700',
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

