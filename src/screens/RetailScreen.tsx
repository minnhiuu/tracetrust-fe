import { ShoppingBag, Store, Tag, QrCode, ExternalLink, Copy, Check } from 'lucide-react';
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
  const [copied, setCopied] = useState(false);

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

  const selectedBatch = batches.find((b) => b.batchId === selectedBatchId);
  const qrImageUrl = selectedBatchId
    ? `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(
        selectedBatchId,
      )}`
    : '';

  const handleCopyTraceUrl = () => {
    const traceUrl = `${window.location.origin}/trace/${selectedBatchId}`;
    navigator.clipboard.writeText(traceUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <ShoppingBag className="text-emerald-400" /> Quản Lý Quầy Bán Lẻ Siêu Thị (Retail Org)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Cập nhật trạng thái bày bán, sinh mã QR khách hàng và ghi nhận giao dịch tiêu dùng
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

        {/* 3. Sinh Mã QR Cho Khách Hàng Quét */}
        {selectedBatchId && (
          <div className="bg-slate-950 border border-emerald-500/30 p-6 rounded-2xl">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              {/* QR Image */}
              <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-md flex-shrink-0">
                <img
                  src={qrImageUrl}
                  alt={`QR ${selectedBatchId}`}
                  className="w-44 h-44 object-contain rounded-lg"
                />
              </div>

              {/* QR Info and Actions */}
              <div className="flex-1 space-y-3 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 rounded-full text-emerald-400 text-xs font-bold">
                  <QrCode size={14} /> Mã QR Khách Hàng Quét
                </div>
                <h3 className="text-lg font-bold text-white">
                  Tem Truy Xuất Nguồn Gốc Blockchain
                </h3>
                <p className="text-xs text-slate-400">
                  Mã lô: <span className="font-mono font-bold text-emerald-400">{selectedBatchId}</span>
                  {selectedBatch && ` • ${selectedBatch.animalType} (${selectedBatch.quantity})`}
                </p>
                <p className="text-xs text-slate-500">
                  Khách hàng quét mã này trên bao bì sản phẩm hoặc quầy kệ để kiểm tra toàn bộ dữ liệu trang trại, kiểm định thú y, vận chuyển lạnh và siêu thị.
                </p>

                <div className="pt-2 flex flex-wrap gap-2 justify-center sm:justify-start">
                  <a
                    href={`/trace/${selectedBatchId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-xl transition-all"
                  >
                    <ExternalLink size={14} /> Xem Trang Khách Hàng
                  </a>
                  <button
                    onClick={handleCopyTraceUrl}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs font-bold rounded-xl transition-all"
                  >
                    {copied ? (
                      <>
                        <Check size={14} className="text-emerald-400" /> Đã Sao Chép Link
                      </>
                    ) : (
                      <>
                        <Copy size={14} /> Sao Chép Link Tra Cứu
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default RetailScreen;
