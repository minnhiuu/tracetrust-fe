import {
  CheckCircle2,
  FileCheck2,
  FileSignature,
  FileUp,
  Loader2,
  PenLine,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { getCurrentUserSession } from '../auth/access-control';
import MainLayout from '../components/layout/MainLayout';
import batchService from '../services/batch';
import organizationService from '../services/organization';
import supplyContractService from '../services/supply-contract';
import type { MeatBatch, MeatBatchStatus } from '../types/batch';
import type { Organization } from '../types/organization';
import type { OrganizationType } from '../types/organization-registration';
import type {
  ContractDocument,
  ContractStatus,
  ContractType,
  SupplyContract,
} from '../types/supply-contract';

interface ContractFlowConfig {
  title: string;
  contractType: ContractType;
  destinationType: OrganizationType;
  readyHint: string;
}

interface ExternalSaleFlowConfig {
  title: string;
  contractType: ContractType;
  readyStatuses: MeatBatchStatus[];
  readyHint: string;
}

interface ContractTermsForm {
  quantity: string;
  unitPrice: string;
  totalValue: string;
  paymentMethod: string;
  deliveryWindow: string;
  deliveryLocation: string;
  storageCondition: string;
  qualityStandard: string;
  rejectionPolicy: string;
  penaltyPolicy: string;
  note: string;
}

interface ExternalCounterpartyForm {
  name: string;
  taxCode: string;
  address: string;
  representative: string;
  phone: string;
  email: string;
}

const flowByMsp: Record<string, ContractFlowConfig> = {
  FarmOrgMSP: {
    title: 'Hợp đồng Farm - Lò mổ',
    contractType: 'FARM_TO_SLAUGHTER',
    destinationType: 'SLAUGHTER',
    readyHint: 'Dùng trước khi tạo chuyến Farm giao tới Lò mổ.',
  },
  SlaughterOrgMSP: {
    title: 'Hợp đồng Lò mổ - Nhà bán sỉ',
    contractType: 'SLAUGHTER_TO_WHOLESALE',
    destinationType: 'WHOLESALE',
    readyHint: 'Dùng trước khi chuyển lô đã đóng gói tới Nhà bán sỉ.',
  },
  WholesaleOrgMSP: {
    title: 'Hợp đồng Nhà bán sỉ - Bán lẻ',
    contractType: 'WHOLESALE_TO_RETAIL',
    destinationType: 'RETAIL',
    readyHint: 'Dùng trước khi chuyển lô tới cửa hàng bán lẻ.',
  },
};

const externalFlowByMsp: Record<string, ExternalSaleFlowConfig> = {
  FarmOrgMSP: {
    title: 'Bán ngoài trước khâu mổ/đóng gói',
    contractType: 'FARM_TO_EXTERNAL_BUYER',
    readyStatuses: ['CREATED', 'RAISING', 'VETERINARY_APPROVED'],
    readyHint: 'Dùng khi lô rời chuỗi TraceTrust trước khi hệ thống kiểm chứng khâu mổ/đóng gói.',
  },
  SlaughterOrgMSP: {
    title: 'Bán ngoài sau khi đóng gói',
    contractType: 'SLAUGHTER_TO_EXTERNAL_BUYER',
    readyStatuses: ['PACKAGED'],
    readyHint: 'Dùng khi lô đã đóng gói nhưng bán cho đối tác ngoài thay vì đưa vào bán sỉ nội bộ.',
  },
  WholesaleOrgMSP: {
    title: 'Bán ngoài từ nhà bán sỉ',
    contractType: 'WHOLESALE_TO_EXTERNAL_BUYER',
    readyStatuses: ['RECEIVED_BY_WHOLESALE'],
    readyHint: 'Dùng khi lô đã được nhà bán sỉ tiếp nhận rồi bán ra ngoài hệ thống.',
  },
};

const statusLabels: Record<ContractStatus, string> = {
  DRAFT: 'Bản nháp',
  PARTIALLY_SIGNED: 'Đã ký một phần',
  SIGNED: 'Đủ chữ ký',
  ACTIVE: 'Đang hiệu lực',
  COMPLETED: 'Hoàn tất',
  CANCELLED: 'Đã hủy',
};

const defaultTerms: ContractTermsForm = {
  quantity: '',
  unitPrice: '',
  totalValue: '',
  paymentMethod: 'Thanh toán sau khi hai bên xác nhận bàn giao',
  deliveryWindow: 'Giao trong vòng 24 giờ sau khi hợp đồng có hiệu lực',
  deliveryLocation: '',
  storageCondition: 'Nhiệt độ vận chuyển/bảo quản 2°C - 4°C',
  qualityStandard: 'Hàng hóa đúng lô, đúng trạng thái truy xuất và đạt điều kiện kiểm định',
  rejectionPolicy: 'Bên nhận có quyền từ chối nếu tài liệu hoặc chất lượng không khớp',
  penaltyPolicy: 'Hai bên thống nhất xử lý bồi thường theo biên bản đối soát',
  note: '',
};

const defaultExternalCounterparty: ExternalCounterpartyForm = {
  name: '',
  taxCode: '',
  address: '',
  representative: '',
  phone: '',
  email: '',
};

export const SupplyContractScreen: React.FC = () => {
  const session = getCurrentUserSession();
  const flowConfig = session ? flowByMsp[session.fabricMspId] : undefined;
  const externalFlowConfig = session ? externalFlowByMsp[session.fabricMspId] : undefined;

  const [contracts, setContracts] = useState<SupplyContract[]>([]);
  const [batches, setBatches] = useState<MeatBatch[]>([]);
  const [destinationOrganizations, setDestinationOrganizations] = useState<Organization[]>([]);
  const [transportOrganizations, setTransportOrganizations] = useState<Organization[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [selectedToOrgId, setSelectedToOrgId] = useState('');
  const [selectedTransportOrgId, setSelectedTransportOrgId] = useState('');
  const [contractCode, setContractCode] = useState('');
  const [requiresPaperDocument, setRequiresPaperDocument] = useState(true);
  const [termsForm, setTermsForm] = useState<ContractTermsForm>(defaultTerms);
  const [externalCounterpartyForm, setExternalCounterpartyForm] =
    useState<ExternalCounterpartyForm>(defaultExternalCounterparty);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const canCreateContract = Boolean(flowConfig);
  const canCreateExternalSaleContract = Boolean(externalFlowConfig);

  const sortedContracts = useMemo(
    () =>
      [...contracts].sort((left, right) =>
        (right.issuedAt || '').localeCompare(left.issuedAt || ''),
      ),
    [contracts],
  );

  const externalReadyBatches = useMemo(() => {
    if (!externalFlowConfig) return [];
    return batches.filter((batch) => externalFlowConfig.readyStatuses.includes(batch.status));
  }, [batches, externalFlowConfig]);
  const selectedExternalBatchReady = externalReadyBatches.some(
    (batch) => batch.batchId === selectedBatchId,
  );

  useEffect(() => {
    let mounted = true;

    async function loadData() {
      setLoading(true);
      setError('');
      try {
        const [myContracts, allBatches, destinationOrgs, transportOrgs] = await Promise.all([
          supplyContractService.getMyContracts().catch(() => []),
          batchService.getAllBatches().catch(() => []),
          flowConfig
            ? organizationService.getOrganizations(flowConfig.destinationType).catch(() => [])
            : [],
          flowConfig ? organizationService.getOrganizations('TRANSPORT').catch(() => []) : [],
        ]);
        if (!mounted) return;
        setContracts(myContracts);
        setBatches(allBatches);
        setDestinationOrganizations(destinationOrgs);
        setTransportOrganizations(transportOrgs);
        setSelectedBatchId((current) => current || allBatches[0]?.batchId || '');
        setSelectedToOrgId((current) => current || destinationOrgs[0]?.id || '');
        setSelectedTransportOrgId((current) => current || transportOrgs[0]?.id || '');
      } catch {
        if (mounted) setError('Không tải được dữ liệu hợp đồng.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadData();
    return () => {
      mounted = false;
    };
  }, [flowConfig]);

  const refreshContracts = async () => {
    setContracts(await supplyContractService.getMyContracts().catch(() => []));
  };

  const handleCreate = async () => {
    if (!flowConfig || !selectedBatchId || !selectedToOrgId) return;
    setSubmitting(true);
    setError('');
    try {
      await supplyContractService.create({
        contractCode: contractCode.trim() || undefined,
        batchId: selectedBatchId,
        contractType: flowConfig.contractType,
        toOrgId: selectedToOrgId,
        transportOrgId: selectedTransportOrgId || undefined,
        requiresPaperDocument,
        terms: buildContractTerms(termsForm),
      });
      await refreshContracts();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không tạo được hợp đồng.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateExternalSaleContract = async () => {
    if (
      !externalFlowConfig ||
      !selectedBatchId ||
      !selectedExternalBatchReady ||
      !isExternalCounterpartyComplete(externalCounterpartyForm)
    ) {
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await supplyContractService.create({
        contractCode: contractCode.trim() || undefined,
        batchId: selectedBatchId,
        contractType: externalFlowConfig.contractType,
        externalCounterparty: true,
        externalCounterpartyName: externalCounterpartyForm.name.trim(),
        externalCounterpartyTaxCode: externalCounterpartyForm.taxCode.trim(),
        externalCounterpartyAddress: externalCounterpartyForm.address.trim(),
        externalCounterpartyRepresentative: externalCounterpartyForm.representative.trim(),
        externalCounterpartyPhone: externalCounterpartyForm.phone.trim(),
        externalCounterpartyEmail: externalCounterpartyForm.email.trim(),
        requiresPaperDocument: true,
        terms: buildContractTerms(termsForm),
      });
      await refreshContracts();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không tạo được hợp đồng bán ngoài.'));
    } finally {
      setSubmitting(false);
    }
  };

  const runContractAction = async (
    action: () => Promise<unknown>,
    fallbackMessage: string,
  ) => {
    setSubmitting(true);
    setError('');
    try {
      await action();
      await refreshContracts();
    } catch (err) {
      setError(getApiErrorMessage(err, fallbackMessage));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadDocument = async (contractId: string, file?: File) => {
    if (!file) return;
    await runContractAction(
      () => supplyContractService.uploadDocument(contractId, 'PAPER_CONTRACT', file),
      'Không upload được bản giấy.',
    );
  };

  return (
    <MainLayout>
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="rounded-2xl border border-slate-800 bg-slate-950 p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Ràng buộc giao dịch
              </p>
              <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold text-white">
                <FileSignature className="text-emerald-400" /> Hợp Đồng Bàn Giao
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Quản lý hợp đồng off-chain, bản giấy upload, chữ ký số và ledger event chờ mở rộng
                lên Fabric.
              </p>
            </div>
            {session && (
              <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 text-right">
                <p className="text-xs text-slate-500">Tổ chức</p>
                <p className="text-sm font-bold text-white">
                  {session.organizationCode || session.fabricMspId}
                </p>
                <p className="text-xs text-slate-400">{session.email}</p>
              </div>
            )}
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm font-semibold text-rose-200">
            {error}
          </div>
        )}

        {canCreateContract && flowConfig && (
          <section className="rounded-2xl border border-slate-800 bg-slate-950 p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">{flowConfig.title}</h2>
                <p className="mt-1 text-sm text-slate-400">{flowConfig.readyHint}</p>
              </div>
              <span className="w-fit rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-300">
                {flowConfig.contractType}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-4">
              <TextField
                label="Mã hợp đồng"
                value={contractCode}
                onChange={setContractCode}
                placeholder="Tự sinh nếu bỏ trống"
              />
              <SelectField label="Lô hàng" value={selectedBatchId} onChange={setSelectedBatchId}>
                {batches.map((batch) => (
                  <option key={batch.batchId} value={batch.batchId}>
                    {batch.batchId} - {batch.animalType} ({batch.status})
                  </option>
                ))}
              </SelectField>
              <SelectField label="Bên nhận" value={selectedToOrgId} onChange={setSelectedToOrgId}>
                {destinationOrganizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.code} - {organization.name}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="Đơn vị vận chuyển"
                value={selectedTransportOrgId}
                onChange={setSelectedTransportOrgId}
              >
                <option value="">Không chọn</option>
                {transportOrganizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.code} - {organization.name}
                  </option>
                ))}
              </SelectField>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
              <TextField
                label="Số lượng/khối lượng"
                value={termsForm.quantity}
                onChange={(value) => setTermsForm((current) => ({ ...current, quantity: value }))}
                placeholder="VD: 500 kg"
              />
              <TextField
                label="Đơn giá"
                value={termsForm.unitPrice}
                onChange={(value) => setTermsForm((current) => ({ ...current, unitPrice: value }))}
                placeholder="VD: 120.000 VND/kg"
              />
              <TextField
                label="Tổng giá trị"
                value={termsForm.totalValue}
                onChange={(value) => setTermsForm((current) => ({ ...current, totalValue: value }))}
                placeholder="VD: 60.000.000 VND"
              />
              <TextField
                label="Phương thức thanh toán"
                value={termsForm.paymentMethod}
                onChange={(value) => setTermsForm((current) => ({ ...current, paymentMethod: value }))}
              />
              <TextField
                label="Thời gian giao nhận"
                value={termsForm.deliveryWindow}
                onChange={(value) => setTermsForm((current) => ({ ...current, deliveryWindow: value }))}
              />
              <TextField
                label="Địa điểm giao nhận"
                value={termsForm.deliveryLocation}
                onChange={(value) => setTermsForm((current) => ({ ...current, deliveryLocation: value }))}
                placeholder="Kho/bến nhận hàng"
              />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <TextAreaField
                label="Điều kiện bảo quản"
                value={termsForm.storageCondition}
                onChange={(value) => setTermsForm((current) => ({ ...current, storageCondition: value }))}
              />
              <TextAreaField
                label="Tiêu chuẩn chất lượng"
                value={termsForm.qualityStandard}
                onChange={(value) => setTermsForm((current) => ({ ...current, qualityStandard: value }))}
              />
              <TextAreaField
                label="Điều kiện từ chối"
                value={termsForm.rejectionPolicy}
                onChange={(value) => setTermsForm((current) => ({ ...current, rejectionPolicy: value }))}
              />
              <TextAreaField
                label="Phạt vi phạm/bồi thường"
                value={termsForm.penaltyPolicy}
                onChange={(value) => setTermsForm((current) => ({ ...current, penaltyPolicy: value }))}
              />
              <TextAreaField
                label="Ghi chú"
                value={termsForm.note}
                onChange={(value) => setTermsForm((current) => ({ ...current, note: value }))}
                placeholder="Thông tin bổ sung hai bên cần xác nhận"
              />
            </div>

            <label className="mt-4 flex items-center gap-2 text-sm font-semibold text-slate-300">
              <input
                type="checkbox"
                checked={requiresPaperDocument}
                onChange={(event) => setRequiresPaperDocument(event.target.checked)}
                className="h-4 w-4 rounded border-slate-700 bg-slate-900"
              />
              Bắt buộc có bản giấy đã xác nhận trước khi activate
            </label>

            <button
              type="button"
              onClick={handleCreate}
              disabled={submitting || loading || !selectedBatchId || !selectedToOrgId}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-black text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              {submitting ? <Loader2 size={17} className="animate-spin" /> : <FileSignature size={17} />}
              Tạo Hợp Đồng
            </button>
          </section>
        )}

        {canCreateExternalSaleContract && externalFlowConfig && (
          <section className="rounded-2xl border border-amber-500/20 bg-slate-950 p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">{externalFlowConfig.title}</h2>
                <p className="mt-1 text-sm text-slate-400">{externalFlowConfig.readyHint}</p>
              </div>
              <span className="w-fit rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
                {externalFlowConfig.contractType}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
              <TextField
                label="Mã hợp đồng"
                value={contractCode}
                onChange={setContractCode}
                placeholder="Tự sinh nếu bỏ trống"
              />
              <SelectField label="Lô bán ngoài" value={selectedBatchId} onChange={setSelectedBatchId}>
                {!selectedExternalBatchReady && <option value={selectedBatchId}>Chọn lô đủ điều kiện</option>}
                {externalReadyBatches.map((batch) => (
                  <option key={batch.batchId} value={batch.batchId}>
                    {batch.batchId} - {batch.animalType} ({batch.status})
                  </option>
                ))}
              </SelectField>
              <TextField
                label="Tên bên mua ngoài"
                value={externalCounterpartyForm.name}
                onChange={(value) =>
                  setExternalCounterpartyForm((current) => ({ ...current, name: value }))
                }
              />
              <TextField
                label="Mã số thuế"
                value={externalCounterpartyForm.taxCode}
                onChange={(value) =>
                  setExternalCounterpartyForm((current) => ({ ...current, taxCode: value }))
                }
              />
              <TextField
                label="Người đại diện"
                value={externalCounterpartyForm.representative}
                onChange={(value) =>
                  setExternalCounterpartyForm((current) => ({ ...current, representative: value }))
                }
              />
              <TextField
                label="Điện thoại"
                value={externalCounterpartyForm.phone}
                onChange={(value) =>
                  setExternalCounterpartyForm((current) => ({ ...current, phone: value }))
                }
              />
              <TextField
                label="Email"
                value={externalCounterpartyForm.email}
                onChange={(value) =>
                  setExternalCounterpartyForm((current) => ({ ...current, email: value }))
                }
              />
              <TextField
                label="Địa chỉ"
                value={externalCounterpartyForm.address}
                onChange={(value) =>
                  setExternalCounterpartyForm((current) => ({ ...current, address: value }))
                }
              />
            </div>

            <p className="mt-4 text-xs font-semibold text-amber-200">
              Hợp đồng bán ngoài bắt buộc upload bản giấy đã ký và xác minh trước khi activate.
              Khi bấm bán ngoài, Public Trace sẽ đánh dấu lô là SOLD_EXTERNAL và kết thúc cập nhật
              trong TraceTrust.
            </p>

            <button
              type="button"
              onClick={handleCreateExternalSaleContract}
              disabled={
                submitting ||
                loading ||
                !selectedBatchId ||
                !selectedExternalBatchReady ||
                externalReadyBatches.length === 0 ||
                !isExternalCounterpartyComplete(externalCounterpartyForm)
              }
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-slate-950 hover:bg-amber-300 disabled:opacity-50"
            >
              {submitting ? <Loader2 size={17} className="animate-spin" /> : <FileSignature size={17} />}
              Tạo Hợp Đồng Bán Ngoài
            </button>
          </section>
        )}

        <section className="rounded-2xl border border-slate-800 bg-slate-950 p-5">
          <h2 className="text-lg font-bold text-white">Hợp đồng liên quan</h2>
          {loading ? (
            <p className="mt-4 text-sm text-slate-400">Đang tải hợp đồng...</p>
          ) : sortedContracts.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">Chưa có hợp đồng nào cho tổ chức hiện tại.</p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4">
              {sortedContracts.map((contract) => (
                <ContractCard
                  key={contract.id}
                  contract={contract}
                  currentOrgId={session?.organizationId}
                  currentOrgCode={session?.organizationCode}
                  currentMspId={session?.fabricMspId}
                  submitting={submitting}
                  onUploadDocument={handleUploadDocument}
                  onVerifyDocument={(document) =>
                    runContractAction(
                      () => supplyContractService.verifyDocument(document.id),
                      'Không xác nhận được tài liệu.',
                    )
                  }
                  onRejectDocument={(document) =>
                    runContractAction(
                      () => supplyContractService.rejectDocument(document.id, 'Tài liệu không khớp hợp đồng'),
                      'Không từ chối được tài liệu.',
                    )
                  }
                  onDownloadDocument={(document) =>
                    runContractAction(
                      () => supplyContractService.downloadDocument(document),
                      'Không tải được tài liệu.',
                    )
                  }
                  onSign={() =>
                    runContractAction(
                      () => supplyContractService.sign(contract.id),
                      'Không ký được hợp đồng.',
                    )
                  }
                  onActivate={() =>
                    runContractAction(
                      () => supplyContractService.activate(contract.id),
                      'Không activate được hợp đồng.',
                    )
                  }
                  onSellExternal={() =>
                    runContractAction(
                      () => supplyContractService.sellExternal(contract.id, 'Bán ra ngoài hệ thống'),
                      'Không thể đóng chuỗi bán ngoài.',
                    )
                  }
                  onComplete={() =>
                    runContractAction(
                      () => supplyContractService.complete(contract.id),
                      'Không hoàn tất được hợp đồng.',
                    )
                  }
                  onCancel={() =>
                    runContractAction(
                      () => supplyContractService.cancel(contract.id, 'Hủy bởi người dùng'),
                      'Không hủy được hợp đồng.',
                    )
                  }
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </MainLayout>
  );
};

function ContractCard({
  contract,
  currentOrgId,
  currentOrgCode,
  currentMspId,
  submitting,
  onUploadDocument,
  onVerifyDocument,
  onRejectDocument,
  onDownloadDocument,
  onSign,
  onActivate,
  onSellExternal,
  onComplete,
  onCancel,
}: {
  contract: SupplyContract;
  currentOrgId?: string;
  currentOrgCode?: string;
  currentMspId?: string;
  submitting: boolean;
  onUploadDocument: (contractId: string, file?: File) => void;
  onVerifyDocument: (document: ContractDocument) => void;
  onRejectDocument: (document: ContractDocument) => void;
  onDownloadDocument: (document: ContractDocument) => void;
  onSign: () => void;
  onActivate: () => void;
  onSellExternal: () => void;
  onComplete: () => void;
  onCancel: () => void;
}) {
  const isExternalContract = contract.externalCounterparty;
  const canReviewExternal = isExternalContract && currentMspId === 'RegulatorOrgMSP';
  const isCurrentOrgParty =
    (Boolean(currentOrgId) && [contract.fromOrgId, contract.toOrgId].includes(currentOrgId || '')) ||
    (Boolean(currentOrgCode) && [contract.fromOrgCode, contract.toOrgCode].includes(currentOrgCode || ''));
  const signedByCurrentOrg = contract.signatures.some(
    (signature) => signature.signerOrgCode === currentOrgCode,
  );
  const mutable = !['COMPLETED', 'CANCELLED'].includes(contract.contractStatus);
  const canSign = mutable && !isExternalContract && isCurrentOrgParty && !signedByCurrentOrg;
  const canActivate =
    (isCurrentOrgParty || canReviewExternal) &&
    (contract.contractStatus === 'SIGNED' ||
      (isExternalContract && ['DRAFT', 'PARTIALLY_SIGNED'].includes(contract.contractStatus)));
  const canSellExternal =
    isExternalContract && (isCurrentOrgParty || canReviewExternal) && contract.contractStatus === 'ACTIVE';
  const canComplete = !isExternalContract && isCurrentOrgParty && contract.contractStatus === 'ACTIVE';

  return (
    <article className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-base font-black text-emerald-300">{contract.contractCode}</p>
            <StatusBadge status={contract.contractStatus} />
            <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-300">
              {contract.contractType}
            </span>
          </div>
          <p className="mt-2 text-sm text-slate-300">
            Lô {contract.batchId}: {contract.fromOrgCode} -&gt;{' '}
            {isExternalContract ? contract.externalCounterpartyName : contract.toOrgCode}
            {contract.transportOrgCode ? ` qua ${contract.transportOrgCode}` : ''}
          </p>
          <p className="mt-1 break-all text-xs text-slate-500">Hash: {contract.contractHash}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canSign && (
            <ActionButton icon={PenLine} label="Ký" disabled={submitting} onClick={onSign} />
          )}
          {canActivate && (
            <ActionButton
              icon={ShieldCheck}
              label="Activate"
              disabled={submitting}
              onClick={onActivate}
            />
          )}
          {canSellExternal && (
            <ActionButton
              icon={ShieldCheck}
              label="Bán ngoài"
              disabled={submitting}
              onClick={onSellExternal}
            />
          )}
          {canComplete && (
            <ActionButton
              icon={CheckCircle2}
              label="Hoàn tất"
              disabled={submitting}
              onClick={onComplete}
            />
          )}
          {mutable && (isCurrentOrgParty || canReviewExternal) && (
            <ActionButton icon={XCircle} label="Hủy" disabled={submitting} onClick={onCancel} />
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-4">
        <InfoPanel title="Điều khoản">
          {isExternalContract && (
            <div className="mb-3 rounded-lg border border-amber-500/20 bg-amber-500/10 p-2 text-xs text-amber-100">
              <p className="font-bold">{contract.externalCounterpartyName}</p>
              <p>MST: {contract.externalCounterpartyTaxCode || 'Chưa có'}</p>
              <p>{contract.externalCounterpartyAddress}</p>
            </div>
          )}
          <ContractTermsList terms={contract.terms} />
        </InfoPanel>

        <InfoPanel title="Chữ ký">
          {isExternalContract ? (
            <p className="text-xs text-slate-500">
              Đối tác ngoài ký trên bản giấy; hệ thống lưu bản upload và chữ ký số của tổ chức nội bộ.
            </p>
          ) : contract.signatures.length === 0 ? (
            <p className="text-xs text-slate-500">Chưa có chữ ký.</p>
          ) : (
            contract.signatures.map((signature) => (
              <p key={signature.id} className="text-xs text-slate-300">
                {signature.signerOrgCode} - {signature.signerEmail}
              </p>
            ))
          )}
        </InfoPanel>

        <InfoPanel title="Bản giấy">
          <label className="mb-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-bold text-slate-200 hover:border-emerald-500/60">
            <FileUp size={15} />
            Upload
            <input
              type="file"
              className="hidden"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(event) => onUploadDocument(contract.id, event.target.files?.[0])}
            />
          </label>
          {contract.documents.length === 0 ? (
            <p className="text-xs text-slate-500">Chưa upload tài liệu.</p>
          ) : (
            <div className="space-y-2">
              {contract.documents.map((document) => (
                <DocumentRow
                  key={document.id}
                  document={document}
                  currentOrgId={currentOrgId}
                  uploadedByCurrentOrg={document.uploadedByOrgCode === currentOrgCode}
                  allowSelfReview={isExternalContract}
                  onVerify={() => onVerifyDocument(document)}
                  onReject={() => onRejectDocument(document)}
                  onDownload={() => onDownloadDocument(document)}
                />
              ))}
            </div>
          )}
        </InfoPanel>

        <InfoPanel title="Ledger event">
          {contract.ledgerEvents.slice(-4).map((event) => (
            <p key={event.id} className="text-xs text-slate-300">
              {event.eventType} <span className="text-slate-500">({event.syncStatus})</span>
            </p>
          ))}
        </InfoPanel>
      </div>
    </article>
  );
}

function DocumentRow({
  document,
  currentOrgId,
  uploadedByCurrentOrg,
  allowSelfReview,
  onVerify,
  onReject,
  onDownload,
}: {
  document: ContractDocument;
  currentOrgId?: string;
  uploadedByCurrentOrg: boolean;
  allowSelfReview: boolean;
  onVerify: () => void;
  onReject: () => void;
  onDownload: () => void;
}) {
  const canReview =
    Boolean(currentOrgId) &&
    (!uploadedByCurrentOrg || allowSelfReview) &&
    document.verificationStatus === 'PENDING';
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950 p-2">
      <button
        type="button"
        onClick={onDownload}
        className="block max-w-full truncate text-left text-xs font-bold text-cyan-300 hover:text-cyan-200"
      >
        {document.originalFileName}
      </button>
      <p className="mt-1 text-[11px] text-slate-500">
        {document.verificationStatus} | {document.uploadedByOrgCode}
      </p>
      {canReview && (
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={onVerify}
            className="rounded bg-emerald-500/15 px-2 py-1 text-[11px] font-bold text-emerald-300"
          >
            Xác nhận
          </button>
          <button
            type="button"
            onClick={onReject}
            className="rounded bg-rose-500/15 px-2 py-1 text-[11px] font-bold text-rose-300"
          >
            Từ chối
          </button>
        </div>
      )}
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 outline-none focus:border-emerald-500"
      >
        {children}
      </select>
    </label>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 outline-none placeholder:text-slate-600 focus:border-emerald-500"
      />
    </label>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </span>
      <textarea
        rows={3}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full resize-none rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm font-semibold text-slate-200 outline-none placeholder:text-slate-600 focus:border-emerald-500"
      />
    </label>
  );
}

function InfoPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
      <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
        <FileCheck2 size={14} /> {title}
      </p>
      {children}
    </div>
  );
}

function ContractTermsList({ terms }: { terms: Record<string, unknown> }) {
  const rows = [
    ['Số lượng/khối lượng', getTermText(terms, 'quantity')],
    ['Đơn giá', getTermText(terms, 'unitPrice')],
    ['Tổng giá trị', getTermText(terms, 'totalValue')],
    ['Thanh toán', getTermText(terms, 'paymentMethod')],
    ['Giao nhận', getTermText(terms, 'deliveryWindow')],
    ['Địa điểm', getTermText(terms, 'deliveryLocation')],
    ['Bảo quản', getTermText(terms, 'storageCondition')],
    ['Chất lượng', getTermText(terms, 'qualityStandard')],
    ['Từ chối', getTermText(terms, 'rejectionPolicy')],
    ['Bồi thường', getTermText(terms, 'penaltyPolicy')],
    ['Ghi chú', getTermText(terms, 'note')],
  ].filter(([, value]) => value);

  if (rows.length === 0) {
    return <p className="text-xs text-slate-500">Chưa có điều khoản chi tiết.</p>;
  }

  return (
    <dl className="space-y-2">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{label}</dt>
          <dd className="mt-0.5 text-xs text-slate-300">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function StatusBadge({ status }: { status: ContractStatus }) {
  const styles: Record<ContractStatus, string> = {
    DRAFT: 'border-slate-600 bg-slate-700/30 text-slate-300',
    PARTIALLY_SIGNED: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    SIGNED: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
    ACTIVE: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    COMPLETED: 'border-blue-500/30 bg-blue-500/10 text-blue-300',
    CANCELLED: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  };
  return (
    <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${styles[status]}`}>
      {statusLabels[status]}
    </span>
  );
}

function ActionButton({
  icon: Icon,
  label,
  disabled,
  onClick,
}: {
  icon: React.ComponentType<{ size?: number }>;
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-bold text-slate-200 hover:border-emerald-500/60 hover:text-emerald-300 disabled:opacity-50"
    >
      <Icon size={14} />
      {label}
    </button>
  );
}

function buildContractTerms(form: ContractTermsForm): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(form)
      .map(([key, value]) => [key, value.trim()])
      .filter(([, value]) => value),
  );
}

function isExternalCounterpartyComplete(form: ExternalCounterpartyForm) {
  return Object.values(form).every((value) => value.trim().length > 0);
}

function getTermText(terms: Record<string, unknown>, key: keyof ContractTermsForm) {
  const value = terms[key];
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  return String(value);
}

function getApiErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object' && 'response' in error) {
    const response = (error as { response?: { data?: { message?: string } } }).response;
    return response?.data?.message || fallback;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}

export default SupplyContractScreen;
