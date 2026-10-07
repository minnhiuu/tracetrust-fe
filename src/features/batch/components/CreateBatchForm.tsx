import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCreateBatchMutation } from '../hooks/use-batch';
import { PlusCircle, Sparkles, ArrowLeft, AlertCircle, Info } from 'lucide-react';

export const CreateBatchForm: React.FC = () => {
  const navigate = useNavigate();
  const createBatchMutation = useCreateBatchMutation();

  const [batchId, setBatchId] = useState(`BATCH-${Date.now().toString().slice(-6)}`);
  const [farmId, setFarmId] = useState('FARM-HA-NOI-01');
  const [animalType, setAnimalType] = useState('Pork (Thịt Heo)');
  const [quantity, setQuantity] = useState('500 kg');
  const [currentOwner, setCurrentOwner] = useState('FARM');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    try {
      await createBatchMutation.mutateAsync({
        batchId,
        farmId,
        animalType,
        quantity,
        currentOwner,
        createdAt: new Date().toISOString(),
      });
      navigate(`/batches/${batchId}`);
    } catch (err: any) {
      const serverMessage =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        '';

      if (err?.response?.status === 403 || serverMessage.includes('cannot perform this Fabric operation')) {
        setErrorMessage(
          'Tài khoản không đủ quyền thực hiện thao tác này. Vui lòng kiểm tra lại quyền hạn hoặc đăng nhập tài khoản Quản trị / Nông trại.'
        );
      } else {
        setErrorMessage(serverMessage || 'Tạo lô thất bại. Vui lòng kiểm tra lại kết nối và thử lại.');
      }
    }
  };

  const handleGenerateId = () => {
    setBatchId(`BATCH-${Math.floor(100000 + Math.random() * 900000)}`);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center text-sm text-slate-400 hover:text-white gap-2 transition-colors"
      >
        <ArrowLeft size={16} /> Quay lại
      </button>

      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <PlusCircle className="text-emerald-400" /> Khởi Tạo Lô Thịt Mới (Farm Org / Admin)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Ghi nhận lô vật nuôi ban đầu vào sổ cái Blockchain Hyperledger Fabric
          </p>
        </div>

        {/* Info Banner */}
        <div className="p-3.5 bg-blue-500/10 border border-blue-500/20 rounded-xl flex items-start gap-2.5 text-blue-300 text-xs leading-relaxed">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-400" />
          <span>
            <strong>Phân quyền hệ thống:</strong> Hỗ trợ tài khoản <strong>Nông trại (Farm Org)</strong> hoặc <strong>Quản Trị Viên (Admin full quyền)</strong> khởi tạo lô vật nuôi trực tiếp lên sổ cái Blockchain.
          </span>
        </div>

        {/* Error Notification */}
        {errorMessage && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-start gap-3 text-rose-400 text-sm animate-shake">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-400" />
            <div className="flex-1 font-medium">{errorMessage}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="batchIdInput" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Mã Lô (Batch ID)
            </label>
            <div className="flex gap-2">
              <input
                id="batchIdInput"
                type="text"
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                required
                className="flex-1 px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-emerald-400 font-bold focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={handleGenerateId}
                className="px-3 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl flex items-center gap-1 transition-colors"
              >
                <Sparkles size={14} /> Sinh Mã
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="farmIdInput" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Mã Nông Trại (Farm ID)
            </label>
            <input
              id="farmIdInput"
              type="text"
              value={farmId}
              onChange={(e) => setFarmId(e.target.value)}
              required
              className="w-full px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="animalTypeSelect" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Loại Vật Nuôi
              </label>
              <select
                id="animalTypeSelect"
                value={animalType}
                onChange={(e) => setAnimalType(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-emerald-500"
              >
                <option value="Pork (Thịt Heo)">Pork (Thịt Heo)</option>
                <option value="Beef (Thịt Bò)">Beef (Thịt Bò)</option>
                <option value="Poultry (Thịt Gà)">Poultry (Thịt Gà)</option>
                <option value="Lamb (Thịt Cừu)">Lamb (Thịt Cừu)</option>
              </select>
            </div>

            <div>
              <label htmlFor="quantityInput" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Sản Lượng / Khối Lượng
              </label>
              <input
                id="quantityInput"
                type="text"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
                placeholder="VD: 500 kg"
                className="w-full px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ownerInput" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Chủ Sở Hữu Hiện Tại
            </label>
            <input
              id="ownerInput"
              type="text"
              value={currentOwner}
              onChange={(e) => setCurrentOwner(e.target.value)}
              required
              className="w-full px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={createBatchMutation.isPending}
            className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-bold rounded-xl shadow-lg shadow-emerald-500/20 hover:from-emerald-400 hover:to-teal-400 transition-all disabled:opacity-50"
          >
            {createBatchMutation.isPending ? 'Đang Ghi Nhận Vào Blockchain...' : 'Xác Nhận Tạo Lô Hàng'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateBatchForm;
