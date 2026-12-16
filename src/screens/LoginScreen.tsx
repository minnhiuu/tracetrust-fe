import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail, Shield } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  getCurrentUserSession,
  getDefaultPathForSession,
  isKnownMspId,
  ROLE_HOME,
} from '../auth/access-control';
import TraceTrustLogo from '../components/ui/TraceTrustLogo';
import { useLogin } from '../features/auth/api/mutations/use-login';

const DEMO_ACCOUNTS = [
  { label: 'Trang trại', role: 'FarmOrg', email: 'farm01@tracetrust.com', pass: 'Org@123456' },
  { label: 'Thú y', role: 'VetOrg', email: 'veterinary01@tracetrust.com', pass: 'Org@123456' },
  { label: 'Vận chuyển', role: 'Transport', email: 'transport01@tracetrust.com', pass: 'Org@123456' },
  { label: 'Lò mổ', role: 'Slaughter', email: 'slaughter01@tracetrust.com', pass: 'Org@123456' },
  { label: 'Siêu thị', role: 'RetailOrg', email: 'retail01@tracetrust.com', pass: 'Org@123456' },
  { label: 'Quản trị', role: 'Regulator', email: 'admin@tracetrust.com', pass: 'Admin@123' },
] as const;

const CHAIN_STAGES = [
  'Trang trại chăn nuôi',
  'Kiểm dịch thú y',
  'Giết mổ & đóng gói',
  'Vận chuyển lạnh',
  'Phân phối & truy xuất QR',
] as const;

export const LoginScreen: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('farm01@tracetrust.com');
  const [password, setPassword] = useState('Org@123456');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loginMutation = useLogin();
  const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;

  useEffect(() => {
    const session = getCurrentUserSession();
    if (session) {
      navigate(getDefaultPathForSession(session), { replace: true });
    }
  }, [navigate]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    loginMutation.mutate(
      { email, password },
      {
        onSuccess: (response) => {
          const fabricMspId = response?.result?.fabricMspId;
          const fallbackPath = isKnownMspId(fabricMspId) ? ROLE_HOME[fabricMspId] : '/';
          navigate(fromPath || fallbackPath, { replace: true });
        },
        onError: (err: unknown) => {
          const apiError = err as { response?: { data?: { message?: string } }; message?: string };
          const message =
            apiError?.response?.data?.message ||
            apiError?.message ||
            'Đăng nhập thất bại. Vui lòng kiểm tra lại email và mật khẩu!';
          setErrorMessage(message);
        },
      }
    );
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="relative lg:w-[48%] xl:w-[46%] bg-emerald-950 text-white flex flex-col justify-between p-6 sm:p-10 lg:p-12 overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1400&q=85"
          alt="Trang trại chăn nuôi"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-25 mix-blend-luminosity scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/95 via-emerald-900/90 to-teal-900/85" />
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 right-0 w-80 h-80 bg-teal-400/15 rounded-full blur-3xl pointer-events-none" />

        {/* Header Logo */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <TraceTrustLogo />
            <span className="font-display font-extrabold text-xl tracking-tight text-white">
              TraceTrust
            </span>
          </div>
        </div>

        {/* Hero & 5-Stage Chain */}
        <div className="relative z-10 my-10 lg:my-0">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-900/80 border border-emerald-500/30 mb-5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-[11px] font-bold tracking-widest uppercase text-emerald-300">
              Hyperledger Fabric Network
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl xl:text-[42px] font-extrabold leading-[1.18] tracking-tight text-white mb-8">
            Minh bạch chuỗi cung ứng{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-teal-200">
              thịt tươi
            </span>
          </h1>

          <div className="relative space-y-2.5 max-w-md">
            <div className="absolute left-[19px] top-5 bottom-5 w-[2px] bg-gradient-to-b from-emerald-400/70 via-emerald-400/40 to-teal-300/60" />
            {CHAIN_STAGES.map((stage, idx) => (
              <div
                key={stage}
                className="relative flex items-center gap-3.5 px-3 py-2.5 rounded-xl bg-white/[0.06] border border-white/10 backdrop-blur-md"
              >
                <div className="relative z-10 w-8 h-8 rounded-lg bg-emerald-500/25 border border-emerald-400/40 flex items-center justify-center text-emerald-200 font-bold text-xs">
                  {idx + 1}
                </div>
                <span className="text-sm font-semibold text-white">{stage}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 pt-5 border-t border-white/15 flex items-center justify-between text-xs text-emerald-100/85">
          <span>
            <strong className="text-white">7 tổ chức</strong> tham gia sổ cái đồng thuận
          </span>
          <Link
            to="/trace"
            className="inline-flex items-center gap-1.5 font-semibold text-emerald-300 hover:text-white transition"
          >
            <span>Tra cứu công khai</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Right Login Form */}
      <div className="relative flex-1 flex flex-col justify-center items-center p-6 sm:p-10 lg:p-14 overflow-hidden bg-slate-900">
        <img
          src="/images/login-meat-bg.jpg"
          alt="Thịt tươi TraceTrust"
          className="absolute inset-0 w-full h-full object-cover object-center scale-105 blur-[6px] saturate-[0.75] brightness-[0.82]"
        />
        {/* Seamless blend from left emerald panel + calm frosted scrim */}
        <div className="hidden lg:block absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-emerald-950/85 to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/55 via-slate-900/50 to-slate-950/65 backdrop-blur-[2px] pointer-events-none" />
        <div className="relative z-10 w-full max-w-[440px] bg-white/95 backdrop-blur-xl rounded-3xl shadow-[0_24px_60px_-15px_rgba(6,78,59,0.45)] border border-white/80 p-7 sm:p-9 transition-all duration-200">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-slate-900">Đăng nhập hệ thống</h2>
          </div>

          {errorMessage && (
            <div className="mb-5 p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-rose-700 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <div className="flex-1">{errorMessage}</div>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="loginEmail"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Email tổ chức
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  id="loginEmail"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="name@tracetrust.com"
                  className="w-full pl-10 pr-4 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="loginPassword"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  id="loginPassword"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-11 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Hiện/Ẩn mật khẩu"
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginMutation.isPending}
              className="w-full py-3.5 px-4 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-700 hover:to-emerald-600 text-white font-semibold text-sm rounded-xl shadow-lg shadow-emerald-600/20 active:scale-[0.99] transition disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2"
            >
              {loginMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang xác thực...</span>
                </>
              ) : (
                <>
                  <span>Đăng nhập vào sổ cái</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200/80" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-3 bg-white text-slate-400 font-medium">Tài khoản thử nghiệm</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((acc) => {
              const selected = email === acc.email;
              return (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                  }}
                  className={`text-left p-2.5 rounded-xl border transition ${
                    selected
                      ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/15'
                      : 'bg-slate-50/70 hover:bg-white border-slate-200/80 hover:border-emerald-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className={`text-xs font-bold ${selected ? 'text-emerald-950' : 'text-slate-800'}`}>
                      {acc.label}
                    </span>
                    {selected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                  </div>
                  <div className={`text-[10px] font-medium ${selected ? 'text-emerald-700' : 'text-slate-400'}`}>
                    {acc.role}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-500">
            Chưa có tài khoản doanh nghiệp?{' '}
            <Link to="/register" className="font-semibold text-emerald-600 hover:text-emerald-700 hover:underline">
              Đăng ký tổ chức
            </Link>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2 text-xs text-slate-400">
          <Shield className="w-3.5 h-3.5 text-emerald-600" />
          <span>Hyperledger Fabric CA</span>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;
