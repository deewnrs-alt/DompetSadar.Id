import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, MailCheck, ShieldAlert } from 'lucide-react';
import { DompetMascot } from '../components/DompetMascot';
import { loginWithEmail, registerWithEmail, sendPasswordReset } from '../services/authService';

interface AuthPageProps {
  initialMode: 'login' | 'register';
  prefilledName?: string;
  hasPendingOnboarding?: boolean;
  onAuthSuccess: (params: { uid: string; email: string; displayName: string; mode: 'login' | 'register' }) => Promise<void> | void;
  onSwitchMode: (mode: 'login' | 'register') => void;
  onBack: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AuthPage: React.FC<AuthPageProps> = ({
  initialMode,
  prefilledName = '',
  hasPendingOnboarding = false,
  onAuthSuccess,
  onSwitchMode,
  onBack,
}) => {
  const [name, setName] = useState(prefilledName);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [needsFirebaseProviderSetup, setNeedsFirebaseProviderSetup] = useState(false);

  const [showForgotBox, setShowForgotBox] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetStatus, setResetStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [resetLoading, setResetLoading] = useState(false);

  const isRegister = initialMode === 'register';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setNeedsFirebaseProviderSetup(false);

    if (isRegister && !name.trim()) {
      setErrorMsg('Nama lengkap atau panggilan wajib diisi.');
      return;
    }
    if (!email.trim()) {
      setErrorMsg('Email wajib diisi.');
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMsg('Format email tidak valid. Pastikan memakai format seperti nama@kampus.ac.id.');
      return;
    }
    if (!password) {
      setErrorMsg('Password wajib diisi.');
      return;
    }
    if (isRegister) {
      if (password.length < 6) {
        setErrorMsg('Password minimal 6 karakter agar akunmu tetap aman.');
        return;
      }
      if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
        setErrorMsg('Gunakan kombinasi huruf dan angka pada password.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Password dan konfirmasi password tidak cocok.');
        return;
      }
    }

    setLoading(true);
    try {
      const result = isRegister
        ? await registerWithEmail(name.trim(), email.trim(), password)
        : await loginWithEmail(email.trim(), password);

      if (result.errorMessage || !result.user) {
        setErrorMsg(result.errorMessage ?? 'Autentikasi gagal.');
        setNeedsFirebaseProviderSetup(Boolean(result.needsEmailPasswordSetup));
        setLoading(false);
        return;
      }

      await onAuthSuccess({
        uid: result.user.uid,
        email: result.user.email || email.trim(),
        displayName: result.user.displayName || name.trim() || 'Mahasiswa',
        mode: isRegister ? 'register' : 'login',
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan saat menyiapkan akun. Data onboarding sementara tetap tersimpan.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetStatus(null);
    if (!resetEmail.trim() || !EMAIL_REGEX.test(resetEmail.trim())) {
      setResetStatus({ ok: false, message: 'Masukkan alamat email yang valid untuk pemulihan password.' });
      return;
    }
    setResetLoading(true);
    const res = await sendPasswordReset(resetEmail.trim());
    setResetStatus(res);
    setResetLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] py-8 px-4 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-between mb-5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-bold text-[#5A5568] hover:text-[#302B3A] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>

          <div className="flex items-center gap-2">
            <DompetMascot mood="happy" size={38} showCoins={false} />
            <span className="font-display font-bold text-lg text-[#302B3A]">DompetSadar</span>
          </div>
        </div>

        <div className="bg-white rounded-[2rem] border border-[#E5DFF2] p-6 sm:p-8 shadow-sm animate-fade-slide-up">
          <div className="text-center mb-6">
            <div className="flex justify-center mb-2">
              <DompetMascot mood={isRegister ? 'celebrate' : 'waving'} size={86} showCoins={false} />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#302B3A]">
              {isRegister ? 'Buat Akun DompetSadar' : 'Masuk ke DompetSadar'}
            </h1>
            <p className="mt-1 text-sm text-[#777384]">
              {isRegister
                ? hasPendingOnboarding
                  ? 'Data onboardingmu sudah siap! Simpan ke akun pribadimu sekarang.'
                  : 'Daftar untuk menyimpan siklus keuangan dan akses dari perangkat mana saja.'
                : 'Lanjutkan perencanaan dan pantau Safe-to-Spend terbarumu.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {isRegister && (
              <div>
                <label className="block text-sm font-bold text-[#302B3A] mb-1.5">
                  Nama lengkap atau panggilan
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Nadya Putri"
                  maxLength={80}
                  className="w-full px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#DCD5EA] focus:outline-none focus:border-[#B9A2E8] text-sm font-semibold"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-bold text-[#302B3A] mb-1.5">
                {isRegister ? 'Email mahasiswa' : 'Email'}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@mahasiswa.ac.id"
                autoComplete="email"
                className="w-full px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#DCD5EA] focus:outline-none focus:border-[#B9A2E8] text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[#302B3A] mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isRegister ? 'Minimal 6 karakter (huruf & angka)' : 'Masukkan password'}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  className="w-full pl-4 pr-12 py-3 rounded-2xl bg-[#FAF9F6] border border-[#DCD5EA] focus:outline-none focus:border-[#B9A2E8] text-sm font-semibold"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-xl text-[#777384] hover:text-[#302B3A]"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isRegister && (
              <div>
                <label className="block text-sm font-bold text-[#302B3A] mb-1.5">
                  Konfirmasi password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi password"
                    autoComplete="new-password"
                    className="w-full pl-4 pr-12 py-3 rounded-2xl bg-[#FAF9F6] border border-[#DCD5EA] focus:outline-none focus:border-[#B9A2E8] text-sm font-semibold"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-xl text-[#777384] hover:text-[#302B3A]"
                    aria-label={
                      showConfirmPassword ? 'Sembunyikan konfirmasi password' : 'Tampilkan konfirmasi password'
                    }
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {!isRegister && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotBox((prev) => !prev);
                    setResetEmail(email);
                    setResetStatus(null);
                  }}
                  className="text-xs font-bold text-[#5C4591] hover:underline"
                >
                  Lupa Password?
                </button>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-2xl bg-[#FDECEC] border border-[#ED9D9D] p-3.5 text-sm font-bold text-[#8F2929]">
                {errorMsg}
              </div>
            )}

            {needsFirebaseProviderSetup && (
              <div className="rounded-2xl bg-[#FEF8E2] border border-[#F5E4AE] p-4 text-xs text-[#7A5B0C] space-y-1.5">
                <div className="flex items-center gap-1.5 font-extrabold">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>Petunjuk Konfigurasi Pemilik Proyek Firebase</span>
                </div>
                <p>
                  Buka <strong>Firebase Console</strong> → pilih project ini → masuk ke{' '}
                  <strong>Authentication</strong> → tab <strong>Sign-in method</strong> → aktifkan
                  provider <strong>Email/Password</strong>, lalu simpan.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-full bg-[#B9A2E8] hover:bg-[#A68CE0] text-[#302B3A] font-extrabold text-sm sm:text-base transition-colors shadow-sm disabled:opacity-60"
            >
              {loading
                ? 'Memproses...'
                : isRegister
                ? hasPendingOnboarding
                  ? 'Buat Akun & Mulai'
                  : 'Daftar & Lanjut Atur Dompet'
                : 'Masuk'}
            </button>
          </form>

          {showForgotBox && !isRegister && (
            <form
              onSubmit={handlePasswordReset}
              className="mt-5 p-4 rounded-2xl bg-[#F4EEFC] border border-[#D8C8F4] space-y-3"
            >
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#5C4591]">
                <KeyRound className="w-4 h-4" />
                <span>Pemulihan Password via Email</span>
              </div>
              <input
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="Masukkan email akunmu"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D8C8F4] text-sm font-semibold focus:outline-none"
              />
              {resetStatus && (
                <div
                  className={`rounded-xl px-3 py-2 text-xs font-bold flex items-start gap-2 ${
                    resetStatus.ok
                      ? 'bg-[#E9F8F1] text-[#1C6B4B]'
                      : 'bg-[#FDECEC] text-[#8F2929]'
                  }`}
                >
                  {resetStatus.ok && <MailCheck className="w-4 h-4 shrink-0 mt-0.5" />}
                  <span>{resetStatus.message}</span>
                </div>
              )}
              <button
                type="submit"
                disabled={resetLoading}
                className="w-full py-2.5 rounded-full bg-white hover:bg-[#FAF9F6] text-xs font-extrabold text-[#302B3A] border border-[#D8C8F4]"
              >
                {resetLoading ? 'Mengirim...' : 'Kirim Email Reset Password'}
              </button>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-[#EDE8F5] text-center text-sm">
            {isRegister ? (
              <p className="text-[#777384]">
                Sudah punya akun?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    onSwitchMode('login');
                  }}
                  className="font-extrabold text-[#5C4591] hover:underline"
                >
                  Masuk di sini
                </button>
              </p>
            ) : (
              <p className="text-[#777384]">
                Belum punya akun?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    onSwitchMode('register');
                  }}
                  className="font-extrabold text-[#5C4591] hover:underline"
                >
                  Daftar di sini
                </button>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
