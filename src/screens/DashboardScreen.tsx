import {
  Activity,
  ArrowRight,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  PlusCircle,
  QrCode,
  Scissors,
  ShieldCheck,
  ShieldAlert,
  TrendingUp,
  Truck,
  Warehouse,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { canAccessFeature, getCurrentUserSession, type FeatureId } from '../auth/access-control';
import MainLayout from '../components/layout/MainLayout';
import batchService from '../services/batch';
import type { MeatBatch } from '../types/batch';

export const DashboardScreen: React.FC = () => {
  const [batches, setBatches] = useState<MeatBatch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    batchService.getAllBatches().then((data) => {
      setBatches(data);
      setLoading(false);
    });
  }, []);

  const totalCount = batches.length;
  const activeCount = batches.filter(
    (b) => !['RECALLED', 'SOLD', 'SOLD_EXTERNAL'].includes(b.status),
  ).length;
  const recalledCount = batches.filter(
    (b) => b.status === 'RECALLED' || b.status === 'SUSPENDED',
  ).length;
  const passedCount = batches.filter(
    (b) => b.status === 'ON_SHELF' || b.status === 'SOLD' || b.status === 'SOLD_EXTERNAL',
  ).length;

  const session = getCurrentUserSession();

  const quickActions: Array<{
    title: string;
    path: string;
    icon: LucideIcon;
    color: string;
    feature: FeatureId;
  }> = [
    {
      title: 'Tạo lô mới',
      path: '/batches/create',
      icon: PlusCircle,
      color: 'from-emerald-500 to-teal-500',
      feature: 'createBatch',
    },
    {
      title: 'Ghi nhận mổ',
      path: '/slaughter',
      icon: Scissors,
      color: 'from-amber-500 to-orange-500',
      feature: 'slaughter',
    },
    {
      title: 'Kiểm định thú y',
      path: '/inspection',
      icon: ClipboardCheck,
      color: 'from-blue-500 to-indigo-500',
      feature: 'inspection',
    },
    {
      title: 'Vận chuyển',
      path: '/transport',
      icon: Truck,
      color: 'from-purple-500 to-pink-500',
      feature: 'transport',
    },
    {
      title: 'Nhập kho',
      path: '/receive',
      icon: Warehouse,
      color: 'from-cyan-500 to-sky-500',
      feature: 'receive',
    },
    {
      title: 'Duyệt hồ sơ',
      path: '/organization-registrations',
      icon: ShieldCheck,
      color: 'from-lime-500 to-emerald-500',
      feature: 'organizationRegistrations',
    },
    {
      title: 'Thu hồi',
      path: '/recall',
      icon: ShieldAlert,
      color: 'from-rose-500 to-red-500',
      feature: 'recall',
    },
    {
      title: 'Truy xuất QR',
      path: '/trace',
      icon: QrCode,
      color: 'from-cyan-500 to-blue-500',
      feature: 'trace',
    },
  ].filter((action) => canAccessFeature(session, action.feature));

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Hero Banner + Ledger Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 relative rounded-2xl overflow-hidden bg-emerald-900 text-white p-6 sm:p-7 flex flex-col justify-between shadow-card">
            <img
              src="https://images.unsplash.com/photo-1588168333986-5078d3ae3976?auto=format&fit=crop&w=1200&q=80"
              alt="Chuỗi cung ứng thịt tươi"
              className="absolute inset-0 w-full h-full object-cover opacity-20"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/95 via-emerald-900/85 to-emerald-800/70" />
            <svg
              aria-hidden="true"
              viewBox="0 0 240 160"
              className="pointer-events-none absolute right-2 bottom-1 h-40 w-60 text-white opacity-10"
              fill="none"
            >
              <circle cx="48" cy="40" r="10" stroke="currentColor" strokeWidth="2" />
              <circle cx="120" cy="28" r="12" stroke="currentColor" strokeWidth="2" />
              <circle cx="192" cy="54" r="10" stroke="currentColor" strokeWidth="2" />
              <circle cx="84" cy="108" r="12" stroke="currentColor" strokeWidth="2" />
              <circle cx="164" cy="118" r="10" stroke="currentColor" strokeWidth="2" />
              <path
                d="M58 38L108 30M132 32L182 50M54 49L78 96M120 40L90 96M184 62L168 108M96 110L154 117"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
            </svg>

            <div className="relative z-10">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-semibold mb-3">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Hyperledger Fabric · {session?.organizationCode || session?.fabricMspId}
              </span>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Xin chào, {session?.fullName || session?.organizationCode || 'Quản trị viên'}
              </h1>
            </div>

            <div className="relative z-10 mt-6 flex flex-wrap gap-3">
              {canAccessFeature(session, 'createBatch') && (
                <Link
                  to="/batches/create"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-emerald-50 text-[#065F46] font-semibold text-xs sm:text-sm transition shadow-sm"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Khởi tạo lô thịt mới</span>
                </Link>
              )}
              <Link
                to="/trace"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold text-xs sm:text-sm backdrop-blur-md transition"
              >
                <QrCode className="w-4 h-4" />
                <span>Tra cứu QR công khai</span>
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-card flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Tổng quan sổ cái
              </span>
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-2xl font-display font-extrabold text-slate-900">
                    {loading ? '...' : totalCount}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">Tổng số lô</div>
                </div>
                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                  <div className="text-2xl font-display font-extrabold text-emerald-700">
                    {loading ? '...' : activeCount}
                  </div>
                  <div className="text-xs text-emerald-700/80 mt-0.5">Đang luân chuyển</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#E8F8EE] border border-[#BBF7D0]">
                  <div className="text-2xl font-display font-extrabold text-[#148A43]">
                    {loading ? '...' : passedCount}
                  </div>
                  <div className="text-xs text-[#148A43] mt-0.5">Đạt chuẩn / Đã bán</div>
                </div>
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-100">
                  <div className="text-2xl font-display font-extrabold text-rose-600">
                    {loading ? '...' : recalledCount}
                  </div>
                  <div className="text-xs text-rose-600 mt-0.5">Cảnh báo / Thu hồi</div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium">Channel: freshmeatchannel</span>
              <span className="inline-flex items-center gap-1.5 text-emerald-600 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> Online
              </span>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-lg font-bold text-[#111827] mb-4">Nghiệp Vụ Nhanh</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {quickActions.map((act) => {
              const Icon = act.icon;
              return (
                <Link
                  key={act.path}
                  to={act.path}
                  className="bg-white border border-[#E5E7EB] hover:border-[#E2E8F0] hover:shadow-xs p-4 rounded-xl flex flex-col items-center justify-center text-center group transition-all"
                >
                  <div className="p-3 rounded-xl bg-[#ECFDF5] text-[#059669] group-hover:bg-[#D1FAE5] mb-3 transition-colors">
                    <Icon size={20} />
                  </div>
                  <span className="text-sm font-semibold text-[#1F2937] group-hover:text-[#148A43] transition-colors">
                    {act.title}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Recent Activity Table */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-[#111827]">Lô Thịt Mới Cập Nhật</h2>
            <Link
              to="/batches"
              className="text-xs text-[#148A43] hover:underline flex items-center gap-1 font-semibold"
            >
              Xem tất cả <ArrowRight size={14} />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] text-[#6B7280] text-xs uppercase tracking-wider">
                <tr>
                  <th className="p-3.5 rounded-l-lg">Mã Lô (Batch ID)</th>
                  <th className="p-3.5">Nông Trại</th>
                  <th className="p-3.5">Loại Thịt</th>
                  <th className="p-3.5">Số Lượng</th>
                  <th className="p-3.5">Chủ Sở Hữu</th>
                  <th className="p-3.5">Trạng Thái</th>
                  <th className="p-3.5 text-right rounded-r-lg">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]/60">
                {batches.slice(0, 5).map((batch) => (
                  <tr key={batch.batchId} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="p-3.5 font-bold text-[#148A43]">{batch.batchId}</td>
                    <td className="p-3.5 text-[#374151]">{batch.farmId}</td>
                    <td className="p-3.5 text-[#374151]">{batch.animalType}</td>
                    <td className="p-3.5 text-[#374151]">{batch.quantity}</td>
                    <td className="p-3.5 text-[#6B7280] text-xs font-mono">
                      {batch.currentOwnerMsp}
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`inline-block px-2.5 py-1 text-xs font-semibold rounded-full border ${
                          batch.status === 'RECALLED' || batch.status === 'SUSPENDED'
                            ? 'bg-rose-50 text-rose-600 border-rose-200'
                            : ['ON_SHELF', 'SOLD', 'SOLD_EXTERNAL'].includes(batch.status)
                              ? 'bg-[#F0FDF4] text-[#148A43] border-[#BBF7D0]'
                              : 'bg-amber-50 text-amber-600 border-amber-200'
                        }`}
                      >
                        {batch.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <Link
                        to={`/batches/${batch.batchId}`}
                        className="text-xs bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#1F2937] px-3 py-1.5 rounded-lg transition-colors font-medium"
                      >
                        Chi Tiết
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default DashboardScreen;
