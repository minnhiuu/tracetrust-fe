import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  Download,
  FileText,
  Key,
  PenTool,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { CONFIG } from '../../../config';
import api from '../../../services/api';

interface SignResponse {
  transactionId: string;
  hash: string;
  signature: string;
  certificate: string;
  signedTime: string;
  downloadUrl: string;
}

export default function SignatureDashboard() {
  // Sign form state
  const [signerName, setSignerName] = useState('');
  const [documentTitle, setDocumentTitle] = useState('');
  const [content, setContent] = useState('');
  const [isSigning, setIsSigning] = useState(false);
  const [signResult, setSignResult] = useState<SignResponse | null>(null);
  const [signError, setSignError] = useState('');

  // Verify form state
  const [verifyId, setVerifyId] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<'VALID' | 'INVALID' | null>(null);
  const [verifyError, setVerifyError] = useState('');

  // Copy states
  const [copiedId, setCopiedId] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);

  const handleSign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signerName || !documentTitle || !content) {
      setSignError('Please fill in all fields.');
      return;
    }

    setIsSigning(true);
    setSignError('');
    setSignResult(null);

    try {
      const response: any = await api.post('/signatures/sign', {
        signerName,
        documentTitle,
        content,
      });

      if (response?.result) {
        setSignResult(response.result);
      } else {
        setSignError('Failed to sign document.');
      }
    } catch (err: any) {
      setSignError(err?.response?.data?.message || 'An error occurred while signing.');
    } finally {
      setIsSigning(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyId) {
      setVerifyError('Please enter a Transaction ID.');
      return;
    }

    setIsVerifying(true);
    setVerifyError('');
    setVerifyResult(null);

    try {
      const response: any = await api.post('/signatures/verify', {
        transactionId: verifyId.trim(),
      });

      if (response?.result) {
        setVerifyResult(response.result.status);
      } else {
        setVerifyError('Failed to verify signature.');
      }
    } catch (err: any) {
      setVerifyError(err?.response?.data?.message || 'An error occurred while verifying.');
    } finally {
      setIsVerifying(false);
    }
  };

  const copyToClipboard = (text: string, type: 'id' | 'hash') => {
    navigator.clipboard.writeText(text);
    if (type === 'id') {
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } else {
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2000);
    }
  };

  const getDownloadLink = (url: string) => {
    // Append baseURL if it starts with relative path
    if (url.startsWith('/')) {
      return `${CONFIG.API_URL}${url}`;
    }
    return url;
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 text-white p-2 rounded-xl shadow-lg shadow-blue-500/20">
              <PenTool className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
                TraceTrust Signer
              </h1>
              <p className="text-xs text-slate-400">Mock SmartCA Portal</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2 py-1 text-xs font-medium text-emerald-400 ring-1 ring-inset ring-emerald-500/20">
              VNPT SmartCA Mock Connected
            </span>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Side: Create & Sign */}
        <section className="flex flex-col gap-6">
          <div className="bg-slate-950/40 border border-slate-800 rounded-3xl p-6 shadow-2xl backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-6">
              <FileText className="h-5 w-5 text-blue-400" />
              <h2 className="text-lg font-semibold text-slate-200">1. Create & Sign Document</h2>
            </div>

            <form onSubmit={handleSign} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Signer Name
                </label>
                <input
                  type="text"
                  placeholder="e.g., Nguyen Van A"
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all placeholder:text-slate-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Document Title
                </label>
                <input
                  type="text"
                  placeholder="e.g., Delivery Slip #9088"
                  value={documentTitle}
                  onChange={(e) => setDocumentTitle(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all placeholder:text-slate-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Document Content
                </label>
                <textarea
                  rows={6}
                  placeholder="Enter logistics details, transport batch info or cargo description..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all placeholder:text-slate-600 font-mono text-sm"
                />
              </div>

              {signError && (
                <div className="bg-red-950/30 border border-red-800/50 text-red-400 p-3 rounded-xl text-sm flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{signError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSigning}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium py-3.5 px-4 rounded-xl transition-all shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed group"
              >
                {isSigning ? (
                  <>
                    <RefreshCw className="h-5 w-5 animate-spin" />
                    Connecting to SmartCA...
                  </>
                ) : (
                  <>
                    <PenTool className="h-5 w-5 group-hover:rotate-12 transition-transform" />
                    Sign Document
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Sign Result Card */}
          {signResult && (
            <div className="bg-gradient-to-br from-slate-950 to-slate-900 border border-blue-900/40 rounded-3xl p-6 shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-300">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-4 mb-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-emerald-400" />
                  <h3 className="font-semibold text-emerald-400">Successfully Signed</h3>
                </div>
                <a
                  href={getDownloadLink(signResult.downloadUrl)}
                  download
                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium py-2 px-4 rounded-xl flex items-center gap-2 transition-all shadow-md shadow-emerald-600/10"
                >
                  <Download className="h-4 w-4" />
                  Download PDF
                </a>
              </div>

              <div className="space-y-4 text-xs font-mono">
                <div>
                  <div className="flex items-center justify-between text-slate-400 mb-1 font-semibold uppercase tracking-wider">
                    <span>Transaction ID</span>
                    <button
                      onClick={() => copyToClipboard(signResult.transactionId, 'id')}
                      className="text-slate-500 hover:text-slate-300 transition-colors p-1"
                    >
                      {copiedId ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                  <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-slate-300 break-all select-all">
                    {signResult.transactionId}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-slate-400 mb-1 font-semibold uppercase tracking-wider">
                    <span>SHA-256 Hash</span>
                    <button
                      onClick={() => copyToClipboard(signResult.hash, 'hash')}
                      className="text-slate-500 hover:text-slate-300 transition-colors p-1"
                    >
                      {copiedHash ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                  <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-slate-300 break-all">
                    {signResult.hash}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="block text-slate-400 mb-1 font-semibold uppercase tracking-wider">
                      Status
                    </span>
                    <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-emerald-400 font-bold text-center">
                      SIGNED
                    </div>
                  </div>
                  <div>
                    <span className="block text-slate-400 mb-1 font-semibold uppercase tracking-wider">
                      Signed Time
                    </span>
                    <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-slate-300 text-center flex items-center justify-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-500" />
                      {new Date(signResult.signedTime).toLocaleTimeString()}
                    </div>
                  </div>
                </div>

                <div>
                  <span className="block text-slate-400 mb-1 font-semibold uppercase tracking-wider">
                    Mock Certificate Authority
                  </span>
                  <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-slate-500 max-h-16 overflow-y-auto break-all scrollbar-thin">
                    {signResult.certificate}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Right Side: Verification */}
        <section className="flex flex-col gap-6">
          <div className="bg-slate-950/40 border border-slate-800 rounded-3xl p-6 shadow-2xl backdrop-blur-sm h-fit">
            <div className="flex items-center gap-2 mb-6">
              <Search className="h-5 w-5 text-indigo-400" />
              <h2 className="text-lg font-semibold text-slate-200">
                2. Verify Signature Transaction
              </h2>
            </div>

            <form onSubmit={handleVerify} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Transaction ID
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Paste transaction UUID to verify..."
                    value={verifyId}
                    onChange={(e) => setVerifyId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-4 pr-10 py-3 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all placeholder:text-slate-600 font-mono text-sm"
                  />
                  <Key className="absolute right-3.5 top-3.5 h-4 w-4 text-slate-600" />
                </div>
              </div>

              {verifyError && (
                <div className="bg-red-950/30 border border-red-800/50 text-red-400 p-3 rounded-xl text-sm flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{verifyError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isVerifying}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3.5 px-4 rounded-xl transition-all shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isVerifying ? (
                  <>
                    <RefreshCw className="h-5 w-5 animate-spin" />
                    Querying Transactions...
                  </>
                ) : (
                  <>
                    <Search className="h-5 w-5" />
                    Verify Transaction
                  </>
                )}
              </button>
            </form>

            {/* Verification Result */}
            {verifyResult && (
              <div className="mt-6 animate-in fade-in slide-in-from-top-4 duration-300">
                {verifyResult === 'VALID' ? (
                  <div className="bg-emerald-950/20 border border-emerald-800/50 rounded-2xl p-5 flex items-start gap-4">
                    <div className="bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-500/20 text-emerald-400 shrink-0">
                      <ShieldCheck className="h-6 w-6" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-emerald-400 text-sm uppercase tracking-wider mb-1">
                        Status: VALID
                      </h4>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        This digital signature transaction exists in our records. The document is
                        authentic and has not been altered since the signing operation.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="bg-red-950/20 border border-red-800/50 rounded-2xl p-5 flex items-start gap-4">
                    <div className="bg-red-500/10 p-2.5 rounded-xl border border-red-500/20 text-red-400 shrink-0">
                      <AlertTriangle className="h-6 w-6" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-red-400 text-sm uppercase tracking-wider mb-1">
                        Status: INVALID
                      </h4>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        No signature transaction was found matching this ID. The transaction may not
                        exist, or the document has been tampered with.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/50 bg-slate-950/30 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 text-center text-xs text-slate-500">
          <p>© 2026 TraceTrust logistics platform. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
