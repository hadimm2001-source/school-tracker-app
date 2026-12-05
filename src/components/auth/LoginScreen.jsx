import { useState } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  Phone,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BentoCard } from '../layout/BentoCard';

export function LoginScreen() {
  const { loginWithPhone, loginCounselor, authError } = useAuth();
  const [activeTab, setActiveTab] = useState('staff');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleStaffSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await loginWithPhone(phone);
    } catch (err) {
      setError(err?.message || 'تعذر تسجيل الدخول برقم الجوال.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCounselorSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await loginCounselor(password);
    } catch (err) {
      setError(err?.message || 'كلمة المرور غير صحيحة.');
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

          {/* التبويبان في الأعلى */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#FAF8F3] border border-[#15445a]/12 mb-5">
            <button
              type="button"
              onClick={() => {
                setActiveTab('staff');
                setError('');
              }}
              className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-extrabold transition flex items-center justify-center gap-1.5 ${
                activeTab === 'staff'
                  ? 'bg-[#15445a] text-white shadow-sm'
                  : 'text-[#15445a]/75 hover:text-[#15445a]'
              }`}
            >
              <Phone className="w-4 h-4" />
              المعلمون وإدارة المدرسة
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('counselor');
                setError('');
              }}
              className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-extrabold transition flex items-center justify-center gap-1.5 ${
                activeTab === 'counselor'
                  ? 'bg-[#15445a] text-white shadow-sm'
                  : 'text-[#15445a]/75 hover:text-[#15445a]'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              الموجه الطلابي
            </button>
          </div>

          {(error || authError) && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-bold">
              {error || authError}
            </div>
          )}

          {activeTab === 'staff' ? (
            <form onSubmit={handleStaffSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-[#15445a] mb-1.5">
                  رقم الجوال
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#15445a]/50 absolute right-3.5 top-3.5" />
                  <input
                    type="tel"
                    dir="ltr"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="05xxxxxxxx"
                    className="w-full pr-10 pl-3 py-2.5 rounded-xl border border-[#15445a]/20 bg-[#FAF8F3]/60 text-right text-sm font-bold focus:outline-none focus:border-[#19a9a6]"
                  />
                </div>
                <p className="text-[11px] text-[#15445a]/60 mt-1.5">
                  أدخل رقم جوالك المسجل (يقبل الصيغ: 05xxxxxxxx أو 5xxxxxxxx أو 9665xxxxxxxx).
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-[#07a869] hover:bg-[#068d58] text-white font-bold text-sm transition disabled:opacity-60 shadow-sm"
              >
                {submitting ? 'جاري التحقق...' : 'تسجيل الدخول'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleCounselorSubmit} className="space-y-4">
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
                    placeholder="أدخل كلمة مرور الموجه الطلابي"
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
                {submitting ? 'جاري التحقق...' : 'تسجيل الدخول'}
              </button>
            </form>
          )}
        </BentoCard>
      </div>
    </div>
  );
}
