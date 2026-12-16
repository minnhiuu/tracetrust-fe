import { AlertTriangle, ArrowRight, CheckCircle2, PackageCheck, Plus, Scissors, Send, Trash2 } from 'lucide-react';
import type React from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import { notify } from '../components/ui/NotificationHost';
import batchService from '../services/batch';
import type { InspectionRequest, MeatBatch, OrganizationOption } from '../types/batch';

const SLAUGHTER_READY_STATUS = 'RECEIVED_AT_SLAUGHTER';
const INSPECT_REQUEST_STATUS = 'SLAUGHTERED';
const PACKAGE_READY_STATUS = 'INSPECTION_PASSED';
const WHOLESALE_READY_STATUS = 'PACKAGED';

const ACTIONABLE_STATUSES = [
  SLAUGHTER_READY_STATUS,
  INSPECT_REQUEST_STATUS,
  PACKAGE_READY_STATUS,
  WHOLESALE_READY_STATUS,
];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function addDaysIso(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export const SlaughterRecordScreen: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const batchIdParam = searchParams.get('batchId') || '';

  const [batches, setBatches] = useState<MeatBatch[]>([]);
  const [veterinaryOrgs, setVeterinaryOrgs] = useState<OrganizationOption[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState(batchIdParam);
  const [selectedVetOrgId, setSelectedVetOrgId] = useState('');
  const [currentRequest, setCurrentRequest] = useState<InspectionRequest | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Step 1: Structured slaughter metrics
  const [headCount, setHeadCount] = useState('');
  const [liveWeightKg, setLiveWeightKg] = useState('');
  const [carcassWeightKg, setCarcassWeightKg] = useState('');
  const [slaughterTemp, setSlaughterTemp] = useState('');
  const [slaughterLine, setSlaughterLine] = useState('');

  // Step 2: Vet inspection request note
  const [vetNote, setVetNote] = useState('');

  // Step 3: Multi-cut packaging table rows
  const [packageRows, setPackageRows] = useState<
    Array<{ id: string; cutType: string; packagingType: string; unitWeightKg: string; packageCount: string }>
  >([
    {
      id: 'row-1',
      cutType: '',
      packagingType: 'Khay màng MAP vô trùng',
      unitWeightKg: '',
      packageCount: '',
    },
  ]);
  const [lotCode, setLotCode] = useState('');
  const [packageDate, setPackageDate] = useState(todayIso);
  const [expiryDate, setExpiryDate] = useState(() => addDaysIso(7));
  const [storageCondition, setStorageCondition] = useState('Bảo quản lạnh 0°C – 4°C');
  const [storageOptions, setStorageOptions] = useState<string[]>([
    'Bảo quản lạnh 0°C – 4°C',
    'Bảo quản mát 2°C – 4°C',
    'Cấp đông sâu -18°C',
  ]);
  const [addingStorage, setAddingStorage] = useState(false);
  const [customStorage, setCustomStorage] = useState('');

  const selectableBatches = useMemo(
    () => batches.filter((batch) => ACTIONABLE_STATUSES.includes(batch.status)),
    [batches],
  );
  const selectedBatch = batches.find((batch) => batch.batchId === selectedBatchId);

  const loadInitialData = useCallback(async () => {
    const [allBatches, vetList] = await Promise.all([
      batchService.getAllBatches().catch(() => []),
      batchService.getVeterinaryOrganizations().catch(() => []),
    ]);
    setBatches(allBatches);
    setVeterinaryOrgs(vetList);
    setSelectedVetOrgId((current) =>
      vetList.some((org) => org.id === current) ? current : '',
    );

    const preferred = allBatches.filter((batch) => ACTIONABLE_STATUSES.includes(batch.status));
    if (selectedBatchId && preferred.some((b) => b.batchId === selectedBatchId)) {
      return;
    }
    setSelectedBatchId(preferred[0]?.batchId || '');
  }, [selectedBatchId, selectedVetOrgId]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    if (!selectedBatchId) {
      setCurrentRequest(null);
      return;
    }
    setLotCode(`LOT-${selectedBatchId.slice(-8)}`);
    batchService
      .getInspectionRequest(selectedBatchId)
      .then((req) => setCurrentRequest(req))
      .catch(() => setCurrentRequest(null));

    batchService
      .getBatchDetailFields(selectedBatchId)
      .then((detail) => {
        if (!detail) return;
        if (detail.slaughterHeadCount) setHeadCount(detail.slaughterHeadCount);
        if (detail.liveWeightKg) setLiveWeightKg(detail.liveWeightKg);
        if (detail.carcassWeightKg) setCarcassWeightKg(detail.carcassWeightKg);
        if (detail.slaughterTemp) setSlaughterTemp(detail.slaughterTemp);
        if (detail.slaughterLine) setSlaughterLine(detail.slaughterLine);
        if (detail.lotCode) setLotCode(detail.lotCode);
        if (detail.packageDate) setPackageDate(detail.packageDate);
        if (detail.expiryDate) setExpiryDate(detail.expiryDate);
        if (detail.storageCondition) setStorageCondition(detail.storageCondition);
        if (detail.packagingType || detail.packageCount || detail.unitWeightKg) {
          setPackageRows([
            {
              id: 'row-loaded',
              cutType: detail.packagingType || '',
              packagingType: 'Khay màng MAP vô trùng',
              unitWeightKg: detail.unitWeightKg || '',
              packageCount: detail.packageCount || '',
            },
          ]);
        }
      })
      .catch(() => {});
  }, [selectedBatchId]);

  const liveNum = Number(liveWeightKg) || 0;
  const carcassNum = Number(carcassWeightKg) || 0;
  const yieldPercent = liveNum > 0 ? Math.round((carcassNum / liveNum) * 1000) / 10 : 0;
  const yieldAbnormal = liveNum > 0 && (yieldPercent > 88 || yieldPercent < 40);

  const totalPackagedKg = packageRows.reduce(
    (sum, r) => sum + (Number(r.unitWeightKg) || 0) * (Number(r.packageCount) || 0),
    0,
  );
  const totalTrayCount = packageRows.reduce((sum, r) => sum + (Number(r.packageCount) || 0), 0);
  const weightMismatch = carcassNum > 0 && totalPackagedKg > carcassNum * 1.02;

  const addPackageRow = () => {
    setPackageRows((prev) => [
      ...prev,
      {
        id: `row-${Date.now()}-${prev.length + 1}`,
        cutType: '',
        packagingType: 'Khay màng MAP vô trùng',
        unitWeightKg: '',
        packageCount: '',
      },
    ]);
  };

  const updatePackageRow = (
    id: string,
    field: 'cutType' | 'packagingType' | 'unitWeightKg' | 'packageCount',
    value: string,
  ) => {
    setPackageRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const removePackageRow = (id: string) => {
    setPackageRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  };

  const currentStep = (() => {
    if (!selectedBatch) return 1;
    if (selectedBatch.status === SLAUGHTER_READY_STATUS) return 1;
    if (selectedBatch.status === INSPECT_REQUEST_STATUS) return 2;
    if (selectedBatch.status === PACKAGE_READY_STATUS) return 3;
    if (selectedBatch.status === WHOLESALE_READY_STATUS) return 4;
    return 1;
  })();

  const [activeTab, setActiveTab] = useState<number>(1);
  useEffect(() => {
    setActiveTab(currentStep);
  }, [currentStep, selectedBatchId]);

  const handleRecordSlaughter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchId || selectedBatch?.status !== SLAUGHTER_READY_STATUS) {
      notify('Lô phải ở trạng thái Nhập Kho Lò Mổ trước khi ghi nhận giết mổ.');
      return;
    }
    const slaughterInfo = `${slaughterLine} | Số con: ${headCount} | Hơi: ${liveWeightKg} kg → Thành phẩm: ${carcassWeightKg} kg (Thu hồi ${yieldPercent}%) | Nhiệt độ phòng: ${slaughterTemp}`;
    setSubmitting(true);
    try {
      await batchService.recordSlaughter({
        batchId: selectedBatchId,
        slaughterInfo,
        slaughterHeadCount: headCount,
        liveWeightKg,
        carcassWeightKg,
        slaughterTemp,
        slaughterLine,
      });
      notify('Đã ghi nhận số liệu giết mổ lên Blockchain!');
      await loadInitialData();
    } catch (error) {
      notify(getApiErrorMessage(error, 'Lỗi khi ghi nhận giết mổ.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestMeatInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchId || selectedBatch?.status !== INSPECT_REQUEST_STATUS) {
      notify('Lô phải hoàn tất giết mổ trước khi gửi kiểm định thịt.');
      return;
    }
    const vetOrg = veterinaryOrgs.find((org) => org.id === selectedVetOrgId);
    if (!vetOrg) {
      notify('Vui lòng chọn cơ quan thú y tiếp nhận trước khi gửi.');
      return;
    }
    setSubmitting(true);
    try {
      const req = await batchService.requestInspection({
        batchId: selectedBatchId,
        type: 'MEAT_INSPECTION',
        veterinaryOrganizationId: vetOrg.id,
        veterinaryMspId: vetOrg.fabricMspId,
        note: vetNote,
      });
      setCurrentRequest(req);
      notify(`Đã gửi yêu cầu kiểm định tới ${vetOrg.name}.`);
    } catch (error) {
      notify(getApiErrorMessage(error, 'Lỗi gửi yêu cầu kiểm định.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePackageMeat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchId || selectedBatch?.status !== PACKAGE_READY_STATUS) {
      notify('Lô cần đạt kiểm định thịt PASS trước khi đóng gói.');
      return;
    }
    const validRows = packageRows.filter(
      (r) => r.cutType.trim() && (Number(r.unitWeightKg) || 0) > 0 && (Number(r.packageCount) || 0) > 0,
    );
    if (validRows.length === 0) {
      notify('Vui lòng nhập ít nhất 1 loại thịt đóng gói hợp lệ.');
      return;
    }
    const breakdown = validRows
      .map((r) => {
        const rowKg = Math.round((Number(r.unitWeightKg) || 0) * (Number(r.packageCount) || 0) * 100) / 100;
        return `${r.cutType.trim()} (${r.packagingType}, ${r.unitWeightKg}kg × ${r.packageCount} khay = ${rowKg}kg)`;
      })
      .join('; ');
    const packageInfo = `${breakdown} | Tổng: ${Math.round(totalPackagedKg * 100) / 100} kg (${totalTrayCount} khay) | Mã lô: ${lotCode} | NSX: ${packageDate} · HSD: ${expiryDate} | ${storageCondition}`;
    setSubmitting(true);
    try {
      await batchService.packageMeat({
        batchId: selectedBatchId,
        packageInfo,
        lotCode,
        packageDate,
        expiryDate,
        storageCondition,
        packageCount: String(totalTrayCount),
        unitWeightKg: String(Math.round(totalPackagedKg * 100) / 100),
        packagingType: validRows.map((r) => r.cutType.trim()).join(', '),
      });
      notify('Đã ghi nhận đóng gói theo từng loại thịt & cấp tem QR!');
      await loadInitialData();
    } catch (error) {
      notify(getApiErrorMessage(error, 'Lỗi đóng gói.'));
    } finally {
      setSubmitting(false);
    }
  };

  const stepLabels = [
    { num: 1, title: 'Giết mổ & sản lượng' },
    { num: 2, title: 'Gửi kiểm định thú y' },
    { num: 3, title: 'Đóng gói & hạn dùng' },
    { num: 4, title: 'Hợp đồng & Giao hàng' },
  ];

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold text-[#111827]">
          Quy Trình Giết Mổ & Đóng Gói
        </h1>

        {/* Batch Selector */}
        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm">
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Chọn lô thịt thuộc lò mổ
          </label>
          <select
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-[#148A43] font-bold focus:outline-none focus:border-[#1EB35A]"
          >
            {selectableBatches.length === 0 ? (
              <option value="">Không có lô nào đang xử lý tại lò mổ</option>
            ) : (
              selectableBatches.map((b) => (
                <option key={b.batchId} value={b.batchId}>
                  {b.batchId} — {b.animalType} ({b.status})
                </option>
              ))
            )}
          </select>
        </div>

        {/* Interactive 4-Tab Stepper */}
        {selectedBatch && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {stepLabels.map((s) => {
              const done = currentStep > s.num;
              const isSelected = activeTab === s.num;
              const isCurrent = currentStep === s.num;
              return (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => setActiveTab(s.num)}
                  className={`rounded-xl border px-3.5 py-2.5 text-xs flex items-center gap-2 text-left transition ${
                    isSelected
                      ? 'bg-[#E8F8EE] border-[#1EB35A] text-[#148A43] font-bold shadow-xs'
                      : done
                        ? 'bg-emerald-50/50 border-emerald-200 text-emerald-700 font-semibold hover:bg-emerald-50'
                        : isCurrent
                          ? 'bg-white border-emerald-300 text-slate-800 font-semibold hover:bg-slate-50'
                          : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                      isSelected || done ? 'bg-[#1EB35A] text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : s.num}
                  </span>
                  <span className="truncate">{s.title}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Step 1: Record Slaughter */}
        {activeTab === 1 && (
        <form
          onSubmit={handleRecordSlaughter}
          className={`bg-white border rounded-xl p-6 space-y-4 ${
            currentStep === 1 ? 'border-[#1EB35A] shadow-sm' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#111827]">1. Ghi Nhận Giết Mổ & Sản Lượng</h2>
            {currentStep > 1 && (
              <span className="text-xs font-semibold text-[#148A43] bg-[#E8F8EE] px-2.5 py-0.5 rounded-full">
                Đã hoàn tất
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Số con thực mổ</label>
              <input
                type="number"
                min={1}
                value={headCount}
                onChange={(e) => setHeadCount(e.target.value)}
                placeholder="VD: 50"
                required
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Khối lượng hơi (kg)</label>
              <input
                type="number"
                min={1}
                value={liveWeightKg}
                onChange={(e) => setLiveWeightKg(e.target.value)}
                placeholder="VD: 5200"
                required
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Khối lượng thịt sạch (kg)</label>
              <input
                type="number"
                min={1}
                value={carcassWeightKg}
                onChange={(e) => setCarcassWeightKg(e.target.value)}
                placeholder="VD: 3850"
                required
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Nhiệt độ phòng pha lóc</label>
              <input
                type="text"
                value={slaughterTemp}
                onChange={(e) => setSlaughterTemp(e.target.value)}
                placeholder="VD: 10°C"
                required
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Dây chuyền / Ca mổ</label>
              <input
                type="text"
                value={slaughterLine}
                onChange={(e) => setSlaughterLine(e.target.value)}
                placeholder="VD: Dây chuyền A · Ca sáng (HACCP)"
                required
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>

          {liveNum > 0 && (
            <div
              className={`rounded-lg px-3.5 py-2 text-xs flex items-center justify-between ${
                yieldAbnormal
                  ? 'bg-amber-50 border border-amber-200 text-amber-800'
                  : 'bg-[#F0FDF4] border border-[#BBF7D0] text-[#148A43]'
              }`}
            >
              <span>
                Tỷ lệ thu hồi thịt sạch: <strong>{yieldPercent}%</strong> ({carcassWeightKg}/{liveWeightKg} kg)
              </span>
              {yieldAbnormal && (
                <span className="inline-flex items-center gap-1 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5" /> Cần kiểm tra lại khối lượng
                </span>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || selectedBatch?.status !== SLAUGHTER_READY_STATUS}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-lg text-sm transition disabled:opacity-45"
          >
            <Scissors className="w-4 h-4" />
            <span>Xác Nhận Giết Mổ</span>
          </button>
        </form>
        )}

        {/* Step 2: Request Vet Inspection (Select specific VeterinaryOrg before sending) */}
        {activeTab === 2 && (
        <form
          onSubmit={handleRequestMeatInspection}
          className={`bg-white border rounded-xl p-6 space-y-4 ${
            currentStep === 2 ? 'border-[#1EB35A] shadow-sm' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#111827]">2. Gửi Kiểm Định Thịt Sau Giết Mổ</h2>
            {currentStep > 2 && (
              <span className="text-xs font-semibold text-[#148A43] bg-[#E8F8EE] px-2.5 py-0.5 rounded-full">
                Thú y đã duyệt
              </span>
            )}
          </div>

          {currentStep > 2 ? (
            <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 space-y-2 text-xs text-[#14532D]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-sm">
                  Kết quả kiểm định sau giết mổ: {currentRequest?.meatInspectionResult || 'PASS'} (Đạt chuẩn)
                </span>
                {currentRequest?.meatInspectedAt && (
                  <span className="text-[11px] text-[#148A43]">
                    {new Date(currentRequest.meatInspectedAt).toLocaleString('vi-VN')}
                  </span>
                )}
              </div>
              <p>
                <strong>Cơ quan thú y:</strong>{' '}
                {currentRequest?.veterinaryOrgName || currentRequest?.veterinaryOrgCode || 'Cơ quan Thú y'}
              </p>
              {currentRequest?.meatInspectedByEmail && (
                <p>
                  <strong>Cán bộ duyệt:</strong> {currentRequest.meatInspectedByEmail}
                </p>
              )}
              {(currentRequest?.requestNote || selectedBatch?.inspectionResult) && (
                <p>
                  <strong>Ghi chú / Kết quả:</strong>{' '}
                  {currentRequest?.requestNote || selectedBatch?.inspectionResult}
                </p>
              )}
            </div>
          ) : (
            <>
              {currentRequest && currentRequest.type === 'MEAT_INSPECTION' && currentRequest.inspectionStatus === 'PENDING' && (
                <div className="rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-800">
                  Đang chờ <strong>{currentRequest.veterinaryOrgName || currentRequest.veterinaryOrgCode}</strong> kiểm định thịt.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Chọn cơ quan thú y tiếp nhận
                  </label>
                  <select
                    value={selectedVetOrgId}
                    onChange={(e) => setSelectedVetOrgId(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                  >
                    {veterinaryOrgs.length === 0 ? (
                      <option value="">Chưa có tổ chức thú y</option>
                    ) : (
                      <>
                        <option value="">-- Chọn trung tâm kiểm định thú y --</option>
                        {veterinaryOrgs.map((org) => (
                          <option key={org.id} value={org.id}>
                            {org.code} — {org.name}
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Ghi chú gửi kiểm định</label>
                  <input
                    type="text"
                    value={vetNote}
                    onChange={(e) => setVetNote(e.target.value)}
                    placeholder="VD: Yêu cầu kiểm định thân thịt & vi sinh sau giết mổ"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || selectedBatch?.status !== INSPECT_REQUEST_STATUS || !selectedVetOrgId}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-sm transition disabled:opacity-45"
              >
                <Send className="w-4 h-4" />
                <span>Gửi Yêu Cầu Kiểm Định</span>
              </button>
            </>
          )}
        </form>
        )}

        {/* Step 3: Package Meat */}
        {activeTab === 3 && (
        <form
          onSubmit={handlePackageMeat}
          className={`bg-white border rounded-xl p-6 space-y-4 ${
            currentStep === 3 ? 'border-[#1EB35A] shadow-sm' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#111827]">3. Đóng Gói Thành Phẩm & Cấp Tem QR</h2>
            {currentStep > 3 && (
              <span className="text-xs font-semibold text-[#148A43] bg-[#E8F8EE] px-2.5 py-0.5 rounded-full">
                Đã đóng gói
              </span>
            )}
          </div>

          {/* Multi-cut Tray Table */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Phân loại khay thịt thành phẩm *
              </span>
              <button
                type="button"
                onClick={addPackageRow}
                className="inline-flex items-center gap-1 rounded-lg bg-[#E8F8EE] border border-[#BBF7D0] px-2.5 py-1 text-xs font-bold text-[#148A43] hover:bg-[#DCFCE7]"
              >
                <Plus className="w-3.5 h-3.5" /> Thêm loại khay
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr>
                    <th className="px-3 py-2 font-bold">Loại thịt / Phần cắt</th>
                    <th className="px-3 py-2 font-bold">Quy cách bao bì</th>
                    <th className="px-3 py-2 font-bold w-28">KL/khay (kg)</th>
                    <th className="px-3 py-2 font-bold w-28">Số khay</th>
                    <th className="px-3 py-2 font-bold w-24 text-right">Tổng KL</th>
                    <th className="px-2 py-2 w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {packageRows.map((row) => {
                    const rowKg =
                      Math.round((Number(row.unitWeightKg) || 0) * (Number(row.packageCount) || 0) * 100) /
                      100;
                    return (
                      <tr key={row.id}>
                        <td className="px-2.5 py-2">
                          <input
                            type="text"
                            list="meat-cut-suggestions"
                            value={row.cutType}
                            onChange={(e) => updatePackageRow(row.id, 'cutType', e.target.value)}
                            placeholder="VD: Ba chỉ, Sườn non, Nạc vai..."
                            required
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#1EB35A]"
                          />
                        </td>
                        <td className="px-2.5 py-2">
                          <select
                            value={row.packagingType}
                            onChange={(e) => updatePackageRow(row.id, 'packagingType', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-[#1EB35A]"
                          >
                            <option>Khay màng MAP vô trùng</option>
                            <option>Túi hút chân không PA/PE</option>
                            <option>Thùng bảo ôn xuất khẩu</option>
                          </select>
                        </td>
                        <td className="px-2.5 py-2">
                          <input
                            type="number"
                            step="0.1"
                            min={0.1}
                            value={row.unitWeightKg}
                            onChange={(e) => updatePackageRow(row.id, 'unitWeightKg', e.target.value)}
                            placeholder="0.5"
                            required
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#1EB35A]"
                          />
                        </td>
                        <td className="px-2.5 py-2">
                          <input
                            type="number"
                            min={1}
                            value={row.packageCount}
                            onChange={(e) => updatePackageRow(row.id, 'packageCount', e.target.value)}
                            placeholder="100"
                            required
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#1EB35A]"
                          />
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-bold text-[#148A43]">
                          {rowKg} kg
                        </td>
                        <td className="px-2 py-2 text-center">
                          {packageRows.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removePackageRow(row.id)}
                              className="p-1 text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <datalist id="meat-cut-suggestions">
                <option value="Thịt ba chỉ" />
                <option value="Nạc vai / Nạc dăm" />
                <option value="Sườn non" />
                <option value="Thịt đùi" />
                <option value="Thăn nội / Thăn ngoại" />
                <option value="Xương ống" />
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Mã lô đóng gói</label>
              <input
                type="text"
                value={lotCode}
                onChange={(e) => setLotCode(e.target.value)}
                placeholder="VD: LOT-1209-840"
                required
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Ngày đóng gói</label>
              <input
                type="date"
                value={packageDate}
                onChange={(e) => setPackageDate(e.target.value)}
                required
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Hạn sử dụng</label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                required
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-600">
                Điều kiện bảo quản lạnh
              </label>
              <button
                type="button"
                onClick={() => setAddingStorage((v) => !v)}
                className="text-[11px] font-semibold text-[#148A43] hover:underline"
              >
                {addingStorage ? 'Đóng' : '+ Thêm mức nhiệt độ'}
              </button>
            </div>
            <select
              value={storageCondition}
              onChange={(e) => setStorageCondition(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
            >
              {storageOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            {addingStorage && (
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={customStorage}
                  onChange={(e) => setCustomStorage(e.target.value)}
                  placeholder="VD: Bảo quản mát -2°C – 2°C"
                  className="flex-1 px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = customStorage.trim();
                    if (!val) return;
                    if (!storageOptions.includes(val)) {
                      setStorageOptions((prev) => [...prev, val]);
                    }
                    setStorageCondition(val);
                    setCustomStorage('');
                    setAddingStorage(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#1EB35A] text-white text-xs font-bold hover:bg-[#16A34A]"
                >
                  Thêm
                </button>
              </div>
            )}
          </div>

          {totalPackagedKg > 0 && (
            <div
              className={`rounded-lg px-3.5 py-2 text-xs flex items-center justify-between ${
                weightMismatch
                  ? 'bg-rose-50 border border-rose-200 text-rose-700'
                  : 'bg-[#F0FDF4] border border-[#BBF7D0] text-[#148A43]'
              }`}
            >
              <span>
                Tổng khối lượng đóng gói: <strong>{Math.round(totalPackagedKg * 100) / 100} kg</strong> ({totalTrayCount} khay / {packageRows.length} loại)
              </span>
              {weightMismatch && (
                <span className="font-semibold">Vượt quá khối lượng thịt sau mổ ({carcassWeightKg} kg)</span>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || selectedBatch?.status !== PACKAGE_READY_STATUS}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1EB35A] hover:bg-[#16A34A] text-white font-semibold rounded-lg text-sm transition disabled:opacity-45"
          >
            <PackageCheck className="w-4 h-4" />
            <span>Ghi Nhận Đóng Gói</span>
          </button>
        </form>
        )}

        {/* Step 4: Contract & Dispatch to Retail */}
        {activeTab === 4 && (
          <div className="bg-white border border-[#BBF7D0] p-6 rounded-xl space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#14532D]">4. Ký Hợp Đồng & Giao Siêu Thị</h2>
                <p className="text-xs text-slate-600 mt-1">
                  {selectedBatch?.status === WHOLESALE_READY_STATUS
                    ? 'Lô thịt đã đóng gói đạt chuẩn. Bạn có thể tạo hợp đồng bàn giao và điều phối vận chuyển tới Siêu thị.'
                    : 'Hoàn tất đóng gói ở Bước 3 để mở bước ký hợp đồng & giao Siêu thị.'}
                </p>
              </div>
            </div>
            {selectedBatch?.status === WHOLESALE_READY_STATUS && (
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/contracts')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1EB35A] hover:bg-[#16A34A] text-white font-semibold rounded-lg text-sm transition"
                >
                  <span>Tạo hợp đồng Siêu thị</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/transport?batchId=${encodeURIComponent(selectedBatchId)}`)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-200 bg-white hover:border-[#1EB35A] hover:text-[#148A43] text-slate-700 font-semibold rounded-lg text-sm transition"
                >
                  <span>Điều phối vận chuyển</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </MainLayout>
  );
};

function getApiErrorMessage(error: unknown, fallback: string) {
  const apiError = error as { response?: { data?: { message?: string } }; message?: string };
  return apiError?.response?.data?.message || apiError?.message || fallback;
}

export default SlaughterRecordScreen;
