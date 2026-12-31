'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/context';
import { 
  Lock, 
  Mail, 
  User, 
  Eye, 
  EyeOff, 
  LogIn, 
  Sparkles, 
  AlertCircle, 
  CheckCircle2, 
  Loader2, 
  ShieldCheck, 
  Database,
  UserPlus
} from 'lucide-react';

interface LoginPageProps {
  onLoginSuccess?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const { login, signUp, usingSupabase } = useApp();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  // Status Pesan & Validasi
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<{ identifier?: string; password?: string }>({});

  const validateForm = () => {
    const errors: { identifier?: string; password?: string } = {};

    if (!identifier.trim()) {
      errors.identifier = 'Email atau Username wajib diisi.';
    }

    if (!password) {
      errors.password = 'Password wajib diisi.';
    } else if (password.length < 6) {
      errors.password = 'Password minimal 6 karakter.';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      if (isRegisterMode) {
        // Mode Pendaftaran Akun Supabase Baru
        const res = await signUp(identifier, password);
        if (res.success) {
          setSuccessMessage(
            res.message || 'Pendaftaran akun berhasil! Silakan periksa email Anda untuk verifikasi atau langsung login.'
          );
          setIsRegisterMode(false);
        } else {
          setErrorMessage(res.error || 'Pendaftaran akun gagal. Silakan periksa data Anda.');
        }
      } else {
        // Mode Login Supabase
        const res = await login(identifier, password);
        if (res.success) {
          setSuccessMessage('Login berhasil! Mengalihkan ke Dashboard...');
          setTimeout(() => {
            if (onLoginSuccess) {
              onLoginSuccess();
            }
          }, 800);
        } else {
          setErrorMessage(res.error || 'Login gagal. Periksa kembali email dan password Anda.');
        }
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Terjadi kesalahan sistem saat memproses autentikasi.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-4 sm:p-6 relative overflow-hidden select-none">
      {/* Ornamen Pencahayaan Latar Belakang (Modern Glow) */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Card Login */}
      <div className="max-w-md w-full bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative z-10 space-y-6 text-white">
        
        {/* Header Brand */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 shadow-xl shadow-cyan-500/25 text-white font-black text-2xl tracking-wider mb-1">
            RS
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center justify-center gap-2">
            RS LAUNDRY
            <Sparkles size={18} className="text-cyan-400" />
          </h1>
          <p className="text-xs text-slate-400">
            Sistem Informasi Kasir &amp; Manajemen Operasional
          </p>
          <div className="inline-block px-2.5 py-1 bg-slate-800/80 rounded-full text-[10px] text-slate-400 border border-slate-700/60 mt-1">
            📍 Semangat Dalam, Handil Bakti, Barito Kuala
          </div>
        </div>

        {/* Status Koneksi Supabase */}
        <div className="flex items-center justify-center">
          {usingSupabase ? (
            <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-950/60 border border-emerald-800/80 rounded-full text-[11px] text-emerald-400 font-medium">
              <CheckCircle2 size={12} />
              <span>Supabase Authentication Aktif</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-950/60 border border-amber-800/80 rounded-full text-[11px] text-amber-300 font-medium">
              <Database size={12} />
              <span>Koneksi Supabase Membutuhkan .env.local</span>
            </div>
          )}
        </div>

        {/* Judul Formulir */}
        <div className="border-b border-slate-800 pb-3">
          <h2 className="text-base font-bold text-white">
            {isRegisterMode ? 'Daftar Akun Pengguna Baru' : 'Masuk ke Sistem'}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {isRegisterMode 
              ? 'Daftarkan akun administrator / kasir Anda ke Supabase Auth.' 
              : 'Silakan masukkan kredensial akun Anda untuk mengakses sistem.'}
          </p>
        </div>

        {/* Pesan Kesalahan (Error Alert) */}
        {errorMessage && (
          <div className="p-3 bg-rose-950/60 border border-rose-800/80 rounded-xl flex items-start gap-2.5 text-xs text-rose-200">
            <AlertCircle size={16} className="text-rose-400 shrink-0 mt-0.5" />
            <div className="leading-relaxed">{errorMessage}</div>
          </div>
        )}

        {/* Pesan Sukses (Success Alert) */}
        {successMessage && (
          <div className="p-3 bg-emerald-950/60 border border-emerald-800/80 rounded-xl flex items-start gap-2.5 text-xs text-emerald-200">
            <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
            <div className="leading-relaxed">{successMessage}</div>
          </div>
        )}

        {/* Formulir Login / Register */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Input Email / Username */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-300">
              Email atau Username <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Mail size={16} />
              </div>
              <input
                type="text"
                autoComplete="username"
                disabled={isLoading}
                placeholder="nama@email.com atau username"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (validationErrors.identifier) {
                    setValidationErrors((prev) => ({ ...prev, identifier: undefined }));
                  }
                }}
                className={`w-full pl-9 pr-3 py-2.5 bg-slate-950/70 border rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 font-medium transition-all ${
                  validationErrors.identifier ? 'border-rose-500 ring-1 ring-rose-500' : 'border-slate-800'
                }`}
              />
            </div>
            {validationErrors.identifier && (
              <p className="text-[11px] text-rose-400 mt-1 font-medium">{validationErrors.identifier}</p>
            )}
          </div>

          {/* Input Password */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-300">
              Kata Sandi (Password) <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Lock size={16} />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete={isRegisterMode ? 'new-password' : 'current-password'}
                disabled={isLoading}
                placeholder="••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (validationErrors.password) {
                    setValidationErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                className={`w-full pl-9 pr-10 py-2.5 bg-slate-950/70 border rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 font-medium transition-all ${
                  validationErrors.password ? 'border-rose-500 ring-1 ring-rose-500' : 'border-slate-800'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-200 transition-colors focus:outline-none"
                tabIndex={-1}
                title={showPassword ? 'Sembunyikan Password' : 'Lihat Password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {validationErrors.password && (
              <p className="text-[11px] text-rose-400 mt-1 font-medium">{validationErrors.password}</p>
            )}
          </div>

          {/* Tombol Submit Login */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer mt-2"
          >
            {isLoading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Memproses Autentikasi...</span>
              </>
            ) : isRegisterMode ? (
              <>
                <UserPlus size={16} />
                <span>Daftar Akun Baru</span>
              </>
            ) : (
              <>
                <LogIn size={16} />
                <span>Masuk ke Sistem</span>
              </>
            )}
          </button>
        </form>

        {/* Toggle Mode Login / Register */}
        <div className="pt-2 text-center text-xs text-slate-400 border-t border-slate-800/80">
          {isRegisterMode ? (
            <p>
              Sudah memiliki akun?{' '}
              <button
                type="button"
                onClick={() => {
                  setIsRegisterMode(false);
                  setErrorMessage(null);
                  setSuccessMessage(null);
                }}
                className="text-cyan-400 font-bold hover:underline ml-1"
              >
                Masuk di sini
              </button>
            </p>
          ) : (
            <p>
              Belum memiliki akun di Supabase?{' '}
              <button
                type="button"
                onClick={() => {
                  setIsRegisterMode(true);
                  setErrorMessage(null);
                  setSuccessMessage(null);
                }}
                className="text-cyan-400 font-bold hover:underline ml-1"
              >
                Daftar Akun Baru
              </button>
            </p>
          )}
        </div>

        {/* Keamanan & Catatan Footer */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 pt-1">
          <ShieldCheck size={14} className="text-cyan-400" />
          <span>Keamanan Terjamin dengan Supabase Auth &amp; SSL</span>
        </div>

      </div>
    </div>
  );
};
