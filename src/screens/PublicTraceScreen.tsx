import {
  AlertTriangle,
  ArrowLeft,
  Building,
  CheckCircle2,
  ClipboardCheck,
  Factory,
  PackageCheck,
  QrCode,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
  Warehouse,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type React from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import qualityAlertService from '../services/quality-alert';

interface ApiEnvelope<T> {
  result?: T;
}

interface PublicTraceResponse {
  summary?: TraceSummary;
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

interface JourneyStep {
  title: string;
  icon: LucideIcon;
  desc?: string;
  done: boolean;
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

export const PublicTraceScreen: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const [batchIdInput, setBatchIdInput] = useState(id || '');
  const [summary, setSummary] = useState<TraceSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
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
    } catch {
      setSummary(null);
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
      setAlertMessage('Đã gửi cảnh báo đến cơ quan quản lý. Cảm ơn bạn đã phản hồi.');
    } catch {
      setAlertMessage('Không gửi được cảnh báo. Vui lòng kiểm tra mã lô hoặc thử lại sau.');
    } finally {
      setAlertSubmitting(false);
    }
  };

  const steps = useMemo(() => buildJourney(summary), [summary]);
  const isUnsafe = summary?.status === 'RECALLED' || summary?.status === 'SUSPENDED';
  const chainExited = Boolean(summary?.chainExited || summary?.status === 'SOLD_EXTERNAL');

  return (
    <div className="min-h-screen bg-slate-950 p-4 text-slate-100 sm:p-8">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Link to="/" className="flex items-center space-x-2 text-emerald-400 hover:underline">
            <ArrowLeft size={18} /> <span>Bảng điều khiển</span>
          </Link>
          <div className="flex items-center space-x-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 font-black text-slate-950">
              TT
            </div>
            <span className="font-bold tracking-wide text-white">TraceTrust Public QR Portal</span>
          </div>
        </div>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center shadow-2xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500 shadow-lg shadow-emerald-500/20">
            <QrCode size={36} className="text-slate-950" />
          </div>
          <h1 className="mt-4 text-2xl font-black text-white">
            Tra Cứu Hành Trình Thịt Tươi Blockchain
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-400">
            Nhập mã lô hoặc quét QR để xem tổng quan quá trình từ trang trại, kiểm định, vận
            chuyển, lò mổ, bán sỉ, bán lẻ tới người tiêu dùng.
          </p>

          <form onSubmit={handleSearch} className="mx-auto mt-5 flex max-w-xl gap-2">
            <input
              type="text"
              value={batchIdInput}
              onChange={(e) => setBatchIdInput(e.target.value)}
              placeholder="Nhập mã lô đã tạo trên hệ thống..."
              className="flex-1 rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 font-bold text-emerald-400 outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              className="flex items-center gap-1 rounded-xl bg-emerald-500 px-5 py-2.5 font-bold text-slate-950 transition-all hover:bg-emerald-400"
            >
              <Search size={18} /> Tra Cứu
            </button>
          </form>
        </section>

        {loading ? (
          <div className="py-10 text-center text-slate-400">
            Đang truy xuất dữ liệu từ blockchain và Public Trace API...
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-300">
            {error}
          </div>
        ) : summary ? (
          <div className="space-y-6">
            <section
              className={`rounded-2xl border p-6 ${
                isUnsafe
                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                  : chainExited
                    ? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              }`}
            >
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-lg font-black">
                    {isUnsafe ? (
                      <>
                        <AlertTriangle className="text-rose-400" /> CẢNH BÁO SẢN PHẨM
                      </>
                    ) : chainExited ? (
                      <>
                        <ShoppingBag className="text-amber-300" /> LÔ ĐÃ RỜI CHUỖI TRACETRUST
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="text-emerald-400" /> HÀNH TRÌNH ĐÃ XÁC THỰC
                      </>
                    )}
                  </div>
                  <p className="mt-1 text-sm opacity-90">
                    {isUnsafe
                      ? summary.recallReason || 'Lô đang có cảnh báo từ cơ quan quản lý.'
                      : chainExited
                        ? summary.chainExitReason ||
                          'Lô đã bán cho đối tác ngoài; TraceTrust không cập nhật các bước sau thời điểm này.'
                      : 'Dữ liệu lấy từ lịch sử blockchain và bằng chứng nghiệp vụ TraceTrust.'}
                  </p>
                </div>
                <div className="rounded-xl border border-current/20 px-4 py-3 text-right">
                  <span className="block text-xs opacity-70">Mã lô</span>
                  <span className="font-mono text-lg font-black">{summary.batchId}</span>
                </div>
              </div>
            </section>

            <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <InfoTile label="Trạng thái" value={summary.status} />
              <InfoTile label="Loại thịt" value={summary.animalType} />
              <InfoTile label="Số lượng" value={summary.quantity} />
              <InfoTile label="Chủ hiện tại" value={summary.currentOwner} />
              {chainExited && <InfoTile label="Bên mua ngoài" value={summary.externalBuyerName} />}
              {chainExited && <InfoTile label="MST bên mua" value={summary.externalBuyerTaxCode} />}
              {chainExited && <InfoTile label="Rời chuỗi lúc" value={formatMaybeDate(summary.externalSaleAt)} />}
              <InfoTile label="Trang trại" value={summary.farmId} />
              <InfoTile
                label="Cơ quan thú y"
                value={summary.assignedVeterinaryOrgCode || summary.assignedVeterinaryOrgName}
              />
              <InfoTile label="Lò mổ" value={summary.slaughterId} />
              <InfoTile label="Bán sỉ / bán lẻ" value={summary.retailId || summary.wholesaleId} />
            </section>

            <section className="rounded-2xl border border-amber-500/30 bg-slate-900 p-6">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-white">
                    <AlertTriangle className="h-5 w-5 text-amber-300" />
                    Báo Cảnh Báo Chất Lượng
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Nếu sản phẩm có dấu hiệu không đảm bảo, phản hồi này sẽ được gửi tới cơ quan
                    quản lý để kiểm tra và có thể thu hồi lô.
                  </p>
                </div>
                <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-200">
                  Gửi đến Regulator
                </span>
              </div>

              <form onSubmit={handleSubmitQualityAlert} className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
                <input
                  value={alertForm.reporterName}
                  onChange={(e) =>
                    setAlertForm((current) => ({ ...current, reporterName: e.target.value }))
                  }
                  placeholder="Tên người phản ánh (không bắt buộc)"
                  className="rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 outline-none focus:border-amber-400"
                />
                <input
                  value={alertForm.reporterContact}
                  onChange={(e) =>
                    setAlertForm((current) => ({ ...current, reporterContact: e.target.value }))
                  }
                  placeholder="SĐT/email liên hệ (không bắt buộc)"
                  className="rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 outline-none focus:border-amber-400"
                />
                <input
                  value={alertForm.purchaseLocation}
                  onChange={(e) =>
                    setAlertForm((current) => ({ ...current, purchaseLocation: e.target.value }))
                  }
                  placeholder="Nơi mua / cửa hàng"
                  className="rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 outline-none focus:border-amber-400"
                />
                <select
                  value={alertForm.issueCategory}
                  onChange={(e) =>
                    setAlertForm((current) => ({ ...current, issueCategory: e.target.value }))
                  }
                  className="rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 outline-none focus:border-amber-400"
                >
                  <option>Mùi/màu sắc bất thường</option>
                  <option>Bao bì hư hỏng</option>
                  <option>Sản phẩm quá hạn/nghi ngờ quá hạn</option>
                  <option>Thông tin QR không khớp</option>
                  <option>Khác</option>
                </select>
                <textarea
                  rows={4}
                  required
                  value={alertForm.description}
                  onChange={(e) =>
                    setAlertForm((current) => ({ ...current, description: e.target.value }))
                  }
                  placeholder="Mô tả vấn đề chất lượng bạn quan sát được..."
                  className="md:col-span-2 rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none focus:border-amber-400"
                />
                <div className="md:col-span-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-slate-500">
                    Cảnh báo được lưu cùng mã lô {summary.batchId} để regulator tra soát.
                  </p>
                  <button
                    type="submit"
                    disabled={alertSubmitting || !alertForm.description.trim()}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition-all hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Send size={16} /> Gửi cảnh báo
                  </button>
                </div>
                {alertMessage && (
                  <p className="md:col-span-2 rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-slate-300">
                    {alertMessage}
                  </p>
                )}
              </form>
            </section>

            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="flex items-center gap-2 text-base font-bold text-white">
                Hành Trình Chuỗi Cung Ứng Đến Người Tiêu Dùng{' '}
                <Sparkles className="h-4 w-4 text-emerald-400" />
              </h2>

              <div className="relative mt-6 space-y-5 before:absolute before:inset-y-0 before:left-6 before:w-0.5 before:bg-slate-800">
                {steps.map((step) => {
                  const Icon = step.icon;
                  return (
                    <div key={step.title} className="relative flex items-start gap-4">
                      <div
                        className={`z-10 flex h-12 w-12 items-center justify-center rounded-2xl font-bold ${
                          step.done
                            ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                            : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        <Icon size={20} />
                      </div>
                      <div className="flex-1 rounded-2xl border border-slate-800 bg-slate-950 p-4">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                          <h3 className="text-sm font-bold text-white">{step.title}</h3>
                          <span
                            className={`w-fit rounded px-2 py-0.5 text-xs font-bold ${
                              step.done
                                ? 'bg-emerald-500/10 text-emerald-400'
                                : 'bg-slate-800 text-slate-500'
                            }`}
                          >
                            {step.done ? 'HOÀN THÀNH' : 'CHỜ XỬ LÝ'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400">{step.desc || 'Đang xử lý'}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        ) : null}
      </div>
    </div>
  );
};

function buildJourney(summary: TraceSummary | null): JourneyStep[] {
  const chainExited = Boolean(summary?.chainExited || summary?.status === 'SOLD_EXTERNAL');
  const effectiveStatus = chainExited ? summary?.statusBeforeExternalSale : summary?.status;
  const rank = statusRank[effectiveStatus || ''] || 0;
  const hasStatus = (minimumStatus: string) => rank >= (statusRank[minimumStatus] || 999);

  const steps: JourneyStep[] = [
    {
      title: '1. Trang Trại Chăn Nuôi',
      icon: Building,
      desc: summary?.farmId || 'Chưa có thông tin trang trại',
      done: Boolean(summary?.batchId),
    },
    {
      title: '2. Kiểm Định Thú Y Trước Giết Mổ',
      icon: ShieldCheck,
      desc: summary?.veterinaryResult
        ? `Kết quả: ${summary.veterinaryResult} - ${summary.assignedVeterinaryOrgCode || summary.assignedVeterinaryOrgName || 'cơ quan thú y'}`
        : summary?.healthRecord || 'Chưa có kết quả kiểm định',
      done: summary?.veterinaryResult === 'PASS' || hasStatus('VETERINARY_APPROVED'),
    },
    {
      title: '3. Vận Chuyển Tới Lò Mổ',
      icon: Truck,
      desc: summary?.transportInfo || 'Chưa có thông tin vận chuyển tới lò mổ',
      done: hasStatus('DELIVERED_TO_SLAUGHTER'),
    },
    {
      title: '4. Lò Mổ Tiếp Nhận Và Giết Mổ',
      icon: Factory,
      desc: summary?.slaughterInfo || summary?.slaughterId || 'Chưa ghi nhận giết mổ',
      done: hasStatus('SLAUGHTERED'),
    },
    {
      title: '5. Kiểm Định Thịt Sau Giết Mổ',
      icon: ClipboardCheck,
      desc: summary?.inspectionResult ? `Kết quả: ${summary.inspectionResult}` : 'Chưa kiểm định thịt',
      done: summary?.inspectionResult === 'PASS' || hasStatus('INSPECTION_PASSED'),
    },
    {
      title: '6. Đóng Gói Và Tạo Tem QR',
      icon: PackageCheck,
      desc: summary?.packageInfo || 'Chưa đóng gói',
      done: hasStatus('PACKAGED'),
    },
    {
      title: '7. Nhà Bán Sỉ Tiếp Nhận',
      icon: Warehouse,
      desc: summary?.wholesaleId || 'Chưa tới nhà bán sỉ',
      done: hasStatus('RECEIVED_BY_WHOLESALE'),
    },
    {
      title: '8. Cửa Hàng Bán Lẻ Tiếp Nhận',
      icon: Store,
      desc: summary?.retailId || summary?.currentOwner || 'Chưa tới bán lẻ',
      done: hasStatus('RECEIVED_BY_RETAIL'),
    },
    {
      title: '9. Người Tiêu Dùng Quét QR',
      icon: ShoppingBag,
      desc:
        summary?.status === 'SOLD'
          ? 'Sản phẩm đã bán cho người tiêu dùng'
          : chainExited
            ? 'Không áp dụng vì lô đã bán ra ngoài hệ thống'
          : 'Sản phẩm sẵn sàng để người tiêu dùng kiểm tra nguồn gốc',
      done: !chainExited && (hasStatus('ON_SHELF') || summary?.status === 'SOLD'),
    },
  ];

  if (chainExited) {
    steps.push({
      title: '10. Kết Thúc Truy Xuất Nội Bộ',
      icon: ShoppingBag,
      desc:
        summary?.externalBuyerName || summary?.chainExitReason
          ? `${summary.externalBuyerName || 'Đối tác ngoài'} - ${summary.chainExitReason || 'lô đã rời chuỗi TraceTrust'}`
          : 'Lô đã bán cho đối tác ngoài hệ thống.',
      done: true,
    });
  }

  return steps;
}

function InfoTile({ label, value }: { label: string; value?: string }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
      <span className="block text-xs font-semibold text-slate-500">{label}</span>
      <strong className="mt-1 block break-words text-sm text-slate-100">{value || 'Chưa có'}</strong>
    </div>
  );
}

function formatMaybeDate(value?: string) {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export default PublicTraceScreen;
