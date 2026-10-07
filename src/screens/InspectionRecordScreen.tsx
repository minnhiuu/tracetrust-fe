import { AlertTriangle, CheckCircle, ClipboardCheck, XCircle } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import batchService from '../services/batch';
import type { MeatBatch } from '../types/batch';

export const InspectionRecordScreen: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const batchIdParam = searchParams.get('batchId') || '';

  const [batches, setBatches] = useState<MeatBatch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState(batchIdParam);
  const [healthRecord, setHealthRecord] = useState(
    'Vắc xin đã tiêm chủng 100%, không phát hiện dấu hiệu dịch bệnh. Đủ điều kiện xuất chuồng.',
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    batchService.getAllBatches().then((data) => {
      setBatches(data);
      if (!selectedBatchId && data.length > 0) {
        setSelectedBatchId(data[0].batchId);
      }
    });
  }, [selectedBatchId]);

  const handleUpdateHealthRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchId) return;
    setSubmitting(true);
    try {
      await batchService.updateHealthRecord({ batchId: selectedBatchId, healthRecord });
      alert('Đã cập nhật nhật ký sức khỏe!');
    } catch {
      alert('Lỗi cập nhật.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyHealth = async (result: 'PASS' | 'FAIL') => {
    if (!selectedBatchId) return;
    setSubmitting(true);
    try {
      await batchService.verifyHealth({ batchId: selectedBatchId, result });
      alert(`Đã xác nhận kiểm định sức khỏe: ${result}`);
      navigate(`/batches/${selectedBatchId}`);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Lỗi kiểm định.';
      alert(`Lỗi kiểm định: ${msg}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleInspectMeat = async (result: 'PASS' | 'FAIL') => {
    if (!selectedBatchId) return;
    setSubmitting(true);
    try {
      await batchService.inspectMeat({ batchId: selectedBatchId, result });
      alert(`Đã duyệt chất lượng thịt sau giết mổ: ${result}`);
      navigate(`/batches/${selectedBatchId}`);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Lỗi kiểm định thịt.';
      alert(`Lỗi kiểm định thịt: ${msg}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <ClipboardCheck className="text-blue-400" /> Cổng Kiểm Định Thú Y (Veterinary Org)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Xác thực chứng nhận sức khỏe vật nuôi và an toàn thực phẩm
          </p>
        </div>

        {/* Role Notice */}
        <div className="bg-blue-950/40 border border-blue-800/60 p-4 rounded-2xl flex items-center gap-3">
          <ClipboardCheck className="w-5 h-5 text-blue-400 shrink-0" />
          <p className="text-xs text-blue-300">
            Lưu ý: Nghiệp vụ này thuộc thẩm quyền của <strong className="text-white">Cơ quan Thú y (Veterinary Org)</strong>. Hãy đảm bảo bạn đang đăng nhập tài khoản Thú y (<code className="text-blue-200 bg-blue-900/50 px-1 py-0.5 rounded">veterinary01@tracetrust.com</code>).
          </p>
        </div>

        {/* Batch Selector */}
        <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Chọn Lô Kiểm Định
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

        {/* Update Health Record */}
        <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl space-y-4">
          <h2 className="text-base font-bold text-white">
            1. Cập Nhật Nhật Ký Sức Khỏe (Health Record)
          </h2>
          <form onSubmit={handleUpdateHealthRecord} className="space-y-4">
            <textarea
              rows={3}
              value={healthRecord}
              onChange={(e) => setHealthRecord(e.target.value)}
              className="w-full p-3 bg-slate-900 border border-slate-800 rounded-xl text-slate-200 text-sm"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs transition-colors"
            >
              Cập Nhật Nhật Ký Sức Khỏe
            </button>
          </form>
        </div>

        {/* Verify Health Pre-Slaughter */}
        <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl space-y-4">
          <h2 className="text-base font-bold text-white">2. Thẩm Định Sức Khỏe Trước Giết Mổ</h2>
          <p className="text-xs text-slate-400">
            Nếu ĐẠT (PASS), trạng thái lô đổi thành VETERINARY_APPROVED.
          </p>
          <div className="flex gap-4">
            <button
              onClick={() => handleVerifyHealth('PASS')}
              disabled={submitting}
              className="flex-1 py-3 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl font-bold flex items-center justify-center gap-2 transition-all"
            >
              <CheckCircle size={18} /> ĐẠT (PASS)
            </button>
            <button
              onClick={() => handleVerifyHealth('FAIL')}
              disabled={submitting}
              className="flex-1 py-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl font-bold flex items-center justify-center gap-2 transition-all"
            >
              <XCircle size={18} /> KHÔNG ĐẠT (SUSPEND)
            </button>
          </div>
        </div>

        {/* Inspect Meat Post-Slaughter */}
        <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl space-y-4">
          <h2 className="text-base font-bold text-white">
            3. Kiểm Định Chất Lượng Thịt Sau Giết Mổ
          </h2>
          <p className="text-xs text-slate-400">
            Yêu cầu kiểm định vi sinh, ký sinh trùng và cảm quan mẫu thịt.
          </p>
          <div className="flex gap-4">
            <button
              onClick={() => handleInspectMeat('PASS')}
              disabled={submitting}
              className="flex-1 py-3 bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 border border-teal-500/30 rounded-xl font-bold flex items-center justify-center gap-2 transition-all"
            >
              <CheckCircle size={18} /> ĐẠT TIÊU CHUẨN (INSPECTION PASSED)
            </button>
            <button
              onClick={() => handleInspectMeat('FAIL')}
              disabled={submitting}
              className="flex-1 py-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl font-bold flex items-center justify-center gap-2 transition-all"
            >
              <AlertTriangle size={18} /> KHÔNG ĐẠT (CẢNH BÁO)
            </button>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default InspectionRecordScreen;
