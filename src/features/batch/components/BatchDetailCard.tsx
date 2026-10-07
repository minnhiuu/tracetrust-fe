import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useBatchDetail } from '../hooks/use-batch';
import {
  Boxes,
  Activity,
  History,
  QrCode,
  Scissors,
  ClipboardCheck,
  Truck,
  Warehouse,
  ShoppingBag,
  ShieldAlert,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export const BatchDetailCard: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: batch, isLoading, refetch } = useBatchDetail(id);

  if (isLoading) {
    return (
      <div className="text-center py-20 text-slate-400">
        Đang tải dữ liệu lô hàng từ sổ cái...
      </div>
    );
  }

  if (!batch) {
    return (
      <div className="text-center py-20 space-y-4">
        <p className="text-slate-400">
          Chưa tìm thấy hoặc đang đồng bộ thông tin lô thịt mã{' '}
          <span className="text-emerald-400 font-bold">{id}</span>
        </p>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Nếu lô vừa được khởi tạo, sổ cái Blockchain Hyperledger Fabric có thể mất từ 1-2 giây để hoàn tất đóng block và lan truyền đến tất cả các nút mạng.
        </p>
        <div className="flex items-center justify-center gap-4 pt-2">
          <button
            type="button"
            onClick={() => refetch()}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-xl transition-all shadow-lg shadow-emerald-500/20"
          >
            Thử tải lại dữ liệu
          </button>
          <Link
            to="/batches"
            className="text-xs text-slate-400 hover:text-white transition-colors"
          >
            Quay về danh sách
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center text-sm text-slate-400 hover:text-white gap-2 transition-colors"
      >
        <ArrowLeft size={16} /> Quay lại
      </button>

      {/* Hero Header */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center space-x-3">
            <span className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl">
              <Boxes size={24} />
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white">{batch.batchId}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
            <span className="flex items-center gap-1">
              <Calendar size={14} /> Tạo ngày: {new Date(batch.createdAt).toLocaleString('vi-VN')}
            </span>
            <span>•</span>
            <span className="font-mono text-emerald-400">MSP: {batch.currentOwnerMsp}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`px-4 py-2 text-sm font-bold rounded-xl border ${
              batch.status === 'RECALLED' || batch.status === 'SUSPENDED'
                ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                : batch.status === 'ON_SHELF' || batch.status === 'SOLD'
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
            }`}
          >
            {batch.status}
          </span>
          <Link
            to={`/trace/${batch.batchId}`}
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-all shadow-md shadow-emerald-500/20"
          >
            <QrCode size={16} /> QR Trace
          </Link>
          <Link
            to={`/history?batchId=${batch.batchId}`}
            className="bg-slate-800 hover:bg-slate-700 text-teal-400 px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors"
          >
            <History size={16} /> Blockchain Log
          </Link>
        </div>
      </div>

      {/* Workflow Stage Actions */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
          Thao Tác Theo Quy Trình (Stage Actions)
        </h3>
        <div className="flex flex-wrap gap-3">
          <Link
            to={`/inspection?batchId=${batch.batchId}`}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-blue-400 border border-blue-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
          >
            <ClipboardCheck size={16} /> Kiểm Định Thú Y
          </Link>
          <Link
            to={`/transport?batchId=${batch.batchId}`}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-purple-400 border border-purple-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
          >
            <Truck size={16} /> Vận Chuyển
          </Link>
          <Link
            to={`/slaughter?batchId=${batch.batchId}`}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-amber-400 border border-amber-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
          >
            <Scissors size={16} /> Giết Mổ & Đóng Gói
          </Link>
          <Link
            to={`/receive?batchId=${batch.batchId}`}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-cyan-400 border border-cyan-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
          >
            <Warehouse size={16} /> Nhập Kho
          </Link>
          <Link
            to={`/retail?batchId=${batch.batchId}`}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
          >
            <ShoppingBag size={16} /> Bán Lẻ
          </Link>
          <Link
            to={`/recall?batchId=${batch.batchId}`}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-rose-400 border border-rose-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
          >
            <ShieldAlert size={16} /> Cảnh Báo Thu Hồi
          </Link>
        </div>
      </div>

      {/* Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Farm & Basic Info */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <Activity className="text-emerald-400" /> Thông Tin Nông Trại & Sản Phẩm
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-400">Nông Trại (Farm ID):</span>
              <span className="font-semibold text-slate-200">{batch.farmId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Loại Vật Nuôi:</span>
              <span className="font-semibold text-slate-200">{batch.animalType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Khối Lượng Ban Đầu:</span>
              <span className="font-semibold text-slate-200">{batch.quantity}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Chủ Sở Hữu Hiện Tại:</span>
              <span className="font-semibold text-slate-200">{batch.currentOwner}</span>
            </div>
            <div className="pt-2 border-t border-slate-800/60">
              <span className="text-xs text-slate-400 block mb-1">
                Nhật Ký Chăn Nuôi (Health Record):
              </span>
              <p className="text-slate-200 bg-slate-900 p-3 rounded-xl text-xs">
                {batch.healthRecord || 'Chưa cập nhật nhật ký chăn nuôi.'}
              </p>
            </div>
          </div>
        </div>

        {/* Veterinary & Inspection Info */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <ClipboardCheck className="text-blue-400" /> Hồ Sơ Kiểm Định Thú Y
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Xác Nhận Sức Khỏe Lợn/Bò:</span>
              <span
                className={`font-bold px-2.5 py-0.5 rounded text-xs ${
                  batch.veterinaryResult === 'PASS'
                    ? 'bg-emerald-500/10 text-emerald-400'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {batch.veterinaryResult || 'CHƯA KIỂM ĐỊNH'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Kiểm Định Sau Giết Mổ:</span>
              <span
                className={`font-bold px-2.5 py-0.5 rounded text-xs ${
                  batch.inspectionResult === 'PASS'
                    ? 'bg-emerald-500/10 text-emerald-400'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {batch.inspectionResult || 'CHƯA KIỂM ĐỊNH'}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-800/60 space-y-2">
              <span className="text-xs text-slate-400 block">Thông Tin Vận Chuyển:</span>
              <p className="text-slate-200 bg-slate-900 p-3 rounded-xl text-xs">
                {batch.transportInfo || 'Chưa nhận vận chuyển.'}
              </p>
            </div>
          </div>
        </div>

        {/* Slaughter & Package Info */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <Scissors className="text-amber-400" /> Thông Tin Giết Mổ & Đóng Gói
          </h3>
          <div className="space-y-3 text-xs text-slate-300">
            <div>
              <span className="text-slate-400 block mb-1">Quy Trình Giết Mổ:</span>
              <p className="bg-slate-900 p-3 rounded-xl">
                {batch.slaughterInfo || 'Chưa giết mổ.'}
              </p>
            </div>
            <div>
              <span className="text-slate-400 block mb-1">
                Thông Tin Đóng Gói (Package Info):
              </span>
              <p className="bg-slate-900 p-3 rounded-xl">
                {batch.packageInfo || 'Chưa đóng gói.'}
              </p>
            </div>
          </div>
        </div>

        {/* Regulator & Recall Status */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <ShieldAlert className="text-rose-400" /> Trạng Thái Giám Sát Thu Hồi
          </h3>
          {batch.recallReason ? (
            <div className="bg-rose-500/10 border border-rose-500/30 p-4 rounded-xl space-y-2">
              <div className="flex items-center text-rose-400 font-bold gap-2 text-sm">
                <AlertTriangle size={18} /> Cảnh Báo Thu Hồi / Tạm Đình Chỉ
              </div>
              <p className="text-xs text-rose-300">{batch.recallReason}</p>
            </div>
          ) : (
            <div className="bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-xl flex items-center gap-3">
              <CheckCircle2 className="text-emerald-400" size={24} />
              <div>
                <p className="text-sm font-bold text-emerald-400">Lô Thịt An Toàn</p>
                <p className="text-xs text-emerald-300/80">
                  Không có vi phạm hay cảnh báo từ cơ quan giám sát.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BatchDetailCard;
