import {
  Boxes,
  Building2,
  ClipboardCheck,
  FileSignature,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  QrCode,
  Scissors,
  ShieldAlert,
  ShoppingBag,
  Truck,
  UserCheck,
  Warehouse,
  X,
} from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  canAccessFeature,
  getCurrentUserSession,
  ROLE_LABELS,
  type NavigationItem,
} from '../../auth/access-control';
import { deleteCookie } from '../../utils/cookie';
import TraceTrustLogo from '../ui/TraceTrustLogo';

interface MainLayoutProps {
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const session = getCurrentUserSession();

  const handleLogout = () => {
    deleteCookie('token');
    deleteCookie('refreshToken');
    deleteCookie('accountId');
    deleteCookie('organizationId');
    deleteCookie('fabricMspId');
    deleteCookie('organizationCode');
    deleteCookie('roleInOrganization');
    deleteCookie('smartCaStatus');
    deleteCookie('email');
    deleteCookie('fullName');
    navigate('/login');
  };

  const navItems = (
    [
      { label: 'Bảng điều khiển', path: '/', icon: LayoutDashboard, category: 'Tổng quan', feature: 'dashboard' },
      { label: 'Danh sách lô', path: '/batches', icon: Boxes, category: 'Nghiệp vụ chuỗi', feature: 'batches' },
      { label: 'Tạo lô mới', path: '/batches/create', icon: PlusCircle, category: 'Nghiệp vụ chuỗi', feature: 'createBatch' },
      { label: 'Kiểm định thú y', path: '/inspection', icon: ClipboardCheck, category: 'Nghiệp vụ chuỗi', feature: 'inspection' },
      { label: 'Giết mổ & đóng gói', path: '/slaughter', icon: Scissors, category: 'Nghiệp vụ chuỗi', feature: 'slaughter' },
      { label: 'Hợp đồng bàn giao', path: '/contracts', icon: FileSignature, category: 'Giao dịch & kho vận', feature: 'contracts' },
      { label: 'Vận chuyển', path: '/transport', icon: Truck, category: 'Giao dịch & kho vận', feature: 'transport' },
      { label: 'Nhập kho', path: '/receive', icon: Warehouse, category: 'Giao dịch & kho vận', feature: 'receive' },
      { label: 'Bán lẻ', path: '/retail', icon: ShoppingBag, category: 'Giao dịch & kho vận', feature: 'retail' },
      { label: 'Thu hồi & cảnh báo', path: '/recall', icon: ShieldAlert, category: 'Hệ thống', feature: 'recall' },
      {
        label: 'Duyệt doanh nghiệp',
        path: '/organization-registrations',
        icon: Building2,
        category: 'Hệ thống',
        feature: 'organizationRegistrations',
      },
      { label: 'Truy xuất QR', path: '/trace', icon: QrCode, category: 'Hệ thống', feature: 'trace' },
    ] as NavigationItem[]
  ).filter((item) => canAccessFeature(session, item.feature));

  const navGroups = ['Tổng quan', 'Nghiệp vụ chuỗi', 'Giao dịch & kho vận', 'Hệ thống']
    .map((group) => ({
      title: group,
      items: navItems.filter((item) => item.category === group),
    }))
    .filter((group) => group.items.length > 0);

  const currentNav = navItems.find((item) => item.path === location.pathname);
  const pageLabel =
    location.pathname === '/account'
      ? 'Tài khoản & tổ chức'
      : currentNav?.label || 'Chi tiết lô hàng';

  return (
    <div className="h-screen overflow-hidden bg-[#F8FAFC] text-[#111827] flex flex-col md:flex-row">
      {/* Mobile top bar */}
      <div className="md:hidden flex items-center justify-between bg-white px-4 py-3 border-b border-slate-200">
        <div className="flex items-center space-x-2.5">
          <TraceTrustLogo size="sm" />
          <span className="font-display font-bold text-base text-[#0F172A] tracking-tight">TraceTrust</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 text-slate-500 hover:text-[#0F172A] rounded-lg hover:bg-slate-100"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`fixed md:sticky md:top-0 inset-y-0 left-0 z-50 h-screen w-60 shrink-0 bg-white border-r border-slate-200 transform transition-transform duration-200 ease-in-out flex flex-col ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="min-h-0 flex flex-1 flex-col">
          {/* Brand */}
          <div className="h-14 px-5 border-b border-slate-200 flex items-center space-x-2.5">
            <TraceTrustLogo size="sm" />
            <span className="font-display font-bold text-base text-[#111827] tracking-tight">TraceTrust</span>
          </div>

          {/* Grouped Nav Items */}
          <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4 space-y-5">
            {navGroups.map((group) => (
              <div key={group.title} className="space-y-1">
                <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {group.title}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const isActive = location.pathname === item.path;
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center space-x-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors ${
                          isActive
                            ? 'bg-[#E8F8EE] text-[#148A43] font-semibold'
                            : 'text-slate-600 font-medium hover:bg-slate-100 hover:text-[#111827]'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#1EB35A]' : 'text-slate-400'}`}
                        />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Account & Logout Footer */}
        <div className="shrink-0 p-3 border-t border-slate-200 space-y-1.5">
          <Link
            to="/account"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-colors ${
              location.pathname === '/account'
                ? 'bg-[#E8F8EE] text-[#148A43] font-semibold'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <UserCheck className="w-4 h-4 shrink-0 text-[#1EB35A]" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{session?.organizationCode || 'Tài khoản'}</p>
              <p className="truncate text-[11px] text-slate-500">{session?.email}</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="min-h-0 flex-1 flex flex-col min-w-0">
        {/* Enterprise Top Bar */}
        <header className="hidden md:flex h-14 shrink-0 items-center justify-between bg-white border-b border-slate-200 px-8">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-400 font-medium">TraceTrust</span>
            <span className="text-slate-300">/</span>
            <span className="font-bold text-[#0F172A]">{pageLabel}</span>
          </div>
          {session && (
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F8EE] px-2.5 py-1 text-xs font-semibold text-[#148A43]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1EB35A]" />
                {ROLE_LABELS[session.fabricMspId]}
              </span>
            </div>
          )}
        </header>

        {/* Main Content Area */}
        <main className="min-h-0 flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
