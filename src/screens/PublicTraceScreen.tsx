import {
  AlertTriangle,
  ArrowLeft,
  Building,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Copy,
  Factory,
  PackageCheck,
  QrCode,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  Warehouse,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type React from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import TraceTrustLogo from '../components/ui/TraceTrustLogo';
import api from '../services/api';
import qualityAlertService from '../services/quality-alert';

interface ApiEnvelope<T> {
  result?: T;
}

interface PublicTraceResponse {
  summary?: TraceSummary;
  history?: TraceHistoryEntry[];
  display?: TraceDisplayInfo;
}

interface TraceHistoryEntry {
  timestamp?: string;
  deleted?: boolean;
  status?: string;
  currentOwner?: string;
  veterinaryResult?: string;
  inspectionResult?: string;
  transportInfo?: string;
  slaughterInfo?: string;
  packageInfo?: string;
  recallReason?: string;
  externalBuyerName?: string;
  chainExitReason?: string;
}

interface TraceDisplayInfo {
  productName?: string;
  traceCode?: string;
  species?: string;
  breed?: string;
  quantity?: string;
  productionArea?: string;
  penCode?: string;
  lotCode?: string;
  packageDate?: string;
  expiryDate?: string;
  storageCondition?: string;
  feedProgram?: string;
  initialHealthNote?: string;
  certificates?: string[];
  producerCode?: string;
  producerName?: string;
  producerAddress?: string;
  veterinaryOrgCode?: string;
  veterinaryOrgName?: string;
  transportOrgCode?: string;
  transportOrgName?: string;
  transportOrgAddress?: string;
  slaughterOrgCode?: string;
  slaughterOrgName?: string;
  slaughterOrgAddress?: string;
  wholesaleOrgCode?: string;
  wholesaleOrgName?: string;
  wholesaleOrgAddress?: string;
  retailOrgCode?: string;
  retailOrgName?: string;
  retailOrgAddress?: string;
  currentOwnerCode?: string;
  currentOwnerName?: string;
  currentOwnerAddress?: string;
  healthResult?: string;
  meatInspectionResult?: string;
  healthApprovedAt?: string;
  meatInspectedAt?: string;
}

interface TraceSummary {
  batchId?: string;
  status?: string;
  animalType?: string;
  quantity?: string;
  farmId?: string;
  currentOwner?: string;
  createdAt?: string;
  updatedAt?: string;
  healthRecord?: string;
  veterinaryResult?: string;
  inspectionResult?: string;
  assignedVeterinaryOrgCode?: string;
  assignedVeterinaryOrgName?: string;
  healthApprovedByEmail?: string;
  meatInspectedByEmail?: string;
  transportInfo?: string;
  slaughterId?: string;
  slaughterInfo?: string;
  packageInfo?: string;
  wholesaleId?: string;
  retailId?: string;
  recallReason?: string;
  chainExited?: boolean;
  chainExitReason?: string;
  externalBuyerName?: string;
  externalBuyerTaxCode?: string;
  externalSaleAt?: string;
  statusBeforeExternalSale?: string;
}

interface JourneyDetailItem {
  label: string;
  value?: string;
}

interface JourneyStep {
  stage: number;
  title: string;
  icon: LucideIcon;
  done: boolean;
  timestamp?: string;
  verifiedBy?: string;
  details: JourneyDetailItem[];
  ledgerEntries: TraceHistoryEntry[];
}

const statusRank: Record<string, number> = {
  CREATED: 1,
  RAISING: 2,
  VETERINARY_APPROVED: 3,
  WAITING_FOR_TRANSPORT: 4,
  IN_TRANSPORT_TO_SLAUGHTER: 5,
  DELIVERED_TO_SLAUGHTER: 6,
  RECEIVED_AT_SLAUGHTER: 7,
  SLAUGHTERED: 8,
  INSPECTION_PASSED: 9,
  PACKAGED: 10,
  WAITING_FOR_WHOLESALE: 11,
  RECEIVED_BY_WHOLESALE: 12,
  IN_TRANSPORT_TO_RETAIL: 13,
  DELIVERED_TO_RETAIL: 14,
  RECEIVED_BY_RETAIL: 15,
  ON_SHELF: 16,
  SOLD: 17,
  SOLD_EXTERNAL: 18,
};

const STATUS_LABELS: Record<string, string> = {
  CREATED: 'Đã khởi tạo',
  RAISING: 'Đang chăn nuôi',
  VETERINARY_APPROVED: 'Đã duyệt thú y',
  WAITING_FOR_TRANSPORT: 'Chờ vận chuyển',
  IN_TRANSPORT_TO_SLAUGHTER: 'Đang chở tới lò mổ',
  DELIVERED_TO_SLAUGHTER: 'Đã giao tới lò mổ',
  RECEIVED_AT_SLAUGHTER: 'Lò mổ đã tiếp nhận',
  SLAUGHTERED: 'Đã giết mổ',
  INSPECTION_PASSED: 'Đạt kiểm định thịt',
  PACKAGED: 'Đã đóng gói & dán tem',
  WAITING_FOR_WHOLESALE: 'Chờ bán buôn',
  RECEIVED_BY_WHOLESALE: 'Kho sỉ đã nhận',
  IN_TRANSPORT_TO_RETAIL: 'Đang giao siêu thị',
  DELIVERED_TO_RETAIL: 'Đã giao siêu thị',
  RECEIVED_BY_RETAIL: 'Siêu thị đã nhận',
  ON_SHELF: 'Đang bày bán',
  SOLD: 'Đã bán',
  SOLD_EXTERNAL: 'Đã bán ngoài chuỗi',
  SUSPENDED: 'Tạm đình chỉ',
  RECALLED: 'Đã thu hồi',
};

export const PublicTraceScreen: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const [batchIdInput, setBatchIdInput] = useState(id || '');
  const [summary, setSummary] = useState<TraceSummary | null>(null);
  const [display, setDisplay] = useState<TraceDisplayInfo | null>(null);
  const [history, setHistory] = useState<TraceHistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expandedStages, setExpandedStages] = useState<Record<number, boolean>>({ 1: true });
  const [ledgerVisibleStages, setLedgerVisibleStages] = useState<Record<number, boolean>>({});
  const [copiedUrl, setCopiedUrl] = useState(false);

  const [alertForm, setAlertForm] = useState({
    reporterName: '',
    reporterContact: '',
    purchaseLocation: '',
    issueCategory: 'Mùi/màu sắc bất thường',
    description: '',
  });
  const [alertSubmitting, setAlertSubmitting] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');

  const fetchTrace = useCallback(async (targetId: string) => {
    const normalizedBatchId = targetId.trim();
    if (!normalizedBatchId) {
      setSummary(null);
      setDisplay(null);
      setHistory([]);
      setError('');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await api.get<unknown, ApiEnvelope<PublicTraceResponse>>(
        `/public/trace/${encodeURIComponent(normalizedBatchId)}`,
      );
      setSummary(response.result?.summary || null);
      setDisplay(response.result?.display || null);
      setHistory(Array.isArray(response.result?.history) ? response.result.history : []);
      setExpandedStages({ 1: true });
      setLedgerVisibleStages({});
    } catch {
      setSummary(null);
      setDisplay(null);
      setHistory([]);
      setError(`Không tìm thấy lô ${normalizedBatchId} trên blockchain.`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (id) {
      setBatchIdInput(id);
      fetchTrace(id);
    } else {
      setSummary(null);
      setDisplay(null);
      setHistory([]);
      setError('');
    }
  }, [id, fetchTrace]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedBatchId = batchIdInput.trim();
    if (normalizedBatchId) {
      navigate(`/trace/${encodeURIComponent(normalizedBatchId)}`);
    }
  };

  const handleSubmitQualityAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary?.batchId || !alertForm.description.trim()) return;
    setAlertSubmitting(true);
    setAlertMessage('');
    try {
      await qualityAlertService.report({
        batchId: summary.batchId,
        reporterName: alertForm.reporterName.trim() || undefined,
        reporterContact: alertForm.reporterContact.trim() || undefined,
        purchaseLocation: alertForm.purchaseLocation.trim() || undefined,
        issueCategory: alertForm.issueCategory,
        description: alertForm.description.trim(),
      });
      setAlertForm((current) => ({ ...current, description: '' }));
      setAlertMessage('Đã gửi cảnh báo đến cơ quan quản lý.');
    } catch {
      setAlertMessage('Không gửi được cảnh báo. Vui lòng kiểm tra mã lô hoặc thử lại sau.');
    } finally {
      setAlertSubmitting(false);
    }
  };

  const steps = useMemo(
    () => buildJourney(summary, display, history),
    [summary, display, history],
  );
  const isUnsafe = summary?.status === 'RECALLED' || summary?.status === 'SUSPENDED';
  const chainExited = Boolean(summary?.chainExited || summary?.status === 'SOLD_EXTERNAL');

  const traceUrl = summary?.batchId
    ? `${window.location.origin}/trace/${encodeURIComponent(summary.batchId)}`
    : '';
  const qrImageUrl = traceUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(traceUrl)}`
    : '';

  const handleCopyTraceUrl = () => {
    if (!traceUrl) return;
    navigator.clipboard.writeText(traceUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const toggleStage = (stage: number) => {
    setExpandedStages((prev) => ({ ...prev, [stage]: !prev[stage] }));
  };

  const toggleLedger = (stage: number) => {
    setLedgerVisibleStages((prev) => ({ ...prev, [stage]: !prev[stage] }));
  };

  const productTitle = display?.productName || summary?.animalType || 'Lô thịt tươi TraceTrust';
  const statusLabel = summary?.status ? STATUS_LABELS[summary.status] || summary.status : '—';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <TraceTrustLogo size="sm" />
            <span className="font-display font-bold text-base text-slate-900">TraceTrust</span>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Bảng điều khiển</span>
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-7 space-y-6">
        {/* Search Bar */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E8F8EE] text-[#148A43] flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#148A43]">
                Tra cứu nguồn gốc
              </div>
              <div className="text-sm font-semibold text-slate-800">
                Xác thực hành trình sản phẩm trên Blockchain
              </div>
            </div>
          </div>

          <form onSubmit={handleSearch} className="flex w-full md:w-auto md:min-w-[380px] gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={batchIdInput}
                onChange={(e) => setBatchIdInput(e.target.value)}
                placeholder="Nhập mã lô (VD: HEO-FARM-...)"
                className="w-full pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white focus:border-[#1EB35A]"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1EB35A] hover:bg-[#16A34A] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition"
            >
              <span>Tra cứu</span>
            </button>
          </form>
        </section>

        {loading ? (
          <div className="py-14 text-center text-sm text-slate-500">
            Đang truy xuất dữ liệu từ sổ cái Hyperledger Fabric...
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
            {error}
          </div>
        ) : summary ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Product Hero Card + Real QR + Quality Alert */}
            <div className="lg:col-span-5 space-y-6">
              <section className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-card">
                <div className="relative h-52">
                  <img
                    src="https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=900&q=80"
                    alt={productTitle}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/25 to-transparent" />
                  <div className="absolute top-4 left-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold shadow-md ${
                        isUnsafe
                          ? 'bg-rose-600 text-white'
                          : chainExited
                            ? 'bg-amber-500 text-white'
                            : 'bg-[#1EB35A] text-white'
                      }`}
                    >
                      {isUnsafe ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : chainExited ? (
                        <ShoppingBag className="w-3.5 h-3.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isUnsafe
                          ? 'Cảnh báo thu hồi'
                          : chainExited
                            ? 'Đã rời chuỗi'
                            : 'Đã xác thực Blockchain'}
                      </span>
                    </span>
                  </div>
                  <div className="absolute bottom-4 left-5 right-5 text-white">
                    <div className="text-xs font-mono text-emerald-300 font-semibold">
                      {summary.batchId}
                    </div>
                    <h1 className="font-display text-xl font-bold leading-snug">{productTitle}</h1>
                  </div>
                </div>

                <div className="p-6 space-y-4">
                  {(isUnsafe || chainExited) && (
                    <div
                      className={`rounded-xl border p-3 text-xs font-medium ${
                        isUnsafe
                          ? 'border-rose-200 bg-rose-50 text-rose-700'
                          : 'border-amber-200 bg-amber-50 text-amber-800'
                      }`}
                    >
                      {isUnsafe
                        ? summary.recallReason || 'Lô đang có cảnh báo từ cơ quan quản lý.'
                        : summary.chainExitReason ||
                          'Lô đã bán cho đối tác ngoài hệ thống TraceTrust.'}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block mb-0.5">Khối lượng / Số lượng</span>
                      <strong className="text-slate-900 text-sm">
                        {display?.quantity || summary.quantity || '—'}
                      </strong>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#E8F8EE] border border-[#BBF7D0]">
                      <span className="text-[#148A43] block mb-0.5">Trạng thái</span>
                      <strong className="text-[#14532D] text-sm leading-snug block">
                        {statusLabel}
                      </strong>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs border-t border-slate-100 pt-4">
                    <DetailRow
                      label="Trang trại nguồn"
                      value={display?.producerName || summary.farmId}
                    />
                    <DetailRow
                      label="Cơ quan thú y"
                      value={
                        display?.veterinaryOrgName ||
                        summary.assignedVeterinaryOrgName ||
                        summary.assignedVeterinaryOrgCode
                      }
                    />
                    <DetailRow
                      label="Cơ sở giết mổ"
                      value={display?.slaughterOrgName || summary.slaughterId}
                    />
                    <DetailRow
                      label="Bán sỉ / Bán lẻ"
                      value={
                        display?.retailOrgName ||
                        display?.wholesaleOrgName ||
                        summary.retailId ||
                        summary.wholesaleId
                      }
                    />
                    <DetailRow
                      label="Đơn vị hiện tại"
                      value={display?.currentOwnerName || summary.currentOwner}
                    />
                    {display?.storageCondition && (
                      <DetailRow label="Điều kiện bảo quản" value={display.storageCondition} />
                    )}
                    {display?.expiryDate && (
                      <DetailRow label="Hạn sử dụng" value={display.expiryDate} />
                    )}
                    {chainExited && (
                      <>
                        <DetailRow label="Bên mua ngoài" value={summary.externalBuyerName} />
                        <DetailRow label="MST bên mua" value={summary.externalBuyerTaxCode} />
                        <DetailRow
                          label="Rời chuỗi lúc"
                          value={formatMaybeDate(summary.externalSaleAt)}
                        />
                      </>
                    )}
                  </div>

                  {/* Real Scannable QR Code (matching mobile scan flow) */}
                  <div className="mt-4 p-4 rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] flex items-center gap-4">
                    <div className="w-20 h-20 bg-white p-1.5 rounded-xl border border-[#BBF7D0] shrink-0 flex items-center justify-center">
                      {qrImageUrl && (
                        <img
                          src={qrImageUrl}
                          alt={`QR ${summary.batchId}`}
                          className="w-full h-full object-contain"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 text-xs space-y-1.5">
                      <div className="font-bold text-[#14532D]">Tem truy xuất điện tử</div>
                      <p className="text-[#166534] font-mono text-[11px] truncate">{summary.batchId}</p>
                      <button
                        type="button"
                        onClick={handleCopyTraceUrl}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#148A43] hover:text-[#1EB35A]"
                      >
                        {copiedUrl ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Đã sao chép liên kết
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Sao chép liên kết QR
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* Quality Alert Report */}
              <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
                <h2 className="font-display text-base font-bold text-slate-900 mb-4">
                  Báo cảnh báo chất lượng
                </h2>

                <form onSubmit={handleSubmitQualityAlert} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      value={alertForm.reporterName}
                      onChange={(e) =>
                        setAlertForm((current) => ({ ...current, reporterName: e.target.value }))
                      }
                      placeholder="Tên người phản ánh"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#1EB35A]"
                    />
                    <input
                      value={alertForm.reporterContact}
                      onChange={(e) =>
                        setAlertForm((current) => ({ ...current, reporterContact: e.target.value }))
                      }
                      placeholder="SĐT hoặc email"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#1EB35A]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      value={alertForm.purchaseLocation}
                      onChange={(e) =>
                        setAlertForm((current) => ({ ...current, purchaseLocation: e.target.value }))
                      }
                      placeholder="Nơi mua / cửa hàng"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#1EB35A]"
                    />
                    <select
                      value={alertForm.issueCategory}
                      onChange={(e) =>
                        setAlertForm((current) => ({ ...current, issueCategory: e.target.value }))
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#1EB35A]"
                    >
                      <option>Mùi/màu sắc bất thường</option>
                      <option>Bao bì hư hỏng</option>
                      <option>Sản phẩm quá hạn/nghi ngờ quá hạn</option>
                      <option>Thông tin QR không khớp</option>
                      <option>Khác</option>
                    </select>
                  </div>
                  <textarea
                    rows={3}
                    required
                    value={alertForm.description}
                    onChange={(e) =>
                      setAlertForm((current) => ({ ...current, description: e.target.value }))
                    }
                    placeholder="Mô tả vấn đề chất lượng..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#1EB35A]"
                  />
                  <button
                    type="submit"
                    disabled={alertSubmitting || !alertForm.description.trim()}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-600 px-4 py-2.5 text-xs font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Gửi cảnh báo</span>
                  </button>
                  {alertMessage && (
                    <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                      {alertMessage}
                    </p>
                  )}
                </form>
              </section>
            </div>

            {/* Right Column: Mobile-style Expandable Real Blockchain Timeline */}
            <div className="lg:col-span-7">
              <section className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-card">
                <div className="flex items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-100">
                  <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                    Hành trình minh bạch chuỗi cung ứng
                  </h2>
                  <span className="text-xs font-semibold text-[#148A43]">
                    {steps.filter((s) => s.done).length}/{steps.length} chặng
                  </span>
                </div>

                <div className="relative space-y-4">
                  <div className="absolute left-[19px] top-4 bottom-4 w-0.5 bg-[#E5E7EB]" />
                  {steps.map((step) => {
                    const Icon = step.icon;
                    const isExpanded = Boolean(expandedStages[step.stage]);
                    const isLedgerOpen = Boolean(ledgerVisibleStages[step.stage]);
                    const hasDetails = step.details.length > 0 || step.ledgerEntries.length > 0;

                    return (
                      <div key={step.stage} className="relative flex gap-3.5">
                        <div
                          className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                            step.done
                              ? 'bg-[#1EB35A] text-white shadow-sm'
                              : 'bg-slate-100 text-slate-400 border border-slate-200'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>

                        <div className="flex-1 rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
                          <button
                            type="button"
                            onClick={() => hasDetails && toggleStage(step.stage)}
                            className={`w-full text-left p-4 flex items-start justify-between gap-3 ${
                              hasDetails ? 'hover:bg-slate-50/70 cursor-pointer' : 'cursor-default'
                            }`}
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                    step.done
                                      ? 'bg-[#E8F8EE] text-[#148A43]'
                                      : 'bg-slate-100 text-slate-500'
                                  }`}
                                >
                                  Giai đoạn {step.stage}
                                </span>
                                {step.timestamp && (
                                  <span className="text-xs text-slate-400">{step.timestamp}</span>
                                )}
                              </div>
                              <h3 className="font-bold text-slate-900 text-sm">{step.title}</h3>
                              {step.verifiedBy && (
                                <p className="text-xs text-slate-500">
                                  Xác thực: <span className="font-medium text-slate-700">{step.verifiedBy}</span>
                                </p>
                              )}
                            </div>

                            {hasDetails && (
                              <span className="text-slate-400 mt-1 shrink-0">
                                {isExpanded ? (
                                  <ChevronUp className="w-4 h-4" />
                                ) : (
                                  <ChevronDown className="w-4 h-4" />
                                )}
                              </span>
                            )}
                          </button>

                          {isExpanded && hasDetails && (
                            <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-3">
                              {step.details.length > 0 && (
                                <div className="space-y-2 text-xs">
                                  {step.details.map((row) => (
                                    <div key={row.label} className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-1">
                                      <span className="text-slate-500">{row.label}</span>
                                      <span className="text-slate-900 font-medium break-words">
                                        {row.value}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {step.ledgerEntries.length > 0 && (
                                <div className="pt-1">
                                  <button
                                    type="button"
                                    onClick={() => toggleLedger(step.stage)}
                                    className="text-xs font-semibold text-[#2563EB] hover:underline"
                                  >
                                    {isLedgerOpen
                                      ? 'Ẩn giao dịch blockchain'
                                      : `Xem giao dịch blockchain (${step.ledgerEntries.length})`}
                                  </button>

                                  {isLedgerOpen && (
                                    <div className="mt-2 space-y-2">
                                      {step.ledgerEntries.map((entry, idx) => (
                                        <div
                                          key={`${entry.status}-${entry.timestamp}-${idx}`}
                                          className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 text-[11px] space-y-1"
                                        >
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="font-mono font-bold text-[#148A43]">
                                              {entry.status}
                                            </span>
                                            <span className="text-slate-400">
                                              {formatMaybeDate(entry.timestamp)}
                                            </span>
                                          </div>
                                          {entry.currentOwner && (
                                            <div className="text-slate-600">
                                              Tổ chức: {entry.currentOwner}
                                            </div>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

function nonEmpty(items: Array<{ label: string; value?: string | null }>): JourneyDetailItem[] {
  return items.filter((i): i is JourneyDetailItem => Boolean(i.value && i.value.trim()));
}

function findHistory(history: TraceHistoryEntry[], statuses: string[]): TraceHistoryEntry[] {
  return history.filter((entry) => entry.status && statuses.includes(entry.status));
}

function buildJourney(
  summary: TraceSummary | null,
  display: TraceDisplayInfo | null,
  history: TraceHistoryEntry[],
): JourneyStep[] {
  const chainExited = Boolean(summary?.chainExited || summary?.status === 'SOLD_EXTERNAL');
  const effectiveStatus = chainExited ? summary?.statusBeforeExternalSale : summary?.status;
  const rank = statusRank[effectiveStatus || ''] || 0;
  const hasStatus = (minimumStatus: string) => rank >= (statusRank[minimumStatus] || 999);

  const stage1History = findHistory(history, ['CREATED', 'RAISING']);
  const stage2History = findHistory(history, ['VETERINARY_APPROVED', 'WAITING_FOR_TRANSPORT']);
  const stage3History = findHistory(history, ['IN_TRANSPORT_TO_SLAUGHTER', 'DELIVERED_TO_SLAUGHTER']);
  const stage4History = findHistory(history, ['RECEIVED_AT_SLAUGHTER', 'SLAUGHTERED']);
  const stage5History = findHistory(history, ['INSPECTION_PASSED']);
  const stage6History = findHistory(history, ['PACKAGED', 'WAITING_FOR_WHOLESALE']);
  const stage7History = findHistory(history, ['RECEIVED_BY_WHOLESALE']);
  const stage8History = findHistory(history, [
    'IN_TRANSPORT_TO_RETAIL',
    'DELIVERED_TO_RETAIL',
    'RECEIVED_BY_RETAIL',
    'ON_SHELF',
    'SOLD',
  ]);

  const steps: JourneyStep[] = [
    {
      stage: 1,
      title: 'Chăn nuôi & Khởi tạo lô',
      icon: Building,
      done: Boolean(summary?.batchId),
      timestamp: formatMaybeDate(stage1History[stage1History.length - 1]?.timestamp || summary?.createdAt),
      verifiedBy: display?.producerName || summary?.farmId,
      ledgerEntries: stage1History,
      details: nonEmpty([
        { label: 'Mã cơ sở', value: display?.producerCode || summary?.farmId },
        { label: 'Cơ sở', value: display?.producerName },
        { label: 'Địa chỉ', value: display?.producerAddress },
        { label: 'Giống / Loài', value: [display?.species, display?.breed].filter(Boolean).join(' · ') },
        { label: 'Khu vực nuôi', value: display?.productionArea },
        { label: 'Chuồng / Ô', value: display?.penCode },
        { label: 'Thức ăn', value: display?.feedProgram },
        { label: 'Chứng chỉ', value: display?.certificates?.join(', ') },
        { label: 'Hồ sơ sức khỏe', value: summary?.healthRecord || display?.initialHealthNote },
      ]),
    },
    {
      stage: 2,
      title: 'Kiểm định thú y trước giết mổ',
      icon: ShieldCheck,
      done: summary?.veterinaryResult === 'PASS' || hasStatus('VETERINARY_APPROVED'),
      timestamp: formatMaybeDate(
        stage2History[stage2History.length - 1]?.timestamp || display?.healthApprovedAt,
      ),
      verifiedBy:
        display?.veterinaryOrgName ||
        summary?.assignedVeterinaryOrgName ||
        summary?.assignedVeterinaryOrgCode ||
        summary?.healthApprovedByEmail,
      ledgerEntries: stage2History,
      details: nonEmpty([
        { label: 'Kết quả kiểm dịch', value: display?.healthResult || summary?.veterinaryResult },
        { label: 'Cơ quan thú y', value: display?.veterinaryOrgName || summary?.assignedVeterinaryOrgCode },
        { label: 'Người duyệt', value: summary?.healthApprovedByEmail },
      ]),
    },
    {
      stage: 3,
      title: 'Vận chuyển đến lò mổ',
      icon: Truck,
      done: hasStatus('DELIVERED_TO_SLAUGHTER'),
      timestamp: formatMaybeDate(stage3History[stage3History.length - 1]?.timestamp),
      verifiedBy: display?.transportOrgName || display?.transportOrgCode,
      ledgerEntries: stage3History,
      details: nonEmpty([
        { label: 'Đơn vị vận chuyển', value: display?.transportOrgName || display?.transportOrgCode },
        { label: 'Địa chỉ', value: display?.transportOrgAddress },
        { label: 'Thông tin lộ trình', value: summary?.transportInfo },
      ]),
    },
    {
      stage: 4,
      title: 'Tiếp nhận & Giết mổ',
      icon: Factory,
      done: hasStatus('SLAUGHTERED'),
      timestamp: formatMaybeDate(stage4History[stage4History.length - 1]?.timestamp),
      verifiedBy: display?.slaughterOrgName || summary?.slaughterId,
      ledgerEntries: stage4History,
      details: nonEmpty([
        { label: 'Cơ sở giết mổ', value: display?.slaughterOrgName || summary?.slaughterId },
        { label: 'Địa chỉ', value: display?.slaughterOrgAddress },
        { label: 'Thông tin giết mổ', value: summary?.slaughterInfo },
      ]),
    },
    {
      stage: 5,
      title: 'Kiểm định thịt sau giết mổ',
      icon: ClipboardCheck,
      done: summary?.inspectionResult === 'PASS' || hasStatus('INSPECTION_PASSED'),
      timestamp: formatMaybeDate(
        stage5History[stage5History.length - 1]?.timestamp || display?.meatInspectedAt,
      ),
      verifiedBy:
        display?.veterinaryOrgName ||
        summary?.assignedVeterinaryOrgName ||
        summary?.meatInspectedByEmail,
      ledgerEntries: stage5History,
      details: nonEmpty([
        { label: 'Kết quả kiểm định', value: display?.meatInspectionResult || summary?.inspectionResult },
        { label: 'Người kiểm tra', value: summary?.meatInspectedByEmail },
      ]),
    },
    {
      stage: 6,
      title: 'Đóng gói & Cấp tem QR',
      icon: PackageCheck,
      done: hasStatus('PACKAGED'),
      timestamp: formatMaybeDate(stage6History[stage6History.length - 1]?.timestamp || display?.packageDate),
      verifiedBy: display?.slaughterOrgName || summary?.slaughterId,
      ledgerEntries: stage6History,
      details: nonEmpty([
        { label: 'Quy cách đóng gói', value: summary?.packageInfo },
        { label: 'Mã lô đóng gói', value: display?.lotCode },
        { label: 'Ngày đóng gói', value: display?.packageDate },
        { label: 'Hạn sử dụng', value: display?.expiryDate },
        { label: 'Bảo quản', value: display?.storageCondition },
      ]),
    },
    {
      stage: 7,
      title: 'Phân phối bán buôn',
      icon: Warehouse,
      done: hasStatus('RECEIVED_BY_WHOLESALE'),
      timestamp: formatMaybeDate(stage7History[stage7History.length - 1]?.timestamp),
      verifiedBy: display?.wholesaleOrgName || summary?.wholesaleId,
      ledgerEntries: stage7History,
      details: nonEmpty([
        { label: 'Đơn vị bán buôn', value: display?.wholesaleOrgName || summary?.wholesaleId },
        { label: 'Địa chỉ', value: display?.wholesaleOrgAddress },
      ]),
    },
    {
      stage: 8,
      title: 'Bán lẻ & Người tiêu dùng',
      icon: Store,
      done: !chainExited && (hasStatus('RECEIVED_BY_RETAIL') || hasStatus('ON_SHELF') || summary?.status === 'SOLD'),
      timestamp: formatMaybeDate(stage8History[stage8History.length - 1]?.timestamp),
      verifiedBy: display?.retailOrgName || summary?.retailId,
      ledgerEntries: stage8History,
      details: nonEmpty([
        { label: 'Cửa hàng bán lẻ', value: display?.retailOrgName || summary?.retailId },
        { label: 'Địa chỉ', value: display?.retailOrgAddress },
        {
          label: 'Trạng thái bán',
          value: summary?.status ? STATUS_LABELS[summary.status] || summary.status : undefined,
        },
      ]),
    },
  ];

  if (chainExited) {
    steps.push({
      stage: 9,
      title: 'Bán cho đối tác ngoài chuỗi',
      icon: ShoppingBag,
      done: true,
      timestamp: formatMaybeDate(summary?.externalSaleAt),
      verifiedBy: summary?.externalBuyerName,
      ledgerEntries: findHistory(history, ['SOLD_EXTERNAL']),
      details: nonEmpty([
        { label: 'Bên mua ngoài', value: summary?.externalBuyerName },
        { label: 'Mã số thuế', value: summary?.externalBuyerTaxCode },
        { label: 'Lý do', value: summary?.chainExitReason },
      ]),
    });
  }

  return steps;
}

function DetailRow({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-slate-500 shrink-0">{label}:</span>
      <span className="font-semibold text-slate-800 text-right break-words">
        {value || 'Chưa có'}
      </span>
    </div>
  );
}

function formatMaybeDate(value?: string) {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())} - ${pad(date.getDate())}/${pad(
    date.getMonth() + 1,
  )}/${date.getFullYear()}`;
}

export default PublicTraceScreen;
