import { AlertTriangle, CheckCircle2, ClipboardList, RotateCcw, ShieldAlert, XCircle } from 'lucide-react';
import type React from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import batchService from '../services/batch';
import qualityAlertService from '../services/quality-alert';
import type { MeatBatch, MeatBatchStatus } from '../types/batch';
import type { QualityAlert } from '../types/quality-alert';

export const RecallScreen: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const batchIdParam = searchParams.get('batchId') || '';

  const [batches, setBatches] = useState<MeatBatch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState(batchIdParam);
  const [reason, setReason] = useState(
    'Cảnh báo: Phát hiện mẫu vi phạm quy chuẩn dư lượng thuốc bảo vệ hoặc kiểm dịch kém đột xuất.',
  );
  const [targetStatus, setTargetStatus] = useState<MeatBatchStatus>('RAISING');
  const [submitting, setSubmitting] = useState(false);
  const [alerts, setAlerts] = useState<QualityAlert[]>([]);
  const [selectedAlertId, setSelectedAlertId] = useState('');

  const loadData = useCallback(async () => {
    const [batchData, alertData] = await Promise.all([
      batchService.getAllBatches().catch(() => []),
      qualityAlertService.getAlerts().catch(() => []),
    ]);
    setBatches(batchData);
    setAlerts(alertData);
    setSelectedBatchId((current) => current || batchIdParam || batchData[0]?.batchId || '');
  }, [batchIdParam]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeAlerts = useMemo(
    () => alerts.filter((alert) => alert.alertStatus === 'OPEN' || alert.alertStatus === 'UNDER_REVIEW'),
    [alerts],
  );

  const selectAlert = (alert: QualityAlert) => {
    setSelectedAlertId(alert.id);
    setSelectedBatchId(alert.batchId);
    setReason(
      `Thu hồi theo cảnh báo người tiêu dùng: ${alert.issueCategory || 'Chất lượng không đảm bảo'} - ${alert.description}`,
    );
  };

  const handleSuspend = async () => {
    if (!selectedBatchId) return;
    setSubmitting(true);
    try {
      await batchService.suspendBatch({ batchId: selectedBatchId, reason });
      alert('Đã phát lệnh TẠM ĐÌNH CHỈ lô hàng!');
      navigate(`/batches/${selectedBatchId}`);
    } catch {
      alert('Lỗi tạm đình chỉ.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecall = async () => {
    if (!selectedBatchId) return;
    if (!confirm('Bạn có chắc chắn muốn phát lệnh THU HỒI toàn bộ lô thịt này trên sổ cái?'))
      return;
    setSubmitting(true);
    try {
      const selectedAlert = alerts.find((qualityAlert) => qualityAlert.id === selectedAlertId);
      if (selectedAlert && selectedAlert.batchId === selectedBatchId) {
        await qualityAlertService.recall(selectedAlert.id, reason);
      } else {
        await batchService.recallBatch({ batchId: selectedBatchId, reason });
      }
      alert('Đã phát lệnh THU HỒI TOÀN BỘ!');
      await loadData();
      navigate(`/batches/${selectedBatchId}`);
    } catch {
      alert('Lỗi thu hồi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecallFromAlert = async (qualityAlert: QualityAlert) => {
    const recallReason =
      selectedAlertId === qualityAlert.id
        ? reason
        : `Thu hồi theo cảnh báo người tiêu dùng: ${qualityAlert.issueCategory || 'Chất lượng không đảm bảo'} - ${qualityAlert.description}`;
    if (!confirm(`Thu hồi lô ${qualityAlert.batchId} theo cảnh báo này?`)) return;
    setSubmitting(true);
    try {
      await qualityAlertService.recall(qualityAlert.id, recallReason);
      alert('Đã thu hồi lô thịt và cập nhật trạng thái cảnh báo.');
      await loadData();
      navigate(`/batches/${qualityAlert.batchId}`);
    } catch {
      alert('Lỗi thu hồi từ cảnh báo.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewAlert = async (qualityAlert: QualityAlert) => {
    setSubmitting(true);
    try {
      await qualityAlertService.review(qualityAlert.id, {
        alertStatus: 'UNDER_REVIEW',
        regulatorNote: reason,
      });
      await loadData();
    } catch {
      alert('Không cập nhật được cảnh báo.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDismissAlert = async (qualityAlert: QualityAlert) => {
    if (!confirm('Đóng cảnh báo này mà không thu hồi?')) return;
    setSubmitting(true);
    try {
      await qualityAlertService.review(qualityAlert.id, {
        alertStatus: 'DISMISSED',
        regulatorNote: reason,
      });
      await loadData();
    } catch {
      alert('Không đóng được cảnh báo.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRelease = async () => {
    if (!selectedBatchId) return;
    setSubmitting(true);
    try {
      await batchService.releaseBatch({ batchId: selectedBatchId, targetStatus });
      alert(`Đã dỡ bỏ đình chỉ và khôi phục trạng thái: ${targetStatus}`);
      navigate(`/batches/${selectedBatchId}`);
    } catch {
      alert('Lỗi khôi phục.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <ShieldAlert className="text-rose-400" /> Trung Tâm Giám Sát & Thu Hồi Sản Phẩm
            (Regulator Org)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Cơ quan quản lý phát lệnh tạm dừng, thu hồi khẩn cấp hoặc khôi phục lô thịt
          </p>
        </div>

        <div className="bg-slate-950 border border-amber-500/30 p-5 rounded-2xl">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-white">
                <ClipboardList className="text-amber-300" size={20} />
                Cảnh báo chất lượng từ người tiêu dùng
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Chọn một cảnh báo để tự động điền mã lô và lý do thu hồi.
              </p>
            </div>
            <span className="w-fit rounded-full bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-200">
              {activeAlerts.length} cảnh báo đang xử lý
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {alerts.length === 0 ? (
              <p className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-sm text-slate-500">
                Chưa có cảnh báo chất lượng nào.
              </p>
            ) : (
              alerts.slice(0, 8).map((qualityAlert) => (
                <div
                  key={qualityAlert.id}
                  className={`rounded-xl border p-4 ${
                    selectedAlertId === qualityAlert.id
                      ? 'border-amber-400/60 bg-amber-500/10'
                      : 'border-slate-800 bg-slate-900'
                  }`}
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <button
                      type="button"
                      onClick={() => selectAlert(qualityAlert)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-black text-emerald-300">
                          {qualityAlert.batchId}
                        </span>
                        <span className="rounded bg-slate-800 px-2 py-0.5 text-xs font-bold text-slate-300">
                          {qualityAlert.alertStatus}
                        </span>
                        {qualityAlert.batchStatusAtReport && (
                          <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-400">
                            Batch: {qualityAlert.batchStatusAtReport}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-sm font-semibold text-white">
                        {qualityAlert.issueCategory || 'Cảnh báo chất lượng'}
                      </p>
                      <p className="mt-1 line-clamp-2 text-sm text-slate-400">
                        {qualityAlert.description}
                      </p>
                      <p className="mt-2 text-xs text-slate-500">
                        {qualityAlert.purchaseLocation || 'Chưa có nơi mua'} ·{' '}
                        {formatMaybeDate(qualityAlert.reportedAt)}
                      </p>
                    </button>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleReviewAlert(qualityAlert)}
                        disabled={submitting || qualityAlert.alertStatus === 'RECALLED'}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-xs font-bold text-slate-200 hover:border-amber-400 disabled:opacity-50"
                      >
                        <CheckCircle2 size={14} /> Xem xét
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRecallFromAlert(qualityAlert)}
                        disabled={submitting || qualityAlert.alertStatus === 'RECALLED'}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50"
                      >
                        <ShieldAlert size={14} /> Thu hồi
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDismissAlert(qualityAlert)}
                        disabled={submitting || qualityAlert.alertStatus === 'RECALLED'}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-xs font-bold text-slate-300 hover:border-slate-500 disabled:opacity-50"
                      >
                        <XCircle size={14} /> Đóng
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Batch Selector */}
        <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Chọn Lô Cần Giám Sát
          </label>
          <select
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="w-full px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-emerald-400 font-bold"
          >
            {batches.map((b) => (
              <option key={b.batchId} value={b.batchId}>
                {b.batchId} - {b.animalType} ({b.status})
              </option>
            ))}
          </select>
        </div>

        {/* Reason Input */}
        <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl space-y-3">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Lý Do Thu Hồi / Tạm Đình Chỉ
          </label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full p-3 bg-slate-900 border border-slate-800 rounded-xl text-slate-200 text-sm"
          />
        </div>

        {/* Emergency Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-slate-950 border border-amber-500/30 p-6 rounded-2xl space-y-4">
            <div className="flex items-center text-amber-400 font-bold gap-2">
              <AlertTriangle size={20} /> 1. Tạm Đình Chỉ (Suspend)
            </div>
            <p className="text-xs text-slate-400">
              Đóng băng giao dịch tạm thời để điều tra bổ sung.
            </p>
            <button
              onClick={handleSuspend}
              disabled={submitting}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-sm transition-all"
            >
              Phát Lệnh Tạm Đình Chỉ
            </button>
          </div>

          <div className="bg-slate-950 border border-rose-500/30 p-6 rounded-2xl space-y-4">
            <div className="flex items-center text-rose-400 font-bold gap-2">
              <ShieldAlert size={20} /> 2. Thu Hồi Khẩn Cấp (Recall)
            </div>
            <p className="text-xs text-slate-400">
              Thu hồi toàn bộ sản phẩm khỏi chuỗi lưu thông thị trường.
            </p>
            <button
              onClick={handleRecall}
              disabled={submitting}
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-sm transition-all shadow-lg shadow-rose-500/20"
            >
              Phát Lệnh Thu Hồi Khẩn Cấp
            </button>
          </div>
        </div>

        {/* Release / Restore Action */}
        <div className="bg-slate-950 border border-emerald-500/30 p-6 rounded-2xl space-y-4">
          <div className="flex items-center text-emerald-400 font-bold gap-2">
            <RotateCcw size={20} /> 3. Dỡ Bỏ Đình Chỉ & Khôi Phục (Release Batch)
          </div>
          <div className="flex flex-col sm:flex-row gap-3 items-center">
            <select
              value={targetStatus}
              onChange={(e) => setTargetStatus(e.target.value as MeatBatchStatus)}
              className="w-full sm:w-auto flex-1 px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-200 text-sm"
            >
              <option value="RAISING">RAISING</option>
              <option value="VETERINARY_APPROVED">VETERINARY_APPROVED</option>
              <option value="SLAUGHTERED">SLAUGHTERED</option>
              <option value="PACKAGED">PACKAGED</option>
              <option value="ON_SHELF">ON_SHELF</option>
            </select>
            <button
              onClick={handleRelease}
              disabled={submitting}
              className="w-full sm:w-auto px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-sm transition-all"
            >
              Xác Nhận Khôi Phục
            </button>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default RecallScreen;

function formatMaybeDate(value?: string) {
  if (!value) return 'Chưa có thời điểm';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}
