import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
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

function mapFirebaseAuthError(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
    case 'auth/invalid-email':
      return 'صيغة البريد الإلكتروني غير صحيحة.';
    case 'auth/user-disabled':
      return 'تم تعطيل هذا الحساب. يرجى مراجعة الإدارة.';
    case 'auth/too-many-requests':
      return 'تم تجاوز عدد المحاولات المسموح بها. يرجى المحاولة لاحقاً.';
    case 'auth/network-request-failed':
      return 'تعذر الاتصال بالشبكة. تأكد من اتصالك بالإنترنت.';
    default:
      return error?.message || 'تعذر تسجيل الدخول، يرجى التحقق من البيانات.';
  }
}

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
        // التحقق من جلسة دخول المعلمين برقم الجوال المحفوظة محلياً
        try {
          const raw = localStorage.getItem(AUTH_USER_STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && parsed.uid && parsed.role) {
              setUser(parsed);
              setLoading(false);
              return;
            }
          }
        } catch {
          // تجاهل أخطاء التخزين المحلي
        }
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        if (db) {
          const snap = await getDoc(doc(db, 'teachers', fbUser.uid));
          if (snap.exists()) {
            setUser({ uid: fbUser.uid, email: fbUser.email, ...snap.data() });
          } else {
            setUser({
              uid: fbUser.uid,
              email: fbUser.email,
              name: fbUser.displayName || fbUser.email || 'الموجه الطلابي',
              role: 'admin',
              subject: 'التوجيه الطلابي',
              assignedClassIds: [],
              active: true,
            });
          }
        } else {
          setUser({
            uid: fbUser.uid,
            email: fbUser.email,
            name: fbUser.displayName || fbUser.email || 'الموجه الطلابي',
            role: 'admin',
            subject: 'التوجيه الطلابي',
            assignedClassIds: [],
            active: true,
          });
        }
      } catch (err) {
        console.error('تعذر جلب ملف المستخدم:', err);
        setUser({
          uid: fbUser.uid,
          email: fbUser.email,
          name: fbUser.displayName || fbUser.email || 'المستخدم',
          role: 'admin',
          subject: 'عام',
          assignedClassIds: [],
          active: true,
        });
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

  const loginWithEmail = async (email, password) => {
    setAuthError('');
    const trimmedEmail = String(email || '').trim();
    const rawPassword = String(password || '');

    if (!trimmedEmail || !rawPassword) {
      throw new Error('يرجى إدخال البريد الإلكتروني وكلمة المرور.');
    }

    if (!isFirebaseConfigured || !auth) {
      if (rawPassword === COUNSELOR_PASSWORD) {
        const localUser = {
          ...COUNSELOR_ADMIN_ACCOUNT,
          email: trimmedEmail,
        };
        setUser(localUser);
        try {
          localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(localUser));
        } catch {
          // تجاهل أخطاء التخزين المحلي
        }
        return localUser;
      }
      throw new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
    }

    try {
      const cred = await signInWithEmailAndPassword(
        auth,
        trimmedEmail,
        rawPassword
      );
      return cred.user;
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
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
        loginWithEmail,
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
