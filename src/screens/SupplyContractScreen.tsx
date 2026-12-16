import {
  CheckCircle2,
  Download,
  Eye,
  FileSignature,
  FileUp,
  Loader2,
  PenLine,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getCurrentUserSession } from '../auth/access-control';
import MainLayout from '../components/layout/MainLayout';
import { notify } from '../components/ui/NotificationHost';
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
  readyStatuses: MeatBatchStatus[];
}

interface ExternalSaleFlowConfig {
  title: string;
  contractType: ContractType;
  readyStatuses: MeatBatchStatus[];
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
  productItems: string;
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
    readyStatuses: ['CREATED', 'RAISING', 'VETERINARY_APPROVED'],
  },
  SlaughterOrgMSP: {
    title: 'Hợp đồng Lò mổ - Siêu thị',
    contractType: 'SLAUGHTER_TO_RETAIL',
    destinationType: 'RETAIL',
    readyStatuses: ['PACKAGED'],
  },
  WholesaleOrgMSP: {
    title: 'Hợp đồng Nhà bán sỉ - Bán lẻ',
    contractType: 'WHOLESALE_TO_RETAIL',
    destinationType: 'RETAIL',
    readyStatuses: ['RECEIVED_BY_WHOLESALE'],
  },
};

const externalFlowByMsp: Record<string, ExternalSaleFlowConfig> = {
  FarmOrgMSP: {
    title: 'Bán ngoài từ Trang trại',
    contractType: 'FARM_TO_EXTERNAL_BUYER',
    readyStatuses: ['CREATED', 'RAISING', 'VETERINARY_APPROVED'],
  },
  SlaughterOrgMSP: {
    title: 'Bán ngoài sau đóng gói',
    contractType: 'SLAUGHTER_TO_EXTERNAL_BUYER',
    readyStatuses: ['PACKAGED'],
  },
  WholesaleOrgMSP: {
    title: 'Bán ngoài từ Nhà bán sỉ',
    contractType: 'WHOLESALE_TO_EXTERNAL_BUYER',
    readyStatuses: ['RECEIVED_BY_WHOLESALE'],
  },
};

const statusLabels: Record<ContractStatus, string> = {
  DRAFT: 'Bản nháp',
  PARTIALLY_SIGNED: 'Ký 1 bên',
  SIGNED: 'Đủ chữ ký',
  ACTIVE: 'Hiệu lực',
  COMPLETED: 'Hoàn tất',
  CANCELLED: 'Đã hủy',
};

const defaultTerms: ContractTermsForm = {
  quantity: '',
  unitPrice: '',
  totalValue: '',
  paymentMethod: 'Chuyển khoản ngân hàng trong vòng 07 ngày kể từ khi nhận đủ hàng và hóa đơn',
  deliveryWindow: 'Trong vòng 24 giờ kể từ thời điểm ký xác nhận hợp đồng',
  deliveryLocation: 'Kho tiếp nhận của Bên B theo địa chỉ đăng ký',
  storageCondition: 'Bảo quản lạnh 0°C – 4°C, xe lạnh chuyên dụng đạt chuẩn ATTP',
  qualityStandard: 'Đạt chuẩn VietGAP / HACCP, có giấy kiểm dịch thú y hợp lệ',
  rejectionPolicy: 'Từ chối nhận hàng nếu sai quy cách, quá hạn sử dụng hoặc không đạt nhiệt độ bảo quản',
  penaltyPolicy: 'Phạt 5% giá trị lô hàng vi phạm và bồi thường 100% thiệt hại thực tế',
  note: 'Hai bên cam kết tuân thủ quy định an toàn thực phẩm và truy xuất nguồn gốc TraceTrust.',
  productItems: '',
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

  const [activeTab, setActiveTab] = useState<'list' | 'create'>('list');
  const [createMode, setCreateMode] = useState<'internal' | 'external'>('internal');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [viewingContractId, setViewingContractId] = useState<string | null>(null);
  const [signingContract, setSigningContract] = useState<SupplyContract | null>(null);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string>('');
  const [signerName, setSignerName] = useState<string>('');
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingSigRef = useRef(false);
  const [smartCaSession, setSmartCaSession] = useState<{
    transactionId: string;
    tranCode: string;
    serialNumber: string;
    mode: string;
    deeplinkUrl: string;
  } | null>(null);

  const [contracts, setContracts] = useState<SupplyContract[]>([]);
  const [batches, setBatches] = useState<MeatBatch[]>([]);
  const [destinationOrganizations, setDestinationOrganizations] = useState<Organization[]>([]);
  const [transportOrganizations, setTransportOrganizations] = useState<Organization[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [selectedToOrgId, setSelectedToOrgId] = useState('');
  const [selectedTransportOrgId, setSelectedTransportOrgId] = useState('');
  const [contractCode, setContractCode] = useState('');
  const [requiresPaperDocument] = useState(false);
  const [termsForm, setTermsForm] = useState<ContractTermsForm>(defaultTerms);
  const [cutRows, setCutRows] = useState<
    Array<{ id: string; cutType: string; spec: string; quantity: string; unitPrice: string }>
  >([{ id: 'cut-1', cutType: '', spec: '', quantity: '', unitPrice: '' }]);
  const isSlaughter = session?.fabricMspId === 'SlaughterOrgMSP';
  const [externalCounterpartyForm, setExternalCounterpartyForm] =
    useState<ExternalCounterpartyForm>(defaultExternalCounterparty);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const canCreateContract = Boolean(flowConfig);
  const canCreateExternalSaleContract = Boolean(externalFlowConfig);
  const canCreateAny = canCreateContract || canCreateExternalSaleContract;

  const sortedContracts = useMemo(
    () =>
      [...contracts].sort((left, right) =>
        (right.issuedAt || '').localeCompare(left.issuedAt || ''),
      ),
    [contracts],
  );

  const filteredContracts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedContracts.filter((c) => {
      if (statusFilter !== 'ALL' && c.contractStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        c.contractCode.toLowerCase().includes(q) ||
        c.batchId.toLowerCase().includes(q) ||
        c.fromOrgCode.toLowerCase().includes(q) ||
        (c.toOrgCode || '').toLowerCase().includes(q)
      );
    });
  }, [sortedContracts, searchQuery, statusFilter]);

  const viewingContract = useMemo(
    () => sortedContracts.find((c) => c.id === viewingContractId) || null,
    [sortedContracts, viewingContractId],
  );

  const internalReadyBatches = useMemo(() => {
    if (!flowConfig) return batches;
    return batches.filter((batch) => flowConfig.readyStatuses.includes(batch.status));
  }, [batches, flowConfig]);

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
        const readyList = flowConfig
          ? allBatches.filter((b) => flowConfig.readyStatuses.includes(b.status))
          : allBatches;
        setSelectedBatchId((current) =>
          readyList.some((b) => b.batchId === current) ? current : readyList[0]?.batchId || '',
        );
        setSelectedToOrgId((current) =>
          destinationOrgs.some((org) => org.id === current) ? current : '',
        );
        setSelectedTransportOrgId((current) =>
          transportOrgs.some((org) => org.id === current) ? current : '',
        );
      } catch {
        if (mounted) notify.error('Không tải được dữ liệu hợp đồng.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      mounted = false;
    };
  }, [flowConfig]);

  useEffect(() => {
    if (!isSlaughter || !selectedBatchId) return;
    let active = true;
    const selectedBatch = batches.find((b) => b.batchId === selectedBatchId);
    const parsedFromBatch = parsePackagedCutRows(selectedBatch?.packageInfo);
    if (parsedFromBatch.length > 0) {
      setCutRows(parsedFromBatch);
    }

    batchService
      .getBatchDetailFields(selectedBatchId)
      .then((detail) => {
        if (!active || !detail) return;
        if (detail.storageCondition) {
          setTermsForm((prev) => ({ ...prev, storageCondition: detail.storageCondition! }));
        }
        if (parsedFromBatch.length === 0 && (detail.packagingType || detail.packageCount)) {
          setCutRows([
            {
              id: `pkg-${selectedBatchId}`,
              cutType: detail.packagingType || '',
              spec: detail.unitWeightKg ? `Tổng ${detail.unitWeightKg} kg` : 'Khay màng MAP',
              quantity: detail.packageCount || '',
              unitPrice: '',
            },
          ]);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [selectedBatchId, isSlaughter, batches]);

  const refreshContracts = async () => {
    setContracts(await supplyContractService.getMyContracts().catch(() => []));
  };

  const buildMergedTerms = () => {
    const validCuts = cutRows.filter((r) => r.cutType.trim() && r.quantity.trim());
    const merged: ContractTermsForm = { ...termsForm };
    if (isSlaughter && validCuts.length > 0) {
      let grandTotal = 0;
      const lines = validCuts.map((r) => {
        const qty = Number(r.quantity) || 0;
        const price = Number(r.unitPrice) || 0;
        const lineTotal = qty * price;
        grandTotal += lineTotal;
        const specPart = r.spec.trim() ? ` (${r.spec.trim()})` : '';
        const pricePart = price > 0 ? ` · ${price.toLocaleString('vi-VN')} VND = ${lineTotal.toLocaleString('vi-VN')} VND` : '';
        return `${r.cutType.trim()}${specPart}: ${r.quantity.trim()}${pricePart}`;
      });
      merged.productItems = lines.join('; ');
      if (!merged.totalValue.trim() && grandTotal > 0) {
        merged.totalValue = `${grandTotal.toLocaleString('vi-VN')} VND`;
      }
      if (!merged.quantity.trim()) {
        merged.quantity = validCuts.map((r) => `${r.cutType.trim()}: ${r.quantity.trim()}`).join(', ');
      }
    }
    return buildContractTerms(merged);
  };

  const handleCreate = async () => {
    if (!flowConfig || !selectedBatchId || !selectedToOrgId) return;
    setSubmitting(true);
    try {
      await supplyContractService.create({
        contractCode: contractCode.trim() || undefined,
        batchId: selectedBatchId,
        contractType: flowConfig.contractType,
        toOrgId: selectedToOrgId,
        transportOrgId: selectedTransportOrgId || undefined,
        requiresPaperDocument,
        terms: buildMergedTerms(),
      });
      await refreshContracts();
      setContractCode('');
      setActiveTab('list');
      notify.success('Đã tạo hợp đồng bàn giao và sinh mã băm SHA-256.');
    } catch (err) {
      notify.error(getApiErrorMessage(err, 'Không tạo được hợp đồng.'));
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
      setContractCode('');
      setActiveTab('list');
      notify.success('Đã tạo hợp đồng bán ngoài chuỗi.');
    } catch (err) {
      notify.error(getApiErrorMessage(err, 'Không tạo được hợp đồng bán ngoài.'));
    } finally {
      setSubmitting(false);
    }
  };

  const runContractAction = async (
    action: () => Promise<unknown>,
    fallbackMessage: string,
    successMessage?: string,
  ) => {
    setSubmitting(true);
    try {
      await action();
      await refreshContracts();
      if (successMessage) notify.success(successMessage);
    } catch (err) {
      notify.error(getApiErrorMessage(err, fallbackMessage));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadDocument = async (contractId: string, file?: File) => {
    if (!file) return;
    await runContractAction(
      () => supplyContractService.uploadDocument(contractId, 'PAPER_CONTRACT', file),
      'Không upload được bản giấy.',
      'Đã tải lên bản giấy và lưu mã băm SHA-256.',
    );
  };

  const openSmartCaModal = (contract: SupplyContract) => {
    setSigningContract(contract);
    setSmartCaSession(null);
    setSignatureDataUrl('');
    setSignerName(session?.fullName || '');
  };

  const clearSignaturePad = () => {
    const canvas = sigCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    setSignatureDataUrl('');
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const handleSigPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getCanvasPoint(e);
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    isDrawingSigRef.current = true;
  };

  const handleSigPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingSigRef.current) return;
    const ctx = sigCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handleSigPointerUp = () => {
    if (!isDrawingSigRef.current || !sigCanvasRef.current) return;
    isDrawingSigRef.current = false;
    setSignatureDataUrl(sigCanvasRef.current.toDataURL('image/png'));
  };

  const handleInitiateSmartCa = async () => {
    if (!signingContract || !signatureDataUrl || !signerName.trim()) return;
    setSubmitting(true);
    try {
      const res = await supplyContractService.initiateSmartCaSign(signingContract.id);
      setSmartCaSession(res);
      notify.info('Đã gửi yêu cầu ký sang ứng dụng VNPT SmartCA. Vui lòng xác nhận trên điện thoại.');
    } catch (err) {
      notify.error(getApiErrorMessage(err, 'Không khởi tạo được giao dịch VNPT SmartCA.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmSmartCa = async () => {
    if (!signingContract || !smartCaSession) return;
    setSubmitting(true);
    try {
      await supplyContractService.confirmSmartCaSign(
        signingContract.id,
        smartCaSession.transactionId,
        signatureDataUrl || undefined,
        signerName.trim() || undefined,
      );
      await refreshContracts();
      setSigningContract(null);
      setSmartCaSession(null);
      setSignatureDataUrl('');
      setSignerName('');
      notify.success('Đã xác thực chữ ký số VNPT SmartCA thành công!');
    } catch (err) {
      notify.error(
        getApiErrorMessage(
          err,
          'Giao dịch chưa được xác nhận trên ứng dụng VNPT SmartCA. Vui lòng kiểm tra lại.',
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getContractPermissions = (contract: SupplyContract) => {
    const isExternalContract = contract.externalCounterparty;
    const canReviewExternal = isExternalContract && session?.fabricMspId === 'RegulatorOrgMSP';
    const isCurrentOrgParty =
      (Boolean(session?.organizationId) &&
        [contract.fromOrgId, contract.toOrgId].includes(session?.organizationId || '')) ||
      (Boolean(session?.organizationCode) &&
        [contract.fromOrgCode, contract.toOrgCode].includes(session?.organizationCode || ''));
    const signedByCurrentOrg = contract.signatures.some(
      (sig) => sig.signerOrgCode === session?.organizationCode,
    );
    const mutable = !['COMPLETED', 'CANCELLED'].includes(contract.contractStatus);
    return {
      isExternalContract,
      canReviewExternal,
      isCurrentOrgParty,
      signedByCurrentOrg,
      mutable,
      canSign: mutable && !isExternalContract && isCurrentOrgParty && !signedByCurrentOrg,
      canActivate:
        (isCurrentOrgParty || canReviewExternal) &&
        (contract.contractStatus === 'SIGNED' ||
          (isExternalContract && ['DRAFT', 'PARTIALLY_SIGNED'].includes(contract.contractStatus))),
      canSellExternal:
        isExternalContract &&
        (isCurrentOrgParty || canReviewExternal) &&
        contract.contractStatus === 'ACTIVE',
      canComplete: false,
      canCancel: mutable && (isCurrentOrgParty || canReviewExternal),
    };
  };

  return (
    <MainLayout>
      <div className="mx-auto max-w-7xl space-y-5">
        {/* Header + Tabs */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="font-display text-2xl font-bold text-[#111827]">Hợp Đồng Bàn Giao</h1>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab('list')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition ${
                activeTab === 'list'
                  ? 'bg-[#1EB35A] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#111827]'
              }`}
            >
              <FileSignature className="w-4 h-4" />
              <span>Danh sách hợp đồng ({sortedContracts.length})</span>
            </button>
            {canCreateAny && (
              <button
                type="button"
                onClick={() => setActiveTab('create')}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition ${
                  activeTab === 'create'
                    ? 'bg-[#1EB35A] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#111827]'
                }`}
              >
                <Plus className="w-4 h-4" />
                <span>Tạo hợp đồng</span>
              </button>
            )}
          </div>
        </div>

        {/* TAB 1: DATA TABLE */}
        {activeTab === 'list' && (
          <section className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            {/* Filter Bar */}
            <div className="p-4 border-b border-slate-100 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full lg:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm mã hợp đồng, mã lô..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 outline-none focus:bg-white focus:border-[#1EB35A]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(['ALL', 'DRAFT', 'PARTIALLY_SIGNED', 'SIGNED', 'ACTIVE', 'COMPLETED'] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                        statusFilter === st
                          ? 'bg-[#E8F8EE] text-[#148A43] border border-[#BBF7D0]'
                          : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {st === 'ALL' ? 'Tất cả' : statusLabels[st]}
                    </button>
                  ),
                )}
              </div>
            </div>

            {loading ? (
              <div className="py-12 text-center text-sm text-slate-500">Đang tải hợp đồng...</div>
            ) : filteredContracts.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Chưa có hợp đồng phù hợp.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Mã hợp đồng</th>
                      <th className="py-3 px-4">Lô hàng</th>
                      <th className="py-3 px-4">Các bên</th>
                      <th className="py-3 px-4">Chữ ký</th>
                      <th className="py-3 px-4">Trạng thái</th>
                      <th className="py-3 px-4 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredContracts.map((contract) => {
                      const perms = getContractPermissions(contract);
                      const sigCount = contract.signatures.length;
                      return (
                        <tr key={contract.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="font-mono font-bold text-[#148A43]">
                              {contract.contractCode}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {formatContractType(contract.contractType)}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono font-semibold text-slate-800">
                            {contract.batchId}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700">
                            <span className="font-semibold">{contract.fromOrgCode}</span> →{' '}
                            <span className="font-semibold">
                              {perms.isExternalContract
                                ? contract.externalCounterpartyName
                                : contract.toOrgCode}
                            </span>
                            {contract.transportOrgCode && (
                              <div className="text-[11px] text-slate-400">
                                VC: {contract.transportOrgCode}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            {perms.isExternalContract ? (
                              <span className="text-slate-500">Bản giấy</span>
                            ) : (
                              <span
                                className={`inline-flex items-center rounded-md px-2 py-0.5 font-semibold ${
                                  sigCount >= 2
                                    ? 'bg-[#E8F8EE] text-[#148A43]'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {sigCount}/2 bên
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <StatusBadge status={contract.contractStatus} />
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setViewingContractId(contract.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Xem</span>
                              </button>
                              {perms.canSign && (
                                <button
                                  type="button"
                                  disabled={submitting}
                                  onClick={() => openSmartCaModal(contract)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#1EB35A] px-2.5 py-1.5 font-semibold text-white hover:bg-[#16A34A] disabled:opacity-50"
                                >
                                  <PenLine className="w-3.5 h-3.5" />
                                  <span>Ký</span>
                                </button>
                              )}
                              {perms.canActivate && (
                                <button
                                  type="button"
                                  disabled={submitting}
                                  onClick={() =>
                                    runContractAction(
                                      () => supplyContractService.activate(contract.id),
                                      'Không kích hoạt được hợp đồng.',
                                      'Hợp đồng đã có hiệu lực (ACTIVE)!',
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                >
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                  <span>Kích hoạt</span>
                                </button>
                              )}
                              {perms.canSellExternal && (
                                <button
                                  type="button"
                                  disabled={submitting}
                                  onClick={() =>
                                    runContractAction(
                                      () =>
                                        supplyContractService.sellExternal(
                                          contract.id,
                                          'Bán ra ngoài hệ thống',
                                        ),
                                      'Không thể đóng chuỗi bán ngoài.',
                                      'Đã xác nhận bán ngoài chuỗi.',
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1.5 font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
                                >
                                  <span>Bán ngoài</span>
                                </button>
                              )}
                              {perms.canComplete && (
                                <button
                                  type="button"
                                  disabled={submitting}
                                  onClick={() =>
                                    runContractAction(
                                      () => supplyContractService.complete(contract.id),
                                      'Không hoàn tất được hợp đồng.',
                                      'Hợp đồng đã hoàn tất!',
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#BBF7D0] bg-[#E8F8EE] px-2.5 py-1.5 font-semibold text-[#148A43] hover:bg-[#D1FAE5] disabled:opacity-50"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Hoàn tất</span>
                                </button>
                              )}
                              {perms.canCancel && (
                                <button
                                  type="button"
                                  disabled={submitting}
                                  onClick={() =>
                                    runContractAction(
                                      () =>
                                        supplyContractService.cancel(
                                          contract.id,
                                          'Hủy bởi tổ chức liên quan',
                                        ),
                                      'Không hủy được hợp đồng.',
                                      'Đã hủy hợp đồng.',
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 font-semibold text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>Hủy</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* TAB 2: CREATE CONTRACT */}
        {activeTab === 'create' && canCreateAny && (
          <div className="space-y-5">
            {canCreateContract && canCreateExternalSaleContract && (
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
                <button
                  type="button"
                  onClick={() => setCreateMode('internal')}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
                    createMode === 'internal'
                      ? 'bg-[#E8F8EE] text-[#148A43]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Hợp đồng nội bộ
                </button>
                <button
                  type="button"
                  onClick={() => setCreateMode('external')}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
                    createMode === 'external'
                      ? 'bg-amber-50 text-amber-800'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Bán ngoài chuỗi
                </button>
              </div>
            )}

            {createMode === 'internal' && flowConfig && (
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <h2 className="text-base font-bold text-[#111827]">{flowConfig.title}</h2>
                  <span className="rounded-full bg-[#E8F8EE] px-3 py-1 text-xs font-semibold text-[#148A43]">
                    {formatContractType(flowConfig.contractType)}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                  <TextField
                    label="Mã hợp đồng"
                    value={contractCode}
                    onChange={setContractCode}
                    placeholder="Tự sinh nếu bỏ trống"
                  />
                  <SelectField label="Lô hàng" value={selectedBatchId} onChange={setSelectedBatchId}>
                    {internalReadyBatches.length === 0 ? (
                      <option value="">-- Chưa có lô sẵn sàng --</option>
                    ) : (
                      internalReadyBatches.map((batch) => (
                        <option key={batch.batchId} value={batch.batchId}>
                          {batch.batchId} - {batch.animalType} ({batch.status})
                        </option>
                      ))
                    )}
                  </SelectField>
                  <SelectField label="Bên nhận" value={selectedToOrgId} onChange={setSelectedToOrgId}>
                    <option value="">-- Chọn bên nhận --</option>
                    {destinationOrganizations.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.code} - {org.name}
                      </option>
                    ))}
                  </SelectField>
                  <SelectField
                    label="Đơn vị vận chuyển"
                    value={selectedTransportOrgId}
                    onChange={setSelectedTransportOrgId}
                  >
                    <option value="">-- Chọn đơn vị vận chuyển --</option>
                    {transportOrganizations.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.code} - {org.name}
                      </option>
                    ))}
                  </SelectField>
                </div>

                {isSlaughter ? (
                  <CutItemsTable rows={cutRows} setRows={setCutRows} />
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <TextField
                      label="Số lượng / khối lượng"
                      value={termsForm.quantity}
                      onChange={(value) => setTermsForm((c) => ({ ...c, quantity: value }))}
                      placeholder="VD: 500 kg"
                    />
                    <TextField
                      label="Đơn giá"
                      value={termsForm.unitPrice}
                      onChange={(value) => setTermsForm((c) => ({ ...c, unitPrice: value }))}
                      placeholder="VD: 120.000 VND/kg"
                    />
                    <TextField
                      label="Tổng giá trị"
                      value={termsForm.totalValue}
                      onChange={(value) => setTermsForm((c) => ({ ...c, totalValue: value }))}
                      placeholder="VD: 60.000.000 VND"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <TextField
                    label="Phương thức thanh toán"
                    value={termsForm.paymentMethod}
                    onChange={(value) => setTermsForm((c) => ({ ...c, paymentMethod: value }))}
                  />
                  <TextField
                    label="Thời gian giao nhận"
                    value={termsForm.deliveryWindow}
                    onChange={(value) => setTermsForm((c) => ({ ...c, deliveryWindow: value }))}
                  />
                  <TextField
                    label="Địa điểm giao nhận"
                    value={termsForm.deliveryLocation}
                    onChange={(value) => setTermsForm((c) => ({ ...c, deliveryLocation: value }))}
                    placeholder="Kho/bến nhận hàng"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <TextAreaField
                    label="Điều kiện bảo quản"
                    value={termsForm.storageCondition}
                    onChange={(value) => setTermsForm((c) => ({ ...c, storageCondition: value }))}
                  />
                  <TextAreaField
                    label="Tiêu chuẩn chất lượng"
                    value={termsForm.qualityStandard}
                    onChange={(value) => setTermsForm((c) => ({ ...c, qualityStandard: value }))}
                  />
                  <TextAreaField
                    label="Điều kiện từ chối"
                    value={termsForm.rejectionPolicy}
                    onChange={(value) => setTermsForm((c) => ({ ...c, rejectionPolicy: value }))}
                  />
                  <TextAreaField
                    label="Phạt vi phạm / bồi thường"
                    value={termsForm.penaltyPolicy}
                    onChange={(value) => setTermsForm((c) => ({ ...c, penaltyPolicy: value }))}
                  />
                  <div className="md:col-span-2">
                    <TextAreaField
                      label="Ghi chú"
                      value={termsForm.note}
                      onChange={(value) => setTermsForm((c) => ({ ...c, note: value }))}
                      placeholder="Thông tin bổ sung hai bên cần xác nhận"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={handleCreate}
                    disabled={submitting || loading || !selectedBatchId || !selectedToOrgId}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1EB35A] hover:bg-[#16A34A] px-5 py-2.5 text-sm font-semibold text-white transition disabled:opacity-45"
                  >
                    {submitting ? <Loader2 size={16} className="animate-spin" /> : <FileSignature size={16} />}
                    <span>Tạo Hợp Đồng</span>
                  </button>
                </div>
              </section>
            )}

            {createMode === 'external' && externalFlowConfig && (
              <section className="rounded-xl border border-amber-200 bg-white p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <h2 className="text-base font-bold text-[#111827]">{externalFlowConfig.title}</h2>
                  <span className="rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-semibold text-amber-800">
                    {formatContractType(externalFlowConfig.contractType)}
                  </span>
                </div>

                {isSlaughter && <CutItemsTable rows={cutRows} setRows={setCutRows} />}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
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
                    onChange={(value) => setExternalCounterpartyForm((c) => ({ ...c, name: value }))}
                  />
                  <TextField
                    label="Mã số thuế"
                    value={externalCounterpartyForm.taxCode}
                    onChange={(value) => setExternalCounterpartyForm((c) => ({ ...c, taxCode: value }))}
                  />
                  <TextField
                    label="Người đại diện"
                    value={externalCounterpartyForm.representative}
                    onChange={(value) =>
                      setExternalCounterpartyForm((c) => ({ ...c, representative: value }))
                    }
                  />
                  <TextField
                    label="Điện thoại"
                    value={externalCounterpartyForm.phone}
                    onChange={(value) => setExternalCounterpartyForm((c) => ({ ...c, phone: value }))}
                  />
                  <TextField
                    label="Email"
                    value={externalCounterpartyForm.email}
                    onChange={(value) => setExternalCounterpartyForm((c) => ({ ...c, email: value }))}
                  />
                  <div className="md:col-span-2">
                    <TextField
                      label="Địa chỉ"
                      value={externalCounterpartyForm.address}
                      onChange={(value) => setExternalCounterpartyForm((c) => ({ ...c, address: value }))}
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end">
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
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white transition disabled:opacity-45"
                  >
                    {submitting ? <Loader2 size={16} className="animate-spin" /> : <FileSignature size={16} />}
                    <span>Tạo Hợp Đồng Bán Ngoài</span>
                  </button>
                </div>
              </section>
            )}
          </div>
        )}

        {/* DETAIL MODAL */}
        {viewingContract && (
          <ContractDetailModal
            contract={viewingContract}
            currentOrgId={session?.organizationId}
            currentOrgCode={session?.organizationCode}
            perms={getContractPermissions(viewingContract)}
            submitting={submitting}
            onClose={() => setViewingContractId(null)}
            onUploadDocument={handleUploadDocument}
            onVerifyDocument={(doc) =>
              runContractAction(
                () => supplyContractService.verifyDocument(doc.id),
                'Không xác nhận được tài liệu.',
                'Đã xác nhận bản giấy hợp lệ!',
              )
            }
            onRejectDocument={(doc) =>
              runContractAction(
                () => supplyContractService.rejectDocument(doc.id, 'Tài liệu không khớp hợp đồng'),
                'Không từ chối được tài liệu.',
                'Đã từ chối bản giấy.',
              )
            }
            onDownloadDocument={(doc) =>
              runContractAction(
                () => supplyContractService.downloadDocument(doc),
                'Không tải được tài liệu.',
              )
            }
            onSign={() => openSmartCaModal(viewingContract)}
            onActivate={() =>
              runContractAction(
                () => supplyContractService.activate(viewingContract.id),
                'Không kích hoạt được hợp đồng.',
                'Hợp đồng đã có hiệu lực (ACTIVE)!',
              )
            }
          />
        )}

        {/* VNPT SMARTCA SIGNING MODAL */}
        {signingContract && (
          <div className="fixed inset-0 z-[60] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 space-y-4 max-h-[92vh] overflow-y-auto">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F8EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#148A43]">
                    {smartCaSession ? 'Đang chờ xác nhận VNPT SmartCA' : 'Thực hiện ký số hợp đồng'}
                  </span>
                  <h2 className="font-display text-lg font-bold text-slate-900 mt-1.5">
                    Hợp đồng {formatContractType(signingContract.contractType)}
                  </h2>
                  <p className="font-mono text-xs text-slate-500 mt-0.5">{signingContract.contractCode}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSigningContract(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1.5">
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500">Lô hàng:</span>
                  <span className="font-mono font-bold text-slate-800">{signingContract.batchId}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500">Bên giao:</span>
                  <span className="font-semibold text-slate-800 text-right">
                    {signingContract.fromOrgName || signingContract.fromOrgCode}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500">Bên nhận:</span>
                  <span className="font-semibold text-slate-800 text-right">
                    {signingContract.externalCounterparty
                      ? signingContract.externalCounterpartyName
                      : signingContract.toOrgName || signingContract.toOrgCode}
                  </span>
                </div>
                {signingContract.transportOrgCode && (
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500">Vận chuyển:</span>
                    <span className="font-semibold text-slate-800 text-right">
                      {signingContract.transportOrgName || signingContract.transportOrgCode}
                    </span>
                  </div>
                )}
                <div className="pt-1 border-t border-slate-200/80">
                  <span className="text-slate-500 block mb-0.5">Mã băm SHA-256:</span>
                  <span className="font-mono text-[11px] text-[#148A43] break-all">
                    {signingContract.contractHash}
                  </span>
                </div>
              </div>

              {/* Step 1: Read Contract */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#1EB35A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span className="text-sm font-bold text-slate-900">Đọc hợp đồng</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setViewingContractId(signingContract.id);
                    setSigningContract(null);
                  }}
                  className="w-full py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition"
                >
                  Mở lại chi tiết hợp đồng
                </button>
              </div>

              {/* Step 2: VNPT SmartCA Remote Sign */}
              <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4]/60 p-4 space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span className="text-sm font-bold text-slate-900">Ký số VNPT SmartCA</span>
                </div>

                {!smartCaSession ? (
                  <>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-700">
                        Họ tên người đại diện ký *
                      </label>
                      <input
                        type="text"
                        value={signerName}
                        onChange={(e) => setSignerName(e.target.value)}
                        placeholder="VD: Nguyễn Văn A"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#1EB35A] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-700">
                          Vẽ chữ ký tay vào khung bên dưới *
                        </span>
                        <button
                          type="button"
                          onClick={clearSignaturePad}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800"
                        >
                          <RotateCcw className="w-3 h-3" /> Vẽ lại
                        </button>
                      </div>
                      <canvas
                        ref={sigCanvasRef}
                        width={360}
                        height={120}
                        onPointerDown={handleSigPointerDown}
                        onPointerMove={handleSigPointerMove}
                        onPointerUp={handleSigPointerUp}
                        onPointerLeave={handleSigPointerUp}
                        className="w-full h-28 rounded-xl border border-dashed border-slate-300 bg-white touch-none cursor-crosshair"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={submitting || !signatureDataUrl || !signerName.trim()}
                      onClick={handleInitiateSmartCa}
                      className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition disabled:opacity-50 inline-flex items-center justify-center gap-2"
                    >
                      {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <PenLine className="w-4 h-4" />}
                      <span>Ký & gửi yêu cầu VNPT SmartCA</span>
                    </button>
                  </>
                ) : (
                  <div className="space-y-2.5">
                    <div className="rounded-lg bg-white border border-slate-200 p-2.5 text-[11px] space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Mã giao dịch:</span>
                        <span className="font-mono font-bold text-slate-800">{smartCaSession.transactionId}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Chế độ:</span>
                        <span className="font-semibold text-[#148A43]">{smartCaSession.mode}</span>
                      </div>
                    </div>
                    <a
                      href={smartCaSession.deeplinkUrl}
                      className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition inline-flex items-center justify-center gap-2"
                    >
                      <PenLine className="w-4 h-4" />
                      <span>Mở VNPT SmartCA</span>
                    </a>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleConfirmSmartCa}
                      className="w-full py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 transition disabled:opacity-50 inline-flex items-center justify-center gap-2"
                    >
                      {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4 text-[#1EB35A]" />}
                      <span>Tôi đã xác nhận</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

function ContractDetailModal({
  contract,
  currentOrgId,
  currentOrgCode,
  perms,
  submitting,
  onClose,
  onUploadDocument,
  onVerifyDocument,
  onRejectDocument,
  onDownloadDocument,
  onSign,
  onActivate,
}: {
  contract: SupplyContract;
  currentOrgId?: string;
  currentOrgCode?: string;
  perms: {
    isExternalContract: boolean;
    canSign: boolean;
    canActivate: boolean;
  };
  submitting: boolean;
  onClose: () => void;
  onUploadDocument: (contractId: string, file?: File) => void;
  onVerifyDocument: (document: ContractDocument) => void;
  onRejectDocument: (document: ContractDocument) => void;
  onDownloadDocument: (document: ContractDocument) => void;
  onSign: () => void;
  onActivate: () => void;
}) {
  const issuedDateOnly = contract.issuedAt
    ? new Date(contract.issuedAt).toLocaleDateString('vi-VN')
    : '—';
  const fromSig = contract.signatures.find(
    (s) => s.signerOrgCode?.toUpperCase() === contract.fromOrgCode?.toUpperCase(),
  );
  const toSig = contract.signatures.find(
    (s) => s.signerOrgCode?.toUpperCase() === contract.toOrgCode?.toUpperCase(),
  );
  const toOrgDisplay = perms.isExternalContract
    ? contract.externalCounterpartyName || '—'
    : contract.toOrgName || contract.toOrgCode || '—';
  const toCodeDisplay = perms.isExternalContract
    ? contract.externalCounterpartyTaxCode || 'Đối tác ngoài'
    : contract.toOrgCode || '—';
  const termVal = (key: keyof ContractTermsForm, fallback: string) =>
    getTermText(contract.terms, key) || fallback;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 shadow-2xl p-6 space-y-5"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-lg font-bold text-[#148A43] break-all">
                {contract.contractCode}
              </span>
              <StatusBadge status={contract.contractStatus} />
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                {formatContractType(contract.contractType)}
              </span>
            </div>
            <p className="text-xs text-slate-600">
              Lô <strong className="font-mono">{contract.batchId}</strong> · {contract.fromOrgCode} →{' '}
              {perms.isExternalContract ? contract.externalCounterpartyName : contract.toOrgCode}
              {contract.transportOrgCode ? ` (VC: ${contract.transportOrgCode})` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {perms.canSign && (
              <button
                type="button"
                disabled={submitting}
                onClick={onSign}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1EB35A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#16A34A]"
              >
                <PenLine className="w-3.5 h-3.5" /> Ký số
              </button>
            )}
            {perms.canActivate && (
              <button
                type="button"
                disabled={submitting}
                onClick={onActivate}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Kích hoạt
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                supplyContractService.exportPdf(contract.id, {
                  batchId: contract.batchId,
                  fromOrgCode: contract.fromOrgCode,
                  toOrgCode: contract.toOrgCode,
                  externalCounterpartyName: contract.externalCounterpartyName,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-1.5 text-xs font-semibold text-[#148A43] hover:bg-[#DCFCE7]"
            >
              <Download className="w-3.5 h-3.5" /> Xuất PDF
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="w-3.5 h-3.5" /> In
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Official Contract Document Preview (matches exported PDF layout) */}
        <div
          style={{ fontFamily: '"Times New Roman", Times, serif' }}
          className="rounded-xl border border-slate-200 bg-white p-6 md:p-8 shadow-xs text-slate-900 space-y-4 text-[13px] leading-relaxed [&_*]:[font-family:inherit]"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-center">
            <div>
              <p className="font-bold text-[#14532d] uppercase">HỆ THỐNG TRACETRUST</p>
              <p className="font-semibold text-slate-800">Số hợp đồng: {contract.contractCode}</p>
            </div>
            <div>
              <p className="font-bold uppercase">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</p>
              <p className="font-semibold">Độc lập - Tự do - Hạnh phúc</p>
              <div className="mx-auto my-1 w-32 border-b border-slate-400" />
              <p className="italic text-xs text-slate-600">Ngày phát hành: {issuedDateOnly}</p>
            </div>
          </div>

          <div className="text-center pt-1">
            <h3 className="text-base font-bold text-[#14532d] uppercase">
              HỢP ĐỒNG BÀN GIAO HÀNG HÓA CHUỖI CUNG ỨNG
            </h3>
            <p className="italic font-semibold text-xs text-slate-700 mt-0.5">
              (Loại hợp đồng: {formatContractType(contract.contractType)} — Mã lô hàng: {contract.batchId})
            </p>
          </div>

          <div className="italic text-xs text-slate-700 space-y-1">
            <p>- Căn cứ Bộ luật Dân sự số 91/2015/QH13 và Luật Thương mại số 36/2005/QH11;</p>
            <p>- Căn cứ Luật An toàn thực phẩm, Luật Chăn nuôi, Luật Thú y và thỏa thuận xác thực điện tử trên Hệ thống TraceTrust.</p>
            <p className="not-italic pt-1">Hôm nay, ngày {issuedDateOnly}, chúng tôi gồm hai bên tham gia giao dịch dưới đây:</p>
          </div>

          <div className="space-y-1.5">
            <p className="font-bold text-[#14532d] text-xs uppercase">I. BÊN GIAO (BÊN A — ĐƠN VỊ CUNG CẤP)</p>
            <table className="w-full border-collapse border border-slate-300 text-xs">
              <tbody>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-semibold w-56">Tên đơn vị / Tổ chức:</td>
                  <td className="border border-slate-300 px-3 py-1.5">{contract.fromOrgName || contract.fromOrgCode}</td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-semibold">Mã định danh TraceTrust:</td>
                  <td className="border border-slate-300 px-3 py-1.5">{contract.fromOrgCode}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="space-y-1.5">
            <p className="font-bold text-[#14532d] text-xs uppercase">II. BÊN NHẬN (BÊN B — ĐƠN VỊ TIẾP NHẬN)</p>
            <table className="w-full border-collapse border border-slate-300 text-xs">
              <tbody>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-semibold w-56">Thông tin đơn vị tiếp nhận:</td>
                  <td className="border border-slate-300 px-3 py-1.5">{toOrgDisplay}</td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-semibold">Mã định danh / MST:</td>
                  <td className="border border-slate-300 px-3 py-1.5">{toCodeDisplay}</td>
                </tr>
                {perms.isExternalContract && (
                  <tr>
                    <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-semibold">Đại diện & Địa chỉ:</td>
                    <td className="border border-slate-300 px-3 py-1.5">
                      {contract.externalCounterpartyRepresentative} · {contract.externalCounterpartyPhone} · {contract.externalCounterpartyAddress}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="space-y-1.5">
            <p className="font-bold text-[#14532d] text-xs uppercase">ĐIỀU 1. ĐỐI TƯỢNG BÀN GIAO, SỐ LƯỢNG VÀ GIÁ TRỊ HỢP ĐỒNG</p>
            <table className="w-full border-collapse border border-slate-300 text-xs text-center">
              <thead>
                <tr className="bg-[#14532d] text-white">
                  <th className="border border-slate-300 px-2.5 py-1.5">Mã lô hàng (Batch ID)</th>
                  <th className="border border-slate-300 px-2.5 py-1.5">Số lượng / Khối lượng</th>
                  <th className="border border-slate-300 px-2.5 py-1.5">Đơn giá</th>
                  <th className="border border-slate-300 px-2.5 py-1.5">Tổng giá trị hợp đồng</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-300 px-2.5 py-2 font-bold">{contract.batchId}</td>
                  <td className="border border-slate-300 px-2.5 py-2">{termVal('quantity', 'Theo biên bản bàn giao thực tế')}</td>
                  <td className="border border-slate-300 px-2.5 py-2">{termVal('unitPrice', 'Theo thỏa thuận')}</td>
                  <td className="border border-slate-300 px-2.5 py-2">{termVal('totalValue', 'Tính theo sản lượng thực nhận')}</td>
                </tr>
              </tbody>
            </table>
            {getTermText(contract.terms, 'productItems') && (
              <p className="text-xs text-slate-700">
                <strong>Chi tiết mặt hàng / khay thịt:</strong> {getTermText(contract.terms, 'productItems')}
              </p>
            )}
          </div>

          <div className="space-y-1 text-xs">
            <p className="font-bold text-[#14532d] uppercase">ĐIỀU 2. THỜI GIAN, ĐỊA ĐIỂM VÀ ĐƠN VỊ VẬN CHUYỂN</p>
            <p><strong>2.1. Thời gian giao nhận:</strong> {termVal('deliveryWindow', '—')}</p>
            <p><strong>2.2. Địa điểm giao nhận:</strong> {termVal('deliveryLocation', `Tại cơ sở bên nhận (${toOrgDisplay})`)}</p>
            <p>
              <strong>2.3. Đơn vị vận chuyển:</strong>{' '}
              {contract.transportOrgCode
                ? `${contract.transportOrgName || contract.transportOrgCode} (${contract.transportOrgCode})`
                : 'Không chỉ định'}
            </p>
          </div>

          <div className="space-y-1 text-xs">
            <p className="font-bold text-[#14532d] uppercase">ĐIỀU 3. TIÊU CHUẨN CHẤT LƯỢNG VÀ ĐIỀU KIỆN BẢO QUẢN</p>
            <p><strong>3.1. Tiêu chuẩn chất lượng:</strong> {termVal('qualityStandard', '—')}</p>
            <p><strong>3.2. Điều kiện bảo quản:</strong> {termVal('storageCondition', '—')}</p>
          </div>

          <div className="space-y-1 text-xs">
            <p className="font-bold text-[#14532d] uppercase">ĐIỀU 4. PHƯƠNG THỨC THANH TOÁN</p>
            <p><strong>4.1. Phương thức thanh toán:</strong> {termVal('paymentMethod', '—')}</p>
          </div>

          <div className="space-y-1 text-xs">
            <p className="font-bold text-[#14532d] uppercase">ĐIỀU 5. ĐIỀU KIỆN TỪ CHỐI VÀ PHẠT VI PHẠM / BỒI THƯỜNG</p>
            <p><strong>5.1. Điều kiện từ chối tiếp nhận:</strong> {termVal('rejectionPolicy', '—')}</p>
            <p><strong>5.2. Phạt vi phạm và bồi thường:</strong> {termVal('penaltyPolicy', '—')}</p>
          </div>

          <div className="space-y-1 text-xs">
            <p className="font-bold text-[#14532d] uppercase">ĐIỀU 6. GHI CHÚ BỔ SUNG VÀ HIỆU LỰC XÁC THỰC</p>
            <p><strong>6.1. Ghi chú thỏa thuận:</strong> {termVal('note', 'Hai bên cam kết tuân thủ quy trình truy xuất nguồn gốc TraceTrust')}</p>
            <p>
              <strong>6.2. Mã băm xác thực dữ liệu (Contract Hash):</strong>{' '}
              <span className="font-mono text-[11px] text-[#148A43] break-all">{contract.contractHash}</span>
            </p>
          </div>

          {/* 2 Signature Boxes */}
          <div className="grid grid-cols-2 gap-4 pt-3">
            <div className="border border-slate-300 rounded-lg p-3 text-center space-y-1.5 min-h-[130px] flex flex-col justify-between">
              <div>
                <p className="font-bold text-xs uppercase">ĐẠI DIỆN BÊN GIAO (BÊN A)</p>
                <p className="text-[11px] text-slate-500 italic">(Ký số SmartCA & ghi rõ họ tên)</p>
              </div>
              {fromSig?.signatureImageDataUrl ? (
                <img
                  src={fromSig.signatureImageDataUrl}
                  alt="Chữ ký Bên A"
                  className="mx-auto h-14 w-auto object-contain"
                />
              ) : (
                <p className="text-xs italic text-slate-400 py-4">{fromSig ? 'Đã ký số' : 'Chưa ký'}</p>
              )}
              <div className="space-y-0.5">
                {fromSig?.signerName && (
                  <p className="text-xs font-bold text-slate-900">{fromSig.signerName}</p>
                )}
                <p className="text-[11px] text-slate-600">
                  {fromSig ? `${fromSig.signerEmail} · ${formatDateTime(fromSig.signedAt)}` : 'Chưa ký'}
                </p>
              </div>
            </div>

            <div className="border border-slate-300 rounded-lg p-3 text-center space-y-1.5 min-h-[130px] flex flex-col justify-between">
              <div>
                <p className="font-bold text-xs uppercase">ĐẠI DIỆN BÊN NHẬN (BÊN B)</p>
                <p className="text-[11px] text-slate-500 italic">(Ký số SmartCA & ghi rõ họ tên)</p>
              </div>
              {toSig?.signatureImageDataUrl ? (
                <img
                  src={toSig.signatureImageDataUrl}
                  alt="Chữ ký Bên B"
                  className="mx-auto h-14 w-auto object-contain"
                />
              ) : (
                <p className="text-xs italic text-slate-400 py-4">{toSig ? 'Đã ký số' : 'Chưa ký'}</p>
              )}
              <div className="space-y-0.5">
                {toSig?.signerName ? (
                  <p className="text-xs font-bold text-slate-900">{toSig.signerName}</p>
                ) : !toSig && contract.externalCounterparty && contract.externalCounterpartyRepresentative ? (
                  <p className="text-xs font-bold text-slate-900">{contract.externalCounterpartyRepresentative}</p>
                ) : null}
                <p className="text-[11px] text-slate-600">
                  {toSig ? `${toSig.signerEmail} · ${formatDateTime(toSig.signedAt)}` : 'Chưa ký'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Supporting Panels */}
        <div className={`grid grid-cols-1 gap-4 ${perms.isExternalContract ? 'md:grid-cols-2' : ''}`}>

          {perms.isExternalContract && (
            <InfoPanel title="Bản giấy đính kèm">
            <label className="mb-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#1EB35A]">
              <FileUp size={14} />
              <span>Upload bản giấy</span>
              <input
                type="file"
                className="hidden"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(event) => onUploadDocument(contract.id, event.target.files?.[0])}
              />
            </label>
            {contract.documents.length === 0 ? (
              <p className="text-xs text-slate-500">Chưa có tài liệu đính kèm.</p>
            ) : (
              <div className="space-y-2">
                {contract.documents.map((doc) => (
                  <DocumentRow
                    key={doc.id}
                    document={doc}
                    currentOrgId={currentOrgId}
                    uploadedByCurrentOrg={doc.uploadedByOrgCode === currentOrgCode}
                    allowSelfReview={perms.isExternalContract}
                    onVerify={() => onVerifyDocument(doc)}
                    onReject={() => onRejectDocument(doc)}
                    onDownload={() => onDownloadDocument(doc)}
                  />
                ))}
              </div>
            )}
            </InfoPanel>
          )}

          <InfoPanel title="Nhật ký xác thực">
            {contract.ledgerEvents.length === 0 ? (
              <p className="text-xs text-slate-500">Chưa có sự kiện.</p>
            ) : (
              <div className="space-y-2">
                {contract.ledgerEvents.slice(-5).map((event) => (
                  <div
                    key={event.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-[11px] space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-800">{event.eventType}</span>
                      <span className="text-[10px] font-semibold text-[#148A43]">
                        {event.fabricTxId ? 'Đã đồng bộ Fabric' : 'Lưu chứng thực SHA-256'}
                      </span>
                    </div>
                    {event.actorOrgCode && (
                      <p className="text-slate-600">
                        {event.actorOrgCode} · {event.occurredAt ? formatDateTime(event.occurredAt) : ''}
                      </p>
                    )}
                    {event.payloadHash && (
                      <p className="font-mono text-[10px] text-slate-500 truncate">
                        Hash: {event.payloadHash}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </InfoPanel>
        </div>
      </div>
    </div>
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
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
      <button
        type="button"
        onClick={onDownload}
        className="block max-w-full truncate text-left text-xs font-bold text-[#2563EB] hover:underline"
      >
        {document.originalFileName}
      </button>
      <p className="mt-0.5 text-[11px] text-slate-500">
        {document.verificationStatus} · {document.uploadedByOrgCode}
      </p>
      {document.fileHash && (
        <p className="mt-0.5 font-mono text-[10px] text-slate-500 truncate">
          SHA-256: {document.fileHash}
        </p>
      )}
      {canReview && (
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={onVerify}
            className="rounded bg-[#E8F8EE] px-2.5 py-1 text-[11px] font-bold text-[#148A43]"
          >
            Xác nhận
          </button>
          <button
            type="button"
            onClick={onReject}
            className="rounded bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700"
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
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#1EB35A]"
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
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-[#1EB35A]"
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
        rows={2}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full resize-none rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-[#1EB35A]"
      />
    </label>
  );
}

function InfoPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="mb-2.5 text-xs font-bold uppercase tracking-wide text-slate-500">{title}</p>
      {children}
    </div>
  );
}

function StatusBadge({ status }: { status: ContractStatus }) {
  const styles: Record<ContractStatus, string> = {
    DRAFT: 'bg-slate-100 text-slate-700',
    PARTIALLY_SIGNED: 'bg-amber-50 text-amber-700 border border-amber-200',
    SIGNED: 'bg-blue-50 text-blue-700 border border-blue-200',
    ACTIVE: 'bg-[#E8F8EE] text-[#148A43] border border-[#BBF7D0]',
    COMPLETED: 'bg-emerald-100 text-emerald-800',
    CANCELLED: 'bg-rose-50 text-rose-700 border border-rose-200',
  };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${styles[status]}`}>
      {statusLabels[status]}
    </span>
  );
}

function buildContractTerms(form: ContractTermsForm) {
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
  if (error instanceof Error) return error.message;
  return fallback;
}

function formatContractType(type: ContractType) {
  switch (type) {
    case 'FARM_TO_SLAUGHTER':
      return 'Nông trại → Lò mổ';
    case 'SLAUGHTER_TO_WHOLESALE':
      return 'Lò mổ → Bán buôn';
    case 'SLAUGHTER_TO_RETAIL':
      return 'Lò mổ → Siêu thị';
    case 'WHOLESALE_TO_RETAIL':
      return 'Bán buôn → Bán lẻ';
    case 'FARM_TO_EXTERNAL_BUYER':
      return 'Nông trại → Đối tác ngoài';
    case 'SLAUGHTER_TO_EXTERNAL_BUYER':
      return 'Lò mổ → Đối tác ngoài';
    case 'WHOLESALE_TO_EXTERNAL_BUYER':
      return 'Bán buôn → Đối tác ngoài';
    default:
      return type;
  }
}

function formatDateTime(value?: string) {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString('vi-VN');
}

type CutItemRow = { id: string; cutType: string; spec: string; quantity: string; unitPrice: string };

function CutItemsTable({
  rows,
  setRows,
}: {
  rows: CutItemRow[];
  setRows: React.Dispatch<React.SetStateAction<CutItemRow[]>>;
}) {
  const totalQty = rows.reduce((sum, r) => sum + (Number(r.quantity) || 0), 0);
  const totalValue = rows.reduce((sum, r) => sum + (Number(rowOrZero(r.quantity)) * Number(rowOrZero(r.unitPrice))), 0);

  return (
    <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4]/60 p-4 space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#14532D]">
          Chi tiết mặt hàng / khay thịt & đơn giá (Lò mổ → Siêu thị)
        </span>
        <button
          type="button"
          onClick={() =>
            setRows((prev) => [
              ...prev,
              { id: `cut-${Date.now()}`, cutType: '', spec: '', quantity: '', unitPrice: '' },
            ])
          }
          className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#BBF7D0] px-2.5 py-1 text-xs font-bold text-[#148A43] hover:bg-[#E8F8EE]"
        >
          <Plus className="w-3.5 h-3.5" /> Thêm khay thịt
        </button>
      </div>
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead>
            <tr>
              <th className="px-3 py-2 font-bold">Loại thịt</th>
              <th className="px-3 py-2 font-bold">Quy cách</th>
              <th className="px-3 py-2 font-bold w-28">Số lượng / Khay</th>
              <th className="px-3 py-2 font-bold w-32">Đơn giá (VND)</th>
              <th className="px-3 py-2 font-bold w-32 text-right">Thành tiền</th>
              <th className="px-2 py-2 w-8" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {rows.map((row) => {
              const lineTotal = (Number(row.quantity) || 0) * (Number(row.unitPrice) || 0);
              return (
                <tr key={row.id}>
                  <td className="px-2 py-1.5">
                    <input
                      type="text"
                      value={row.cutType}
                      onChange={(e) =>
                        setRows((prev) =>
                          prev.map((r) => (r.id === row.id ? { ...r, cutType: e.target.value } : r)),
                        )
                      }
                      placeholder="VD: Thịt ba chỉ"
                      className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="text"
                      value={row.spec}
                      onChange={(e) =>
                        setRows((prev) =>
                          prev.map((r) => (r.id === row.id ? { ...r, spec: e.target.value } : r)),
                        )
                      }
                      placeholder="VD: Khay MAP 500g"
                      className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="number"
                      min={1}
                      value={row.quantity}
                      onChange={(e) =>
                        setRows((prev) =>
                          prev.map((r) => (r.id === row.id ? { ...r, quantity: e.target.value } : r)),
                        )
                      }
                      placeholder="200"
                      className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="number"
                      min={0}
                      value={row.unitPrice}
                      onChange={(e) =>
                        setRows((prev) =>
                          prev.map((r) => (r.id === row.id ? { ...r, unitPrice: e.target.value } : r)),
                        )
                      }
                      placeholder="145000"
                      className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono font-bold text-[#148A43]">
                    {lineTotal > 0 ? `${lineTotal.toLocaleString('vi-VN')}đ` : '—'}
                  </td>
                  <td className="px-2 py-1.5 text-center">
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
                        className="text-slate-400 hover:text-rose-600"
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
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/90 border border-[#BBF7D0] px-3 py-2 text-xs">
        <span className="text-slate-600">
          Tổng số lượng: <strong className="text-slate-900">{totalQty.toLocaleString('vi-VN')} khay/đơn vị</strong>
        </span>
        <span className="text-slate-600">
          Tổng giá trị hợp đồng:{' '}
          <strong className="text-[#148A43] text-sm">
            {totalValue > 0 ? `${totalValue.toLocaleString('vi-VN')} VND` : '0 VND'}
          </strong>
        </span>
      </div>
    </div>
  );
}

function rowOrZero(value: string) {
  return Number(value) || 0;
}

function parsePackagedCutRows(packageInfo?: string): CutItemRow[] {
  if (!packageInfo) return [];
  const breakdownPart = packageInfo.split('|')[0]?.trim();
  if (!breakdownPart) return [];

  const rows: CutItemRow[] = [];
  breakdownPart.split(';').forEach((segment, idx) => {
    const trimmed = segment.trim();
    if (!trimmed) return;
    const match = trimmed.match(/^(.+?)\s*\(([^,]+),\s*([\d.]+)\s*kg\s*[×x]\s*(\d+)\s*khay/i);
    if (match) {
      rows.push({
        id: `pkg-${idx}-${Date.now()}`,
        cutType: match[1].trim(),
        spec: `${match[2].trim()} (${match[3]}kg/khay)`,
        quantity: match[4].trim(),
        unitPrice: '',
      });
    }
  });
  return rows;
}

export default SupplyContractScreen;
