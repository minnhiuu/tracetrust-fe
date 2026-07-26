import {
  CheckCircle,
  Eye,
  Globe,
  History,
  LayoutDashboard,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Shield,
  User,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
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
    id: '57a5069',
    title: 'test agreement 1',
    status: 'inprogress',
    currentlyWith: 'org1',
    startDate: '2023-12-01',
    endDate: '2023-12-24',
  },
  {
    id: 'b12a890',
    title: 'Vendor Service Level Agreement',
    status: 'active',
    currentlyWith: 'Legal Dept',
    startDate: '2024-01-15',
    endDate: '2025-01-14',
  },
  {
    id: 'c34d567',
    title: 'Office Rental Lease Contract',
    status: 'expiring',
    currentlyWith: 'Accounting',
    startDate: '2023-06-01',
    endDate: '2026-06-01',
  },
  {
    id: 'd90e123',
    title: 'Non-Disclosure Agreement (NDA)',
    status: 'active',
    currentlyWith: 'HR Dept',
    startDate: '2025-02-01',
    endDate: '2028-02-01',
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
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-sky-500 flex items-center justify-center text-white font-bold">
              A
            </div>
            <span className="font-bold text-lg bg-gradient-to-r from-blue-600 to-sky-600 bg-clip-text text-transparent">
              Agreement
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
                System Overview
              </span>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight mt-0.5">
                DASHBOARD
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
                          <tr key={contract.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-6 py-4 font-medium text-slate-500">#{contract.id}</td>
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
                                <span className="text-xs font-semibold">{t('table.approve')}</span>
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
