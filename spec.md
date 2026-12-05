# المواصفات الفنية وخطة التنفيذ: نظام المتابعة اليومية للحصص والسلوك

## 1. نظرة عامة على المشروع
تطبيق ويب مدرسي متكامل لمتابعة حضور الطلاب وسلوكهم وأدائهم داخل الحصص الدراسية بشكل لحظي، مصمم ليعمل بسلاسة على الجوال (للمعلم داخل الفصل) وعلى سطح المكتب (للإدارة والموجه الطلابي)، مع دعم العمل على **خطة Firebase Spark المجانية** ووجود **وضع تشغيل آمن محلي (`localStorage` fallback)** يعمل تلقائياً عند عدم توفر مفاتيح Firebase.

### التقنيات المستهدفة
- **الواجهة الأمامية:** React + Vite + Tailwind CSS v4 (تحقق عبر `context7`).
- **القاعدة والمصادقة:** Firebase Modular SDK v10/v11 (Auth + Firestore) مع محاكاة محلية تلقائية في `src/firebase.js`.
- **الاستيراد والتصدير:** `xlsx` (SheetJS) لاستيراد وتصدير Excel/CSV، وطباعة A4 نظيفة (`@media print` / PDF) وتوليد مستندات `Word (.doc)`.
- **النشر:** GitHub Pages عبر تهيئة `vite.config.js`.

### الهوية البصرية والتصميم (RTL + Bento Grid)
- **الاتجاه والخط:** واجهة عربية كاملة (`dir="rtl"`, `lang="ar"`) باستخدام خط **Tajawal**.
- **التخطيط:** Bento Grid متجاوب (بطاقات سريعة للجوال بلمسة واحدة للمعلم، ولوحة قيادة متعددة الأعمدة للإدارة والتوجيه).
- **لوحة الألوان المعتمدة:**
  - الخلفية الأساسية: أبيض عاجي نظيف `#FAF8F3`
  - اللون الأساسي (كحلي عميق): `#15445a`
  - لون النجاح / الحضور (زمردي): `#07a869`
  - لون التفاعل / التمييز (فيروزي): `#19a9a6`
  - لمسات هادئة / تنبيهات لطيفة (ذهبي هادئ): `#c1b48a`

---

## 2. هيكل المشروع (`school-tracker-app/`)

```text
school-tracker-app/
├── public/
│   └── 404.html                  # لدعم التوجيه في GitHub Pages
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppShell.jsx      # الإطار العام، شريط التنقل، ومؤشر وضع التشغيل (Firebase / تجريبي)
│   │   │   └── BentoCard.jsx     # مكون بطاقة Bento موحد
│   │   ├── teacher/
│   │   │   ├── TeacherQuickView.jsx   # شاشة المعلم السريعة للجوال (اختيار الفصل والحصة + الرصد بضغطة)
│   │   │   └── StudentRowCard.jsx     # بطاقة الطالب بأزرار الحالة والملاحظات السريعة
│   │   ├── admin/
│   │   │   ├── AdminDashboard.jsx     # لوحة الإدارة والموجه (عرض لحظي + فلاتر + إحصائيات ذكية)
│   │   │   ├── SmartStatsBento.jsx    # بطاقات أكثر الطلاب تكراراً (تأخر، هروب، نقص واجبات)
│   │   │   └── ImportExportModal.jsx  # استيراد Excel/CSV وإدارة الفصول والطلاب
│   │   └── reports/
│   │       └── PrintableReportA4.jsx  # قالب تقرير A4 جاهز للطباعة PDF وتصدير Word (.doc)
│   ├── context/
│   │   └── AuthContext.jsx       # إدارة الجلسة والدور (معلم / إدارة / موجه) + التبديل السريع في الوضع التجريبي
│   ├── services/
│   │   ├── dataService.js        # طبقة موحدة تتعامل مع Firestore أو localStorage حسب التهيئة
│   │   ├── importExport.js       # قراءة Excel/CSV وتوليد ملفات Word (.doc) وفتح طباعة PDF A4
│   │   └── whatsapp.js           # بناء رابط واتساب منسق تلقائياً لولي الأمر
│   ├── data/
│   │   └── seedData.js           # بيانات تجريبية أولية (فصول، طلاب، معلمين، سجلات) للوضع المحلي
│   ├── firebase.js               # تهيئة Firebase Modular SDK + كشف المفاتيح + وضع fallback آمن
│   ├── App.jsx                   # التوجيه بين شاشة المعلم ولوحة الإدارة وشاشة الدخول
│   ├── main.jsx
│   └── index.css                 # إعداد Tailwind CSS v4 + خط Tajawal + أنماط الطباعة A4
├── firestore.rules               # قواعد أمان Firestore لحماية البيانات حسب الدور
├── firestore.indexes.json        # فهارس الاستعلامات المركبة
├── index.html                    # تحميل خط Tajawal وضبط dir="rtl"
├── package.json
├── vite.config.js                # تهيئة base للـ GitHub Pages
└── spec.md                       # هذا المستند
```

---

## 3. جداول قاعدة البيانات في Firestore (Collections)

### أ. جدول الفصول (`classes`)
| الحقل | النوع | الوصف |
| :--- | :--- | :--- |
| `id` | `string` | معرف الفصل (مثل: `class_1a`) |
| `name` | `string` | اسم الفصل (مثل: `الأول ثانوي - أ`) |
| `grade` | `string` | المرحلة/الصف الدراسي |
| `academicYear` | `string` | العام الدراسي (مثل: `1448هـ`) |
| `createdAt` | `timestamp` | تاريخ الإنشاء |

### ب. جدول الطلاب (`students`)
| الحقل | النوع | الوصف |
| :--- | :--- | :--- |
| `id` | `string` | معرف الطالب |
| `name` | `string` | الاسم الرباعي للطالب |
| `classId` | `string` | معرف الفصل المرتبط به (`classes.id`) |
| `className` | `string` | اسم الفصل (لتقليل القراءات في خطة Spark) |
| `guardianName` | `string` | اسم ولي الأمر |
| `guardianPhone` | `string` | رقم جوال ولي الأمر بصيغة دولية أو محلية (مثل `9665XXXXXXXX`) |
| `studentNumber` | `string` | الرقم الأكاديمي / الهوية (اختياري) |
| `createdAt` | `timestamp` | تاريخ الإضافة |

### ج. جدول المعلمين والمستخدمين (`teachers`)
| الحقل | النوع | الوصف |
| :--- | :--- | :--- |
| `uid` | `string` | معرف Firebase Auth للمستخدم |
| `name` | `string` | اسم المعلم / الإداري / الموجه |
| `email` | `string` | البريد الإلكتروني |
| `role` | `'teacher' \| 'admin' \| 'counselor'` | الدور الوظيفي |
| `subject` | `string` | المادة الدراسية (للمعلمين) |
| `assignedClassIds` | `string[]` | الفصول المسندة للمعلم (أو الكل للإدارة) |
| `active` | `boolean` | حالة الحساب |

### د. جدول السجلات اليومية (`daily_records`)
| الحقل | النوع | الوصف |
| :--- | :--- | :--- |
| `id` | `string` | معرف السجل (مُركب أو تلقائي: `date_period_studentId` لمنع التكرار لنفس الحصة) |
| `date` | `string` | التاريخ بصيغة `YYYY-MM-DD` |
| `period` | `number` | رقم الحصة (`1` إلى `8`) |
| `classId` | `string` | معرف الفصل |
| `className` | `string` | اسم الفصل |
| `studentId` | `string` | معرف الطالب |
| `studentName` | `string` | اسم الطالب |
| `guardianPhone` | `string` | رقم ولي الأمر (لزر الواتساب المباشر) |
| `teacherId` | `string` | معرف المعلم الراصد (`teachers.uid`) |
| `teacherName` | `string` | اسم المعلم الراصد |
| `subject` | `string` | اسم المادة |
| `status` | `'present' \| 'absent' \| 'late' \| 'escaped'` | الحالة: حاضر، غائب، متأخر عن الحصة، هروب من الحصة |
| `quickNotes` | `string[]` | مصفوفة الملاحظات السريعة: `no_homework` (عدم حل الواجب)، `no_memorization` (عدم الحفظ)، `no_book` (عدم إحضار الكتاب)، `bad_behavior` (سلوك غير جيد) |
| `customNote` | `string` | ملاحظة نصية اختيارية |
| `updatedAt` | `timestamp` | وقت آخر تحديث للرصد |

> **ملاحظة تحسين خطة Spark المجانية:** تخزين الحقول العرضية (`studentName`, `className`, `guardianPhone`, `teacherName`) داخل وثيقة `daily_records` يقلل عدد عمليات القراءة (`Reads`) في Firestore بشكل كبير عند عرض لوحة الإدارة اللحظية.

---

## 4. الأدوار والصلاحيات (Firebase Auth + `firestore.rules`)

| الدور | الصلاحيات في التطبيق وFirestore |
| :--- | :--- |
| **المعلم (`teacher`)** | قراءة الفصول والطلاب، إنشاء وتعديل السجلات اليومية (`daily_records`) التي يكون `teacherId == request.auth.uid`، وقراءة سجلات اليوم لمتابعة حصصه. لا يحذف بيانات الطلاب أو الفصول. |
| **الموجه الطلابي (`counselor`)** | قراءة جميع الفصول والطلاب والسجلات اليومية لحظياً، الفلترة، تصدير التقارير، والتواصل مع أولياء الأمور عبر واتساب. |
| **الإدارة (`admin`)** | صلاحيات كاملة: إدارة المعلمين والفصول والطلاب (بما في ذلك الاستيراد من Excel/CSV)، عرض جميع السجلات لحظياً، والتصدير والتواصل. |

### مسودة قواعد الأمان (`firestore.rules`)
- التحقق من `request.auth != null` في جميع المسارات.
- دالة مساعدة `getUserRole()` تقرأ `role` من `teachers/{request.auth.uid}`.
- تقييد الكتابة في `classes` و`students` و`teachers` على `admin` فقط.
- السماح لـ `teacher` بالإنشاء/التعديل في `daily_records` بشرط تطابق `teacherId == request.auth.uid` وصحة قيم `status`.
- السماح لـ `admin` و`counselor` بقراءة كافة السجلات.

---

## 5. خطة التنفيذ المقسّمة لمراحل

### المرحلة 1: التوثيق والتهيئة الأساسية (`context7` + تهيئة المشروع)
1. التحقق عبر `context7` من أحدث توثيق رسمي لـ React + Vite + Tailwind CSS v4 وFirebase Modular SDK (v10/v11).
2. إنشاء مشروع `school-tracker-app` وتثبيت الحزم (`react`, `react-dom`, `firebase`, `lucide-react`, `xlsx`, `@tailwindcss/vite`).
3. تهيئة `vite.config.js` للنشر المباشر على GitHub Pages، وإعداد `index.html` بالاتجاه `dir="rtl"` وخط `Tajawal`، وإعداد `src/index.css` بلوحة الألوان وأنماط طباعة A4.

### المرحلة 2: طبقة البيانات والأمان والوضع التجريبي الآمن
1. إنشاء `src/firebase.js` مع الكشف التلقائي عن مفاتيح البيئة (`VITE_FIREBASE_*`) وتفعيل وضع `localStorage` fallback تلقائياً دون أي شاشة بيضاء.
2. إنشاء `src/data/seedData.js` و`src/services/dataService.js` لدعم العمليات الفورية (`onSnapshot` في Firebase واشتراكات محلية في `localStorage`).
3. إنشاء `firestore.rules` و`firestore.indexes.json` و`src/context/AuthContext.jsx`.

### المرحلة 3: تصميم وبناء الواجهات (`mobbin-ui` / Bento Grid)
1. بناء `AppShell.jsx` و`BentoCard.jsx` بالهوية اللونية المعتمدة (`#FAF8F3`, `#15445a`, `#07a869`, `#19a9a6`, `#c1b48a`).
2. بناء **شاشة المعلم السريعة للجوال** (`TeacherQuickView.jsx` و`StudentRowCard.jsx`): اختيار الفصل والحصة، رصد الحالة بضغطة زر واحدة، أزرار الملاحظات السريعة الأربع، والملاحظة النصية الاختيارية، مع حفظ فوري.
3. بناء **لوحة تحكم الإدارة والموجه الطلابي** (`AdminDashboard.jsx` و`SmartStatsBento.jsx`): متابعة لحظية، فلاتر (الفصل، الطالب، التاريخ، نوع الملاحظة)، وبطاقات إحصائيات ذكية لأكثر الطلاب تكراراً للتأخر أو الهروب أو نقص الواجبات.

### المرحلة 4: الاستيراد والتصدير والواتساب
1. بناء `src/services/importExport.js` و`ImportExportModal.jsx` لاستيراد كشوف الطلاب والفصول وأرقام أولياء الأمور من `Excel (.xlsx)` و`CSV`.
2. بناء `PrintableReportA4.jsx` لتصدير تقارير يومية أو فردية جاهزة للطباعة بمقاس A4 (`PDF` عبر الطباعة النظيفة و`Word .doc`).
3. بناء `src/services/whatsapp.js` لزر الواتساب الجاهز بجانب كل ملاحظة برسالة منسقة تلقائياً لولي الأمر.

### المرحلة 5: التحقق وحلقة الإصلاح والمراجعة (`ralph-loop` + `code-reviewer`)
1. تشغيل `npm run build` و`npm run lint` وإصلاح أي أخطاء أو تحذيرات حتى ينجح البناء بالكامل.
2. مراجعة أمان قواعد `firestore.rules`، ومنطق الحالات، وأداء القوائم وتقديم التقرير المختصر النهائي.
