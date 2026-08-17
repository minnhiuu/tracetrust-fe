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
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <History className="text-teal-400" /> Lịch Sử Giao Dịch Blockchain (Audit Trail Log)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Truy vấn toàn bộ lịch sử các giao dịch ghi vào khối Hyperledger Fabric
          </p>
        </div>

        {/* Selector */}
        <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Chọn Lô Kiểm Tra Sổ Cái
          </label>
          <select
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="w-full px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-emerald-400 font-bold"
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
          <div className="text-center py-10 text-slate-400">
            Đang truy vấn lịch sử từ khối Hyperledger...
          </div>
        ) : (
          <div className="space-y-4">
            {history.map((record, index) => (
              <div
                key={record.txId || index}
                className="bg-slate-950 border border-slate-800 p-6 rounded-2xl space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div className="flex items-center space-x-2">
                    <span className="p-2 bg-teal-500/10 text-teal-400 rounded-lg">
                      <ShieldCheck size={18} />
                    </span>
                    <div>
                      <span className="text-xs text-slate-400 block">Transaction ID (TxID):</span>
                      <span className="font-mono text-xs text-emerald-400 font-bold break-all">
                        {record.txId}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleCopy(record.txId)}
                    className="self-start sm:self-auto p-2 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-lg text-xs flex items-center gap-1 transition-colors"
                  >
                    {copiedTx === record.txId ? (
                      <Check size={14} className="text-emerald-400" />
                    ) : (
                      <Copy size={14} />
                    )}
                    <span>{copiedTx === record.txId ? 'Đã chép' : 'Sao chép TxID'}</span>
                  </button>
                </div>

                <div className="flex items-center text-xs text-slate-400 space-x-4">
                  <span className="flex items-center gap-1">
                    <Clock size={14} /> {new Date(record.timestamp).toLocaleString('vi-VN')}
                  </span>
                  <span>•</span>
                  <span
                    className={`font-bold ${record.deleted ? 'text-rose-400' : 'text-emerald-400'}`}
                  >
                    {record.deleted ? 'ĐÃ XÓA' : 'HOẠT ĐỘNG (COMMITTED)'}
                  </span>
                </div>

                {record.value && (
                  <div className="bg-slate-900 p-4 rounded-xl space-y-2 font-mono text-xs overflow-x-auto">
                    <div className="flex items-center text-slate-400 gap-1 mb-2 font-sans font-bold">
                      <FileCode size={14} /> Payload Khối (State Snapshot):
                    </div>
                    <pre className="text-emerald-300">{JSON.stringify(record.value, null, 2)}</pre>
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
