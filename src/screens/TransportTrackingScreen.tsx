import { Navigation, Truck } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import batchService from '../services/batch';
import type { MeatBatch } from '../types/batch';

export const TransportTrackingScreen: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const batchIdParam = searchParams.get('batchId') || '';

  const [batches, setBatches] = useState<MeatBatch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState(batchIdParam);
  const [transportInfo, setTransportInfo] = useState(
    'Xe đông lạnh chuyên dụng BKS 29C-777.88, nhiệt độ bảo quản 2°C - 4°C, GPS giám sát 24/7.',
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

  const handleAcceptTransport = async () => {
    if (!selectedBatchId) return;
    setSubmitting(true);
    try {
      await batchService.acceptTransport({ batchId: selectedBatchId, transportInfo });
      alert('Đã nhận vận chuyển lô hàng tới Lò mổ!');
      navigate(`/batches/${selectedBatchId}`);
    } catch {
      alert('Lỗi vận chuyển.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeliverToSlaughter = async () => {
    if (!selectedBatchId) return;
    setSubmitting(true);
    try {
      await batchService.deliverToSlaughter(selectedBatchId);
      alert('Đã giao thành công tới Lò mổ!');
      navigate(`/batches/${selectedBatchId}`);
    } catch {
      alert('Lỗi giao hàng.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTransportToRetail = async () => {
    if (!selectedBatchId) return;
    setSubmitting(true);
    try {
      await batchService.transportToRetail({ batchId: selectedBatchId, transportInfo });
      alert('Đã tiếp nhận vận chuyển tới Siêu thị Bán lẻ!');
      navigate(`/batches/${selectedBatchId}`);
    } catch {
      alert('Lỗi vận chuyển.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeliverToRetail = async () => {
    if (!selectedBatchId) return;
    setSubmitting(true);
    try {
      await batchService.deliverToRetail(selectedBatchId);
      alert('Đã giao thành công tới Siêu thị Bán lẻ!');
      navigate(`/batches/${selectedBatchId}`);
    } catch {
      alert('Lỗi giao hàng.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Truck className="text-purple-400" /> Theo Dõi & Điều Phối Vận Chuyển (Transport Org)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Cập nhật lộ trình xe lạnh và trạng thái giao hàng trên sổ cái
          </p>
        </div>

        {/* Batch Selector */}
        <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Chọn Lô Hàng Điều Phối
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

        {/* Transport Info Input */}
        <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Navigation size={18} className="text-purple-400" /> Thông Tin Xe Lạnh & Giám Sát Nhiệt
            Độ
          </h2>
          <textarea
            rows={3}
            value={transportInfo}
            onChange={(e) => setTransportInfo(e.target.value)}
            className="w-full p-3 bg-slate-900 border border-slate-800 rounded-xl text-slate-200 text-sm"
          />
        </div>

        {/* Transport Actions Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-3">
            <h3 className="text-sm font-bold text-purple-300">Chặng 1: Nông Trại ➔ Lò Mổ</h3>
            <div className="space-y-2">
              <button
                onClick={handleAcceptTransport}
                disabled={submitting}
                className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl text-xs transition-colors"
              >
                Tiếp Nhận Vận Chuyển Tới Lò Mổ
              </button>
              <button
                onClick={handleDeliverToSlaughter}
                disabled={submitting}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-purple-300 border border-purple-500/30 font-bold rounded-xl text-xs transition-colors"
              >
                Đã Giao Đền Lò Mổ
              </button>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-3">
            <h3 className="text-sm font-bold text-indigo-300">Chặng 2: Kho ➔ Siêu Thị Bán Lẻ</h3>
            <div className="space-y-2">
              <button
                onClick={handleTransportToRetail}
                disabled={submitting}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs transition-colors"
              >
                Tiếp Nhận Vận Chuyển Tới Siêu Thị
              </button>
              <button
                onClick={handleDeliverToRetail}
                disabled={submitting}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-indigo-500/30 font-bold rounded-xl text-xs transition-colors"
              >
                Đã Giao Đến Siêu Thị
              </button>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default TransportTrackingScreen;
