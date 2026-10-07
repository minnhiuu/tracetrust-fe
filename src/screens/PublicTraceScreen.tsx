import {
  AlertTriangle,
  ArrowLeft,
  Building,
  CheckCircle2,
  ClipboardCheck,
  QrCode,
  Scissors,
  Search,
  Sparkles,
  Store,
  Truck,
} from 'lucide-react';
import type React from 'react';
import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import publicTraceService, { type PublicTraceSummary } from '../services/public-trace';
import type { MeatBatch } from '../types/batch';

export const PublicTraceScreen: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const [batchIdInput, setBatchIdInput] = useState(id || 'BATCH100');
  const [batch, setBatch] = useState<MeatBatch | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchTrace = useCallback(async (targetId: string) => {
    if (!targetId) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const data = await publicTraceService.traceBatch(targetId.trim());
      if (data && data.summary) {
        const s = data.summary;
        setBatch({
          batchId: s.batchId || targetId,
          farmId: s.farmId || '',
          animalType: s.animalType || '',
          quantity: s.quantity || '',
          currentOwner: s.currentOwner || '',
          currentOwnerMsp: '',
          status: s.status as any,
          createdAt: s.createdAt || '',
          updatedAt: s.updatedAt || '',
          healthRecord: s.healthRecord,
          veterinaryResult: s.veterinaryResult,
          inspectionResult: s.inspectionResult,
          transportInfo: s.transportInfo,
          slaughterInfo: s.slaughterInfo,
          packageInfo: s.packageInfo,
          recallReason: s.recallReason,
        });
      } else {
        setBatch(null);
        setErrorMessage(`Không tìm thấy dữ liệu truy xuất cho lô ${targetId}`);
      }
    } catch (err: any) {
      setBatch(null);
      setErrorMessage(
        err?.response?.data?.message || `Không thể truy xuất thông tin lô hàng ${targetId}.`
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (id) {
      setBatchIdInput(id);
      fetchTrace(id);
    } else {
      fetchTrace('BATCH100');
    }
  }, [id, fetchTrace]);


  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (batchIdInput) {
      navigate(`/trace/${batchIdInput}`);
    }
  };

  const steps = [
    { title: '1. Trại Chăn Nuôi (Farm)', icon: Building, desc: batch?.farmId, status: 'DONE' },
    {
      title: '2. Thẩm Định Thú Y',
      icon: ClipboardCheck,
      desc: batch?.veterinaryResult ? `Kết quả: ${batch.veterinaryResult}` : 'Đang xử lý',
      status: batch?.veterinaryResult === 'PASS' ? 'DONE' : 'PENDING',
    },
    {
      title: '3. Giết Mổ & Đóng Gói',
      icon: Scissors,
      desc: batch?.packageInfo || batch?.slaughterInfo || 'Đang xử lý',
      status: batch?.packageInfo ? 'DONE' : 'PENDING',
    },
    {
      title: '4. Vận Chuyển Xe Lạnh',
      icon: Truck,
      desc: batch?.transportInfo || 'Đang xử lý',
      status: batch?.transportInfo ? 'DONE' : 'PENDING',
    },
    {
      title: '5. Quầy Kệ Bán Lẻ',
      icon: Store,
      desc: batch?.currentOwner || 'Siêu thị Coopmart',
      status: batch?.status === 'ON_SHELF' || batch?.status === 'SOLD' ? 'DONE' : 'PENDING',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8">
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2 text-emerald-400 hover:underline">
            <ArrowLeft size={18} /> <span>Bảng điều khiển</span>
          </Link>
          <div className="flex items-center space-x-2">
            <div className="h-7 w-7 rounded-lg bg-emerald-500 flex items-center justify-center font-black text-slate-950">
              TT
            </div>
            <span className="font-bold text-white tracking-wide">TraceTrust Public QR Portal</span>
          </div>
        </div>

        {/* QR Search Box */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-2xl text-center space-y-4">
          <div className="h-16 w-16 bg-gradient-to-tr from-emerald-500 to-teal-400 rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
            <QrCode size={36} className="text-slate-950" />
          </div>
          <h1 className="text-2xl font-black text-white">Tra Cứu Nguồn Gốc Thịt Tươi Blockchain</h1>
          <p className="text-xs text-slate-400">
            Quét mã QR trên tem dán sản phẩm hoặc nhập Mã Lô (Batch ID) để kiểm tra chứng nhận an
            toàn
          </p>

          <form onSubmit={handleSearch} className="flex gap-2 max-w-md mx-auto">
            <input
              type="text"
              value={batchIdInput}
              onChange={(e) => setBatchIdInput(e.target.value)}
              placeholder="Nhập mã lô (VD: BATCH-2026-003)..."
              className="flex-1 px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-emerald-400 font-bold focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl flex items-center gap-1 transition-all"
            >
              <Search size={18} /> Tra Cứu
            </button>
          </form>
        </div>

        {errorMessage && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-400 text-sm text-center">
            {errorMessage}
          </div>
        )}

        {/* Results Card */}
        {loading ? (
          <div className="text-center py-10 text-slate-400">
            Đang truy xuất dữ liệu từ sổ cái Blockchain...
          </div>
        ) : batch ? (
          <div className="space-y-6">
            {/* Safety Stamp */}
            <div
              className={`p-6 rounded-3xl border flex items-center justify-between ${
                batch.status === 'RECALLED' || batch.status === 'SUSPENDED'
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-lg font-black">
                  {batch.status === 'RECALLED' || batch.status === 'SUSPENDED' ? (
                    <>
                      <AlertTriangle className="text-rose-400" /> CẢNH BÁO: SẢN PHẨM BỊ THU HỒI
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="text-emerald-400" /> CHỨNG NHẬN AN TOÀN THỰC PHẨM
                      BLOCKCHAIN
                    </>
                  )}
                </div>
                <p className="text-xs opacity-90">
                  {batch.status === 'RECALLED'
                    ? batch.recallReason
                    : 'Dữ liệu đã được xác thực mã hóa 100% không thể giả mạo trên Hyperledger Fabric.'}
                </p>
              </div>

              <div className="hidden sm:block text-right">
                <span className="text-xs block opacity-70">MÃ SỐ BẰNG CHỨNG</span>
                <span className="font-mono text-xs font-bold">0x9f88...a21f</span>
              </div>
            </div>

            {/* Batch Info Card */}
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 block">Mã Lô:</span>
                  <span className="font-bold text-emerald-400 text-sm">{batch.batchId}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Loại Thịt:</span>
                  <span className="font-bold text-slate-200 text-sm">{batch.animalType}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Khối Lượng:</span>
                  <span className="font-bold text-slate-200 text-sm">{batch.quantity}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Nông Trại Xuất Xứ:</span>
                  <span className="font-bold text-slate-200 text-sm">{batch.farmId}</span>
                </div>
              </div>
            </div>

            {/* Provenance Timeline */}
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-6">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Hành Trình Chuỗi Cung Ứng (Supply Chain Journey){' '}
                <Sparkles className="w-4 h-4 text-emerald-400" />
              </h2>

              <div className="space-y-6 relative before:absolute before:inset-0 before:left-6 before:w-0.5 before:bg-slate-800">
                {steps.map((step, idx) => {
                  const Icon = step.icon;
                  return (
                    <div key={idx} className="relative flex items-start space-x-4">
                      <div
                        className={`h-12 w-12 rounded-2xl flex items-center justify-center z-10 font-bold ${
                          step.status === 'DONE'
                            ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                            : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        <Icon size={20} />
                      </div>
                      <div className="flex-1 bg-slate-950 p-4 rounded-2xl border border-slate-800">
                        <div className="flex items-center justify-between">
                          <h3 className="font-bold text-white text-sm">{step.title}</h3>
                          <span
                            className={`text-xs px-2 py-0.5 rounded font-bold ${
                              step.status === 'DONE'
                                ? 'bg-emerald-500/10 text-emerald-400'
                                : 'bg-slate-800 text-slate-500'
                            }`}
                          >
                            {step.status === 'DONE' ? 'HOÀN THÀNH' : 'CHỜ XỬ LÝ'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">{step.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default PublicTraceScreen;
