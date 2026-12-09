(() => {
'use strict';
/* =====================================================================
   نظام الموارد البشرية — قيمة المالية (نظام عفراء) داخل لوحة القسم
   الأقسام: اللوحة الرئيسية · التواصل الداخلي · المشتريات · المالية · النظام
   الحفظ: Firebase (Firestore) — نفس حساب لوحة القسم وصلاحياتها
   ===================================================================== */

/* ---------- أدوات عامة ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { if (typeof v === 'number') return isFinite(v) ? v : 0; const n = Number(String(v ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.').replace(/[,،\s]/g, '')); return isFinite(n) ? n : 0; };
const fmt = (n, d = 2) => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: d });
const pct = (a, b) => b ? a / b * 100 : 0;
const today = () => new Date().toLocaleDateString('en-CA');
const nowISO = () => new Date().toISOString();
const newId = p => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const DOW = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
const yOf = d => Number(String(d || '').slice(0, 4)) || 0;
const daysBetween = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
const dateAr = d => { if (!d) return '—'; const [y, m, dd] = String(d).split('-'); return `${+dd} ${MONTHS[+m - 1] || ''} ${y}`; };
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const DASH = () => window.DASH;

/* ---------- أيقونات ---------- */
const P = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  mega: 'M3 10v4a1 1 0 0 0 1 1h3l6 4V5L7 9H4a1 1 0 0 0-1 1zM16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12',
  cart: 'M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 8H6.2M9 20.5h.01M17 20.5h.01',
  cal: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10h16M9 2v4M15 2v4',
  users: 'M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM22 19v-1a4 4 0 0 0-3-3.9M16 3.1a3.5 3.5 0 0 1 0 6.8',
  gift: 'M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z',
  chart: 'M3 3v18h18M7 15l4-4 3 3 6-6',
  file: 'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h5',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  upload: 'M12 15V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  download: 'M12 3v12M7 10l5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4',
  mail: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3 7l9 6 9-6',
  list: 'M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01',
  wallet: 'M3 7a2 2 0 0 1 2-2h13v4M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2zM16 14.5h.01',
  coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .9-3 2s1.3 1.7 3 2 3 .9 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2',
  store: 'M3 9l1.5-5h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6',
  doc: 'M7 3h7l5 5v13H7zM14 3v5h5',
  bell: 'M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
  check: 'M20 6 9 17l-5-5',
  plus: 'M12 5v14M5 12h14',
  menu: 'M3 6h18M3 12h18M3 18h18',
  pie: 'M21 12A9 9 0 1 1 12 3v9zM15 3.5A9 9 0 0 1 20.5 9H15z',
  line: 'M3 3v18h18M7 14l3-3 3 2 5-6',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  alert: 'M12 3 2 20h20zM12 10v4M12 17h.01',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
  out: 'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l-5-5 5-5M5 12h11',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z'
};
const ico = (k, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[k] || ''}"/></svg>`;

/* ---------- القواميس ---------- */
const IC_ST = { draft: 'مسودة', approved: 'معتمد', awaiting_payment: 'بانتظار السداد', paid: 'مسدد', rejected: 'مرفوض' };
const IC_COUNT = new Set(['approved', 'awaiting_payment', 'paid']);
const PR_ST = { draft: 'مسودة', submitted: 'بانتظار الاعتماد', approved: 'معتمد', ordered: 'صدر أمر الشراء', received: 'تم الاستلام', paid: 'مسدد', rejected: 'مرفوض', cancelled: 'ملغى' };
const PR_COUNT = new Set(['approved', 'ordered', 'received', 'paid']);
const B_ST = { approved: 'معتمدة', proposed: 'مقترحة', unknown: 'بدون اعتماد', closed: 'مغلقة' };
const EV_ST = { planned: 'مخطط', done: 'منفذ', cancelled: 'ملغى' };
const EV_TYPES = ['مناسبة وطنية', 'مناسبة إسلامية', 'يوم عالمي', 'مناسبة مؤسسية', 'مناسبة موظفين'];
const PRIOS = ['عالية', 'متوسطة', 'منخفضة'];
const ROLES = { admin: 'صاحبة النظام', all: 'الفريق' };
const OWNERS = ['procurement@valuecapital.sa', 'hr@valuecapital.sa'];
const TEAM = [...OWNERS, 'marah@valuecapital.sa', 'aalnafisah@valuecapital.sa'];
const DEF_SETTINGS = {
  amtBirthday: 250, amtYear1: 1000, amtYear5: 10175, amtYear10: 30175,
  lvl2: 5000, lvl3: 10000, lvlNames: ['مدير الإدارة', 'نائب الرئيس', 'الرئيس التنفيذي'],
  wPrice: 50, wQuality: 30, wDelivery: 20, minQuotes: 3,
  prCategories: ['فعاليات ومناسبات', 'هدايا وتكريم', 'ضيافة وتموين', 'قرطاسية ومكتبية', 'مطبوعات وتصميم', 'تقنية وأجهزة', 'أثاث وتجهيزات', 'صيانة ونظافة', 'تدريب وتطوير', 'خدمات واشتراكات', 'أخرى'],
  poFrom: '2026-12-07', depts: [], letterTo: 'سعادة الرئيس التنفيذي حفظه الله', letterFrom: 'إدارة الموارد البشرية والشؤون الإدارية'
};
const stChip = (map, s, good = ['paid', 'done', 'approved', 'received'], bad = ['rejected', 'cancelled']) =>
  `<span class="chip ${good.includes(s) ? 'good' : bad.includes(s) ? 'bad' : s === 'draft' ? 'mut' : 'warn'}">${esc(map[s] || s || '—')}</span>`;

/* ---------- الحالة ---------- */
const COLS = {
  ic_budgets: { label: 'ميزانية', sec: 'ic' }, ic_lines: { label: 'بند ميزانية', sec: 'ic' }, ic_events: { label: 'فعالية', sec: 'ic' },
  ic_requests: { label: 'طلب صرف', sec: 'ic' }, ic_employees: { label: 'موظف', sec: 'ic' }, ic_templates: { label: 'قالب رسالة', sec: 'ic' },
  ic_issues: { label: 'ملاحظة', sec: 'ic' }, ic_archive: { label: 'سجل مؤرشف', sec: 'ic' },
  pr_requests: { label: 'طلب شراء تواصل', sec: 'pr' }, vendors: { label: 'مورد', sec: 'pr' }
};
const D = Object.fromEntries(Object.keys(COLS).map(k => [k, []]));
D.audit = [];
const S = {
  db: null, uid: null, me: null, isOwner: false, settings: { ...DEF_SETTINGS },
  loaded: new Set(), ready: false, slow: false, readonly: false, unsub: [],
  year: Number(lsGet('vc-hr-year', '')) || Number(today().slice(0, 4)),
  route: 'home', open: JSON.parse(lsGet('vc-hr-nav2', '{"ic":true,"proc":true,"fin":true,"sys":false}')),
  f: {}, ver: 0, calMonth: null, upTab: 'up', homeTab: 'chart'
};
const F = (page, k, d = '') => (S.f[page] && S.f[page][k] != null ? S.f[page][k] : d);
const setF = (page, k, v) => { (S.f[page] ||= {})[k] = v; };
const set = () => ({ ...DEF_SETTINGS, ...S.settings });

/* ---------- الصلاحيات: الفريق يعدّل، والإعدادات والاستعادة لصاحبة النظام ---------- */
const role = () => S.isOwner ? 'admin' : 'all';
function can(sec) {
  if (S.readonly) return false;
  if (sec === 'sys') return S.isOwner;
  return true;
}
const who = e => String(e || '').split('@')[0] || '—';

/* ---------- الحفظ والسجل ---------- */
const FIELD_LABELS = {
  name: 'الاسم', title: 'العنوان', amount: 'المبلغ', actualAmount: 'المبلغ الفعلي', status: 'الحالة', date: 'التاريخ', vendor: 'المورد',
  lineId: 'البند', budgetId: 'الميزانية', eventId: 'الفعالية', procId: 'طلب الشراء', qty: 'العدد', unit: 'تكلفة الوحدة', beneficiary: 'المستفيد',
  category: 'التصنيف', dept: 'الإدارة', joinDate: 'تاريخ الانضمام', birthDate: 'تاريخ الميلاد', estCost: 'التكلفة التقديرية', planBudget: 'الميزانية المقترحة',
  icBudgetId: 'ميزانية التواصل', icLineId: 'بند التواصل', number: 'الرقم', poNumber: 'أمر الشراء', invoiceNo: 'الفاتورة', type: 'النوع', start: 'البداية', end: 'النهاية', label: 'الاسم', year: 'السنة'
};
function diffText(a, b) {
  const out = [];
  for (const k of Object.keys(FIELD_LABELS)) {
    const x = a ? a[k] : undefined, y = b ? b[k] : undefined;
    if (JSON.stringify(x ?? '') !== JSON.stringify(y ?? '')) out.push(`${FIELD_LABELS[k]}: ${String(x ?? '—').slice(0, 40)} ← ${String(y ?? '—').slice(0, 40)}`);
  }
  return out.slice(0, 6).join(' · ');
}
async function audit(sec, entity, action, label, changes = '') {
  if (!S.db) return;
  try { await S.db.collection('audit').doc(newId('a')).set({ at: nowISO(), by: S.uid || '', sec, entity, action, label: String(label || '').slice(0, 160), changes: String(changes).slice(0, 600) }); } catch (e) {}
}
function dbErr(e) {
  const c = e && e.code;
  if (c === 'permission-denied') return 'ما عندك صلاحية الحفظ هنا. تأكدي إن قواعد Firebase محدثة وإن إيميلك ضمن الفريق.';
  if (c === 'invalid-argument') return 'البيانات غير صالحة للحفظ.';
  if (c === 'resource-exhausted') return 'عمليات كثيرة في وقت قصير. انتظري قليلًا ثم أعيدي المحاولة.';
  if (c === 'unavailable') return 'انقطع الاتصال. تحققي من الإنترنت وأعيدي المحاولة.';
  return 'تعذّر الحفظ. تحققي من الاتصال وأعيدي المحاولة.';
}
async function save(col, rec, label) {
  const meta = COLS[col];
  if (!can(meta.sec)) { toast('صلاحيتك عرض فقط في هذا القسم.', 'bad'); throw new Error('denied'); }
  const prev = D[col].find(r => r.id === rec.id);
  const clean = JSON.parse(JSON.stringify(rec));
  clean.updatedAt = nowISO(); clean.updatedBy = S.uid || '';
  if (!prev) { clean.createdAt = clean.createdAt || clean.updatedAt; clean.createdBy = clean.createdBy || S.uid || ''; }
  try { await S.db.collection(col).doc(clean.id).set(clean); }
  catch (e) { toast(dbErr(e), 'bad'); throw e; }
  const i = D[col].findIndex(r => r.id === clean.id); if (i >= 0) D[col][i] = clean; else D[col].push(clean); schedule();
  audit(meta.sec, meta.label, prev ? 'تعديل' : 'إضافة', label || clean.name || clean.title || clean.label || clean.id, prev ? diffText(prev, clean) : '');
  toast(prev ? 'حُفظت التعديلات' : 'تمت الإضافة');
  return clean;
}
async function remove(col, rec, label) {
  const meta = COLS[col];
  if (!can(meta.sec)) { toast('صلاحيتك عرض فقط في هذا القسم.', 'bad'); return; }
  try { await S.db.collection(col).doc(rec.id).delete(); }
  catch (e) { toast(dbErr(e), 'bad'); return; }
  D[col] = D[col].filter(r => r.id !== rec.id); schedule();
  audit(meta.sec, meta.label, 'حذف', label || rec.name || rec.title || rec.label || rec.id);
  toast('تم الحذف');
}
async function saveConfig(doc, data, label) {
  if (!can('sys')) { toast('هذه الإعدادات لصاحبة النظام فقط.', 'bad'); throw new Error('denied'); }
  try { await S.db.doc('hrConfig/' + doc).set(JSON.parse(JSON.stringify(data))); } catch (e) { toast(dbErr(e), 'bad'); throw e; }
  audit('sys', 'الإعدادات', 'تعديل', label || '');
  toast('حُفظت الإعدادات');
}

/* ---------- الحسابات المشتركة (احتساب كل تكلفة مرة واحدة) ---------- */
let memoV = -1, memo = {};
function M() {
  if (memoV === S.ver) return memo;
  memoV = S.ver; memo = {};
  const bYear = Object.fromEntries(D.ic_budgets.map(b => [b.id, Number(b.year)]));
  const prById = Object.fromEntries(D.pr_requests.map(p => [p.id, p]));
  const refBy = {};
  for (const r of D.ic_requests) if (r.procId && IC_COUNT.has(r.status)) refBy[r.procId] = r.id;
  const entries = [];
  for (const r of D.ic_requests) {
    if (!IC_COUNT.has(r.status)) continue;
    const p = r.procId ? prById[r.procId] : null;
    entries.push({ src: 'ic', id: r.id, title: r.title, amount: num(r.amount), paid: r.status === 'paid', date: r.date || '', year: bYear[r.budgetId] || yOf(r.date),
      budgetId: r.budgetId || '', lineId: r.lineId || '', eventId: r.eventId || (p && p.eventId) || '', procId: r.procId || '', category: (p && p.category) || 'التواصل الداخلي' });
  }
  for (const p of D.pr_requests) {
    if (!PR_COUNT.has(p.status) || refBy[p.id]) continue;
    entries.push({ src: 'pr', id: p.id, title: p.title, amount: prCost(p), paid: p.status === 'paid', date: p.date || '', year: p.icBudgetId && bYear[p.icBudgetId] ? bYear[p.icBudgetId] : yOf(p.date),
      budgetId: p.icBudgetId || '', lineId: p.icLineId || '', eventId: p.eventId || '', procId: p.id, category: p.category || 'أخرى' });
  }
  const X = DASH(), from = set().poFrom || '', poLinked = new Set(D.ic_requests.filter(r => r.poId && IC_COUNT.has(r.status)).map(r => r.poId));
  if (X) {
    const prMap = Object.fromEntries(X.D.prs.map(p => [p.id, p]));
    for (const o of X.D.pos) {
      if (o.cat !== 'التواصل الداخلي' || o.status === 'cancelled' || poLinked.has(o.id)) continue;
      const d = String(o.date || '').slice(0, 10); if (!d || (from && d < from)) continue;
      const pr = prMap[o.prId] || {}, ev = pr.eventId ? D.ic_events.find(e => e.id === pr.eventId) : null;
      const b = D.ic_budgets.filter(x => (x.start || '') <= d && (x.end || '9999') >= d).sort((a, c) => (c.status === 'approved') - (a.status === 'approved'))[0];
      entries.push({ src: 'po', id: o.id, title: `${o.no || ''} · ${o.vendorName || ''}`, amount: num(o.total), paid: o.status === 'received' || o.status === 'closed', date: d, year: b ? Number(b.year) : yOf(d),
        budgetId: b ? b.id : '', lineId: (ev && ev.lineId) || '', eventId: pr.eventId || '', procId: '', category: 'التواصل الداخلي' });
    }
  }
  memo.entries = entries; memo.refBy = refBy; memo.prById = prById;
  return memo;
}
const prCost = p => num(p.actualAmount) || num(p.amount);
function eventCost(evId) { return M().entries.filter(e => e.eventId === evId); }
function icYear(y) {
  const budgets = D.ic_budgets.filter(b => Number(b.year) === y).sort((a, b) => String(a.start).localeCompare(String(b.start)));
  const bIds = new Set(budgets.map(b => b.id));
  const lines = D.ic_lines.filter(l => bIds.has(l.budgetId)).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  const ent = M().entries.filter(e => bIds.has(e.budgetId));
  const byB = {}, byL = {};
  for (const b of budgets) byB[b.id] = { spent: 0, committed: 0 };
  for (const l of lines) byL[l.id] = { spent: 0, committed: 0, n: 0 };
  for (const e of ent) {
    const k = e.paid ? 'spent' : 'committed';
    if (byB[e.budgetId]) byB[e.budgetId][k] += e.amount;
    if (byL[e.lineId]) { byL[e.lineId][k] += e.amount; byL[e.lineId].n++; }
  }
  const unlinked = ent.filter(e => !byL[e.lineId]);
  return { budgets, lines, ent, byB, byL, unlinked };
}
function currentApproved(y) {
  const t = today();
  const bs = D.ic_budgets.filter(b => Number(b.year) === y && b.status === 'approved');
  return bs.find(b => (b.start || '') <= t && (b.end || '9999') >= t) || bs[0] || null;
}
function evKind(e) {
  const t = (e.type || '') + ' ' + (e.dept || '');
  if (/وطنية|إسلامية|سعودية/.test(t)) return 'nat';
  if (/مؤسسية|موظفين|HR|الشركة/.test(t)) return 'co';
  return 'occ';
}
function annivs(y) {
  const st = set(), out = [];
  for (const e of D.ic_employees) {
    if (e.status === 'left') continue;
    const bd = e.birthDate ? e.birthDate.slice(5) : (e.birthday || '');
    if (/^\d\d-\d\d$/.test(bd)) out.push({ kind: 'birthday', date: `${y}-${bd}`, emp: e, amount: num(st.amtBirthday), title: 'عيد ميلاد ' + firstName(e.name) });
    if (e.joinDate && /^\d{4}-\d\d-\d\d$/.test(e.joinDate)) {
      const yrs = y - yOf(e.joinDate), md = e.joinDate.slice(5);
      if (yrs === 1) out.push({ kind: 'y1', years: 1, date: `${y}-${md}`, emp: e, amount: num(st.amtYear1), title: 'إكمال سنة — ' + firstName(e.name) });
      else if (yrs === 5) out.push({ kind: 'y5', years: 5, date: `${y}-${md}`, emp: e, amount: num(st.amtYear5), title: 'إكمال 5 سنوات — ' + firstName(e.name) });
      else if (yrs === 10) out.push({ kind: 'y10', years: 10, date: `${y}-${md}`, emp: e, amount: num(st.amtYear10), title: 'إكمال 10 سنوات — ' + firstName(e.name) });
      else if (yrs > 1) out.push({ kind: 'yN', years: yrs, date: `${y}-${md}`, emp: e, amount: 0, title: `إكمال ${yrs} سنوات — ` + firstName(e.name) });
    }
  }
  return out.filter(a => a.date.slice(5) !== '02-29' || new Date(y, 1, 29).getMonth() === 1);
}
const firstName = n => String(n || '').trim().split(/\s+/).slice(0, 2).join(' ');
function calendarItems(y, opts = {}) {
  const items = [];
  for (const e of D.ic_events) if (e.date && yOf(e.date) === y && e.status !== 'cancelled') items.push({ date: e.date, title: e.name, kind: evKind(e), ref: e, src: 'event' });
  if (opts.emp !== false) for (const a of annivs(y)) if (a.kind !== 'yN' || opts.allYears) items.push({ date: a.date, title: a.title, kind: 'emp', ref: a, src: 'emp' });
  return items.sort((a, b) => a.date.localeCompare(b.date));
}
function upcoming(n = 8, back = false) {
  const t = today(), y = yOf(t);
  const all = [...calendarItems(y), ...calendarItems(y + 1), ...(back ? calendarItems(y - 1) : [])];
  return back ? all.filter(i => i.date < t).sort((a, b) => b.date.localeCompare(a.date)).slice(0, n) : all.filter(i => i.date >= t).slice(0, n);
}
function approvalLevel(amount) {
  const s = set(), a = num(amount);
  const i = a <= num(s.lvl2) ? 0 : a <= num(s.lvl3) ? 1 : 2;
  return { i, name: (s.lvlNames || [])[i] || ['المستوى 1', 'المستوى 2', 'المستوى 3'][i] };
}
function quoteScores(qs) {
  const s = set(); const ok = (qs || []).filter(q => num(q.price) > 0);
  if (!ok.length) return [];
  const minP = Math.min(...ok.map(q => num(q.price))), ds = ok.map(q => num(q.days)).filter(d => d > 0), minD = ds.length ? Math.min(...ds) : 0;
  const W = num(s.wPrice) + num(s.wQuality) + num(s.wDelivery) || 1;
  return ok.map(q => {
    const ps = minP / num(q.price) * 100, qs2 = Math.min(5, num(q.quality)) / 5 * 100, dsc = num(q.days) > 0 && minD ? minD / num(q.days) * 100 : 0;
    return { ...q, score: (num(s.wPrice) * ps + num(s.wQuality) * qs2 + num(s.wDelivery) * dsc) / W };
  }).sort((a, b) => b.score - a.score);
}
function years() {
  const ys = new Set([2026, 2027, Number(today().slice(0, 4))]);
  D.ic_budgets.forEach(b => b.year && ys.add(Number(b.year)));
  D.pr_requests.forEach(p => p.date && ys.add(yOf(p.date)));
  return [...ys].filter(Boolean).sort();
}
function monthly(entries, y) {
  const m = Array(12).fill(0);
  for (const e of entries) if (yOf(e.date) === y) m[Number(e.date.slice(5, 7)) - 1] += e.amount;
  return m;
}

/* =====================================================================
   واجهة: تنبيهات، نوافذ، نماذج، جداول، رسوم
   ===================================================================== */
function toast(text, tone) {
  const t = document.createElement('div'); t.className = 'toast' + (tone === 'bad' ? ' bad' : ''); t.textContent = text;
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), tone === 'bad' ? 7000 : 3500);
}
function openModal(title, body, foot = '', mount) {
  const m = $('#modal');
  m.innerHTML = `<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlgT"><header><h3 id="dlgT">${esc(title)}</h3><button class="x" data-close aria-label="إغلاق">×</button></header>
    <div class="body">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}</div>`;
  m.hidden = false;
  m.onclick = e => { if (e.target === m || e.target.closest('[data-close]')) closeModal(); };
  if (mount) mount(m);
  const f = m.querySelector('input,select,textarea,button:not(.x)'); if (f) f.focus();
}
function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });
function confirmBox(text, okLabel = 'تأكيد') {
  return new Promise(res => {
    openModal('تأكيد', `<p style="margin:0">${esc(text)}</p>`, `<button class="btn" data-close>إلغاء</button><button class="btn danger" id="okB">${esc(okLabel)}</button>`,
      m => { $('#okB', m).onclick = () => { closeModal(); res(true); }; m.addEventListener('click', e => { if (e.target.closest('[data-close]')) res(false); }); });
  });
}
/* نموذج عام: fields = [{k,l,t,o,full,req,hint,ro}] — o قد تكون دالة على القيم الحالية */
function openForm({ title, fields, value = {}, onSave, onDelete, readonly, note, onChange }) {
  const v = JSON.parse(JSON.stringify(value));
  const opts = f => (typeof f.o === 'function' ? f.o(v) : f.o) || [];
  const fieldHtml = f => {
    const id = 'ff_' + f.k, val = v[f.k] ?? '', dis = readonly || f.ro ? 'disabled' : '';
    let inp;
    if (f.t === 'select') inp = `<select class="inp" id="${id}" data-k="${f.k}" ${dis}>${opts(f).map(([a, b]) => `<option value="${esc(a)}" ${String(a) === String(val) ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
    else if (f.t === 'textarea') inp = `<textarea class="inp" id="${id}" data-k="${f.k}" rows="${f.rows || 3}" ${dis}>${esc(val)}</textarea>`;
    else if (f.t === 'list') inp = `<input class="inp" id="${id}" data-k="${f.k}" list="${id}_dl" value="${esc(val)}" ${dis}><datalist id="${id}_dl">${opts(f).map(o => `<option value="${esc(o)}">`).join('')}</datalist>`;
    else inp = `<input class="inp" id="${id}" data-k="${f.k}" type="${f.t === 'number' ? 'text' : f.t || 'text'}" ${f.t === 'number' ? 'inputmode="decimal"' : ''} value="${esc(val)}" ${dis}>`;
    return `<label class="f ${f.full ? 'full' : ''}" for="${id}"><span>${esc(f.l)}${f.req ? ' *' : ''}</span>${inp}${f.hint ? `<span class="hint" data-hint="${f.k}">${esc(typeof f.hint === 'function' ? f.hint(v) : f.hint)}</span>` : ''}</label>`;
  };
  const body = (note ? `<div class="banner info">${note}</div>` : '') + `<form class="form" id="frm" novalidate>${fields.map(fieldHtml).join('')}</form>`;
  const foot = `<span>${onDelete && !readonly ? '<button class="btn danger" id="delB" type="button">حذف</button>' : ''}</span>
    <span class="actions"><button class="btn" data-close type="button">${readonly ? 'إغلاق' : 'إلغاء'}</button>${readonly ? '' : '<button class="btn pri" id="saveB" type="button">حفظ</button>'}</span>`;
  openModal(title, body, foot, m => {
    const read = () => { for (const f of fields) { const el = $('#ff_' + f.k, m); if (!el) continue; v[f.k] = f.t === 'number' ? (el.value.trim() === '' ? '' : num(el.value)) : el.value.trim(); } };
    const refresh = changed => {
      read();
      if (onChange) { const patch = onChange(v, changed) || {}; for (const [k, val] of Object.entries(patch)) { v[k] = val; const el = $('#ff_' + k, m); if (el) el.value = val; } }
      for (const f of fields) {
        if (typeof f.o === 'function' && f.t === 'select') { const el = $('#ff_' + f.k, m); const cur = v[f.k]; const os = opts(f); el.innerHTML = os.map(([a, b]) => `<option value="${esc(a)}">${esc(b)}</option>`).join(''); el.value = os.some(o => String(o[0]) === String(cur)) ? cur : (os[0] ? os[0][0] : ''); v[f.k] = el.value; }
        if (typeof f.hint === 'function') { const h = $(`[data-hint="${f.k}"]`, m); if (h) h.textContent = f.hint(v); }
      }
    };
    $('#frm', m).addEventListener('change', e => refresh(e.target.dataset.k));
    $('#frm', m).addEventListener('submit', e => e.preventDefault());
    const sb = $('#saveB', m);
    if (sb) sb.onclick = async () => {
      read();
      const miss = fields.filter(f => f.req && (v[f.k] === '' || v[f.k] == null));
      if (miss.length) { toast('أكملي الحقول المطلوبة: ' + miss.map(f => f.l).join('، '), 'bad'); return; }
      sb.disabled = true;
      try { await onSave(v); closeModal(); } catch (e) { sb.disabled = false; }
    };
    const db = $('#delB', m);
    if (db) db.onclick = async () => { if (await confirmBox('حذف هذا السجل نهائيًا؟ لا يمكن التراجع.', 'حذف')) await onDelete(v); };
  });
}
/* جدول عام */
function table(cols, rows, { empty = 'لا توجد بيانات', click, total, id } = {}) {
  if (!rows.length) return `<div class="empty">${esc(empty)}</div>`;
  return `<div class="tw"><table ${id ? `id="${id}"` : ''}><thead><tr>${cols.map(c => `<th class="${c.n ? 'n' : ''}">${esc(c.h)}</th>`).join('')}</tr></thead><tbody>
    ${rows.map(r => `<tr ${click ? `class="click" data-open="${esc(click(r))}" tabindex="0"` : ''}>${cols.map(c => `<td class="${c.n ? 'n' : ''} ${c.nw ? 'nw' : ''}">${c.v(r)}</td>`).join('')}</tr>`).join('')}
    ${total ? `<tr class="tot">${cols.map((c, i) => `<td class="${c.n ? 'n' : ''}">${total[i] ?? ''}</td>`).join('')}</tr>` : ''}</tbody></table></div>`;
}
const pbar = (used, cap) => { const p = pct(used, cap); return `<div class="pbar"><div class="bar ${p > 100 ? 'over' : ''}"><i style="width:${Math.min(100, p).toFixed(1)}%"></i></div><b>${cap ? p.toFixed(0) + '%' : '—'}</b></div>`; };
const stat = ({ icon, val, unit = '', lbl, delta = '', tone = '', href }) =>
  `<div class="card stat"><div class="row1"><span class="ico">${ico(icon)}</span>${href ? `<a class="more" href="#${href}">عرض الكل ‹</a>` : ''}</div>
   <div class="val">${val}${unit ? `<small>${esc(unit)}</small>` : ''}</div><div class="lbl">${esc(lbl)}</div>${delta ? `<div class="delta ${tone}">${delta}</div>` : ''}</div>`;
const hbars = (rows, max) => { max = max || Math.max(1, ...rows.map(r => r[1])); return rows.length ? `<div class="hb">${rows.map(([l, v]) => `<span>${esc(l)}</span><div class="bar"><i style="width:${(v / max * 100).toFixed(1)}%"></i></div><b class="num">${fmt(v)}</b>`).join('')}</div>` : '<div class="empty">لا توجد مبالغ</div>'; };

/* رسم خطي شهري (SVG بحجم فعلي) */
const charts = [];
function lineChart(el, series) {
  const draw = () => {
    const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
    const small = W < 520, padL = small ? 10 : 56, padR = 12, padT = 16, padB = 30;
    const all = series.flatMap(s => s.v), maxV = Math.max(1, ...all);
    const step = niceStep(maxV / 4), top = Math.ceil(maxV / step) * step || 1;
    const x = i => padR + (W - padL - padR) * (11 - i) / 11;
    const yy = v => padT + (H - padT - padB) * (1 - v / top);
    let g = '';
    for (let t = 0; t <= top + 1e-9; t += step) g += `<line x1="${padR}" x2="${W - padL + (small ? 0 : 6)}" y1="${yy(t)}" y2="${yy(t)}" stroke="var(--line)"/>` + (small ? '' : `<text x="${W - 6}" y="${yy(t) + 4}" font-size="11" fill="var(--muted)" text-anchor="end">${esc(fmtK(t))}</text>`);
    for (let i = 0; i < 12; i++) if (!small || i % 2 === 0) g += `<text x="${x(i)}" y="${H - 8}" font-size="11.5" fill="var(--muted)" text-anchor="middle">${esc(small ? MONTHS[i].slice(0, 3) : MONTHS[i])}</text>`;
    for (const s of series) {
      const pts = s.v.map((v, i) => [x(i), yy(v)]);
      let d = `M${pts[0][0]},${pts[0][1]}`;
      for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], cx = (x0 + x1) / 2; d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`; }
      g += `<path d="${d}" fill="none" stroke="${s.c}" stroke-width="2.6" stroke-linecap="round"/>`;
      pts.forEach(([px, py], i) => { if (s.v[i]) g += `<circle cx="${px}" cy="${py}" r="3.2" fill="${s.c}"><title>${esc(MONTHS[i])}: ${esc(fmt(s.v[i]))} ريال</title></circle>`; });
    }
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="direction:ltr" role="img" aria-label="الإنفاق الشهري">${g}</svg>`;
  };
  const ro = new ResizeObserver(draw); ro.observe(el); charts.push(ro); draw();
}
const niceStep = r => { const p = Math.pow(10, Math.floor(Math.log10(r || 1))); const n = r / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };
const fmtK = v => v >= 1000 ? (v / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 }) + 'k' : String(Math.round(v));

/* ملفات: تنزيل واستيراد */
function saveFile(filename, data) {
  try {
    const blob = data instanceof Blob ? data : new Blob([data], { type: /\.json$/.test(filename) ? 'application/json' : 'text/html' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); toast('جُهّز الملف للتنزيل'); return true;
  } catch (e) { toast('تعذّر تنزيل الملف.', 'bad'); return false; }
}
async function exportXlsx(filename, sheets) {
  try {
    const X = window.XLSX; const wb = X.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
    for (const [name, rows] of sheets) { const ws = X.utils.json_to_sheet(rows.length ? rows : [{ '—': 'لا توجد بيانات' }]); ws['!views'] = [{ RTL: true }]; X.utils.book_append_sheet(wb, ws, name.slice(0, 31)); }
    saveFile(filename, new Blob([X.write(wb, { type: 'array', bookType: 'xlsx' })]));
  } catch (e) { toast('تعذّر تجهيز ملف Excel.', 'bad'); }
}
function pickFile(accept, multiple) {
  return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; if (multiple) i.multiple = true; i.onchange = () => res(multiple ? [...i.files] : (i.files[0] || null)); i.click(); });
}
async function copyText(t) { try { await navigator.clipboard.writeText(t); toast('نُسخ النص'); } catch (e) { toast('تعذّر النسخ — حدّدي النص وانسخيه يدويًا.', 'bad'); } }

/* كتابة دفعات إلى قاعدة البيانات مع شريط تقدم */
async function writeMany(ops, title = 'جارٍ الحفظ') {
  openModal(title, `<p class="hint" id="wmT">0 / ${ops.length}</p><div class="progress"><i id="wmB"></i></div>`);
  let done = 0, failed = 0;
  const worker = async () => {
    while (ops.length) {
      const op = ops.shift();
      try { if (op.del) await S.db.collection(op.col).doc(op.id).delete(); else await S.db.collection(op.col).doc(op.data.id).set(op.data); }
      catch (e) {
        if (e && e.code === 'resource-exhausted' && (op.tries = (op.tries || 0) + 1) < 6) { await new Promise(r => setTimeout(r, 1500 * op.tries)); ops.push(op); continue; }
        failed++; if (e && e.code === 'permission-denied') { ops.length = 0; toast(dbErr(e), 'bad'); }
      }
      done++; const t = done + ops.length; const b = $('#wmB'); if (b) { b.style.width = (done / t * 100) + '%'; $('#wmT').textContent = `${done} / ${t}`; }
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  closeModal();
  return { done, failed };
}

/* =====================================================================
   الهيكل والتنقل
   ===================================================================== */
const NAV = [
  { k: 'home', l: 'اللوحة الرئيسية', i: 'home' },
  { g: 'ic', l: 'التواصل الداخلي', items: [
    { k: 'ic-dashboard', l: 'لوحة القيادة', i: 'chart', d: 'الميزانية والاستهلاك' },
    { k: 'ic-spend', l: 'طلبات الصرف والفواتير', i: 'wallet', d: 'المصروف حسب البند' },
    { k: 'ic-events', l: 'الفعاليات', i: 'gift', d: 'المناسبات والتكاليف' },
    { k: 'ic-calendar', l: 'التقويم السنوي', i: 'cal', d: 'مناسبات · ميلاد · خدمة' },
    { k: 'ic-employees', l: 'الموظفون', i: 'users', d: 'الميلاد والانضمام' },
    { k: 'ic-entitlements', l: 'الاستحقاقات', i: 'coin', d: 'ميلاد · سنة · 5 · 10' },
    { k: 'ic-plan', l: 'تخطيط الميزانية', i: 'list', d: 'البنود مقابل المستحقين' },
    { k: 'ic-request', l: 'طلب اعتماد الميزانية', i: 'doc', d: 'الخطاب كاملًا' },
    { k: 'ic-messages', l: 'قوالب الرسائل', i: 'mail', d: 'تهنئة · ترحيب · تعميم' },
    { k: 'pr-requests', l: 'طلبات شراء التواصل', i: 'cart', d: 'الاحتياجات وعروض الأسعار' },
    { k: 'pr-vendors', l: 'الموردون', i: 'store', d: 'الموردون والتعاملات' },
    { k: 'ic-reports', l: 'التقارير', i: 'file', d: 'تقرير السنة · Excel' },
    { k: 'ic-setup', l: 'الميزانيات والبنود', i: 'gear', d: 'إدارة الميزانيات' },
    { k: 'ic-import', l: 'الاستيراد', i: 'upload', d: 'من النظام السابق أو Excel' }] },
  { g: 'proc', l: 'المشتريات', items: [
    { k: 'proc', l: 'لوحة المشتريات', i: 'chart', d: 'الطلبات والأوامر والصرف' },
    { k: 'kpi', l: 'مؤشرات الأداء', i: 'target', d: 'المؤشرات الأربعة' },
    { k: 'vend', l: 'أداء الموردين', i: 'users', d: 'التسليم والعيوب والتعامل' },
    { k: 'prices', l: 'سجل الأسعار', i: 'coin', d: 'آخر سعر وأقل سعر لكل صنف' },
    { href: 'index.html#requests', l: 'مكتب المشتريات', i: 'cart' }] },
  { g: 'ben', l: 'مزايا الموظفين', items: [   // صفحاتها في benefits.js
    { k: 'ben-training', l: 'التدريب', i: 'target', d: 'البرامج ونتائج التقييم' },
    { k: 'ben-onboarding', l: 'Onboarding', i: 'users', d: 'تجربة الموظفين الجدد ورضاهم' },
    { k: 'ben-requests', l: 'طلبات الموظفين', i: 'doc', d: 'الاستئذان وتصحيح البصمة' }] },
  { g: 'fin', l: 'المالية', items: [
    { k: 'cust', l: 'العهدة', i: 'wallet', d: 'الرصيد والحركات' }] },
  { g: 'sys', l: 'النظام', items: [
    { k: 'sys-users', l: 'المستخدمون والصلاحيات', i: 'shield' },
    { k: 'sys-config', l: 'الإعدادات', i: 'gear' },
    { k: 'sys-audit', l: 'سجل التغييرات', i: 'clock' },
    { k: 'sys-backup', l: 'النسخ الاحتياطي', i: 'download' }] }
];
const PAGES = {};
const allNav = NAV.flatMap(n => n.items ? n.items.filter(i => i.k).map(i => ({ ...i, g: n.g, gl: n.l })) : [n]);
const routeOf = h => { const r = String(h || '').replace('#', ''); return PAGES[r] ? r : 'home'; };
const NOYEAR = new Set(['cust', 'bud', 'sys-users', 'sys-config', 'sys-audit', 'sys-backup', 'ic-messages', 'ic-import', 'pr-vendors', 'ic-employees']);

function shell() {
  $('#app').innerHTML = `<div class="app">
    <aside class="side" id="side" aria-label="القائمة">
      <div class="brandbox"><img src="logo.png" alt="قيمة المالية"><span><b>لوحة القسم</b><small>قيمة المالية · الموارد البشرية</small></span></div>
      <nav class="nav" id="nav"></nav>
      <div class="foot" id="sideFoot"></div>
    </aside>
    <div>
      <header class="top">
        <button class="btn sm menu-btn" id="menuB" aria-label="القائمة">${ico('menu')}</button>
        <h1 id="topT">…</h1>
        <input class="inp" id="gq" type="search" placeholder="بحث: رقم طلب، مورد، موظف…" aria-label="بحث شامل" style="width:min(300px,100%)">
        <div class="years" id="years" role="tablist" aria-label="السنة"></div>
        <button class="btn sm" id="thB" type="button"></button>
        <div class="who" id="who"></div>
      </header>
      <main class="main" id="main"></main>
    </div></div>`;
  $('#menuB').onclick = () => $('#side').classList.toggle('open');
  $('#gq').addEventListener('keydown', e => { if (e.key === 'Enter') globalSearch(e.target.value.trim()); });
}
function renderNav() {
  const r = S.route;
  const a = i => i.href ? `<a href="${i.href}">${ico(i.i)}<span>${esc(i.l)}</span><span class="ext">↗</span></a>`
    : `<a href="#${i.k}" ${r === i.k ? 'aria-current="page"' : ''} title="${esc(i.d || '')}">${ico(i.i)}<span>${esc(i.l)}</span></a>`;
  $('#nav').innerHTML = NAV.map(n => {
    if (!n.items) return a(n);
    if (n.g === 'sys' && !S.isOwner) return '';
    const open = S.open[n.g] || n.items.some(i => i.k === r);
    return `<button class="grp" data-grp="${n.g}" aria-expanded="${open}">${esc(n.l)}<span class="pm">${open ? '−' : '+'}</span></button>
      <div class="sub" ${open ? '' : 'hidden'}>${n.items.map(a).join('')}</div>`;
  }).join('');
  $$('#nav .grp').forEach(b => b.onclick = () => { S.open[b.dataset.grp] = b.getAttribute('aria-expanded') !== 'true'; lsSet('vc-hr-nav2', JSON.stringify(S.open)); renderNav(); });
  $$('#nav a').forEach(x => x.addEventListener('click', () => $('#side').classList.remove('open')));
  const ap = currentApproved(S.year), y = ap ? icYear(S.year) : null;
  const avail = ap ? num(ap.amount) - y.byB[ap.id].spent - y.byB[ap.id].committed : null;
  const X = DASH(), cu = X && X.custody();
  $('#sideFoot').innerHTML = (ap ? `<div>المتاح — ${esc(ap.label || 'ميزانية التواصل')}</div><div style="font-size:18px;font-weight:700;color:var(--ink)" class="num">${fmt(avail)} <small style="font-size:12px;color:var(--muted)">ريال</small></div>`
    : `<div>لا توجد ميزانية تواصل معتمدة لسنة ${S.year}</div>`) +
    (cu ? `<div style="margin-top:8px">رصيد ${esc(cu.name)}</div><div style="font-size:18px;font-weight:700;color:var(--ink)" class="num">${fmt(cu.balance)} <small style="font-size:12px;color:var(--muted)">ريال</small></div>` : '');
}
function renderTop() {
  const n = allNav.find(x => x.k === S.route);
  $('#topT').textContent = n ? n.l : (DPAGE[S.route] || ['اللوحة الرئيسية'])[0];
  const yb = $('#years'); yb.hidden = NOYEAR.has(S.route);
  yb.innerHTML = years().map(y => `<button role="tab" aria-selected="${y === S.year}" class="${y === S.year ? 'on' : ''}" data-y="${y}">${y}</button>`).join('');
  $$('#years button').forEach(b => b.onclick = () => { S.year = Number(b.dataset.y); lsSet('vc-hr-year', S.year); S.calMonth = null; render(); });
  $('#who').innerHTML = `<span class="t"><b>${esc(who(S.uid))}</b><small>${esc(ROLES[role()])}</small></span><button class="btn sm" id="outB" title="خروج" aria-label="خروج">${ico('out')}</button>`;
  $('#outB').onclick = () => DASH() && DASH().logout();
  const root = document.documentElement, dark = (root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
  const th = $('#thB'); th.innerHTML = ico(dark ? 'sun' : 'moon'); th.title = th.ariaLabel = dark ? 'الوضع الفاتح' : 'الوضع الغامق';
  th.onclick = () => { root.dataset.theme = dark ? 'light' : 'dark'; lsSet('vc-theme', root.dataset.theme); renderTop(); };
}
let renderQ = false;
function schedule() { S.ver++; if (renderQ) return; renderQ = true; requestAnimationFrame(() => { renderQ = false; if (S.ready) render(); }); }
function render() {
  if (!S.ready || !$('#main')) return;
  const ae = document.activeElement, keep = ae && ae.id && $('#main').contains(ae) ? { id: ae.id, s: ae.selectionStart, e: ae.selectionEnd } : null;
  charts.splice(0).forEach(ro => ro.disconnect());
  renderNav(); renderTop();
  const p = PAGES[S.route] || PAGES.home;
  let html;
  try { html = p.html(); } catch (e) { console.error(e); html = `<div class="banner bad">حدث خطأ في عرض هذه الصفحة. جرّبي صفحة أخرى أو حدّثي الصفحة.</div>`; }
  const slow = S.slow ? `<div class="banner warn">${ico('alert')}<span>تعذّر الوصول إلى بعض بيانات التواصل الداخلي. تأكدي من تحديث قواعد Firebase.</span></div>` : '';
  $('#main').innerHTML = slow + html;
  $('#main')._act = {};
  try { p.mount && p.mount($('#main')); } catch (e) { console.error(e); }
  if (keep) { const el = document.getElementById(keep.id); if (el) { el.focus(); try { el.setSelectionRange(keep.s, keep.e); } catch (e) {} } }
}
window.addEventListener('hashchange', () => { S.route = routeOf(location.hash); render(); window.scrollTo({ top: 0 }); });

/* فلترة عامة */
function bindFilters(root, page) {
  $$('[data-f]', root).forEach(el => {
    const ev = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(ev, () => { setF(page, el.dataset.f, el.value); render(); });
  });
}
const sel = (page, k, options, all = 'الكل', id) => `<select class="inp" data-f="${k}" id="${id || 'f_' + page + '_' + k}" aria-label="${esc(all)}"><option value="">${esc(all)}</option>${options.map(([a, b]) => `<option value="${esc(a)}" ${String(F(page, k)) === String(a) ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
const search = (page, ph = 'بحث…') => `<input class="inp" type="search" data-f="q" id="f_${page}_q" placeholder="${esc(ph)}" value="${esc(F(page, 'q'))}">`;
const match = (q, ...vals) => !q || vals.some(v => String(v ?? '').includes(q));
const head = (t, p, actions = '') => `<div class="page-head"><div><h2>${esc(t)}</h2>${p ? `<p>${p}</p>` : ''}</div><div class="actions">${actions}</div></div>`;
const addBtn = (sec, act, label) => can(sec) ? `<button class="btn pri" data-act="${act}">${ico('plus')}${esc(label)}</button>` : '';
function onAct(root, map) {
  root._act = map;
  if (root._actBound) return;
  root._actBound = true;
  root.addEventListener('click', e => {
    const m = root._act || {};
    const b = e.target.closest('[data-act]'); if (b && root.contains(b) && m[b.dataset.act]) { if (b.type !== 'checkbox') e.preventDefault(); m[b.dataset.act](b.dataset.id, b); return; }
    const r = e.target.closest('[data-open]'); if (r && m.open) m.open(r.dataset.open, r);
  });
  root.addEventListener('keydown', e => { if (e.key === 'Enter') { const r = e.target.closest('[data-open]'); const m = root._act || {}; if (r && m.open) m.open(r.dataset.open, r); } });
}

/* =====================================================================
   صفحات لوحة القسم (المشتريات، المؤشرات، العهدة، ميزانية 2027) — بياناتها من dashboard.html
   ===================================================================== */
const KICO = { home: ['cart', 'list', 'clock', 'chart', 'wallet', 'coin'], proc: ['cart', 'list', 'clock', 'chart'], cust: ['wallet', 'chart', 'coin', 'clock'], bud: ['coin', 'chart', 'wallet', 'store', 'list', 'clock'] };
function kicons(root, k) { const ks = KICO[k] || ['chart']; $$('.kpi', root).forEach((el, i) => { if (!el.querySelector('.ico')) el.insertAdjacentHTML('afterbegin', `<span class="ico">${ico(ks[i % ks.length])}</span>`); }); }
const DPAGE = {
  proc: ['لوحة المشتريات', 'الطلبات والأوامر والصرف حسب الشهر والإدارة', 1],
  prices: ['سجل أسعار الأصناف', 'آخر سعر وأقل سعر والمورد لكل صنف، من أوامر الشراء · تستفيدين منه في التفاوض', 0],
  vend: ['أداء الموردين', 'التسليم في الموعد والعيوب وحجم التعامل لكل مورد، من أوامر الموقع وسجل ملف المتابعة', 1],
  kpi: ['مؤشرات الأداء', 'قياس سنوي تراكمي يتحدث مع كل طلب أو استلام أو اتفاقية · مشتريات العهدة خارج المؤشرات', 1],
  cust: ['العهدة', 'الرصيد والحركات وتصدير نموذج الصندوق النثري', 0],
  bud: ['ميزانية 2027', 'المصروف الفعلي مقابل ميزانية المشتريات والتشغيل', 0]
};
const dashBody = k => { const X = DASH(); if (!X) return ''; X.D.year = X.D.ky = S.year;
  return (X.D.err ? `<div class="warnbox" style="margin-bottom:14px">${esc(X.D.err)}</div>` : '') + (X.ready() ? X.views[k]() : '<div class="empty">جارٍ تحميل البيانات…</div>'); };
for (const [k, [t, sub, yr]] of Object.entries(DPAGE)) PAGES[k] = {
  html() { const rb = (k === 'proc' || k === 'cust') ? `<button class="btn" id="mrep">${ico('file')}${k === 'cust' ? 'تقرير العهدة الشهري' : 'التقرير الشهري'}</button>` : '';
    return head(t + (yr ? ' · ' + S.year : ''), sub, rb + (k === 'proc' ? `<a class="btn" href="index.html#requests">${ico('cart')}فتح مكتب المشتريات</a>` : '')) + dashBody(k); },
  mount(root) { const X = DASH(); if (X && X.ready()) { X.bind(); kicons(root, k); } const r = $('#mrep', root); if (r) r.onclick = () => monthRepDlg(k === 'cust' ? 'cust' : 'proc'); }
};

/* =====================================================================
   اللوحة الرئيسية
   ===================================================================== */
PAGES.home = {
  html() {
    const y = S.year, t = today(), st = set();
    const ic = icYear(y), ap = currentApproved(y);
    const icSpent = ic.ent.reduce((a, e) => a + e.amount, 0);
    const apprB = ic.budgets.filter(b => b.status === 'approved'), icApproved = apprB.reduce((a, b) => a + num(b.amount), 0);
    const inAppr = apprB.reduce((a, b) => a + ic.byB[b.id].spent + ic.byB[b.id].committed, 0);
    const avail = ap ? num(ap.amount) - ic.byB[ap.id].spent - ic.byB[ap.id].committed : null;
    const prs = D.pr_requests.filter(p => yOf(p.date) === y);
    const prPend = prs.filter(p => p.status === 'submitted').length;
    const emps = D.ic_employees.filter(e => e.status !== 'left');
    const soon = upcoming(50).filter(i => daysBetween(t, i.date) <= 30).length;
    const empty = !D.ic_budgets.length && !D.ic_employees.length && !D.pr_requests.length;
    const ent = M().entries.filter(e => e.year === y);
    const m = monthly(ent, y), mi = Number(t.slice(5, 7)) - 1, cur = yOf(t) === y ? m[mi] : m[11], prev = yOf(t) === y ? (mi ? m[mi - 1] : 0) : m[10];
    const dPct = prev ? (cur - prev) / prev * 100 : null;
    const up = upcoming(5), feat = up[0];
    const byCat = {}; ent.forEach(e => { const k = e.src === 'ic' || e.budgetId ? 'التواصل الداخلي' : e.category; byCat[k] = (byCat[k] || 0) + e.amount; });
    const alerts = [];
    const openIss = D.ic_issues.filter(i => i.status !== 'resolved' && (!i.year || Number(i.year) === y));
    if (openIss.length) alerts.push(['bad', `${openIss.length} ملاحظات مطابقة مفتوحة في التواصل الداخلي`, 'ic-dashboard']);
    const over = ic.lines.filter(l => { const u = ic.byL[l.id]; return u && u.spent + u.committed > num(l.amount) && num(l.amount) > 0; });
    if (over.length) alerts.push(['bad', `${over.length} بنود تجاوزت المعتمد: ${over.slice(0, 3).map(l => l.name).join('، ')}`, 'ic-dashboard']);
    if (prPend) alerts.push(['warn', `${prPend} طلبات شراء تواصل بانتظار الاعتماد`, 'pr-requests']);
    const noQ = prs.filter(p => !['draft', 'rejected', 'cancelled'].includes(p.status) && prCost(p) > num(st.lvl2) && (p.quotes || []).length < num(st.minQuotes));
    if (noQ.length) alerts.push(['warn', `${noQ.length} طلبات شراء فوق ${fmt(st.lvl2)} ريال بعروض أسعار أقل من ${st.minQuotes}`, 'pr-requests']);
    const bdWeek = annivs(yOf(t)).filter(a => a.kind === 'birthday' && a.date >= t && daysBetween(t, a.date) <= 7);
    if (bdWeek.length) alerts.push(['info', `${bdWeek.length} أعياد ميلاد خلال 7 أيام: ${bdWeek.map(a => firstName(a.emp.name)).join('، ')}`, 'ic-entitlements']);
    const X = DASH(), offPR = new Set(X ? X.D.prs.map(p => p.eventId).filter(Boolean) : []);
    const noReq = D.ic_events.filter(e => e.status === 'planned' && e.date >= t && daysBetween(t, e.date) <= 14 && !offPR.has(e.id) && !D.pr_requests.some(p => p.eventId === e.id) && !D.ic_requests.some(r => r.eventId === e.id));
    if (noReq.length) alerts.push(['warn', `${noReq.length} فعالية خلال أسبوعين بدون طلب شراء: ${noReq.slice(0, 3).map(e => e.name).join('، ')}`, 'ic-events']);
    if (X && X.ready()) alerts.unshift(...X.alerts());
    if (window.BEN) try { alerts.unshift(...window.BEN.alerts()); } catch (e) {}   // مزايا الموظفين
    return heroHtml(feat) + head(`ملخص ${y}`, 'التواصل الداخلي والمشتريات والعهدة في مكان واحد. كل تكلفة تُحتسب مرة واحدة.',
      `<button class="btn" data-act="rep">${ico('file')}تقرير الشهر</button><button class="btn" data-act="newPR">${ico('cart')}طلب شراء تواصل</button><button class="btn pri" data-act="newIC">${ico('plus')}طلب صرف</button>`) +
      (empty ? `<div class="banner info">${ico('upload')}<span>بيانات التواصل الداخلي لم تُنقل بعد. انقليها من <a href="#sys-backup">النسخ الاحتياطي</a> بملف النسخة من النظام السابق.</span></div>` : '') +
      (alerts.length ? `<section class="card" style="margin-bottom:16px"><div class="card-h"><h3><span class="ico">${ico('bell')}</span>تنبيهات<small>${alerts.length} تحتاج متابعة</small></h3></div><div class="pad" style="padding-bottom:4px">${alerts.map(([t2, x, h]) => `<a class="banner ${t2}" href="#${h}" style="text-decoration:none">${ico(t2 === 'info' ? 'gift' : 'alert')}<span>${esc(x)}</span></a>`).join('')}</div></section>` : '') +
      `<div class="grid g4">
        ${stat({ icon: 'wallet', val: avail == null ? '—' : fmt(avail), unit: avail == null ? '' : 'ريال', lbl: 'المتاح في ميزانية التواصل', delta: ap ? `من ${fmt(ap.amount)} · ${esc(ap.label || '')}` : 'لا توجد ميزانية معتمدة لهذه السنة', tone: avail != null && avail < 0 ? 'bad' : '', href: 'ic-dashboard' })}
        ${stat({ icon: 'mega', val: fmt(icSpent), unit: 'ريال', lbl: `مصروف التواصل الداخلي ${y}`, delta: icApproved ? `${pct(inAppr, icApproved).toFixed(1)}% من الميزانية المعتمدة` : 'شامل الالتزامات', href: 'ic-spend' })}
        ${stat({ icon: 'cart', val: fmt(prs.length, 0), lbl: 'طلبات شراء التواصل', delta: prPend ? `${prPend} بانتظار الاعتماد` : 'لا توجد طلبات معلقة', tone: prPend ? 'bad' : '', href: 'pr-requests' })}
        ${stat({ icon: 'users', val: fmt(emps.length, 0), lbl: 'الموظفون النشطون', delta: `${soon} مناسبات خلال 30 يومًا`, href: 'ic-employees' })}
      </div>
      <div class="grid g12 mt">
        <section class="card"><div class="card-h"><h3><span class="ico">${ico('cal')}</span><span>المناسبات القادمة<small>${upcoming(200).filter(i => yOf(i.date) === yOf(t)).length} حتى نهاية السنة</small></span></h3></div>
          ${feat ? featureCard(feat) : '<div class="empty">لا توجد مناسبات قادمة</div>'}
          ${up.length > 1 ? `<div style="padding:4px 18px 0" class="hint">التالي</div>${upList(up.slice(1))}` : ''}
          <div style="text-align:center;padding:10px;border-top:1px solid var(--line)"><a href="#ic-calendar" style="text-decoration:none;font-weight:600">عرض الكل ‹</a></div></section>
        <section class="card"><div class="card-h"><h3>إنفاق التواصل الداخلي</h3>
          <div class="seg"><button class="${S.homeTab === 'chart' ? 'on' : ''}" data-act="tab" data-id="chart">الرسم البياني</button><button class="${S.homeTab === 'detail' ? 'on' : ''}" data-act="tab" data-id="detail">التفصيل</button></div></div>
          <div class="pad">${S.homeTab === 'chart' ? `<div class="hint">الإنفاق الشهري — ${yOf(t) === y ? MONTHS[mi] : MONTHS[11]}</div><div class="bigv">${fmt(cur)} <small style="font-size:15px;color:var(--muted)">ريال</small></div>
            ${dPct == null ? '' : `<div class="delta ${dPct > 0 ? 'bad' : 'good'}" style="font-size:13px">${dPct > 0 ? '+' : ''}${dPct.toFixed(0)}% مقارنة بالشهر الماضي</div>`}
            <div class="fig" id="homeChart" style="min-height:240px;margin-top:8px"></div>` : hbars(Object.entries(byCat).sort((a, b) => b[1] - a[1]))}</div></section>
      </div>
      <h2 class="sect">المشتريات والعهدة والميزانية</h2>${dashBody('home')}`;
  },
  mount(root) {
    const el = $('#homeChart', root);
    if (el) lineChart(el, [{ v: monthly(M().entries.filter(e => e.year === S.year), S.year), c: '#5B7BE8' }]);
    onAct(root, {
      tab: id => { S.homeTab = id; render(); }, rep: () => reportDlg(),
      newPR: () => prForm({}), newIC: () => icReqForm({}),
      qaPR: id => prForm({ eventId: id, category: 'فعاليات ومناسبات' }), qaIC: id => icReqForm({ eventId: id }), qaEv: id => evDetail(id)
    });
    const X = DASH(); if (X && X.ready()) { X.bind(); kicons(root, 'home'); }
  }
};
function heroScene() {
  const conf = ['#F5C36B', '#FF9E7A', '#8FE3C0', '#B9A8FF', '#FFFFFF', '#F2A35E'];
  let c = '';
  for (let i = 0; i < 26; i++) { const x = 30 + (i * 37) % 640, w = 6 + (i % 3) * 3, dur = 5 + (i % 5) * 1.3, del = -(i * .73) % 7;
    c += `<rect class="cf" x="${x}" y="0" width="${w}" height="${w * 1.6}" rx="1.5" fill="${conf[i % conf.length]}" opacity=".85" style="animation-duration:${dur}s;animation-delay:${del}s"/>`; }
  let st = '';
  [[90, 40], [210, 160], [380, 30], [520, 150], [620, 60], [300, 110], [470, 85]].forEach(([x, y], i) => { st += `<path class="tw" style="animation-delay:${i * .37}s" d="M${x} ${y - 9}l2.6 6.4 6.4 2.6-6.4 2.6L${x} ${y + 9}l-2.6-6.4-6.4-2.6 6.4-2.6z" fill="#FFE7A8"/>`; });
  const d = new Date();
  return `<svg class="scene" viewBox="0 0 1200 220" preserveAspectRatio="xMinYMid slice" aria-hidden="true" style="direction:ltr">
    <g class="df"><circle cx="120" cy="190" r="90" fill="#fff" opacity=".06"/><circle cx="560" cy="-10" r="120" fill="#fff" opacity=".05"/></g>
    <g class="df" style="animation-delay:-4s"><circle cx="760" cy="200" r="70" fill="#F5C36B" opacity=".08"/></g>
    <path class="dr" d="M40 180 C110 150 140 170 190 140 S280 90 330 120 S430 60 480 80 S580 40 650 30" fill="none" stroke="#F5C36B" stroke-width="4" stroke-linecap="round" opacity=".9"/>
    ${c}${st}
    <g class="rk" style="animation-delay:-1s"><g transform="translate(300 52)"><rect width="104" height="112" rx="16" fill="#fff"/><rect width="104" height="34" rx="16" fill="#C2600F"/><rect y="20" width="104" height="14" fill="#C2600F"/>
      <text x="52" y="24" text-anchor="middle" font-size="15" font-weight="700" fill="#fff">${esc(MONTHS[d.getMonth()])}</text><text x="52" y="88" text-anchor="middle" font-size="46" font-weight="700" fill="#2B1D63">${d.getDate()}</text></g></g>
    <g class="fl"><g transform="translate(470 92)"><rect x="0" y="26" width="92" height="70" rx="10" fill="#F2A35E"/><rect x="-6" y="12" width="104" height="22" rx="8" fill="#FFB877"/><rect x="40" y="12" width="12" height="84" fill="#6A55B5"/>
      <path d="M46 12c-14-22-40-12-26 0zM46 12c14-22 40-12 26 0z" fill="none" stroke="#6A55B5" stroke-width="6" stroke-linecap="round"/></g></g>
    <g class="fl" style="animation-delay:-2.2s"><g transform="translate(150 70)"><circle r="34" cx="34" cy="34" fill="#8FE3C0"/><path d="M20 36l10 10 20-22" fill="none" stroke="#1B6E45" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g></g>
  </svg>`;
}
function heroHtml(feat) {
  return `<section class="hero">${heroScene()}
    <div class="txt"><h2>مرحبًا بكِ</h2><p>لوحة القسم — قيمة المالية · التواصل الداخلي والمشتريات والعهدة في مكان واحد.</p>
    <span class="when">${esc(DOW[new Date().getDay()])}، ${esc(dateAr(today()))}${feat ? ` · القادم: ${esc(feat.title)}` : ''}</span></div></section>`;
}
function featureCard(i) {
  const d = daysBetween(today(), i.date), k = i.kind === 'emp' ? 'co' : i.kind;
  const ev = i.src === 'event' ? i.ref : null;
  return `<div class="feature"><div class="dbox ${k}"><span>${MONTHS[Number(i.date.slice(5, 7)) - 1]}</span><b class="num">${Number(i.date.slice(8))}</b></div>
    <div style="flex:1"><div style="display:flex;gap:6px;justify-content:space-between;flex-wrap:wrap"><h4>${esc(i.title)}</h4><span><span class="chip ${k}">${esc(kindLabel(i))}</span> <span class="chip warn">${d === 0 ? 'اليوم' : `خلال ${d} يوم`}</span></span></div>
    <div class="meta">${esc(DOW[new Date(i.date + 'T00:00:00').getDay()])}، ${esc(dateAr(i.date))}${ev && ev.hijri ? ' · ' + esc(ev.hijri) : ''}</div>
    ${ev ? `<div class="qa">اطلب لهذا: <button class="btn sm" data-act="qaPR" data-id="${esc(ev.id)}">${ico('cart')}طلب شراء</button><button class="btn sm" data-act="qaIC" data-id="${esc(ev.id)}">${ico('wallet')}طلب صرف</button><button class="btn sm" data-act="qaEv" data-id="${esc(ev.id)}">${ico('gift')}الفعالية</button></div>` : ''}</div></div>`;
}
const kindLabel = i => i.kind === 'nat' ? 'وطنية ودينية' : i.kind === 'co' ? 'خاصة بالشركة' : i.kind === 'emp' ? 'مناسبة موظف' : 'مناسبة';
function upList(items, withDays = true) {
  const t = today();
  return `<ul class="uplist">${items.map(i => { const d = daysBetween(t, i.date); const k = i.kind === 'emp' ? 'co' : i.kind;
    return `<li><span class="mini">${MONTHS[Number(i.date.slice(5, 7)) - 1]}<b class="num">${Number(i.date.slice(8))}</b></span><span class="bl ${k}"></span>
      <span style="flex:1"><span class="t">${esc(i.title)}</span><div class="s"><span class="chip ${k}">${esc(kindLabel(i))}</span> ${withDays ? (d >= 0 ? `خلال ${d} يوم` : `قبل ${-d} يوم`) : ''}</div></span></li>`; }).join('')}</ul>`;
}

/* =====================================================================
   التواصل الداخلي — النماذج
   ===================================================================== */
const LOGO = new URL('logo.png', location.href).href;
const yBudgetOpts = (y, blank = true) => [...(blank ? [['', '— بدون —']] : []), ...D.ic_budgets.filter(b => !y || Number(b.year) === y).map(b => [b.id, `${b.label || 'ميزانية'} (${B_ST[b.status] || b.status})`])];
const lineOpts = bid => [['', '— بدون بند —'], ...D.ic_lines.filter(l => l.budgetId === bid).sort((a, b) => (a.order ?? 99) - (b.order ?? 99)).map(l => [l.id, l.name])];
const eventOpts = y => [['', '— بدون فعالية —'], ...D.ic_events.filter(e => !y || yOf(e.date) === y || !e.date).sort((a, b) => String(a.date).localeCompare(String(b.date))).map(e => [e.id, `${e.date || ''} · ${e.name}`])];
const prOpts = y => [['', '— غير مرتبط —'], ...D.pr_requests.filter(p => !y || yOf(p.date) === y).map(p => [p.id, `${p.number ? p.number + ' · ' : ''}${p.title} (${fmt(prCost(p))})`])];
const lineName = id => (D.ic_lines.find(l => l.id === id) || {}).name || '';
const evName = id => (D.ic_events.find(e => e.id === id) || {}).name || '';
const budName = id => (D.ic_budgets.find(b => b.id === id) || {}).label || '';

function icReqForm(rec) {
  const isNew = !rec.id, ap = currentApproved(S.year) || D.ic_budgets.find(b => Number(b.year) === S.year);
  const v = isNew ? { id: newId('r'), budgetId: ap ? ap.id : '', lineId: '', date: yOf(today()) === S.year ? today() : `${S.year}-01-01`, title: '', beneficiary: '', amount: '', vendor: '', status: 'approved', eventId: '', procId: '', number: '', invoiceNo: '', paidDate: '', note: '', ...rec } : rec;
  if (isNew && v.eventId && !v.title) v.title = evName(v.eventId);
  openForm({
    title: isNew ? 'طلب صرف جديد' : 'طلب صرف', value: v, readonly: !can('ic'),
    note: 'إذا ارتبط الطلب بطلب شراء، تُحتسب تكلفته مرة واحدة من هنا ولا تُكرر في المشتريات.',
    fields: [
      { k: 'title', l: 'البيان', req: 1, full: 1 },
      { k: 'budgetId', l: 'الميزانية', t: 'select', o: () => yBudgetOpts(0), req: 1 },
      { k: 'lineId', l: 'البند', t: 'select', o: x => lineOpts(x.budgetId) },
      { k: 'date', l: 'التاريخ', t: 'date' },
      { k: 'amount', l: 'المبلغ (ريال)', t: 'number', req: 1 },
      { k: 'status', l: 'الحالة', t: 'select', o: Object.entries(IC_ST) },
      { k: 'beneficiary', l: 'المستفيد' },
      { k: 'vendor', l: 'المورد', t: 'list', o: () => D.vendors.map(x => x.name) },
      { k: 'eventId', l: 'الفعالية المرتبطة', t: 'select', o: () => eventOpts(0) },
      { k: 'procId', l: 'طلب الشراء المرتبط', t: 'select', o: () => prOpts(0), hint: x => x.procId ? 'يُحتسب مرة واحدة: طلب الشراء المرتبط لن يُضاف مرة أخرى للإنفاق.' : '' },
      { k: 'poId', l: 'أمر الشراء الرسمي المرتبط', t: 'select', o: () => [['', '— غير مرتبط —'], ...(DASH() ? DASH().D.pos.filter(o => o.cat === 'التواصل الداخلي' && o.status !== 'cancelled').map(o => [o.id, `${o.no} · ${o.vendorName || ''} (${fmt(o.total)})`]) : [])], hint: x => x.poId ? 'أمر الشراء المرتبط لن يُحتسب مرة ثانية.' : 'أوامر الشراء المصنفة «التواصل الداخلي» تُحتسب تلقائيًا؛ اربطيها هنا فقط إذا سجلتِ نفس المبلغ في هذا الطلب.' },
      { k: 'number', l: 'رقم الطلب' }, { k: 'invoiceNo', l: 'رقم الفاتورة' }, { k: 'paidDate', l: 'تاريخ السداد', t: 'date' },
      { k: 'note', l: 'ملاحظات', t: 'textarea', full: 1 }],
    onChange: (x, k) => { if (k === 'procId' && x.procId) { const p = D.pr_requests.find(q => q.id === x.procId); if (p) return { amount: x.amount || prCost(p), title: x.title || p.title, vendor: x.vendor || p.vendor || '', eventId: x.eventId || p.eventId || '' }; } },
    onSave: x => save('ic_requests', { ...x, amount: num(x.amount) }, x.title),
    onDelete: isNew ? null : x => remove('ic_requests', x, x.title).then(closeModal)
  });
}
function evForm(rec) {
  const isNew = !rec.id;
  const v = isNew ? { id: newId('e'), name: '', date: '', type: 'يوم عالمي', priority: 'متوسطة', status: 'planned', estCost: '', planBudget: '', idea: '', execution: '', vendor: '', note: '', hijri: '', nameEn: '', budgetId: '', lineId: '', ...rec } : rec;
  openForm({
    title: isNew ? 'فعالية جديدة' : 'تعديل الفعالية', value: v, readonly: !can('ic'),
    fields: [{ k: 'name', l: 'اسم الفعالية', req: 1 }, { k: 'nameEn', l: 'الاسم بالإنجليزية' }, { k: 'date', l: 'التاريخ', t: 'date', req: 1 }, { k: 'hijri', l: 'التاريخ الهجري' },
      { k: 'type', l: 'النوع', t: 'select', o: [...new Set([...EV_TYPES, v.type].filter(Boolean))].map(t => [t, t]) }, { k: 'priority', l: 'الأولوية', t: 'select', o: PRIOS.map(p => [p, p]) },
      { k: 'status', l: 'الحالة', t: 'select', o: Object.entries(EV_ST) }, { k: 'vendor', l: 'المورد', t: 'list', o: () => D.vendors.map(x => x.name) },
      { k: 'estCost', l: 'التكلفة التقديرية', t: 'number' }, { k: 'planBudget', l: 'الميزانية المقترحة في الخطة', t: 'number' },
      { k: 'budgetId', l: 'ميزانية التواصل', t: 'select', o: () => yBudgetOpts(0) }, { k: 'lineId', l: 'البند', t: 'select', o: x => lineOpts(x.budgetId) },
      { k: 'idea', l: 'الفكرة', t: 'textarea', full: 1 }, { k: 'execution', l: 'ما تم تنفيذه', t: 'textarea', full: 1 }, { k: 'note', l: 'ملاحظات', t: 'textarea', full: 1 }],
    onSave: x => save('ic_events', { ...x, year: yOf(x.date), estCost: num(x.estCost), planBudget: num(x.planBudget) }, x.name),
    onDelete: isNew ? null : x => remove('ic_events', x, x.name).then(closeModal)
  });
}
function evDetail(id) {
  const e = D.ic_events.find(x => x.id === id); if (!e) return;
  const ent = eventCost(id), sum = ent.reduce((a, x) => a + x.amount, 0);
  const hist = (e.costItems || []).length ? `<h4 style="margin:16px 0 6px">تفصيل التكاليف المسجّلة من الإكسل</h4>${table([{ h: 'البند', v: c => esc(c.item) }, { h: 'المبلغ', n: 1, v: c => fmt(c.amount) }], e.costItems, { total: ['الإجمالي', fmt(e.costItems.reduce((a, c) => a + num(c.amount), 0))] })}` : '';
  openModal(e.name, `<dl class="kv"><dt>التاريخ</dt><dd>${esc(dateAr(e.date))}${e.hijri ? ' · ' + esc(e.hijri) : ''}</dd><dt>النوع</dt><dd><span class="chip ${evKind(e)}">${esc(e.type || e.dept || '—')}</span> ${stChip(EV_ST, e.status, ['done'])}</dd>
      <dt>الفكرة</dt><dd>${esc(e.idea || '—')}</dd>${e.execution ? `<dt>المنفّذ</dt><dd>${esc(e.execution)}</dd>` : ''}<dt>التقديري</dt><dd class="num">${fmt(e.estCost)} ريال${e.planBudget ? ` · مقترح الخطة ${fmt(e.planBudget)}` : ''}</dd>
      <dt>التكلفة الفعلية</dt><dd><b class="num">${fmt(sum)} ريال</b> <span class="hint">من ${ent.length} طلب — كل طلب محتسب مرة واحدة</span></dd>${e.note ? `<dt>ملاحظات</dt><dd>${esc(e.note)}</dd>` : ''}</dl>
      <h4 style="margin:16px 0 6px">الطلبات المرتبطة</h4>${table([{ h: 'المصدر', v: x => x.src === 'ic' ? '<span class="chip co">طلب صرف</span>' : x.src === 'po' ? '<span class="chip good">أمر شراء رسمي</span>' : '<span class="chip occ">طلب شراء</span>' }, { h: 'البيان', v: x => esc(x.title) }, { h: 'التاريخ', v: x => esc(x.date || '—'), nw: 1 }, { h: 'المبلغ', n: 1, v: x => fmt(x.amount) }], ent, { empty: 'لا توجد طلبات مرتبطة بعد' })}${hist}`,
    `<span class="actions"><a class="btn pri" href="index.html?event=${encodeURIComponent(e.id)}&title=${encodeURIComponent(e.name)}#new">${ico('cart')}طلب شراء رسمي</a><button class="btn" id="dPR">${ico('list')}متابعة عروض الأسعار</button><button class="btn" id="dIC">${ico('wallet')}طلب صرف لها</button></span><span class="actions"><button class="btn" data-close>إغلاق</button><button class="btn pri" id="dEd">تعديل</button></span>`,
    m => { $('#dEd', m).onclick = () => evForm(e);
      $('#dPR', m).onclick = () => prForm({ eventId: id, category: 'فعاليات ومناسبات', title: e.name });
      $('#dIC', m).onclick = () => icReqForm({ eventId: id, title: e.name, budgetId: e.budgetId || undefined, lineId: e.lineId || undefined }); });
}
function empForm(rec) {
  const isNew = !rec.id;
  const v = isNew ? { id: newId('emp'), empNo: '', name: '', dept: '', title: '', email: '', joinDate: '', birthDate: '', status: 'active', note: '', ...rec } : rec;
  openForm({
    title: isNew ? 'موظف جديد' : 'بيانات الموظف', value: v, readonly: !can('ic'),
    fields: [{ k: 'name', l: 'الاسم', req: 1, full: 1 }, { k: 'empNo', l: 'الرقم الوظيفي' }, { k: 'dept', l: 'الإدارة', t: 'list', o: () => [...new Set(D.ic_employees.map(e => e.dept).filter(Boolean))] },
      { k: 'title', l: 'المسمى الوظيفي' }, { k: 'email', l: 'البريد' }, { k: 'joinDate', l: 'تاريخ الانضمام', t: 'date' }, { k: 'birthDate', l: 'تاريخ الميلاد', t: 'date' },
      { k: 'status', l: 'الحالة', t: 'select', o: [['active', 'على رأس العمل'], ['left', 'غادر']] }, { k: 'note', l: 'ملاحظات', t: 'textarea', full: 1 }],
    onSave: x => save('ic_employees', { ...x, birthday: x.birthDate ? x.birthDate.slice(5) : (x.birthday || '') }, x.name),
    onDelete: isNew ? null : x => remove('ic_employees', x, x.name).then(closeModal)
  });
}
function budgetForm(rec) {
  const isNew = !rec.id;
  const v = isNew ? { id: newId('b'), year: S.year, label: `ميزانية التواصل الداخلي ${S.year}`, start: `${S.year}-01-01`, end: `${S.year}-12-31`, status: 'proposed', amount: '', approvedOn: '', source: '', note: '', letterIntro: '', ...rec } : rec;
  openForm({
    title: isNew ? 'ميزانية جديدة' : 'تعديل الميزانية', value: v, readonly: !can('ic'),
    fields: [{ k: 'label', l: 'الاسم', req: 1, full: 1 }, { k: 'year', l: 'السنة', t: 'number', req: 1 }, { k: 'status', l: 'الحالة', t: 'select', o: Object.entries(B_ST) },
      { k: 'start', l: 'بداية الفترة', t: 'date' }, { k: 'end', l: 'نهاية الفترة', t: 'date' }, { k: 'amount', l: 'المبلغ المعتمد/المقترح', t: 'number', hint: 'اتركيه فارغًا ليُحسب من مجموع البنود' }, { k: 'approvedOn', l: 'تاريخ الاعتماد', t: 'date' },
      { k: 'source', l: 'المصدر', full: 1 }, { k: 'note', l: 'ملاحظات', t: 'textarea', full: 1 }, { k: 'letterIntro', l: 'مقدمة خطاب طلب الاعتماد (اختياري)', t: 'textarea', full: 1, rows: 4 }],
    onSave: x => save('ic_budgets', { ...x, year: num(x.year), amount: x.amount === '' ? D.ic_lines.filter(l => l.budgetId === x.id).reduce((a, l) => a + num(l.amount), 0) : num(x.amount) }, x.label),
    onDelete: isNew ? null : async x => { if (D.ic_lines.some(l => l.budgetId === x.id)) { toast('احذفي بنود الميزانية أولًا.', 'bad'); return; } await remove('ic_budgets', x, x.label); closeModal(); }
  });
}
function lineForm(rec) {
  const isNew = !rec.id;
  const v = isNew ? { id: newId('l'), budgetId: rec.budgetId, name: '', qty: '', unit: '', amount: '', order: D.ic_lines.filter(l => l.budgetId === rec.budgetId).length + 1, ...rec } : rec;
  openForm({
    title: isNew ? 'بند جديد' : 'تعديل البند', value: v, readonly: !can('ic'),
    fields: [{ k: 'name', l: 'اسم البند', req: 1, full: 1 }, { k: 'qty', l: 'العدد (نص حر)', hint: 'مثال: 12 جلسة' }, { k: 'unit', l: 'تكلفة الوحدة (نص حر)' },
      { k: 'amount', l: 'المبلغ (ريال)', t: 'number', req: 1 }, { k: 'order', l: 'الترتيب', t: 'number' }, { k: 'budgetId', l: 'الميزانية', t: 'select', o: () => yBudgetOpts(0, false) }],
    onSave: async x => { await save('ic_lines', { ...x, amount: num(x.amount), order: num(x.order) }, x.name); await syncBudget(x.budgetId); },
    onDelete: isNew ? null : async x => { await remove('ic_lines', x, x.name); closeModal(); }
  });
}
async function syncBudget(bid) {
  const b = D.ic_budgets.find(x => x.id === bid); if (!b || b.status === 'approved') return;
  const sum = D.ic_lines.filter(l => l.budgetId === bid).reduce((a, l) => a + num(l.amount), 0);
  if (Math.abs(sum - num(b.amount)) > .001) { try { await S.db.collection('ic_budgets').doc(bid).update({ amount: sum }); } catch (e) {} }
}
function issueForm(rec) {
  const isNew = !rec.id;
  const v = isNew ? { id: newId('iss'), year: S.year, severity: 'medium', text: '', source: '', status: 'open', ...rec } : rec;
  openForm({ title: isNew ? 'ملاحظة جديدة' : 'ملاحظة', value: v, readonly: !can('ic'),
    fields: [{ k: 'text', l: 'الملاحظة', t: 'textarea', req: 1, full: 1 }, { k: 'severity', l: 'الأهمية', t: 'select', o: [['high', 'عالية'], ['medium', 'متوسطة'], ['low', 'منخفضة']] },
      { k: 'status', l: 'الحالة', t: 'select', o: [['open', 'مفتوحة'], ['resolved', 'تمت المعالجة']] }, { k: 'year', l: 'السنة', t: 'number' }, { k: 'source', l: 'المصدر' }],
    onSave: x => save('ic_issues', { ...x, year: num(x.year) }, x.text.slice(0, 60)), onDelete: isNew ? null : x => remove('ic_issues', x, x.text.slice(0, 60)).then(closeModal) });
}

/* =====================================================================
   التواصل الداخلي — الصفحات
   ===================================================================== */
PAGES['ic-dashboard'] = {
  html() {
    const y = S.year, ic = icYear(y);
    const appr = ic.budgets.filter(b => b.status === 'approved' || b.status === 'closed'), unk = ic.budgets.filter(b => b.status === 'unknown');
    const A = appr.reduce((a, b) => a + num(b.amount), 0), sp = appr.reduce((a, b) => a + ic.byB[b.id].spent, 0), cm = appr.reduce((a, b) => a + ic.byB[b.id].committed, 0);
    const outside = unk.reduce((a, b) => a + ic.byB[b.id].spent + ic.byB[b.id].committed, 0);
    const prop = ic.budgets.filter(b => b.status === 'proposed');
    const iss = D.ic_issues.filter(i => !i.year || Number(i.year) === y).sort((a, b) => (a.status === 'resolved') - (b.status === 'resolved'));
    const sevC = { high: 'bad', medium: 'warn', low: 'mut' }, sevL = { high: 'عالية', medium: 'متوسطة', low: 'منخفضة' };
    return head(`لوحة قيادة التواصل الداخلي ${y}`, 'الميزانيات والاستهلاك حسب البند، شاملًا طلبات الشراء المحمّلة على ميزانية التواصل.', addBtn('ic', 'newReq', 'طلب صرف')) +
      `<div class="grid g4">${stat({ icon: 'wallet', val: fmt(A), unit: 'ريال', lbl: 'الميزانيات المعتمدة', delta: appr.length ? appr.map(b => esc(b.label)).join('، ') : 'لا توجد ميزانية معتمدة' })}
        ${stat({ icon: 'coin', val: fmt(sp + cm), unit: 'ريال', lbl: 'المستخدم من المعتمد', delta: `مسدد ${fmt(sp)} · التزامات ${fmt(cm)}${A ? ` · ${pct(sp + cm, A).toFixed(1)}%` : ''}` })}
        ${stat({ icon: 'chart', val: fmt(A - sp - cm), unit: 'ريال', lbl: 'المتاح من المعتمد', tone: A - sp - cm < 0 ? 'bad' : '', delta: A - sp - cm < 0 ? 'تجاوز للميزانية' : '' })}
        ${outside ? stat({ icon: 'alert', val: fmt(outside), unit: 'ريال', lbl: 'صرف بدون ميزانية معتمدة', tone: 'bad', delta: unk.map(b => esc(b.label)).join('، ') })
          : stat({ icon: 'doc', val: fmt(prop.reduce((a, b) => a + num(b.amount), 0)), unit: 'ريال', lbl: 'مقترح غير معتمد', delta: prop.length ? prop.map(b => esc(b.label)).join('، ') : 'لا يوجد' })}</div>
      ${ic.budgets.map(b => { const u = ic.byB[b.id], ls = ic.lines.filter(l => l.budgetId === b.id); const used = u.spent + u.committed;
        return `<section class="card mt"><div class="card-h"><h3>${esc(b.label)} ${stChip(B_ST, b.status, ['approved'], ['closed'])}<small>${esc(dateAr(b.start))} – ${esc(dateAr(b.end))}${b.approvedOn ? ' · اعتماد ' + esc(dateAr(b.approvedOn)) : ''}</small></h3>
          <div style="min-width:220px">${pbar(used, num(b.amount))}<div class="hint num">${fmt(used)} من ${fmt(b.amount)} ريال</div></div></div>
          ${table([{ h: 'البند', v: l => `<b>${esc(l.name)}</b><div class="hint">${esc([l.qty, l.unit].filter(Boolean).join(' × '))}</div>` }, { h: 'المعتمد', n: 1, v: l => fmt(l.amount) },
            { h: 'مسدد', n: 1, v: l => fmt(ic.byL[l.id].spent) }, { h: 'التزامات', n: 1, v: l => fmt(ic.byL[l.id].committed) },
            { h: 'المتبقي', n: 1, v: l => { const r = num(l.amount) - ic.byL[l.id].spent - ic.byL[l.id].committed; return `<span style="color:${r < 0 ? 'var(--bad)' : 'inherit'}">${fmt(r)}</span>`; } },
            { h: 'الاستهلاك', v: l => pbar(ic.byL[l.id].spent + ic.byL[l.id].committed, num(l.amount)) }], ls,
            { empty: 'لا توجد بنود لهذه الميزانية', total: ['الإجمالي', fmt(ls.reduce((a, l) => a + num(l.amount), 0)), fmt(u.spent), fmt(u.committed), fmt(num(b.amount) - used), ''] })}
          ${(() => { const un = ic.ent.filter(e => e.budgetId === b.id && !ic.byL[e.lineId]); return un.length ? `<div class="pad hint">صرف غير مربوط ببند: <b class="num">${fmt(un.reduce((a, e) => a + e.amount, 0))} ريال</b> (${un.map(e => esc(e.title)).slice(0, 4).join('، ')})</div>` : ''; })()}</section>`; }).join('') || `<div class="card mt empty">لا توجد ميزانيات لسنة ${y}. <a href="#ic-setup">أضيفي ميزانية</a></div>`}
      <div class="grid g21 mt"><section class="card"><div class="card-h"><h3>الإنفاق الشهري ${y}</h3></div><div class="pad"><div class="fig" id="icChart"></div></div></section>
        <section class="card"><div class="card-h"><h3>ملاحظات المطابقة</h3><button class="btn sm" data-act="newIss">${ico('plus')}ملاحظة</button></div>
          <div class="pad" style="display:flex;flex-direction:column;gap:8px;max-height:420px;overflow:auto">${iss.length ? iss.map(i => `<div class="card" style="padding:10px 12px;box-shadow:none;${i.status === 'resolved' ? 'opacity:.6' : ''}">
            <div style="display:flex;gap:6px;justify-content:space-between"><span class="chip ${sevC[i.severity] || 'mut'}">${sevL[i.severity] || '—'}</span><button class="btn sm" data-act="togIss" data-id="${esc(i.id)}">${i.status === 'resolved' ? 'إعادة فتح' : 'تمت المعالجة'}</button></div>
            <div style="margin-top:6px;font-size:14px">${esc(i.text)}</div><div class="hint">${esc(i.source || '')}</div></div>`).join('') : '<div class="empty">لا توجد ملاحظات</div>'}</div></section></div>`;
  },
  mount(root) {
    const ic = icYear(S.year), el = $('#icChart', root);
    if (el) lineChart(el, [{ v: monthly(ic.ent, S.year), c: '#6A55B5' }]);
    onAct(root, { newReq: () => icReqForm({}), newIss: () => issueForm({}), togIss: id => { const i = D.ic_issues.find(x => x.id === id); if (i) save('ic_issues', { ...i, status: i.status === 'resolved' ? 'open' : 'resolved' }, i.text.slice(0, 60)); } });
  }
};

PAGES['ic-spend'] = {
  html() {
    const y = S.year, ic = icYear(y), pg = 'ic-spend', q = F(pg, 'q'), st = F(pg, 'st'), ln = F(pg, 'ln');
    const bIds = new Set(ic.budgets.map(b => b.id));
    const rows = D.ic_requests.filter(r => bIds.has(r.budgetId) && (!st || r.status === st) && (!ln || r.lineId === ln) && match(q, r.title, r.beneficiary, r.vendor, r.number, r.invoiceNo))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const linkedPR = D.pr_requests.filter(p => bIds.has(p.icBudgetId) && PR_COUNT.has(p.status) && !M().refBy[p.id]);
    const tot = rows.filter(r => IC_COUNT.has(r.status)).reduce((a, r) => a + num(r.amount), 0);
    return head(`طلبات الصرف والفواتير ${y}`, `${rows.length} طلب · المحتسب ${fmt(tot)} ريال`, addBtn('ic', 'new', 'طلب صرف')) +
      `<div class="filters">${search(pg, 'بحث بالبيان أو المستفيد أو رقم الفاتورة')}${sel(pg, 'st', Object.entries(IC_ST), 'كل الحالات')}${sel(pg, 'ln', ic.lines.map(l => [l.id, l.name + (ic.budgets.length > 1 ? ' — ' + budName(l.budgetId) : '')]), 'كل البنود')}</div>
      <section class="card">${table([{ h: 'التاريخ', v: r => esc(r.date || '—'), nw: 1 }, { h: 'البيان', v: r => `<b>${esc(r.title)}</b>${r.beneficiary ? `<div class="hint">${esc(r.beneficiary)}</div>` : ''}` },
        { h: 'البند', v: r => esc(lineName(r.lineId) || '— غير مربوط') }, { h: 'الفعالية', v: r => r.eventId ? `<span class="chip occ">${esc(evName(r.eventId))}</span>` : '' },
        { h: 'المبلغ', n: 1, v: r => fmt(r.amount) }, { h: 'الحالة', v: r => stChip(IC_ST, r.status) }, { h: 'الفاتورة', v: r => esc(r.invoiceNo || (r.paidDate ? 'سُدد ' + r.paidDate : '')) },
        { h: 'ربط', v: r => r.procId ? `<span class="chip co" title="محتسب مرة واحدة">${ico('link')} طلب شراء</span>` : '' }], rows, { empty: 'لا توجد طلبات صرف', click: r => r.id })}</section>
      ${(() => { const po = ic.ent.filter(e => e.src === 'po'); return po.length ? `<section class="card mt"><div class="card-h"><h3>أوامر شراء رسمية محتسبة على التواصل<small>من مكتب المشتريات، مصنفة «التواصل الداخلي» — تُحتسب تلقائيًا ومرة واحدة</small></h3></div>${table([{ h: 'التاريخ', v: e => esc(e.date), nw: 1 }, { h: 'الأمر', v: e => esc(e.title) }, { h: 'الفعالية', v: e => e.eventId ? `<span class="chip occ">${esc(evName(e.eventId))}</span>` : '' }, { h: 'البند', v: e => esc(lineName(e.lineId) || '— غير مربوط') }, { h: 'المبلغ', n: 1, v: e => fmt(e.amount) }, { h: 'الحالة', v: e => e.paid ? '<span class="chip good">مستلم</span>' : '<span class="chip warn">التزام</span>' }], po, { total: ['الإجمالي', '', '', '', fmt(po.reduce((a, e) => a + e.amount, 0)), ''] })}</section>` : ''; })()}
      ${linkedPR.length ? `<section class="card mt"><div class="card-h"><h3>طلبات شراء محمّلة على ميزانية التواصل<small>تظهر هنا لأنها مرتبطة ببند تواصل، وتُحتسب مرة واحدة</small></h3></div>
        ${table([{ h: 'التاريخ', v: p => esc(p.date), nw: 1 }, { h: 'الطلب', v: p => esc(p.title) }, { h: 'البند', v: p => esc(lineName(p.icLineId) || '—') }, { h: 'المبلغ', n: 1, v: p => fmt(prCost(p)) }, { h: 'الحالة', v: p => stChip(PR_ST, p.status) }], linkedPR, { click: p => 'pr:' + p.id })}</section>` : ''}`;
  },
  mount(root) { bindFilters(root, 'ic-spend'); onAct(root, { new: () => icReqForm({}), open: id => id.startsWith('pr:') ? prDetail(id.slice(3)) : icReqForm(D.ic_requests.find(r => r.id === id)) }); }
};

PAGES['ic-events'] = {
  html() {
    const y = S.year, pg = 'ic-events', q = F(pg, 'q'), st = F(pg, 'st'), ty = F(pg, 'ty');
    const rows = D.ic_events.filter(e => yOf(e.date) === y && (!st || e.status === st) && (!ty || (e.type || e.dept) === ty) && match(q, e.name, e.idea, e.nameEn)).sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const types = [...new Set(D.ic_events.map(e => e.type || e.dept).filter(Boolean))];
    const costs = rows.map(e => eventCost(e.id).reduce((a, x) => a + x.amount, 0) || num(e.costSpent));
    return head(`الفعاليات ${y}`, `${rows.length} فعالية · ${rows.filter(e => e.status === 'done').length} منفذة · التكلفة الفعلية ${fmt(costs.reduce((a, b) => a + b, 0))} ريال`, addBtn('ic', 'new', 'فعالية')) +
      `<div class="filters">${search(pg, 'بحث بالاسم أو الفكرة')}${sel(pg, 'st', Object.entries(EV_ST), 'كل الحالات')}${sel(pg, 'ty', types.map(t => [t, t]), 'كل الأنواع')}</div>
      <section class="card">${table([{ h: 'التاريخ', v: e => `${esc(e.date)}<div class="hint">${esc(e.hijri || '')}</div>`, nw: 1 }, { h: 'الفعالية', v: e => `<b>${esc(e.name)}</b><div class="hint">${esc(e.idea || '')}</div>` },
        { h: 'النوع', v: e => `<span class="chip ${evKind(e)}">${esc(e.type || e.dept || '—')}</span>` }, { h: 'الأولوية', v: e => esc(e.priority || '—') }, { h: 'الحالة', v: e => stChip(EV_ST, e.status, ['done']) },
        { h: 'التقديري', n: 1, v: e => fmt(e.estCost || e.planBudget) }, { h: 'الفعلي', n: 1, v: e => { const c = eventCost(e.id); const s = c.reduce((a, x) => a + x.amount, 0); return s ? `<b>${fmt(s)}</b><div class="hint">${c.length} طلب</div>` : e.costSpent ? `${fmt(e.costSpent)}<div class="hint">مسجّل</div>` : '—'; } }],
        rows, { empty: 'لا توجد فعاليات لهذه السنة', click: e => e.id })}</section>`;
  },
  mount(root) { bindFilters(root, 'ic-events'); onAct(root, { new: () => evForm({}), open: id => evDetail(id) }); }
};

PAGES['ic-calendar'] = {
  html() {
    const y = S.year, t = today();
    if (!S.calMonth || yOf(S.calMonth) !== y) S.calMonth = yOf(t) === y ? t.slice(0, 7) : `${y}-01`;
    const [cy, cm] = S.calMonth.split('-').map(Number);
    const showEmp = F('cal', 'emp', '1') === '1';
    const items = calendarItems(y, { emp: showEmp, allYears: true });
    const first = new Date(cy, cm - 1, 1), start = first.getDay(), dim = new Date(cy, cm, 0).getDate();
    const cells = [];
    for (let i = 0; i < start; i++) cells.push(null);
    for (let d = 1; d <= dim; d++) cells.push(d);
    while (cells.length % 7) cells.push(null);
    const nat = items.filter(i => i.kind === 'nat').length, occ = items.filter(i => i.kind === 'occ').length, co = items.filter(i => i.kind === 'co').length;
    const nextI = upcoming(1)[0];
    const list = S.upTab === 'up' ? upcoming(14) : upcoming(14, true);
    return head('تقويم المناسبات', 'لا تفوّتي أي مناسبة — خطّطي للأعياد الوطنية واحتفالات الشركة ومناسبات الموظفين.', addBtn('ic', 'new', 'إضافة مناسبة للشركة')) +
      `<div class="grid g6" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr))">
        <div class="card pad"><div class="hint">المناسبات الوطنية والدينية</div><div class="bigv">${nat}</div></div>
        <div class="card pad"><div class="hint">مناسبات وأيام عالمية</div><div class="bigv">${occ}</div></div>
        <div class="card pad"><div class="hint">مناسبات الشركة</div><div class="bigv">${co}</div></div>
        <div class="card pad"><div class="hint">المناسبة القادمة</div><div style="font-size:19px;font-weight:700;margin-top:6px">${nextI ? esc(dateAr(nextI.date)) : '—'}</div><div class="hint">${nextI ? esc(nextI.title) : ''}</div></div></div>
      <div class="grid g21 mt">
        <section class="card"><div class="cal-h"><div style="display:flex;align-items:center;gap:8px"><button class="btn sm" data-act="prev" aria-label="الشهر السابق">›</button><b>${MONTHS[cm - 1]} ${cy}</b><button class="btn sm" data-act="next" aria-label="الشهر التالي">‹</button></div>
          <div class="legend"><span><i style="background:var(--nat)"></i>وطنية ودينية</span><span><i style="background:var(--occ)"></i>مناسبة</span><span><i style="background:var(--co)"></i>خاصة بالشركة</span>
          <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-act="tEmp" ${showEmp ? 'checked' : ''}>مناسبات الموظفين</label></div></div>
          <div class="cal">${DOW.map(d => `<div class="dow">${d}</div>`).join('')}${cells.map(d => {
            if (!d) return '<div class="day out"></div>';
            const ds = `${cy}-${String(cm).padStart(2, '0')}-${String(d).padStart(2, '0')}`, its = items.filter(i => i.date === ds);
            return `<div class="day ${ds === t ? 'today' : ''}"><div class="dn"><button class="add" data-act="addOn" data-id="${ds}" aria-label="إضافة مناسبة ${d}">+</button><em class="num">${d}</em></div>
              ${its.slice(0, 3).map(i => `<button class="ev ${i.kind}" data-act="openI" data-id="${esc(i.src === 'event' ? i.ref.id : 'emp:' + i.ref.emp.id)}" title="${esc(i.title)}">${esc(i.title)}</button>`).join('')}${its.length > 3 ? `<span class="ev more">+${its.length - 3}</span>` : ''}</div>`; }).join('')}</div></section>
        <section class="card"><div class="tabs"><button class="${S.upTab === 'up' ? 'on' : ''}" data-act="upT" data-id="up">المناسبات القادمة</button><button class="${S.upTab === 'past' ? 'on' : ''}" data-act="upT" data-id="past">المناسبات السابقة</button></div>
          ${list.length && S.upTab === 'up' ? featureCard(list[0]) + upList(list.slice(1)) : upList(list)}</section></div>`;
  },
  mount(root) {
    const mv = n => { const [a, b] = S.calMonth.split('-').map(Number); const d = new Date(a, b - 1 + n, 1); if (d.getFullYear() !== S.year) { S.year = d.getFullYear(); lsSet('vc-hr-year', S.year); } S.calMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; render(); };
    onAct(root, {
      prev: () => mv(-1), next: () => mv(1),
      new: () => evForm({ type: 'مناسبة مؤسسية' }), addOn: id => evForm({ date: id, type: 'مناسبة مؤسسية' }), upT: id => { S.upTab = id; render(); },
      openI: id => id.startsWith('emp:') ? empForm(D.ic_employees.find(e => e.id === id.slice(4))) : evDetail(id),
      tEmp: (_, b) => { setF('cal', 'emp', b.checked ? '1' : '0'); render(); },
      qaPR: id => prForm({ eventId: id, category: 'فعاليات ومناسبات' }), qaIC: id => icReqForm({ eventId: id }), qaEv: id => evDetail(id)
    });
  }
};

PAGES['ic-employees'] = {
  html() {
    const pg = 'ic-employees', q = F(pg, 'q'), dp = F(pg, 'dp'), st = F(pg, 'st', 'active'), t = today();
    const rows = D.ic_employees.filter(e => (!dp || e.dept === dp) && (!st || (e.status || 'active') === st) && match(q, e.name, e.empNo, e.dept, e.title)).sort((a, b) => num(a.empNo) - num(b.empNo));
    const depts = [...new Set(D.ic_employees.map(e => e.dept).filter(Boolean))].sort();
    const nextBd = e => { const bd = e.birthDate ? e.birthDate.slice(5) : e.birthday; if (!bd) return ''; let d = `${yOf(t)}-${bd}`; if (d < t) d = `${yOf(t) + 1}-${bd}`; return daysBetween(t, d); };
    return head('الموظفون', `${rows.length} موظف · الميلاد والانضمام ومناسبات الخدمة`, `<button class="btn" data-act="msg">${ico('mail')}رسالة</button>${addBtn('ic', 'new', 'موظف')}`) +
      `<div class="filters">${search(pg, 'بحث بالاسم أو الرقم')}${sel(pg, 'dp', depts.map(d => [d, d]), 'كل الإدارات')}${sel(pg, 'st', [['active', 'على رأس العمل'], ['left', 'غادر']], 'كل الحالات')}</div>
      <section class="card">${table([{ h: '#', v: e => esc(e.empNo ?? ''), n: 1 }, { h: 'الاسم', v: e => `<b>${esc(e.name)}</b>${e.needsReview ? ' <span class="chip warn">للمراجعة</span>' : ''}<div class="hint">${esc(e.title || '')}</div>` },
        { h: 'الإدارة', v: e => esc(e.dept || '—') }, { h: 'الانضمام', v: e => e.joinDate ? `${esc(e.joinDate)}<div class="hint">${Math.max(0, Math.floor(daysBetween(e.joinDate, t) / 365.25))} سنة خدمة</div>` : '—', nw: 1 },
        { h: 'الميلاد', v: e => { const n = nextBd(e); return (e.birthDate || e.birthday) ? `${esc(e.birthDate || e.birthday)}${n !== '' ? `<div class="hint">${n === 0 ? 'اليوم' : `بعد ${n} يوم`}</div>` : ''}` : '<span class="chip warn">غير متوفر</span>'; }, nw: 1 },
        { h: 'الحالة', v: e => e.status === 'left' ? '<span class="chip mut">غادر</span>' : '<span class="chip good">على رأس العمل</span>' },
        { h: '', v: e => `<button class="btn sm" data-act="msgE" data-id="${esc(e.id)}">${ico('mail')}رسالة</button>` }], rows, { empty: 'لا يوجد موظفون', click: e => e.id })}</section>`;
  },
  mount(root) { bindFilters(root, 'ic-employees'); onAct(root, { new: () => empForm({}), msg: () => composer({}), msgE: id => composer({ empId: id }), open: id => empForm(D.ic_employees.find(e => e.id === id)) }); }
};

const ENT_K = { birthday: 'أعياد الميلاد', y1: 'مكافأة الاستقرار (سنة)', y5: 'تكريم 5 سنوات', y10: 'تكريم 10 سنوات' };
const ENT_LINE = { birthday: /ميلاد/, y1: /استقرار|سنة/, y5: /5 سنوات/, y10: /10 سنوات/ };
function entPaid(a, y) {
  const n = String(a.emp.name || '').trim(), re = ENT_LINE[a.kind];
  return D.ic_requests.some(r => IC_COUNT.has(r.status) && yOf(r.date || `${y}`) === y && String(r.beneficiary || '').trim() === n && re.test(lineName(r.lineId) + ' ' + r.title));
}
PAGES['ic-entitlements'] = {
  html() {
    const y = S.year, pg = 'ic-ent', k = F(pg, 'k', 'birthday');
    const all = annivs(y).filter(a => ENT_K[a.kind]);
    const rows = all.filter(a => a.kind === k).sort((a, b) => a.date.localeCompare(b.date));
    const sums = Object.keys(ENT_K).map(kk => { const r = all.filter(a => a.kind === kk); return [kk, r.length, r.reduce((s, a) => s + a.amount, 0)]; });
    return head(`الاستحقاقات ${y}`, 'محسوبة تلقائيًا من تاريخ الميلاد وتاريخ الانضمام ومبالغ الإعدادات.', `<button class="btn" data-act="xl">${ico('download')}Excel</button>`) +
      `<div class="grid g4">${sums.map(([kk, n, s]) => `<button class="card stat" style="text-align:start;cursor:pointer;${kk === k ? 'outline:2px solid var(--brand)' : ''}" data-act="k" data-id="${kk}"><div class="row1"><span class="ico">${ico(kk === 'birthday' ? 'gift' : 'coin')}</span></div><div class="val">${n}<small>مستحق</small></div><div class="lbl">${ENT_K[kk]}</div><div class="delta num">${fmt(s)} ريال</div></button>`).join('')}</div>
      <section class="card mt">${table([{ h: 'التاريخ', v: a => esc(a.date), nw: 1 }, { h: 'الموظف', v: a => `<b>${esc(a.emp.name)}</b>` }, { h: 'الإدارة', v: a => esc(a.emp.dept || '') },
        { h: 'المبلغ', n: 1, v: a => fmt(a.amount) }, { h: 'الصرف', v: a => entPaid(a, y) ? '<span class="chip good">تم الصرف</span>' : (a.date < today() ? '<span class="chip warn">لم يُسجّل صرف</span>' : '<span class="chip mut">قادم</span>') },
        { h: '', v: a => `<button class="btn sm" data-act="msgE" data-id="${esc(a.emp.id)}|${a.kind}|${a.date}">${ico('mail')}رسالة</button>` }], rows, { empty: 'لا يوجد مستحقون', total: ['الإجمالي', `${rows.length} موظف`, '', fmt(rows.reduce((s, a) => s + a.amount, 0)), '', ''] })}</section>`;
  },
  mount(root) {
    onAct(root, { k: id => { setF('ic-ent', 'k', id); render(); },
      msgE: id => { const [e, k, d] = id.split('|'); composer({ empId: e, kind: k, date: d }); },
      xl: () => exportXlsx(`استحقاقات-${S.year}.xlsx`, Object.keys(ENT_K).map(kk => [ENT_K[kk], annivs(S.year).filter(a => a.kind === kk).map(a => ({ 'التاريخ': a.date, 'الموظف': a.emp.name, 'الإدارة': a.emp.dept || '', 'المبلغ': a.amount, 'الصرف': entPaid(a, S.year) ? 'تم' : '' }))])) });
  }
};

PAGES['ic-plan'] = {
  html() {
    const y = S.year, ic = icYear(y), all = annivs(y);
    const elig = l => { for (const [k, re] of Object.entries(ENT_LINE)) if (re.test(l.name)) { const r = all.filter(a => a.kind === k); return { k, n: r.length, exp: r.reduce((s, a) => s + a.amount, 0) }; } return null; };
    return head(`تخطيط الميزانية ${y}`, 'مقارنة مبالغ البنود بعدد المستحقين الفعلي من سجل الموظفين. البنود غير المرتبطة بالموظفين تبقى كما هي.') +
      (ic.budgets.map(b => { const ls = ic.lines.filter(l => l.budgetId === b.id);
        return `<section class="card mt"><div class="card-h"><h3>${esc(b.label)} ${stChip(B_ST, b.status, ['approved'], ['closed'])}</h3><span class="num">${fmt(b.amount)} ريال</span></div>
        ${table([{ h: 'البند', v: l => `<b>${esc(l.name)}</b>` }, { h: 'العدد', v: l => esc(l.qty || '') }, { h: 'الوحدة', v: l => esc(l.unit || '') }, { h: 'المبلغ', n: 1, v: l => fmt(l.amount) },
          { h: 'المستحقون', n: 1, v: l => { const e = elig(l); return e ? `${e.n}` : '—'; } }, { h: 'المتوقع من السجل', n: 1, v: l => { const e = elig(l); return e ? fmt(e.exp) : '—'; } },
          { h: 'الفرق', n: 1, v: l => { const e = elig(l); if (!e) return ''; const d = num(l.amount) - e.exp; return `<span style="color:${Math.abs(d) < 1 ? 'var(--good)' : 'var(--warn)'}">${d > 0 ? '+' : ''}${fmt(d)}</span>`; } },
          { h: '', v: l => { const e = elig(l); return e && Math.abs(num(l.amount) - e.exp) >= 1 ? `<button class="btn sm" data-act="fix" data-id="${esc(l.id)}">مطابقة</button>` : ''; } }], ls, { empty: 'لا توجد بنود', total: ['الإجمالي', '', '', fmt(ls.reduce((s, l) => s + num(l.amount), 0)), '', '', '', ''] })}</section>`; }).join('') || `<div class="card empty">لا توجد ميزانيات لسنة ${y}</div>`);
  },
  mount(root) {
    onAct(root, { fix: async id => {
      const l = D.ic_lines.find(x => x.id === id); const all = annivs(S.year);
      for (const [k, re] of Object.entries(ENT_LINE)) if (re.test(l.name)) { const r = all.filter(a => a.kind === k); const unit = r.length ? r[0].amount : num(l.unit);
        if (await confirmBox(`تحديث «${l.name}» إلى ${r.length} × ${fmt(unit)} = ${fmt(r.length * unit)} ريال؟`, 'تحديث')) { await save('ic_lines', { ...l, qty: String(r.length), unit: String(unit), amount: r.length * unit }, l.name); await syncBudget(l.budgetId); } return; }
    } });
  }
};

function letterData(b) {
  const st = set(), ls = D.ic_lines.filter(l => l.budgetId === b.id).sort((a, c) => (a.order ?? 99) - (c.order ?? 99));
  const total = ls.reduce((s, l) => s + num(l.amount), 0);
  const intro = b.letterIntro || `تحية طيبة وبعد،\n\nنرفع لسعادتكم مقترح ميزانية التواصل الداخلي لعام ${b.year}، والتي تهدف إلى تعزيز انتماء الموظفين وتقديرهم، والاحتفاء بالمناسبات الوطنية والمؤسسية والشخصية وفق تقويم سنوي واضح. ويبلغ إجمالي المبلغ المطلوب ${fmt(total)} ريال، موزعًا على البنود الموضحة أدناه.\n\nآملين التكرم بالاطلاع والاعتماد.`;
  return { st, ls, total, intro };
}
PAGES['ic-request'] = {
  html() {
    const y = S.year, bs = D.ic_budgets.filter(b => Number(b.year) === y);
    const bid = F('ic-request', 'b') || (bs.find(b => b.status === 'proposed') || bs.find(b => b.status === 'approved') || bs[0] || {}).id;
    const b = bs.find(x => x.id === bid);
    if (!b) return head('طلب اعتماد الميزانية') + `<div class="card empty">لا توجد ميزانية لسنة ${y}. <a href="#ic-setup">أضيفي ميزانية مقترحة</a></div>`;
    const { st, ls, total, intro } = letterData(b);
    return head('طلب اعتماد الميزانية', 'الخطاب كاملًا، جاهز للنسخ أو التنزيل.', `<select class="inp" style="width:auto" data-f="b" id="f_req_b">${bs.map(x => `<option value="${esc(x.id)}" ${x.id === b.id ? 'selected' : ''}>${esc(x.label)}</option>`).join('')}</select>
      <button class="btn" data-act="edit">${ico('edit')}تعديل المقدمة</button><button class="btn" data-act="copy">نسخ النص</button><button class="btn pri" data-act="dl">${ico('download')}تنزيل HTML</button>`) +
      `<div class="letter" id="letter">${letterHtml(b, st, ls, total, intro)}</div>`;
  },
  mount(root) {
    bindFilters(root, 'ic-request');
    const b = () => D.ic_budgets.find(x => x.id === (F('ic-request', 'b') || $('#f_req_b').value));
    onAct(root, {
      edit: () => budgetForm(b()),
      copy: () => { const x = b(), { ls, total, intro } = letterData(x); copyText(`${set().letterTo}\n\n${intro}\n\n${ls.map(l => `- ${l.name}: ${fmt(l.amount)} ريال`).join('\n')}\n\nالإجمالي: ${fmt(total)} ريال\n\n${set().letterFrom}`); },
      dl: () => saveFile(`طلب-اعتماد-${b().year}.html`, `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>طلب اعتماد</title><style>body{font-family:Tahoma,sans-serif;max-width:800px;margin:40px auto;line-height:1.9}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccc;padding:6px 10px;text-align:right}</style></head><body>${$('#letter').innerHTML}</body></html>`)
    });
  }
};
function letterHtml(b, st, ls, total, intro) {
  return `<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #3E2C82;padding-bottom:12px;margin-bottom:18px"><img src="${LOGO}" alt="قيمة المالية" style="height:56px"><span>التاريخ: ${esc(dateAr(today()))}</span></div>
    <p><b>${esc(st.letterTo)}</b></p><p><b>الموضوع: طلب اعتماد ${esc(b.label)}</b></p>${esc(intro).split('\n').map(p => p ? `<p>${p}</p>` : '').join('')}
    <table><thead><tr><th>#</th><th>البند</th><th>العدد</th><th>تكلفة الوحدة</th><th>المبلغ (ريال)</th></tr></thead><tbody>${ls.map((l, i) => `<tr><td>${i + 1}</td><td>${esc(l.name)}</td><td>${esc(l.qty || '')}</td><td>${esc(l.unit || '')}</td><td class="n">${fmt(l.amount)}</td></tr>`).join('')}
    <tr class="tot"><td colspan="4"><b>الإجمالي</b></td><td class="n"><b>${fmt(total)}</b></td></tr></tbody></table>
    <p style="margin-top:28px">وتفضلوا بقبول فائق الاحترام والتقدير،</p><p><b>${esc(st.letterFrom)}</b></p>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:36px;text-align:center;font-size:14px"><div>إعداد<br><br>.................</div><div>مراجعة الإدارة المالية<br><br>.................</div><div>اعتماد الرئيس التنفيذي<br><br>.................</div></div>`;
}

/* قوالب الرسائل */
function fillTpl(txt, e, extra = {}) {
  const yrs = extra.years ?? (e && e.joinDate ? yOf(extra.date || today()) - yOf(e.joinDate) : '');
  const map = { 'الاسم': e ? e.name : '{الاسم}', 'الاسم_الأول': e ? firstName(e.name).split(' ')[0] : '{الاسم_الأول}', 'الإدارة': e ? e.dept || '' : '{الإدارة}', 'المسمى': e ? e.title || '' : '{المسمى}', 'البريد': e ? e.email || '' : '{البريد}', 'التاريخ': extra.date ? dateAr(extra.date) : dateAr(today()), 'عدد_السنوات': String(yrs) };
  return String(txt || '').replace(/\{([^}]+)\}/g, (m, k) => map[k] != null ? map[k] : m);
}
function composer({ empId = '', kind = '', date = '' }) {
  const tpls = D.ic_templates;
  if (!tpls.length) { toast('لا توجد قوالب رسائل بعد. أضيفيها من «قوالب الرسائل».', 'bad'); return; }
  let t = tpls.find(x => x.kind === kind) || tpls[0];
  const emps = D.ic_employees.filter(e => e.status !== 'left').sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar'));
  const body = `<div class="form"><label class="f">القالب<select class="inp" id="cT">${tpls.map(x => `<option value="${esc(x.id)}" ${x.id === t.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
    <label class="f">الموظف<select class="inp" id="cE"><option value="">— عام —</option>${emps.map(e => `<option value="${esc(e.id)}" ${e.id === empId ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select></label>
    <label class="f">التاريخ<input class="inp" type="date" id="cD" value="${esc(date || today())}"></label></div>
    <h4 style="margin:14px 0 6px" id="cS"></h4><pre class="msg" id="cB"></pre>`;
  openModal('إنشاء رسالة', body, `<span class="hint">تُنسخ الرسالة لتُرسل من بريدك أو قنوات الشركة.</span><span class="actions"><button class="btn" data-close>إغلاق</button><button class="btn pri" id="cC">نسخ الرسالة</button></span>`, m => {
    const up = () => { t = tpls.find(x => x.id === $('#cT', m).value); const e = D.ic_employees.find(x => x.id === $('#cE', m).value); const ex = { date: $('#cD', m).value }; $('#cS', m).textContent = fillTpl(t.subject, e, ex); $('#cB', m).textContent = fillTpl(t.body, e, ex); };
    ['#cT', '#cE', '#cD'].forEach(s => $(s, m).addEventListener('change', up)); up();
    $('#cC', m).onclick = () => copyText($('#cS', m).textContent + '\n\n' + $('#cB', m).textContent);
  });
}
function tplForm(rec) {
  const isNew = !rec.id, v = isNew ? { id: newId('tpl'), kind: 'occasion', name: '', subject: '', body: '' } : rec;
  openForm({ title: isNew ? 'قالب جديد' : 'تعديل القالب', value: v, readonly: !can('ic'), note: 'المتغيرات المتاحة: {الاسم} {الاسم_الأول} {الإدارة} {المسمى} {البريد} {التاريخ} {عدد_السنوات}',
    fields: [{ k: 'name', l: 'اسم القالب', req: 1 }, { k: 'kind', l: 'النوع', t: 'select', o: [['birthday', 'عيد ميلاد'], ['welcome', 'ترحيب'], ['y1', 'سنة'], ['y3', '3 سنوات'], ['y5', '5 سنوات'], ['y10', '10 سنوات'], ['occasion', 'مناسبة'], ['circular', 'تعميم'], ['promotion', 'ترقية'], ['farewell', 'توديع'], ['condolence', 'تعزية'], ['sunday', 'رسالة الأحد'], ['other', 'أخرى']] },
      { k: 'subject', l: 'العنوان', full: 1 }, { k: 'body', l: 'نص الرسالة', t: 'textarea', rows: 9, full: 1, req: 1 }],
    onSave: x => save('ic_templates', x, x.name), onDelete: isNew ? null : x => remove('ic_templates', x, x.name).then(closeModal) });
}
PAGES['ic-messages'] = {
  html() {
    return head('قوالب الرسائل', 'قوالب جاهزة تُعبّأ تلقائيًا ببيانات الموظف.', `<button class="btn" data-act="comp">${ico('mail')}إنشاء رسالة</button>${addBtn('ic', 'new', 'قالب')}`) +
      `<div class="grid g4">${D.ic_templates.map(t => `<button class="card pad" style="text-align:start;cursor:pointer" data-open="${esc(t.id)}"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(t.name)}</b><span class="ico" style="width:34px;height:34px">${ico('mail')}</span></div>
        <div class="hint" style="margin-top:6px">${esc(t.subject || '')}</div><div style="font-size:13px;margin-top:8px;color:var(--muted);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">${esc(t.body)}</div></button>`).join('') || '<div class="card empty">لا توجد قوالب</div>'}</div>`;
  },
  mount(root) { onAct(root, { comp: () => composer({}), new: () => tplForm({}), open: id => tplForm(D.ic_templates.find(x => x.id === id)) }); }
};

/* ---------- التقارير ---------- */
PAGES['ic-reports'] = {
  html() {
    const y = S.year, ic = icYear(y);
    const appr = ic.budgets.filter(b => b.status !== 'proposed');
    const A = appr.reduce((a, b) => a + num(b.amount), 0), used = appr.reduce((a, b) => a + ic.byB[b.id].spent + ic.byB[b.id].committed, 0);
    const evs = D.ic_events.filter(e => yOf(e.date) === y), done = evs.filter(e => e.status === 'done');
    const prop = ic.budgets.filter(b => b.status === 'proposed');
    const emps = D.ic_employees.filter(e => e.status !== 'left');
    const ent = annivs(y).filter(a => ENT_K[a.kind]);
    return head(`تقرير التواصل الداخلي ${y}`, 'ملخص السنة: الميزانية، المصروف، الفعاليات، والاستحقاقات.', `<button class="btn pri" data-act="xl">${ico('download')}تصدير Excel كامل</button>`) +
      `<div class="grid g4">${stat({ icon: 'wallet', val: fmt(A), unit: 'ريال', lbl: 'الميزانيات المعتمدة/المنفذة' })}${stat({ icon: 'coin', val: fmt(used), unit: 'ريال', lbl: 'المصروف والالتزامات', delta: A ? pct(used, A).toFixed(1) + '% من الميزانية' : '' })}
        ${stat({ icon: 'gift', val: `${done.length} / ${evs.length}`, lbl: 'الفعاليات المنفذة' })}${stat({ icon: 'users', val: fmt(emps.length, 0), lbl: 'الموظفون النشطون', delta: `${ent.length} استحقاقًا · ${fmt(ent.reduce((s, a) => s + a.amount, 0))} ريال` })}</div>
      <div class="grid g2 mt"><section class="card"><div class="card-h"><h3>المصروف حسب البند</h3></div><div class="pad">${hbars(ic.lines.map(l => [l.name, ic.byL[l.id].spent + ic.byL[l.id].committed]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]))}</div></section>
        <section class="card"><div class="card-h"><h3>الميزانيات</h3></div>${table([{ h: 'الميزانية', v: b => esc(b.label) }, { h: 'الحالة', v: b => stChip(B_ST, b.status, ['approved'], ['closed']) }, { h: 'المبلغ', n: 1, v: b => fmt(b.amount) }, { h: 'المستخدم', n: 1, v: b => fmt(ic.byB[b.id].spent + ic.byB[b.id].committed) }], ic.budgets)}
        ${prop.length ? `<div class="pad hint">المقترح للسنة: ${prop.map(b => `${esc(b.label)} — ${fmt(b.amount)} ريال`).join('، ')}</div>` : ''}</section></div>
      <section class="card mt"><div class="card-h"><h3>الفعاليات المنفذة</h3></div>${table([{ h: 'التاريخ', v: e => esc(e.date), nw: 1 }, { h: 'الفعالية', v: e => esc(e.name) }, { h: 'ما تم تنفيذه', v: e => esc(e.execution || '—') }, { h: 'التكلفة', n: 1, v: e => fmt(eventCost(e.id).reduce((a, x) => a + x.amount, 0) || e.costSpent) }], done, { empty: 'لا توجد فعاليات منفذة' })}</section>`;
  },
  mount(root) {
    onAct(root, { xl: () => {
      const y = S.year, ic = icYear(y), bIds = new Set(ic.budgets.map(b => b.id));
      exportXlsx(`تقرير-التواصل-الداخلي-${y}.xlsx`, [
        ['الميزانيات', ic.budgets.map(b => ({ 'الميزانية': b.label, 'الحالة': B_ST[b.status] || b.status, 'من': b.start, 'إلى': b.end, 'المبلغ': num(b.amount), 'مسدد': ic.byB[b.id].spent, 'التزامات': ic.byB[b.id].committed }))],
        ['البنود', ic.lines.map(l => ({ 'الميزانية': budName(l.budgetId), 'البند': l.name, 'العدد': l.qty, 'الوحدة': l.unit, 'المعتمد': num(l.amount), 'مسدد': ic.byL[l.id].spent, 'التزامات': ic.byL[l.id].committed, 'المتبقي': num(l.amount) - ic.byL[l.id].spent - ic.byL[l.id].committed }))],
        ['طلبات الصرف', D.ic_requests.filter(r => bIds.has(r.budgetId)).map(r => ({ 'التاريخ': r.date, 'البيان': r.title, 'المستفيد': r.beneficiary, 'البند': lineName(r.lineId), 'الفعالية': evName(r.eventId), 'المبلغ': num(r.amount), 'الحالة': IC_ST[r.status] || r.status, 'الفاتورة': r.invoiceNo || '', 'السداد': r.paidDate || '' }))],
        ['الفعاليات', D.ic_events.filter(e => yOf(e.date) === y).map(e => ({ 'التاريخ': e.date, 'الفعالية': e.name, 'النوع': e.type || e.dept, 'الحالة': EV_ST[e.status] || e.status, 'التقديري': num(e.estCost), 'الفعلي': eventCost(e.id).reduce((a, x) => a + x.amount, 0) || num(e.costSpent), 'الفكرة': e.idea, 'المنفذ': e.execution }))],
        ['الموظفون', D.ic_employees.map(e => ({ 'الرقم': e.empNo, 'الاسم': e.name, 'الإدارة': e.dept, 'الانضمام': e.joinDate, 'الميلاد': e.birthDate || e.birthday, 'الحالة': e.status === 'left' ? 'غادر' : 'على رأس العمل' }))],
        ['الاستحقاقات', annivs(y).filter(a => ENT_K[a.kind]).map(a => ({ 'النوع': ENT_K[a.kind], 'التاريخ': a.date, 'الموظف': a.emp.name, 'المبلغ': a.amount }))],
        ['ملاحظات المطابقة', D.ic_issues.filter(i => !i.year || Number(i.year) === y).map(i => ({ 'الأهمية': i.severity, 'الملاحظة': i.text, 'المصدر': i.source, 'الحالة': i.status === 'resolved' ? 'تمت' : 'مفتوحة' }))]
      ]);
    } });
  }
};

/* ---------- الميزانيات والبنود ---------- */
PAGES['ic-setup'] = {
  html() {
    const bs = [...D.ic_budgets].sort((a, b) => num(b.year) - num(a.year) || String(a.start).localeCompare(String(b.start)));
    const bid = F('ic-setup', 'b') || (bs.find(b => Number(b.year) === S.year) || bs[0] || {}).id, b = bs.find(x => x.id === bid);
    const ls = b ? D.ic_lines.filter(l => l.budgetId === b.id).sort((a, c) => (a.order ?? 99) - (c.order ?? 99)) : [];
    return head('الميزانيات والبنود', 'كل سنة لها ميزانياتها المستقلة. البنود هي أساس احتساب الاستهلاك.', addBtn('ic', 'newB', 'ميزانية')) +
      `<div class="grid g12"><section class="card">${table([{ h: 'السنة', v: x => `<b>${esc(x.year)}</b>` }, { h: 'الميزانية', v: x => `${esc(x.label)}${x.id === bid ? ' <span class="chip co">معروضة</span>' : ''}` }, { h: 'الحالة', v: x => stChip(B_ST, x.status, ['approved'], ['closed']) }, { h: 'المبلغ', n: 1, v: x => fmt(x.amount) }], bs, { empty: 'لا توجد ميزانيات', click: x => x.id })}</section>
      <section class="card">${b ? `<div class="card-h"><h3>${esc(b.label)}<small>${esc(b.source || '')}</small></h3><span class="actions"><button class="btn sm" data-act="editB">${ico('edit')}الميزانية</button><button class="btn sm pri" data-act="newL">${ico('plus')}بند</button></span></div>
        ${b.note ? `<div class="pad hint" style="padding-bottom:0">${esc(b.note)}</div>` : ''}
        ${table([{ h: '#', v: l => esc(l.order ?? '') }, { h: 'البند', v: l => `<b>${esc(l.name)}</b>` }, { h: 'العدد', v: l => esc(l.qty || '') }, { h: 'الوحدة', v: l => esc(l.unit || '') }, { h: 'المبلغ', n: 1, v: l => fmt(l.amount) }], ls,
          { empty: 'لا توجد بنود', click: l => 'l:' + l.id, total: ['', 'الإجمالي', '', '', fmt(ls.reduce((s, l) => s + num(l.amount), 0))] })}` : '<div class="empty">اختاري ميزانية</div>'}</section></div>`;
  },
  mount(root) {
    const cur = () => F('ic-setup', 'b') || (D.ic_budgets.find(b => Number(b.year) === S.year) || {}).id;
    onAct(root, { newB: () => budgetForm({}), editB: () => budgetForm(D.ic_budgets.find(x => x.id === cur())), newL: () => lineForm({ budgetId: cur() }),
      open: id => { if (id.startsWith('l:')) lineForm(D.ic_lines.find(l => l.id === id.slice(2))); else { setF('ic-setup', 'b', id); render(); } } });
  }
};

/* ---------- الاستيراد ---------- */
function fromOld(raw) {
  const d = raw && raw.budgets ? raw : raw && raw.data && raw.data.budgets ? raw.data : null;
  if (!d) return null;
  const rm = d._remove || {}, drop = (a, k) => (a || []).filter(x => x && x.id && !(rm[k] || []).includes(x.id));
  const inv = {}; (d.invoices || []).forEach(i => { if (i.requestId) inv[i.requestId] = i; });
  const reqs = drop(d.requests, 'requests').map(r => { const i = inv[r.id]; return i ? { ...r, invoiceNo: r.invoiceNo || i.number || '', paidDate: r.paidDate || i.paidDate || '', invoiceNote: i.note || '' } : r; });
  const arch = [...(d.quotes || []).filter(q => !(rm.quotes || []).includes(q.id)).map(q => ({ id: 'q-' + q.id, kind: 'quote', data: q })), ...(d.messages || []).map(m => ({ id: 'm-' + m.id, kind: 'message', data: m }))];
  return { cols: { ic_budgets: drop(d.budgets, 'budgets'), ic_lines: drop(d.lines, 'lines'), ic_events: drop(d.events, 'events'), ic_requests: reqs, ic_employees: drop(d.employees, 'employees'),
    ic_templates: drop(d.templates, 'templates'), ic_issues: drop(d.issues, 'issues'), ic_archive: arch, vendors: drop(d.vendors, 'vendors') },
    settings: (d.settings || []).find(s => s.id === 'main') || null };
}
const fbId = id => String(id).replace(/\//g, '-');
async function runImport(parsed, mode, label) {
  const cols = Object.entries(parsed.cols).filter(([c]) => COLS[c]);
  const counts = cols.map(([c, rows]) => `${COLS[c].label}: ${rows.length}`).join(' · ');
  if (!await confirmBox(`${mode === 'replace' ? 'استبدال' : 'دمج'} البيانات — ${counts}. متابعة؟`, 'استيراد')) return false;
  const ops = [];
  for (const [c, rows] of cols) {
    const ids = new Set(rows.map(r => fbId(r.id)));
    for (const r of rows) { const clean = JSON.parse(JSON.stringify(r)); delete clean.media; ops.push({ col: c, data: { ...clean, id: fbId(r.id), importedAt: nowISO() } }); }
    if (mode === 'replace') for (const ex of D[c]) if (!ids.has(ex.id)) ops.push({ col: c, id: ex.id, del: 1 });
  }
  const n = ops.length;
  const res = await writeMany(ops, 'جارٍ الاستيراد');
  if (parsed.settings && can('sys')) { try { const s = Object.fromEntries(Object.entries(parsed.settings).filter(([k]) => k in DEF_SETTINGS)); await S.db.doc('hrConfig/settings').set(JSON.parse(JSON.stringify({ ...S.settings, ...s }))); } catch (e) {} }
  await audit('ic', 'استيراد', mode === 'replace' ? 'استبدال' : 'دمج', label, `${n} عملية · فشل ${res.failed}`);
  toast(res.failed ? `اكتمل الاستيراد مع ${res.failed} أخطاء` : `اكتمل الاستيراد (${n} سجل)`, res.failed ? 'bad' : '');
  return true;
}
async function importEmployeesXlsx(file) {
  const X = window.XLSX; const wb = X.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
  const rows = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
  if (!rows.length) { toast('الملف فارغ', 'bad'); return; }
  const keys = Object.keys(rows[0]), pick = re => keys.find(k => re.test(k));
  const kName = pick(/اسم|name/i), kNo = pick(/رقم|no|id/i), kDept = pick(/إدارة|ادارة|قسم|dep/i), kJoin = pick(/انضمام|تعيين|مباشرة|join|hire/i), kBirth = pick(/ميلاد|birth/i), kTitle = pick(/مسمى|وظيفة|title/i), kMail = pick(/بريد|mail/i);
  if (!kName) { toast('لم أجد عمود «الاسم» في الملف.', 'bad'); return; }
  const dt = v => v instanceof Date ? v.toLocaleDateString('en-CA') : /^\d{4}-\d\d-\d\d/.test(String(v)) ? String(v).slice(0, 10) : /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(String(v)) ? String(v).split('/').reverse().map(x => x.padStart(2, '0')).join('-') : '';
  const out = rows.filter(r => String(r[kName]).trim()).map(r => {
    const name = String(r[kName]).trim(), no = kNo ? r[kNo] : '';
    const ex = D.ic_employees.find(e => (no !== '' && String(e.empNo) === String(no)) || e.name === name);
    const b = kBirth ? dt(r[kBirth]) : '';
    return { ...(ex || { id: newId('emp'), status: 'active' }), name, empNo: no !== '' ? num(no) || no : ex?.empNo ?? '', dept: kDept ? String(r[kDept]).trim() : ex?.dept || '', title: kTitle ? String(r[kTitle]).trim() : ex?.title || '',
      email: kMail ? String(r[kMail]).trim() : ex?.email || '', joinDate: kJoin ? dt(r[kJoin]) || ex?.joinDate || '' : ex?.joinDate || '', birthDate: b || ex?.birthDate || '', birthday: (b || ex?.birthDate || '').slice(5) || ex?.birthday || '', src: 'Excel' };
  });
  await runImport({ cols: { ic_employees: out } }, 'merge', 'موظفون من Excel: ' + file.name);
}
async function importFile(mode) {
  const f = await pickFile('.json,application/json'); if (!f) return;
  let j; try { j = JSON.parse(await f.text()); } catch (e) { toast('الملف ليس JSON صالحًا', 'bad'); return; }
  if (j && j.format === 'vc-hr-backup') {
    const ok = await runImport({ cols: Object.fromEntries(Object.entries(j.collections || {}).filter(([c]) => COLS[c])) }, mode, 'نسخة ' + f.name);
    if (ok && j.config && j.config.settings && can('sys')) { try { const s = { ...j.config.settings }; delete s.hero; await S.db.doc('hrConfig/settings').set(JSON.parse(JSON.stringify(s))); } catch (e) {} }
    return;
  }
  const p = fromOld(j); if (!p) { toast('لم أتعرف على صيغة الملف.', 'bad'); return; }
  await runImport(p, mode, f.name);
}
PAGES['ic-import'] = {
  html() {
    return head('الاستيراد', 'انقلي بيانات نظام التواصل الداخلي، أو حدّثي الموظفين من Excel.') +
      `<div class="grid g2"><section class="card pad"><h3 style="margin-top:0">من نسخة احتياطية</h3>
        <ol style="margin:0 0 12px;padding-inline-start:20px;color:var(--muted);font-size:14px"><li>افتحي النظام السابق ← «النسخ الاحتياطي» ← تنزيل JSON.</li><li>اختاري الملف هنا. تُنقل الميزانيات والبنود والفعاليات وطلبات الصرف والموظفون والقوالب والملاحظات وطلبات الشراء والموردون.</li></ol>
        <button class="btn pri" data-act="oldFile">${ico('upload')}اختيار ملف النسخة</button>
        <label style="display:flex;gap:8px;align-items:center;margin-top:12px;font-size:14px"><input type="checkbox" id="impRep"> استبدال بيانات التواصل الحالية بالكامل (بدل الدمج)</label>
        <p class="hint">الدمج يحدّث السجلات بنفس المعرّف ويضيف الجديد دون حذف شيء.</p></section>
      <section class="card pad"><h3 style="margin-top:0">الموظفون من Excel</h3><p class="hint">ملف فيه أعمدة: الاسم، الرقم الوظيفي، الإدارة، تاريخ الانضمام، تاريخ الميلاد (والمسمى والبريد اختياريًا). يُطابق الموظف بالرقم أو الاسم ويُحدّث.</p>
        <button class="btn pri" data-act="empX">${ico('upload')}اختيار ملف Excel</button></section></div>`;
  },
  mount(root) {
    onAct(root, {
      oldFile: () => importFile($('#impRep').checked ? 'replace' : 'merge'),
      empX: async () => { const f = await pickFile('.xlsx,.xls,.csv'); if (f) { try { await importEmployeesXlsx(f); } catch (e) { toast('تعذّر قراءة الملف', 'bad'); } } }
    });
  }
};

/* =====================================================================
   طلبات شراء التواصل الداخلي والموردون
   ===================================================================== */
function prForm(rec) {
  const isNew = !rec.id, st = set();
  const v = isNew ? { id: newId('pr'), number: '', date: yOf(today()) === S.year ? today() : `${S.year}-01-01`, dept: 'الموارد البشرية والشؤون الإدارية', requester: '', category: st.prCategories[0], title: '', description: '', vendor: '', amount: '', actualAmount: '',
    status: 'draft', eventId: '', icBudgetId: '', icLineId: '', poNumber: '', invoiceNo: '', paidDate: '', note: '', quotes: [], ...rec } : rec;
  const refIC = !isNew && M().refBy[v.id] ? D.ic_requests.find(r => r.id === M().refBy[v.id]) : null;
  openForm({
    title: isNew ? 'طلب شراء جديد' : 'تعديل طلب الشراء', value: v, readonly: !can('pr'),
    note: refIC ? `هذا الطلب محتسب من خلال طلب الصرف «${esc(refIC.title)}» في التواصل الداخلي، فلا يُضاف للإنفاق مرة ثانية.` : 'اربطي الطلب بفعالية أو ببند في ميزانية التواصل الداخلي عند الحاجة — تُحتسب التكلفة مرة واحدة فقط. الطلب الرسمي يُرفع من مكتب المشتريات.',
    fields: [{ k: 'title', l: 'وصف الاحتياج', req: 1, full: 1 }, { k: 'category', l: 'التصنيف', t: 'select', o: [...new Set([...st.prCategories, v.category].filter(Boolean))].map(c => [c, c]) },
      { k: 'date', l: 'تاريخ الطلب', t: 'date', req: 1 }, { k: 'dept', l: 'الجهة الطالبة' }, { k: 'requester', l: 'مقدم الطلب' },
      { k: 'amount', l: 'المبلغ التقديري (ريال)', t: 'number', req: 1, hint: x => `مستوى الاعتماد: ${approvalLevel(prCost(x)).name}` }, { k: 'actualAmount', l: 'المبلغ الفعلي (إن اختلف)', t: 'number' },
      { k: 'status', l: 'الحالة', t: 'select', o: Object.entries(PR_ST) }, { k: 'vendor', l: 'المورد', t: 'list', o: () => D.vendors.map(x => x.name) },
      { k: 'eventId', l: 'الفعالية المرتبطة', t: 'select', o: () => eventOpts(0) },
      { k: 'icBudgetId', l: 'تحميل على ميزانية التواصل', t: 'select', o: () => yBudgetOpts(0) }, { k: 'icLineId', l: 'بند التواصل', t: 'select', o: x => lineOpts(x.icBudgetId) },
      { k: 'number', l: 'رقم طلب الشراء (PR)' }, { k: 'poNumber', l: 'رقم أمر الشراء (PO)' }, { k: 'invoiceNo', l: 'رقم الفاتورة' }, { k: 'paidDate', l: 'تاريخ السداد', t: 'date' },
      { k: 'description', l: 'التفاصيل', t: 'textarea', full: 1 }, { k: 'note', l: 'ملاحظات', t: 'textarea', full: 1 }],
    onSave: x => save('pr_requests', { ...x, amount: num(x.amount), actualAmount: x.actualAmount === '' ? '' : num(x.actualAmount), approvalLevel: approvalLevel(prCost(x)).name }, x.title),
    onDelete: isNew ? null : x => remove('pr_requests', x, x.title).then(closeModal)
  });
}
function prDetail(id) {
  const p = D.pr_requests.find(x => x.id === id); if (!p) return;
  const st = set(), qs = quoteScores(p.quotes), best = qs[0], refIC = M().refBy[p.id] ? D.ic_requests.find(r => r.id === M().refBy[p.id]) : null;
  const need = prCost(p) > num(st.lvl2) && (p.quotes || []).length < num(st.minQuotes);
  openModal(p.title, `<dl class="kv"><dt>الحالة</dt><dd>${stChip(PR_ST, p.status)} <span class="chip mut">${esc(approvalLevel(prCost(p)).name)}</span></dd><dt>التصنيف</dt><dd>${esc(p.category || '—')}</dd>
      <dt>التاريخ</dt><dd>${esc(dateAr(p.date))}</dd><dt>الجهة</dt><dd>${esc([p.dept, p.requester].filter(Boolean).join(' · ') || '—')}</dd><dt>المبلغ</dt><dd class="num"><b>${fmt(prCost(p))} ريال</b>${p.actualAmount !== '' && p.actualAmount != null && num(p.actualAmount) !== num(p.amount) ? ` <span class="hint">(تقديري ${fmt(p.amount)})</span>` : ''}</dd>
      <dt>المورد</dt><dd>${esc(p.vendor || '—')}</dd><dt>الأرقام</dt><dd>${esc([p.number && 'PR ' + p.number, p.poNumber && 'PO ' + p.poNumber, p.invoiceNo && 'فاتورة ' + p.invoiceNo].filter(Boolean).join(' · ') || '—')}</dd>
      <dt>الربط</dt><dd>${p.eventId ? `<span class="chip occ">${esc(evName(p.eventId))}</span> ` : ''}${p.icBudgetId ? `<span class="chip co">${esc(budName(p.icBudgetId))}${p.icLineId ? ' · ' + esc(lineName(p.icLineId)) : ''}</span>` : ''}${refIC ? ` <span class="chip co">${ico('link')} محتسب عبر طلب الصرف «${esc(refIC.title)}»</span>` : ''}${!p.eventId && !p.icBudgetId && !refIC ? 'احتياج عام' : ''}</dd>
      ${p.description ? `<dt>التفاصيل</dt><dd>${esc(p.description)}</dd>` : ''}</dl>
    <h4 style="margin:18px 0 6px">عروض الأسعار <span class="hint">(الأوزان: السعر ${st.wPrice}% · الجودة ${st.wQuality}% · التوريد ${st.wDelivery}%)</span></h4>
    ${need ? `<div class="banner warn">${ico('alert')}<span>المبلغ أعلى من ${fmt(st.lvl2)} ريال ويحتاج ${st.minQuotes} عروض أسعار على الأقل.</span></div>` : ''}
    ${table([{ h: 'المورد', v: q => `${esc(q.vendor)}${best && q.id === best.id ? ' <span class="chip good">الأفضل</span>' : ''}` }, { h: 'السعر', n: 1, v: q => fmt(q.price) }, { h: 'الجودة (1-5)', n: 1, v: q => esc(q.quality || '—') }, { h: 'التوريد (يوم)', n: 1, v: q => esc(q.days || '—') }, { h: 'التقييم', n: 1, v: q => `<b>${q.score.toFixed(1)}</b>` },
      { h: '', v: q => `<button class="btn sm" data-q="pick" data-id="${esc(q.id)}">اعتماد</button> <button class="btn sm danger" data-q="del" data-id="${esc(q.id)}">حذف</button>` }], qs, { empty: 'لا توجد عروض أسعار' })}
    <div class="form mt" style="grid-template-columns:repeat(auto-fill,minmax(120px,1fr));align-items:end" id="qf"><label class="f">المورد<input class="inp" id="qV" list="qVl"><datalist id="qVl">${D.vendors.map(x => `<option value="${esc(x.name)}">`).join('')}</datalist></label>
      <label class="f">السعر<input class="inp" id="qP" inputmode="decimal"></label><label class="f">الجودة 1-5<input class="inp" id="qQ" inputmode="numeric"></label><label class="f">التوريد بالأيام<input class="inp" id="qD" inputmode="numeric"></label><button class="btn" id="qAdd" type="button">${ico('plus')}إضافة عرض</button></div>`,
    `<span class="actions">${!refIC ? `<button class="btn" id="toIC">${ico('wallet')}تسجيله كطلب صرف</button>` : ''}</span><span class="actions"><button class="btn" data-close>إغلاق</button><button class="btn pri" id="pEd">تعديل</button></span>`,
    m => {
      $('#pEd', m).onclick = () => prForm(p);
      const ti = $('#toIC', m); if (ti) ti.onclick = () => icReqForm({ procId: p.id, title: p.title, amount: prCost(p), vendor: p.vendor || '', eventId: p.eventId || '', budgetId: p.icBudgetId || undefined, lineId: p.icLineId || undefined, date: p.date });
      $('#qAdd', m).onclick = async () => { const q = { id: newId('q'), vendor: $('#qV', m).value.trim(), price: num($('#qP', m).value), quality: num($('#qQ', m).value), days: num($('#qD', m).value) };
        if (!q.vendor || !q.price) { toast('أدخلي المورد والسعر', 'bad'); return; } const cur = D.pr_requests.find(x => x.id === id); await save('pr_requests', { ...cur, quotes: [...(cur.quotes || []), q] }, cur.title); prDetail(id); };
      m.addEventListener('click', async e => { const b = e.target.closest('[data-q]'); if (!b) return; const cur = D.pr_requests.find(x => x.id === id);
        if (b.dataset.q === 'del') { await save('pr_requests', { ...cur, quotes: (cur.quotes || []).filter(q => q.id !== b.dataset.id) }, cur.title); prDetail(id); }
        if (b.dataset.q === 'pick') { const q = (cur.quotes || []).find(x => x.id === b.dataset.id); await save('pr_requests', { ...cur, vendor: q.vendor, actualAmount: num(q.price), chosenQuote: q.id }, cur.title); prDetail(id); } });
    });
}
const prCols = () => [{ h: 'التاريخ', v: p => esc(p.date || '—'), nw: 1 }, { h: 'الطلب', v: p => `<b>${esc(p.title)}</b><div class="hint">${esc([p.number && 'PR ' + p.number, p.dept].filter(Boolean).join(' · '))}</div>` },
  { h: 'التصنيف', v: p => esc(p.category || '—') }, { h: 'المورد', v: p => esc(p.vendor || '—') }, { h: 'المبلغ', n: 1, v: p => fmt(prCost(p)) }, { h: 'الحالة', v: p => stChip(PR_ST, p.status) },
  { h: 'الاعتماد', v: p => `<span class="hint">${esc(approvalLevel(prCost(p)).name)}</span>` },
  { h: 'الربط', v: p => `${p.eventId ? `<span class="chip occ" title="${esc(evName(p.eventId))}">فعالية</span> ` : ''}${p.icBudgetId || M().refBy[p.id] ? '<span class="chip co">تواصل داخلي</span>' : ''}` }];
PAGES['pr-requests'] = {
  html() {
    const y = S.year, pg = 'pr-requests', q = F(pg, 'q'), st = F(pg, 'st'), ct = F(pg, 'ct'), lk = F(pg, 'lk');
    const rows = D.pr_requests.filter(p => yOf(p.date) === y && (!st || p.status === st) && (!ct || p.category === ct) && (!lk || (lk === 'ev' ? p.eventId : lk === 'ic' ? (p.icBudgetId || M().refBy[p.id]) : !p.eventId && !p.icBudgetId && !M().refBy[p.id])) && match(q, p.title, p.vendor, p.number, p.poNumber, p.invoiceNo, p.requester))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const tot = rows.filter(p => PR_COUNT.has(p.status)).reduce((a, p) => a + prCost(p), 0);
    return head(`طلبات شراء التواصل ${y}`, `${rows.length} طلب · المعتمد والمنفذ ${fmt(tot)} ريال · لمتابعة احتياجات الفعاليات وعروض أسعارها، والطلب الرسمي من <a href="index.html#new">مكتب المشتريات</a>`, `<button class="btn" data-act="xl">${ico('download')}Excel</button>${addBtn('pr', 'new', 'طلب شراء')}`) +
      `<div class="filters">${search(pg, 'بحث بالوصف أو المورد أو الرقم')}${sel(pg, 'st', Object.entries(PR_ST), 'كل الحالات')}${sel(pg, 'ct', set().prCategories.map(c => [c, c]), 'كل التصنيفات')}${sel(pg, 'lk', [['ev', 'مرتبطة بفعالية'], ['ic', 'محمّلة على التواصل'], ['gen', 'احتياج عام']], 'كل الطلبات')}</div>
      <section class="card">${table(prCols(), rows, { empty: 'لا توجد طلبات شراء لهذه السنة', click: p => p.id })}</section>`;
  },
  mount(root) {
    bindFilters(root, 'pr-requests');
    onAct(root, { new: () => prForm({}), open: id => prDetail(id),
      xl: () => exportXlsx(`طلبات-شراء-التواصل-${S.year}.xlsx`, [['طلبات الشراء', D.pr_requests.filter(p => yOf(p.date) === S.year).map(p => ({ 'التاريخ': p.date, 'رقم PR': p.number, 'الوصف': p.title, 'التصنيف': p.category, 'الجهة': p.dept, 'مقدم الطلب': p.requester, 'المورد': p.vendor, 'التقديري': num(p.amount), 'الفعلي': p.actualAmount === '' ? '' : num(p.actualAmount), 'الحالة': PR_ST[p.status] || p.status, 'مستوى الاعتماد': approvalLevel(prCost(p)).name, 'رقم PO': p.poNumber, 'الفاتورة': p.invoiceNo, 'الفعالية': evName(p.eventId), 'بند التواصل': lineName(p.icLineId), 'عدد العروض': (p.quotes || []).length }))]]) });
  }
};
function vendorForm(rec) {
  const isNew = !rec.id, v = isNew ? { id: newId('v'), name: '', category: '', contact: '', phone: '', email: '', cr: '', note: '' } : rec;
  openForm({ title: isNew ? 'مورد جديد' : 'بيانات المورد', value: v, readonly: !can('pr'),
    fields: [{ k: 'name', l: 'اسم المورد', req: 1 }, { k: 'category', l: 'التصنيف', t: 'list', o: () => set().prCategories }, { k: 'contact', l: 'جهة الاتصال' }, { k: 'phone', l: 'الجوال' }, { k: 'email', l: 'البريد' }, { k: 'cr', l: 'السجل التجاري / الرقم الضريبي' }, { k: 'note', l: 'ملاحظات', t: 'textarea', full: 1 }],
    onSave: x => save('vendors', x, x.name), onDelete: isNew ? null : x => remove('vendors', x, x.name).then(closeModal) });
}
PAGES['pr-vendors'] = {
  html() {
    const pg = 'pr-vendors', q = F(pg, 'q');
    const stats = n => { const ps = D.pr_requests.filter(p => p.vendor === n && PR_COUNT.has(p.status)); const ir = D.ic_requests.filter(r => r.vendor === n && IC_COUNT.has(r.status) && !r.procId); return { n: ps.length + ir.length, s: ps.reduce((a, p) => a + prCost(p), 0) + ir.reduce((a, r) => a + num(r.amount), 0), qn: D.pr_requests.reduce((a, p) => a + (p.quotes || []).filter(x => x.vendor === n).length, 0) }; };
    const rows = D.vendors.filter(v => match(q, v.name, v.category, v.contact)).map(v => ({ ...v, _s: stats(v.name) })).sort((a, b) => b._s.s - a._s.s);
    return head('الموردون', `${rows.length} مورد · التعاملات من طلبات الشراء والتواصل الداخلي (كل مبلغ مرة واحدة)`, addBtn('pr', 'new', 'مورد')) +
      `<div class="filters">${search(pg, 'بحث باسم المورد')}</div><section class="card">${table([{ h: 'المورد', v: v => `<b>${esc(v.name)}</b><div class="hint">${esc(v.note || '')}</div>` }, { h: 'التصنيف', v: v => esc(v.category || '—') },
        { h: 'التواصل', v: v => esc([v.contact, v.phone, v.email].filter(Boolean).join(' · ') || '—') }, { h: 'التعاملات', n: 1, v: v => v._s.n }, { h: 'عروض الأسعار', n: 1, v: v => v._s.qn }, { h: 'الإجمالي', n: 1, v: v => fmt(v._s.s) }], rows, { empty: 'لا يوجد موردون', click: v => v.id })}</section>`;
  },
  mount(root) { bindFilters(root, 'pr-vendors'); onAct(root, { new: () => vendorForm({}), open: id => vendorForm(D.vendors.find(v => v.id === id)) }); }
};

/* =====================================================================
   النظام: المستخدمون، الإعدادات، السجل، النسخ الاحتياطي
   ===================================================================== */
PAGES['sys-users'] = {
  html() {
    return head('المستخدمون والصلاحيات', 'الدخول بحساب Firebase، والصلاحيات محددة في قواعد Firebase (ملف firestore.rules).') +
      `<div class="grid g2"><section class="card"><div class="card-h"><h3>الفريق</h3></div>${table([{ h: 'البريد', v: e => `<span class="ltr">${esc(e)}</span>` }, { h: 'الدور', v: e => OWNERS.includes(e) ? '<span class="chip co">صاحبة النظام</span>' : '<span class="chip good">الفريق</span>' }], TEAM)}</section>
      <section class="card pad"><h3 style="margin-top:0">كيف تعمل الصلاحيات</h3><ul style="margin:0;padding-inline-start:18px;font-size:14px;color:var(--muted);line-height:2">
        <li>إيميل المشتريات وإيميل الموارد البشرية لهما صلاحية صاحبة النظام.</li>
        <li>كل الفريق يضيف ويعدّل في التواصل الداخلي والمشتريات والعهدة.</li>
        <li>حذف حركات العهدة وإقفالها، والإعدادات، والاستعادة من نسخة: لصاحبة النظام فقط.</li>
        <li>إضافة عضو جديد تكون بإنشاء حسابه في Firebase وإضافة بريده إلى قائمة الفريق في قواعد Firebase.</li>
        <li>كل تعديل في التواصل الداخلي يُسجّل باسم صاحبه في «سجل التغييرات».</li></ul></section></div>`;
  }
};
PAGES['sys-config'] = {
  html() {
    const s = set(), ok = can('sys'), dis = ok ? '' : 'disabled';
    const f = (k, l, t = 'text', v = s[k]) => `<label class="f">${esc(l)}<input class="inp" data-c="${k}" type="${t === 'number' ? 'text' : t}" ${t === 'number' ? 'inputmode="decimal"' : ''} value="${esc(v)}" ${dis}></label>`;
    return head('الإعدادات', ok ? 'تنطبق على كل المستخدمين.' : 'الإعدادات لصاحبة النظام فقط.', ok ? `<button class="btn pri" data-act="save">حفظ الإعدادات</button>` : '') +
      `<div class="grid g2"><section class="card pad"><h3 style="margin-top:0">مبالغ الاستحقاقات (التواصل الداخلي)</h3><div class="form">${f('amtBirthday', 'هدية عيد الميلاد', 'number')}${f('amtYear1', 'مكافأة الاستقرار (سنة)', 'number')}${f('amtYear5', 'تكريم 5 سنوات', 'number')}${f('amtYear10', 'تكريم 10 سنوات', 'number')}</div>
        <h3>خطاب طلب الاعتماد</h3><div class="form">${f('letterTo', 'المرسل إليه')}${f('letterFrom', 'الجهة المرسلة')}</div>
        <h3>أوامر الشراء الرسمية</h3><div class="form">${f('poFrom', 'تُحتسب أوامر «التواصل الداخلي» على الميزانية من تاريخ', 'date')}</div><p class="hint">الأوامر الأقدم من هذا التاريخ مسجلة أصلًا كطلبات صرف، فلا تُحتسب مرتين.</p></section>
      <section class="card pad"><h3 style="margin-top:0">مصفوفة الاعتماد (طلبات شراء التواصل)</h3><div class="form">${f('lvl2', 'حد المستوى الأول (حتى)', 'number')}${f('lvl3', 'حد المستوى الثاني (حتى)', 'number')}
        <label class="f full">أسماء المستويات الثلاثة (مفصولة بفاصلة)<input class="inp" data-c="lvlNames" value="${esc((s.lvlNames || []).join('، '))}" ${dis}></label></div>
        <h3>عروض الأسعار</h3><div class="form">${f('minQuotes', 'أقل عدد عروض فوق حد المستوى الأول', 'number')}${f('wPrice', 'وزن السعر %', 'number')}${f('wQuality', 'وزن الجودة %', 'number')}${f('wDelivery', 'وزن التوريد %', 'number')}</div>
        <h3>تصنيفات طلبات الشراء</h3><textarea class="inp" data-c="prCategories" rows="5" ${dis}>${esc((s.prCategories || []).join('\n'))}</textarea><p class="hint">تصنيف في كل سطر.</p></section></div>`;
  },
  mount(root) {
    onAct(root, { save: async () => {
      const s = { ...set() };
      $$('[data-c]', root).forEach(el => { const k = el.dataset.c; if (k === 'lvlNames') s[k] = el.value.split(/[,،]/).map(x => x.trim()).filter(Boolean); else if (k === 'prCategories') s[k] = el.value.split('\n').map(x => x.trim()).filter(Boolean); else if (typeof DEF_SETTINGS[k] === 'number') s[k] = num(el.value); else s[k] = el.value.trim(); });
      await saveConfig('settings', s, 'تحديث الإعدادات');
    } });
  }
};
PAGES['sys-audit'] = {
  html() {
    const pg = 'sys-audit', sc = F(pg, 'sc'), q = F(pg, 'q');
    const secL = { ic: 'التواصل الداخلي', pr: 'طلبات الشراء', sys: 'النظام' };
    const rows = D.audit.filter(a => (!sc || a.sec === sc) && match(q, a.label, a.entity, a.changes)).slice(0, 300);
    return head('سجل التغييرات', 'من غيّر ماذا ومتى في التواصل الداخلي — آخر 500 تغيير.') + `<div class="filters">${search(pg, 'بحث في السجل')}${sel(pg, 'sc', Object.entries(secL), 'كل الأقسام')}</div>
      <section class="card">${table([{ h: 'الوقت', v: a => `<span class="ltr">${esc(String(a.at || '').replace('T', ' ').slice(0, 16))}</span>`, nw: 1 }, { h: 'المستخدم', v: a => esc(who(a.by)) },
        { h: 'القسم', v: a => `<span class="chip ${a.sec === 'pr' ? 'occ' : a.sec === 'sys' ? 'mut' : 'co'}">${esc(secL[a.sec] || a.sec || '')}</span>` }, { h: 'الإجراء', v: a => `${esc(a.action)} · ${esc(a.entity)}` },
        { h: 'السجل', v: a => `<b>${esc(a.label)}</b>${a.changes ? `<div class="hint">${esc(a.changes)}</div>` : ''}` }], rows, { empty: 'لا توجد تغييرات بعد' })}</section>`;
  },
  mount(root) { bindFilters(root, 'sys-audit'); }
};
PAGES['sys-backup'] = {
  html() {
    const n = Object.keys(COLS).reduce((a, c) => a + D[c].length, 0);
    return head('النسخ الاحتياطي', 'بيانات التواصل الداخلي محفوظة في Firebase. النسخة الاحتياطية لأمان إضافي أو للنقل.') +
      `<div class="grid g2"><section class="card pad"><h3 style="margin-top:0">تنزيل نسخة كاملة</h3><p class="hint">${n} سجل في ${Object.keys(COLS).length} مجموعة، مع الإعدادات. ملف JSON يمكن استعادته هنا.</p>
        <div class="actions"><button class="btn pri" data-act="json">${ico('download')}تنزيل JSON</button><button class="btn" data-act="xl">${ico('download')}Excel لكل البيانات</button></div></section>
      <section class="card pad"><h3 style="margin-top:0">نقل من النظام السابق أو استعادة نسخة</h3><p class="hint">اختاري ملف النسخة المنزّل من «النسخ الاحتياطي» في نظام الموارد البشرية السابق. تُدمج البيانات مع الموجود. لصاحبة النظام فقط.</p>
        <button class="btn pri" data-act="restore" ${can('sys') ? '' : 'disabled'}>${ico('upload')}اختيار ملف النسخة</button></section></div>`;
  },
  mount(root) {
    onAct(root, {
      json: () => saveFile(`نسخة-لوحة-القسم-التواصل-${today()}.json`, JSON.stringify({ format: 'vc-hr-backup', version: 1, exportedAt: nowISO(), collections: Object.fromEntries(Object.keys(COLS).map(c => [c, D[c]])), config: { settings: S.settings } }, null, 1)),
      xl: () => exportXlsx(`بيانات-التواصل-الداخلي-${today()}.xlsx`, Object.keys(COLS).map(c => [COLS[c].label, D[c].map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === 'object' && v ? JSON.stringify(v) : v])))])),
      restore: () => importFile('merge')
    });
  }
};

/* =====================================================================
   البحث الشامل وتقرير الشهر
   ===================================================================== */
function globalSearch(q) {
  if (!q) return;
  const X = DASH(), L = s => String(s ?? '').toLowerCase(), Q = L(q), hit = (...v) => v.some(x => L(x).includes(Q)), R = [];
  if (X) {
    X.D.prs.filter(p => hit(p.no, p.purpose, p.requester, p.dept, p.eventName)).slice(0, 8).forEach(p => R.push(['طلب شراء', `${p.no} · ${p.purpose || ''}`, X.PR_ST[p.status] || p.status, 'opr:' + p.id]));
    X.D.pos.filter(o => hit(o.no, o.vendorName, o.prNo, o.dept)).slice(0, 8).forEach(o => R.push(['أمر شراء', `${o.no} · ${o.vendorName || ''}`, fmt(o.total) + ' ريال', 'opo:' + o.id]));
    X.D.ctx.filter(t => hit(t.desc, t.invoice)).slice(0, 6).forEach(t => R.push(['حركة عهدة', t.desc, `${String(t.date || '').slice(0, 10)} · ${fmt(t.amount)} ريال`, 'cus:' + t.custodyId]));
    (X.D.ags || []).filter(a => hit(a.vendor, a.subject)).slice(0, 4).forEach(a => R.push(['اتفاقية توريد', a.vendor, a.subject || '', 'h:kpi']));
  }
  D.ic_events.filter(e => hit(e.name, e.nameEn, e.idea)).slice(0, 6).forEach(e => R.push(['فعالية', e.name, e.date || '', 'ev:' + e.id]));
  D.ic_employees.filter(e => hit(e.name, e.empNo, e.dept, e.email)).slice(0, 6).forEach(e => R.push(['موظف', e.name, e.dept || '', 'emp:' + e.id]));
  D.ic_requests.filter(r => hit(r.title, r.beneficiary, r.number, r.invoiceNo, r.vendor)).slice(0, 6).forEach(r => R.push(['طلب صرف', r.title, fmt(r.amount) + ' ريال', 'icr:' + r.id]));
  D.pr_requests.filter(p => hit(p.title, p.vendor, p.number)).slice(0, 6).forEach(p => R.push(['طلب شراء تواصل', p.title, fmt(prCost(p)) + ' ريال', 'pr:' + p.id]));
  D.vendors.filter(v => hit(v.name, v.contact)).slice(0, 6).forEach(v => R.push(['مورد', v.name, v.category || '', 'v:' + v.id]));
  openModal(`نتائج البحث: ${q}`, R.length ? `<p class="hint" style="margin-top:0">${R.length} نتيجة. اضغطي النتيجة لفتحها.</p><div class="tw"><table><tbody>${R.map(([k, t, s, go]) => `<tr class="click" data-go="${esc(go)}" tabindex="0"><td class="nw"><span class="chip co">${esc(k)}</span></td><td><b>${esc(t)}</b></td><td class="hint">${esc(s)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">لا توجد نتائج</div>', '', m => {
    m.addEventListener('click', e => {
      const r = e.target.closest('[data-go]'); if (!r) return;
      const g = r.dataset.go, k = g.slice(0, g.indexOf(':')), id = g.slice(g.indexOf(':') + 1); closeModal();
      if (k === 'opr') location.href = 'index.html?pr=' + encodeURIComponent(id) + '#requests';
      else if (k === 'opo') location.href = 'index.html?po=' + encodeURIComponent(id) + '#orders';
      else if (k === 'cus') { if (X) X.D.sel = id; if (location.hash === '#cust') render(); else location.hash = 'cust'; }
      else if (k === 'h') location.hash = id;
      else if (k === 'ev') evDetail(id);
      else if (k === 'emp') empForm(D.ic_employees.find(x => x.id === id));
      else if (k === 'icr') icReqForm(D.ic_requests.find(x => x.id === id));
      else if (k === 'pr') prDetail(id);
      else if (k === 'v') vendorForm(D.vendors.find(x => x.id === id));
    });
  });
}
function reportDlg() {
  const m0 = today().slice(0, 7);
  openModal('تقرير الشهر', `<label class="f">الشهر<input class="inp" type="month" id="rpM" value="${m0}"></label><p class="hint">ملف واحد للطباعة أو الحفظ PDF فيه: مؤشرات الأداء، وصرف المشتريات، والعهدة، وميزانية 2027، والتواصل الداخلي.</p>`,
    `<span></span><span class="actions"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="rpGo">${ico('download')}تنزيل التقرير</button></span>`,
    m => { $('#rpGo', m).onclick = () => { const v = $('#rpM', m).value || m0; closeModal(); saveFile(`تقرير-القسم-${v}.html`, monthReport(v)); }; });
}
/* التقارير الشهرية من لوحة المشتريات والعهدة: تنفتح في تبويب جديد للطباعة أو الحفظ PDF */
function monthRepDlg(kind) {
  const d = new Date(), m0 = (d.getDate() <= 7 ? new Date(d.getFullYear(), d.getMonth() - 1, 1) : d), mv = `${m0.getFullYear()}-${String(m0.getMonth() + 1).padStart(2, '0')}`;
  openModal('التقرير الشهري', `<label class="f">الشهر<input class="inp" type="month" id="mrM" value="${mv}"></label>
    <div class="f" style="margin-top:12px">التقرير<div class="seg" id="mrK" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">
      <label class="btn"><input type="radio" name="mrk" value="proc" ${kind !== 'cust' ? 'checked' : ''}> تقرير المشتريات</label>
      <label class="btn"><input type="radio" name="mrk" value="cust" ${kind === 'cust' ? 'checked' : ''}> تقرير العهدة</label></div></div>
    <p class="hint">ينفتح في تبويب جديد، ومنه تطبعينه أو تحفظينه PDF.</p>`,
    `<span></span><span class="actions"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="mrGo">${ico('file')}فتح التقرير</button></span>`,
    m => { $('#mrGo', m).onclick = () => { const X = DASH(); if (!X) return; const v = $('#mrM', m).value || mv, kk = ($('input[name=mrk]:checked', m) || {}).value || kind;
      const html = X.report(kk, v), name = `${kk === 'cust' ? 'تقرير-العهدة' : 'تقرير-المشتريات'}-${v}.html`, url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
      const w = window.open(url, '_blank'); if (!w) saveFile(name, html); setTimeout(() => URL.revokeObjectURL(url), 60000); closeModal(); }; });
}
function monthReport(mm) {
  const X = DASH(), y = Number(mm.slice(0, 4)), mi = Number(mm.slice(5, 7)) - 1, inM = d => String(d || '').slice(0, 7) === mm, label = `${MONTHS[mi]} ${y}`;
  const T = (cols, rows) => rows.length ? `<table><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>` : '<p class="mut">لا توجد بيانات.</p>';
  const box = (l, v, s = '') => `<div class="box"><div class="l">${esc(l)}</div><div class="v">${v}</div>${s ? `<div class="s">${s}</div>` : ''}</div>`;
  let body = '';
  if (X) {
    const D2 = X.D, pos = D2.pos.filter(o => o.status !== 'cancelled' && inM(o.date)), tot = pos.reduce((a, o) => a + num(o.total), 0);
    const prM = D2.prs.filter(p => inM(p.date)), rowsM = X.poRows(y).filter(r => inM(r.date)), totM = rowsM.reduce((a, r) => a + r.total, 0), byDept = {}; rowsM.forEach(r => { byDept[r.dept] = (byDept[r.dept] || 0) + r.total; });
    const kM = X.kpi(mm), kY = X.kpi(String(y));
    body += `<h2>مؤشرات الأداء</h2><table><tr><th>المؤشر</th><th>المستهدف</th><th>${esc(label)}</th><th>تراكمي ${y}</th></tr>${X.K_DEF.map((d, i) => `<tr><td>${esc(d.name)}</td><td>${esc(d.tgt)}</td><td class="${X.kState(i, kM.vals[i])}">${esc(X.kFmt(i, kM.vals[i]))}</td><td class="${X.kState(i, kY.vals[i])}">${esc(X.kFmt(i, kY.vals[i]))}</td></tr>`).join('')}</table>`;
    body += `<h2>المشتريات</h2><div class="boxes">${box('طلبات الشراء', prM.length, `${prM.filter(p => p.status === 'new').length} بانتظار الاعتماد`)}${box('المشتريات المنفذة', rowsM.length, 'ملف المتابعة + أوامر الموقع')}${box('قيمة المشتريات', fmt(totM), 'ريال')}</div>
      ${T(['الإدارة', 'القيمة'], Object.entries(byDept).sort((a, b) => b[1] - a[1]).map(([k, v]) => [esc(k), fmt(v)]))}
      ${T(['رقم الأمر', 'التاريخ', 'المورد', 'الإدارة', 'التصنيف', 'القيمة', 'الحالة'], pos.map(o => [esc(o.no), esc(String(o.date).slice(0, 10)), esc(o.vendorName || ''), esc(o.dept || ''), esc(o.cat || '—'), fmt(o.total), esc(X.PO_ST[o.status] || o.status)]))}`;
    const c = X.openCus(), tx = D2.ctx.filter(t => (t.type === 'exp' || t.type === 'fin') && inM(t.date)), byCat = {};
    tx.forEach(t => { byCat[t.cat || 'متنوعات'] = (byCat[t.cat || 'متنوعات'] || 0) + num(t.amount); });
    const k = c ? X.cusCalc(c) : null;
    body += `<h2>العهدة</h2><div class="boxes">${box('مصروف الشهر', fmt(tx.reduce((a, t) => a + num(t.amount), 0)), 'ريال')}${k ? box('رصيد ' + c.name, fmt(k.closing), `من سقف ${fmt(k.ceiling)} · المطلوب تعويضه ${fmt(k.need)}`) : ''}</div>${T(['التصنيف', 'المبلغ'], Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([k2, v]) => [esc(k2), fmt(v)]))}`;
    const bt = X.budgetTotals();
    if (bt && y >= 2027) { const act = X.actuals(2027);
      body += `<h2>ميزانية 2027 (تراكمي)</h2>${T(['التصنيف', 'الميزانية', 'المصروف', 'النسبة'], X.BUD_CATS.map(k2 => { const a = act[k2] || { po: 0, cus: 0 }, u = a.po + a.cus, b = bt.rec[k2] || 0; return [esc(k2), fmt(b), fmt(u), b ? (u / b * 100).toFixed(0) + '%' : '—']; }))}`; }
  }
  const ent = M().entries.filter(e => inM(e.date)), evs = D.ic_events.filter(e => inM(e.date)).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  body += `<h2>التواصل الداخلي</h2><div class="boxes">${box('صرف الشهر', fmt(ent.reduce((a, e) => a + e.amount, 0)), 'ريال، كل تكلفة مرة واحدة')}${box('الفعاليات', `${evs.filter(e => e.status === 'done').length} / ${evs.length}`, 'منفذة من المخطط')}</div>
    ${T(['التاريخ', 'الفعالية', 'الحالة', 'التكلفة'], evs.map(e => [esc(e.date), esc(e.name), esc(EV_ST[e.status] || e.status), fmt(eventCost(e.id).reduce((a, x) => a + x.amount, 0))]))}`;
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>تقرير القسم — ${esc(label)}</title><link href="https://fonts.googleapis.com/css2?family=Almarai:wght@400;700&display=swap" rel="stylesheet"><style>
body{font-family:'Almarai',Tahoma,Arial,sans-serif;max-width:900px;margin:30px auto;color:#1D1733;line-height:1.7;padding:0 16px}
.hd{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #3E2C82;padding-bottom:12px}.hd img{height:54px}
h1{margin:0;color:#3E2C82;font-size:22px}h2{color:#3E2C82;font-size:17px;margin:26px 0 8px;border-bottom:1px solid #ECE9F3;padding-bottom:4px}
table{width:100%;border-collapse:collapse;font-size:13px;margin:8px 0}th,td{border:1px solid #E2DDEE;padding:6px 9px;text-align:right}th{background:#F3F1F9}
.boxes{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.box{border:1px solid #E2DDEE;border-radius:10px;padding:10px 12px}.box .l{font-size:12px;color:#6E6787}.box .v{font-size:22px;font-weight:700}.box .s{font-size:11.5px;color:#6E6787}
td.ok{color:#1B6E45;font-weight:700}td.bad{color:#C8327A;font-weight:700}.mut{color:#6E6787}
@media print{body{margin:0}h2{break-after:avoid}table,.boxes{break-inside:avoid}.noprint{display:none}}</style></head><body>
<div class="hd"><div><h1>تقرير القسم — ${esc(label)}</h1><div class="mut">قيمة المالية · المشتريات والعهدة والتواصل الداخلي · أُعدّ ${esc(dateAr(today()))}</div></div><img src="${LOGO}" alt="قيمة المالية"></div>
${body}<p class="mut noprint" style="margin-top:30px">للحفظ PDF: اطبعي الصفحة (Ctrl+P) واختاري «حفظ كـ PDF».</p></body></html>`;
}

/* =====================================================================
   التشغيل — يستدعيه dashboard.html بعد تسجيل الدخول
   ===================================================================== */
window.HR = {
  start(db, user) {
    this.stop();
    S.db = db; S.uid = (user.email || '').toLowerCase(); S.isOwner = OWNERS.includes(S.uid);
    shell(); S.route = routeOf(location.hash);
    $('#main').innerHTML = '<div class="empty">جارٍ التحميل…</div>';
    const need = [...Object.keys(COLS), 'cfg:s'];
    const done = () => need.every(n => S.loaded.has(n));
    const timer = setTimeout(() => { if (!S.ready) { S.slow = true; S.ready = true; render(); } }, 10000);
    const mark = k => { S.loaded.add(k); if (!S.ready && done()) { clearTimeout(timer); S.ready = true; S.ver++; render(); return; } schedule(); };
    const fail = k => e => { console.warn('hr', k, e && e.code); S.slow = true; mark(k); };
    for (const c of Object.keys(COLS)) S.unsub.push(db.collection(c).onSnapshot(s => { D[c] = s.docs.map(d => ({ ...d.data(), id: d.id })); mark(c); }, fail(c)));
    S.unsub.push(db.collection('audit').orderBy('at', 'desc').limit(500).onSnapshot(s => { D.audit = s.docs.map(d => ({ ...d.data(), id: d.id })); schedule(); }, () => {}));
    S.unsub.push(db.doc('hrConfig/settings').onSnapshot(s => { S.settings = s.exists ? { ...DEF_SETTINGS, ...s.data() } : { ...DEF_SETTINGS }; mark('cfg:s'); }, fail('cfg:s')));
    if (window.BEN) try { window.BEN.start(db); } catch (e) { console.warn('ben', e); }   // مزايا الموظفين: اشتراكاتها مستقلة عشان ما تأخر تحميل اللوحة
  },
  stop() { if (window.BEN) try { window.BEN.stop(); } catch (e) {}
    S.unsub.forEach(f => { try { f(); } catch (e) {} }); S.unsub = []; S.ready = false; S.slow = false; S.loaded = new Set(); Object.keys(COLS).forEach(k => { D[k] = []; }); D.audit = []; },
  render() { if (S.ready) schedule(); }
};
/* أدوات اللوحة للصفحات الإضافية (benefits.js) */
window.HRX = { S, D, PAGES, $, $$, esc, num, fmt, pct, today, nowISO, newId, dateAr, yOf, head, stat, table, hbars, ico, chip: stChip, openModal, closeModal, confirmBox, toast,
  onAct, bindFilters, F, setF, search, sel, match, schedule, render: () => render(), lsGet, lsSet, who: u => who(u), can: s => can(s) };
})();
