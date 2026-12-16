import type React from 'react';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Building2, PlusCircle, Sparkles } from 'lucide-react';
import { getCurrentUserSession } from '../../../auth/access-control';
import organizationService from '../../../services/organization';
import { useCreateBatchMutation } from '../hooks/use-batch';

const DEFAULT_SPECIES = 'Heo thịt';

function compactOrgCode(value?: string) {
  return (value || 'FARM')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 18);
}

function todayCode() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
}

function buildBatchId(orgCode?: string, species = DEFAULT_SPECIES) {
  const speciesCode = species.toLowerCase().includes('heo') ? 'HEO' : 'VATNUOI';
  const sequence = String(Math.floor(1 + Math.random() * 999)).padStart(3, '0');
  return `${speciesCode}-${compactOrgCode(orgCode)}-${todayCode()}-${sequence}`;
}

export const CreateBatchForm: React.FC = () => {
  const navigate = useNavigate();
  const session = getCurrentUserSession();
  const createBatchMutation = useCreateBatchMutation();

  const { data: currentOrganization, isLoading: isLoadingOrganization } = useQuery({
    queryKey: ['organization', 'me'],
    queryFn: organizationService.getCurrentOrganization,
    staleTime: 5 * 60 * 1000,
  });

  const organizationCode = currentOrganization?.code || session?.organizationCode || '';
  const organizationName = currentOrganization?.name || organizationCode || 'Tổ chức đang đăng nhập';
  const organizationAddress = currentOrganization?.address || '';
  const ownerLabel = organizationCode ? `${organizationCode} - ${organizationName}` : organizationName;

  const [batchId, setBatchId] = useState(() => buildBatchId(session?.organizationCode));
  const [species, setSpecies] = useState(DEFAULT_SPECIES);
  const [breed, setBreed] = useState('Duroc x Landrace x Yorkshire');
  const [headCount, setHeadCount] = useState('120 con');
  const [productionArea, setProductionArea] = useState('Khu nuôi heo thịt B');
  const [penCode, setPenCode] = useState('Dãy B - Ô B03, B04');
  const [feedProgram, setFeedProgram] = useState('Cám hỗn hợp CP 552, không sử dụng chất cấm');
  const [certificate, setCertificate] = useState('VietGAHP-2026-TPHCM-118');
  const [expectedShippingDate, setExpectedShippingDate] = useState('2026-09-14');
  const [healthNote, setHealthNote] = useState(
    'Đàn khỏe mạnh, không ghi nhận dấu hiệu bệnh bất thường tại thời điểm tạo lô.',
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!organizationCode) {
      setErrorMessage('Không xác định được tổ chức đang đăng nhập. Vui lòng đăng nhập lại bằng tài khoản trang trại.');
      return;
    }
    try {
      await createBatchMutation.mutateAsync({
        batchId,
        farmId: organizationCode,
        animalType: species,
        quantity: headCount,
        currentOwner: ownerLabel,
        createdAt: new Date().toISOString(),
        species,
        breed,
        headCount,
        productionArea,
        penCode,
        feedProgram,
        certificate,
        expectedShippingDate,
        initialHealthNote: healthNote,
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
    setBatchId(buildBatchId(organizationCode, species));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center text-sm text-[#6B7280] hover:text-[#111827] gap-2 transition-colors"
      >
        <ArrowLeft size={16} /> Quay lại
      </button>

      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#111827] flex items-center gap-2">Khởi Tạo Lô Vật Nuôi
            </h1>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-4 py-3 text-sm text-[#374151]">
            <div className="flex items-center gap-2 font-semibold text-[#111827]">
              <Building2 size={16} className="text-[#148A43]" />
              {isLoadingOrganization ? 'Đang tải tổ chức...' : ownerLabel}
            </div>
            {organizationAddress && (
              <p className="mt-1 max-w-md text-xs leading-5 text-[#6B7280]">{organizationAddress}</p>
            )}
          </div>
        </div>

        {errorMessage && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3 text-rose-600 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
            <div className="flex-1 font-medium">{errorMessage}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <section className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-3">
              <div>
                <label htmlFor="batchIdInput" className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-2">
                  Mã Lô (Batch ID)
                </label>
                <input
                  id="batchIdInput"
                  type="text"
                  value={batchId}
                  onChange={(e) => setBatchId(e.target.value.toUpperCase())}
                  required
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-[#148A43] font-bold focus:outline-none focus:border-[#1EB35A]"
                />
              </div>
              <button
                type="button"
                onClick={handleGenerateId}
                className="self-end h-11 px-4 bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#374151] text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <Sparkles size={16} /> Sinh Mã
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <label htmlFor="farmIdInput" className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-2">
                  Mã Trang Trại
                </label>
                <input
                  id="farmIdInput"
                  type="text"
                  value={organizationCode}
                  readOnly
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-[#1F2937] focus:outline-none cursor-not-allowed"
                />
              </div>

              <div>
                <label htmlFor="ownerInput" className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-2">
                  Chủ Sở Hữu Hiện Tại
                </label>
                <input
                  id="ownerInput"
                  type="text"
                  value={ownerLabel}
                  readOnly
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-[#1F2937] focus:outline-none cursor-not-allowed"
                />
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-[#111827]">Thông Tin Lô Vật Nuôi</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="speciesSelect" className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-2">
                  Loại Vật Nuôi
                </label>
                <select
                  id="speciesSelect"
                  value={species}
                  onChange={(e) => setSpecies(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-[#1F2937] focus:outline-none focus:border-[#1EB35A]"
                >
                  <option value="Heo thịt">Heo thịt</option>
                  <option value="Bò thịt">Bò thịt</option>
                  <option value="Gà thịt">Gà thịt</option>
                  <option value="Cừu thịt">Cừu thịt</option>
                </select>
              </div>

              <InputField id="breedInput" label="Giống/Dòng" value={breed} onChange={setBreed} />
              <InputField id="headCountInput" label="Số Lượng" value={headCount} onChange={setHeadCount} />
              <InputField
                id="shippingDateInput"
                label="Ngày Dự Kiến Xuất Chuồng"
                value={expectedShippingDate}
                onChange={setExpectedShippingDate}
                type="date"
              />
              <InputField id="areaInput" label="Khu Nuôi" value={productionArea} onChange={setProductionArea} />
              <InputField id="penInput" label="Ô Chuồng" value={penCode} onChange={setPenCode} />
              <InputField id="feedInput" label="Thức Ăn/Quy Trình Nuôi" value={feedProgram} onChange={setFeedProgram} />
              <InputField id="certificateInput" label="Chứng Nhận" value={certificate} onChange={setCertificate} />
            </div>

            <div className="grid grid-cols-1 gap-4">
              <TextAreaField
                id="healthNoteInput"
                label="Ghi Chú Ban Đầu"
                value={healthNote}
                onChange={setHealthNote}
              />
            </div>
          </section>

          <button
            type="submit"
            disabled={createBatchMutation.isPending || isLoadingOrganization}
            className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-bold rounded-xl shadow-lg shadow-emerald-500/20 hover:from-emerald-400 hover:to-teal-400 transition-all disabled:opacity-50"
          >
            {createBatchMutation.isPending ? 'Đang Ghi Nhận Vào Blockchain...' : 'Xác Nhận Tạo Lô Vật Nuôi'}
          </button>
        </form>
      </div>
    </div>
  );
};

interface InputFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}

function InputField({ id, label, value, onChange, type = 'text' }: InputFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-2">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-[#1F2937] focus:outline-none focus:border-[#1EB35A]"
      />
    </div>
  );
}

function TextAreaField({ id, label, value, onChange }: InputFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-[#374151] uppercase tracking-wider mb-2">
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        rows={3}
        className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-[#1F2937] focus:outline-none focus:border-[#1EB35A]"
      />
    </div>
  );
}

export default CreateBatchForm;
