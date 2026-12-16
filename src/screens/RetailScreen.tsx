import { Check, CheckCircle2, Copy, ExternalLink, QrCode, Store, Tag } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import { notify } from '../components/ui/NotificationHost';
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
  const retailReadyBatches = batches.filter((batch) =>
    ['RECEIVED_BY_RETAIL', 'ON_SHELF'].includes(batch.status),
  );
  const selectedBatch = batches.find((batch) => batch.batchId === selectedBatchId);

  useEffect(() => {
    batchService.getAllBatches().then((data) => {
      const preferredBatches = data.filter((batch) =>
        ['RECEIVED_BY_RETAIL', 'ON_SHELF'].includes(batch.status),
      );
      setBatches(data);
      if (selectedBatchId && preferredBatches.some((batch) => batch.batchId === selectedBatchId)) {
        return;
      }
      setSelectedBatchId(preferredBatches[0]?.batchId || '');
    });
  }, [selectedBatchId]);

  const handlePutOnShelf = async () => {
    if (!selectedBatchId) return;
    if (selectedBatch?.status !== 'RECEIVED_BY_RETAIL') {
      notify('Lô cần được nhập kho bán lẻ trước khi niêm yết lên kệ.');
      return;
    }
    setSubmitting(true);
    try {
      await batchService.putOnShelf(selectedBatchId);
      notify('Đã niêm yết lô thịt lên kệ bán siêu thị! (Status: ON_SHELF)');
      navigate(`/batches/${selectedBatchId}`);
    } catch {
      notify('Lỗi khi niêm yết.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSellProduct = async () => {
    if (!selectedBatchId) return;
    if (selectedBatch?.status !== 'ON_SHELF') {
      notify('Lô cần được niêm yết lên kệ trước khi bán cho khách hàng.');
      return;
    }
    setSubmitting(true);
    try {
      await batchService.sellProduct(selectedBatchId);
      notify('Xác nhận đã bán cho người tiêu dùng! (Status: SOLD)');
      navigate(`/batches/${selectedBatchId}`);
    } catch {
      notify('Lỗi ghi nhận bán hàng.');
    } finally {
      setSubmitting(false);
    }
  };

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

  const selectedSummary = selectedBatch ? formatRetailPackageSummary(selectedBatch) : null;
  const isReceived = selectedBatch?.status === 'RECEIVED_BY_RETAIL';
  const isOnShelf = selectedBatch?.status === 'ON_SHELF';

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Quản Lý Quầy Bán Lẻ Siêu Thị</h1>
          <p className="text-xs text-[#6B7280] mt-1">
            Đưa lô thịt đã nhập kho lên kệ bày bán, phát hành tem QR cho khách hàng và chốt bán khi hết lô.
          </p>
        </div>

        {/* Batch Selector */}
        <div className="bg-white border border-[#E5E7EB] p-5 rounded-xl space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
              Chọn Lô Thịt Tại Siêu Thị
            </label>
            {selectedBatch && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  isOnShelf
                    ? 'bg-[#E8F8EE] text-[#148A43]'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                {isOnShelf ? 'Đang bày bán trên kệ' : 'Đã nhập kho · Chờ lên kệ'}
              </span>
            )}
          </div>
          <select
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-[#148A43] font-bold text-sm"
          >
            {retailReadyBatches.map((b) => {
              const s = formatRetailPackageSummary(b);
              return (
                <option key={b.batchId} value={b.batchId}>
                  {b.batchId} · {s.productLabel} ({s.quantityLabel})
                </option>
              );
            })}
          </select>
          {selectedSummary?.breakdown && (
            <div className="rounded-lg bg-[#F0FDF4]/70 border border-[#BBF7D0] px-3.5 py-2.5 text-xs text-slate-700">
              <strong className="text-[#14532D]">Quy cách khay thịt:</strong> {selectedSummary.breakdown}
            </div>
          )}
          {retailReadyBatches.length === 0 && (
            <p className="text-xs text-[#6B7280]">
              Không có lô nào đang chờ lên kệ hoặc đang bày bán. Vui lòng nhập kho lô mới tại mục Nhập kho.
            </p>
          )}
        </div>

        {/* 2-Step Action Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div
            className={`bg-white border p-5 rounded-xl flex flex-col justify-between space-y-4 transition ${
              isReceived
                ? 'border-[#1EB35A] ring-1 ring-[#1EB35A]/20'
                : 'border-[#E5E7EB] bg-slate-50/60'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="p-2.5 bg-[#E8F8EE] text-[#148A43] rounded-xl">
                  <Store size={20} />
                </div>
                {isOnShelf && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#148A43]">
                    <CheckCircle2 size={14} /> Đã hoàn tất
                  </span>
                )}
              </div>
              <div>
                <h3 className="font-bold text-[#111827] text-base">Bước 1: Đưa Lên Kệ Bày Bán</h3>
                <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">
                  Kích hoạt trạng thái bày bán tại tủ mát siêu thị và mở công khai tem QR truy xuất cho khách hàng quét.
                </p>
              </div>
            </div>
            <button
              onClick={handlePutOnShelf}
              disabled={submitting || !isReceived}
              className="w-full py-2.5 bg-[#1EB35A] hover:bg-[#16A34A] text-white font-bold rounded-xl text-xs transition disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {isOnShelf ? 'Đã Niêm Yết Trên Kệ' : 'Đưa Lên Kệ Bày Bán'}
            </button>
          </div>

          <div
            className={`bg-white border p-5 rounded-xl flex flex-col justify-between space-y-4 transition ${
              isOnShelf
                ? 'border-[#1EB35A] ring-1 ring-[#1EB35A]/20'
                : 'border-[#E5E7EB] opacity-75'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl">
                  <Tag size={20} />
                </div>
                {isReceived && (
                  <span className="text-[11px] font-medium text-slate-500">Chờ xong Bước 1</span>
                )}
              </div>
              <div>
                <h3 className="font-bold text-[#111827] text-base">Bước 2: Chốt Bán Hết Lô Hàng</h3>
                <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">
                  Ghi nhận lô thịt đã bán hết cho người tiêu dùng và đóng vòng đời truy xuất trên Hyperledger Fabric.
                </p>
              </div>
            </div>
            <button
              onClick={handleSellProduct}
              disabled={submitting || !isOnShelf}
              className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs transition disabled:opacity-45 disabled:cursor-not-allowed"
            >
              Xác Nhận Đã Bán Hết
            </button>
          </div>
        </div>

        {/* 3. Sinh Mã QR Cho Khách Hàng Quét */}
        {selectedBatchId && (
          <div className="bg-white border border-[#BBF7D0] p-6 rounded-xl">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-sm flex-shrink-0">
                <img
                  src={qrImageUrl}
                  alt={`QR ${selectedBatchId}`}
                  className="w-40 h-40 object-contain rounded-lg"
                />
              </div>

              <div className="flex-1 space-y-2.5 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#F0FDF4] border border-[#BBF7D0] rounded-full text-[#148A43] text-xs font-bold">
                  <QrCode size={14} /> Tem QR Tại Quầy Siêu Thị
                </div>
                <h3 className="text-lg font-bold text-[#111827]">
                  Tem Truy Xuất Nguồn Gốc Blockchain
                </h3>
                <p className="text-xs text-[#6B7280]">
                  Mã lô: <span className="font-mono font-bold text-[#148A43]">{selectedBatchId}</span>
                  {selectedSummary && ` · ${selectedSummary.productLabel} (${selectedSummary.quantityLabel})`}
                </p>
                <p className="text-xs text-[#6B7280]">
                  Khách hàng quét mã QR trên khay thịt hoặc quầy kệ để xem lịch sử Trang trại → Thú y → Lò mổ → Vận chuyển lạnh → Siêu thị và kiểm tra độ tươi bằng AI.
                </p>

                <div className="pt-1 flex flex-wrap gap-2 justify-center sm:justify-start">
                  <a
                    href={`/trace/${selectedBatchId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1EB35A] hover:bg-[#16A34A] text-white text-xs font-bold rounded-xl transition"
                  >
                    <ExternalLink size={14} /> Xem Trang Khách Hàng
                  </a>
                  <button
                    onClick={handleCopyTraceUrl}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#F8FAFC] hover:bg-[#F3F4F6] text-[#374151] border border-[#D1D5DB] text-xs font-bold rounded-xl transition"
                  >
                    {copied ? (
                      <>
                        <Check size={14} className="text-[#148A43]" /> Đã Sao Chép Link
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

function formatRetailPackageSummary(batch: MeatBatch) {
  if (!batch.packageInfo) {
    return {
      productLabel: batch.animalType,
      quantityLabel: batch.quantity || '—',
      breakdown: '',
    };
  }
  const parts = batch.packageInfo.split('|').map((p) => p.trim());
  const breakdown = parts[0] || '';
  const cuts = breakdown
    ? breakdown
        .split(';')
        .map((seg) => seg.replace(/\([^)]*\)/g, '').trim())
        .filter(Boolean)
        .join(', ')
    : batch.animalType;
  const totalPart = parts.find((p) => p.toLowerCase().startsWith('tổng:'));
  const quantityLabel = totalPart
    ? totalPart.replace(/^tổng:\s*/i, '').trim()
    : batch.quantity || '—';
  return {
    productLabel: cuts || batch.animalType,
    quantityLabel,
    breakdown,
  };
}

export default RetailScreen;
