import React, { useState } from 'react';
import { QrCode, X, Copy, Check, Sparkles, Truck, ShieldCheck, ArrowRight } from 'lucide-react';

interface TransportHandoverModalProps {
  isOpen: boolean;
  onClose: () => void;
  batchId: string;
  destinationType: 'SLAUGHTER' | 'RETAIL';
  senderName: string;
  destinationName: string;
  transportInfo: string;
}

export const TransportHandoverModal: React.FC<TransportHandoverModalProps> = ({
  isOpen,
  onClose,
  batchId,
  destinationType,
  senderName,
  destinationName,
  transportInfo,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handoverPayload = JSON.stringify({
    type: 'HANDOVER_TRANSPORT',
    action: 'ACCEPT_TRANSPORT',
    batchId: batchId,
    destinationType: destinationType,
    sender: senderName,
    destination: destinationName,
    transportInfo: transportInfo,
    timestamp: Date.now(),
  });

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(
    handoverPayload
  )}&margin=10`;

  const handleCopy = () => {
    navigator.clipboard.writeText(handoverPayload);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl relative">
        {/* Header */}
        <div className="p-6 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center justify-center">
              <QrCode size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-1.5">
                Mã QR Bàn Giao Vận Chuyển <Sparkles className="w-4 h-4 text-purple-400" />
              </h2>
              <p className="text-xs text-slate-400">Dành cho tài xế quét xác nhận tiếp nhận lô hàng</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 space-y-6">
          {/* QR Display Card */}
          <div className="flex flex-col items-center justify-center p-6 bg-slate-950 rounded-2xl border border-slate-800 relative group">
            <div className="p-3 bg-white rounded-2xl shadow-xl border-4 border-purple-500/30">
              <img
                src={qrImageUrl}
                alt="Transport Handover QR Code"
                className="w-56 h-56 object-contain rounded-lg"
              />
            </div>
            <div className="flex items-center gap-2 mt-4 text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              Đang phát sóng sẵn sàng cho Mobile App
            </div>
          </div>

          {/* Transport Route Details */}
          <div className="bg-slate-950/70 p-4 rounded-2xl border border-slate-800 space-y-3 text-xs">
            <div className="flex items-center justify-between text-slate-300">
              <span className="text-slate-400">Mã Lô Hàng:</span>
              <span className="font-bold text-purple-400 text-sm font-mono">{batchId}</span>
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span className="text-slate-400">Lộ Trình:</span>
              <div className="flex items-center gap-1.5 font-medium">
                <span className="text-slate-200">{senderName}</span>
                <ArrowRight size={12} className="text-purple-400" />
                <span className="text-purple-300 font-bold">{destinationName}</span>
              </div>
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span className="text-slate-400">Ghi Chú Xe Lạnh:</span>
              <span className="text-slate-300 truncate max-w-[240px]">{transportInfo}</span>
            </div>
            <div className="flex items-center justify-between text-slate-300 pt-2 border-t border-slate-800/80">
              <span className="text-slate-400">Xác thực:</span>
              <span className="text-emerald-400 flex items-center gap-1 font-medium">
                <ShieldCheck size={14} /> Smart Contract Hyperledger Fabric
              </span>
            </div>
          </div>

          {/* User Instructions */}
          <div className="p-3.5 bg-purple-500/5 border border-purple-500/20 rounded-xl flex items-start gap-3">
            <Truck className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-300 leading-relaxed">
              Tài xế mở ứng dụng <strong>TraceTrust Mobile Driver</strong>, bấm tab <strong>[Quét QR]</strong> ở giữa màn hình để quét mã này. Hệ thống sẽ tự động cập nhật trạng thái nhận hàng trên Blockchain.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-slate-800 bg-slate-950/50 flex items-center justify-between">
          <button
            onClick={handleCopy}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-all"
          >
            {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
            <span>{copied ? 'Đã sao chép' : 'Sao chép chuỗi mã'}</span>
          </button>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-600/20 transition-all"
          >
            Đóng cửa sổ
          </button>
        </div>
      </div>
    </div>
  );
};

export default TransportHandoverModal;
