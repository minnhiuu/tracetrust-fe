import { Eye, Filter, PlusCircle, QrCode, RefreshCw, Search } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { canAccessFeature, getCurrentUserSession } from '../../../auth/access-control';
import { useBatches } from '../hooks/use-batch';

export const BatchListTable: React.FC = () => {
  const { data: batches = [], isLoading, refetch } = useBatches();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const session = getCurrentUserSession();

  const filteredBatches = batches.filter((b) => {
    const matchSearch =
      b.batchId.toLowerCase().includes(search.toLowerCase()) ||
      b.farmId.toLowerCase().includes(search.toLowerCase()) ||
      b.animalType.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter ? b.status === statusFilter : true;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Danh Sách Lô Liên Quan Tới Tổ Chức</h1>
        </div>
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => refetch()}
            className="p-2.5 bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#374151] rounded-xl transition-colors"
            title="Tải lại"
          >
            <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
          </button>
          {canAccessFeature(session, 'createBatch') && (
            <Link
              to="/batches/create"
              className="inline-flex items-center space-x-2 bg-[#1EB35A] hover:bg-[#16A34A] text-white px-4 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-emerald-500/20"
            >
              <PlusCircle size={18} />
              <span>Tạo Lô Hàng Mới</span>
            </Link>
          )}
        </div>
      </div>

      {/* Filters bar */}
      <div className="bg-white border border-[#E5E7EB] p-4 rounded-xl flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-[#6B7280] absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Tìm theo Mã Lô, Nông Trại, Loại Vật Nuôi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-lg text-[#1F2937] placeholder-[#9CA3AF] focus:outline-none focus:border-[#1EB35A]"
          />
        </div>

        <div className="flex items-center space-x-2">
          <Filter className="w-5 h-5 text-[#6B7280]" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#F8FAFC] border border-[#E5E7EB] text-[#1F2937] px-3 py-2 rounded-xl text-sm focus:outline-none focus:border-[#1EB35A]"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="CREATED">CREATED</option>
            <option value="RAISING">RAISING</option>
            <option value="VETERINARY_APPROVED">VETERINARY_APPROVED</option>
            <option value="SLAUGHTERED">SLAUGHTERED</option>
            <option value="PACKAGED">PACKAGED</option>
            <option value="ON_SHELF">ON_SHELF</option>
            <option value="RECALLED">RECALLED</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8FAFC] text-[#6B7280] text-xs uppercase tracking-wider">
              <tr>
                <th className="p-4">Mã Lô</th>
                <th className="p-4">Nông Trại</th>
                <th className="p-4">Loại Vật Nuôi</th>
                <th className="p-4">Số Lượng</th>
                <th className="p-4">Chủ Sở Hữu MSP</th>
                <th className="p-4">Trạng Thái</th>
                <th className="p-4 text-center">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-[#6B7280]">
                    Đang tải dữ liệu từ sổ cái...
                  </td>
                </tr>
              ) : (
                <>
                  {filteredBatches.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-[#6B7280]">
                        Chưa có lô nào liên quan tới tổ chức hiện tại hoặc phù hợp bộ lọc.
                      </td>
                    </tr>
                  )}
                  {filteredBatches.map((batch) => (
                    <tr key={batch.batchId} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="p-4 font-bold text-[#148A43]">{batch.batchId}</td>
                      <td className="p-4 text-[#1F2937]">{batch.farmId}</td>
                      <td className="p-4 text-[#374151]">{batch.animalType}</td>
                      <td className="p-4 text-[#374151]">{batch.quantity}</td>
                      <td className="p-4 font-mono text-xs text-[#6B7280]">
                        {batch.currentOwnerMsp}
                      </td>
                      <td className="p-4">
                        <span
                          className={`inline-block px-3 py-1 text-xs font-bold rounded-full border ${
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
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center space-x-2">
                          <Link
                            to={`/batches/${batch.batchId}`}
                            title="Chi tiết"
                            className="p-2 bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#1F2937] rounded-lg transition-colors"
                          >
                            <Eye size={16} />
                          </Link>
                          <Link
                            to={`/trace/${batch.batchId}`}
                            title="Truy xuất QR"
                            className="p-2 bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#148A43] rounded-lg transition-colors"
                          >
                            <QrCode size={16} />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default BatchListTable;
