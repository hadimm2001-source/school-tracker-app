import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  deleteDoc,
  writeBatch,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';
import {
  SEED_CLASSES,
  SEED_STUDENTS,
  SEED_TEACHERS,
  SEED_RECORDS,
} from '../data/seedData';

const STORAGE_KEYS = {
  classes: 'st_app_classes_v2',
  students: 'st_app_students_v2',
  teachers: 'st_app_teachers_v2',
  records: 'st_app_records_v2',
};

const listeners = {
  classes: new Set(),
  students: new Set(),
  teachers: new Set(),
  records: new Set(),
};

function readLocal(key, seed) {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS[key]);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS[key], JSON.stringify(seed));
      return [...seed];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...seed];
  } catch {
    return [...seed];
  }
}

function writeLocal(key, data) {
  try {
    localStorage.setItem(STORAGE_KEYS[key], JSON.stringify(data));
  } catch (err) {
    console.warn('تعذر الحفظ في localStorage:', err);
  }
  listeners[key].forEach((cb) => cb([...data]));
}

function subscribeLocal(key, seed, callback) {
  const initial = readLocal(key, seed);
  callback(initial);
  listeners[key].add(callback);

  const onStorage = (event) => {
    if (event.key === STORAGE_KEYS[key]) {
      callback(readLocal(key, seed));
    }
  };
  window.addEventListener('storage', onStorage);

  return () => {
    listeners[key].delete(callback);
    window.removeEventListener('storage', onStorage);
  };
}

export function subscribeClasses(callback) {
  if (!isFirebaseConfigured || !db) {
    return subscribeLocal('classes', SEED_CLASSES, callback);
  }
  const q = query(collection(db, 'classes'), orderBy('name'));
  return onSnapshot(
    q,
    (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    (err) => {
      console.error('خطأ في قراءة الفصول:', err);
      callback([]);
    }
  );
}

export function subscribeStudents(callback) {
  if (!isFirebaseConfigured || !db) {
    return subscribeLocal('students', SEED_STUDENTS, callback);
  }
  const q = query(collection(db, 'students'), orderBy('name'));
  return onSnapshot(
    q,
    (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    (err) => {
      console.error('خطأ في قراءة الطلاب:', err);
      callback([]);
    }
  );
}

export function subscribeTeachers(callback) {
  if (!isFirebaseConfigured || !db) {
    return subscribeLocal('teachers', SEED_TEACHERS, callback);
  }
  return onSnapshot(
    collection(db, 'teachers'),
    (snap) => {
      callback(snap.docs.map((d) => ({ uid: d.id, ...d.data() })));
    },
    (err) => {
      console.error('خطأ في قراءة المعلمين:', err);
      callback([]);
    }
  );
}

export function subscribeDailyRecords(callback) {
  if (!isFirebaseConfigured || !db) {
    return subscribeLocal('records', SEED_RECORDS, callback);
  }
  const q = query(
    collection(db, 'daily_records'),
    orderBy('date', 'desc'),
    limit(500)
  );
  return onSnapshot(
    q,
    (snap) => {
      callback(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ...data,
            updatedAt: data.updatedAt?.toDate
              ? data.updatedAt.toDate().toISOString()
              : data.updatedAt || new Date().toISOString(),
          };
        })
      );
    },
    (err) => {
      console.error('خطأ في قراءة السجلات اليومية:', err);
      callback([]);
    }
  );
}

export function subscribeNewDailyRecords(onAddedRecord) {
  if (!isFirebaseConfigured || !db) {
    let isInitialLoad = true;
    const knownIds = new Set();
    return subscribeLocal('records', SEED_RECORDS, (all) => {
      if (isInitialLoad) {
        all.forEach((r) => knownIds.add(r.id));
        isInitialLoad = false;
        return;
      }
      all.forEach((r) => {
        if (!knownIds.has(r.id)) {
          knownIds.add(r.id);
          onAddedRecord(r);
        }
      });
    });
  }

  let isInitialLoad = true;
  const q = query(
    collection(db, 'daily_records'),
    orderBy('updatedAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      if (isInitialLoad) {
        isInitialLoad = false;
        return;
      }
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added') {
          const data = change.doc.data();
          onAddedRecord({
            id: change.doc.id,
            ...data,
          });
        }
      });
    },
    (err) => {
      console.error('خطأ في الاستماع للسجلات الجديدة:', err);
    }
  );
}

export function subscribePendingReferrals(callback) {
  if (!isFirebaseConfigured || !db) {
    return subscribeLocal('records', SEED_RECORDS, (all) => {
      callback(all.filter((r) => r.vpStatus === 'pending'));
    });
  }
  const q = query(
    collection(db, 'daily_records'),
    where('vpStatus', '==', 'pending')
  );
  return onSnapshot(
    q,
    (snap) => {
      callback(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ...data,
            updatedAt: data.updatedAt?.toDate
              ? data.updatedAt.toDate().toISOString()
              : data.updatedAt || new Date().toISOString(),
          };
        })
      );
    },
    (err) => {
      console.error('خطأ في متابعة الإشعارات المحالة:', err);
      callback([]);
    }
  );
}

export async function saveDailyRecord(record) {
  const recordId =
    record.id || `${record.date}_${record.period}_${record.studentId}`;
  const payload = {
    ...record,
    id: recordId,
    period: Number(record.period),
    quickNotes: Array.isArray(record.quickNotes) ? record.quickNotes : [],
    customNote: record.customNote || '',
  };

  if (!isFirebaseConfigured || !db) {
    const current = readLocal('records', SEED_RECORDS);
    const localRecord = { ...payload, updatedAt: new Date().toISOString() };
    const idx = current.findIndex((r) => r.id === recordId);
    if (idx >= 0) {
      current[idx] = localRecord;
    } else {
      current.unshift(localRecord);
    }
    writeLocal('records', current);
    return localRecord;
  }

  await setDoc(
    doc(db, 'daily_records', recordId),
    { ...payload, updatedAt: serverTimestamp() },
    { merge: true }
  );
  return payload;
}

export async function saveDailyRecordsBatch(recordsList) {
  if (!Array.isArray(recordsList) || recordsList.length === 0) return [];

  const prepared = recordsList.map((record) => {
    const recordId =
      record.id || `${record.date}_${record.period}_${record.studentId}`;
    return {
      ...record,
      id: recordId,
      period: Number(record.period),
      quickNotes: Array.isArray(record.quickNotes) ? record.quickNotes : [],
      customNote: record.customNote || '',
    };
  });

  if (!isFirebaseConfigured || !db) {
    const current = readLocal('records', SEED_RECORDS);
    const nowIso = new Date().toISOString();
    const map = new Map(current.map((r) => [r.id, r]));
    prepared.forEach((item) => {
      map.set(item.id, { ...item, updatedAt: nowIso });
    });
    const merged = Array.from(map.values());
    writeLocal('records', merged);
    return prepared;
  }

  const BATCH_SIZE = 400;
  for (let i = 0; i < prepared.length; i += BATCH_SIZE) {
    const batch = writeBatch(db);
    const chunk = prepared.slice(i, i + BATCH_SIZE);
    chunk.forEach((item) => {
      batch.set(
        doc(db, 'daily_records', item.id),
        { ...item, updatedAt: serverTimestamp() },
        { merge: true }
      );
    });
    await batch.commit();
  }

  return prepared;
}

export async function deleteDailyRecord(recordId) {
  if (!isFirebaseConfigured || !db) {
    const current = readLocal('records', SEED_RECORDS).filter(
      (r) => r.id !== recordId
    );
    writeLocal('records', current);
    return;
  }
  await deleteDoc(doc(db, 'daily_records', recordId));
}

function sanitizeDocId(rawId, fallback = 'doc') {
  const cleaned = String(rawId ?? '')
    .trim()
    .replace(/\//g, '-')
    .replace(/\s+/g, '_');
  return cleaned || fallback;
}

function sanitizeFields(obj) {
  const clean = {};
  Object.entries(obj || {}).forEach(([key, value]) => {
    if (value === undefined || value === null) {
      clean[key] = '';
    } else if (typeof value === 'string') {
      clean[key] = value.trim();
    } else {
      clean[key] = value;
    }
  });
  return clean;
}

export async function importClassesAndStudents(newClasses, newStudents) {
  const cleanClasses = (newClasses || []).map((c, idx) => {
    const sanitized = sanitizeFields(c);
    return {
      ...sanitized,
      id: sanitizeDocId(sanitized.id || sanitized.name, `cls_${idx + 1}`),
    };
  });

  const cleanStudents = (newStudents || []).map((s, idx) => {
    const sanitized = sanitizeFields(s);
    const idSource = sanitized.id || `stu_${sanitized.studentNumber || idx + 1}`;
    return {
      ...sanitized,
      id: sanitizeDocId(idSource, `stu_${idx + 1}`),
      classId: sanitizeDocId(sanitized.classId || sanitized.className, 'cls_general'),
    };
  });

  if (!isFirebaseConfigured || !db) {
    const existingClasses = readLocal('classes', SEED_CLASSES);
    const existingStudents = readLocal('students', SEED_STUDENTS);

    const classMap = new Map(existingClasses.map((c) => [c.id, c]));
    cleanClasses.forEach((c) => classMap.set(c.id, c));

    // منع تكرار الطالب عند إعادة الاستيراد بناءً على رقم الطالب أو المعرف
    const studentMap = new Map();
    existingStudents.forEach((s) => {
      const key = s.studentNumber ? `num_${s.studentNumber}` : s.id;
      studentMap.set(key, s);
    });
    cleanStudents.forEach((s) => {
      const key = s.studentNumber ? `num_${s.studentNumber}` : s.id;
      const prev = studentMap.get(key);
      studentMap.set(key, prev ? { ...prev, ...s, id: prev.id || s.id } : s);
    });

    writeLocal('classes', Array.from(classMap.values()));
    writeLocal('students', Array.from(studentMap.values()));
    return {
      classesCount: cleanClasses.length,
      studentsCount: cleanStudents.length,
    };
  }

  // تقسيم الدفعات إلى 400 عملية كحد أقصى لكل Batch لتجنب حد Firestore (500)
  const ops = [
    ...cleanClasses.map((c) => ({ col: 'classes', id: c.id, data: c })),
    ...cleanStudents.map((s) => ({ col: 'students', id: s.id, data: s })),
  ];

  const BATCH_SIZE = 400;
  for (let i = 0; i < ops.length; i += BATCH_SIZE) {
    const batch = writeBatch(db);
    const chunk = ops.slice(i, i + BATCH_SIZE);
    chunk.forEach((item) => {
      batch.set(
        doc(db, item.col, item.id),
        { ...item.data, createdAt: serverTimestamp() },
        { merge: true }
      );
    });
    await batch.commit();
  }

  return {
    classesCount: cleanClasses.length,
    studentsCount: cleanStudents.length,
  };
}

export async function addSingleStudent(student, classObj = null) {
  const id =
    student.id ||
    `stu_${String(student.studentNumber || Date.now()).trim()}`;
  const payload = { ...student, id };

  if (!isFirebaseConfigured || !db) {
    if (classObj) {
      const existingClasses = readLocal('classes', SEED_CLASSES);
      if (!existingClasses.some((c) => c.id === classObj.id)) {
        writeLocal('classes', [...existingClasses, classObj]);
      }
    }
    const current = readLocal('students', SEED_STUDENTS);
    writeLocal('students', [payload, ...current]);
    return payload;
  }

  if (classObj) {
    await setDoc(
      doc(db, 'classes', classObj.id),
      { ...classObj, createdAt: serverTimestamp() },
      { merge: true }
    );
  }
  await setDoc(doc(db, 'students', id), {
    ...payload,
    createdAt: serverTimestamp(),
  });
  return payload;
}

export async function deleteStudent(studentId) {
  if (!isFirebaseConfigured || !db) {
    const remainingStudents = readLocal('students', SEED_STUDENTS).filter(
      (s) => s.id !== studentId
    );
    writeLocal('students', remainingStudents);

    const remainingClassIds = new Set(remainingStudents.map((s) => s.classId));
    const remainingClasses = readLocal('classes', SEED_CLASSES).filter((c) =>
      remainingClassIds.has(c.id)
    );
    writeLocal('classes', remainingClasses);
    return;
  }
  await deleteDoc(doc(db, 'students', studentId));
}

export function resetDemoData() {
  if (isFirebaseConfigured) return;
  writeLocal('classes', SEED_CLASSES);
  writeLocal('students', SEED_STUDENTS);
  writeLocal('teachers', SEED_TEACHERS);
  writeLocal('records', SEED_RECORDS);
}
