import { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BentoCard } from '../layout/BentoCard';

export function LoginScreen() {
  const { loginWithEmail, authError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await loginWithEmail(email, password);
    } catch (err) {
      setError(
        err?.message || 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-[#FAF8F3] flex items-center justify-center p-4"
      dir="rtl"
    >
      <div className="w-full max-w-md">
        <BentoCard accent="navy" className="p-6 sm:p-8">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-14 h-14 rounded-2xl bg-[#15445a] text-[#c1b48a] flex items-center justify-center mb-3 shadow-md">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h1 className="text-xl font-extrabold text-[#15445a]">
              نظام المتابعة اليومية
            </h1>
            <p className="text-sm text-[#15445a]/70 mt-1">
              مدرسة الجشة المتوسطة
            </p>
          </div>

          {(error || authError) && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-bold">
              {error || authError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-[#15445a] mb-1.5">
                البريد الإلكتروني
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#15445a]/50 absolute right-3.5 top-3.5" />
                <input
                  type="email"
                  dir="ltr"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@school.edu"
                  className="w-full pr-10 pl-3 py-2.5 rounded-xl border border-[#15445a]/20 bg-[#FAF8F3]/60 text-right text-sm font-bold focus:outline-none focus:border-[#19a9a6]"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-[#15445a] mb-1.5">
                كلمة المرور
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#15445a]/50 absolute right-3.5 top-3.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pr-10 pl-10 py-2.5 rounded-xl border border-[#15445a]/20 bg-[#FAF8F3]/60 text-sm focus:outline-none focus:border-[#19a9a6]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'
                  }
                  className="absolute left-3 top-3 text-[#15445a]/55 hover:text-[#15445a]"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#15445a] hover:bg-[#103445] text-white font-bold text-sm transition disabled:opacity-60 shadow-sm"
            >
              {submitting ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول'}
            </button>
          </form>
        </BentoCard>
      </div>
    </div>
  );
}
