import { Navigation, QrCode, Sparkles, Truck } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import TransportHandoverModal from '../components/transport/TransportHandoverModal';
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

  // Handover QR Modal State
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [handoverConfig, setHandoverConfig] = useState<{
    destinationType: 'SLAUGHTER' | 'RETAIL';
    senderName: string;
    destinationName: string;
  }>({
    destinationType: 'SLAUGHTER',
    senderName: 'Trại Chăn Nuôi (FarmOrg)',
    destinationName: 'Lò Mổ Chế Biến (SlaughterOrg)',
  });

  useEffect(() => {
    batchService.getAllBatches().then((data) => {
      setBatches(data);
      if (!selectedBatchId && data.length > 0) {
        setSelectedBatchId(data[0].batchId);
      }
    });
  }, [selectedBatchId]);

  const selectedBatch = batches.find((b) => b.batchId === selectedBatchId);

  const handleOpenHandoverQr = (destinationType: 'SLAUGHTER' | 'RETAIL') => {
    if (!selectedBatchId) return;
    if (destinationType === 'SLAUGHTER') {
      setHandoverConfig({
        destinationType: 'SLAUGHTER',
        senderName: selectedBatch?.farmId || 'Trại Chăn Nuôi (FarmOrg)',
        destinationName: 'Nhà Máy Giết Mổ (SlaughterOrg)',
      });
    } else {
      setHandoverConfig({
        destinationType: 'RETAIL',
        senderName: selectedBatch?.currentOwner || 'Tổng Kho Trung Tâm',
        destinationName: 'Hệ Thống Siêu Thị Bán Lẻ (RetailOrg)',
      });
    }
    setIsQrModalOpen(true);
  };

  const handleAcceptTransport = async () => {
    if (!selectedBatchId) return;
    setSubmitting(true);
    try {
      await batchService.acceptTransport({ batchId: selectedBatchId, transportInfo });
      alert('Đã nhận vận chuyển lô hàng tới Lò mổ!');
      navigate(`/batches/${selectedBatchId}`);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Lỗi vận chuyển.';
      alert(`Lỗi vận chuyển: ${msg}`);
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
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Lỗi giao hàng.';
      alert(`Lỗi giao hàng tới lò mổ: ${msg}`);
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
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Lỗi vận chuyển.';
      alert(`Lỗi vận chuyển tới siêu thị: ${msg}`);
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
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Lỗi giao hàng.';
      alert(`Lỗi giao hàng tới siêu thị: ${msg}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Truck className="text-purple-400" /> Theo Dõi & Điều Phối Vận Chuyển (Transport Org)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Cập nhật lộ trình xe lạnh, xuất mã QR bàn giao cho tài xế và giám sát trên Blockchain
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
            className="w-full px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-emerald-400 font-bold focus:outline-none focus:border-purple-500"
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
            <Navigation size={18} className="text-purple-400" /> Thông Tin Xe Lạnh & Giám Sát Nhiệt Độ
          </h2>
          <textarea
            rows={3}
            value={transportInfo}
            onChange={(e) => setTransportInfo(e.target.value)}
            className="w-full p-3 bg-slate-900 border border-slate-800 rounded-xl text-slate-200 text-sm focus:outline-none focus:border-purple-500"
          />
        </div>

        {/* Handover to Driver Action Card (NEW FEATURE) */}
        <div className="bg-gradient-to-r from-purple-950/40 via-slate-950 to-slate-950 border border-purple-500/30 p-6 rounded-3xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-purple-400 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles size={14} /> Nghiệp vụ bàn giao tài xế
              </span>
              <h2 className="text-lg font-bold text-white mt-1">Xuất Mã QR Bàn Giao Vận Chuyển</h2>
              <p className="text-xs text-slate-400 mt-1 max-w-lg">
                Sinh mã QR để tài xế dùng điện thoại quét nhận đơn trực tiếp. Trạng thái tiếp nhận sẽ được ký số và ghi nhận tức thì trên Blockchain.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={() => handleOpenHandoverQr('SLAUGHTER')}
                disabled={!selectedBatchId}
                className="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-purple-500/20 transition-all disabled:opacity-50"
              >
                <QrCode size={16} /> QR Chặng Lò Mổ
              </button>
              <button
                onClick={() => handleOpenHandoverQr('RETAIL')}
                disabled={!selectedBatchId}
                className="px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-teal-600 hover:from-indigo-500 hover:to-teal-500 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all disabled:opacity-50"
              >
                <QrCode size={16} /> QR Chặng Siêu Thị
              </button>
            </div>
          </div>
        </div>

        {/* Transport Actions Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-3">
            <h3 className="text-sm font-bold text-purple-300">Chặng 1: Nông Trại ➔ Lò Mổ</h3>
            <div className="space-y-2">
              <button
                onClick={handleAcceptTransport}
                disabled={submitting || !selectedBatchId}
                className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl text-xs transition-colors disabled:opacity-50"
              >
                Xác Nhận Nhận Hàng (Thủ Công)
              </button>
              <button
                onClick={handleDeliverToSlaughter}
                disabled={submitting || !selectedBatchId}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-purple-300 border border-purple-500/30 font-bold rounded-xl text-xs transition-colors disabled:opacity-50"
              >
                Xác Nhận Đã Giao Đến Lò Mổ
              </button>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-3">
            <h3 className="text-sm font-bold text-indigo-300">Chặng 2: Kho ➔ Siêu Thị Bán Lẻ</h3>
            <div className="space-y-2">
              <button
                onClick={handleTransportToRetail}
                disabled={submitting || !selectedBatchId}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs transition-colors disabled:opacity-50"
              >
                Xác Nhận Nhận Hàng Đi Siêu Thị
              </button>
              <button
                onClick={handleDeliverToRetail}
                disabled={submitting || !selectedBatchId}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-indigo-500/30 font-bold rounded-xl text-xs transition-colors disabled:opacity-50"
              >
                Xác Nhận Đã Giao Đến Siêu Thị
              </button>
            </div>
          </div>
        </div>

        {/* Handover Modal Component */}
        <TransportHandoverModal
          isOpen={isQrModalOpen}
          onClose={() => setIsQrModalOpen(false)}
          batchId={selectedBatchId}
          destinationType={handoverConfig.destinationType}
          senderName={handoverConfig.senderName}
          destinationName={handoverConfig.destinationName}
          transportInfo={transportInfo}
        />
      </div>
    </MainLayout>
  );
};

export default TransportTrackingScreen;

