/* =====================================================================
   الصلاحيات: مين يدخل، ومين يعدّل في أي قسم
   ⚠️ نفس القوائم مكتوبة في firestore.rules (هي اللي تحمي البيانات فعليًا).
   أي تغيير هنا لازم ينعاد هناك، وبعدها تُنشر القواعد في Firebase.
   ===================================================================== */
(function () {
  const A = {
    // الفريق: يدخل اللوحة ويشوف كل الأقسام
    team: ['falamri@valuecapital.sa', 'marah@valuecapital.sa', 'aalnafisah@valuecapital.sa'],
    // المالك: الإعدادات والاستيراد وإدارة النظام
    owners: ['falamri@valuecapital.sa', 'marah@valuecapital.sa'],
    // التعديل حسب القسم
    edit: {
      proc: ['falamri@valuecapital.sa', 'marah@valuecapital.sa'],      // المشتريات: الطلبات والأوامر والموردين والاتفاقيات
      cust: ['falamri@valuecapital.sa', 'marah@valuecapital.sa'],      // العهدة
      ic:   ['marah@valuecapital.sa', 'aalnafisah@valuecapital.sa'],   // التواصل الداخلي
      ben:  ['marah@valuecapital.sa', 'falamri@valuecapital.sa']       // مزايا الموظفين
    },
    // أقسام مخفية من اللوحة. الكود والبيانات محفوظة، وترجع بحذف اسمها من هنا
    hidden: ['ben'],
    // صفحات مخفية من القائمة (الكود محفوظ، وترجع بحذف اسمها من هنا)
    hiddenPages: ['sys-users'],
    // صفحات لأشخاص محددين بس (نفسها في firestore.rules)
    pageOnly: { 'sys-audit': ['marah@valuecapital.sa'] },
    // الاسم اللي يطلع في الترحيب
    people: { 'falamri@valuecapital.sa': 'فاطمة', 'marah@valuecapital.sa': 'مرح', 'aalnafisah@valuecapital.sa': 'عفراء' },
    names: { proc: 'المشتريات', cust: 'العهدة', ic: 'التواصل الداخلي', ben: 'مزايا الموظفين', gov: 'الموارد البشرية', sys: 'النظام' }
  };
  const low = e => String(e || '').trim().toLowerCase();
  A.isTeam = e => A.team.includes(low(e));
  A.isOwner = e => A.owners.includes(low(e));
  A.can = (e, area) => area === 'sys' ? A.isOwner(e) : !!(A.edit[area] && A.edit[area].includes(low(e)));
  A.nameOf = e => A.people[low(e)] || '';
  A.canSeePage = (e, k) => !(A.pageOnly && A.pageOnly[k]) || A.pageOnly[k].includes(low(e));
  A.isPageHidden = k => (A.hiddenPages || []).includes(k);
  A.isHidden = area => A.hidden.includes(area);
  A.editorsOf = area => (A.edit[area] || []).map(x => x.split('@')[0]);
  window.VC_ACCESS = A;
})();
