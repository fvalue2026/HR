/* vc-toasts.js — إشعارا مدار قيمة المعتمدان (بطاقة لافندر مربعة على يمين الشاشة من تحت):
   1) أهم ما يحتاج الانتباه اليوم: مرة واحدة عند أول فتح للرئيسية في اليوم، وبس إذا فيه
      شيء يحتاج انتباه فعلًا، من ملخص اليوم الحالي (morningItems) دون أرقام جديدة.
   2) طلب جديد وصل: لحظة وصول سجل جديد أثناء الوجود داخل المنصة، من «جديدة اليوم»
      الحالية (platformNewToday) التي تستثني المستورد دفعة واحدة أصلًا.
   واحد في كل مرة دون تكديس، ولا إشعار عن إجراء المستخدم نفسه ولا عن البيانات
   القديمة عند أول تحميل. للرجوع: حذف سطر ربطه من dashboard.html. */
(function () {
  'use strict';
  var X = window.HRX;
  if (!X || !X.morningItems || !X.platformNewToday) return;
  var esc = X.esc, today = X.today;
  var DAY_KEY = 'vc-toast-attention-day';
  var queue = [], showing = false, seen = null, attentionDone = false;

  function dismiss(el) {
    if (!el || el._gone) return;
    el._gone = true;
    clearTimeout(el._timer);
    el.classList.add('leaving');
    setTimeout(function () { el.remove(); showing = false; next(); }, 320);
  }
  function next() {
    if (showing || !queue.length) return;
    var t = queue.shift();
    showing = true;
    var el = document.createElement('div');
    el.className = 'vc-toast';
    el.setAttribute('role', 'status');
    el.innerHTML =
      '<div class="vt-head"><span class="vt-dot" aria-hidden="true"><i></i></span>' +
      '<h3>' + esc(t.title) + '</h3>' +
      '<button type="button" class="vt-x" aria-label="إغلاق الإشعار">×</button></div>' +
      '<div class="vt-rows">' + t.rows.map(function (r) {
        return '<div class="vt-row">' + esc(r) + '</div>';
      }).join('') + '</div>' +
      '<button type="button" class="vt-act">' + esc(t.action) + '</button>';
    document.body.appendChild(el);
    el.querySelector('.vt-x').onclick = function () { dismiss(el); };
    el.querySelector('.vt-act').onclick = function () { dismiss(el); t.onAction(); };
    el._timer = setTimeout(function () { dismiss(el); }, t.duration || 9000);
  }
  function push(t) {
    if (queue.length >= 3) return; /* لا تكديس: الزائد يبقى في «جديدة اليوم» */
    queue.push(t);
    next();
  }

  /* أهم ما يحتاج الانتباه اليوم */
  var ORDER = ['late', 'gov', 'approval', 'signature', 'invoice', 'events', 'fresh'];
  function attentionRows(items) {
    return items.filter(function (x) { return x.count > 0; })
      .sort(function (a, b) { return ORDER.indexOf(a.key) - ORDER.indexOf(b.key); })
      .slice(0, 3)
      .map(function (x) {
        return (x.key === 'gov' || x.key === 'events') && x.detail && x.count === 1
          ? x.label + ': ' + x.detail
          : x.label + ': ' + x.count;
      });
  }
  function checkAttention() {
    if (attentionDone || X.S.route !== 'home') return;
    if (X.lsGet(DAY_KEY, '') === today()) { attentionDone = true; return; }
    var rows = attentionRows(X.morningItems());
    if (!rows.length) return; /* لا شيء يحتاج انتباه: لا إشعار، ويُعاد الفحص عند فتح الرئيسية لاحقًا */
    attentionDone = true;
    X.lsSet(DAY_KEY, today());
    push({
      title: 'أهم ما يحتاج الانتباه اليوم', rows: rows, action: 'فتح يحتاج متابعة',
      duration: 12000,
      onAction: function () { location.hash = '#follow-up'; }
    });
  }

  /* طلب جديد وصل */
  function openRecord(item) {
    if (item.href) { location.hash = item.href.replace(/^[^#]*/, ''); if (item.href.indexOf('.html') > -1) location.href = item.href; return; }
    var ic = X.ic || {};
    if (item.act === 'icpr' && ic.prView) return ic.prView(item.id);
    if (item.act === 'ev' && X.evDetail) return X.evDetail(item.id);
    if (item.act === 'icreq' && ic.icReqForm) {
      var r = (X.D.ic_requests || []).find(function (x) { return x.id === item.id; });
      if (r) return ic.icReqForm(r);
    }
    location.hash = '#new-today';
  }
  function checkNew() {
    var items = X.platformNewToday().filter(function (x) { return x.key; });
    if (seen === null) { /* أول تحميل: البيانات الموجودة خط أساس، لا إشعارات عن القديم */
      seen = {};
      items.forEach(function (x) { seen[x.key] = 1; });
      return;
    }
    var fresh = items.filter(function (x) { return !seen[x.key]; });
    fresh.forEach(function (x) { seen[x.key] = 1; });
    fresh = fresh.filter(function (x) { return !x.mine; }); /* لا إشعار عن إجراء المستخدم نفسه */
    if (!fresh.length) return;
    if (fresh.length > 3) { /* دفعة واحدة كبيرة: ملخص واحد بدل سيل إشعارات */
      push({
        title: 'سجلات جديدة وصلت',
        rows: [fresh.length + ' سجلات جديدة في المنصة', 'التفاصيل في «جديدة اليوم»'],
        action: 'فتح جديدة اليوم',
        onAction: function () { location.hash = '#new-today'; }
      });
      return;
    }
    fresh.forEach(function (item) {
      push({
        title: item.group === 'المشتريات' ? 'طلب جديد وصل' : 'جديد في ' + item.group,
        rows: [item.title, item.meta || 'وصل الآن وبانتظار المراجعة'],
        action: 'فتح السجل',
        onAction: function () { openRecord(item); }
      });
    });
  }

  function ready() {
    return !!(X.S && X.S.ready && X.S.uid && window.DASH && window.DASH.ready && window.DASH.ready());
  }
  function tick() {
    if (!ready() || document.hidden) return;
    try { checkNew(); checkAttention(); } catch (e) { /* الإشعارات لا تعطل المنصة */ }
  }
  setInterval(tick, 3000);
  window.addEventListener('hashchange', function () { setTimeout(tick, 400); });
  setTimeout(tick, 1200);

  /* للاختبار فقط ببيانات وهمية */
  window.VC_TOASTS = { attentionRows: attentionRows, push: push };
})();
