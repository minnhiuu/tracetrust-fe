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
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-wide">
              Bảng Điều Khiển Chuỗi Cung Ứng
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Hệ thống giám sát và minh bạch nguồn gốc thịt tươi trên Blockchain
            </p>
          </div>
          {canAccessFeature(session, 'createBatch') && (
            <Link
              to="/batches/create"
              className="inline-flex items-center space-x-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-4 py-2.5 rounded-xl font-semibold shadow-lg shadow-emerald-500/20 transition-all self-start sm:self-auto"
            >
              <PlusCircle size={18} />
              <span>Tạo Lô Hàng Mới</span>
            </Link>
          )}
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-950/80 border border-slate-800 p-5 rounded-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Tổng Số Lô
              </span>
              <div className="p-2.5 bg-blue-500/10 text-blue-400 rounded-xl">
                <Boxes size={20} />
              </div>
            </div>
            <p className="text-3xl font-black text-white mt-3">{loading ? '...' : totalCount}</p>
            <div className="flex items-center text-xs text-emerald-400 mt-2">
              <TrendingUp size={14} className="mr-1" /> Đồng bộ từ Hyperledger Fabric
            </div>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 p-5 rounded-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Lô Đang Luân Chuyển
              </span>
              <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl">
                <Activity size={20} />
              </div>
            </div>
            <p className="text-3xl font-black text-white mt-3">{loading ? '...' : activeCount}</p>
            <div className="flex items-center text-xs text-slate-400 mt-2">
              Đang trong quy trình cung ứng
            </div>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 p-5 rounded-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Đạt Tiêu Chuẩn / Đã Bán
              </span>
              <div className="p-2.5 bg-teal-500/10 text-teal-400 rounded-xl">
                <CheckCircle2 size={20} />
              </div>
            </div>
            <p className="text-3xl font-black text-white mt-3">{loading ? '...' : passedCount}</p>
            <div className="flex items-center text-xs text-teal-400 mt-2">
              An toàn thực phẩm 100%
            </div>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 p-5 rounded-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Cảnh Báo / Thu Hồi
              </span>
              <div className="p-2.5 bg-rose-500/10 text-rose-400 rounded-xl">
                <ShieldAlert size={20} />
              </div>
            </div>
            <p className="text-3xl font-black text-rose-400 mt-3">
              {loading ? '...' : recalledCount}
            </p>
            <div className="flex items-center text-xs text-rose-400/80 mt-2">
              Cơ quan quản lý đã tạm đình chỉ
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-lg font-bold text-white mb-4">Nghiệp Vụ Nhanh</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {quickActions.map((act) => {
              const Icon = act.icon;
              return (
                <Link
                  key={act.path}
                  to={act.path}
                  className="bg-slate-950 border border-slate-800 hover:border-slate-700 p-4 rounded-xl flex flex-col items-center justify-center text-center group transition-all"
                >
                  <div
                    className={`p-3 rounded-xl bg-gradient-to-tr ${act.color} text-slate-950 mb-3 shadow-md`}
                  >
                    <Icon size={20} />
                  </div>
                  <span className="text-sm font-semibold text-slate-200 group-hover:text-emerald-400 transition-colors">
                    {act.title}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Recent Activity Table */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-white">Lô Thịt Mới Cập Nhật</h2>
            <Link
              to="/batches"
              className="text-xs text-emerald-400 hover:underline flex items-center gap-1 font-semibold"
            >
              Xem tất cả <ArrowRight size={14} />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900 text-slate-400 text-xs uppercase tracking-wider">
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
              <tbody className="divide-y divide-slate-800/60">
                {batches.slice(0, 5).map((batch) => (
                  <tr key={batch.batchId} className="hover:bg-slate-900/50 transition-colors">
                    <td className="p-3.5 font-bold text-emerald-400">{batch.batchId}</td>
                    <td className="p-3.5 text-slate-300">{batch.farmId}</td>
                    <td className="p-3.5 text-slate-300">{batch.animalType}</td>
                    <td className="p-3.5 text-slate-300">{batch.quantity}</td>
                    <td className="p-3.5 text-slate-400 text-xs font-mono">
                      {batch.currentOwnerMsp}
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`inline-block px-2.5 py-1 text-xs font-semibold rounded-full border ${
                          batch.status === 'RECALLED' || batch.status === 'SUSPENDED'
                            ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                            : ['ON_SHELF', 'SOLD', 'SOLD_EXTERNAL'].includes(batch.status)
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                              : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        }`}
                      >
                        {batch.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <Link
                        to={`/batches/${batch.batchId}`}
                        className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg transition-colors font-medium"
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
