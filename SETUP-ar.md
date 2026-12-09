# منصة المشتريات – خطوات الإعداد (مرة واحدة)

## أولًا: Firebase
1. ادخلي console.firebase.google.com وأنشئي مشروعًا جديدًا (اسم مثل value-capital-procurement)، وعطّلي Google Analytics.
2. **Build > Firestore Database > Create database**: اختاري الوضع Production، والمنطقة الأقرب (مثل Dammam أو Frankfurt).
3. **Build > Authentication > Get started > Sign-in method**: فعّلي **Anonymous** و**Email/Password**.
4. **Authentication > Users > Add user**: أضيفي بريدك وكلمة مرور قوية. هذا حساب المسؤول، ولا تنشئي حسابًا لغيرك.
5. **Authentication > Settings > Authorized domains > Add domain**: أضيفي `fvalue2026.github.io`.
6. **Firestore > Rules**: الصقي محتوى `firestore.rules` بعد استبدال `ADMIN_EMAIL_HERE` ببريدك، ثم Publish.
7. **Project settings > Your apps > </> (Web)**: سجّلي تطبيقًا، وانسخي كائن الإعدادات إلى `firebase-config.js` (أربع قيم).

## ثانيًا: الرفع على GitHub
1. في مستودع `value-capital-purchase-form` احتفظي بنسخة من `index.html` القديم (تنزيله أو إعادة تسميته).
2. ارفعي `index.html` و`firebase-config.js` و`logo.png` و`logo-po.png` (Add file > Upload files) واستبدلي الموجود، ثم Commit.
3. بعد دقيقة افتحي `https://fvalue2026.github.io/value-capital-purchase-form/`.

## الاستخدام
- الموظفون يفتحون الرابط ويقدمون الطلب بدون أي حساب، ويرون طلباتهم على نفس الجهاز والمتصفح.
- أنتِ تضغطين «دخول المسؤول» أعلى الصفحة، فتظهر لوحة المتابعة والاعتماد وأوامر الشراء.
- الجهاز الجديد أو المتصفح الآخر لا يعرض طلبات الموظف السابقة له، لكنها تظل ظاهرة لكِ.

## مزايا الموظفين (التدريب وطلبات الموظفين)

1. **انشري القواعد:** انسخي محتوى `firestore.rules` كاملًا والصقيه في Firebase Console ← Firestore Database ← Rules، ثم Publish. بدونها يظهر تنبيه في القسم والصفحات ما تحفظ.
2. **الدخول المجهول:** صفحتا الموظفين (`training-eval.html` و`hr-request.html`) تستخدمان نفس الدخول المجهول اللي يستخدمه طلب الشراء، فما يحتاج تفعيل جديد.
3. **نقل بيانات التدريب القديمة:** من لوحة القسم ← مزايا الموظفين ← التدريب ← «استيراد بيانات الصفحة القديمة»، واختاري ملف `training-import.json`. الملف فيه بيانات موظفين، فلا ترفعينه للمستودع.
4. **الروابط:**
   - تقييم البرنامج: زر «نسخ رابط التقييم» أو «إيميل جاهز» داخل كل برنامج.
   - نموذج الاستئذان وتصحيح البصمة: `https://fvalue2026.github.io/value-capital-purchase-form/hr-request.html`

## الانضمام (Onboarding)

1. **انشري القواعد من جديد:** انسخي محتوى `firestore.rules` كاملًا والصقيه في Firebase Console ← Firestore Database ← Rules، ثم Publish. فيه قواعد جديدة للمجموعات `onb_hires` و`onb_public` و`onb_responses`.
2. **نقل ردود Microsoft Forms السابقة:** من لوحة القسم ← مزايا الموظفين ← الانضمام ← «استيراد الردود السابقة»، واختاري ملف `onboarding-import.json` (الملف ما ينحفظ في المستودع لأنه فيه أسماء الموظفين).
3. **لكل موظف جديد:** «موظف جديد» (أو زر اسمه إذا طلع في اقتراح «انضم مؤخرًا»)، وبعدها «إيميل جاهز» أو «نسخ الرابط». الرابط خاص بالموظف واسمه معبّى فيه، ويستقبل ردّ واحد.
4. **التنبيه:** إذا مر على مباشرة الموظف أكثر من 30 يوم وما عبّى الاستبيان، يطلع تنبيه في الرئيسية.

