import type React from 'react';
import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useBatchDetail } from '../hooks/use-batch';
import {
  Boxes,
  Activity,
  QrCode,
  Scissors,
  ClipboardCheck,
  Truck,
  Warehouse,
  ShoppingBag,
  ShieldAlert,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { canAccessFeature, getCurrentUserSession, type FeatureId } from '../../../auth/access-control';
import batchService from '../../../services/batch';
import signatureEvidenceService from '../../../services/signature-evidence';
import type { BatchDetail, BatchQrCode, InspectionRequest } from '../../../types/batch';
import type { SignatureEvidence } from '../../../types/signature-evidence';

const QR_VISIBLE_STATUSES = new Set([
  'PACKAGED',
  'WAITING_FOR_WHOLESALE',
  'RECEIVED_BY_WHOLESALE',
  'IN_TRANSPORT_TO_RETAIL',
  'DELIVERED_TO_RETAIL',
  'RECEIVED_BY_RETAIL',
  'ON_SHELF',
  'SOLD',
  'SOLD_EXTERNAL',
]);

export const BatchDetailCard: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: batch, isLoading } = useBatchDetail(id);
  const session = getCurrentUserSession();
  const [inspectionRequest, setInspectionRequest] = useState<InspectionRequest | null>(null);
  const [signatureEvidence, setSignatureEvidence] = useState<SignatureEvidence[]>([]);
  const [batchQrCode, setBatchQrCode] = useState<BatchQrCode | null>(null);
  const [batchDetail, setBatchDetail] = useState<BatchDetail | null>(null);

  useEffect(() => {
    if (!batch?.batchId) {
      setInspectionRequest(null);
      setBatchQrCode(null);
      setBatchDetail(null);
      return;
    }

    let mounted = true;
    batchService
      .getInspectionRequest(batch.batchId)
      .then((request) => {
        if (mounted) {
          setInspectionRequest(request);
        }
      })
      .catch(() => {
        if (mounted) {
          setInspectionRequest(null);
        }
      });
    signatureEvidenceService
      .getBatchEvidence(batch.batchId)
      .then((evidence) => {
        if (mounted) {
          setSignatureEvidence(evidence);
        }
      })
      .catch(() => {
        if (mounted) {
          setSignatureEvidence([]);
        }
      });
    batchService
      .getBatchDetailFields(batch.batchId)
      .then((detail) => {
        if (mounted) {
          setBatchDetail(detail);
        }
      })
      .catch(() => {
        if (mounted) {
          setBatchDetail(null);
        }
      });
    if (QR_VISIBLE_STATUSES.has(batch.status)) {
      batchService
        .getBatchQrCode(batch.batchId)
        .then((qrCode) => {
          if (mounted) {
            setBatchQrCode(qrCode);
          }
        })
        .catch(() => {
          if (mounted) {
            setBatchQrCode(null);
          }
        });
    } else {
      setBatchQrCode(null);
    }

    return () => {
      mounted = false;
    };
  }, [batch?.batchId, batch?.status]);

  if (isLoading) {
    return (
      <div className="text-center py-20 text-slate-400">
        Đang tải dữ liệu lô hàng từ sổ cái...
      </div>
    );
  }

  if (!batch) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-400">
          Không tìm thấy thông tin lô thịt mã{' '}
          <span className="text-emerald-400 font-bold">{id}</span>
        </p>
        <Link
          to="/batches"
          className="inline-block mt-4 text-sm text-emerald-400 hover:underline"
        >
          Quay về danh sách
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="sticky top-0 z-30 -mx-4 border-b border-slate-800/70 bg-slate-900/95 px-4 py-3 backdrop-blur md:-mx-8 md:px-8">
        {/* Hero Header */}
        <div className="bg-slate-950/95 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-xl shadow-slate-950/20">
          <div className="min-w-0 space-y-2">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center text-sm text-slate-400 hover:text-white gap-2 transition-colors"
            >
              <ArrowLeft size={16} /> Quay lại
            </button>
            <div className="flex min-w-0 items-center space-x-3">
              <span className="shrink-0 p-2 bg-emerald-500/10 text-emerald-400 rounded-xl">
                <Boxes size={22} />
              </span>
              <h1 className="truncate text-xl sm:text-2xl font-black text-white">
                {batch.batchId}
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <Calendar size={14} /> Tạo ngày:{' '}
                {new Date(batch.createdAt).toLocaleString('vi-VN')}
              </span>
              <span className="hidden sm:inline">•</span>
              <span className="font-mono text-emerald-400">MSP: {batch.currentOwnerMsp}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`px-4 py-2 text-sm font-bold rounded-xl border ${
                batch.status === 'RECALLED' || batch.status === 'SUSPENDED'
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                  : ['ON_SHELF', 'SOLD', 'SOLD_EXTERNAL'].includes(batch.status)
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
              }`}
            >
              {batch.status}
            </span>
            <Link
              to={`/trace/${batch.batchId}`}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-all shadow-md shadow-emerald-500/20"
            >
              <QrCode size={16} /> QR Trace
            </Link>
          </div>
        </div>
      </div>

      {/* Workflow Stage Actions */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
          Thao Tác Theo Quy Trình (Stage Actions)
        </h3>
        <div className="flex flex-wrap gap-3">
          {stageActions(batch.batchId)
            .filter((action) => canAccessFeature(session, action.feature))
            .map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.to}
                  to={action.to}
                  className={`px-3.5 py-2 bg-slate-900 hover:bg-slate-800 ${action.color} ${action.border} rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all`}
                >
                  <Icon size={16} /> {action.label}
                </Link>
              );
            })}
        </div>
      </div>

      {/* Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Farm & Basic Info */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <Activity className="text-emerald-400" /> Thông Tin Nông Trại & Sản Phẩm
          </h3>
          <div className="space-y-3 text-sm">
            <InfoRow label="Nông Trại" value={batchDetail?.farmOrgName || batch.farmId} />
            <InfoRow label="Mã Trang Trại" value={batchDetail?.farmOrgCode || batch.farmId} />
            <InfoRow label="Loại Vật Nuôi" value={batchDetail?.species || batch.animalType} />
            <InfoRow label="Giống/Dòng" value={batchDetail?.breed} />
            <InfoRow label="Số Lượng" value={batchDetail?.headCount || batch.quantity} />
            <InfoRow label="Khu Nuôi" value={batchDetail?.productionArea} />
            <InfoRow label="Ô Chuồng" value={batchDetail?.penCode} />
            <InfoRow label="Ngày Dự Kiến Xuất Chuồng" value={batchDetail?.expectedShippingDate} />
            <InfoRow label="Thức Ăn/Quy Trình Nuôi" value={batchDetail?.feedProgram} />
            <InfoRow label="Chứng Nhận" value={batchDetail?.certificate} />
            <InfoRow label="Chủ Sở Hữu Hiện Tại" value={batch.currentOwner} />
            <div className="pt-2 border-t border-slate-800/60">
              <span className="text-xs text-slate-400 block mb-1">Ghi Chú Ban Đầu:</span>
              <p className="text-slate-200 bg-slate-900 p-3 rounded-xl text-xs">
                {batchDetail?.initialHealthNote || 'Chưa cập nhật ghi chú ban đầu.'}
              </p>
            </div>
            <div className="pt-2 border-t border-slate-800/60">
              <span className="text-xs text-slate-400 block mb-1">
                Nhật Ký Chăn Nuôi (Health Record):
              </span>
              <p className="text-slate-200 bg-slate-900 p-3 rounded-xl text-xs">
                {batch.healthRecord || 'Chưa cập nhật nhật ký chăn nuôi.'}
              </p>
            </div>
          </div>
        </div>

        {/* Veterinary & Inspection Info */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <ClipboardCheck className="text-blue-400" /> Hồ Sơ Kiểm Định Thú Y
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Xác Nhận Sức Khỏe Lợn/Bò:</span>
              <span
                className={`font-bold px-2.5 py-0.5 rounded text-xs ${
                  batch.veterinaryResult === 'PASS'
                    ? 'bg-emerald-500/10 text-emerald-400'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {batch.veterinaryResult || 'CHƯA KIỂM ĐỊNH'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Kiểm Định Sau Giết Mổ:</span>
              <span
                className={`font-bold px-2.5 py-0.5 rounded text-xs ${
                  batch.inspectionResult === 'PASS'
                    ? 'bg-emerald-500/10 text-emerald-400'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {batch.inspectionResult || 'CHƯA KIỂM ĐỊNH'}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-800/60 space-y-2">
              <span className="text-xs text-slate-400 block">Thông Tin Vận Chuyển:</span>
              <p className="text-slate-200 bg-slate-900 p-3 rounded-xl text-xs">
                {batch.transportInfo || 'Chưa nhận vận chuyển.'}
              </p>
            </div>
            <div className="pt-2 border-t border-slate-800/60 space-y-2">
              <span className="text-xs text-slate-400 block">
                Phân Công Cơ Quan Kiểm Định:
              </span>
              {inspectionRequest ? (
                <div className="text-slate-200 bg-slate-900 p-3 rounded-xl text-xs space-y-1">
                  <p>
                    Farm yêu cầu:{' '}
                    <span className="font-bold">
                      {inspectionRequest.farmOrgCode} / {inspectionRequest.requestedByEmail}
                    </span>
                  </p>
                  <p>
                    Đơn vị được giao:{' '}
                    <span className="font-bold">
                      {inspectionRequest.veterinaryOrgCode} /{' '}
                      {inspectionRequest.veterinaryMspId}
                    </span>
                  </p>
                  <p>
                    Duyệt sức khỏe:{' '}
                    <span className="font-bold">
                      {inspectionRequest.healthApprovedByEmail || 'Chưa duyệt'}
                    </span>
                  </p>
                  <p>
                    Kiểm định thịt:{' '}
                    <span className="font-bold">
                      {inspectionRequest.meatInspectedByEmail || 'Chưa duyệt'}
                    </span>
                  </p>
                </div>
              ) : (
                <p className="text-slate-200 bg-slate-900 p-3 rounded-xl text-xs">
                  Chưa có yêu cầu kiểm định được chỉ định.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Slaughter & Package Info */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <Scissors className="text-amber-400" /> Thông Tin Giết Mổ & Đóng Gói
          </h3>
          <div className="space-y-3 text-xs text-slate-300">
            <div>
              <span className="text-slate-400 block mb-1">Quy Trình Giết Mổ:</span>
              <p className="bg-slate-900 p-3 rounded-xl">
                {batch.slaughterInfo || 'Chưa giết mổ.'}
              </p>
            </div>
            <div>
              <span className="text-slate-400 block mb-1">
                Thông Tin Đóng Gói (Package Info):
              </span>
              <p className="bg-slate-900 p-3 rounded-xl">
                {batch.packageInfo || 'Chưa đóng gói.'}
              </p>
            </div>
          </div>
        </div>

        {QR_VISIBLE_STATUSES.has(batch.status) && (
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
              <QrCode className="text-emerald-400" /> Tem QR Truy Xuất
            </h3>
            {batchQrCode ? (
              <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-5 items-start">
                <div className="bg-white rounded-xl p-3">
                  <img
                    src={batchQrCode.qrCodeDataUrl}
                    alt={`QR truy xuất lô ${batch.batchId}`}
                    className="w-full aspect-square object-contain"
                  />
                </div>
                <div className="space-y-3 text-sm text-slate-300">
                  <div>
                    <span className="block text-xs text-slate-400 mb-1">URL truy xuất công khai</span>
                    <a
                      href={batchQrCode.traceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-emerald-300 break-all hover:underline"
                    >
                      {batchQrCode.traceUrl}
                    </a>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <p>
                      Trạng thái khi sinh QR:{' '}
                      <span className="font-bold text-white">{batchQrCode.statusAtGeneration}</span>
                    </p>
                    <p>
                      Sinh bởi MSP:{' '}
                      <span className="font-bold text-white">{batchQrCode.generatedByMspId}</span>
                    </p>
                    <p>
                      Thời gian sinh:{' '}
                      <span className="font-bold text-white">
                        {batchQrCode.generatedAt
                          ? new Date(batchQrCode.generatedAt).toLocaleString('vi-VN')
                          : '-'}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <a
                      href={batchQrCode.qrCodeDataUrl}
                      download={`${batch.batchId}-qr.png`}
                      className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-xs font-bold transition-colors"
                    >
                      Tải Ảnh QR
                    </a>
                    <Link
                      to={`/trace/${batch.batchId}`}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-emerald-300 rounded-xl text-xs font-bold transition-colors"
                    >
                      Xem Trang Truy Xuất
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-sm text-amber-200">
                Lô đã đủ trạng thái hiển thị QR nhưng chưa tìm thấy ảnh QR đã lưu. Bạn có thể mở
                trang truy xuất bằng nút QR Trace; nếu cần sinh lại QR, dùng API{' '}
                <span className="font-mono">POST /batches/{batch.batchId}/qr-code</span>.
              </div>
            )}
          </div>
        )}

        {/* Regulator & Recall Status */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <ShieldAlert className="text-rose-400" /> Trạng Thái Giám Sát Thu Hồi
          </h3>
          {batch.recallReason ? (
            <div className="bg-rose-500/10 border border-rose-500/30 p-4 rounded-xl space-y-2">
              <div className="flex items-center text-rose-400 font-bold gap-2 text-sm">
                <AlertTriangle size={18} /> Cảnh Báo Thu Hồi / Tạm Đình Chỉ
              </div>
              <p className="text-xs text-rose-300">{batch.recallReason}</p>
            </div>
          ) : (
            <div className="bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-xl flex items-center gap-3">
              <CheckCircle2 className="text-emerald-400" size={24} />
              <div>
                <p className="text-sm font-bold text-emerald-400">Lô Thịt An Toàn</p>
                <p className="text-xs text-emerald-300/80">
                  Không có vi phạm hay cảnh báo từ cơ quan giám sát.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
          <ShieldCheck className="text-teal-400" /> Bằng Chứng Ký Giao Dịch Demo
        </h3>
        {signatureEvidence.length === 0 ? (
          <p className="text-sm text-slate-400">
            Chưa có evidence ký demo nào cho lô này. Khi thực hiện thao tác nghiệp vụ, hệ thống sẽ
            tự tạo chữ ký mock và lưu tại Mongo.
          </p>
        ) : (
          <div className="space-y-3">
            {signatureEvidence.map((evidence) => (
              <div
                key={evidence.transactionId}
                className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-2"
              >
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                  <p className="text-sm font-bold text-white">
                    {evidence.action || 'BUSINESS_TRANSACTION'} -{' '}
                    <span className="text-emerald-300">{evidence.signatureStatus || 'SIGNED'}</span>
                  </p>
                  <p className="text-xs text-slate-400">
                    {evidence.signedTime
                      ? new Date(evidence.signedTime).toLocaleString('vi-VN')
                      : ''}
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-300">
                  <p>
                    Người ký:{' '}
                    <span className="font-semibold text-white">
                      {evidence.signerName || evidence.signerEmail}
                    </span>
                  </p>
                  <p>
                    Tổ chức:{' '}
                    <span className="font-semibold text-white">
                      {evidence.organizationCode} / {evidence.fabricMspId}
                    </span>
                  </p>
                  <HashLine label="Payload hash" value={evidence.businessPayloadHash} />
                  <HashLine label="Signature hash" value={evidence.signatureHash} />
                  <HashLine label="SmartCA tx" value={evidence.transactionId} />
                  <HashLine label="Cert serial" value={evidence.certificateSerial} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

function HashLine({ label, value }: { label: string; value?: string }) {
  return (
    <p className="min-w-0">
      {label}: <span className="font-mono text-teal-300 break-all">{value || '-'}</span>
    </p>
  );
}

function InfoRow({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-slate-400">{label}:</span>
      <span className="text-right font-semibold text-slate-200">{value || 'Chưa cập nhật'}</span>
    </div>
  );
}

function stageActions(batchId: string): Array<{
  to: string;
  label: string;
  icon: LucideIcon;
  color: string;
  border: string;
  feature: FeatureId;
}> {
  return [
    {
      to: `/inspection?batchId=${batchId}`,
      label: 'Kiểm Định Thú Y',
      icon: ClipboardCheck,
      color: 'text-blue-400',
      border: 'border border-blue-500/30',
      feature: 'inspection',
    },
    {
      to: `/transport?batchId=${batchId}`,
      label: 'Vận Chuyển',
      icon: Truck,
      color: 'text-purple-400',
      border: 'border border-purple-500/30',
      feature: 'transport',
    },
    {
      to: `/slaughter?batchId=${batchId}`,
      label: 'Giết Mổ & Đóng Gói',
      icon: Scissors,
      color: 'text-amber-400',
      border: 'border border-amber-500/30',
      feature: 'slaughter',
    },
    {
      to: `/receive?batchId=${batchId}`,
      label: 'Nhập Kho',
      icon: Warehouse,
      color: 'text-cyan-400',
      border: 'border border-cyan-500/30',
      feature: 'receive',
    },
    {
      to: `/retail?batchId=${batchId}`,
      label: 'Bán Lẻ',
      icon: ShoppingBag,
      color: 'text-emerald-400',
      border: 'border border-emerald-500/30',
      feature: 'retail',
    },
    {
      to: `/recall?batchId=${batchId}`,
      label: 'Cảnh Báo Thu Hồi',
      icon: ShieldAlert,
      color: 'text-rose-400',
      border: 'border border-rose-500/30',
      feature: 'recall',
    },
  ];
}

export default BatchDetailCard;
