import { Globe, Lock, Mail, User } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/button';
import { Card, CardContent } from '../../../components/ui/card';
import { Input } from '../../../components/ui/input';

export default function Register() {
  const { t, i18n } = useTranslation('auth');
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      alert('Passwords do not match');
      return;
    }
    // Simulate register success and redirect
    navigate('/login');
  };

  const toggleLanguage = () => {
    const currentLang = i18n.language;
    i18n.changeLanguage(currentLang === 'vi' ? 'en' : 'vi');
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between bg-[#111827]">
      {/* Curved Blue Top Banner */}
      <div
        className="absolute top-0 left-0 right-0 h-[50vh] bg-gradient-to-r from-[#1e40af] to-[#0ea5e9]"
        style={{
          clipPath: 'ellipse(120% 80% at 50% 0%)',
        }}
      />

      {/* Top Header Links */}
      <header className="relative z-10 flex justify-between items-center px-8 py-6 text-white max-w-7xl mx-auto w-full">
        <button
          type="button"
          className="flex items-center space-x-2 font-semibold text-lg cursor-pointer"
          onClick={() => navigate('/')}
        >
          <img
            src="/favicon.png"
            alt="Logo"
            className="w-8 h-8 filter brightness-110"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <span>Agreement</span>
        </button>
        <div className="flex items-center space-x-6 text-sm font-medium">
          <button
            type="button"
            onClick={toggleLanguage}
            className="flex items-center space-x-1.5 hover:text-slate-200 transition-colors bg-white/10 px-3 py-1.5 rounded-lg border border-white/20"
          >
            <Globe className="w-4 h-4" />
            <span className="uppercase">{i18n.language}</span>
          </button>
          <Link
            to="/register"
            className="flex items-center space-x-1 hover:text-slate-200 transition-colors font-semibold"
          >
            <span>{t('register')}</span>
          </Link>
          <Link
            to="/login"
            className="flex items-center space-x-1 hover:text-slate-200 transition-colors"
          >
            <span>{t('login')}</span>
          </Link>
        </div>
      </header>

      {/* Main Register Form */}
      <main className="relative z-10 flex-grow flex flex-col items-center justify-center px-4 py-12">
        <h1 className="text-white text-3xl md:text-4xl font-bold mb-8 text-center max-w-lg">
          {t('agreementTitle')}
        </h1>

        <Card className="w-full max-w-[450px] bg-white border-0 shadow-2xl rounded-2xl overflow-hidden">
          <CardContent className="p-8 pt-8">
            <div className="text-center mb-6">
              <span className="text-slate-400 text-sm">{t('signUpCredentials')}</span>
            </div>

            <form onSubmit={handleRegister} className="space-y-5">
              {/* Full Name Input */}
              <div className="space-y-1.5">
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <User className="w-4 h-4" />
                  </span>
                  <Input
                    type="text"
                    placeholder={t('fullName')}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="pl-10 h-11 bg-slate-50 border-slate-200 focus-visible:ring-blue-500"
                    required
                  />
                </div>
              </div>

              {/* Email Input */}
              <div className="space-y-1.5">
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Mail className="w-4 h-4" />
                  </span>
                  <Input
                    type="email"
                    placeholder={t('email')}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 h-11 bg-slate-50 border-slate-200 focus-visible:ring-blue-500"
                    required
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-1.5">
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Lock className="w-4 h-4" />
                  </span>
                  <Input
                    type="password"
                    placeholder={t('password')}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 h-11 bg-slate-50 border-slate-200 focus-visible:ring-blue-500"
                    required
                  />
                </div>
              </div>

              {/* Confirm Password Input */}
              <div className="space-y-1.5">
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Lock className="w-4 h-4" />
                  </span>
                  <Input
                    type="password"
                    placeholder={t('confirmPassword')}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="pl-10 h-11 bg-slate-50 border-slate-200 focus-visible:ring-blue-500"
                    required
                  />
                </div>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                className="w-full h-11 bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-700 hover:to-sky-600 border-0 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all"
              >
                {t('register')}
              </Button>
            </form>

            <div className="mt-6 text-center text-sm">
              <Link to="/login" className="text-blue-600 hover:underline">
                {t('alreadyHaveAccount')}
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Footer */}
      <footer className="relative z-10 py-6 text-center text-xs text-slate-500 border-t border-slate-800 bg-[#0f172a]/50">
        <p>&copy; {new Date().getFullYear()} Agreement Management. All rights reserved.</p>
      </footer>
    </div>
  );
}
