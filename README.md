# HUSSEIN Portfolio — Vercel + Supabase Owner Dashboard

هذه النسخة تحافظ على الـPortfolio الحالي وتحوّله إلى Portfolio ديناميكي بدون Showreel أو مشاريع تجريبية.

## الموجود

- Public Portfolio: `index.html`
- Owner Dashboard: `admin.html`
- Supabase Authentication
- Supabase Database
- Supabase Storage bucket: `portfolio`
- RLS للقراءة والكتابة والحذف
- Project CRUD
- Video upload
- Image upload
- Video timeline + Frame → Cover
- Custom Cover upload
- Published / Draft
- Move Up / Move Down
- Preview
- Site Settings
- Logo upload/replace
- Responsive dashboard على الموبايل
- لا يوجد LocalStorage كمصدر للبيانات

## الأمان

الحساب المسموح له بالإدارة:

`husseinreda447@gmail.com`

الواجهة لا تعتمد على إخفاء الأزرار فقط. Supabase RLS يمنع أي حساب آخر من:

- INSERT / UPDATE / DELETE للمشاريع
- INSERT / UPDATE / DELETE لإعدادات الموقع
- Upload / Update / Delete لملفات Storage

الزائر يستطيع قراءة المشاريع المنشورة فقط.

لا يوجد Password أو Service Role Key داخل الكود.

## Vercel Environment Variables

أضف في Vercel:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

القيم يتم قراءتها داخل `src/supabase.js` باستخدام:

`import.meta.env.VITE_SUPABASE_URL`

و:

`import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY`

لذلك لا تحتاج إلى كتابة المفتاح داخل JavaScript.

## Supabase Setup

1. افتح مشروع Supabase.
2. افتح SQL Editor.
3. شغّل `SUPABASE_SETUP.sql`.
4. افتح Authentication → Providers → Email.
5. اترك Email provider مفعّلًا.
6. يمكنك تفعيل/تعطيل Email Confirmation حسب رغبتك.
7. أنشئ حساب المالك من `admin.html` باستخدام:
   `husseinreda447@gmail.com`

### مهم بخصوص البداية الفارغة

الواجهة لا تحتوي أي Fake/Demo Projects.

إذا كانت قاعدة البيانات تحتوي بالفعل على مشاريع قديمة، شغّل:

```sql
delete from public.projects;
```

وإذا كنت استخدمت النسخة السابقة التي أنشأت bucket باسم `portfolio-media`، احذف الملفات القديمة/الباكت القديمة من Supabase Storage بعد التأكد أنها لم تعد مستخدمة.

النسخة الجديدة تستخدم فقط:

`portfolio`

وتنظم الملفات كالتالي:

```text
portfolio/
  projects/
    <project-id>/
      media-<uuid>.<extension>
      cover-<uuid>.jpg
  branding/
    logo-<uuid>.<extension>
```

## تشغيل محليًا

بعد تثبيت Node.js:

```bash
npm install
npm run dev
```

وللتجهيز لـVercel:

```bash
npm run build
```

Vercel سيبني المشروع باستخدام Vite، وبالتالي متغيرات `VITE_*` تصبح متاحة أثناء الـbuild.

## ملاحظات

- الفيديوهات والصور لا تُرفع إلى Vercel؛ تُرفع إلى Supabase Storage.
- تغيير/إضافة مشروع لا يحتاج Deploy جديد.
- عند حذف مشروع من Dashboard يتم حذف سجل Database ثم محاولة حذف ملفاته من Storage.
- عند استبدال Media أو Cover يتم تنظيف الملفات القديمة بعد نجاح تحديث Database.
- عند استبدال Logo يتم تنظيف اللوجو القديم بعد نجاح حفظ الإعدادات.
- الموقع العام يعرض فقط `published = true`.
