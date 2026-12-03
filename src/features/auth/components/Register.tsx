import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  FileText,
  Loader2,
  Mail,
  MapPin,
  Phone,
  UserRound,
} from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import organizationRegistrationService from '../../../services/organization-registration';
import type {
  CreateOrganizationRegistrationPayload,
  OrganizationRegistration,
  OrganizationType,
} from '../../../types/organization-registration';

const organizationTypeOptions: Array<{ value: OrganizationType; label: string }> = [
  { value: 'FARM', label: 'Trang trại' },
  { value: 'VETERINARY', label: 'Cơ quan thú y' },
  { value: 'TRANSPORT', label: 'Đơn vị vận chuyển' },
  { value: 'SLAUGHTER', label: 'Lò mổ' },
  { value: 'WHOLESALE', label: 'Bán buôn' },
  { value: 'RETAIL', label: 'Bán lẻ' },
];

const initialForm: CreateOrganizationRegistrationPayload = {
  organizationType: 'FARM',
  businessName: '',
  taxCode: '',
  address: '',
  representativeName: '',
  representativeEmail: '',
  representativePhone: '',
  businessLicenseUrl: '',
  smartCaUserId: '',
  smartCaCertificateSerial: '',
  smartCaCertificateSubject: '',
  note: '',
};

export default function Register() {
  const [form, setForm] = useState<CreateOrganizationRegistrationPayload>(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [submittedRegistration, setSubmittedRegistration] =
    useState<OrganizationRegistration | null>(null);

  const handleChange =
    (field: keyof CreateOrganizationRegistrationPayload) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      setForm((current) => ({
        ...current,
        [field]: event.target.value,
      }));
    };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage('');
    setSubmittedRegistration(null);
    setSubmitting(true);

    try {
      const registration = await organizationRegistrationService.create(cleanPayload(form));
      setSubmittedRegistration(registration);
      setForm(initialForm);
    } catch (error) {
      const apiError = error as { response?: { data?: { message?: string } }; message?: string };
      setErrorMessage(
        apiError?.response?.data?.message ||
          apiError?.message ||
          'Không gửi được hồ sơ đăng ký. Vui lòng kiểm tra lại thông tin.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-emerald-300"
          >
            <ArrowLeft size={16} />
            Đăng nhập
          </Link>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500 text-sm font-black text-slate-950">
              TT
            </div>
            <span className="font-bold text-white">TraceTrust</span>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[360px_minmax(0,1fr)]">
        <aside className="space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-300">
              Hồ sơ tham gia mạng lưới
            </p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-white">
              Đăng ký doanh nghiệp
            </h1>
            <p className="mt-3 text-sm leading-6 text-slate-400">
              Hồ sơ sau khi gửi sẽ được Regulator xét duyệt. Khi được duyệt, hệ thống sẽ tạo tổ chức và tài khoản đại diện tương ứng.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <h2 className="text-sm font-bold text-white">Loại tổ chức hỗ trợ</h2>
            <div className="mt-4 grid grid-cols-1 gap-2 text-sm text-slate-300">
              {organizationTypeOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setForm((current) => ({ ...current, organizationType: option.value }))}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                    form.organizationType === option.value
                      ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-200'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <span>{option.label}</span>
                  <span className="text-xs text-slate-500">{option.value}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 sm:p-7">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-300">
              <Building2 size={22} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Thông tin hồ sơ</h2>
              <p className="text-xs text-slate-500">Các trường có dấu * là bắt buộc</p>
            </div>
          </div>

          {errorMessage && (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {submittedRegistration && (
            <div className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-100">
              <div className="flex items-start gap-3">
                <CheckCircle2 size={19} className="mt-0.5 shrink-0 text-emerald-300" />
                <div>
                  <p className="font-bold">Đã gửi hồ sơ thành công</p>
                  <p className="mt-1 text-xs text-emerald-200/80">
                    Mã hồ sơ: {submittedRegistration.id} / Trạng thái:{' '}
                    {submittedRegistration.registrationStatus}
                  </p>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField label="Loại tổ chức *">
                <select
                  value={form.organizationType}
                  onChange={handleChange('organizationType')}
                  className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 outline-none focus:border-emerald-500"
                >
                  {organizationTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Tên doanh nghiệp / trang trại *" icon={<Building2 size={17} />}>
                <input
                  value={form.businessName}
                  onChange={handleChange('businessName')}
                  required
                  className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 outline-none focus:border-emerald-500"
                  placeholder="Công ty / Trang trại An Phú"
                />
              </FormField>

              <FormField label="Mã số thuế / mã cơ sở" icon={<FileText size={17} />}>
                <input
                  value={form.taxCode}
                  onChange={handleChange('taxCode')}
                  className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 outline-none focus:border-emerald-500"
                  placeholder="0312345678"
                />
              </FormField>

              <FormField label="Địa chỉ" icon={<MapPin size={17} />}>
                <input
                  value={form.address}
                  onChange={handleChange('address')}
                  className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 outline-none focus:border-emerald-500"
                  placeholder="Xã / huyện / tỉnh"
                />
              </FormField>

              <FormField label="Người đại diện *" icon={<UserRound size={17} />}>
                <input
                  value={form.representativeName}
                  onChange={handleChange('representativeName')}
                  required
                  className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 outline-none focus:border-emerald-500"
                  placeholder="Nguyễn Văn A"
                />
              </FormField>

              <FormField label="Email người đại diện *" icon={<Mail size={17} />}>
                <input
                  type="email"
                  value={form.representativeEmail}
                  onChange={handleChange('representativeEmail')}
                  required
                  className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 outline-none focus:border-emerald-500"
                  placeholder="owner@example.vn"
                />
              </FormField>

              <FormField label="Số điện thoại" icon={<Phone size={17} />}>
                <input
                  value={form.representativePhone}
                  onChange={handleChange('representativePhone')}
                  className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 outline-none focus:border-emerald-500"
                  placeholder="0901234567"
                />
              </FormField>

              <FormField label="Link giấy phép / chứng nhận" icon={<FileText size={17} />}>
                <input
                  value={form.businessLicenseUrl}
                  onChange={handleChange('businessLicenseUrl')}
                  className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 outline-none focus:border-emerald-500"
                  placeholder="https://..."
                />
              </FormField>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <h3 className="text-sm font-bold text-slate-100">Thông tin VNPT SmartCA sandbox</h3>
              <p className="mt-1 text-xs text-slate-500">
                Có thể bỏ trống nếu doanh nghiệp chưa được cấp chứng thư sandbox.
              </p>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                <FormField label="SmartCA user id">
                  <input
                    value={form.smartCaUserId}
                    onChange={handleChange('smartCaUserId')}
                    className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 outline-none focus:border-emerald-500"
                    placeholder="sandbox-user-id"
                  />
                </FormField>
                <FormField label="Serial chứng thư">
                  <input
                    value={form.smartCaCertificateSerial}
                    onChange={handleChange('smartCaCertificateSerial')}
                    className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 outline-none focus:border-emerald-500"
                    placeholder="Certificate serial"
                  />
                </FormField>
                <FormField label="Subject chứng thư">
                  <input
                    value={form.smartCaCertificateSubject}
                    onChange={handleChange('smartCaCertificateSubject')}
                    className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 outline-none focus:border-emerald-500"
                    placeholder="CN=..."
                  />
                </FormField>
              </div>
            </div>

            <FormField label="Ghi chú hồ sơ">
              <textarea
                rows={4}
                value={form.note}
                onChange={handleChange('note')}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-slate-100 outline-none focus:border-emerald-500"
                placeholder="Thông tin bổ sung về quy mô, giấy phép, vùng sản xuất..."
              />
            </FormField>

            <div className="flex flex-col gap-3 border-t border-slate-800 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-5 text-slate-500">
                Sau khi duyệt, tài khoản đại diện sẽ được cấp quyền theo loại tổ chức đã đăng ký.
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-w-44 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-black text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
              >
                {submitting ? <Loader2 size={17} className="animate-spin" /> : <CheckCircle2 size={17} />}
                Gửi hồ sơ
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}

function FormField({
  children,
  icon,
  label,
}: {
  children: React.ReactNode;
  icon?: React.ReactNode;
  label: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-400">
        {icon}
        {label}
      </span>
      {children}
    </label>
  );
}

function cleanPayload(
  payload: CreateOrganizationRegistrationPayload,
): CreateOrganizationRegistrationPayload {
  return Object.fromEntries(
    Object.entries(payload).map(([key, value]) => [
      key,
      typeof value === 'string' ? value.trim() : value,
    ]),
  ) as CreateOrganizationRegistrationPayload;
}
