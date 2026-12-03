import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrentUserSession, getDefaultPathForSession } from '../auth/access-control';
import MainLayout from '../components/layout/MainLayout';
import accountProfileService from '../services/account-profile';
import organizationService from '../services/organization';
import type { AccountProfile } from '../types/account-profile';
import type { Organization } from '../types/organization';
import { setCookie } from '../utils/cookie';

type ActiveTab = 'account' | 'organization';

export const AccountSettingsScreen: React.FC = () => {
  const navigate = useNavigate();
  const session = getCurrentUserSession();
  const [activeTab, setActiveTab] = useState<ActiveTab>('account');
  const [account, setAccount] = useState<AccountProfile | null>(null);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [orgName, setOrgName] = useState('');
  const [orgTaxCode, setOrgTaxCode] = useState('');
  const [orgAddress, setOrgAddress] = useState('');
  const [orgRepresentativeName, setOrgRepresentativeName] = useState('');
  const [orgRepresentativeEmail, setOrgRepresentativeEmail] = useState('');
  const [orgRepresentativePhone, setOrgRepresentativePhone] = useState('');
  const [orgBusinessLicenseUrl, setOrgBusinessLicenseUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingOrganization, setSavingOrganization] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadProfile() {
      setLoading(true);
      const [accountResult, organizationResult] = await Promise.all([
        accountProfileService.getCurrentAccount(),
        organizationService.getCurrentOrganization().catch(() => null),
      ]);

      if (!mounted) return;

      setAccount(accountResult);
      setOrganization(organizationResult);
      setFullName(accountResult.fullName || '');
      setPhone(accountResult.phone || '');
      setEmployeeId(accountResult.employeeId || '');
      if (organizationResult) {
        setOrgName(organizationResult.name || '');
        setOrgTaxCode(organizationResult.taxCode || '');
        setOrgAddress(organizationResult.address || '');
        setOrgRepresentativeName(organizationResult.representativeName || '');
        setOrgRepresentativeEmail(organizationResult.representativeEmail || '');
        setOrgRepresentativePhone(organizationResult.representativePhone || '');
        setOrgBusinessLicenseUrl(organizationResult.businessLicenseUrl || '');
      }
      setLoading(false);
    }

    loadProfile().catch(() => {
      if (mounted) {
        setLoading(false);
        setMessage('Không tải được thông tin tài khoản.');
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const updated = await accountProfileService.updateCurrentAccount({
        fullName,
        phone,
        employeeId,
      });
      setAccount(updated);
      if (updated.fullName) {
        setCookie('fullName', updated.fullName, 7);
      }
      setMessage('Đã cập nhật thông tin tài khoản.');
    } catch {
      setMessage('Cập nhật thông tin tài khoản thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOrganization = async (event: React.FormEvent) => {
    event.preventDefault();
    setSavingOrganization(true);
    setMessage(null);

    try {
      const updated = await organizationService.updateCurrentOrganization({
        name: orgName,
        taxCode: orgTaxCode,
        address: orgAddress,
        representativeName: orgRepresentativeName,
        representativeEmail: orgRepresentativeEmail,
        representativePhone: orgRepresentativePhone,
        businessLicenseUrl: orgBusinessLicenseUrl,
      });
      setOrganization(updated);
      setMessage('Đã cập nhật thông tin tổ chức.');
    } catch {
      setMessage('Cập nhật thông tin tổ chức thất bại.');
    } finally {
      setSavingOrganization(false);
    }
  };

  return (
    <MainLayout>
      <div className="mx-auto max-w-5xl space-y-6">
        <button
          type="button"
          onClick={() => navigate(getDefaultPathForSession(session))}
          className="inline-flex items-center gap-2 text-sm text-slate-400 transition-colors hover:text-white"
        >
          <ArrowLeft size={16} /> Quay về màn hình chính
        </button>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
            Hồ sơ đăng nhập
          </p>
          <h1 className="mt-2 text-2xl font-bold text-white">Tài Khoản & Tổ Chức</h1>
          <p className="mt-1 text-sm text-slate-400">
            Quản lý thông tin người dùng đang đăng nhập và xem hồ sơ tổ chức đã được cấp quyền.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-950">
          <div className="flex flex-wrap gap-2 border-b border-slate-800 p-3">
            <TabButton
              active={activeTab === 'account'}
              icon={UserRound}
              label="Thông tin user"
              onClick={() => setActiveTab('account')}
            />
            <TabButton
              active={activeTab === 'organization'}
              icon={Building2}
              label="Thông tin tổ chức"
              onClick={() => setActiveTab('organization')}
            />
          </div>

          <div className="p-5 sm:p-6">
            {loading ? (
              <p className="text-sm text-slate-400">Đang tải thông tin...</p>
            ) : activeTab === 'account' ? (
              <form onSubmit={handleSave} className="space-y-5">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <ReadOnlyField icon={Mail} label="Email đăng nhập" value={account?.email} />
                  <ReadOnlyField
                    icon={ShieldCheck}
                    label="Vai trò trong tổ chức"
                    value={account?.roleInOrganization || 'Chưa gán'}
                  />
                  <EditableField
                    label="Họ tên người dùng"
                    value={fullName}
                    onChange={setFullName}
                    placeholder="VD: Nguyễn Minh Quang"
                  />
                  <EditableField
                    label="Số điện thoại"
                    value={phone}
                    onChange={setPhone}
                    placeholder="VD: 0908123456"
                  />
                  <EditableField
                    label="Mã nhân sự/chức danh nội bộ"
                    value={employeeId}
                    onChange={setEmployeeId}
                    placeholder="VD: FARM-OPS-001"
                  />
                  <ReadOnlyField
                    icon={BadgeCheck}
                    label="Trạng thái SmartCA"
                    value={account?.smartCaStatus || 'Chưa liên kết'}
                  />
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-xs text-slate-400">
                  Email, tổ chức, MSP và vai trò nghiệp vụ được cấp khi Regulator duyệt hồ sơ nên
                  không sửa trực tiếp tại đây.
                </div>

                {message && <p className="text-sm text-emerald-300">{message}</p>}

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-60"
                >
                  <Save size={16} />
                  {saving ? 'Đang lưu...' : 'Lưu thông tin user'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleSaveOrganization} className="space-y-5">
                {organization ? (
                  <>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <EditableField
                        label="Tên tổ chức"
                        value={orgName}
                        onChange={setOrgName}
                        placeholder="VD: Công ty TNHH Chăn Nuôi Thuận Phát"
                      />
                      <ReadOnlyField label="Mã tổ chức" value={organization.code} />
                      <ReadOnlyField label="Loại tổ chức" value={organization.type} />
                      <ReadOnlyField label="Fabric MSP" value={organization.fabricMspId} />
                      <EditableField
                        label="Mã số thuế"
                        value={orgTaxCode}
                        onChange={setOrgTaxCode}
                        placeholder="VD: 0318456721"
                      />
                      <ReadOnlyField label="Trạng thái" value={organization.status} />
                      <EditableField
                        label="Đại diện"
                        value={orgRepresentativeName}
                        onChange={setOrgRepresentativeName}
                        placeholder="VD: Nguyễn Minh Quang"
                      />
                      <EditableField
                        label="Email đại diện"
                        value={orgRepresentativeEmail}
                        onChange={setOrgRepresentativeEmail}
                        placeholder="VD: owner@example.vn"
                      />
                      <EditableField
                        label="SĐT đại diện"
                        value={orgRepresentativePhone}
                        onChange={setOrgRepresentativePhone}
                        placeholder="VD: 0908123456"
                      />
                      <ReadOnlyField label="SmartCA" value={organization.smartCaStatus || 'Chưa liên kết'} />
                      <EditableField
                        label="Link giấy phép kinh doanh"
                        value={orgBusinessLicenseUrl}
                        onChange={setOrgBusinessLicenseUrl}
                        placeholder="https://..."
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Địa chỉ
                      </label>
                      <textarea
                        rows={3}
                        value={orgAddress}
                        onChange={(event) => setOrgAddress(event.target.value)}
                        placeholder="VD: Ấp 3, xã Phạm Văn Cội, huyện Củ Chi, TP.HCM"
                        className="w-full rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm text-slate-100 outline-none transition-colors placeholder:text-slate-600 focus:border-emerald-500"
                      />
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-xs text-slate-400">
                      Mã tổ chức, loại tổ chức và Fabric MSP là dữ liệu cấp quyền nên không sửa tại đây.
                    </div>
                    {message && <p className="text-sm text-emerald-300">{message}</p>}
                    <button
                      type="submit"
                      disabled={savingOrganization}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-60"
                    >
                      <Save size={16} />
                      {savingOrganization ? 'Đang lưu...' : 'Lưu thông tin tổ chức'}
                    </button>
                  </>
                ) : (
                  <p className="text-sm text-slate-400">
                    Tài khoản này chưa được gán tổ chức hoặc không tải được hồ sơ tổ chức.
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

interface TabButtonProps {
  active: boolean;
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}

function TabButton({ active, icon: Icon, label, onClick }: TabButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
        active
          ? 'bg-emerald-500 text-slate-950'
          : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
      }`}
    >
      <Icon size={16} />
      {label}
    </button>
  );
}

interface FieldProps {
  icon?: LucideIcon;
  label: string;
  value?: string;
}

function ReadOnlyField({ icon: Icon, label, value }: FieldProps) {
  return (
    <div>
      <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </span>
      <div className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm text-slate-200">
        {Icon && <Icon size={16} className="shrink-0 text-emerald-400" />}
        <span className="truncate">{value || 'Chưa cập nhật'}</span>
      </div>
    </div>
  );
}

interface EditableFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

function EditableField({ label, value, onChange, placeholder }: EditableFieldProps) {
  return (
    <div>
      <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </label>
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm text-slate-100 outline-none transition-colors placeholder:text-slate-600 focus:border-emerald-500"
      />
    </div>
  );
}

export default AccountSettingsScreen;
