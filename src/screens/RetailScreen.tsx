import { ShoppingBag, Store, Tag } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import batchService from '../services/batch';
import type { MeatBatch } from '../types/batch';

export const RetailScreen: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const batchIdParam = searchParams.get('batchId') || '';

  const [batches, setBatches] = useState<MeatBatch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState(batchIdParam);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    batchService.getAllBatches().then((data) => {
      setBatches(data);
      if (!selectedBatchId && data.length > 0) {
        setSelectedBatchId(data[0].batchId);
      }
    });
  }, [selectedBatchId]);

  const handlePutOnShelf = async () => {
    if (!selectedBatchId) return;
    setSubmitting(true);
    try {
      await batchService.putOnShelf(selectedBatchId);
      alert('Đã niêm yết lô thịt lên kệ bán siêu thị! (Status: ON_SHELF)');
      navigate(`/batches/${selectedBatchId}`);
    } catch {
      alert('Lỗi khi niêm yết.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSellProduct = async () => {
    if (!selectedBatchId) return;
    setSubmitting(true);
    try {
      await batchService.sellProduct(selectedBatchId);
      alert('Xác nhận đã bán cho người tiêu dùng! (Status: SOLD)');
      navigate(`/batches/${selectedBatchId}`);
    } catch {
      alert('Lỗi ghi nhận bán hàng.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <ShoppingBag className="text-emerald-400" /> Quản Lý Quầy Bán Lẻ Siêu Thị (Retail Org)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Cập nhật trạng thái bày bán và xác nhận giao dịch tiêu dùng
          </p>
        </div>

        {/* Batch Selector */}
        <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Chọn Lô Bày Bán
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

        {/* Action Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl space-y-4">
            <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl w-fit">
              <Store size={24} />
            </div>
            <div>
              <h3 className="font-bold text-white text-lg">1. Niêm Yết Lên Kệ (Put On Shelf)</h3>
              <p className="text-xs text-slate-400 mt-1">
                Cho phép quét QR mã vạch công khai tại kệ tủ lạnh siêu thị.
              </p>
            </div>
            <button
              onClick={handlePutOnShelf}
              disabled={submitting}
              className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-sm transition-all shadow-lg shadow-emerald-500/20"
            >
              Cập Nhật Trạng Thái Bày Bán
            </button>
          </div>

          <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl space-y-4">
            <div className="p-3 bg-teal-500/10 text-teal-400 rounded-xl w-fit">
              <Tag size={24} />
            </div>
            <div>
              <h3 className="font-bold text-white text-lg">2. Bán Cho Khách Hàng (Sell Product)</h3>
              <p className="text-xs text-slate-400 mt-1">
                Kết thúc vòng đời lô sản phẩm trên sổ cái Blockchain.
              </p>
            </div>
            <button
              onClick={handleSellProduct}
              disabled={submitting}
              className="w-full py-3 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-xl text-sm transition-all"
            >
              Xác Nhận Đã Bán Lẻ
            </button>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default RetailScreen;
