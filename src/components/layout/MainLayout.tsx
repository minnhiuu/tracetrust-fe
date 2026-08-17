import {
  Boxes,
  ChevronRight,
  ClipboardCheck,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  QrCode,
  Scissors,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Truck,
  UserCheck,
  Warehouse,
  X,
} from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { deleteCookie } from '../../utils/cookie';

interface MainLayoutProps {
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    deleteCookie('token');
    deleteCookie('refreshToken');
    navigate('/login');
  };

  const navItems = [
    { label: 'Dashboard', path: '/', icon: LayoutDashboard, category: 'Tổng quan' },
    { label: 'Danh sách lô', path: '/batches', icon: Boxes, category: 'Quản lý lô' },
    { label: 'Tạo lô mới', path: '/batches/create', icon: PlusCircle, category: 'Nông trại' },
    { label: 'Ghi nhận giết mổ', path: '/slaughter', icon: Scissors, category: 'Chế biến' },
    { label: 'Kiểm định thú y', path: '/inspection', icon: ClipboardCheck, category: 'Kiểm định' },
    { label: 'Theo dõi vận chuyển', path: '/transport', icon: Truck, category: 'Logistics' },
    { label: 'Nhập kho', path: '/receive', icon: Warehouse, category: 'Kho vận' },
    { label: 'Quản lý bán lẻ', path: '/retail', icon: ShoppingBag, category: 'Bán lẻ' },
    { label: 'Quản lý thu hồi', path: '/recall', icon: ShieldAlert, category: 'Giám sát' },
    { label: 'Truy xuất QR', path: '/trace', icon: QrCode, category: 'Công khai' },
    { label: 'Lịch sử Blockchain', path: '/history', icon: History, category: 'Blockchain' },
  ];

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col md:flex-row">
      {/* Mobile top bar */}
      <div className="md:hidden flex items-center justify-between bg-slate-950 p-4 border-b border-slate-800">
        <div className="flex items-center space-x-2">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-bold text-slate-950">
            TT
          </div>
          <span className="font-bold text-lg text-emerald-400 tracking-wide">TraceTrust</span>
        </div>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 text-slate-400 hover:text-white"
        >
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 w-64 bg-slate-950 border-r border-slate-800/80 transform transition-transform duration-200 ease-in-out flex flex-col justify-between ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div>
          {/* Logo Header */}
          <div className="p-6 border-b border-slate-800/80 flex items-center space-x-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-black text-slate-950 shadow-lg shadow-emerald-500/20">
              TT
            </div>
            <div>
              <h1 className="font-bold text-xl text-white tracking-wide flex items-center gap-1.5">
                TraceTrust <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
              </h1>
              <p className="text-xs text-slate-400">Blockchain Meat Supply</p>
            </div>
          </div>

          {/* Org Profile Badge */}
          <div className="mx-4 my-4 p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center space-x-3">
            <div className="h-9 w-9 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
              <UserCheck size={18} />
            </div>
            <div className="overflow-hidden">
              <p className="text-xs text-slate-400">Node Đang Hoạt Động</p>
              <p className="text-sm font-semibold text-slate-200 truncate">
                FarmOrgMSP (Trang trại)
              </p>
            </div>
          </div>

          {/* Nav Items */}
          <nav className="px-3 py-2 space-y-1 max-h-[calc(100vh-220px)] overflow-y-auto">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-sm'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <Icon
                      className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`}
                    />
                    <span>{item.label}</span>
                  </div>
                  {isActive && <ChevronRight className="w-3.5 h-3.5 text-emerald-400" />}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer Logout */}
        <div className="p-4 border-t border-slate-800/80">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-sm font-medium transition-all"
          >
            <LogOut size={16} />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 bg-slate-900 overflow-y-auto p-4 md:p-8">
        <div className="max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
};

export default MainLayout;
