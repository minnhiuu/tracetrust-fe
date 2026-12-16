import { Check, Clock, Copy, FileCode, History, ShieldCheck } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import batchService from '../services/batch';
import type { BatchHistoryRecord, MeatBatch } from '../types/batch';

export const BlockchainHistoryScreen: React.FC = () => {
  const [searchParams] = useSearchParams();
  const batchIdParam = searchParams.get('batchId') || '';

  const [batches, setBatches] = useState<MeatBatch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState(batchIdParam);
  const [history, setHistory] = useState<BatchHistoryRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedTx, setCopiedTx] = useState<string | null>(null);

  useEffect(() => {
    batchService.getAllBatches().then((data) => {
      setBatches(data);
      if (!selectedBatchId && data.length > 0) {
        setSelectedBatchId(data[0].batchId);
      }
    });
  }, [selectedBatchId]);

  useEffect(() => {
    if (selectedBatchId) {
      setLoading(true);
      batchService.getBatchHistory(selectedBatchId).then((data) => {
        setHistory(data);
        setLoading(false);
      });
    }
  }, [selectedBatchId]);

  const handleCopy = (txId: string) => {
    navigator.clipboard.writeText(txId);
    setCopiedTx(txId);
    setTimeout(() => setCopiedTx(null), 2000);
  };

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#111827] flex items-center gap-2">Lịch Sử Giao Dịch Blockchain (Audit Trail Log)
          </h1>
        </div>

        {/* Selector */}
        <div className="bg-white border border-[#E5E7EB] p-5 rounded-xl">
          <label className="block text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">
            Chọn Lô Kiểm Tra Sổ Cái
          </label>
          <select
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-[#148A43] font-bold"
          >
            {batches.map((b) => (
              <option key={b.batchId} value={b.batchId}>
                {b.batchId} - {b.animalType} ({b.status})
              </option>
            ))}
          </select>
        </div>

        {/* History List */}
        {loading ? (
          <div className="text-center py-10 text-[#6B7280]">
            Đang truy vấn lịch sử từ khối Hyperledger...
          </div>
        ) : (
          <div className="space-y-4">
            {history.map((record, index) => (
              <div
                key={record.txId || index}
                className="bg-white border border-[#E5E7EB] p-6 rounded-xl space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E5E7EB] pb-3">
                  <div className="flex items-center space-x-2">
                    <span className="p-2 bg-teal-500/10 text-teal-400 rounded-lg">
                      <ShieldCheck size={18} />
                    </span>
                    <div>
                      <span className="text-xs text-[#6B7280] block">Transaction ID (TxID):</span>
                      <span className="font-mono text-xs text-[#148A43] font-bold break-all">
                        {record.txId}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleCopy(record.txId)}
                    className="self-start sm:self-auto p-2 bg-[#F8FAFC] hover:bg-[#F3F4F6] text-[#374151] rounded-lg text-xs flex items-center gap-1 transition-colors"
                  >
                    {copiedTx === record.txId ? (
                      <Check size={14} className="text-[#148A43]" />
                    ) : (
                      <Copy size={14} />
                    )}
                    <span>{copiedTx === record.txId ? 'Đã chép' : 'Sao chép TxID'}</span>
                  </button>
                </div>

                <div className="flex items-center text-xs text-[#6B7280] space-x-4">
                  <span className="flex items-center gap-1">
                    <Clock size={14} /> {new Date(record.timestamp).toLocaleString('vi-VN')}
                  </span>
                  <span>•</span>
                  <span
                    className={`font-bold ${record.deleted ? 'text-rose-600' : 'text-[#148A43]'}`}
                  >
                    {record.deleted ? 'ĐÃ XÓA' : 'HOẠT ĐỘNG (COMMITTED)'}
                  </span>
                </div>

                {record.value && (
                  <div className="bg-[#F8FAFC] p-4 rounded-xl space-y-2 font-mono text-xs overflow-x-auto">
                    <div className="flex items-center text-[#6B7280] gap-1 mb-2 font-sans font-bold">
                      <FileCode size={14} /> Payload Khối (State Snapshot):
                    </div>
                    <pre className="text-[#148A43]">{JSON.stringify(record.value, null, 2)}</pre>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default BlockchainHistoryScreen;
