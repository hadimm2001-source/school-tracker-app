import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../firebase';
import {
  COUNSELOR_ADMIN_ACCOUNT,
  COUNSELOR_PASSWORD,
  DEFAULT_TEACHERS,
  SCHOOL_ADMIN_ACCOUNT,
} from '../constants/tracking';
import { extractLast9Digits } from '../services/whatsapp';

const AuthContext = createContext(null);
const AUTH_USER_STORAGE_KEY = 'st_app_auth_user_v2';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      try {
        const raw = localStorage.getItem(AUTH_USER_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.uid && parsed.role) {
            setUser(parsed);
          }
        }
      } catch {
        setUser(null);
      }
      setLoading(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        try {
          const raw = localStorage.getItem(AUTH_USER_STORAGE_KEY);
          if (raw) {
            setUser(JSON.parse(raw));
          } else {
            setUser(null);
          }
        } catch {
          setUser(null);
        }
        setLoading(false);
        return;
      }
      try {
        const snap = await getDoc(doc(db, 'teachers', fbUser.uid));
        if (snap.exists()) {
          setUser({ uid: fbUser.uid, email: fbUser.email, ...snap.data() });
        } else {
          setUser({
            uid: fbUser.uid,
            email: fbUser.email,
            name: fbUser.displayName || fbUser.email || 'مستخدم',
            role: 'teacher',
            subject: 'عام',
            assignedClassIds: [],
            active: true,
          });
        }
      } catch (err) {
        console.error('تعذر جلب ملف المستخدم:', err);
        setAuthError('تعذر تحميل صلاحيات الحساب من قاعدة البيانات.');
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const loginWithPhone = async (phoneInput) => {
    setAuthError('');
    const last9 = extractLast9Digits(phoneInput);
    if (!last9) {
      throw new Error('يرجى إدخال رقم جوال سعودي صحيح (مثال: 05xxxxxxxx).');
    }

    const staffPool = [...DEFAULT_TEACHERS, SCHOOL_ADMIN_ACCOUNT];
    const matched = staffPool.find(
      (person) => extractLast9Digits(person.phone) === last9
    );

    if (!matched) {
      throw new Error(
        'رقم الجوال غير مسجل في قائمة المعلمين أو إدارة المدرسة.'
      );
    }

    setUser(matched);
    try {
      localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(matched));
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
    return matched;
  };

  const loginCounselor = async (passwordInput) => {
    setAuthError('');
    if (String(passwordInput || '') !== COUNSELOR_PASSWORD) {
      throw new Error('كلمة المرور غير صحيحة.');
    }
    setUser(COUNSELOR_ADMIN_ACCOUNT);
    try {
      localStorage.setItem(
        AUTH_USER_STORAGE_KEY,
        JSON.stringify(COUNSELOR_ADMIN_ACCOUNT)
      );
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
    return COUNSELOR_ADMIN_ACCOUNT;
  };

  const logout = async () => {
    setAuthError('');
    setUser(null);
    try {
      localStorage.removeItem(AUTH_USER_STORAGE_KEY);
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authError,
        loginWithPhone,
        loginCounselor,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
