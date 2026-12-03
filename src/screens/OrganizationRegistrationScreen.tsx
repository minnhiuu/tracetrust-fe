import {
  Building2,
  CheckCircle2,
  Clock3,
  FileText,
  RefreshCw,
  Search,
  XCircle,
} from 'lucide-react';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import MainLayout from '../components/layout/MainLayout';
import organizationRegistrationService from '../services/organization-registration';
import type {
  OrganizationRegistration,
  OrganizationRegistrationStatus,
  OrganizationType,
  SmartCaStatus,
} from '../types/organization-registration';

type StatusFilter = OrganizationRegistrationStatus | 'ALL';

const statusLabels: Record<OrganizationRegistrationStatus, string> = {
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Đã từ chối',
  NEED_MORE_INFO: 'Cần bổ sung',
};

const typeLabels: Record<OrganizationType, string> = {
  FARM: 'Trang trại',
  VETERINARY: 'Cơ quan thú y',
  TRANSPORT: 'Vận chuyển',
  SLAUGHTER: 'Lò mổ',
  WHOLESALE: 'Bán buôn',
  RETAIL: 'Bán lẻ',
  REGULATOR: 'Cơ quan quản lý',
};

const statusOptions: Array<{ label: string; value: StatusFilter }> = [
  { label: 'Tất cả', value: 'ALL' },
  { label: 'Chờ duyệt', value: 'PENDING' },
  { label: 'Đã duyệt', value: 'APPROVED' },
  { label: 'Đã từ chối', value: 'REJECTED' },
];

export const OrganizationRegistrationScreen: React.FC = () => {
  const [registrations, setRegistrations] = useState<OrganizationRegistration[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('PENDING');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [organizationCode, setOrganizationCode] = useState('');
  const [accountPassword, setAccountPassword] = useState('');
  const [smartCaUserId, setSmartCaUserId] = useState('');
  const [smartCaCertificateSerial, setSmartCaCertificateSerial] = useState('');
  const [smartCaCertificateSubject, setSmartCaCertificateSubject] = useState('');
  const [smartCaCertificateIssuer, setSmartCaCertificateIssuer] = useState('');
  const [smartCaCertificateFingerprint, setSmartCaCertificateFingerprint] = useState('');
  const [smartCaStatus, setSmartCaStatus] = useState<SmartCaStatus | ''>('');
  const [reviewNote, setReviewNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [lastApproved, setLastApproved] = useState<OrganizationRegistration | null>(null);

  const selectedRegistration =
    registrations.find((registration) => registration.id === selectedId) || registrations[0];

  const visibleRegistrations = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    if (!normalizedSearch) return registrations;

    return registrations.filter((registration) =>
      [
        registration.businessName,
        registration.taxCode,
        registration.representativeName,
        registration.representativeEmail,
        registration.organizationType,
        registration.registrationStatus,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(normalizedSearch),
    );
  }, [registrations, searchTerm]);

  useEffect(() => {
    loadRegistrations();
  }, [statusFilter]);

  useEffect(() => {
    if (!selectedRegistration) {
      setSelectedId('');
      return;
    }

    setSelectedId((current) =>
      current && registrations.some((registration) => registration.id === current)
        ? current
        : selectedRegistration.id,
    );
  }, [registrations, selectedRegistration]);

  async function loadRegistrations() {
    setLoading(true);
    setError('');

    try {
      const data = await organizationRegistrationService.getRegistrations(statusFilter);
      setRegistrations(data);
    } catch {
      setError('Không tải được danh sách hồ sơ đăng ký.');
      setRegistrations([]);
    } finally {
      setLoading(false);
    }
  }

  const resetReviewForm = () => {
    setOrganizationCode('');
    setAccountPassword('');
    setSmartCaUserId('');
    setSmartCaCertificateSerial('');
    setSmartCaCertificateSubject('');
    setSmartCaCertificateIssuer('');
    setSmartCaCertificateFingerprint('');
    setSmartCaStatus('');
    setReviewNote('');
  };

  const handleApprove = async () => {
    if (!selectedRegistration || selectedRegistration.registrationStatus !== 'PENDING') return;

    setSubmitting(true);
    setError('');
    try {
      const approved = await organizationRegistrationService.approve({
        id: selectedRegistration.id,
        organizationCode,
        accountPassword,
        smartCaUserId,
        smartCaCertificateSerial,
        smartCaCertificateSubject,
        smartCaCertificateIssuer,
        smartCaCertificateFingerprint,
        smartCaStatus: smartCaStatus || undefined,
        reviewNote,
      });
      setLastApproved(approved);
      resetReviewForm();
      await loadRegistrations();
    } catch {
      setError('Duyệt hồ sơ thất bại. Kiểm tra mã tổ chức/email có bị trùng không.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!selectedRegistration || selectedRegistration.registrationStatus !== 'PENDING') return;
    if (!confirm('Bạn có chắc chắn muốn từ chối hồ sơ đăng ký này?')) return;

    setSubmitting(true);
    setError('');
    try {
      await organizationRegistrationService.reject({
        id: selectedRegistration.id,
        reviewNote,
      });
      setLastApproved(null);
      resetReviewForm();
      await loadRegistrations();
    } catch {
      setError('Từ chối hồ sơ thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Building2 className="text-emerald-400" /> Duyệt Hồ Sơ Doanh Nghiệp
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Regulator kiểm tra hồ sơ, tạo tổ chức và tài khoản đại diện sau khi duyệt.
            </p>
          </div>

          <button
            type="button"
            onClick={loadRegistrations}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:border-emerald-500/60 hover:text-emerald-300 disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Tải lại
          </button>
        </div>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <SummaryTile
            label="Chờ duyệt"
            value={countByStatus(registrations, 'PENDING')}
            tone="text-amber-300"
          />
          <SummaryTile
            label="Đã duyệt"
            value={countByStatus(registrations, 'APPROVED')}
            tone="text-emerald-300"
          />
          <SummaryTile
            label="Từ chối"
            value={countByStatus(registrations, 'REJECTED')}
            tone="text-rose-300"
          />
          <SummaryTile label="Đang xem" value={visibleRegistrations.length} tone="text-blue-300" />
        </section>

        <section className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="space-y-4">
            <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="relative flex-1">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Tìm theo tên, email, mã số thuế..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2.5 pl-9 pr-3 text-sm text-slate-200 outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {statusOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setStatusFilter(option.value)}
                    className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                      statusFilter === option.value
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm font-semibold text-rose-200">
                {error}
              </div>
            )}

            {lastApproved && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-100">
                <p className="font-bold">Đã tạo tổ chức {lastApproved.approvedOrganizationCode}</p>
                <p className="mt-1 text-xs text-emerald-200/80">
                  Tài khoản đại diện: {lastApproved.representativeEmail}
                  {lastApproved.representativeInitialPassword
                    ? ` / mật khẩu tạm: ${lastApproved.representativeInitialPassword}`
                    : ''}
                </p>
                <p className="mt-1 text-xs text-emerald-200/80">
                  Nếu SMTP đang bật, hệ thống đã gửi email thông tin đăng nhập cho khách hàng.
                </p>
              </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
              <div className="grid grid-cols-[minmax(220px,1.5fr)_140px_120px_130px] gap-3 border-b border-slate-800 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                <span>Doanh nghiệp</span>
                <span>Loại</span>
                <span>Trạng thái</span>
                <span>Ngày gửi</span>
              </div>

              {loading && (
                <div className="p-6 text-sm text-slate-400">Đang tải danh sách hồ sơ...</div>
              )}

              {!loading && visibleRegistrations.length === 0 && (
                <div className="p-8 text-center text-sm text-slate-400">
                  Chưa có hồ sơ nào phù hợp bộ lọc hiện tại.
                </div>
              )}

              {!loading &&
                visibleRegistrations.map((registration) => (
                  <button
                    key={registration.id}
                    type="button"
                    onClick={() => setSelectedId(registration.id)}
                    className={`grid w-full grid-cols-[minmax(220px,1.5fr)_140px_120px_130px] gap-3 border-b border-slate-900 px-4 py-4 text-left text-sm transition-colors last:border-b-0 ${
                      selectedRegistration?.id === registration.id
                        ? 'bg-emerald-500/10'
                        : 'hover:bg-slate-900/80'
                    }`}
                  >
                    <span>
                      <span className="block font-bold text-slate-100">
                        {registration.businessName}
                      </span>
                      <span className="mt-1 block text-xs text-slate-500">
                        {registration.representativeEmail}
                      </span>
                    </span>
                    <span className="text-slate-300">
                      {typeLabels[registration.organizationType]}
                    </span>
                    <StatusBadge status={registration.registrationStatus} />
                    <span className="text-xs text-slate-400">
                      {formatDate(registration.submittedAt)}
                    </span>
                  </button>
                ))}
            </div>
          </div>

          <aside className="rounded-2xl border border-slate-800 bg-slate-950 p-5">
            {selectedRegistration ? (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      Hồ sơ đang chọn
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-white">
                      {selectedRegistration.businessName}
                    </h2>
                  </div>
                  <StatusBadge status={selectedRegistration.registrationStatus} />
                </div>

                <div className="grid grid-cols-1 gap-3 text-sm">
                  <DetailItem label="Loại tổ chức" value={typeLabels[selectedRegistration.organizationType]} />
                  <DetailItem label="Mã số thuế / mã cơ sở" value={selectedRegistration.taxCode} />
                  <DetailItem label="Địa chỉ" value={selectedRegistration.address} />
                  <DetailItem label="Người đại diện" value={selectedRegistration.representativeName} />
                  <DetailItem label="Email đại diện" value={selectedRegistration.representativeEmail} />
                  <DetailItem label="Số điện thoại" value={selectedRegistration.representativePhone} />
                  <DetailItem label="SmartCA user id" value={selectedRegistration.smartCaUserId} />
                  <DetailItem
                    label="Serial chứng thư"
                    value={selectedRegistration.smartCaCertificateSerial}
                  />
                  <DetailItem
                    label="Subject chứng thư"
                    value={selectedRegistration.smartCaCertificateSubject}
                  />
                  <DetailItem label="Trạng thái SmartCA" value={selectedRegistration.smartCaStatus} />
                  <DetailItem label="Ghi chú đăng ký" value={selectedRegistration.note} />
                </div>

                {selectedRegistration.businessLicenseUrl && (
                  <a
                    href={selectedRegistration.businessLicenseUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-bold text-blue-300 hover:border-blue-500/60"
                  >
                    <FileText size={15} />
                    Xem giấy phép
                  </a>
                )}

                {selectedRegistration.registrationStatus === 'PENDING' ? (
                  <div className="space-y-3 border-t border-slate-800 pt-5">
                    <div>
                      <label
                        htmlFor="organizationCode"
                        className="mb-1 block text-xs font-semibold text-slate-400"
                      >
                        Mã tổ chức khi duyệt
                      </label>
                      <input
                        id="organizationCode"
                        value={organizationCode}
                        onChange={(event) => setOrganizationCode(event.target.value)}
                        placeholder="Bỏ trống để tự sinh"
                        className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="accountPassword"
                        className="mb-1 block text-xs font-semibold text-slate-400"
                      >
                        Mật khẩu tạm cho tài khoản đại diện
                      </label>
                      <input
                        id="accountPassword"
                        value={accountPassword}
                        onChange={(event) => setAccountPassword(event.target.value)}
                        placeholder="Bỏ trống dùng Org@123456"
                        className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                        VNPT SmartCA sandbox
                      </h3>
                      <div className="mt-3 grid grid-cols-1 gap-3">
                        <input
                          value={smartCaUserId}
                          onChange={(event) => setSmartCaUserId(event.target.value)}
                          placeholder={selectedRegistration.smartCaUserId || 'SmartCA user id'}
                          className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-emerald-500"
                        />
                        <input
                          value={smartCaCertificateSerial}
                          onChange={(event) => setSmartCaCertificateSerial(event.target.value)}
                          placeholder={
                            selectedRegistration.smartCaCertificateSerial || 'Serial chứng thư'
                          }
                          className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-emerald-500"
                        />
                        <input
                          value={smartCaCertificateSubject}
                          onChange={(event) => setSmartCaCertificateSubject(event.target.value)}
                          placeholder={
                            selectedRegistration.smartCaCertificateSubject || 'Subject chứng thư'
                          }
                          className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-emerald-500"
                        />
                        <input
                          value={smartCaCertificateIssuer}
                          onChange={(event) => setSmartCaCertificateIssuer(event.target.value)}
                          placeholder="Issuer chứng thư"
                          className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-emerald-500"
                        />
                        <input
                          value={smartCaCertificateFingerprint}
                          onChange={(event) => setSmartCaCertificateFingerprint(event.target.value)}
                          placeholder="SHA-256 fingerprint"
                          className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-emerald-500"
                        />
                        <select
                          value={smartCaStatus}
                          onChange={(event) =>
                            setSmartCaStatus(event.target.value as SmartCaStatus | '')
                          }
                          className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-emerald-500"
                        >
                          <option value="">Tự xác định</option>
                          <option value="NOT_LINKED">NOT_LINKED</option>
                          <option value="PENDING_LINK">PENDING_LINK</option>
                          <option value="LINKED">LINKED</option>
                          <option value="VERIFIED">VERIFIED</option>
                          <option value="REVOKED">REVOKED</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="reviewNote"
                        className="mb-1 block text-xs font-semibold text-slate-400"
                      >
                        Ghi chú duyệt/từ chối
                      </label>
                      <textarea
                        id="reviewNote"
                        rows={3}
                        value={reviewNote}
                        onChange={(event) => setReviewNote(event.target.value)}
                        className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={handleApprove}
                        disabled={submitting}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-black text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
                      >
                        <CheckCircle2 size={17} />
                        Duyệt
                      </button>
                      <button
                        type="button"
                        onClick={handleReject}
                        disabled={submitting}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm font-black text-rose-300 hover:bg-rose-500/20 disabled:opacity-60"
                      >
                        <XCircle size={17} />
                        Từ chối
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 border-t border-slate-800 pt-5 text-sm">
                    <DetailItem label="Người duyệt" value={selectedRegistration.reviewedByEmail} />
                    <DetailItem label="Ngày duyệt" value={formatDate(selectedRegistration.reviewedAt)} />
                    <DetailItem label="Ghi chú xét duyệt" value={selectedRegistration.reviewNote} />
                    <DetailItem
                      label="Tổ chức đã tạo"
                      value={selectedRegistration.approvedOrganizationCode}
                    />
                    <DetailItem label="Fabric MSP" value={selectedRegistration.approvedFabricMspId} />
                    <DetailItem label="SmartCA user id" value={selectedRegistration.smartCaUserId} />
                    <DetailItem label="Serial chứng thư" value={selectedRegistration.smartCaCertificateSerial} />
                    <DetailItem label="Fingerprint" value={selectedRegistration.smartCaCertificateFingerprint} />
                  </div>
                )}
              </div>
            ) : (
              <div className="flex min-h-[360px] items-center justify-center text-center text-sm text-slate-500">
                Chọn một hồ sơ để xem chi tiết xét duyệt.
              </div>
            )}
          </aside>
        </section>
      </div>
    </MainLayout>
  );
};

function SummaryTile({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <article className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</p>
      <strong className={`mt-2 block text-2xl ${tone}`}>{value}</strong>
    </article>
  );
}

function StatusBadge({ status }: { status: OrganizationRegistrationStatus }) {
  const styles: Record<OrganizationRegistrationStatus, string> = {
    PENDING: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    APPROVED: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    REJECTED: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
    NEED_MORE_INFO: 'border-blue-500/30 bg-blue-500/10 text-blue-300',
  };

  const Icon = status === 'PENDING' ? Clock3 : status === 'APPROVED' ? CheckCircle2 : XCircle;

  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${styles[status]}`}
    >
      <Icon size={13} />
      {statusLabels[status]}
    </span>
  );
}

function DetailItem({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-xs font-semibold text-slate-500">{label}</p>
      <p className="mt-0.5 break-words text-slate-200">{value || 'Chưa có dữ liệu'}</p>
    </div>
  );
}

function countByStatus(
  registrations: OrganizationRegistration[],
  status: OrganizationRegistrationStatus,
) {
  return registrations.filter((registration) => registration.registrationStatus === status).length;
}

function formatDate(value?: string | null) {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

export default OrganizationRegistrationScreen;
