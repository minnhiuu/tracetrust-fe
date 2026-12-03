import { ArrowRight, PackageCheck, Scissors } from 'lucide-react';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import batchService from '../services/batch';
import type { MeatBatch } from '../types/batch';

const SLAUGHTER_READY_STATUS = 'RECEIVED_AT_SLAUGHTER';
const PACKAGE_READY_STATUS = 'INSPECTION_PASSED';
const WHOLESALE_READY_STATUS = 'PACKAGED';

export const SlaughterRecordScreen: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const batchIdParam = searchParams.get('batchId') || '';

  const [batches, setBatches] = useState<MeatBatch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState(batchIdParam);
  const [slaughterInfo, setSlaughterInfo] = useState(
    'Quy trình giết mổ nhân đạo theo tiêu chuẩn HACCP / ISO-22000, kiểm tra 100% trước và sau giết mổ.',
  );
  const [packageInfo, setPackageInfo] = useState(
    'Đóng túi chân không vô trùng 1kg, dán tem truy xuất mã vạch QR Blockchain.',
  );
  const [submitting, setSubmitting] = useState(false);
  const selectedBatch = batches.find((batch) => batch.batchId === selectedBatchId);
  const selectableBatches = useMemo(
    () =>
      batches.filter((batch) =>
        [SLAUGHTER_READY_STATUS, PACKAGE_READY_STATUS, WHOLESALE_READY_STATUS].includes(
          batch.status,
        ),
      ),
    [batches],
  );

  useEffect(() => {
    batchService.getAllBatches().then((data) => {
      const preferredBatches = data.filter((batch) =>
        [SLAUGHTER_READY_STATUS, PACKAGE_READY_STATUS, WHOLESALE_READY_STATUS].includes(
          batch.status,
        ),
      );
      setBatches(data);
      if (selectedBatchId && preferredBatches.some((batch) => batch.batchId === selectedBatchId)) {
        return;
      }
      setSelectedBatchId(preferredBatches[0]?.batchId || '');
    });
  }, [selectedBatchId]);

  const handleRecordSlaughter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchId) return;
    if (selectedBatch?.status !== SLAUGHTER_READY_STATUS) {
      alert('Lô này phải được Nhập Kho Lò Mổ trước khi ghi nhận giết mổ.');
      return;
    }
    setSubmitting(true);
    try {
      await batchService.recordSlaughter({ batchId: selectedBatchId, slaughterInfo });
      alert('Đã ghi nhận thông tin giết mổ thành công vào Blockchain!');
    } catch (error) {
      alert(getApiErrorMessage(error, 'Lỗi khi ghi nhận giết mổ.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePackageMeat = async () => {
    if (!selectedBatchId) return;
    if (selectedBatch?.status !== PACKAGE_READY_STATUS) {
      alert(
        `Lô này phải được kiểm định thịt sau giết mổ và đạt trạng thái ${PACKAGE_READY_STATUS} trước khi đóng gói.`,
      );
      return;
    }
    setSubmitting(true);
    try {
      await batchService.packageMeat({ batchId: selectedBatchId, packageInfo });
      alert('Đã đóng gói thành công!');
      navigate(`/batches/${selectedBatchId}`);
    } catch (error) {
      alert(getApiErrorMessage(error, 'Lỗi đóng gói.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleTransferWholesale = async () => {
    if (!selectedBatchId) return;
    if (selectedBatch?.status !== WHOLESALE_READY_STATUS) {
      alert(`Lô này phải được đóng gói và đạt trạng thái ${WHOLESALE_READY_STATUS} trước khi chuyển cho nhà bán buôn.`);
      return;
    }
    setSubmitting(true);
    try {
      await batchService.transferToWholesale(selectedBatchId);
      alert('Đã chuyển trạng thái chờ nhà bán buôn tiếp nhận!');
      navigate(`/batches/${selectedBatchId}`);
    } catch (error) {
      alert(getApiErrorMessage(error, 'Lỗi chuyển tiếp.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Scissors className="text-amber-400" /> Quản Lý Quy Trình Giết Mổ & Đóng Gói (Slaughter
            Org)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Cập nhật hồ sơ mổ thịt và quy cách đóng gói lên sổ cái
          </p>
        </div>

        {/* Batch Selector */}
        <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Chọn Lô Thịt Tiếp Nhận
          </label>
          <select
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="w-full px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-emerald-400 font-bold"
          >
            {selectableBatches.map((b) => (
              <option key={b.batchId} value={b.batchId}>
                {b.batchId} - {b.animalType} ({b.status})
              </option>
            ))}
          </select>
          {selectableBatches.length === 0 && (
            <p className="text-xs text-slate-400 mt-3">
              Không có lô nào đang chờ giết mổ, đóng gói hoặc chuyển giao nhà bán sỉ.
            </p>
          )}
          {selectedBatch && selectedBatch.status !== SLAUGHTER_READY_STATUS && (
            <p className="text-xs text-amber-300 mt-3">
              Lô hiện đang ở trạng thái {selectedBatch.status}. Ghi nhận giết mổ cần trạng thái{' '}
              {SLAUGHTER_READY_STATUS}; đóng gói cần trạng thái {PACKAGE_READY_STATUS}.
            </p>
          )}
        </div>

        {/* Action 1: Record Slaughter */}
        <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            1. Ghi Nhận Giết Mổ (Record Slaughter)
          </h2>
          <form onSubmit={handleRecordSlaughter} className="space-y-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Mô tả quy trình giết mổ:</label>
              <textarea
                rows={3}
                value={slaughterInfo}
                onChange={(e) => setSlaughterInfo(e.target.value)}
                className="w-full p-3 bg-slate-900 border border-slate-800 rounded-xl text-slate-200 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submitting || selectedBatch?.status !== SLAUGHTER_READY_STATUS}
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-sm transition-all"
            >
              Ghi Nhận Giết Mổ
            </button>
          </form>
        </div>

        {/* Action 2: Package Meat */}
        <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            2. Đóng Gói Thành Phẩm (Package Meat)
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Thông tin đóng gói & dán tem QR:
              </label>
              <textarea
                rows={3}
                value={packageInfo}
                onChange={(e) => setPackageInfo(e.target.value)}
                className="w-full p-3 bg-slate-900 border border-slate-800 rounded-xl text-slate-200 text-sm"
              />
            </div>
            <button
              onClick={handlePackageMeat}
              disabled={submitting || selectedBatch?.status !== PACKAGE_READY_STATUS}
              className="px-5 py-2.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold rounded-xl text-sm transition-all flex items-center gap-2"
            >
              <PackageCheck size={18} /> Ghi Nhận Đóng Gói
            </button>
            {selectedBatch?.status !== PACKAGE_READY_STATUS && (
              <p className="text-xs text-amber-300">
                Cần hoàn tất giết mổ và được cơ quan thú y duyệt kiểm định thịt PASS trước khi đóng gói.
              </p>
            )}
          </div>
        </div>

        {/* Action 3: Transfer to Wholesale */}
        <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl flex items-center justify-between">
          <div>
            <h3 className="font-bold text-white">3. Chuyển Cho Nhà Bán Buôn (Wholesale)</h3>
            <p className="text-xs text-slate-400">
              Yêu cầu hoàn thành kiểm định và đóng gói trước khi chuyển
            </p>
          </div>
          <button
            onClick={handleTransferWholesale}
            disabled={submitting || selectedBatch?.status !== WHOLESALE_READY_STATUS}
            className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-sm transition-all flex items-center gap-2"
          >
            Chuyển Giao <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </MainLayout>
  );
};

function getApiErrorMessage(error: unknown, fallback: string) {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { message?: string } } }).response;
    return response?.data?.message || fallback;
  }
  return fallback;
}

export default SlaughterRecordScreen;
