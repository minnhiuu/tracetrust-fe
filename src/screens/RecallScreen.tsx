import { AlertTriangle, RotateCcw, ShieldAlert } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import batchService from '../services/batch';
import type { MeatBatch, MeatBatchStatus } from '../types/batch';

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

  useEffect(() => {
    batchService.getAllBatches().then((data) => {
      setBatches(data);
      if (!selectedBatchId && data.length > 0) {
        setSelectedBatchId(data[0].batchId);
      }
    });
  }, [selectedBatchId]);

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
      await batchService.recallBatch({ batchId: selectedBatchId, reason });
      alert('Đã phát lệnh THU HỒI TOÀN BỘ!');
      navigate(`/batches/${selectedBatchId}`);
    } catch {
      alert('Lỗi thu hồi.');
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
