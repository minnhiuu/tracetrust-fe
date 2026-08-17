import { Building, Warehouse } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import batchService from '../services/batch';
import type { MeatBatch } from '../types/batch';

export const InventoryReceiveScreen: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const batchIdParam = searchParams.get('batchId') || '';

  const [batches, setBatches] = useState<MeatBatch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState(batchIdParam);
  const [slaughterId, setSlaughterId] = useState('SLAUGHTER-HN-01');
  const [wholesaleId, setWholesaleId] = useState('WHOLESALE-MIEN-BAC-02');
  const [retailId, setRetailId] = useState('RETAIL-COOPMART-05');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    batchService.getAllBatches().then((data) => {
      setBatches(data);
      if (!selectedBatchId && data.length > 0) {
        setSelectedBatchId(data[0].batchId);
      }
    });
  }, [selectedBatchId]);

  const handleReceiveSlaughter = async () => {
    if (!selectedBatchId) return;
    setSubmitting(true);
    try {
      await batchService.receiveAtSlaughter({ batchId: selectedBatchId, slaughterId });
      alert('Đã nhập kho tại Lò mổ!');
      navigate(`/batches/${selectedBatchId}`);
    } catch {
      alert('Lỗi nhập kho.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReceiveWholesale = async () => {
    if (!selectedBatchId) return;
    setSubmitting(true);
    try {
      await batchService.receiveWholesale({ batchId: selectedBatchId, wholesaleId });
      alert('Đã nhập kho Nhà bán buôn!');
      navigate(`/batches/${selectedBatchId}`);
    } catch {
      alert('Lỗi nhập kho.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReceiveRetail = async () => {
    if (!selectedBatchId) return;
    setSubmitting(true);
    try {
      await batchService.receiveRetail({ batchId: selectedBatchId, retailId });
      alert('Đã nhập kho Siêu thị Bán lẻ!');
      navigate(`/batches/${selectedBatchId}`);
    } catch {
      alert('Lỗi nhập kho.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Warehouse className="text-cyan-400" /> Quản Lý Nhập Kho (Inventory Receive)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Xác nhận chuyển giao quyền sở hữu lô thịt tại các điểm kho
          </p>
        </div>

        {/* Batch Selector */}
        <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Chọn Lô Thịt Nhập Kho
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

        {/* 1. Receive at Slaughter */}
        <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl space-y-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Building size={18} className="text-amber-400" /> 1. Lò Mổ Tiếp Nhận Từ Nông Trại
          </h2>
          <div className="flex gap-3">
            <input
              type="text"
              value={slaughterId}
              onChange={(e) => setSlaughterId(e.target.value)}
              placeholder="Mã Lò mổ..."
              className="flex-1 px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-200 text-sm"
            />
            <button
              onClick={handleReceiveSlaughter}
              disabled={submitting}
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-sm transition-all"
            >
              Nhập Kho Lò Mổ
            </button>
          </div>
        </div>

        {/* 2. Receive at Wholesale */}
        <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl space-y-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Building size={18} className="text-cyan-400" /> 2. Kho Bán Buôn (Wholesale) Tiếp Nhận
          </h2>
          <div className="flex gap-3">
            <input
              type="text"
              value={wholesaleId}
              onChange={(e) => setWholesaleId(e.target.value)}
              placeholder="Mã Kho Bán buôn..."
              className="flex-1 px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-200 text-sm"
            />
            <button
              onClick={handleReceiveWholesale}
              disabled={submitting}
              className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl text-sm transition-all"
            >
              Nhập Kho Bán Buôn
            </button>
          </div>
        </div>

        {/* 3. Receive at Retail */}
        <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl space-y-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Building size={18} className="text-emerald-400" /> 3. Siêu Thị Bán Lẻ Tiếp Nhận
          </h2>
          <div className="flex gap-3">
            <input
              type="text"
              value={retailId}
              onChange={(e) => setRetailId(e.target.value)}
              placeholder="Mã Siêu thị/Cửa hàng..."
              className="flex-1 px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-200 text-sm"
            />
            <button
              onClick={handleReceiveRetail}
              disabled={submitting}
              className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-sm transition-all"
            >
              Nhập Kho Bán Lẻ
            </button>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default InventoryReceiveScreen;
