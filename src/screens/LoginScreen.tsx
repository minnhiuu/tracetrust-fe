import { AlertCircle, Loader2, Lock, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLogin } from '../features/auth/api/mutations/use-login';

export const LoginScreen: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@tracetrust.com');
  const [password, setPassword] = useState('Admin@123');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loginMutation = useLogin();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    loginMutation.mutate(
      { email, password },
      {
        onSuccess: () => {
          navigate('/');
        },
        onError: (err: any) => {
          const message =
            err?.response?.data?.message ||
            err?.message ||
            'Đăng nhập thất bại. Vui lòng kiểm tra lại email và mật khẩu!';
          setErrorMessage(message);
        },
      }
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Dynamic Glowing Ambient Lighting */}
      <div className="absolute top-1/3 left-1/3 w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-[120px] pointer-events-none animate-pulse" />
      <div className="absolute bottom-1/3 right-1/3 w-[500px] h-[500px] bg-teal-500/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Login Card */}
      <div className="w-full max-w-md bg-slate-900/80 border border-slate-800/80 rounded-3xl p-8 sm:p-10 shadow-2xl backdrop-blur-xl relative z-10">
        
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="h-16 w-16 bg-gradient-to-tr from-emerald-500 to-teal-400 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-emerald-500/25 transform hover:scale-105 transition-transform duration-300">
            <ShieldCheck className="w-10 h-10 text-slate-950" />
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center justify-center gap-2">
            TraceTrust <Sparkles className="w-5 h-5 text-emerald-400 animate-pulse" />
          </h1>
          <p className="text-sm text-slate-400 mt-2 font-medium">
            Hệ thống truy xuất nguồn gốc thịt tươi Blockchain
          </p>
        </div>

        {/* Error Notification Banner */}
        {errorMessage && (
          <div className="mb-6 p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-start gap-3 text-rose-400 text-sm animate-shake">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex-1">{errorMessage}</div>
          </div>
        )}

        {/* Form Inputs */}
        <form onSubmit={handleLogin} className="space-y-6">
          {/* Email Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Địa chỉ Email
            </label>
            <div className="relative">
              <Mail className="w-5 h-5 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="admin@tracetrust.com"
                className="w-full pl-11 pr-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all text-sm"
              />
            </div>
          </div>

          {/* Password Input */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Mật khẩu
              </label>
            </div>
            <div className="relative">
              <Lock className="w-5 h-5 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="w-full pl-11 pr-4 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all text-sm"
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loginMutation.isPending}
            className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold rounded-xl shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/35 transition-all transform active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm"
          >
            {loginMutation.isPending ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Đang xác thực...</span>
              </>
            ) : (
              <span>Đăng nhập Hệ Thống</span>
            )}
          </button>
        </form>

        {/* Quick Demo Accounts Selection */}
        <div className="mt-6 pt-5 border-t border-slate-800/80 space-y-3">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider text-center">
            Chọn nhanh tài khoản Test theo nghiệp vụ
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setEmail('farm01@tracetrust.com');
                setPassword('Org@123456');
              }}
              className="px-2.5 py-2 rounded-lg bg-slate-950/70 border border-emerald-500/30 hover:border-emerald-500 text-emerald-400 font-medium text-left transition-colors"
            >
              🌾 Nông trại (Farm Org)
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('veterinary01@tracetrust.com');
                setPassword('Org@123456');
              }}
              className="px-2.5 py-2 rounded-lg bg-slate-950/70 border border-sky-500/30 hover:border-sky-500 text-sky-400 font-medium text-left transition-colors"
            >
              🩺 Thú y (Vet Org)
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('transport01@tracetrust.com');
                setPassword('Org@123456');
              }}
              className="px-2.5 py-2 rounded-lg bg-slate-950/70 border border-amber-500/30 hover:border-amber-500 text-amber-400 font-medium text-left transition-colors"
            >
              🚚 Vận chuyển (Transport)
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('slaughter01@tracetrust.com');
                setPassword('Org@123456');
              }}
              className="px-2.5 py-2 rounded-lg bg-slate-950/70 border border-rose-500/30 hover:border-rose-500 text-rose-400 font-medium text-left transition-colors"
            >
              🔪 Lò mổ (Slaughter)
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('retail01@tracetrust.com');
                setPassword('Org@123456');
              }}
              className="px-2.5 py-2 rounded-lg bg-slate-950/70 border border-purple-500/30 hover:border-purple-500 text-purple-400 font-medium text-left transition-colors"
            >
              🏪 Siêu thị (Retail Org)
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('admin@tracetrust.com');
                setPassword('Admin@123');
              }}
              className="px-2.5 py-2 rounded-lg bg-slate-950/70 border border-slate-700 hover:border-slate-500 text-slate-300 font-medium text-left transition-colors"
            >
              🛡️ Quản trị (Regulator)
            </button>
          </div>
        </div>

        {/* Footer info */}
        <div className="mt-6 pt-4 border-t border-slate-800/60 text-center text-xs text-slate-500">
          TraceTrust Enterprise Security • Hyperledger Fabric v2.5
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;
