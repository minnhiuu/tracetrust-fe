import { CheckCircle, ClipboardCheck, Stethoscope, XCircle } from 'lucide-react';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getCurrentUserSession } from '../auth/access-control';
import MainLayout from '../components/layout/MainLayout';
import { notify } from '../components/ui/NotificationHost';
import batchService from '../services/batch';
import type { BatchDetail, InspectionRequest, MeatBatch, MeatBatchStatus, OrganizationOption } from '../types/batch';

type InspectionType = 'HEALTH_INSPECTION' | 'MEAT_INSPECTION';

const HEALTH_ACTIONABLE_STATUSES: MeatBatchStatus[] = ['CREATED', 'RAISING'];
const MEAT_ACTIONABLE_STATUSES: MeatBatchStatus[] = ['SLAUGHTERED'];

function joinRecordLines(lines: Array<[string, string]>) {
  return lines
    .filter(([, value]) => value.trim())
    .map(([label, value]) => `${label}: ${value.trim()}`)
    .join('\n');
}

function isPendingRequest(request: InspectionRequest, type: InspectionType) {
  const requestType = request.type || 'HEALTH_INSPECTION';
  return requestType === type && request.inspectionStatus === 'PENDING';
}

export const InspectionRecordScreen: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const batchIdParam = searchParams.get('batchId') || '';
  const session = getCurrentUserSession();

  const defaultType: InspectionType =
    session?.fabricMspId === 'SlaughterOrgMSP' ? 'MEAT_INSPECTION' : 'HEALTH_INSPECTION';

  const [activeType, setActiveType] = useState<InspectionType>(defaultType);
  const [batches, setBatches] = useState<MeatBatch[]>([]);
  const [inspectionRequests, setInspectionRequests] = useState<InspectionRequest[]>([]);
  const [veterinaryOrganizations, setVeterinaryOrganizations] = useState<OrganizationOption[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState(batchIdParam);
  const [selectedVeterinaryOrganizationId, setSelectedVeterinaryOrganizationId] = useState('');
  const [careRecord, setCareRecord] = useState(
    'Theo dõi ăn uống hằng ngày, vệ sinh chuồng trại, sát trùng định kỳ 2 lần/tuần.',
  );
  const [vaccinationRecord, setVaccinationRecord] = useState(
    'Dịch tả heo cổ điển: 20/07/2026; Tụ huyết trùng: 05/08/2026; Lở mồm long móng: 18/08/2026.',
  );
  const [withdrawalCompliance, setWithdrawalCompliance] = useState(
    'Không sử dụng kháng sinh trong 21 ngày trước xuất chuồng; tuân thủ thời gian ngưng thuốc thú y.',
  );
  const [healthObservation, setHealthObservation] = useState(
    'Đàn khỏe mạnh, không sốt, không tiêu chảy, không phát hiện dấu hiệu bệnh truyền nhiễm.',
  );
  const [inspectionNote, setInspectionNote] = useState('');
  const [batchDetail, setBatchDetail] = useState<BatchDetail | null>(null);
  const [certNumber, setCertNumber] = useState('');
  const [clinicalFindings, setClinicalFindings] = useState('');
  const [residueCheck, setResidueCheck] = useState('Âm tính (Đạt chuẩn)');
  const [decisionNote, setDecisionNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const canUpdateHealthRecord = session?.fabricMspId === 'FarmOrgMSP';
  const canRequestHealthInspection = session?.fabricMspId === 'FarmOrgMSP';
  const canRequestMeatInspection = session?.fabricMspId === 'SlaughterOrgMSP';
  const canRequestInspection = canRequestHealthInspection || canRequestMeatInspection;
  const canVerifyInspection = session?.fabricMspId === 'VeterinaryOrgMSP';

  const batchById = useMemo(
    () => new Map(batches.map((batch) => [batch.batchId, batch])),
    [batches],
  );

  const healthRequests = useMemo(
    () =>
      inspectionRequests.filter((request) => {
        const batch = batchById.get(request.batchId);
        return (
          isPendingRequest(request, 'HEALTH_INSPECTION') &&
          Boolean(batch) &&
          HEALTH_ACTIONABLE_STATUSES.includes(batch!.status)
        );
      }),
    [batchById, inspectionRequests],
  );

  const meatRequests = useMemo(
    () =>
      inspectionRequests.filter((request) => {
        const batch = batchById.get(request.batchId);
        return (
          isPendingRequest(request, 'MEAT_INSPECTION') &&
          Boolean(batch) &&
          MEAT_ACTIONABLE_STATUSES.includes(batch!.status)
        );
      }),
    [batchById, inspectionRequests],
  );

  const actionableBatches = useMemo(() => {
    if (canVerifyInspection) {
      const requests = activeType === 'HEALTH_INSPECTION' ? healthRequests : meatRequests;
      return requests
        .map((request) => batchById.get(request.batchId))
        .filter((batch): batch is MeatBatch => Boolean(batch));
    }

    if (canRequestHealthInspection) {
      return batches.filter((batch) => HEALTH_ACTIONABLE_STATUSES.includes(batch.status));
    }

    if (canRequestMeatInspection) {
      return batches.filter((batch) => MEAT_ACTIONABLE_STATUSES.includes(batch.status));
    }

    return [];
  }, [
    activeType,
    batchById,
    batches,
    canRequestHealthInspection,
    canRequestMeatInspection,
    canVerifyInspection,
    healthRequests,
    meatRequests,
  ]);

  const selectedBatch = batchById.get(selectedBatchId);
  const selectedInspectionRequest = inspectionRequests.find(
    (request) =>
      request.batchId === selectedBatchId &&
      (request.type || 'HEALTH_INSPECTION') === activeType &&
      request.inspectionStatus === 'PENDING',
  );

  const healthRecord = useMemo(
    () =>
      joinRecordLines([
        ['Nhật ký chăm sóc', careRecord],
        ['Hồ sơ tiêm phòng', vaccinationRecord],
        ['Tuân thủ ngưng thuốc', withdrawalCompliance],
        ['Tình trạng sức khỏe', healthObservation],
      ]),
    [careRecord, vaccinationRecord, withdrawalCompliance, healthObservation],
  );

  useEffect(() => {
    let mounted = true;

    async function loadInspectionWorkspace() {
      const [allBatches, visibleRequests, veterinaryOrgs] = await Promise.all([
        batchService.getAllBatches(),
        batchService.getVisibleInspectionRequests().catch(() => []),
        canRequestInspection
          ? batchService.getVeterinaryOrganizations().catch(() => [])
          : Promise.resolve([]),
      ]);

      if (!mounted) return;

      setBatches(allBatches);
      setInspectionRequests(visibleRequests);
      setVeterinaryOrganizations(veterinaryOrgs);
      setSelectedVeterinaryOrganizationId((current) =>
        veterinaryOrgs.some((org) => org.id === current) ? current : '',
      );
    }

    loadInspectionWorkspace();

    return () => {
      mounted = false;
    };
  }, [canRequestInspection]);

  useEffect(() => {
    setSelectedBatchId((current) => {
      if (current && actionableBatches.some((batch) => batch.batchId === current)) {
        return current;
      }
      if (batchIdParam && actionableBatches.some((batch) => batch.batchId === batchIdParam)) {
        return batchIdParam;
      }
      return actionableBatches[0]?.batchId || '';
    });
  }, [actionableBatches, batchIdParam]);

  useEffect(() => {
    if (!selectedBatchId) {
      setBatchDetail(null);
      return;
    }
    batchService
      .getBatchDetailFields(selectedBatchId)
      .then((detail) => setBatchDetail(detail))
      .catch(() => setBatchDetail(null));
  }, [selectedBatchId]);

  const handleRequestInspection = async () => {
    if (!selectedBatchId || !selectedVeterinaryOrganizationId) return;
    setSubmitting(true);
    try {
      const request = await batchService.requestInspection({
        batchId: selectedBatchId,
        type: activeType,
        veterinaryOrganizationId: selectedVeterinaryOrganizationId,
        note: inspectionNote,
      });
      setInspectionRequests((current) => [
        request,
        ...current.filter((item) => !(item.batchId === selectedBatchId && item.type === activeType)),
      ]);
      notify('Đã gửi yêu cầu kiểm định cho cơ quan thú y được chọn!');
    } catch {
      notify('Lỗi gửi yêu cầu kiểm định.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateHealthRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchId) return;
    setSubmitting(true);
    try {
      await batchService.updateHealthRecord({ batchId: selectedBatchId, healthRecord });
      notify('Đã cập nhật nhật ký chăn nuôi và hồ sơ tiêm phòng!');
    } catch {
      notify('Lỗi cập nhật.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyHealth = async (result: 'PASS' | 'FAIL') => {
    if (!selectedBatchId) return;
    if (result === 'FAIL' && !decisionNote.trim()) {
      notify('Vui lòng nhập lý do không đạt kiểm định.');
      return;
    }
    setSubmitting(true);
    try {
      await batchService.verifyHealth({
        batchId: selectedBatchId,
        result,
        vetCertificateNumber: certNumber,
        vetClinicalFindings: clinicalFindings,
        vetResidueCheck: residueCheck,
        vetDecisionNote: decisionNote,
      });
      notify(`Đã xác nhận kiểm dịch trước giết mổ: ${result}`);
      navigate(`/batches/${selectedBatchId}`);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Lỗi kiểm định.';
      notify(`Lỗi kiểm định: ${msg}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleInspectMeat = async (result: 'PASS' | 'FAIL') => {
    if (!selectedBatchId) return;
    if (result === 'FAIL' && !decisionNote.trim()) {
      notify('Vui lòng nhập lý do không đạt kiểm định.');
      return;
    }
    setSubmitting(true);
    try {
      await batchService.inspectMeat({
        batchId: selectedBatchId,
        result,
        meatCertificateNumber: certNumber,
        meatInspectionFindings: clinicalFindings,
        meatMicrobiologyCheck: residueCheck,
        meatDecisionNote: decisionNote,
      });
      notify(`Đã duyệt kiểm định thịt sau giết mổ: ${result}`);
      navigate(`/batches/${selectedBatchId}`);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Lỗi kiểm định thịt.';
      notify(`Lỗi kiểm định thịt: ${msg}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[#111827]">Hồ Sơ Sức Khỏe & Kiểm Định
          </h1>
        </div>

        {canVerifyInspection && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <InspectionTypeButton
              active={activeType === 'HEALTH_INSPECTION'}
              count={healthRequests.length}
              title="Kiểm dịch trước giết mổ"
              description="Hồ sơ sức khỏe, tiêm phòng từ trang trại"
              onClick={() => setActiveType('HEALTH_INSPECTION')}
            />
            <InspectionTypeButton
              active={activeType === 'MEAT_INSPECTION'}
              count={meatRequests.length}
              title="Kiểm định thịt sau giết mổ"
              description="Kiểm tra cảm quan, vi sinh, vệ sinh thú y"
              onClick={() => setActiveType('MEAT_INSPECTION')}
            />
          </div>
        )}

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <label
            htmlFor="inspectionBatchSelect"
            className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#6B7280]"
          >
            {canVerifyInspection ? 'Yêu cầu/lô đang chờ cơ quan thú y xử lý' : 'Lô còn ở giai đoạn có thể gửi kiểm định'}
          </label>
          <select
            id="inspectionBatchSelect"
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-bold text-[#148A43]"
          >
            {actionableBatches.map((batch) => (
              <option key={batch.batchId} value={batch.batchId}>
                {batch.batchId} - {batch.animalType} ({batch.status})
              </option>
            ))}
          </select>
          {actionableBatches.length === 0 && (
            <p className="mt-3 text-xs text-amber-700">
              Không có lô/yêu cầu nào đang chờ xử lý cho giai đoạn này.
            </p>
          )}
        </div>

        {selectedInspectionRequest && (
          <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50 p-5 text-sm">
            <h2 className="text-base font-bold text-blue-800">Yêu Cầu Kiểm Định Đang Áp Dụng</h2>
            <div className="grid grid-cols-1 gap-3 text-xs text-[#374151] sm:grid-cols-2">
              <p>
                Bên yêu cầu:{' '}
                <span className="font-bold text-[#111827]">
                  {selectedInspectionRequest.requesterOrgCode || selectedInspectionRequest.farmOrgCode} /{' '}
                  {selectedInspectionRequest.requestedByEmail}
                </span>
              </p>
              <p>
                Cơ quan được giao:{' '}
                <span className="font-bold text-[#111827]">
                  {selectedInspectionRequest.veterinaryOrgCode} / {selectedInspectionRequest.veterinaryOrgName}
                </span>
              </p>
              <p>
                Loại kiểm định:{' '}
                <span className="font-bold text-[#148A43]">
                  {selectedInspectionRequest.type === 'MEAT_INSPECTION'
                    ? 'Kiểm định thịt sau giết mổ'
                    : 'Kiểm dịch trước giết mổ'}
                </span>
              </p>
              <p>
                Trạng thái: <span className="font-bold text-[#148A43]">{selectedInspectionRequest.inspectionStatus}</span>
              </p>
              {selectedInspectionRequest.requestNote && (
                <p className="sm:col-span-2">
                  Ghi chú yêu cầu: <span className="font-medium text-[#111827]">{selectedInspectionRequest.requestNote}</span>
                </p>
              )}
            </div>
          </div>
        )}

        {canVerifyInspection && selectedBatch && (
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-bold text-[#111827]">Hồ Sơ Lô Hàng Cần Thẩm Định</h2>
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
              <DossierItem label="Loài / Giống" value={[batchDetail?.species || selectedBatch.animalType, batchDetail?.breed].filter(Boolean).join(' · ')} />
              <DossierItem label="Số lượng" value={batchDetail?.headCount || selectedBatch.quantity} />
              <DossierItem label="Trang trại / Chủ lô" value={batchDetail?.farmOrgName || selectedBatch.farmId} />
              <DossierItem label="Khu nuôi / Chuồng" value={[batchDetail?.productionArea, batchDetail?.penCode].filter(Boolean).join(' · ')} />
              <DossierItem label="Chương trình thức ăn" value={batchDetail?.feedProgram} />
              <DossierItem label="Chứng chỉ trang trại" value={batchDetail?.certificate} />
            </div>
            {(selectedBatch.healthRecord || batchDetail?.initialHealthNote) && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                <span className="block font-semibold text-slate-600 mb-1">Nhật ký chăm sóc & tiêm phòng:</span>
                <pre className="whitespace-pre-wrap font-sans text-slate-800 leading-relaxed">
                  {selectedBatch.healthRecord || batchDetail?.initialHealthNote}
                </pre>
              </div>
            )}
            {selectedBatch.slaughterInfo && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                <span className="block font-semibold text-slate-600 mb-1">Số liệu giết mổ:</span>
                <p className="text-slate-800">{selectedBatch.slaughterInfo}</p>
              </div>
            )}
          </div>
        )}

        {canUpdateHealthRecord && (
          <div className="space-y-4 rounded-xl border border-[#E5E7EB] bg-white p-6">
            <h2 className="text-base font-bold text-[#111827]">1. Cập Nhật Nhật Ký Chăn Nuôi & Hồ Sơ Tiêm Phòng</h2>
            <form onSubmit={handleUpdateHealthRecord} className="space-y-4">
              <RecordTextArea id="careRecordInput" label="Nhật ký chăm sóc/quá trình nuôi" value={careRecord} onChange={setCareRecord} />
              <RecordTextArea id="vaccinationRecordInput" label="Hồ sơ tiêm phòng" value={vaccinationRecord} onChange={setVaccinationRecord} />
              <RecordTextArea id="withdrawalInput" label="Tuân thủ thời gian ngưng thuốc" value={withdrawalCompliance} onChange={setWithdrawalCompliance} />
              <RecordTextArea id="healthObservationInput" label="Tình trạng sức khỏe trước khi gửi kiểm định" value={healthObservation} onChange={setHealthObservation} />
              <button
                type="submit"
                disabled={submitting || !selectedBatchId}
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
              >
                Cập Nhật Hồ Sơ Chăn Nuôi
              </button>
            </form>
          </div>
        )}

        {canRequestInspection && (
          <div className="space-y-4 rounded-xl border border-[#E5E7EB] bg-white p-6">
            <h2 className="text-base font-bold text-[#111827]">
              {canRequestHealthInspection
                ? '2. Gửi Yêu Cầu Kiểm Dịch Trước Giết Mổ'
                : '1. Gửi Yêu Cầu Kiểm Định Thịt Sau Giết Mổ'}
            </h2>
            <div className="space-y-3">
              <div>
                <label htmlFor="veterinaryOrgSelect" className="mb-1 block text-xs text-[#6B7280]">
                  Cơ quan thú y được chỉ định
                </label>
                <select
                  id="veterinaryOrgSelect"
                  value={selectedVeterinaryOrganizationId}
                  onChange={(e) => setSelectedVeterinaryOrganizationId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#1F2937]"
                >
                  <option value="">-- Chọn trung tâm kiểm định thú y --</option>
                  {veterinaryOrganizations.map((organization) => (
                    <option key={organization.id} value={organization.id}>
                      {organization.code} - {organization.name}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={3}
                value={inspectionNote}
                onChange={(e) => setInspectionNote(e.target.value)}
                className="w-full rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3 text-sm text-[#1F2937]"
              />
              <button
                type="button"
                onClick={handleRequestInspection}
                disabled={submitting || !selectedBatchId || !selectedVeterinaryOrganizationId}
                className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-50"
              >
                Gửi Yêu Cầu Kiểm Định
              </button>
            </div>
          </div>
        )}

        {canVerifyInspection && activeType === 'HEALTH_INSPECTION' && (
          <DecisionPanel
            title="Thẩm Định Sức Khỏe Trước Giết Mổ"
            passLabel="ĐẠT KIỂM DỊCH"
            failLabel="KHÔNG ĐẠT"
            certNumber={certNumber}
            clinicalFindings={clinicalFindings}
            residueCheck={residueCheck}
            decisionNote={decisionNote}
            onCertNumberChange={setCertNumber}
            onClinicalFindingsChange={setClinicalFindings}
            onResidueCheckChange={setResidueCheck}
            onDecisionNoteChange={setDecisionNote}
            submitting={submitting || !selectedBatchId}
            onPass={() => handleVerifyHealth('PASS')}
            onFail={() => handleVerifyHealth('FAIL')}
          />
        )}

        {canVerifyInspection && activeType === 'MEAT_INSPECTION' && (
          <DecisionPanel
            title="Kiểm Định Thịt Sau Giết Mổ"
            passLabel="ĐẠT TIÊU CHUẨN"
            failLabel="KHÔNG ĐẠT"
            certNumber={certNumber}
            clinicalFindings={clinicalFindings}
            residueCheck={residueCheck}
            decisionNote={decisionNote}
            onCertNumberChange={setCertNumber}
            onClinicalFindingsChange={setClinicalFindings}
            onResidueCheckChange={setResidueCheck}
            onDecisionNoteChange={setDecisionNote}
            submitting={submitting || !selectedBatchId}
            onPass={() => handleInspectMeat('PASS')}
            onFail={() => handleInspectMeat('FAIL')}
          />
        )}
      </div>
    </MainLayout>
  );
};

interface InspectionTypeButtonProps {
  active: boolean;
  count: number;
  title: string;
  description: string;
  onClick: () => void;
}

function InspectionTypeButton({ active, count, title, description, onClick }: InspectionTypeButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border p-4 text-left transition-colors ${
        active
          ? 'border-[#BBF7D0] bg-[#F0FDF4]'
          : 'border-[#E5E7EB] bg-white hover:bg-[#F8FAFC]'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-bold text-[#111827]">{title}
        </h2>
        <span className="rounded-full bg-[#F8FAFC] px-2.5 py-1 text-xs font-bold text-[#148A43]">
          {count}
        </span>
      </div>
      <p className="mt-2 text-xs text-[#6B7280]">{description}</p>
    </button>
  );
}

interface DecisionPanelProps {
  title: string;
  passLabel: string;
  failLabel: string;
  certNumber: string;
  clinicalFindings: string;
  residueCheck: string;
  decisionNote: string;
  onCertNumberChange: (v: string) => void;
  onClinicalFindingsChange: (v: string) => void;
  onResidueCheckChange: (v: string) => void;
  onDecisionNoteChange: (v: string) => void;
  submitting: boolean;
  onPass: () => void;
  onFail: () => void;
}

function DecisionPanel({
  title,
  passLabel,
  failLabel,
  certNumber,
  clinicalFindings,
  residueCheck,
  decisionNote,
  onCertNumberChange,
  onClinicalFindingsChange,
  onResidueCheckChange,
  onDecisionNoteChange,
  submitting,
  onPass,
  onFail,
}: DecisionPanelProps) {
  return (
    <div className="space-y-4 rounded-xl border border-[#E5E7EB] bg-white p-6">
      <h2 className="text-base font-bold text-[#111827]">{title}</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Số giấy chứng nhận / Biên bản</label>
          <input
            type="text"
            value={certNumber}
            onChange={(e) => onCertNumberChange(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Kiểm tra tồn dư / Vi sinh</label>
          <select
            value={residueCheck}
            onChange={(e) => onResidueCheckChange(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option>Âm tính (Đạt chuẩn)</option>
            <option>Dương tính (Không đạt)</option>
          </select>
        </div>
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold text-slate-600">Kết quả khám lâm sàng / cảm quan</label>
        <input
          type="text"
          value={clinicalFindings}
          onChange={(e) => onClinicalFindingsChange(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold text-slate-600">Kết luận / Lý do (bắt buộc nếu Không đạt)</label>
        <textarea
          rows={2}
          value={decisionNote}
          onChange={(e) => onDecisionNoteChange(e.target.value)}
          placeholder="Nhập kết luận chuyên môn hoặc lý do từ chối..."
          className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm"
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row pt-2">
        <button
          type="button"
          onClick={onPass}
          disabled={submitting}
          className="flex-1 rounded-xl bg-[#1EB35A] px-4 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-[#16A34A] disabled:opacity-50"
        >
          <span className="inline-flex items-center justify-center gap-2">
            <CheckCircle size={17} /> {passLabel}
          </span>
        </button>
        <button
          type="button"
          onClick={onFail}
          disabled={submitting}
          className="flex-1 rounded-xl border border-rose-300 bg-white px-4 py-3 text-sm font-bold text-rose-700 transition hover:bg-rose-50 hover:border-rose-400 disabled:opacity-50"
        >
          <span className="inline-flex items-center justify-center gap-2">
            <XCircle size={17} /> {failLabel}
          </span>
        </button>
      </div>
    </div>
  );
}

function DossierItem({ label, value }: { label: string; value?: string }) {
  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
      <span className="block text-[11px] font-semibold text-slate-500">{label}</span>
      <span className="mt-0.5 block font-semibold text-slate-900 break-words">{value || 'Chưa có'}</span>
    </div>
  );
}

interface RecordTextAreaProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function RecordTextArea({ id, label, value, onChange }: RecordTextAreaProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs text-[#6B7280]">
        {label}
      </label>
      <textarea
        id={id}
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3 text-sm text-[#1F2937]"
      />
    </div>
  );
}

export default InspectionRecordScreen;
