import { CheckCircle, ClipboardCheck, Stethoscope, XCircle } from 'lucide-react';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getCurrentUserSession } from '../auth/access-control';
import MainLayout from '../components/layout/MainLayout';
import batchService from '../services/batch';
import type { InspectionRequest, MeatBatch, MeatBatchStatus, OrganizationOption } from '../types/batch';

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
  const [inspectionNote, setInspectionNote] = useState(
    'Yêu cầu cơ quan thú y thẩm định hồ sơ tiêm phòng và kiểm định sức khỏe trước khi xuất chuồng.',
  );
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
      setSelectedVeterinaryOrganizationId((current) => current || veterinaryOrgs[0]?.id || '');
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
      alert('Đã gửi yêu cầu kiểm định cho cơ quan thú y được chọn!');
    } catch {
      alert('Lỗi gửi yêu cầu kiểm định.');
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
      alert('Đã cập nhật nhật ký chăn nuôi và hồ sơ tiêm phòng!');
    } catch {
      alert('Lỗi cập nhật.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyHealth = async (result: 'PASS' | 'FAIL') => {
    if (!selectedBatchId) return;
    setSubmitting(true);
    try {
      await batchService.verifyHealth({ batchId: selectedBatchId, result });
      alert(`Đã xác nhận kiểm dịch trước giết mổ: ${result}`);
      navigate(`/batches/${selectedBatchId}`);
    } catch {
      alert('Lỗi kiểm định.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInspectMeat = async (result: 'PASS' | 'FAIL') => {
    if (!selectedBatchId) return;
    setSubmitting(true);
    try {
      await batchService.inspectMeat({ batchId: selectedBatchId, result });
      alert(`Đã duyệt kiểm định thịt sau giết mổ: ${result}`);
      navigate(`/batches/${selectedBatchId}`);
    } catch {
      alert('Lỗi kiểm định thịt.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-white">
            <ClipboardCheck className="text-blue-400" /> Hồ Sơ Sức Khỏe & Kiểm Định
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Chỉ hiện các lô/yêu cầu còn đúng giai đoạn xử lý. Giai đoạn đã xong chỉ còn xem tại danh sách lô.
          </p>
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

        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5">
          <label
            htmlFor="inspectionBatchSelect"
            className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400"
          >
            {canVerifyInspection ? 'Yêu cầu/lô đang chờ cơ quan thú y xử lý' : 'Lô còn ở giai đoạn có thể gửi kiểm định'}
          </label>
          <select
            id="inspectionBatchSelect"
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="w-full rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 font-bold text-emerald-400"
          >
            {actionableBatches.map((batch) => (
              <option key={batch.batchId} value={batch.batchId}>
                {batch.batchId} - {batch.animalType} ({batch.status})
              </option>
            ))}
          </select>
          {actionableBatches.length === 0 && (
            <p className="mt-3 text-xs text-amber-300">
              Không có lô/yêu cầu nào đang chờ xử lý cho giai đoạn này.
            </p>
          )}
        </div>

        {selectedInspectionRequest && (
          <div className="space-y-2 rounded-2xl border border-blue-500/30 bg-blue-500/10 p-5 text-sm">
            <h2 className="text-base font-bold text-blue-200">Yêu Cầu Kiểm Định Đang Áp Dụng</h2>
            <div className="grid grid-cols-1 gap-3 text-xs text-slate-300 sm:grid-cols-2">
              <p>
                Bên yêu cầu:{' '}
                <span className="font-bold text-white">
                  {selectedInspectionRequest.requesterOrgCode || selectedInspectionRequest.farmOrgCode} /{' '}
                  {selectedInspectionRequest.requestedByEmail}
                </span>
              </p>
              <p>
                Cơ quan được giao:{' '}
                <span className="font-bold text-white">
                  {selectedInspectionRequest.veterinaryOrgCode} / {selectedInspectionRequest.veterinaryOrgName}
                </span>
              </p>
              <p>
                Loại kiểm định:{' '}
                <span className="font-bold text-emerald-300">
                  {selectedInspectionRequest.type === 'MEAT_INSPECTION'
                    ? 'Kiểm định thịt sau giết mổ'
                    : 'Kiểm dịch trước giết mổ'}
                </span>
              </p>
              <p>
                Trạng thái: <span className="font-bold text-emerald-300">{selectedInspectionRequest.inspectionStatus}</span>
              </p>
            </div>
          </div>
        )}

        {canUpdateHealthRecord && (
          <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950 p-6">
            <h2 className="text-base font-bold text-white">1. Cập Nhật Nhật Ký Chăn Nuôi & Hồ Sơ Tiêm Phòng</h2>
            <p className="text-xs text-slate-400">
              Chỉ áp dụng cho lô còn trước bước kiểm dịch. Khi lô đã được duyệt hoặc đã vận chuyển, dữ liệu sẽ không còn hiện ở màn thao tác này.
            </p>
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
          <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950 p-6">
            <h2 className="text-base font-bold text-white">
              {canRequestHealthInspection
                ? '2. Gửi Yêu Cầu Kiểm Dịch Trước Giết Mổ'
                : '1. Gửi Yêu Cầu Kiểm Định Thịt Sau Giết Mổ'}
            </h2>
            <div className="space-y-3">
              <div>
                <label htmlFor="veterinaryOrgSelect" className="mb-1 block text-xs text-slate-400">
                  Cơ quan thú y được chỉ định
                </label>
                <select
                  id="veterinaryOrgSelect"
                  value={selectedVeterinaryOrganizationId}
                  onChange={(e) => setSelectedVeterinaryOrganizationId(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm text-slate-200"
                >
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
                className="w-full rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm text-slate-200"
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
            description="Thú y thẩm định hồ sơ tiêm phòng, nhật ký chăn nuôi và tình trạng sức khỏe thực tế."
            passLabel="ĐẠT KIỂM DỊCH"
            failLabel="KHÔNG ĐẠT"
            submitting={submitting || !selectedBatchId}
            onPass={() => handleVerifyHealth('PASS')}
            onFail={() => handleVerifyHealth('FAIL')}
          />
        )}

        {canVerifyInspection && activeType === 'MEAT_INSPECTION' && (
          <DecisionPanel
            title="Kiểm Định Thịt Sau Giết Mổ"
            description="Thú y kiểm tra cảm quan, vi sinh, ký sinh trùng và vệ sinh thú y của sản phẩm sau giết mổ."
            passLabel="ĐẠT TIÊU CHUẨN"
            failLabel="KHÔNG ĐẠT"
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
      className={`rounded-2xl border p-4 text-left transition-colors ${
        active
          ? 'border-emerald-500/40 bg-emerald-500/10'
          : 'border-slate-800 bg-slate-950 hover:bg-slate-900'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-bold text-white">
          <Stethoscope size={17} className={active ? 'text-emerald-300' : 'text-slate-400'} />
          {title}
        </h2>
        <span className="rounded-full bg-slate-900 px-2.5 py-1 text-xs font-bold text-emerald-300">
          {count}
        </span>
      </div>
      <p className="mt-2 text-xs text-slate-400">{description}</p>
    </button>
  );
}

interface DecisionPanelProps {
  title: string;
  description: string;
  passLabel: string;
  failLabel: string;
  submitting: boolean;
  onPass: () => void;
  onFail: () => void;
}

function DecisionPanel({ title, description, passLabel, failLabel, submitting, onPass, onFail }: DecisionPanelProps) {
  return (
    <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950 p-6">
      <h2 className="text-base font-bold text-white">{title}</h2>
      <p className="text-xs text-slate-400">{description}</p>
      <div className="flex flex-col gap-4 sm:flex-row">
        <button
          type="button"
          onClick={onPass}
          disabled={submitting}
          className="flex-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 py-3 font-bold text-emerald-400 transition-all hover:bg-emerald-500/20 disabled:opacity-50"
        >
          <span className="inline-flex items-center justify-center gap-2">
            <CheckCircle size={18} /> {passLabel}
          </span>
        </button>
        <button
          type="button"
          onClick={onFail}
          disabled={submitting}
          className="flex-1 rounded-xl border border-rose-500/30 bg-rose-500/10 py-3 font-bold text-rose-400 transition-all hover:bg-rose-500/20 disabled:opacity-50"
        >
          <span className="inline-flex items-center justify-center gap-2">
            <XCircle size={18} /> {failLabel}
          </span>
        </button>
      </div>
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
      <label htmlFor={id} className="mb-1 block text-xs text-slate-400">
        {label}
      </label>
      <textarea
        id={id}
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm text-slate-200"
      />
    </div>
  );
}

export default InspectionRecordScreen;
