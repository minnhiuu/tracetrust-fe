import {
  AlertTriangle,
  Check,
  CheckCircle,
  Clock,
  Copy,
  Download,
  Eye,
  Globe,
  History,
  Key,
  LayoutDashboard,
  LogOut,
  PenTool,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { CONFIG } from '../../../config';
import api from '../../../services/api';
import { deleteCookie } from '../../../utils/cookie';
import { useUser } from '../../auth/hooks/use-user';

interface Contract {
  id: string;
  title: string;
  status: 'inprogress' | 'active' | 'expiring';
  currentlyWith: string;
  startDate: string;
  endDate: string;
}

const mockContracts: Contract[] = [
  {
    id: 'BATCH-P091',
    title: 'Thịt ba chỉ heo hữu cơ GreenFarm',
    status: 'inprogress',
    currentlyWith: 'Trang trại Chăn nuôi GreenFarm',
    startDate: '2026-08-01',
    endDate: '2026-08-07',
  },
  {
    id: 'BATCH-B110',
    title: 'Thịt thăn đùi bò Angus tuyển chọn',
    status: 'active',
    currentlyWith: 'Nhà máy Giết mổ MeatCo',
    startDate: '2026-07-28',
    endDate: '2026-08-04',
  },
  {
    id: 'BATCH-P034',
    title: 'Sườn non heo sạch chuẩn VietGAP',
    status: 'expiring',
    currentlyWith: 'Hợp tác xã Chăn nuôi Long An',
    startDate: '2026-07-30',
    endDate: '2026-08-05',
  },
  {
    id: 'BATCH-C445',
    title: 'Thịt đùi gà ta Ba Huân organic',
    status: 'active',
    currentlyWith: 'Trung tâm Phân phối FreshFoods',
    startDate: '2026-08-03',
    endDate: '2026-08-09',
  },
];

type TabType = 'inprogress' | 'active' | 'expiringSoon' | 'all';

export default function Dashboard() {
  const { t, i18n } = useTranslation('dashboard');
  const navigate = useNavigate();
  const { user, isLoading } = useUser();
  const [activeTab, setActiveTab] = useState<TabType>('inprogress');
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarActive, setSidebarActive] = useState('dashboard');

  // Sign form state
  const [signerName, setSignerName] = useState('');
  const [documentTitle, setDocumentTitle] = useState('');
  const [content, setContent] = useState('');
  const [isSigning, setIsSigning] = useState(false);
  const [signResult, setSignResult] = useState<any | null>(null);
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
      setSignError('Vui lòng nhập đầy đủ thông tin.');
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
        setSignError('Ký số thất bại.');
      }
    } catch (err: any) {
      setSignError(err?.response?.data?.message || 'Có lỗi xảy ra khi ký.');
    } finally {
      setIsSigning(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyId) {
      setVerifyError('Vui lòng nhập mã giao dịch.');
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
        setVerifyError('Xác thực thất bại.');
      }
    } catch (err: any) {
      setVerifyError(err?.response?.data?.message || 'Có lỗi xảy ra khi xác thực.');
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
    if (url.startsWith('/')) {
      let cleanUrl = url;
      if (CONFIG.API_URL.endsWith('/api/v1') && url.startsWith('/api/v1')) {
        cleanUrl = url.substring(7); // Strip '/api/v1'
      }
      return `${CONFIG.API_URL}${cleanUrl}`;
    }
    return url;
  };
  // Handover state variables
  const [handoverBatchId, setHandoverBatchId] = useState('');
  const [handoverDetails, setHandoverDetails] = useState<any | null>(null);
  const [handoverRecipient, setHandoverRecipient] = useState('');
  const [handoverWeight, setHandoverWeight] = useState('');
  const [handoverStatus, setHandoverStatus] = useState('Đạt tiêu chuẩn nhiệt độ & cảm quan');
  const [isProcessingHandover, setIsProcessingHandover] = useState(false);
  const [handoverResult, setHandoverResult] = useState<any | null>(null);
  const [handoverError, setHandoverError] = useState('');

  const handleFetchBatchDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!handoverBatchId) {
      setHandoverError('Vui lòng nhập mã lô.');
      return;
    }
    setHandoverError('');
    setHandoverResult(null);

    // Strip leading '#' if entered (e.g. #BATCH-P091 -> BATCH-P091)
    const cleanId = handoverBatchId.trim().replace(/^#/, '');

    // Search in local batches
    let batch = mockContracts.find((b) => b.id.toLowerCase() === cleanId.toLowerCase());

    if (!batch) {
      // Fallback: Auto-generate mock batch details for the demo
      batch = {
        id: cleanId.toUpperCase(),
        title: 'Thịt heo sạch truy xuất nguồn gốc (Mock)',
        status: 'inprogress',
        currentlyWith: 'Trang trại Chăn nuôi Organics Farm',
        startDate: '2026-08-01',
        endDate: '2026-08-07',
      };
    }

    setHandoverDetails({
      id: batch.id,
      title: batch.title,
      farm: batch.currentlyWith,
      startDate: batch.startDate,
      endDate: batch.endDate,
      farmSignature: `TX-HASH-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
    });
  };

  const handleConfirmHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!handoverRecipient || !handoverWeight) {
      setHandoverError('Vui lòng nhập đầy đủ Tên người nhận và Khối lượng.');
      return;
    }

    setIsProcessingHandover(true);
    setHandoverError('');
    setHandoverResult(null);

    try {
      const content = `XAC NHAN TIEP NHAN LO HANG
Ma Lo Hang: ${handoverDetails.id}
Ten San Pham: ${handoverDetails.title}
Nguon Goc: ${handoverDetails.farm}
Nguoi Nhan (Lo mo): ${handoverRecipient}
Khoi Luong Thuc Nhan: ${handoverWeight} kg
Tinh Trang Cam Quan: ${handoverStatus}
Ngay Ban Giao: ${new Date().toLocaleDateString()}`;

      const response: any = await api.post('/signatures/sign', {
        signerName: handoverRecipient,
        documentTitle: `Bien Ban Ban Giao Lo Hang - ${handoverDetails.id}`,
        content: content,
      });

      if (response?.result) {
        setHandoverResult(response.result);
        const targetIndex = mockContracts.findIndex((b) => b.id === handoverDetails.id);
        if (targetIndex !== -1) {
          mockContracts[targetIndex].status = 'active'; // Update status to active (Distributed)
        }
      } else {
        setHandoverError('Ký xác nhận bàn giao thất bại.');
      }
    } catch (err: any) {
      setHandoverError(err?.response?.data?.message || 'Có lỗi xảy ra khi ký xác nhận.');
    } finally {
      setIsProcessingHandover(false);
    }
  };

  useEffect(() => {
    if (!isLoading && !user) {
      navigate('/login');
    }
  }, [user, isLoading, navigate]);

  const toggleLanguage = () => {
    const currentLang = i18n.language;
    i18n.changeLanguage(currentLang === 'vi' ? 'en' : 'vi');
  };

  const handleLogout = () => {
    deleteCookie('token');
    deleteCookie('refreshToken');
    navigate('/login');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600" />
      </div>
    );
  }

  const filteredContracts = mockContracts.filter((contract) => {
    // Search filter
    const matchesSearch =
      contract.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contract.id.toLowerCase().includes(searchQuery.toLowerCase());

    // Tab filter
    if (activeTab === 'all') return matchesSearch;
    if (activeTab === 'inprogress') return contract.status === 'inprogress' && matchesSearch;
    if (activeTab === 'active') return contract.status === 'active' && matchesSearch;
    if (activeTab === 'expiringSoon') return contract.status === 'expiring' && matchesSearch;
    return matchesSearch;
  });

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-800">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col justify-between hidden md:flex shrink-0">
        <div>
          {/* Sidebar Brand */}
          <div className="h-16 flex items-center px-6 border-b border-slate-100 space-x-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-rose-600 to-amber-500 flex items-center justify-center text-white font-bold">
              T
            </div>
            <span className="font-bold text-lg bg-gradient-to-r from-rose-600 to-amber-600 bg-clip-text text-transparent">
              TraceTrust
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            <button
              type="button"
              onClick={() => setSidebarActive('dashboard')}
              className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                sidebarActive === 'dashboard'
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <LayoutDashboard className="w-5 h-5" />
              <span>{t('sidebar.dashboard')}</span>
            </button>

            <button
              type="button"
              onClick={() => setSidebarActive('admin')}
              className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                sidebarActive === 'admin'
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Shield className="w-5 h-5" />
              <span>{t('sidebar.admin')}</span>
            </button>

            <button
              type="button"
              onClick={() => setSidebarActive('history')}
              className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                sidebarActive === 'history'
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <History className="w-5 h-5" />
              <span>{t('sidebar.contractHistory')}</span>
            </button>

            <button
              type="button"
              onClick={() => setSidebarActive('profile')}
              className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                sidebarActive === 'profile'
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <User className="w-5 h-5" />
              <span>{t('sidebar.userProfile')}</span>
            </button>

            <button
              type="button"
              onClick={() => setSidebarActive('signature')}
              className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                sidebarActive === 'signature'
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 hover:text-slate-900'
              }`}
            >
              <PenTool
                className={`w-5 h-5 ${sidebarActive === 'signature' ? 'text-blue-600' : 'text-rose-500'}`}
              />
              <span className={sidebarActive === 'signature' ? 'font-bold' : ''}>
                Ký số SmartCA
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSidebarActive('handover')}
              className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                sidebarActive === 'handover'
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <ShieldCheck
                className={`w-5 h-5 ${sidebarActive === 'handover' ? 'text-blue-600' : 'text-emerald-500'}`}
              />
              <span className={sidebarActive === 'handover' ? 'font-bold' : ''}>
                Xác nhận bàn giao
              </span>
            </button>
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-100">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-all"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-grow flex flex-col min-w-0">
        {/* Blue Banner Header */}
        <header className="bg-gradient-to-r from-blue-600 to-sky-500 text-white px-6 md:px-8 py-8 relative">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
            <div>
              <span className="text-xs uppercase font-bold tracking-widest opacity-80">
                Blockchain Traceability Network
              </span>
              <h1 className="text-xl md:text-2xl font-extrabold tracking-tight mt-0.5 uppercase">
                QUẢN LÝ THỊT TƯƠI SỐNG TRACETRUST
              </h1>
            </div>

            {/* Header Actions */}
            <div className="flex items-center space-x-4">
              {/* Search Box */}
              <div className="relative w-full max-w-[280px]">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-white/60">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder={t('search')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white/10 hover:bg-white/15 focus:bg-white/20 border border-white/20 rounded-lg text-white placeholder:text-white/60 focus:outline-none transition-all"
                />
              </div>

              {/* Language Switcher */}
              <button
                type="button"
                onClick={toggleLanguage}
                className="flex items-center space-x-1.5 bg-white/10 hover:bg-white/15 border border-white/20 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
              >
                <Globe className="w-4 h-4" />
                <span className="uppercase">{i18n.language}</span>
              </button>

              {/* Mobile Logout (visible on smaller screens) */}
              <button
                type="button"
                onClick={handleLogout}
                className="md:hidden p-2 bg-white/10 hover:bg-white/15 rounded-lg border border-white/20"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Content Body */}
        <main className="p-6 md:p-8 flex-grow -mt-4 relative z-10 max-w-7xl mx-auto w-full space-y-6">
          {sidebarActive === 'dashboard' && (
            <Card className="shadow-lg border-0 overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 border-b border-slate-100">
                <CardTitle className="text-lg font-bold text-slate-800">
                  {t('contractList')}
                </CardTitle>
                <Button className="flex items-center space-x-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg border-0 shadow-md">
                  <Plus className="w-4 h-4" />
                  <span className="text-sm font-semibold">{t('addNewContract')}</span>
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                {/* Tab Bar */}
                <div className="flex border-b border-slate-100 bg-slate-50/50 px-4">
                  {(['inprogress', 'active', 'expiringSoon', 'all'] as TabType[]).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActiveTab(tab)}
                      className={`px-4 py-3.5 text-sm font-semibold border-b-2 transition-all cursor-pointer ${
                        activeTab === tab
                          ? 'border-blue-600 text-blue-600 font-bold'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {t(`tabs.${tab}`)}
                    </button>
                  ))}
                </div>

                {/* Table Section */}
                <div className="p-6 bg-white">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="font-bold text-slate-800 text-base">
                      {activeTab === 'inprogress' && 'InProgress Contract List'}
                      {activeTab === 'active' && 'Active Contract List'}
                      {activeTab === 'expiringSoon' && 'Expiring Contract List'}
                      {activeTab === 'all' && 'All Contract List'}
                    </h3>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex items-center space-x-1.5 text-slate-600 border-slate-200"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{t('refresh')}</span>
                    </Button>
                  </div>

                  {/* Data Table */}
                  <div className="overflow-x-auto border border-slate-100 rounded-lg">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 text-xs font-bold uppercase tracking-wider">
                          <th className="px-6 py-3.5">{t('table.id')}</th>
                          <th className="px-6 py-3.5">{t('table.title')}</th>
                          <th className="px-6 py-3.5">{t('table.status')}</th>
                          <th className="px-6 py-3.5">{t('table.currentlyWith')}</th>
                          <th className="px-6 py-3.5">{t('table.startDate')}</th>
                          <th className="px-6 py-3.5">{t('table.endDate')}</th>
                          <th className="px-6 py-3.5 text-center">{t('table.view')}</th>
                          <th className="px-6 py-3.5 text-center">{t('table.action')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredContracts.length > 0 ? (
                          filteredContracts.map((contract) => (
                            <tr
                              key={contract.id}
                              className="hover:bg-slate-50/50 transition-colors"
                            >
                              <td className="px-6 py-4 font-medium text-slate-500">
                                #{contract.id}
                              </td>
                              <td className="px-6 py-4 font-semibold text-slate-800">
                                {contract.title}
                              </td>
                              <td className="px-6 py-4">
                                <span
                                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                                    contract.status === 'inprogress'
                                      ? 'bg-amber-50 text-amber-600'
                                      : contract.status === 'active'
                                        ? 'bg-green-50 text-green-600'
                                        : 'bg-red-50 text-red-600'
                                  }`}
                                >
                                  {contract.status}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-slate-600">{contract.currentlyWith}</td>
                              <td className="px-6 py-4 text-slate-500">{contract.startDate}</td>
                              <td className="px-6 py-4 text-slate-500">{contract.endDate}</td>
                              <td className="px-6 py-4 text-center">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 px-2.5 border-blue-200 text-blue-600 hover:bg-blue-50/50"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </Button>
                              </td>
                              <td className="px-6 py-4 text-center">
                                <Button
                                  size="sm"
                                  className="h-8 px-3 bg-blue-600 text-white hover:bg-blue-700 border-0 flex items-center space-x-1 mx-auto"
                                >
                                  <CheckCircle className="w-3.5 h-3.5" />
                                  <span className="text-xs font-semibold">
                                    {t('table.approve')}
                                  </span>
                                </Button>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={8} className="text-center py-10 text-slate-400">
                              No contracts found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {sidebarActive === 'signature' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 text-slate-800">
              {/* Left Column: Sign */}
              <Card className="shadow-lg border-0 bg-white">
                <CardHeader className="border-b border-slate-100">
                  <CardTitle className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    <PenTool className="h-5 w-5 text-blue-600" />
                    <span>1. Khai báo & Ký số Lô hàng</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <form onSubmit={handleSign} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                        Tên người ký (Cán bộ kiểm dịch / Đại diện trang trại)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Nguyễn Văn A"
                        value={signerName}
                        onChange={(e) => setSignerName(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                        Tiêu đề lô hàng
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Lô thịt ba chỉ heo VietGAP - GreenFarm #2026"
                        value={documentTitle}
                        onChange={(e) => setDocumentTitle(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                        Nội dung chi tiết lô hàng (Nguồn gốc, Tiêu chuẩn, Giết mổ,...)
                      </label>
                      <textarea
                        rows={6}
                        placeholder="Nhập thông tin kiểm dịch, lịch trình di chuyển, trang trại xuất xứ..."
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono text-xs"
                      />
                    </div>

                    {signError && (
                      <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-lg text-xs flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        <span>{signError}</span>
                      </div>
                    )}

                    <Button
                      type="submit"
                      disabled={isSigning}
                      className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold py-2.5 rounded-lg transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {isSigning ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          Đang kết nối VNPT SmartCA...
                        </>
                      ) : (
                        <>
                          <PenTool className="h-4 w-4" />
                          Thực hiện ký số SmartCA
                        </>
                      )}
                    </Button>
                  </form>

                  {/* Sign Result */}
                  {signResult && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs font-mono mt-4 animate-in fade-in duration-300">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2">
                        <span className="text-emerald-600 font-bold flex items-center gap-1">
                          <ShieldCheck className="h-4 w-4" /> ĐÃ KÝ THÀNH CÔNG
                        </span>
                        <a
                          href={getDownloadLink(signResult.downloadUrl)}
                          download
                          className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold py-1.5 px-3 rounded-lg flex items-center gap-1.5 transition-all"
                        >
                          <Download className="h-3 w-3" /> Tải PDF Đã Ký
                        </a>
                      </div>

                      <div className="space-y-2">
                        <div>
                          <div className="flex items-center justify-between text-slate-500 font-semibold mb-1">
                            <span>Mã Giao Dịch (UUID)</span>
                            <button
                              onClick={() => copyToClipboard(signResult.transactionId, 'id')}
                              className="text-slate-400 hover:text-slate-600 hover:text-slate-800 p-0.5"
                            >
                              {copiedId ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                          <div className="bg-white p-2 rounded border border-slate-200 text-slate-800 break-all select-all">
                            {signResult.transactionId}
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-slate-500 font-semibold mb-1">
                            <span>Mã Băm Tài Liệu (SHA-256)</span>
                            <button
                              onClick={() => copyToClipboard(signResult.hash, 'hash')}
                              className="text-slate-400 hover:text-slate-600 hover:text-slate-800 p-0.5"
                            >
                              {copiedHash ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                          <div className="bg-white p-2 rounded border border-slate-200 text-slate-800 break-all">
                            {signResult.hash}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <span className="block text-slate-500 font-semibold mb-1">
                              Trạng Thái CA
                            </span>
                            <div className="bg-emerald-50/50 border border-emerald-100 text-emerald-600 font-bold p-2 rounded text-center">
                              SIGNED
                            </div>
                          </div>
                          <div>
                            <span className="block text-slate-500 font-semibold mb-1">
                              Thời Gian Ký
                            </span>
                            <div className="bg-white p-2 rounded border border-slate-200 text-slate-800 text-center flex items-center justify-center gap-1">
                              <Clock className="h-3 w-3 text-slate-400" />
                              {new Date(signResult.signedTime).toLocaleTimeString()}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Right Column: Verify */}
              <Card className="shadow-lg border-0 bg-white h-fit">
                <CardHeader className="border-b border-slate-100">
                  <CardTitle className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    <Search className="h-5 w-5 text-indigo-600" />
                    <span>2. Xác thực Chứng thư & Lô hàng</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <form onSubmit={handleVerify} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                        Mã Giao Dịch Chữ Ký (Transaction ID)
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="Dán mã UUID giao dịch vào đây để kiểm tra..."
                          value={verifyId}
                          onChange={(e) => setVerifyId(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-4 pr-10 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-mono text-sm"
                        />
                        <Key className="absolute right-3 top-3 h-4 w-4 text-slate-400" />
                      </div>
                    </div>

                    {verifyError && (
                      <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-lg text-xs flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        <span>{verifyError}</span>
                      </div>
                    )}

                    <Button
                      type="submit"
                      disabled={isVerifying}
                      className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-semibold py-2.5 rounded-lg transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {isVerifying ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          Đang kiểm tra cơ sở dữ liệu...
                        </>
                      ) : (
                        <>
                          <Search className="h-4 w-4" />
                          Xác thực Giao dịch
                        </>
                      )}
                    </Button>
                  </form>

                  {/* Verify Result */}
                  {verifyResult && (
                    <div className="mt-4 animate-in fade-in duration-300">
                      {verifyResult === 'VALID' ? (
                        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3">
                          <div className="bg-emerald-500/10 p-2 rounded-lg text-emerald-600 shrink-0">
                            <ShieldCheck className="h-5 w-5" />
                          </div>
                          <div>
                            <h4 className="font-bold text-emerald-700 text-xs uppercase tracking-wider mb-1">
                              KẾT QUẢ: HỢP LỆ (VALID)
                            </h4>
                            <p className="text-[11px] text-emerald-800 leading-relaxed">
                              Giao dịch chữ ký số tồn tại trên Blockchain/Database. Lô hàng thịt
                              tươi sống được xác minh nguồn gốc rõ ràng, thông tin nguyên vẹn và
                              không bị chỉnh sửa.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
                          <div className="bg-red-500/10 p-2 rounded-lg text-red-600 shrink-0">
                            <AlertTriangle className="h-5 w-5" />
                          </div>
                          <div>
                            <h4 className="font-bold text-red-700 text-xs uppercase tracking-wider mb-1">
                              KẾT QUẢ: KHÔNG HỢP LỆ (INVALID)
                            </h4>
                            <p className="text-[11px] text-red-800 leading-relaxed">
                              Không tìm thấy giao dịch chữ ký số nào tương ứng với mã này. Lô hàng
                              không được hệ thống xác minh hoặc thông tin đã bị chỉnh sửa phi pháp.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {sidebarActive === 'handover' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 text-slate-800">
              {/* Left Column: Retrieve & Batch Information */}
              <Card className="shadow-lg border-0 bg-white">
                <CardHeader className="border-b border-slate-100">
                  <CardTitle className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    <Search className="h-5 w-5 text-emerald-600" />
                    <span>1. Nhập Mã Lô & Kiểm tra nguồn gốc</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <form onSubmit={handleFetchBatchDetails} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                        Nhập Mã Lô Hàng Tiếp Nhận (Từ Trang Trại)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="e.g. BATCH-P091"
                          value={handoverBatchId}
                          onChange={(e) => setHandoverBatchId(e.target.value)}
                          className="flex-grow bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm font-mono"
                        />
                        <Button
                          type="submit"
                          className="bg-blue-600 text-white font-semibold px-4 hover:bg-blue-700"
                        >
                          Truy xuất
                        </Button>
                      </div>
                    </div>
                  </form>

                  {handoverError && (
                    <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-lg text-xs flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>{handoverError}</span>
                    </div>
                  )}

                  {/* Batch Source Details */}
                  {handoverDetails && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
                      <h4 className="font-bold text-slate-700 border-b border-slate-200 pb-2">
                        THÔNG TIN CHĂN NUÔI BAN ĐẦU
                      </h4>
                      <div className="grid grid-cols-2 gap-y-2 gap-x-4">
                        <div>
                          <span className="text-slate-500 block">Sản phẩm:</span>
                          <span className="font-semibold text-slate-800">
                            {handoverDetails.title}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Trang trại xuất xứ:</span>
                          <span className="font-semibold text-slate-800">
                            {handoverDetails.farm}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Ngày nuôi/xuất:</span>
                          <span className="font-semibold text-slate-800">
                            {handoverDetails.startDate}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Trạng thái lô:</span>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-600">
                            Chưa tiếp nhận
                          </span>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-slate-200">
                        <span className="text-slate-500 block mb-1">
                          Chữ ký điện tử trang trại (Blockchain Verified):
                        </span>
                        <div className="bg-white border border-slate-200 p-1.5 rounded font-mono text-[10px] text-slate-600 break-all select-all flex items-center justify-between">
                          <span>{handoverDetails.farmSignature}</span>
                          <span className="text-emerald-600 font-bold shrink-0">✓ VERIFIED</span>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Right Column: Handover Confirmation & Signing */}
              <Card className="shadow-lg border-0 bg-white">
                <CardHeader className="border-b border-slate-100">
                  <CardTitle className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    <PenTool className="h-5 w-5 text-indigo-600" />
                    <span>2. Ký xác nhận Bàn giao (Lò mổ)</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <form onSubmit={handleConfirmHandover} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                        Tên Người Tiếp Nhận (Tại Lò Mổ)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Lê Minh Khoa - Trưởng bộ phận"
                        value={handoverRecipient}
                        onChange={(e) => setHandoverRecipient(e.target.value)}
                        disabled={!handoverDetails}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                        Khối lượng thực tế nhận được (kg)
                      </label>
                      <input
                        type="number"
                        placeholder="e.g. 250"
                        value={handoverWeight}
                        onChange={(e) => setHandoverWeight(e.target.value)}
                        disabled={!handoverDetails}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                        Tình trạng kiểm tra cảm quan
                      </label>
                      <select
                        value={handoverStatus}
                        onChange={(e) => setHandoverStatus(e.target.value)}
                        disabled={!handoverDetails}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm disabled:opacity-50"
                      >
                        <option value="Đạt tiêu chuẩn nhiệt độ & cảm quan">
                          Đạt tiêu chuẩn nhiệt độ & cảm quan
                        </option>
                        <option value="Đạt tiêu chuẩn, cần kiểm tra sâu hơn">
                          Đạt tiêu chuẩn, cần kiểm tra sâu hơn
                        </option>
                        <option value="Không đạt tiêu chuẩn cảm quan (Từ chối nhận)">
                          Không đạt tiêu chuẩn cảm quan (Từ chối nhận)
                        </option>
                      </select>
                    </div>

                    <Button
                      type="submit"
                      disabled={isProcessingHandover || !handoverDetails}
                      className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-semibold py-2.5 rounded-lg transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {isProcessingHandover ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          Đang ký xác nhận lên Blockchain...
                        </>
                      ) : (
                        <>
                          <PenTool className="h-4 w-4" />
                          Xác nhận & Ký số SmartCA
                        </>
                      )}
                    </Button>
                  </form>

                  {/* Handover Result details */}
                  {handoverResult && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-3 text-xs font-mono mt-4 animate-in fade-in duration-300">
                      <div className="flex items-center justify-between border-b border-emerald-200 pb-2 mb-2">
                        <span className="text-emerald-600 font-bold flex items-center gap-1">
                          <ShieldCheck className="h-4 w-4" /> GIAO DỊCH BLOCKCHAIN ĐÃ GHI NHẬN
                        </span>
                        <a
                          href={getDownloadLink(handoverResult.downloadUrl)}
                          download
                          className="bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-semibold py-1 px-2.5 rounded flex items-center gap-1 transition-all"
                        >
                          <Download className="h-3 w-3" /> Tải Biên Bản Ký
                        </a>
                      </div>
                      <div className="space-y-1 text-[11px] text-slate-700">
                        <div>
                          <span className="text-slate-500 block">Mã giao dịch tiếp nhận:</span>
                          <span className="text-slate-800 break-all select-all font-semibold">
                            {handoverResult.transactionId}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Mã băm biên bản tiếp nhận:</span>
                          <span className="text-slate-800 break-all">{handoverResult.hash}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Thời gian xác thực:</span>
                          <span className="text-slate-800 font-semibold">
                            {new Date(handoverResult.signedTime).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {sidebarActive !== 'dashboard' &&
            sidebarActive !== 'signature' &&
            sidebarActive !== 'handover' && (
              <Card className="shadow-lg border-0 p-6 bg-white">
                <h3 className="font-bold text-slate-800 text-lg uppercase mb-2">
                  {sidebarActive} view
                </h3>
                <p className="text-slate-500">Màn hình đang phát triển...</p>
              </Card>
            )}
        </main>

        {/* Footer */}
        <footer className="py-6 text-center text-xs text-slate-400 border-t border-slate-200 bg-white">
          <div className="max-w-7xl mx-auto px-8 flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0">
            <span className="font-semibold text-slate-600">{user?.fullName || 'User'}</span>
            <div className="flex space-x-6 text-slate-500">
              <a href="#contact" className="hover:text-blue-600 transition-colors">
                Contact
              </a>
              <a href="#about" className="hover:text-blue-600 transition-colors">
                About Me
              </a>
              <span className="text-slate-400">{user?.email || ''}</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
