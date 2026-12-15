(() => {
'use strict';
/* =====================================================================
   نظام الموارد البشرية — قيمة المالية (نظام عفراء) داخل مدار قيمة
   الأقسام: اللوحة الرئيسية · التواصل الداخلي · المشتريات · المالية · النظام
   الحفظ: Firebase (Firestore) — نفس حساب مدار قيمة وصلاحياتها
   ===================================================================== */

/* ميزانية 2027 غير معتمدة بعد: تُخفى سنتها وميزانيتها من كل الواجهات والتقارير حتى الاعتماد،
   دون حذف أي بيانات. للإرجاع عند الاعتماد: اجعلي القيمة true فقط. */
const BUDGET_2027_APPROVED = false;
window.BUDGET_2027_APPROVED = BUDGET_2027_APPROVED;

/* ---------- أدوات عامة ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { if (typeof v === 'number') return isFinite(v) ? v : 0; const n = Number(String(v ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.').replace(/[,،\s]/g, '')); return isFinite(n) ? n : 0; };
const fmt = (n, d = 2) => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: d });
const pct = (a, b) => b ? a / b * 100 : 0;
const today = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value])); return `${p.year}-${p.month}-${p.day}`; };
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
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  trash: 'M4 7h16M10 11v6M14 11v6M5 7l1 13a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-13M9 7V4h6v3'
};
const ico = (k, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[k] || ''}"/></svg>`;

/* ---------- القواميس ---------- */
const IC_ST = { draft: 'مسودة', approved: 'معتمد', awaiting_payment: 'بانتظار السداد', paid: 'مسدد', rejected: 'مرفوض' };
const IC_COUNT = new Set(['approved', 'awaiting_payment', 'paid']);
/* نوع الحركة في ic_requests (حقل اختياري: السجلات القديمة بدون type تُعامل «طلب صرف») */
const SP_TYPES = { request: 'طلب صرف', po: 'أمر شراء', reward: 'صرف مكافأة', invoice: 'فاتورة', other: 'أخرى' };
const SP_TC = { request: 'co', po: 'good', reward: 'occ', invoice: 'warn', other: 'mut' };
const spType = r => SP_TYPES[r && r.type] ? r.type : 'request';
const PAY_M = { bank: 'تحويل بنكي', card: 'بطاقة الشركة', cust: 'عهدة', cash: 'نقدًا', po: 'أمر شراء', other: 'أخرى' };
const typeChip = t => `<span class="chip ${SP_TC[t] || 'mut'}">${esc(SP_TYPES[t] || SP_TYPES.request)}</span>`;
const PR_ST = { draft: 'مسودة', submitted: 'بانتظار الاعتماد', approved: 'معتمد', ordered: 'صدر أمر الشراء', received: 'تم الاستلام', paid: 'مسدد', rejected: 'مرفوض', cancelled: 'ملغى' };
const PR_COUNT = new Set(['approved', 'ordered', 'received', 'paid']);
const B_ST = { approved: 'معتمدة', proposed: 'مقترحة', unknown: 'بدون اعتماد', closed: 'مغلقة' };
const EV_ST = { planned: 'مخطط لها', prep: 'تحت التجهيز', pending: 'بانتظار الاعتماد', ready: 'جاهزة للتنفيذ', done: 'منفذة', postponed: 'مؤجلة', cancelled: 'ملغاة', closed: 'مكتملة ومقفلة' };
/* المنفذة تشمل «مكتملة ومقفلة» */
const evIsDone = e => !!e && (e.status === 'done' || e.status === 'closed');
const EV_TYPES = ['مناسبة وطنية', 'مناسبة إسلامية', 'يوم عالمي', 'مناسبة مؤسسية', 'مناسبة موظفين'];
const PRIOS = ['عالية', 'متوسطة', 'منخفضة'];
const ROLES = { admin: 'إدارة النظام', all: 'الفريق' };
/* الصلاحيات من access.js (نفسها في firestore.rules) */
const ACC = window.VC_ACCESS || { team: [], owners: [], edit: {}, hidden: [], names: {}, can: () => false, isHidden: () => false, editorsOf: () => [] };
const OWNERS = ACC.owners;
const TEAM = ACC.team;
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
  pr_requests: { label: 'طلب شراء تواصل', sec: 'pr' }, vendors: { label: 'مورد', sec: 'pr' },
  hr_gov_expiry: { label: 'التزام حكومي', sec: 'gov' }
};
const D = Object.fromEntries(Object.keys(COLS).map(k => [k, []]));
D.audit = [];
const S = {
  db: null, uid: null, me: null, isOwner: false, settings: { ...DEF_SETTINGS },
  loaded: new Set(), ready: false, slow: false, readonly: false, unsub: [],
  year: (() => { const y = Number(lsGet('vc-hr-year', '')) || Number(today().slice(0, 4)); return (!BUDGET_2027_APPROVED && y === 2027) ? Number(today().slice(0, 4)) : y; })(),
  route: 'home', navGroup: lsGet('vc-hr-group',''), navRoute: null,
  f: {}, ver: 0, calMonth: null, upTab: 'up', homeTab: 'chart',
  tabs: (() => { try { return JSON.parse(lsGet('vc-hr-tabs', '{}')) || {}; } catch (e) { return {}; } })()
};
/* تبويبات الصفحات المدموجة: يُحفظ آخر تبويب اختارته المستخدمة */
const tabOf = (page, d) => S.tabs[page] || d;
const setTab = (page, t) => { S.tabs[page] = t; lsSet('vc-hr-tabs', JSON.stringify(S.tabs)); };
const F = (page, k, d = '') => (S.f[page] && S.f[page][k] != null ? S.f[page][k] : d);
const setF = (page, k, v) => { (S.f[page] ||= {})[k] = v; };
const set = () => ({ ...DEF_SETTINGS, ...S.settings });

/* ---------- الصلاحيات: الفريق يعدّل، والإعدادات والاستعادة لإدارة النظام ---------- */
const role = () => S.isOwner ? 'admin' : 'all';
/* القسم في الصلاحيات: طلبات شراء التواصل والموردين جزء من التواصل الداخلي */
const areaOfSec = sec => sec === 'pr' ? 'ic' : sec === 'gov' ? 'sys' : sec;
function can(sec) {
  if (S.readonly) return false;
  return ACC.can(S.uid, areaOfSec(sec));
}
/* قسم الصفحة الحالية: للتعديل وشريط «عرض فقط» */
const AREA_OF_GROUP = { ic: 'ic', gov: 'sys', proc: 'proc', fin: 'cust', ben: 'ben', sys: 'sys' };
const areaOfRoute = r => { const n = allNav.find(x => x.k === r); return n && n.g ? AREA_OF_GROUP[n.g] || '' : ''; };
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
  if (c === 'permission-denied') return 'لا توجد صلاحية التعديل في هذا القسم. عند الحاجة، يتم التواصل مع إدارة النظام.';
  if (c === 'invalid-argument') return 'البيانات غير صالحة للحفظ.';
  if (c === 'resource-exhausted') return 'عمليات كثيرة في وقت قصير. الانتظار قليلًا ثم إعادة المحاولة.';
  if (c === 'unavailable') return 'انقطع الاتصال. التحقق من الإنترنت وإعادة المحاولة.';
  return 'تعذّر الحفظ. الالتحقق من الاتصال وإعادة المحاولة.';
}
/* توحيد اسم إدارة الموارد البشرية (رأس المال البشري، الموارد البشريه، HR...) */
const HR_DEPT = 'إدارة الموارد البشرية';
const normDeptHR = d => { const s = String(d ?? '').trim(); if (/رأس\s*المال\s*البشري|الموارد\s*البشري[ةه]|^hr$|human\s*(capital|resources)/i.test(s)) return HR_DEPT; return (window.PROC && PROC.deptKey && PROC.deptKey(s) === 'Business Development & CRM') ? 'تطوير الأعمال وعلاقات العملاء' : s; }; // BD = تطوير الأعمال وعلاقات العملاء
const fixDept = r => { if (r && typeof r.dept === 'string' && r.dept) r.dept = normDeptHR(r.dept); return r; };
async function save(col, rec, label) {
  const meta = COLS[col];
  rec = fixDept({ ...rec });
  if (!can(meta.sec)) { toast('صلاحيتك عرض فقط في هذا القسم.', 'bad'); throw new Error('denied'); }
  const prev = D[col].find(r => r.id === rec.id);
  const clean = JSON.parse(JSON.stringify(rec));
  const noAudit = col === 'hr_gov_expiry';
  clean.updatedAt = nowISO(); if (!noAudit) clean.updatedBy = S.uid || ''; else delete clean.updatedBy;
  if (!prev) { clean.createdAt = clean.createdAt || clean.updatedAt; if (!noAudit) clean.createdBy = clean.createdBy || S.uid || ''; else delete clean.createdBy; }
  try { await S.db.collection(col).doc(clean.id).set(clean); }
  catch (e) { toast(dbErr(e), 'bad'); throw e; }
  const i = D[col].findIndex(r => r.id === clean.id); if (i >= 0) D[col][i] = clean; else D[col].push(clean); schedule();
  if (!noAudit) audit(meta.sec, meta.label, prev ? 'تعديل' : 'إضافة', label || clean.name || clean.title || clean.label || clean.id, prev ? diffText(prev, clean) : '');
  toast(prev ? 'حُفظت التعديلات' : 'تمت الإضافة');
  return clean;
}
async function remove(col, rec, label) {
  const meta = COLS[col];
  if (!can(meta.sec)) { toast('صلاحيتك عرض فقط في هذا القسم.', 'bad'); return; }
  try { await S.db.collection(col).doc(rec.id).delete(); }
  catch (e) { toast(dbErr(e), 'bad'); return; }
  D[col] = D[col].filter(r => r.id !== rec.id); schedule();
  if (col !== 'hr_gov_expiry') audit(meta.sec, meta.label, 'حذف', label || rec.name || rec.title || rec.label || rec.id);
  toast('تم الحذف');
}
async function saveConfig(doc, data, label) {
  if (!can('sys')) { toast('هذه الإعدادات لإدارة النظام فقط.', 'bad'); throw new Error('denied'); }
  try { await S.db.doc('hrConfig/' + doc).set(JSON.parse(JSON.stringify(data))); } catch (e) { toast(dbErr(e), 'bad'); throw e; }
  audit('sys', 'الإعدادات', 'تعديل', label || '');
  toast('حُفظت الإعدادات');
}

/* ---------- الحسابات المشتركة (احتساب كل تكلفة مرة واحدة) ---------- */

/* اسم الموظف من وصف حركة العهدة، مثل: ذا شفز - عيد ميلاد هاني الصادق */
const empNorm = v => String(v || '').replace(/[ً-ٰٟـ]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
/* مقارنة أجزاء الاسم دون «ال» التعريف، فالمكتوب مختصرًا يقابل الكامل في السجل */
const empTok = v => empNorm(v).split(' ').filter(Boolean).map(x => x.length > 3 && x.startsWith('ال') ? x.slice(2) : x);
/* اختلاف حرف واحد في جزء من الاسم (مثل الصاداق/الصادق) لا يمنع الربط إذا كان المقابل وحيدًا */
const empTokEq = (a, b) => { if (a === b) return true; if (a.length < 4 || b.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, diff = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; } else { if (++diff > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } }
  return diff + (a.length - i) + (b.length - j) <= 1; };
function empMatchName(name) {
  const n = empNorm(name); if (!n) return null;
  const exact = D.ic_employees.find(m => empNorm(m.name) === n);
  if (exact) return exact;
  const w = empTok(name);
  if (w.length < 2) return null;
  const tokExact = D.ic_employees.filter(m => empTok(m.name).join(' ') === w.join(' '));
  if (tokExact.length === 1) return tokExact[0];
  /* الاسم المكتوب (الأول والثاني، أو الأول والأخير، أو أجزاء من الكامل) يقابل السجل إذا كان المقابل وحيدًا */
  const cands = D.ic_employees.filter(m => { const mw = empTok(m.name);
    return mw.length >= 2 && empTokEq(mw[0], w[0]) && w.every(x => mw.some(y => empTokEq(x, y))); });
  return cands.length === 1 ? cands[0] : null;
}
function empFromDesc(desc) {
  const nd = empNorm(desc);
  const hit = D.ic_employees.find(m => m.name && nd.includes(empNorm(m.name)));
  if (hit) return hit.name;
  const m = String(desc || '').match(/(?:عيد\s*ميلاد|ميلاد|إكمال\s*(?:سنة|عام)|اكمال\s*(?:سنة|عام)|تكريم|استقرار)\s+(.+)$/);
  if (m) {
    const name = m[1].split(/[-–—،,|/]/)[0].replace(/[0-9٠-٩].*$/, '').replace(/[.!؟?]+$/, '').trim();
    const words = name.split(/\s+/).filter(Boolean);
    if (words.length >= 2 && words.length <= 4) { const mm = empMatchName(name); return mm ? mm.name : name; }
  }
  /* صيغة «المورد - اسم الموظف» والمناسبة في عمود مستقل */
  const parts = String(desc || '').split(/[-–—]/).map(x => x.trim()).filter(Boolean);
  if (parts.length >= 2) {
    const tail = parts[parts.length - 1].replace(/[0-9٠-٩].*$/, '').replace(/[.!؟?]+$/, '').trim();
    const words = tail.split(/\s+/).filter(Boolean);
    if (words.length >= 2 && words.length <= 4) { const mm = empMatchName(tail); return mm ? mm.name : tail; }
  }
  return '';
}
let memoV = -1, memo = {};
function M() {
  if (memoV === S.ver) return memo;
  memoV = S.ver; memo = {};
  const bYear = Object.fromEntries(D.ic_budgets.map(b => [b.id, Number(b.year)]));
  const prById = Object.fromEntries(D.pr_requests.map(p => [p.id, p]));
  const refBy = {};
  for (const r of D.ic_requests) if (r.procId && IC_COUNT.has(r.status)) refBy[r.procId] = r.id;
  /* ربط منع الازدواج: حركة صرف مربوطة بحركة عهدة (custId) تعني أن العهدة هي نفس المصروف فلا تُحتسب ثانية */
  const icCust = new Set(D.ic_requests.filter(r => r.custId && IC_COUNT.has(r.status)).map(r => r.custId));
  /* الفعالية الملغاة لا تحمل تكلفة: يبقى المبلغ في الميزانية ويخرج من تكلفة الفعالية */
  const evOk = id => { const e = id ? D.ic_events.find(x => x.id === id) : null; return e && e.status !== 'cancelled' ? id : ''; };
  const entries = [];
  for (const r of D.ic_requests) {
    if (!IC_COUNT.has(r.status)) continue;
    const p = r.procId ? prById[r.procId] : null;
    entries.push({ src: 'ic', id: r.id, title: r.title, amount: num(r.amount), paid: r.status === 'paid', date: r.date || '', year: bYear[r.budgetId] || yOf(r.date),
      budgetId: r.budgetId || '', lineId: r.lineId || '', eventId: evOk(r.eventId || (p && p.eventId) || ''), procId: r.procId || '', invoice: r.invoiceNo || '', category: (p && p.category) || 'التواصل الداخلي', subItem: r.subItem || '', empId: r.empId || '' });
  }
  for (const p of D.pr_requests) {
    if (!PR_COUNT.has(p.status) || refBy[p.id]) continue;
    entries.push({ src: 'pr', id: p.id, title: p.title, amount: prCost(p), paid: p.status === 'paid', date: p.date || '', year: p.icBudgetId && bYear[p.icBudgetId] ? bYear[p.icBudgetId] : yOf(p.date),
      budgetId: p.icBudgetId || '', lineId: p.icLineId || '', eventId: evOk(p.eventId || ''), procId: p.id, invoice: p.invoiceNo || '', category: p.category || 'أخرى' });
  }
  const X = DASH(), from = set().poFrom || '', poLinked = new Set(D.ic_requests.filter(r => r.poId && IC_COUNT.has(r.status)).map(r => r.poId));
  if (X) {
    const prMap = Object.fromEntries(X.D.prs.map(p => [p.id, p]));
    for (const o of X.D.pos) {
      if (o.isGroup || o.cat !== 'التواصل الداخلي' || o.status === 'cancelled' || poLinked.has(o.id)) continue; // المجمّع لا يُحتسب؛ الأصلية تحمل التكلفة
      const d = String(o.date || '').slice(0, 10); if (!d || (from && d < from)) continue;
      const pr = prMap[o.prId] || {}, evId = o.eventId || prEventOf(pr) || '', ev = evId ? D.ic_events.find(e => e.id === evId) : null;
      const b = (o.icBudgetId && D.ic_budgets.find(x => x.id === o.icBudgetId)) || D.ic_budgets.filter(x => (x.start || '') <= d && (x.end || '9999') >= d).sort((a, c) => (c.status === 'approved') - (a.status === 'approved'))[0];
      entries.push({ src: 'po', id: o.id, title: `${PROC.displayNo(o)} · ${o.vendorName || ''}`, amount: num(o.total), paid: o.status === 'closed', status: o.status || '', date: d, year: b ? Number(b.year) : yOf(d),
        budgetId: b ? b.id : '', lineId: o.icLineId || (ev && ev.lineId) || '', eventId: evOk(evId), procId: '', invoice: (o.inv || []).map(x => x.no || x.invoiceNo || '').filter(Boolean).join(' '), category: 'التواصل الداخلي' });
    }
    /* حركات العهدة بتصنيف «التواصل الداخلي» المربوطة (icLink): تنحسب مرة وحدة من العهدة */
    for (const t of (X.D.ctx || [])) {
      if (t.cat !== 'التواصل الداخلي' || !t.icLink || !(t.type === 'exp' || t.type === 'fin')) continue;
      /* مربوطة كنسخة من حركة صرف/أمر شراء (icDupOf) أو مربوطة من حركة صرف (custId): تُحتسب من المسار الآخر فقط */
      if (t.icDupOf || icCust.has(t.id)) continue;
      const d = String(t.date || '').slice(0, 10); if (!d) continue;
      const b = (t.icBudgetId && D.ic_budgets.find(x => x.id === t.icBudgetId)) || D.ic_budgets.filter(x => (x.start || '') <= d && (x.end || '9999') >= d).sort((a, c) => (c.status === 'approved') - (a.status === 'approved'))[0];
      const ev = t.icEventId ? D.ic_events.find(e => e.id === t.icEventId) : null;
      entries.push({ src: 'cust', id: t.id, title: t.desc || 'مصروف عهدة', amount: num(t.amount), paid: true, date: d, year: b ? Number(b.year) : yOf(d),
        budgetId: b ? b.id : '', lineId: t.icLineId || (ev && ev.lineId) || '', eventId: evOk(t.icEventId || ''), procId: '', invoice: t.invoice || '', category: 'التواصل الداخلي',
        /* الاسم المحفوظ إن طابق السجل، وإلا المستخرج من الوصف؛ فلا يحجب اسم قديم غير مطابق ربطَ الحركة بموظفها */
        empName: (() => { const en = empFromDesc(t.desc), keep = empMatchName(t.empName) ? t.empName : (en || t.empName || ''), mm = empMatchName(keep); return mm ? mm.name : keep; })(),
        empId: (empMatchName(empMatchName(t.empName) ? t.empName : (empFromDesc(t.desc) || t.empName)) || {}).id || '' });
    }
  }
  for (const e of entries) e.kind = e.paid ? 'actual' : 'committed';
  memo.entries = entries; memo.refBy = refBy; memo.prById = prById;
  /* روابط التواصل الداخلي على حركات العهدة والمشتريات (ic_archive بنوع link): الموظف والبند والتفصيل والفعالية، والمبلغ من المصدر */
  const lk = {}; for (const a of D.ic_archive) if (a.kind === 'link' && a.src && a.srcId) lk[a.src + ':' + a.srcId] = a;
  for (const e of entries) {
    if (e.src === 'ic') continue; const a = lk[e.src + ':' + e.id]; if (!a) continue;
    const l = a.lineId ? D.ic_lines.find(x => x.id === a.lineId) : null;
    if (l) { e.lineId = l.id; e.budgetId = l.budgetId; } else if (a.budgetId) { e.budgetId = a.budgetId; e.lineId = ''; }
    if (e.budgetId && bYear[e.budgetId]) e.year = bYear[e.budgetId];
    if (a.eventId) e.eventId = evOk(a.eventId);
    e.subItem = a.subItem || '';
    /* ربط يدوي سابق بلا موظف لا يحجب الاسم المستخرج من وصف العهدة */
    e.empId = a.empId || (empMatchName(a.empName) || {}).id || (empMatchName(e.empName) || {}).id || e.empId || '';
    if (a.empName && (empMatchName(a.empName) || !e.empName)) e.empName = (empMatchName(a.empName) || {}).name || a.empName;
    e.dept = a.dept || ''; e.linked = true;
  }
  memo.links = lk;
  /* الإقفال المالي والتصنيف التاريخي (ic_archive بنوع spmeta): ما يغيّر المبالغ ولا التواريخ، يحدد حالة المتابعة فقط */
  const sm = spMetaMap();
  for (const e of entries) { const m = sm[e.src + ':' + e.id]; e.closed = !!(m && m.closed); e.hist = !!(m && m.hist); }
  memo.sm = sm;
  /* آلية تأكيد الاحتساب (ic-flow.js): بعد تفعيلها تخرج عمليات المشتريات والعهدة غير المؤكدة من الاحتساب. قبل التفعيل ما يتغير شي */
  if (window.ICF && window.ICF.gate) { try { window.ICF.gate(memo); } catch (err) { console.error(err); } }
  return memo;
}
/* سجل الإقفال/التصنيف لكل حركة، المفتاح src:id (ic أو po أو cust أو pr) */
function spMetaMap() { const o = {}; for (const a of D.ic_archive) if (a.kind === 'spmeta' && a.src && a.srcId) o[a.src + ':' + a.srcId] = a; return o; }
const spMeta = (src, id) => D.ic_archive.find(a => a.kind === 'spmeta' && a.src === src && a.srcId === id) || null;
const spClosed = (src, id) => { const m = spMeta(src, id); return !!(m && m.closed); };
const prCost = p => num(p.actualAmount) || num(p.amount);
/* تشابه قوي بين مسارين: المبلغ نفسه مع فاتورة مطابقة (إن وجدت) أو تاريخ خلال 7 أيام. رقم الفاتورة اختياري دائمًا */
const invKey = v => { const s = String(v || '').trim().toLowerCase().replace(/[\s\-_/]/g, ''); return s && s !== '-' ? s : ''; };
function icSimilar(x) {
  const amt = num(x.amount); if (!(amt > 0)) return [];
  const inv = invKey(x.invoice), d0 = String(x.date || '').slice(0, 10);
  return M().entries.filter(e => {
    if (x.excludeSrc && e.src === x.excludeSrc && String(e.id) === String(x.excludeId || '')) return false;
    if (x.srcs && !x.srcs.includes(e.src)) return false;
    if (Math.abs(num(e.amount) - amt) > 0.01) return false;
    if (inv && String(e.invoice || '').split(/\s+/).map(invKey).includes(inv)) return true;
    const d1 = String(e.date || '').slice(0, 10);
    return !!(d0 && d1 && Math.abs(daysBetween(d0, d1)) <= 7);
  });
}
const simLabel = e => `${{ ic: 'حركة صرف', po: 'أمر شراء', cust: 'حركة عهدة', pr: 'طلب شراء تواصل' }[e.src] || e.src} «${e.title || ''}» بتاريخ ${e.date || '—'} بمبلغ ${fmt(e.amount)} ريال`;
/* طلب فعلي قائم للفعالية: الملغي والمرفوض والمسودة لا يُخفون تنبيه «فعالية قريبة بلا طلب» */
const EV_REQ_DEAD = new Set(['draft', 'rejected', 'cancelled', 'withdrawn']);
/* ربط طلبات مكتب المشتريات وحركات العهدة بالفعالية من ملف الفعالية: يُحفظ في ic_archive (نوع link) بنفس مستند «ربط بالموظف والبند»،
   فلكل طلب أو حركة رابط واحد بس (ما يرتبط بفعاليتين)، والمبلغ ما يتغير ولا يتكرر: ينحسب من مصدره مرة وحدة */
const linkDoc = (src, id) => D.ic_archive.find(a => a.kind === 'link' && a.src === src && a.srcId === id) || null;
const prEventOf = p => (p && (p.eventId || (linkDoc('ppr', p.id) || {}).eventId)) || '';
/* الطلب اللي صدر له أمر شراء (غير ملغى): ربطه بالفعالية مقفل، فما ينربط ولا ينفك ولا ينتقل لفعالية ثانية. الأمر هو المرجع */
const prHasPO = id => { const X = DASH(); return !!(X && X.D && (X.D.pos || []).some(o => o.prId === id && o.status !== 'cancelled')); };
async function evLink(src, srcId, eventId) {
  if (src === 'ppr' && prHasPO(srcId)) { toast('صدر أمر شراء لهذا الطلب، فربطه بالفعالية مقفل.', 'bad'); throw new Error('locked'); }
  const ex = linkDoc(src, srcId), id = ex ? ex.id : fbId(`lnk-${src}-${srcId}`);
  await save('ic_archive', { ...(ex || { kind: 'link', src, srcId }), id, eventId: eventId || '' }, eventId ? 'ربط بفعالية' : 'فك ربط الفعالية');
}
function eventHasRealRequest(eventId, officialPrs) {
  if (!eventId) return false;
  if ((officialPrs || []).some(p => prEventOf(p) === eventId && !EV_REQ_DEAD.has(p.status))) return true;
  if (D.pr_requests.some(p => p.eventId === eventId && !EV_REQ_DEAD.has(p.status))) return true;
  return D.ic_requests.some(r => r.eventId === eventId && IC_COUNT.has(r.status));
}
function eventCost(evId) { return M().entries.filter(e => e.eventId === evId); }
function icYear(y) {
  const budgets = D.ic_budgets.filter(b => Number(b.year) === y).sort((a, b) => String(a.start).localeCompare(String(b.start)));
  const bIds = new Set(budgets.map(b => b.id));
  const lines = D.ic_lines.filter(l => bIds.has(l.budgetId)).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  const ent = M().entries.filter(e => bIds.has(e.budgetId));
  const byB = {}, byL = {};
  for (const b of budgets) byB[b.id] = { spent: 0, committed: 0 };
  for (const l of lines) byL[l.id] = { spent: 0, committed: 0, n: 0 };
  const apprIds = new Set(budgets.filter(b => b.status === 'approved' || b.status === 'closed').map(b => b.id)), histAppr = [];
  for (const e of ent) {
    const k = e.paid ? 'spent' : 'committed';
    /* مصروف تاريخي (قبل اعتماد الميزانية) معتمد تصنيفه: يظهر في إنفاق السنة الفعلي ولا يُخصم من الميزانية المعتمدة */
    if (e.hist && apprIds.has(e.budgetId)) { histAppr.push(e); continue; }
    if (byB[e.budgetId]) byB[e.budgetId][k] += e.amount;
    if (byL[e.lineId]) { byL[e.lineId][k] += e.amount; byL[e.lineId].n++; }
  }
  const unlinked = ent.filter(e => !byL[e.lineId] && !e.hist);
  return { budgets, lines, ent, byB, byL, unlinked, histAppr };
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
    /* المغادر: تتوقف استحقاقاته بعد تاريخ المغادرة ويبقى سجله السابق؛ بدون تاريخ مغادرة تتوقف كلها (السلوك السابق) */
    if (e.status === 'left' && !/^\d{4}-\d\d-\d\d$/.test(e.leaveDate || '')) continue;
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
  return out.filter(a => (a.date.slice(5) !== '02-29' || new Date(y, 1, 29).getMonth() === 1) && !(a.emp.status === 'left' && a.date > a.emp.leaveDate));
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
function years() {
  const ys = new Set([2026, Number(today().slice(0, 4))]);
  if (BUDGET_2027_APPROVED) ys.add(2027);
  D.ic_budgets.forEach(b => b.year && ys.add(Number(b.year)));
  D.pr_requests.forEach(p => p.date && ys.add(yOf(p.date)));
  return [...ys].filter(y => y && (BUDGET_2027_APPROVED || y !== 2027)).sort();
}
function monthly(entries, y) {
  const m = Array(12).fill(0);
  for (const e of entries) if (e.paid && yOf(e.date) === y) m[Number(e.date.slice(5, 7)) - 1] += e.amount;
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
    /* show (اختياري): دالة تحدد ظهور الحقل حسب قيم النموذج */
    return `<label class="f ${f.full ? 'full' : ''}" for="${id}" data-fk="${f.k}" ${f.show && !f.show(v) ? 'hidden' : ''}><span>${esc(f.l)}${f.req ? ' *' : ''}</span>${inp}${f.hint ? `<span class="hint" data-hint="${f.k}">${esc(typeof f.hint === 'function' ? f.hint(v) : f.hint)}</span>` : ''}</label>`;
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
        if (typeof f.o === 'function' && f.t === 'list') { const dl = $('#ff_' + f.k + '_dl', m); if (dl) dl.innerHTML = opts(f).map(o => `<option value="${esc(o)}">`).join(''); }
        if (typeof f.hint === 'function') { const h = $(`[data-hint="${f.k}"]`, m); if (h) h.textContent = f.hint(v); }
        if (f.show) { const lb = $(`[data-fk="${f.k}"]`, m); if (lb) lb.hidden = !f.show(v); }
      }
    };
    $('#frm', m).addEventListener('change', e => refresh(e.target.dataset.k));
    $('#frm', m).addEventListener('submit', e => e.preventDefault());
    const sb = $('#saveB', m);
    if (sb) sb.onclick = async () => {
      read();
      const miss = fields.filter(f => f.req && (v[f.k] === '' || v[f.k] == null));
      if (miss.length) { toast('إكمال الحقول المطلوبة: ' + miss.map(f => f.l).join('، '), 'bad'); return; }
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
  `<div class="card stat${['0', '—', '', 0].includes(typeof val === 'string' ? val.trim() : val) ? ' zero' : ''}"><div class="row1"><span class="ico">${ico(icon)}</span>${href ? `<a class="more" href="#${href}">عرض الكل ‹</a>` : ''}</div>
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
async function copyText(t) { try { await navigator.clipboard.writeText(t); toast('نُسخ النص'); } catch (e) { toast('تعذّر النسخ — تحديد النص ونسخه يدويًا.', 'bad'); } }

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
  { k: 'follow-up', l: 'يحتاج متابعة', i: 'bell' },
  /* التواصل الداخلي بعد الدمج: لوحة القيادة، المصروفات، الفعاليات والتقويم، الموظفون والاستحقاقات، الاستبيانات ↗،
     تخطيط الميزانية، طلب اعتماد الميزانية، الميزانيات والبنود، الاستيراد */
  { g: 'ic', l: 'التواصل الداخلي', items: [
    { k: 'ic-dashboard', l: 'لوحة القيادة', i: 'chart', d: 'الملخص التنفيذي والمؤشرات' },
    { k: 'ic-events', l: 'الفعاليات والتقويم', i: 'cal', d: 'القائمة والتقويم السنوي' },
    { k: 'ic-employees', l: 'تجربة الموظف والاستحقاقات', i: 'users', d: 'الميلاد والانضمام والاستحقاقات' },
    // مركز قياس تجربة الموظف: مستقل وبياناته في مكانها، يفتح في تبويب جديد
    { href: 'https://claude.ai/artifact/7pesLaEDijv3W941wbnnhr', external: true, l: 'الاستبيانات وقياس الرضا', i: 'target', d: 'مركز قياس تجربة الموظف' },
    { k: 'ic-spend', l: 'المصروفات', i: 'wallet', d: 'طلبات الصرف والفواتير وأوامر الشراء' },
    { k: 'ic-plan', l: 'تخطيط الميزانية', i: 'list', d: 'البنود مقابل المستحقين' },
    { k: 'ic-request', l: 'طلب اعتماد الميزانية', i: 'doc', d: 'الخطاب كاملًا' },
    { k: 'ic-setup', l: 'الميزانيات والبنود', i: 'gear', d: 'إدارة الميزانيات' },
    { sep: 'أدوات البيانات' },
    { k: 'ic-import', l: 'استيراد البيانات', i: 'upload', d: 'من النظام السابق أو Excel' }] },
  { g: 'gov', l: 'الموارد البشرية', items: [
    { k: 'hr-gov', l: 'الالتزامات والتراخيص الحكومية', i: 'shield', d: 'انتهاءات الشركة الحكومية' }] },
  { g: 'proc', l: 'المشتريات', items: [
    { k: 'proc', l: 'لوحة المشتريات', i: 'chart', d: 'الطلبات والأوامر والصرف' },
    { k: 'kpi', l: 'مؤشرات الأداء', i: 'target', d: 'المؤشرات الأربعة' },
    { k: 'vend', l: 'أداء الموردين', i: 'users', d: 'التسليم والعيوب والتعامل' },
    { k: 'prices', l: 'سجل الأسعار', i: 'coin', d: 'آخر سعر وأقل سعر لكل صنف' },
    { href: 'index.html#requests', l: 'مكتب المشتريات', i: 'cart' }] },
  { g: 'ben', l: 'مزايا الموظفين', items: [   // صفحاتها في benefits.js
    { k: 'ben-training', l: 'التدريب', i: 'target', d: 'البرامج ونتائج التقييم' },
    { k: 'ben-onboarding', l: 'Onboarding', i: 'users', d: 'تجربة الموظفين الجدد ورضاهم' }] },
  { g: 'fin', l: 'المالية', items: [
    { k: 'cust', l: 'العهدة', i: 'wallet', d: 'الرصيد والحركات' }] },
  { g: 'rep', l: 'التقارير', items: [   // صفحاتها في deptcost.js
    { k: 'dept-cost', l: 'تكاليف الإدارات', i: 'chart', d: 'تكلفة كل إدارة حسب التصنيف' }] },
  { g: 'sys', l: 'النظام', items: [
    { k: 'sys-users', l: 'المستخدمون والصلاحيات', i: 'shield' },
    { k: 'sys-config', l: 'الإعدادات', i: 'gear' },
    { k: 'sys-audit', l: 'سجل التغييرات', i: 'clock' },
    { k: 'sys-backup', l: 'النسخ الاحتياطي', i: 'download' }] }
];
const PAGES = {};
const allNav = NAV.flatMap(n => n.items ? n.items.filter(i => i.k).map(i => ({ ...i, g: n.g, gl: n.l })) : [n]);
/* بعد ما تعدّل الوحدات الإضافية القائمة (إضافة أو ترتيب أو تسمية) تعيد مزامنة نسخة العناوين */
const navSync = (extra = []) => { allNav.splice(0, allNav.length, ...NAV.flatMap(n => n.items ? n.items.filter(i => i.k).map(i => ({ ...i, g: n.g, gl: n.l })) : [n]), ...extra); };
window.__icNavSync = navSync; /* يلتقطه سطر إضافات التواصل في آخر الملف */
/* روابط قديمة لصفحات انحذفت أو اندمجت: تتحوّل للصفحة الجديدة بدل صفحة فاضية. [الصفحة, دالة تضبط التبويب] */
const ALIAS = {
  'ic-calendar': ['ic-events', () => setTab('ic-events', 'cal')],
  'ic-entitlements': ['ic-employees', () => setTab('ic-employees', 'ent')],
  /* تخطيط الميزانية وطلب الاعتماد اندمجوا في «إعداد واعتماد الميزانية» (ic-bud.js) */
  'ic-plan': ['ic-budget', () => setTab('ic-budget', '1')], 'ic-request': ['ic-budget', () => setTab('ic-budget', '2')],
  'ic-messages': ['ic-employees'], 'ic-reports': ['ic-dashboard'], 'pr-requests': ['ic-spend'], 'pr-vendors': ['ic-spend']
};
/* رابط بتبويب محدد: #الصفحة~التبويب (مثل #ic-events~cal) */
const routeOf = h => { let r = String(h || '').replace('#', ''); if (!BUDGET_2027_APPROVED && r === 'bud') r = 'home'; const ti = r.indexOf('~'); if (ti > 0) { setTab(r.slice(0, ti), r.slice(ti + 1)); r = r.slice(0, ti); } const a = ALIAS[r]; if (a) { if (a[1]) a[1](); r = a[0]; } return PAGES[r] && !ACC.isHidden(areaOfRoute(r)) && !(ACC.isPageHidden && ACC.isPageHidden(r)) && !(ACC.canSeePage && !ACC.canSeePage(S.uid, r)) ? r : 'home'; };
/* يصحّح الرابط في شريط العنوان للصفحة الجديدة بدون ما يضيف خطوة في سجل المتصفح */
const fixHash = () => { const r = String(location.hash || '').replace('#', ''); if (ALIAS[r] || r.includes('~')) try { history.replaceState(null, '', '#' + S.route); } catch (e) {} };
const NOYEAR = new Set(['new-today', 'follow-up', 'management-report', 'dept-cost', 'cust', 'bud', 'hr-gov', 'sys-users', 'sys-config', 'sys-audit', 'sys-backup', 'ic-import']);

function shell() {
  $('#app').innerHTML = `<div class="app">
    <aside class="side" id="side" aria-label="القائمة">
      <div class="brandbox"><img src="logo.png" alt="قيمة المالية"><span><b>مدار قيمة</b><small>قيمة المالية · الموارد البشرية</small></span><div class="nv-me" id="nvMe"></div></div>
      <nav class="nav" id="nav"></nav>
      <div class="foot" id="sideFoot"></div>
    </aside>
    <div>
      <header class="top">
        <button class="btn sm menu-btn" id="menuB" aria-label="القائمة" aria-controls="side" aria-expanded="false">${ico('menu')}</button>
        <h1 id="topT">…</h1>
        <input class="inp" id="gq" type="search" placeholder="بحث: طلب، فاتورة، موظف، ترخيص…" aria-label="بحث شامل" style="width:min(300px,100%)">
        <a class="vc-orbit-alert is-empty" id="orbitNew" href="#new-today" aria-label="جديدة اليوم في المنصة"><span class="vc-orbit" aria-hidden="true"><span class="vc-dot"></span><span class="vc-sat"></span></span><span class="vc-orbit-label">جديدة اليوم</span><span class="vc-count" id="orbitNewCount">0</span></a>
        <div class="years" id="years" role="tablist" aria-label="السنة"></div>
        <button class="btn sm" id="thB" type="button"></button>
        <div class="who" id="who"></div>
      </header>
      <main class="main" id="main"></main>
    </div></div>`;
  /* حركة القائمة وزر إخفائها على التصميم الحالي نفسه:
     سطح المكتب: الزر يخفي القائمة ويظهرها بانسياب والمحتوى يتسع ويضيق، والحالة تنحفظ على الجهاز.
     الجوال: درج منزلق من اليمين مع خلفية معتمة، وينقفل بالضغط خارجها أو Esc أو اختيار قسم. */
  const side = $('#side'), mb = $('#menuB');
  const scrim = document.createElement('div'); scrim.id = 'sideScrim'; scrim.setAttribute('aria-hidden', 'true');
  document.body.appendChild(scrim);
  const mqMobile = matchMedia('(max-width:900px)');
  const navHidden = () => document.body.classList.contains('nav-hidden');
  const syncMenuBtn = () => {
    const open = mqMobile.matches ? side.classList.contains('open') : !navHidden();
    mb.setAttribute('aria-expanded', String(open));
    mb.setAttribute('aria-label', open ? 'إخفاء القائمة' : 'إظهار القائمة');
    mb.title = open ? 'إخفاء القائمة' : 'إظهار القائمة';
    scrim.classList.toggle('on', mqMobile.matches && side.classList.contains('open'));
  };
  const setSide = open => { side.classList.toggle('open', open); syncMenuBtn();
    if (open) { const c = side.querySelector('[aria-current]'); if (c) c.scrollIntoView({ block: 'nearest' }); } };
  if (lsGet('vc-nav-hidden', '') === '1') document.body.classList.add('nav-hidden');
  syncMenuBtn();
  mb.onclick = e => { e.stopPropagation();
    if (mqMobile.matches) setSide(!side.classList.contains('open'));
    else { document.body.classList.toggle('nav-hidden'); lsSet('vc-nav-hidden', navHidden() ? '1' : '0'); syncMenuBtn(); } };
  scrim.onclick = () => setSide(false);
  document.addEventListener('click', e => { if (mqMobile.matches && side.classList.contains('open') && !side.contains(e.target) && !mb.contains(e.target)) setSide(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && side.classList.contains('open') && $('#modal').hidden) { setSide(false); mb.focus(); } });
  mqMobile.addEventListener ? mqMobile.addEventListener('change', () => { setSide(false); syncMenuBtn(); }) : mqMobile.addListener(() => { setSide(false); syncMenuBtn(); });
  $('#gq').addEventListener('keydown', e => { if (e.key === 'Enter') globalSearch(e.target.value.trim()); });
}
function moveNavTab(nav, previous) {
  const current = nav.querySelector('a[aria-current="page"]');
  if (!previous || !current || !current.offsetHeight ||
      (previous.href === current.getAttribute('href') && !previous.moving) ||
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      matchMedia('(max-width:900px)').matches || document.body.classList.contains('nav-hidden')) return;

  nav.querySelectorAll('.sub').forEach(group => { group.style.animation = 'none'; });
  const target = current.getBoundingClientRect().top - nav.getBoundingClientRect().top;
  const distance = target - previous.top;
  if (Math.abs(distance) < 1 && Math.abs(previous.height - current.offsetHeight) < 1) return;
  const tab = document.createElement('div');
  tab.className = 'nav-ind';
  tab.setAttribute('aria-hidden', 'true');
  nav.appendChild(tab);
  nav.classList.add('flowing');
  const duration = Math.min(460, 320 + Math.abs(distance) * 0.25);
  const stretch = Math.min(40, Math.abs(distance) * 0.34);
  const navTop = nav.getBoundingClientRect().top;
  const items = Array.from(nav.querySelectorAll('a,button.grp'))
    .filter(item => item.offsetHeight)
    .map(item => ({item, center: item.getBoundingClientRect().top - navTop + item.offsetHeight / 2}));
  const start = performance.now();
  function frame(now) {
    if (tab.parentNode !== nav || !nav.isConnected) return;
    const t = Math.min(1, Math.max(0, (now - start) / duration));
    if (t === 1 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      tab.remove();
      nav.classList.remove('flowing');
      items.forEach(({item}) => item.classList.remove('over-tab'));
      return;
    }
    const progress = 1 - Math.pow(1 - t, 3) * Math.cos(t * 2.1);
    const extra = stretch * Math.pow(Math.sin(Math.PI * t), 2);
    const top = previous.top + distance * progress - (distance < 0 ? extra : 0);
    const height = previous.height + (current.offsetHeight - previous.height) * progress + extra;
    tab.style.transform = 'translateY(' + top + 'px)';
    tab.style.height = height + 'px';
    items.forEach(({item, center}) => item.classList.toggle('over-tab', center >= top && center <= top + height));
    requestAnimationFrame(frame);
  }
  frame(start);
}

function renderNav() {
  const r = S.route;
  const activeGroup = NAV.find(n => n.items?.some(i => i.k === r))?.g;
  if (S.navRoute !== r) {
    S.navRoute = r;
    if (activeGroup) S.navGroup = activeGroup;
  }
  const nav = $('#nav');
  const previousLink = nav.querySelector('a[aria-current="page"]');
  const movingTab = nav.querySelector('.nav-ind');
  const source = movingTab || previousLink;
  const previous = previousLink && source.offsetHeight ? {
    href: previousLink.getAttribute('href'),
    moving: !!movingTab,
    top: source.getBoundingClientRect().top - nav.getBoundingClientRect().top,
    height: source.offsetHeight
  } : null;
  nav.classList.remove('flowing');
  const a = i => i.sep ? `<div class="nav-sep" role="presentation">${esc(i.sep)}</div>` : i.href ? `<a href="${esc(i.href)}"${i.external ? ` target="_blank" rel="noopener noreferrer" title="${esc((i.d ? i.d + ' — ' : '') + 'يفتح في تبويب جديد')}"` : ''}>${ico(i.i)}<span>${esc(i.l)}</span><span class="ext" aria-hidden="true"${i.external ? ' style="margin-inline-start:2px"' : ''}>↗</span>${i.external ? '<span class="sr-only" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">(يفتح في تبويب جديد)</span>' : ''}</a>`
    : `<a href="#${i.k}" ${r === i.k ? 'aria-current="page"' : ''} title="${esc(i.d || '')}">${ico(i.i)}<span>${esc(i.l)}</span></a>`;
  $('#nav').innerHTML = NAV.map(n => {
    if (!n.items) return a(n);
    if (n.g === 'sys' && !S.isOwner) return '';
    if (ACC.isHidden(AREA_OF_GROUP[n.g])) return '';
    const open = S.navGroup === n.g;
    return `<button class="grp${activeGroup === n.g ? ' current-section' : ''}" data-grp="${n.g}" aria-expanded="${open}">${esc(n.l)}<span class="pm">${open ? '−' : '+'}</span></button>
      <div class="sub" ${open ? '' : 'hidden'}>${n.items.filter(i => !(i.k && ACC.isPageHidden && ACC.isPageHidden(i.k)) && !(i.k && ACC.canSeePage && !ACC.canSeePage(S.uid, i.k))).map(a).join('')}</div>`;
  }).join('');
  $$('#nav .grp').forEach(b => b.onclick = () => {
    const key = b.dataset.grp;
    S.navGroup = S.navGroup === key ? '' : key;
    lsSet('vc-hr-group', S.navGroup);
    renderNav();
    $('#nav [data-grp="' + key + '"]')?.focus({preventScroll:true});
  });
  $$('#nav a').forEach(x => x.addEventListener('click', () => { $('#side').classList.toggle('open', false);
    const sc = document.getElementById('sideScrim'); if (sc) sc.classList.remove('on');
    $('#menuB').setAttribute('aria-expanded', String(!matchMedia('(max-width:900px)').matches && !document.body.classList.contains('nav-hidden'))); }));
  moveNavTab(nav, previous);
  /* بطاقة المستخدم أعلى القائمة: أول حرف من الاسم، والاسم، والإيميل */
  const me = $('#nvMe');
  if (me && S.uid) { const nm = (ACC.nameOf && ACC.nameOf(S.uid)) || S.uid.split('@')[0]; me.innerHTML = `<div class="nv-av" aria-hidden="true">${esc([...nm][0] || '')}</div><b>${esc(nm)}</b><small>${esc(S.uid)}</small>`; }
  const ap = currentApproved(S.year), y = ap ? icYear(S.year) : null;
  const avail = ap ? num(ap.amount) - y.byB[ap.id].spent - y.byB[ap.id].committed : null;
  const X = DASH(), cu = X && X.custody();
  $('#sideFoot').innerHTML = (ap ? `<div>المتاح — ${esc(ap.label || 'ميزانية التواصل')}</div><div style="font-size:18px;font-weight:700;color:var(--ink)" class="num">${fmt(avail)} <small style="font-size:12px;color:var(--muted)">ريال</small></div>`
    : `<div>لا توجد ميزانية تواصل معتمدة لسنة ${S.year}</div>`) +
    (cu ? `<div style="margin-top:8px">رصيد ${esc(cu.name)}</div><div style="font-size:18px;font-weight:700;color:var(--ink)" class="num">${fmt(cu.balance)} <small style="font-size:12px;color:var(--muted)">ريال</small></div>` : '');
}
function renderTop() {
  const orbit = $('#orbitNew');
  if (orbit) {
    const fresh = platformNewToday();
    orbit.classList.toggle('is-empty', !fresh.length);
    orbit.setAttribute('aria-label', fresh.length ? `جديدة اليوم في المنصة: ${fresh.length}` : 'لا جديد اليوم في المنصة');
    orbit.title = orbit.getAttribute('aria-label');
    const oc = $('#orbitNewCount'); if (oc) oc.textContent = fresh.length;
  }
  const n = allNav.find(x => x.k === S.route);
  $('#topT').textContent = S.route === 'new-today' ? 'جديدة اليوم' : S.route === 'management-report' ? 'تصدير تقرير الإدارة' : n ? n.l : (DPAGE[S.route] || ['اللوحة الرئيسية'])[0];
  const yb = $('#years'); yb.hidden = NOYEAR.has(S.route);
  yb.innerHTML = years().map(y => `<button role="tab" aria-selected="${y === S.year}" class="${y === S.year ? 'on' : ''}" data-y="${y}">${y}</button>`).join('');
  $$('#years button').forEach(b => b.onclick = () => { S.year = Number(b.dataset.y); lsSet('vc-hr-year', S.year); S.calMonth = null; render(); });
  $('#who').innerHTML = `<span class="t"><b>${esc(who(S.uid))}</b><small>${esc(ROLES[role()])}</small></span><button class="btn sm" id="outB" title="خروج" aria-label="خروج">${ico('out')}</button>`;
  $('#outB').onclick = () => DASH() && DASH().logout();
  themeSwitch();
}
/* مفتاح الوضع الغامق «الشيش»: نافذة شيشها ينسكر لما يتحول للغامق، وخطوط ضوء الشمس في الخلفية تخف وتختفي.
   التنسيق في vc-blinds.css و vc-sun.css. الاختيار ينحفظ في vc-theme مثل قبل، و«تقليل الحركة» يبدّل مباشرة. */
function themeSwitch() {
  const root = document.documentElement, th = $('#thB'); if (!th) return;
  const isDark = () => (root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
  if (!document.getElementById('vcSun')) {
    root.dataset.sun = isDark() ? 'off' : 'on';
    const sun = document.createElement('div'); sun.id = 'vcSun'; sun.className = 'vc-sun'; sun.setAttribute('aria-hidden', 'true'); document.body.appendChild(sun);
  }
  if (!th.classList.contains('vc-blinds')) {
    th.classList.add('vc-blinds'); th.setAttribute('role', 'switch'); th.setAttribute('aria-label', 'الوضع الغامق');
    th.innerHTML = `<span class="vb-win" aria-hidden="true">${'<i></i>'.repeat(5)}</span><span class="vb-knob" aria-hidden="true">${ico('sun', 'vb-sun')}${ico('moon', 'vb-moon')}</span>`;
    th.onclick = () => {
      if (th.dataset.busy) return;
      const toDark = !isDark(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const apply = () => { root.dataset.theme = toDark ? 'dark' : 'light'; lsSet('vc-theme', root.dataset.theme); themeSwitch(); };
      const flip = () => { if (!still && document.startViewTransition) document.startViewTransition(apply); else apply(); };
      th.setAttribute('aria-checked', String(toDark)); th.title = toDark ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الغامق';
      if (still) { root.dataset.sun = toDark ? 'off' : 'on'; apply(); return; }
      th.dataset.busy = '1';
      if (toDark) { root.dataset.sun = 'off'; setTimeout(() => { flip(); delete th.dataset.busy; }, 420); }
      else { flip(); setTimeout(() => { root.dataset.sun = 'on'; delete th.dataset.busy; }, 150); }
    };
  }
  if (th.dataset.busy) return; /* أثناء الحركة لا ترجّع المفتاح لحالته القديمة لو انرسم الشريط */
  const dark = isDark();
  th.setAttribute('aria-checked', String(dark)); th.title = dark ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الغامق';
}
let renderQ = false;
function schedule() { S.ver++; if (renderQ) return; renderQ = true; requestAnimationFrame(() => { renderQ = false; if (S.ready) render(); }); }
/* الكلمة الجانبية المنقطة: اسم القسم بخط كبير على يسار الصفحة (ديكور فقط، التنسيق في vc-bento.css) */
const SIDE_WORD = { home: 'الرئيسية', 'follow-up': 'المتابعة', 'new-today': 'اليوم', 'management-report': 'التقارير', 'hr-gov': 'الالتزامات',
  proc: 'المشتريات', kpi: 'المؤشرات', vend: 'الموردون', prices: 'الأسعار', cust: 'العهدة', 'dept-cost': 'الإدارات', bud: 'الميزانية',
  'ben-training': 'التدريب', 'ben-onboarding': 'الانضمام' };
function sideWord() {
  let el = document.getElementById('vcWord');
  if (!el) { el = document.createElement('div'); el.id = 'vcWord'; el.className = 'vc-word'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); }
  const r = S.route || 'home', w = SIDE_WORD[r] || (r.startsWith('ic-') ? 'التواصل' : r.startsWith('sys-') ? 'النظام' : 'مدار قيمة');
  if (el.textContent !== w) { el.textContent = w; el.style.setProperty('--len', [...w.replace(/\s/g, '')].length); }
  if (!document.querySelector('.vc-wm')) { const m = document.createElement('div'); m.className = 'vc-wm'; m.setAttribute('aria-hidden', 'true'); document.body.appendChild(m); }
  document.body.classList.add('has-word');
  document.body.dataset.route = r; // لتنسيق خاص بكل قسم (مثل «جلد» المشتريات في vc-helio.css)
}
function render() {
  if (!S.ready || !$('#main')) return;
  sideWord();
  const ae = document.activeElement, keep = ae && ae.id && $('#main').contains(ae) ? { id: ae.id, s: ae.selectionStart, e: ae.selectionEnd } : null;
  charts.splice(0).forEach(ro => ro.disconnect());
  renderNav(); renderTop();
  const p = PAGES[S.route] || PAGES.home;
  let html;
  try { html = p.html(); } catch (e) { console.error(e); html = `<div class="banner bad">حدث خطأ في عرض هذه الصفحة. تجربة صفحة أخرى أو تحديث الصفحة.</div>`; }
  const slow = S.slow ? `<div class="banner warn">${ico('alert')}<span>تعذّر الوصول إلى بعض بيانات التواصل الداخلي. التأكد من تحديث قواعد Firebase.</span></div>` : '';
  const ar = areaOfRoute(S.route), ro = !!ar && ar !== 'sys' && !ACC.can(S.uid, ar);
  document.body.classList.toggle('vc-ro', ro);
  const roBar = ro ? `<div class="banner info vc-ro-bar">${ico('shield')}<span><b>عرض فقط.</b> التعديل في قسم ${esc(ACC.names[ar] || '')} لـ ${esc(ACC.editorsOf(ar).join('، ') || '—')}.</span></div>` : '';
  const routeChanged = render._route !== undefined && render._route !== S.route;
  render._route = S.route;
  $('#main').innerHTML = slow + roBar + html;
  if (routeChanged && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    $('#main').classList.remove('page-enter'); void $('#main').offsetWidth; $('#main').classList.add('page-enter');
  }
  $('#main')._act = {};
  try { p.mount && p.mount($('#main')); } catch (e) { console.error(e); }
  if (keep) { const el = document.getElementById(keep.id); if (el) { el.focus(); try { el.setSelectionRange(keep.s, keep.e); } catch (e) {} } }
}
window.addEventListener('hashchange', () => { S.route = routeOf(location.hash); fixHash(); render(); window.scrollTo({ top: 0 }); });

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
const pageTabs = (page, tabs, cur) => `<div class="seg" role="tablist" aria-label="عرض الصفحة" style="margin-bottom:14px">${tabs.map(([k, l]) => `<button role="tab" type="button" aria-selected="${k === cur}" class="${k === cur ? 'on' : ''}" data-act="pgTab" data-id="${k}">${esc(l)}</button>`).join('')}</div>`;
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
   صفحات مدار قيمة (المشتريات، المؤشرات، العهدة، والميزانية عند اعتمادها) — بياناتها من dashboard.html
   ===================================================================== */
const KICO = { home: ['cart', 'list', 'clock', 'chart', 'wallet', 'coin'], proc: ['cart', 'list', 'clock', 'chart'], cust: ['wallet', 'chart', 'coin', 'clock'], bud: ['coin', 'chart', 'wallet', 'store', 'list', 'clock'] };
function kicons(root, k) { const ks = KICO[k] || ['chart']; $$('.kpi', root).forEach((el, i) => { if (!el.querySelector('.ico')) el.insertAdjacentHTML('afterbegin', `<span class="ico">${ico(ks[i % ks.length])}</span>`); }); }
const DPAGE = {
  proc: ['لوحة المشتريات', 'الطلبات والأوامر والصرف حسب الشهر والإدارة', 1],
  prices: ['سجل أسعار الأصناف', 'آخر سعر وأقل سعر والمورد لكل صنف، من أوامر الشراء · يفيد في التفاوض', 0],
  vend: ['أداء الموردين', 'التسليم في الموعد والعيوب وحجم التعامل لكل مورد، من أوامر الموقع وسجل ملف المتابعة', 1],
  kpi: ['مؤشرات الأداء', 'قياس سنوي تراكمي يتحدث مع كل طلب أو استلام أو اتفاقية · مشتريات العهدة خارج المؤشرات', 1],
  cust: ['العهدة', 'الرصيد والحركات وتصدير نموذج الصندوق النثري', 0],
  bud: ['ميزانية 2027', 'المصروف الفعلي مقابل ميزانية المشتريات والتشغيل', 0]
};
const dashBody = k => { const X = DASH(); if (!X) return ''; X.D.year = X.D.ky = S.year;
  return (X.D.err ? `<div class="warnbox" style="margin-bottom:14px">${esc(X.D.err)}</div>` : '') + (X.ready() ? X.views[k]() : '<div class="empty">جارٍ تحميل البيانات…</div>'); };
for (const [k, [t, sub, yr]] of Object.entries(DPAGE)) PAGES[k] = {
  html() { const rb = (k === 'proc' || k === 'cust') ? `<button class="btn keep" id="mrep">${ico('file')}${k === 'cust' ? 'تقرير العهدة الشهري' : 'التقرير الشهري'}</button>` : '';
    /* لوحة المشتريات تاخذ نفس فلتر الفترة المستخدم في صفحات التواصل (السنة، النصف، الربع، الشهر)، وينحفظ أثناء التنقل */
    const P = window.ICP, per = k === 'proc' && P ? P.getPer() : '';
    const psel = k === 'proc' && P ? P.perSel(per, 'f_proc_per') : '';
    return head(t + (yr ? ' · ' + (per && P ? P.perLabel(S.year, per) : S.year) : ''), sub, psel + rb + (k === 'proc' ? `<a class="btn" href="index.html#requests">${ico('cart')}فتح مكتب المشتريات</a>` : '')) + dashBody(k); },
  mount(root) { const X = DASH(); if (X && X.ready()) { X.bind(); kicons(root, k); } const r = $('#mrep', root); if (r) r.onclick = () => monthRepDlg(k === 'cust' ? 'cust' : 'proc');
    const ps = $('[data-per]', root); if (ps && window.ICP) ps.addEventListener('change', () => { window.ICP.setPer(ps.value); render(); }); }
};

/* =====================================================================
   يحتاج متابعة: قائمة عمل واحدة للفريق كله، دون إسناد شخصي.
   مدد المشتريات بأيام العمل من proc-common.js، والبنود الحكومية
   بأيام تقويمية كما هي لأن تاريخ الانتهاء القانوني لا يتأجل بالويكند.
   ===================================================================== */
const FOLLOW_PRI = { urgent: ['عاجل', 'bad'], warn: ['قريب من الهدف', 'warn'], normal: ['متابعة', 'mut'], info: ['معلومة', 'mut'] };
/* كرت تنبيهات الرئيسية: أهم 5 بس، الأحمر ثم الأصفر ثم المعلومات (الترتيب داخل كل لون يبقى زي ما هو)، والباقي في «يحتاج متابعة» */
const HOME_AL_MAX = 5, AL_RANK = { bad: 0, warn: 1, info: 2 };
const topAlerts = (list, n = HOME_AL_MAX) => list.map((a, i) => [a, i]).sort((p, q) => ((AL_RANK[p[0][0]] ?? 1) - (AL_RANK[q[0][0]] ?? 1)) || p[1] - q[1]).slice(0, n).map(x => x[0]);
/* «يحتاج متابعة»: كل طلب أو أمر أو بند يطلع مرة وحدة. لو له أكثر من سبب (مثلًا تأخر توقيع ومشكلة مطابقة) تنجمع في سطر واحد بأعلى أولوية */
function mergeFollow(items) {
  const rank = { urgent: 0, warn: 1, normal: 2, info: 3 }, by = new Map(), out = [];
  for (const x of items) {
    const k = x.href || (x.act ? x.act + ':' + x.id : '') || (x.type + ':' + x.title);
    const ex = by.get(k);
    if (!ex) { const c = { ...x, _d: [x.detail] }; by.set(k, c); out.push(c); continue; }
    if (!ex._d.includes(x.detail)) ex._d.push(x.detail);
    if ((rank[x.priority] ?? 2) < (rank[ex.priority] ?? 2)) ex.priority = x.priority;
    ex.sortAge = Math.max(ex.sortAge || 0, x.sortAge || 0); if (x.age != null) ex.age = Math.max(ex.age || 0, x.age);
    if (x.due && (!ex.due || x.due < ex.due)) ex.due = x.due;
  }
  return out.map(x => { const { _d, ...r } = x; return { ...r, detail: _d.filter(Boolean).join(' · ') }; });
}
function followItems() {
  const out = [], X = DASH(), t = today();
  const rank = { urgent: 0, warn: 1, normal: 2, info: 3 };
  if (X && X.ready()) {
    (X.D.prs || []).forEach(p => {
      if (PROC.isNewToday(p)) out.push({ type: 'proc', typeLabel: 'مشتريات', priority: 'normal', title: PROC.displayNo(p),
        detail: 'طلب جديد وصل اليوم ولم يُفتح بعد', meta: p.dept || '', href: PROC.prLink(p.id), age: 0, due: '', sortAge: 0 });
      const st = PROC.prStage(p); if (!st) return;
      // الاعتماد يظهر عند الاقتراب من الهدف أو تجاوزه؛ المعتمد يظهر دائمًا حتى يُصدر أمره، والموقوف يظهر كمعلومة بتاريخ متابعته
      if (st.key === 'approval' && !st.onHold && !st.late && !st.near) return;
      out.push({ type: 'proc', typeLabel: 'مشتريات', priority: st.priority, title: PROC.displayNo(p), detail: PROC.stageText(st),
        meta: [p.dept, p.purpose].filter(Boolean).join(' · '), href: PROC.prLink(p.id), age: st.age, due: st.holdUntil || '', sortAge: st.age || 0 });
    });
    (X.D.pos || []).forEach(o => {
      const act = PROC.poAction(o);
      if (act) out.push({ type: 'proc', typeLabel: 'مشتريات', priority: act.priority, title: PROC.displayNo(o),
        detail: PROC.actionText(o),
        meta: [o.vendorName, o.dept].filter(Boolean).join(' · '), href: PROC.poLink(o.id), age: act.primary.age,
        due: act.primary.due || act.delivery || '', sortAge: act.primary.overdue || act.primary.age || 0 });
      // مشكلات المطابقة الثلاثية المهمة فقط؛ غياب الفاتورة والسداد لهما مرحلتهما أعلاه فلا يتكرر التنبيه
      PROC.matchFollowIssues(o, X.D.pos).forEach(i => {
        out.push({ type: 'match', typeLabel: 'مطابقة ثلاثية', priority: i.severity === 'bad' ? 'urgent' : 'warn',
          title: PROC.displayNo(o), detail: i.text,
          meta: [o.vendorName, o.dept].filter(Boolean).join(' · '), href: PROC.poLink(o.id), due: '', sortAge: 0 });
      });
    });
  }
  (D.hr_gov_expiry || []).forEach(r => {
    const lvl = govAlertLevel(r); if (!lvl) return;
    out.push({ type: 'gov', typeLabel: 'حكومي', priority: lvl, title: r.title || 'بند حكومي',
      detail: 'الانتهاء ' + (r.expiryDate || '—') + ' · ' + govDueText(r) + ' (أيام تقويمية)',
      meta: [GOV_CAT[r.category] || r.category, r.agency].filter(Boolean).join(' · '), href: '#hr-gov', due: r.expiryDate || '', sortAge: -(govDays(r) || 0) });
  });
  (D.ic_events || []).filter(e => e.needsProc === 'yes' && e.status === 'planned' && e.date >= t && daysBetween(t, e.date) <= 14 &&
    !eventHasRealRequest(e.id, X ? X.D.prs : []))
    .forEach(e => {
      const d = daysBetween(t, e.date);
      out.push({ type: 'ic', typeLabel: 'فعاليات وتواصل', priority: d <= 3 ? 'urgent' : d <= 7 ? 'warn' : 'info',
        title: e.name || 'فعالية', detail: 'فعالية قريبة بدون طلب شراء · ' + e.date + ' (بعد ' + d + ' يوم)',
        meta: e.type || e.dept || '', act: 'ev', id: e.id, due: e.date, sortAge: -d });
    });
  (D.pr_requests || []).filter(p => p.status === 'submitted').forEach(p => {
    const age = p.date ? PROC.businessDaysBetween(p.date, t) : null;
    out.push({ type: 'ic', typeLabel: 'فعاليات وتواصل', priority: age != null && age > 3 ? 'urgent' : age != null && age >= 2 ? 'warn' : 'normal',
      title: p.title || 'طلب شراء تواصل', detail: 'طلب تواصل بانتظار الاعتماد' + (age == null ? '' : ' · ' + age + ' يوم عمل من هدف 3'),
      meta: [p.dept, p.vendor].filter(Boolean).join(' · '), act: 'icpr', id: p.id, age, due: p.date || '', sortAge: age || 0 });
  });
  return mergeFollow(out).sort((a, b) => (rank[a.priority] - rank[b.priority]) || (b.sortAge - a.sortAge) ||
    String(a.due || '9999').localeCompare(String(b.due || '9999')) || String(a.title).localeCompare(String(b.title), 'ar'));
}
PAGES['follow-up'] = {
  html() {
    const pg = 'follow-up', all = followItems();
    const ty = F(pg, 'ty'), pr = F(pg, 'pr'), q = F(pg, 'q');
    const rows = all.filter(x => (!ty || x.type === ty) && (!pr || x.priority === pr) && match(q, x.title, x.detail, x.meta, x.typeLabel));
    const cnt = k => all.filter(x => x.priority === k).length;
    const chip = p => `<span class="chip ${FOLLOW_PRI[p][1]}">${FOLLOW_PRI[p][0]}</span>`;
    const open = x => x.href
      ? `<a class="btn sm" href="${esc(x.href)}">فتح السجل</a>`
      : `<button class="btn sm" data-act="${esc(x.act)}" data-id="${esc(x.id)}">فتح السجل</button>`;
    return head('يحتاج متابعة', 'قائمة عمل الفريق كله مرتبة بالأولوية. مدد المشتريات بأيام العمل بدون الجمعة والسبت، والانتهاءات الحكومية بأيام تقويمية.') +
      `<div class="grid g4">
        ${stat({ icon: 'alert', val: cnt('urgent'), lbl: 'عاجل / متأخر', tone: cnt('urgent') ? 'bad' : '' })}
        ${stat({ icon: 'clock', val: cnt('warn'), lbl: 'قريب من الهدف' })}
        ${stat({ icon: 'list', val: cnt('normal'), lbl: 'متابعة عادية' })}
        ${stat({ icon: 'bell', val: cnt('info'), lbl: 'معلومة (منها السداد والموقوف)' })}
      </div>
      <div class="filters" style="margin-top:14px">${search(pg, 'بحث برقم أو اسم أو مرحلة')}
        ${sel(pg, 'ty', [['proc', 'مشتريات'], ['match', 'مطابقة ثلاثية'], ['gov', 'حكومي'], ['ic', 'فعاليات وتواصل']], 'كل الأنواع')}
        ${sel(pg, 'pr', Object.entries(FOLLOW_PRI).map(([k, v]) => [k, v[0]]), 'كل الأولويات')}</div>
      <section class="card">${table([
        { h: 'الأولوية', v: x => chip(x.priority), nw: 1 },
        { h: 'النوع', v: x => `<span class="chip mut">${esc(x.typeLabel)}</span>`, nw: 1 },
        { h: 'السجل', v: x => `<b>${esc(x.title)}</b>${x.meta ? `<div class="hint">${esc(x.meta)}</div>` : ''}` },
        { h: 'المرحلة والعمر', v: x => esc(x.detail) },
        { h: '', v: open, nw: 1 }
      ], rows, { empty: 'ما فيه شي يحتاج متابعة بهذه الفلاتر' })}</section>
      <p class="hint" style="margin-top:10px">الأهداف: الاعتماد 3 أيام عمل، إصدار أمر الشراء 3، توقيع المعتمد يومان، الاستلام بتاريخه المطلوب، الفاتورة بعد الاستلام 7 أيام عمل. المفوتر بانتظار السداد معلومة فقط ولا يُحسب متأخرًا.</p>`;
  },
  mount(root) {
    bindFilters(root, 'follow-up');
    onAct(root, { ev: id => evDetail(id), icpr: id => prView(id) });
  }
};

/* =====================================================================
   جديدة اليوم: جديد المنصة كلها، لا طلبات الشراء فقط.
   يُحتسب ما وصل اليوم بتوقيت الرياض وله تاريخ إنشاء موثوق ويحتاج
   انتباه الفريق، أو لم يُفتح بعد حيث توجد حالة فتح (طلبات الشراء).
   يُستثنى المستورد دفعة واحدة وبلا تاريخ إنشاء، وبيانات الإعداد
   (الميزانيات والبنود والقوالب والموردون والاتفاقيات والالتزامات)
   حتى لا يغرق العداد. لا تُسجَّل هوية من فتح أي سجل.
   ===================================================================== */
const stampDay = v => {
  if (v == null || v === '') return '';
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const d = new Date(v);
  if (isNaN(d)) return '';
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
};
const isImportedRec = r => !!(r && (r.imported || r.importedAt || r.src === 'import'));
const arrivedToday = (r, field = 'createdAt') => !!r && !isImportedRec(r) && stampDay(r[field]) === today();
function platformNewToday() {
  const out = [], X = DASH();
  const add = (group, title, meta, href, act, id, key, mine) => out.push({ group, title: title || 'سجل جديد', meta: meta || '', href: href || '', act: act || '', id: id || '', key: key || '', mine: !!mine });
  const myUid = X && X.D && X.D.user ? X.D.user.uid : '';
  if (X && X.ready() && window.PROC) {
    PROC.newToday(X.D.prs || []).forEach(p => add('المشتريات', PROC.displayNo(p), p.dept || 'طلب شراء لم يُفتح', PROC.prLink(p.id), '', p.id, 'pr:' + p.id, !!myUid && p.requesterId === myUid));
    /* تقييم الموظف يوصل تنبيهه لفريق المشتريات بس (اللي يعدّلون المشتريات في access.js) */
    (ACC.can(S.uid, 'proc') ? (X.D.evals || []) : []).filter(e => arrivedToday(e, 'at'))
      .forEach(e => add('المشتريات', 'تقييم موظف وصل', [e.prNo, e.overall ? e.overall + '/5' : ''].filter(Boolean).join(' · '), PROC.prLink(e.prId || e.id), '', e.id, 'eval:' + e.id, false));
    (X.D.ctx || []).filter(t => arrivedToday(t) && (t.type === 'exp' || t.type === 'fin') && !t.icDupOf)
      .forEach(t => add('العهدة', t.desc || 'حركة عهدة', [t.cat, fmt(t.amount) + ' ريال'].filter(Boolean).join(' · '), '#cust', '', t.id, 'ctx:' + t.id, !!S.uid && t.createdBy === S.uid));
  }
  (D.ic_requests || []).filter(r => arrivedToday(r) && ['draft', 'approved', 'awaiting_payment'].includes(r.status) && !r.custId && !r.poId)
    .forEach(r => add('التواصل الداخلي', r.title || 'حركة صرف', [IC_ST[r.status], fmt(r.amount) + ' ريال'].filter(Boolean).join(' · '), '', 'icreq', r.id, 'icreq:' + r.id, !!S.uid && r.createdBy === S.uid));
  (D.pr_requests || []).filter(p => arrivedToday(p) && p.status === 'submitted')
    .forEach(p => add('التواصل الداخلي', p.title || 'طلب شراء تواصل', p.dept || 'بانتظار الاعتماد', '', 'icpr', p.id, 'icpr:' + p.id, !!S.uid && p.createdBy === S.uid));
  (D.ic_events || []).filter(e => arrivedToday(e) && e.status === 'planned')
    .forEach(e => add('الفعاليات', e.name || 'فعالية', e.date || '', '', 'ev', e.id, 'ev:' + e.id, !!S.uid && e.createdBy === S.uid));
  (D.ic_employees || []).filter(e => arrivedToday(e))
    .forEach(e => add('الموظفون', e.name || 'موظف جديد', e.dept || '', '#ic-employees', '', e.id, 'emp:' + e.id, !!S.uid && e.createdBy === S.uid));
  (D.tr_responses || []).filter(r => r.src === 'online' && arrivedToday(r, 'at'))
    .forEach(r => add('التدريب', r.name || 'تقييم تدريب', 'وصل من رابط التقييم', '#ben-training', '', r.id, 'tr:' + r.id, false));
  (D.onb_responses || []).filter(r => r.src === 'online' && arrivedToday(r, 'at'))
    .forEach(r => add('الانضمام', r.name || 'رد استبيان انضمام', 'وصل من رابط الاستبيان', '#ben-onboarding', '', r.id, 'onbr:' + r.id, false));
  (D.onb_hires || []).filter(h => arrivedToday(h))
    .forEach(h => add('الانضمام', h.name || 'موظف جديد', h.dept || '', '#ben-onboarding', '', h.id, 'hire:' + h.id, !!S.uid && h.createdBy === S.uid));
  return out;
}
PAGES['new-today'] = {
  html() {
    const items = platformNewToday();
    const groups = [...new Set(items.map(x => x.group))];
    const open = x => x.href ? `<a class="btn sm" href="${esc(x.href)}">فتح</a>` : `<button class="btn sm" data-act="${esc(x.act)}" data-id="${esc(x.id)}">فتح</button>`;
    return head('جديدة اليوم', '') + (items.length ? groups.map(g => {
      const rows = items.filter(x => x.group === g);
      return `<section class="card" style="margin-bottom:14px"><div class="card-h"><h3>${esc(g)}<small>${rows.length}</small></h3></div>
        ${table([{ h: 'السجل', v: x => `<b>${esc(x.title)}</b>${x.meta ? `<div class="hint">${esc(x.meta)}</div>` : ''}` }, { h: '', v: open, nw: 1 }], rows)}</section>`;
    }).join('') : '<section class="card"><div class="empty">لا جديد اليوم</div></section>');
  },
  mount(root) { onAct(root, { ev: id => evDetail(id), icpr: id => prView(id), icreq: id => icReqForm(D.ic_requests.find(r => r.id === id)) }); }
};

/* =====================================================================
   ملخص اليوم وتصدير تقرير الإدارة
   أرقام الملخص من بيانات المنصة الحالية فقط، دون أسماء مسؤولين.
   مدد المشتريات بأيام العمل من proc-common.js، والانتهاءات الحكومية
   بأيام تقويمية). تقييم عملية الشراء داخلي في المنصة ويدخل التقرير،
   ورضا الانضمام الداخلي يظهر بملخص دون أسماء.
   ===================================================================== */
function morningItems() {
  const X = DASH(), t = today();
  const prs = X && X.ready() ? (X.D.prs || []) : [];
  const pos = X && X.ready() ? (X.D.pos || []) : [];
  const fresh = platformNewToday();
  const freshIds = new Set(window.PROC ? PROC.newToday(prs).map(p => p.id) : []);
  const awaiting = prs.filter(p => p.status === 'new' && !freshIds.has(p.id)); // الجديدة اليوم تظهر مرة واحدة في تنبيه نقطة مدار
  const lateKeys = new Set(), signature = [], invoice = [];
  prs.forEach(p => { const st = PROC.prStage(p); if (st && st.late) lateKeys.add('pr:' + p.id); });
  pos.forEach(o => PROC.poStages(o).forEach(st => {
    if (st.late) lateKeys.add('po:' + o.id);
    if (st.key === 'signature') signature.push(o);
    if (st.key === 'invoice') invoice.push(o);
  }));
  const gov = govSort((D.hr_gov_expiry || []).filter(r => govAlertLevel(r)));
  const events = (D.ic_events || []).filter(e => e.needsProc === 'yes' && e.status === 'planned' && e.date >= t && daysBetween(t, e.date) <= 14 &&
    !eventHasRealRequest(e.id, prs))
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  return [
    { key: 'fresh', icon: 'bell', label: 'جديدة اليوم', count: fresh.length, href: '#new-today',
      detail: fresh.length ? 'جديد المنصة اليوم' : 'لا جديد اليوم', tone: fresh.length ? 'info' : 'mut' },
    { key: 'approval', icon: 'list', label: 'بانتظار الاعتماد', count: awaiting.length, href: '#follow-up',
      detail: awaiting.length ? 'طلبات أخرى بحالة جديد، غير الجديدة اليوم' : 'لا طلبات أخرى بانتظار الاعتماد', tone: awaiting.length ? 'warn' : 'mut' },
    { key: 'late', icon: 'alert', label: 'متأخرات المشتريات', count: lateKeys.size, href: '#follow-up',
      detail: lateKeys.size ? 'تجاوزت هدف المرحلة بأيام العمل' : 'لا متأخرات عن أهداف المراحل', tone: lateKeys.size ? 'bad' : 'mut' },
    { key: 'signature', icon: 'doc', label: 'بانتظار التوقيع', count: signature.length, href: '#follow-up',
      detail: signature.length ? 'أوامر بانتظار توقيع مسؤول المشتريات أو الاعتماد' : 'لا أوامر بانتظار التوقيع', tone: signature.length ? 'warn' : 'mut' },
    { key: 'invoice', icon: 'file', label: 'بانتظار فاتورة', count: invoice.length, href: '#follow-up',
      detail: invoice.length ? 'مستلمة ولم تُسجل فاتورتها' : 'لا أوامر مستلمة بلا فاتورة', tone: invoice.length ? 'warn' : 'mut' },
    { key: 'gov', icon: 'shield', label: 'انتهاءات حكومية قريبة', count: gov.length, href: '#hr-gov',
      detail: gov.length ? `${gov[0].title || 'بند حكومي'} · ${gov[0].expiryDate || ''}` : 'لا انتهاءات ضمن مهلة التنبيه', tone: gov.some(r => govAlertLevel(r) === 'urgent') ? 'bad' : gov.length ? 'warn' : 'mut' },
    { key: 'events', icon: 'cal', label: 'فعاليات قريبة بلا طلب', count: events.length, href: '#follow-up',
      detail: events.length ? `${events[0].name || 'فعالية'} · ${events[0].date || ''}` : 'لا فعاليات خلال 14 يومًا بلا طلب', tone: events.length ? 'warn' : 'mut' }
  ];
}
function morningSummaryHtml() {
  // عنصر واحد في الرئيسية يجمع تنبيه الطلبات الجديدة وملخص اليوم، دون تكرار
  const order = ['late', 'gov', 'approval', 'signature', 'invoice', 'events'];
  const all = morningItems();
  const fresh = all.find(x => x.key === 'fresh');
  const items = all.filter(x => x.key !== 'fresh' && x.count > 0)
    .sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  const orbit = fresh && fresh.count ? `<a class="vc-orbit-alert vc-merged-orbit" href="${esc(fresh.href)}" aria-label="جديدة اليوم في المنصة: ${fresh.count}" title="${esc(fresh.detail)}"><span class="vc-orbit" aria-hidden="true"><span class="vc-dot"></span><span class="vc-sat"></span></span><span class="vc-orbit-label">جديدة اليوم</span><span class="vc-count">${fresh.count}</span></a>` : '';
  const chips = items.map(x => `<a class="vc-morning-chip ${x.tone}" href="${esc(x.href)}" title="${esc(x.detail)}">${ico(x.icon)}<span>${esc(x.label)}</span><b>${x.count}</b></a>`).join('');
  return `<section class="card vc-morning vc-morning-compact vc-merged-today" aria-label="متابعة اليوم">
    <div class="card-h"><h3><span class="ico">${ico('clock')}</span>متابعة اليوم<small>${esc(dateAr(today()))}</small></h3></div>
    ${(orbit || chips) ? `<div class="vc-morning-chips">${orbit}${chips}</div>`
    : '<p class="vc-morning-empty">لا شيء يحتاج متابعة اليوم</p>'}
  </section>`;
}
const repMonth = mm => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(mm || '')) ? String(mm) : today().slice(0, 7);
const repLabel = mm => `${MONTHS[Number(mm.slice(5, 7)) - 1]} ${mm.slice(0, 4)}`;
function managementData(mm) {
  mm = repMonth(mm);
  const y = Number(mm.slice(0, 4)), X = DASH(), ready = !!(X && X.ready());
  const prs = ready ? (X.D.prs || []) : [], pos = ready ? (X.D.pos || []).filter(o=>!o.isGroup && X.live(o)) : [];
  const dateOf = r => X.purchaseDate(r);
  const inMonth = r => dateOf(r).slice(0, 7) === mm;
  const purchases=ready?X.poRows(y).filter(inMonth):[];
  const purchaseTotal=purchases.reduce((sum,r)=>sum+r.total,0);
  const prMonth = prs.filter(inMonth).sort((a, b) => dateOf(a).localeCompare(dateOf(b)));
  const poMonthAll = pos.filter(inMonth).sort((a, b) => dateOf(a).localeCompare(dateOf(b)));
  const poMonth = poMonthAll.filter(o => o.status !== 'cancelled');
  const countBy = (rows, key) => rows.reduce((a, r) => { const k = r[key] || 'غير محدد'; a[k] = (a[k] || 0) + 1; return a; }, {});
  const invOf = o => (o.inv || []).reduce((a, x) => a + num(x.amount), 0);
  const paidOf = o => (o.inv || []).filter(x => x.paid).reduce((a, x) => a + num(x.amount), 0);
  const committed = poMonth.reduce((a, o) => a + num(o.total), 0);
  const invoiced = poMonth.reduce((a, o) => a + invOf(o), 0);
  const paid = poMonth.reduce((a, o) => a + paidOf(o), 0);
  const late = [];
  prs.forEach(p => { const st = PROC.prStage(p); if (st && st.late) late.push({ kind: 'طلب شراء', no: PROC.displayNo(p), dept: p.dept || '', vendor: '', stage: PROC.stageText(st), href: PROC.prLink(p.id) }); });
  /* كل أمر مرة وحدة: لو تأخر في أكثر من مرحلة (توقيع واستلام) تنجمع مراحله في نفس السطر */
  pos.forEach(o => { const sts = PROC.poStages(o).filter(st => st.late); if (sts.length) late.push({ kind: 'أمر شراء', no: PROC.displayNo(o), dept: o.dept || '', vendor: o.vendorName || '', stage: PROC.actionText(o), href: PROC.poLink(o.id) }); });
  const custodyTx = ready ? (X.D.ctx || []).filter(t => (t.type === 'exp' || t.type === 'fin') && String(t.date || '').slice(0, 7) === mm) : [];
  const custodyByCat = {};
  custodyTx.forEach(t => { const k = t.cat || 'متنوعات'; custodyByCat[k] = (custodyByCat[k] || 0) + num(t.amount); });
  const openCustody = ready && X.openCus ? X.openCus() : null;
  const custodyCalc = openCustody && X.cusCalc ? X.cusCalc(openCustody) : null;
  let budget = null;
  if (BUDGET_2027_APPROVED && ready && y >= 2027 && X.budgetTotals && X.budgetTotals()) {
    const bt = X.budgetTotals(), act = X.actuals(2027);
    budget = (X.BUD_CATS || []).map(k => { const a = act[k] || { po: 0, cus: 0 }, used = num(a.po) + num(a.cus), amount = num(bt.rec[k]);
      return { category: k, budget: amount, orders: num(a.po), custody: num(a.cus), used, remaining: amount - used, pct: amount ? used / amount * 100 : null }; });
  }
  const gov = govSort((D.hr_gov_expiry || []).filter(r => govAlertLevel(r)));
  const kpiMonth = ready && X.kpi ? X.kpi(mm) : null;
  const kpiYear = ready && X.kpi ? X.kpi(String(y)) : null;
  const icEntries = M().entries.filter(e => String(e.date || '').slice(0, 7) === mm);
  const events = (D.ic_events || []).filter(e => String(e.date || '').slice(0, 7) === mm)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const evalsAll = ready ? (X.D.evals || []) : [];
  const evalMonth = evalsAll.filter(e => PROC.dateKey(e.at || e.receiptDate).slice(0, 7) === mm);
  const evalEligible = prs.filter(p => p.evalReady && String(p.evalReady.receiptDate || '').slice(0, 7) === mm).length;
  const evalAvg = k => { const v = evalMonth.map(e => num(e[k])).filter(x => x >= 1 && x <= 5); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const onbResponses = (D.onb_responses || []).filter(r => PROC.dateKey(r.at).slice(0, 7) === mm);
  const onbScores = onbResponses.map(r => num(r.overall)).filter(v => v >= 1 && v <= 5);
  const onbHires = (D.onb_hires || []).filter(h => String(h.startDate || '').slice(0, 7) === mm);
  const impact = ready && X.impact ? X.impact(y) : null;
  /* التقرير التنفيذي المختصر: نفس أرقام المنصة، وأكبر الإدارات الطالبة بدل أكبر الموردين */
  const FN2 = window.ICF && window.ICF.fin ? window.ICF.fin(y) : null;
  const execBudget = FN2 && FN2.A ? { approved: FN2.A, spent: FN2.spent, committed: FN2.com, avail: FN2.avail } : null;
  const lateApproval = prs.filter(p => { const st = PROC.prStage(p); return st && st.key === 'approval' && st.late; });
  const lateInvoice = pos.filter(o => PROC.poStages(o).some(st => st.key === 'invoice' && st.late));
  const execFollow = [
    lateApproval.length ? { n: lateApproval.length, text: '<b>طلبات</b> تجاوزت هدف الاعتماد (3 أيام عمل)', tag: 'اعتماد', warn: true } : null,
    lateInvoice.length ? { n: lateInvoice.length, text: '<b>أوامر شراء</b> مستلمة وبانتظار الفاتورة بعد هدفها', tag: 'مالية' } : null,
    gov.length ? { n: gov.length, text: '<b>انتهاءات حكومية</b> ضمن مهلة التنبيه تحتاج متابعة', tag: 'قرار', warn: true } : null
  ].filter(Boolean);
  const exec = window.EXEC_REPORT ? {
    label: repLabel(mm), year: y, logo: new URL('logo-v.svg', location.href).href,
    closed: poMonth.filter(o => o.status === 'closed').length,
    savings: impact ? impact.savings : null, cycleAvg: impact ? impact.cycleAvg : null,
    sat: impact ? impact.sat : null, onTarget: EXEC_REPORT.onTarget(poMonth),
    budget: execBudget,
    awaiting: prMonth.filter(p => p.status === 'new').length,
    issued: poMonth.length,
    awaitReceipt: poMonth.filter(o => o.status === 'issued' && !o.receipt).length,
    closedEvaluated: evalMonth.length,
    depts: EXEC_REPORT.topDepartments(prMonth, poMonth),
    follow: execFollow
  } : null;
  return { mm, y, label: repLabel(mm), ready, purchaseTotal, impact, exec, prMonth, poMonth, poMonthAll,
    prStatus: countBy(prMonth, 'status'), poStatus: countBy(poMonthAll, 'status'),
    committed, invoiced, paid, remaining: Math.max(0, committed - paid), late,
    custodyTx, custodyTotal: custodyTx.reduce((a, t) => a + num(t.amount), 0), custodyByCat,
    openCustody, custodyCalc, budget, gov, kpiMonth, kpiYear,
    icTotal: icEntries.filter(e => e.paid).reduce((a, e) => a + num(e.amount), 0),
    icCommitted: icEntries.filter(e => !e.paid).reduce((a, e) => a + num(e.amount), 0), icEntries, events,
    icOutside: icEntries.filter(e => e.paid && !e.budgetId).reduce((a, e) => a + num(e.amount), 0),
    icCommittedOutside: icEntries.filter(e => !e.paid && !e.budgetId).reduce((a, e) => a + num(e.amount), 0),
    icCustody: custodyTx.filter(t => t.cat === 'التواصل الداخلي' && t.icLink && !t.icDupOf).reduce((a, t) => a + num(t.amount), 0),
    procEval: { count: evalMonth.length, eligible: evalEligible, avg: evalAvg('overall'), speed: evalAvg('speed'), quality: evalAvg('quality') },
    onb: { hires: onbHires.length, responses: onbResponses.length, scores: onbScores.length,
      avg: onbScores.length ? onbScores.reduce((a, b) => a + b, 0) / onbScores.length : null } };
}
function managementSummaryRows(d) {
  const st = (map, labels) => Object.entries(labels).map(([k, l]) => `${l}: ${map[k] || 0}`).join(' · ');
  return [
    ['الفترة', d.label, 'شهر التقرير المختار'],
    ['طلبات الشراء في الشهر', d.prMonth.length, st(d.prStatus, PROC.PR_ST)],
    ['أوامر الشراء غير الملغاة', d.poMonth.length, st(d.poStatus, PROC.PO_ST)],
    ['إجمالي المشتريات', Math.round(d.purchaseTotal * 100) / 100, 'ريال، أوامر الموقع وعمليات الملف غير المطابقة'],
    ['قيمة أوامر الشراء', Math.round(d.committed * 100) / 100, 'ريال، شامل الضريبة كما في الأوامر'],
    ['المفوتر من أوامر الشهر', Math.round(d.invoiced * 100) / 100, 'ريال'],
    ['المدفوع من أوامر الشهر', Math.round(d.paid * 100) / 100, 'ريال'],
    ['المتبقي للسداد من أوامر الشهر', Math.round(d.remaining * 100) / 100, 'الملتزم به ناقص المدفوع'],
    ['متأخرات المشتريات الحالية', d.late.length, 'مراحل تجاوزت هدفها بأيام العمل حتى تاريخ الإصدار'],
    ['مصروفات العهدة في الشهر', Math.round(d.custodyTotal * 100) / 100, `ريال · ${d.custodyTx.length} حركة مصروف${d.icCustody ? ` · منها ${Math.round(d.icCustody * 100) / 100} ريال تواصل داخلي هي نفسها داخل صرف التواصل أدناه، لا مبلغ إضافي` : ''}`],
    ['رصيد العهدة المفتوحة', d.custodyCalc ? Math.round(d.custodyCalc.closing * 100) / 100 : '—', d.openCustody ? d.openCustody.name || 'العهدة الحالية' : 'لا توجد عهدة مفتوحة'],
    ['انتهاءات حكومية ضمن مهلة التنبيه', d.gov.length, 'منتهية أو خلال 90 يومًا أو مهلة أبكر مسجلة'],
    ['المصروف الفعلي للتواصل الداخلي في الشهر', Math.round(d.icTotal * 100) / 100, `ريال، كل تكلفة مرة واحدة · داخل الميزانية ${Math.round((d.icTotal - d.icOutside) * 100) / 100} · خارج الميزانية ${Math.round(d.icOutside * 100) / 100}`],
    ['الملتزم به للتواصل الداخلي في الشهر', Math.round(d.icCommitted * 100) / 100, `ريال، أوامر وطلبات غير مقفلة تنقص المتاح ولا تدخل المصروف الفعلي · داخل الميزانية ${Math.round((d.icCommitted - d.icCommittedOutside) * 100) / 100} · خارج الميزانية ${Math.round(d.icCommittedOutside * 100) / 100}`],
    ['فعاليات الشهر', d.events.length, `${d.events.filter(evIsDone).length} منفذة`],
    ['رضا الانضمام', d.onb.avg == null ? '—' : Math.round(d.onb.avg * 100) / 100, d.onb.scores ? `من 5 · ${d.onb.scores} رد في الشهر` : 'لا ردود رضا انضمام في الشهر'],
    ['تقييم الموظف النهائي لعملية الشراء', d.procEval.avg == null ? '—' : Math.round(d.procEval.avg * 100) / 100, d.procEval.count ? `من 5 · ${d.procEval.count} تقييم · نسبة الاستجابة ${d.procEval.eligible ? Math.round(d.procEval.count / d.procEval.eligible * 100) : 0}% · سرعة التنفيذ ${d.procEval.speed == null ? '—' : Math.round(d.procEval.speed * 100) / 100} · جودة المستلم ${d.procEval.quality == null ? '—' : Math.round(d.procEval.quality * 100) / 100}` : 'لا تقييمات موظفين في الشهر'],
    ...(d.impact ? [
      ['وفورات المشتريات الموثقة في السنة', d.impact.savings == null ? 'لا بيانات كافية بعد' : Math.round(d.impact.savings * 100) / 100, `ريال · مقارنة بسعر الشراء السابق لنفس الصنف والوحدة عند انخفاض السعر فقط · ${d.impact.compared} شراء مقارن`],
      ['زمن دورة الشراء في السنة', d.impact.cycleAvg == null ? '—' : Math.round(d.impact.cycleAvg * 10) / 10, `يوم عمل من الطلب للاستلام · ${d.impact.cycleN} طلب مستلم`],
      ['تركيز الإنفاق على أكبر مورد في السنة', d.impact.topShare == null ? '—' : Math.round(d.impact.topShare * 10) / 10 + '%', d.impact.topName ? `أكبر مورد: ${d.impact.topName} · أكبر 3 موردين ${Math.round((d.impact.top3Share || 0) * 10) / 10}%` : 'لا بيانات موردين']
    ] : [])
  ];
}
function managementSheets(d) {
  const X = DASH();
  const kpiRows = (X && X.K_DEF && d.kpiMonth && d.kpiYear) ? X.K_DEF.map((def, i) => ({
    'المؤشر': def.name, 'المستهدف': def.tgt,
    [d.label]: X.kCell ? X.kCell(d.mm, i, d.kpiMonth.vals[i]) : X.kFmt(i, d.kpiMonth.vals[i]),
    [`تراكمي ${d.y}`]: X.kFmt(i, d.kpiYear.vals[i]) })) : [];
  const ex = d.exec;
  const execRows = ex ? [
    { 'البند': 'الفترة', 'القيمة': ex.label, 'ملاحظة': 'تقرير المشتريات التنفيذي' },
    { 'البند': 'وفورات موثقة منذ بداية السنة', 'القيمة': ex.savings == null ? 'لا بيانات كافية بعد' : Math.round(ex.savings * 100) / 100, 'ملاحظة': 'ريال' },
    { 'البند': 'زمن الدورة', 'القيمة': ex.cycleAvg == null ? '—' : Math.round(ex.cycleAvg * 10) / 10, 'ملاحظة': 'يوم عمل' },
    { 'البند': 'رضا الموظف', 'القيمة': ex.sat == null ? '—' : Math.round(ex.sat / 5 * 100) + '%', 'ملاحظة': 'من التقييم النهائي' },
    { 'البند': 'إقفال ضمن الهدف', 'القيمة': ex.onTarget == null ? '—' : Math.round(ex.onTarget) + '%', 'ملاحظة': 'استلام في الموعد للمقفلة ذات الموعد' },
    ...(ex.budget ? [
      { 'البند': 'الميزانية المعتمدة', 'القيمة': Math.round(ex.budget.approved * 100) / 100, 'ملاحظة': 'ريال' },
      { 'البند': 'المصروف الفعلي', 'القيمة': Math.round(ex.budget.spent * 100) / 100, 'ملاحظة': 'ريال' },
      { 'البند': 'الملتزم به', 'القيمة': Math.round(ex.budget.committed * 100) / 100, 'ملاحظة': 'ريال' },
      { 'البند': 'المتاح', 'القيمة': Math.round(ex.budget.avail * 100) / 100, 'ملاحظة': 'ريال' }
    ] : [{ 'البند': 'الميزانية', 'القيمة': 'لا بيانات كافية بعد', 'ملاحظة': 'لا ميزانية معتمدة في هذه السنة' }]),
    ...ex.depts.map(r => ({ 'البند': 'أكبر الإدارات الطالبة: ' + r.name, 'القيمة': Math.round(r.value * 100) / 100, 'ملاحظة': `${r.n} طلب · ${r.share == null ? '—' : Math.round(r.share) + '%'}` }))
  ] : [];
  return [
    ['التقرير التنفيذي', execRows],
    ['الملخص', managementSummaryRows(d).map(([a, b, c]) => ({ 'البند': a, 'القيمة': b, 'ملاحظة': c }))],
    ['طلبات الشراء', d.prMonth.map(p => ({ 'رقم الطلب': PROC.displayNo(p), 'التاريخ': PROC.dateKey(p.date || p.createdAt), 'الإدارة': p.dept || '', 'الحالة': PROC.PR_ST[p.status] || p.status || '' }))],
    ['أوامر الشراء', d.poMonthAll.map(o => ({ 'رقم الأمر': PROC.displayNo(o), 'التاريخ': PROC.dateKey(o.date || o.createdAt), 'المورد': o.vendorName || '', 'الإدارة': o.dept || '', 'التصنيف': o.cat || '', 'القيمة': num(o.total), 'المفوتر': (o.inv || []).reduce((a, x) => a + num(x.amount), 0), 'المدفوع': (o.inv || []).filter(x => x.paid).reduce((a, x) => a + num(x.amount), 0), 'الحالة': PROC.PO_ST[o.status] || o.status || '' }))],
    ['المتأخرات الحالية', d.late.map(x => ({ 'النوع': x.kind, 'الرقم': x.no, 'الإدارة': x.dept, 'المورد': x.vendor, 'المرحلة والعمر': x.stage }))],
    ['العهدة', Object.entries(d.custodyByCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ 'التصنيف': k, 'المبلغ': Math.round(v * 100) / 100 }))],
    ['الميزانية', d.budget ? d.budget.map(r => ({ 'التصنيف': r.category, 'الميزانية': r.budget, 'أوامر الشراء': r.orders, 'العهدة': r.custody, 'المصروف': r.used, 'المتبقي': r.remaining, 'النسبة': r.pct == null ? '' : Math.round(r.pct * 10) / 10 })) : [{ 'ملاحظة': 'لا ميزانية معروضة لهذه الفترة في المنصة' }]],
    ['الانتهاءات الحكومية', d.gov.map(r => ({ 'البند': r.title || '', 'النوع': GOV_CAT[r.category] || r.category || '', 'الجهة': r.agency || '', 'الرقم المرجعي': r.referenceNo || '', 'تاريخ الانتهاء': r.expiryDate || '', 'الحالة': GOV_ST[r.status] || r.status || 'ساري', 'القيمة': r.value === '' || r.value == null ? '' : num(r.value) }))],
    ['مؤشرات الأداء', kpiRows],
    ['التواصل والفعاليات', d.events.map(e => ({ 'التاريخ': e.date || '', 'الفعالية': e.name || '', 'النوع': e.type || e.dept || '', 'الحالة': EV_ST[e.status] || e.status || '', 'المصروف الفعلي': Math.round(eventCost(e.id).filter(x => x.paid).reduce((a, x) => a + num(x.amount), 0) * 100) / 100, 'الملتزم به': Math.round(eventCost(e.id).filter(x => !x.paid).reduce((a, x) => a + num(x.amount), 0) * 100) / 100 }))],
    ['تقييم عملية الشراء', [{ 'تقييمات الموظفين في الشهر': d.procEval.count, 'طلبات مستلمة بانتظار التقييم أو مقيّمة': d.procEval.eligible, 'نسبة الاستجابة %': d.procEval.eligible ? Math.round(d.procEval.count / d.procEval.eligible * 100) : '', 'الرضا العام من 5': d.procEval.avg == null ? '' : Math.round(d.procEval.avg * 100) / 100, 'سرعة التنفيذ من 5': d.procEval.speed == null ? '' : Math.round(d.procEval.speed * 100) / 100, 'جودة المستلم من 5': d.procEval.quality == null ? '' : Math.round(d.procEval.quality * 100) / 100, 'ملاحظة': 'ملخص دون أسماء موظفين' }]],
    ['رضا الانضمام', [{ 'موظفون جدد بدأوا في الشهر': d.onb.hires, 'ردود الاستبيان في الشهر': d.onb.responses, 'الرضا العام من 5': d.onb.avg == null ? '' : Math.round(d.onb.avg * 100) / 100, 'ملاحظة': 'ملخص دون أسماء' }]]
  ];
}
function managementCsv(d) {
  const q = v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
  const lines = [['تقرير الإدارة', d.label], ['تاريخ الإصدار', today()], [], ['البند', 'القيمة', 'ملاحظة'],
    ...managementSummaryRows(d)].map(r => r.map(q).join(','));
  return '\uFEFF' + lines.join('\r\n');
}
function managementReportHtml(mm) {
  const d = managementData(mm), X = DASH();
  const money = n => fmt(n, 2);
  const T = (cols, rows) => rows.length ? `<table><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<p class="mut">لا توجد بيانات.</p>';
  const box = (l, v, s = '') => `<div class="box"><div class="l">${esc(l)}</div><div class="v">${v}</div>${s ? `<div class="s">${esc(s)}</div>` : ''}</div>`;
  const kpi = (X && X.K_DEF && d.kpiMonth && d.kpiYear) ? T(['المؤشر', 'المستهدف', d.label, `تراكمي ${d.y}`],
    X.K_DEF.map((def, i) => [esc(def.name), esc(def.tgt), esc(X.kCell ? X.kCell(d.mm, i, d.kpiMonth.vals[i]) : X.kFmt(i, d.kpiMonth.vals[i])), esc(X.kFmt(i, d.kpiYear.vals[i]))])) : '<p class="mut">لا توجد بيانات مؤشرات.</p>';
  const budget = d.budget ? T(['التصنيف', 'الميزانية', 'المصروف', 'المتبقي', 'النسبة'],
    d.budget.map(r => [esc(r.category), fmt(r.budget, 0), fmt(r.used, 0), fmt(r.remaining, 0), r.pct == null ? '—' : r.pct.toFixed(1) + '%'])) : '<p class="mut">لا ميزانية معروضة لهذه الفترة في المنصة.</p>';
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>تقرير الإدارة — ${esc(d.label)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap" rel="stylesheet"><style>
*{box-sizing:border-box}body{font-family:'IBM Plex Sans Arabic',Tahoma,Arial,sans-serif;max-width:920px;margin:28px auto;color:#1B1530;line-height:1.65;padding:0 16px;background:#fff}
.hd{display:flex;justify-content:space-between;align-items:center;gap:18px;border-bottom:3px solid #442182;padding-bottom:14px}.hd img{width:210px;max-width:42vw;height:auto;max-height:64px;object-fit:contain}
h1{margin:0;color:#442182;font-size:23px}.mut{color:#6D6784}h2{color:#442182;font-size:17px;margin:26px 0 8px;border-bottom:1px solid #ECE9F3;padding-bottom:4px;break-after:avoid}
table{width:100%;border-collapse:collapse;font-size:13px;margin:8px 0}th,td{border:1px solid #E2DDEE;padding:6px 9px;text-align:right;vertical-align:top}th{background:#F6F3FC;color:#442182}tr{break-inside:avoid}
.boxes{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.box{border:1px solid #E2DDEE;border-radius:10px;padding:10px 12px}.box .l{font-size:12px;color:#6D6784}.box .v{font-size:21px;font-weight:800;color:#442182}.box .s{font-size:11.5px;color:#6D6784}
.pb{text-align:center;margin:26px 0}.pb button{font:inherit;font-weight:700;background:#442182;color:#fff;border:0;border-radius:10px;padding:10px 22px;cursor:pointer}
footer{display:flex;justify-content:space-between;gap:12px;border-top:1px solid #ECE9F3;margin-top:28px;padding-top:10px;color:#6D6784;font-size:12px}
@media(max-width:700px){.boxes{grid-template-columns:1fr 1fr}.hd{align-items:flex-start}table{font-size:12px}}
@media print{body{margin:0;max-width:none}.pb{display:none}@page{size:A4;margin:12mm}h2{break-after:avoid}table,.boxes{break-inside:auto}}
</style></head><body>
${window.EXEC_REPORT?.preview?.('تقرير الإدارة · '+d.label,!!d.exec)||'<div class="pb"><button onclick="print()">طباعة أو حفظ PDF</button></div>'}
${d.exec && window.EXEC_REPORT ? EXEC_REPORT.page(d.exec) : ''}<div class="report-details">
<header class="hd"><div><h1>تقرير الإدارة — ${esc(d.label)}</h1><div class="mut">قيمة المالية · الموارد البشرية والمشتريات · تاريخ الإصدار ${esc(dateAr(today()))}</div></div><img src="${LOGO}" alt="قيمة المالية"></header>
<h2>الملخص</h2><div class="boxes">
${box('طلبات الشراء', d.prMonth.length, `بانتظار الاعتماد ${d.prStatus.new || 0}`)}
${box('أوامر الشراء', d.poMonth.length, `قيمتها ${money(d.committed)} ريال`)}
${box('المتبقي للسداد', money(d.remaining), 'ريال من أوامر الشهر')}
${box('متأخرات حالية', d.late.length, 'مراحل بأيام العمل')}</div>
${T(['البند', 'القيمة', 'ملاحظة'], managementSummaryRows(d).map(([a, b, c]) => [esc(a), esc(b), esc(c)]))}
<h2>طلبات وأوامر الشراء</h2>
${T(['رقم الطلب', 'التاريخ', 'الإدارة', 'الحالة'], d.prMonth.map(p => [`<b>${esc(PROC.displayNo(p))}</b>`, esc(PROC.dateKey(p.date || p.createdAt)), esc(p.dept || '—'), esc(PROC.PR_ST[p.status] || p.status || '—')]))}
${T(['رقم الأمر', 'التاريخ', 'المورد', 'الإدارة', 'القيمة', 'الحالة'], d.poMonthAll.map(o => [`<b>${esc(PROC.displayNo(o))}</b>`, esc(PROC.dateKey(o.date || o.createdAt)), esc(o.vendorName || '—'), esc(o.dept || '—'), money(o.total), esc(PROC.PO_ST[o.status] || o.status || '—')]))}
<h2>المتأخرات الحالية</h2>
${T(['النوع', 'الرقم', 'الإدارة / المورد', 'المرحلة والعمر'], d.late.map(x => [esc(x.kind), `<b>${esc(x.no)}</b>`, esc([x.dept, x.vendor].filter(Boolean).join(' · ') || '—'), esc(x.stage)]))}
<h2>العهدة والميزانية</h2><div class="boxes">
${box('مصروفات العهدة', money(d.custodyTotal), `ريال · ${d.custodyTx.length} حركة${d.icCustody ? ` · منها تواصل داخلي ${money(d.icCustody)} هي نفسها داخل صرف التواصل` : ''}`)}
${box('رصيد العهدة المفتوحة', d.custodyCalc ? money(d.custodyCalc.closing) : '—', d.openCustody ? d.openCustody.name || 'العهدة الحالية' : 'لا عهدة مفتوحة')}</div>
${T(['تصنيف العهدة', 'المبلغ'], Object.entries(d.custodyByCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => [esc(k), money(v)]))}
${budget}
<h2>الانتهاءات الحكومية القريبة</h2>
${T(['البند', 'الجهة', 'الانتهاء', 'الحالة'], d.gov.map(r => [esc(r.title || '—'), esc(r.agency || '—'), esc(r.expiryDate || '—'), esc(GOV_ST[r.status] || r.status || 'ساري')]))}
<h2>مؤشرات الأداء</h2>${kpi}
<h2>التواصل الداخلي ورضا الانضمام</h2><div class="boxes">
${box('المصروف الفعلي للتواصل', money(d.icTotal), `ريال · داخل الميزانية ${money(d.icTotal - d.icOutside)} · خارجها ${money(d.icOutside)}`)}
${box('الملتزم به للتواصل', money(d.icCommitted), `ريال · داخل الميزانية ${money(d.icCommitted - d.icCommittedOutside)} · خارجها ${money(d.icCommittedOutside)}`)}
${box('فعاليات الشهر', d.events.length, `${d.events.filter(evIsDone).length} منفذة`)}
${box('رضا الانضمام', d.onb.avg == null ? '—' : d.onb.avg.toFixed(2), d.onb.scores ? `من 5 · ${d.onb.scores} رد` : 'لا ردود في الشهر')}</div>
<p class="mut">تقييم الموظف النهائي لعملية الشراء: ${d.procEval.avg == null ? '—' : d.procEval.avg.toFixed(2)} من 5 · ${d.procEval.count} تقييم · نسبة الاستجابة ${d.procEval.eligible ? Math.round(d.procEval.count / d.procEval.eligible * 100) : 0}%.</p>
<footer><span>تقرير الإدارة — قيمة المالية</span><span dir="ltr">Value Capital · Internal Use Only</span></footer>
</div></body></html>`;
}
function openManagementPrint(mm) {
  const html = managementReportHtml(mm), name = `تقرير-الإدارة-${repMonth(mm)}.html`;
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
  const w = window.open(url, '_blank');
  if (!w) saveFile(name, html);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
PAGES['management-report'] = {
  html() {
    const mm = repMonth(S.reportMonth || today().slice(0, 7)); S.reportMonth = mm;
    const d = managementData(mm);
    const rows = managementSummaryRows(d);
    return head('تقرير الإدارة', 'اختر فترة التقرير ثم راجع الملخص وحدد صيغة التصدير.') +
      `<section class="card pad vc-report-tools">
        <label class="f"><span>الشهر والسنة</span><input class="inp" type="month" required dir="ltr" id="mgMonth" value="${esc(mm)}"></label>
        <div class="actions">
          <button class="btn pri" data-act="mgPrint">${ico('file')}معاينة وطباعة PDF</button>
          <button class="btn" data-act="mgExcel">${ico('download')}Excel</button>
          <button class="btn" data-act="mgCsv">${ico('download')}CSV للملخص</button>
        </div>
      </section>
      <section class="card pad" style="margin-top:14px"><div class="card-h"><h3>معاينة ${esc(d.label)}</h3><small>تاريخ الإصدار ${esc(dateAr(today()))}</small></div>
        <div class="grid g4" style="margin-bottom:14px">
          ${stat({ icon: 'cart', val: d.prMonth.length, lbl: 'طلبات الشراء', delta: `${d.prStatus.new || 0} بانتظار الاعتماد` })}
          ${stat({ icon: 'list', val: d.poMonth.length, lbl: 'أوامر الشراء', delta: `${fmt(d.committed, 0)} ريال` })}
          ${stat({ icon: 'alert', val: d.late.length, lbl: 'متأخرات حالية', delta: 'بأيام العمل', tone: d.late.length ? 'bad' : '' })}
          ${stat({ icon: 'shield', val: d.gov.length, lbl: 'انتهاءات حكومية قريبة', delta: 'ضمن مهلة التنبيه' })}
        </div>
        ${table([{ h: 'البند', v: r => `<b>${esc(r[0])}</b>` }, { h: 'القيمة', v: r => esc(r[1]), nw: 1 }, { h: 'ملاحظة', v: r => esc(r[2]) }], rows, { empty: 'لا توجد بيانات' })}
        <p class="hint">Excel يشمل الملخص وطلبات وأوامر الشهر والمتأخرات الحالية والعهدة والميزانية المتاحة والانتهاءات الحكومية ومؤشرات الأداء والفعاليات وتقييم عملية الشراء ورضا الانضمام بملخص دون أسماء.</p>
      </section>`;
  },
  mount(root) {
    const input = $('#mgMonth', root);
    if (input) input.onchange = () => {
      if (!input.reportValidity()) return;
      S.reportMonth = input.value;
      render();
    };
    const run = action => () => {
      if (!input.reportValidity()) return;
      action(input.value);
    };
    onAct(root, {
      mgPrint: run(openManagementPrint),
      mgExcel: run(mm => exportXlsx(`تقرير-الإدارة-${mm}.xlsx`, managementSheets(managementData(mm)))),
      mgCsv: run(mm => saveFile(`ملخص-تقرير-الإدارة-${mm}.csv`, new Blob([managementCsv(managementData(mm))], { type: 'text/csv;charset=utf-8' })))
    });
  }
};

/* =====================================================================
   اللوحة الرئيسية
   ===================================================================== */
PAGES.home = {
  html() {
    const y = S.year, t = today(), st = set();
    const ic = icYear(y), ap = currentApproved(y);
    /* نفس حساب لوحة قيادة التواصل والمصروفات: كل الحركات المحتسبة في السنة، ومنها اللي قبل الاعتماد أو بدون ميزانية (منفصلة عن المعتمد) */
    const spR = spendRows(y).filter(r => r.counted), icSpent = spR.filter(r => r.st === 'paid').reduce((a, r) => a + r.amount, 0), icCommitted = spR.filter(r => r.st !== 'paid').reduce((a, r) => a + r.amount, 0);
    const apprB = ic.budgets.filter(b => b.status === 'approved'), icApproved = apprB.reduce((a, b) => a + num(b.amount), 0);
    const inAppr = apprB.reduce((a, b) => a + ic.byB[b.id].spent + ic.byB[b.id].committed, 0);
    let avail = ap ? num(ap.amount) - ic.byB[ap.id].spent - ic.byB[ap.id].committed : null;
    /* توحيد مع لوحة التواصل وصفحة المصروفات: نفس الحساب (ICF.fin) = الميزانيات المعتمدة للسنة فقط.
       والمصروفات السابقة للاعتماد (ميزانية بدون اعتماد، أو بدون ميزانية، أو تاريخية) رقم مستقل ما ينخصم من المعتمد */
    const FN = window.ICF && window.ICF.fin ? window.ICF.fin(y) : null;
    let icA = ap ? num(ap.amount) : 0, icS = icSpent, icC = icCommitted, preS = Math.max(0, icSpent + icCommitted - inAppr), preN = 0;
    if (FN) {
      const PR = window.ICF.pre ? window.ICF.pre(y) : { s: preS, n: 0 };
      avail = FN.A ? FN.avail : null; icA = FN.A; icS = FN.spent; icC = FN.com; preS = PR.s; preN = PR.n;
    }
    const prs = D.pr_requests.filter(p => yOf(p.date) === y);
    const prPend = prs.filter(p => p.status === 'submitted').length;
    const emps = D.ic_employees.filter(e => e.status !== 'left');
    const soon = upcoming(50).filter(i => daysBetween(t, i.date) <= 30).length;
    const empty = !D.ic_budgets.length && !D.ic_employees.length && !D.pr_requests.length;
    const ent = M().entries.filter(e => e.year === y);
    const m = monthly(ent, y), mi = Number(t.slice(5, 7)) - 1, cur = yOf(t) === y ? m[mi] : m[11], prev = yOf(t) === y ? (mi ? m[mi - 1] : 0) : m[10];
    const dPct = prev ? (cur - prev) / prev * 100 : null;
    const up = upcoming(5), feat = up[0];
    const byCat = {}; ent.filter(e => e.paid).forEach(e => { const k = e.src === 'ic' || e.budgetId ? 'التواصل الداخلي' : e.category; byCat[k] = (byCat[k] || 0) + e.amount; });
    const alerts = [];
    const openIss = D.ic_issues.filter(i => i.status !== 'resolved' && (!i.year || Number(i.year) === y));
    if (openIss.length) alerts.push(['bad', `${openIss.length} ملاحظات مطابقة مفتوحة في التواصل الداخلي`, 'ic-dashboard']);
    const over = ic.lines.filter(l => { const u = ic.byL[l.id]; return u && u.spent + u.committed > num(l.amount) && num(l.amount) > 0; });
    if (over.length) alerts.push(['bad', `${over.length} بنود تجاوزت المعتمد: ${over.slice(0, 3).map(l => l.name).join('، ')}`, 'ic-dashboard']);
    if (prPend) alerts.push(['warn', `${prPend} طلبات شراء تواصل بانتظار الاعتماد`, 'follow-up']);
    const noQ = prs.filter(p => !['draft', 'rejected', 'cancelled'].includes(p.status) && prCost(p) > num(st.lvl2) && (p.quotes || []).length < num(st.minQuotes));
    if (noQ.length) alerts.push(['warn', `${noQ.length} طلبات شراء فوق ${fmt(st.lvl2)} ريال بعروض أسعار أقل من ${st.minQuotes}`, 'ic-spend']);
    /* أعياد الميلاد والاستحقاقات تطلع في مركز تنبيهات التواصل بس (ما تتكرر هنا) */
    const X = DASH();
    const noReq = D.ic_events.filter(e => e.needsProc === 'yes' && e.status === 'planned' && e.date >= t && daysBetween(t, e.date) <= 14 && !eventHasRealRequest(e.id, X ? X.D.prs : []));
    if (noReq.length) alerts.push(['warn', `${noReq.length} فعالية خلال أسبوعين بدون طلب شراء: ${noReq.slice(0, 3).map(e => e.name).join('، ')}`, 'follow-up']);
    alerts.unshift(...govHomeAlerts());
    if (X && X.ready()) alerts.unshift(...X.alerts());
    if (window.BEN && !ACC.isHidden('ben')) try { alerts.unshift(...window.BEN.alerts()); } catch (e) {}   // مزايا الموظفين
    /* صف الملخص (الميزانية والتواصل والمشتريات والعهدة) فوق، بعد الاختصارات */
    const sumRow = `<div class="grid g4 home-sum">
        ${stat({ icon: 'wallet', val: avail == null ? '—' : fmt(avail), unit: avail == null ? '' : 'ريال', lbl: 'المتاح في ميزانية التواصل', delta: icA ? `من ${fmt(icA)} ريال معتمدة` + (FN && FN.appr && FN.appr.length ? ` · ${esc(FN.appr.map(b => b.label).join('، '))}` : ap ? ` · ${esc(ap.label || '')}` : '') : 'لا توجد ميزانية معتمدة لهذه السنة', tone: avail != null && avail < 0 ? 'bad' : '', href: 'ic-dashboard' })}
        ${stat({ icon: 'mega', val: fmt(icS), unit: 'ريال', lbl: `المصروف الفعلي للتواصل ${y}`, delta: `ضمن الميزانية المعتمدة · الملتزم به ${fmt(icC)} ريال`, href: 'ic-spend' })}
        ${stat({ icon: 'clock', val: fmt(preS), unit: 'ريال', lbl: 'المصروفات السابقة للاعتماد', delta: preS > 0.005 ? `${preN || ''}${preN ? ' حركة · ' : ''}ما تنخصم من الميزانية المعتمدة` : 'لا توجد', href: 'ic-spend' })}
        ${homeProcStat()}
        ${homeCustStat()}
</div>`;
    return heroHtml(feat) + head(`متابعة اليوم · ${y}`, 'التواصل الداخلي والمشتريات والعهدة في مكان واحد. كل تكلفة تُحتسب مرة واحدة.', '') +
      homeQuick() + sumRow +
      morningSummaryHtml() + todayTasks() +
      (empty ? `<div class="banner info">${ico('upload')}<span>بيانات التواصل الداخلي لم تُنقل بعد. نقلها من <a href="#sys-backup">النسخ الاحتياطي</a> بملف النسخة من النظام السابق.</span></div>` : '') +
      (alerts.length ? (() => { const sorted = topAlerts(alerts, Infinity), ban = ([t2, x, h]) => `<a class="banner ${t2}" href="#${h}" style="text-decoration:none">${ico(t2 === 'info' ? 'gift' : 'alert')}<span>${esc(x)}</span></a>`;
        return `<section class="card" style="margin-bottom:16px"><div class="card-h"><h3><span class="ico">${ico('bell')}</span>تنبيهات<small>${alerts.length} تحتاج متابعة</small></h3></div><div class="pad" style="padding-bottom:4px">${sorted.slice(0, HOME_AL_MAX).map(ban).join('')}${sorted.length > HOME_AL_MAX ? `<details class="al-more"><summary class="btn sm" style="margin:2px 0 10px">عرض الكل (${sorted.length})</summary>${sorted.slice(HOME_AL_MAX).map(ban).join('')}</details>` : ''}</div></section>`; })() : '') +
      `<div class="grid g12 mt">
        <section class="card"><div class="card-h"><h3><span class="ico">${ico('cal')}</span><span>المناسبات القادمة<small>${upcoming(200).filter(i => yOf(i.date) === yOf(t)).length} حتى نهاية السنة</small></span></h3></div>
          ${feat ? featureCard(feat) : '<div class="empty">لا توجد مناسبات قادمة</div>'}
          ${up.length > 1 ? `<div style="padding:4px 18px 0" class="hint">التالي</div>${upList(up.slice(1))}` : ''}
          <div style="text-align:center;padding:10px;border-top:1px solid var(--line)"><a href="#ic-events~cal" style="text-decoration:none;font-weight:600">عرض الكل ‹</a></div></section>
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
    if (el) lineChart(el, [{ v: monthly(M().entries.filter(e => e.year === S.year), S.year), c: '#5A35A8' }]);
    onAct(root, {
      tab: id => { S.homeTab = id; render(); }, rep: () => reportDlg(),
      newIC: () => icReqForm({}), newEv: () => { if (window.ICE && window.ICE.form) window.ICE.form({}); else location.hash = '#ic-events'; },
      qaIC: id => icReqForm({ eventId: id }), qaEv: id => evDetail(id), payables: () => payablesDlg()
    });
    const X = DASH(); if (X && X.ready()) { X.bind(); kicons(root, 'home'); }
  }
};
/* رسومات اللوحة الترحيبية (التقويم والهدية وعلامة الصح) مصغّرة لـ 76% عشان تتناسق مع النص (ديسمبر 2026) */
function heroScene(fest) {
  const conf = ['#F59E6C', '#F7C59F', '#A7E8C5', '#F6C6D9', '#FFD166', '#FFFFFF'];
  let c = '';
  for (let i = 0; i < (fest ? 26 : 7); i++) { const x = 24 + (i * 53) % 660, w = 4 + (i % 3) * 2.5, dur = (fest ? 6.2 : 11) + (i % 5) * 1.3, del = -(i * .83) % 9;
    c += i % 4 === 3
      ? `<circle class="cf" cx="${x}" cy="0" r="${w / 2}" fill="${conf[i % conf.length]}" opacity="${fest ? .82 : .45}" style="animation-duration:${dur}s;animation-delay:${del}s"/>`
      : `<rect class="cf" x="${x}" y="0" width="${w}" height="${w * 1.65}" rx="1.5" fill="${conf[i % conf.length]}" opacity="${fest ? .82 : .45}" style="animation-duration:${dur}s;animation-delay:${del}s"/>`; }
  let st = '';
  (fest ? [[58,42],[178,176],[338,30],[512,166],[642,58],[266,112],[448,74],[112,126],[590,124],[706,96]] : [[58,42],[338,30],[512,166],[642,58],[266,112]]).forEach(([x,y],i)=>{ st += `<path class="tw" style="animation-delay:${i*.31}s" d="M${x} ${y-10}l2.8 7.2 7.2 2.8-7.2 2.8L${x} ${y+10}l-2.8-7.2-7.2-2.8 7.2-2.8z" fill="#FFD166" opacity="${fest ? 1 : .55}"/>`; });
  const t = today(), y = Number(t.slice(0,4)), m = Number(t.slice(5,7)), day = Number(t.slice(8));
  const calmMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const orbitPath = 'M104 112a252 86 0 1 0 504 0a252 86 0 1 0-504 0';
  const trail = calmMotion
    ? '<circle cx="608" cy="112" r="5" fill="#FFD166" filter="url(#vcGlow)"/>'
    : [[5,'#FFD166',.95,'0s'],[4,'#FFE3A3',.55,'-.38s'],[3,'#FFF3D6',.34,'-.76s'],[2,'#FFFFFF',.2,'-1.14s']]
      .map(([r,f,o,b]) => `<circle r="${r}" fill="${f}" opacity="${o}" filter="url(#vcGlow)"><animateMotion dur="14s" begin="${b}" repeatCount="indefinite" path="${orbitPath}"/></circle>`).join('');
  return `<svg class="scene" viewBox="0 0 1200 220" preserveAspectRatio="xMinYMid slice" aria-hidden="true" style="direction:ltr">
    <defs>
      <radialGradient id="vcHeroGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#B79CFF" stop-opacity=".5"/><stop offset="55%" stop-color="#7B5CD6" stop-opacity=".18"/><stop offset="100%" stop-color="#7B5CD6" stop-opacity="0"/></radialGradient>
      <linearGradient id="vcGift" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#F8BC7E"/><stop offset="100%" stop-color="#EE8F4C"/></linearGradient>
      <linearGradient id="vcGiftLid" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FBD0A0"/><stop offset="100%" stop-color="#F5A55F"/></linearGradient>
      <linearGradient id="vcCalHead" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#F09A4E"/><stop offset="100%" stop-color="#E07B32"/></linearGradient>
      <linearGradient id="vcCheck" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#C4F2D8"/><stop offset="100%" stop-color="#8FE3B8"/></linearGradient>
      <linearGradient id="vcSweepGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#fff" stop-opacity="0"/><stop offset="50%" stop-color="#fff" stop-opacity=".14"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <filter id="vcGlow" x="-160%" y="-160%" width="420%" height="420%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="vcSoft" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="7" stdDeviation="7" flood-color="#1D0B4A" flood-opacity=".35"/></filter>
    </defs>
    <ellipse cx="360" cy="112" rx="330" ry="118" fill="url(#vcHeroGlow)"/>
    <g class="df"><circle cx="105" cy="198" r="98" fill="#fff" opacity=".06"/><circle cx="560" cy="-18" r="128" fill="#fff" opacity=".045"/><circle cx="742" cy="208" r="74" fill="#8B6FD8" opacity=".14"/></g>
    <g class="orb" opacity=".5"><ellipse cx="356" cy="112" rx="252" ry="86" fill="none" stroke="#C9B6FF" stroke-width="1.4" stroke-dasharray="3 9" stroke-linecap="round"/><circle cx="608" cy="112" r="4.5" fill="#FFD166"/></g>
    <g class="orb orb2" opacity=".35"><ellipse cx="356" cy="112" rx="196" ry="64" fill="none" stroke="#A7E8C5" stroke-width="1.2" stroke-dasharray="2 10" stroke-linecap="round"/><circle cx="160" cy="112" r="3.5" fill="#A7E8C5"/></g>
    <g class="orbit-trail" aria-hidden="true">${trail}</g>
    <path class="dr" d="M28 188 C105 154 142 178 198 142 S292 88 344 122 S448 58 500 82 S602 38 676 28" fill="none" stroke="#F2C14E" stroke-width="3" stroke-linecap="round" opacity="${fest ? .9 : .45}"/>
    ${c}${st}
    <ellipse cx="356" cy="186" rx="110" ry="8" fill="#21104F" opacity=".3"/>
    <ellipse cx="176" cy="132" rx="32" ry="5" fill="#21104F" opacity=".22"/><ellipse cx="523" cy="182" rx="44" ry="6" fill="#21104F" opacity=".25"/>
    <g class="rk" filter="url(#vcSoft)" opacity="${fest ? 1 : .92}"><g transform="translate(313 60) scale(.76) rotate(-4 50 54)"><rect width="104" height="112" rx="16" fill="#fff"/><rect width="104" height="34" rx="16" fill="url(#vcCalHead)"/><rect y="20" width="104" height="14" fill="url(#vcCalHead)"/>
      <circle cx="25" cy="0" r="5" fill="#F7C59F"/><circle cx="79" cy="0" r="5" fill="#F7C59F"/>
      <text x="52" y="23" text-anchor="middle" font-size="15" font-weight="700" fill="#fff">${esc(MONTHS[m-1])}</text><text x="52" y="90" text-anchor="middle" font-size="46" font-weight="700" fill="#2B1D63">${day}</text></g></g>
    <g class="fl" filter="url(#vcSoft)" opacity="${fest ? 1 : .85}"><g transform="translate(489 104) scale(.76)"><rect x="0" y="26" width="90" height="66" rx="10" fill="url(#vcGift)"/><rect x="-7" y="11" width="104" height="22" rx="8" fill="url(#vcGiftLid)"/><rect x="39" y="11" width="13" height="81" fill="#5A35A8"/>
      <path d="M45 11c-14-23-41-12-26 0zM45 11c14-23 41-12 26 0z" fill="none" stroke="#5A35A8" stroke-width="6" stroke-linecap="round"/></g></g>
    <g class="fl fl2" filter="url(#vcSoft)" opacity="${fest ? 1 : .85}"><g transform="translate(150 70) scale(.76)"><circle r="34" cx="34" cy="34" fill="url(#vcCheck)"/><path d="M20 36l10 10 20-23" fill="none" stroke="#146C43" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g></g>
    ${fest ? '<rect class="sweep" x="-260" y="-30" width="230" height="290" fill="url(#vcSweepGrad)"/>' : ''}
  </svg>`;
}
const HERO_DAILY = ['يوم جديد، وخطوات ثابتة نحو الأفضل.', 'في مدار قيمة، كل تفصيلة لها مكانها.', 'بداية هادئة تصنع يومًا منجزًا.', 'التعاون الجميل يختصر الطريق.', 'اليوم فرصة جديدة لصنع أثر جميل.', 'ترتيب صغير اليوم، راحة أكبر غدًا.', 'بخطوات واثقة، نمضي معًا.'];
/* الرئيسية: اختصارات الإجراءات الأكثر استخدامًا (نفس أزرار النظام) */
function homeQuick() {
  const b = (icon, l, { href = '', act = '' } = {}) => act ? `<button type="button" class="btn hq" data-act="${act}">${ico(icon)}<span>${l}</span></button>` : `<a class="btn hq" href="${href}">${ico(icon)}<span>${l}</span></a>`;
  return `<nav class="home-quick" aria-label="اختصارات">${[
    b('cart', 'طلب شراء', { href: 'index.html#new' }),
    can('proc') ? b('doc', 'إصدار أمر شراء', { href: 'index.html#requests' }) : '',
    can('ic') ? b('wallet', 'حركة صرف', { act: 'newIC' }) : '',
    can('cust') ? b('coin', 'حركة عهدة', { href: '#cust' }) : '',
    can('ic') ? b('cal', 'فعالية جديدة', { act: 'newEv' }) : '',
    b('download', 'تقرير الإدارة', { act: 'rep' })].join('')}</nav>`;
}
/* مهام اليوم: أهم 5 من «يحتاج متابعة» (العاجل ثم القريب من الهدف)، وكل سطر يفتح سجله */
function todayTasks() {
  const all = followItems(), top = all.filter(x => x.priority === 'urgent' || x.priority === 'warn').slice(0, 5);
  if (!top.length) return '';
  const go = x => x.href ? esc(x.href) : '#follow-up';
  return `<section class="card home-tasks" style="margin-bottom:16px"><div class="card-h"><h3><span class="ico">${ico('check')}</span>مهام اليوم<small>${top.length} من ${all.length} في يحتاج متابعة</small></h3><a class="btn sm" href="#follow-up">عرض الكل ‹</a></div>
    <ul class="ht-list">${top.map(x => `<li><a href="${go(x)}"><span class="chip ${FOLLOW_PRI[x.priority][1]}">${FOLLOW_PRI[x.priority][0]}</span><span class="chip mut">${esc(x.typeLabel)}</span><b>${esc(x.title)}</b><span class="hint">${esc(x.detail || '')}</span></a></li>`).join('')}</ul></section>`;
}
/* ملخص المشتريات المفتوحة والعهدة في صف الأرقام */
function homeProcStat() {
  const X = DASH(); if (!X || !X.ready()) return stat({ icon: 'cart', val: '—', lbl: 'المشتريات المفتوحة', delta: 'جارٍ التحميل', href: 'proc' });
  const prO = (X.D.prs || []).filter(p => p.status === 'new' || p.status === 'approved').length;
  const ot = PROC.openTotals(X.D.pos || []);
  return stat({ icon: 'cart', val: fmt(prO + ot.count, 0), lbl: 'المشتريات المفتوحة',
    delta: `${prO} طلب · ${ot.count} أمر · إجمالي قيمة الأوامر المفتوحة ${fmt(ot.total)} ريال · <button type="button" data-act="payables" style="background:none;border:0;padding:0;font:inherit;color:inherit;font-weight:700;text-decoration:underline;cursor:pointer">المتبقي للسداد ${fmt(ot.remaining)} ريال</button> · أقرب موعد سداد ${ot.nearestDue || 'موعد السداد غير محدد'}`, href: 'proc' });
}
/* قائمة المتبقي للسداد: أوامر عليها رصيد فقط، والمجمّع مرة واحدة بدل أصليته */
function payablesDlg() {
  const X = DASH(); if (!X || !X.ready()) return;
  const rows = PROC.payableList(X.D.pos || []);
  openModal('المتبقي للسداد', rows.length ? `<div class="tw"><table><thead><tr><th>الأمر</th><th>المورد</th><th class="n">المتبقي</th><th>موعد الاستحقاق</th><th></th></tr></thead><tbody>
    ${rows.map(r => `<tr><td><b>${esc(r.no)}</b>${r.isGroup ? '<div><span class="chip mut">أمر مجمّع شهري</span></div>' : ''}</td><td>${esc(r.vendorName)}</td><td class="n"><b>${fmt(r.remaining)} ريال</b></td><td>${esc(r.dueLabel)}</td>
    <td><a class="btn sm" href="${esc(PROC.poLink(r.id))}">فتح التفاصيل</a></td></tr>`).join('')}</tbody></table></div>
    <p class="hint">الأمر المجمّع يظهر مرة واحدة برصيده وموعد سداده، وأوامره الأصلية تُفتح من تفاصيله.</p>`
    : '<div class="empty">لا توجد أوامر عليها رصيد متبقٍ للسداد.</div>');
}
function homeCustStat() {
  const X = DASH(), c = X && X.ready() && X.custody ? X.custody() : null;
  return stat({ icon: 'coin', val: c ? fmt(c.balance) : '—', unit: c ? 'ريال' : '', lbl: 'رصيد العهدة', delta: c ? esc(c.name) : 'لا توجد عهدة مفتوحة', href: 'cust' });
}
function heroHtml(feat) {
  const t = today(), dow = DOW[new Date(t + 'T00:00:00').getDay()];
  /* موسمية اللوحة: احتفال كامل إذا المناسبة القادمة (من بيانات الفعاليات والميلاد وإكمال السنوات) خلال 7 أيام، وهدوء في غيرها */
  const fest = !!feat && daysBetween(t, feat.date) >= 0 && daysBetween(t, feat.date) <= 7;
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
  const greet = hour < 12 ? 'صباح الخير' : 'مساء الخير';
  const dayNo = Math.floor((new Date(t + 'T00:00:00') - new Date(t.slice(0, 4) + '-01-01T00:00:00')) / 864e5);
  return `<section class="hero hero-calm hero-live ${fest ? 'hero-fest' : 'hero-quiet'}">${heroScene(fest)}
    <div class="txt"><h2>${greet}${ACC.nameOf && ACC.nameOf(S.uid) ? ' ' + esc(ACC.nameOf(S.uid)) : ''}</h2><p>نظام الموارد البشرية — قيمة المالية · التواصل الداخلي والمشتريات في مكان واحد.<span class="daily">${esc(HERO_DAILY[dayNo % HERO_DAILY.length])}</span></p>
    <span class="when">${esc(dow)}، ${esc(dateAr(t))}${feat ? ` · القادم: ${esc(feat.title)}` : ''}</span></div></section>`;
}
function featureCard(i) {
  const d = daysBetween(today(), i.date), k = i.kind === 'emp' ? 'co' : i.kind;
  const ev = i.src === 'event' ? i.ref : null;
  return `<div class="feature"><div class="dbox ${k}"><span>${MONTHS[Number(i.date.slice(5, 7)) - 1]}</span><b class="num">${Number(i.date.slice(8))}</b></div>
    <div style="flex:1"><div style="display:flex;gap:6px;justify-content:space-between;flex-wrap:wrap"><h4>${esc(i.title)}</h4><span><span class="chip ${k}">${esc(kindLabel(i))}</span> <span class="chip warn">${d === 0 ? 'اليوم' : `خلال ${d} يوم`}</span></span></div>
    <div class="meta">${esc(DOW[new Date(i.date + 'T00:00:00').getDay()])}، ${esc(dateAr(i.date))}${ev && ev.hijri ? ' · ' + esc(ev.hijri) : ''}</div>
    ${ev ? `<div class="qa">اطلب لهذا: <a class="btn sm" href="index.html?event=${encodeURIComponent(ev.id)}&title=${encodeURIComponent(ev.name || '')}&budget=${encodeURIComponent(ev.budgetId || '')}&line=${encodeURIComponent(ev.lineId || '')}#new">${ico('cart')}طلب شراء</a><button class="btn sm" data-act="qaIC" data-id="${esc(ev.id)}">${ico('wallet')}طلب صرف</button><button class="btn sm" data-act="qaEv" data-id="${esc(ev.id)}">${ico('gift')}الفعالية</button></div>` : ''}</div></div>`;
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

/* ---------- الموظف وتفصيل الصرف في حركات الصرف (حقول اختيارية: empId، subItem، dept) ----------
   البنود الخاصة بالموظفين (ميلاد، استقرار، تكريم، مولود، توديع، زواج، ترقية) يظهر فيها اختيار الموظف.
   البند يقدر يحدد ذلك يدويًا بالحقل perEmp ('yes' / 'no')، والافتراضي حسب اسم البند. */
const EMP_LINE_RE = /ميلاد|استقرار|تكريم|سنوات|مولود|توديع|زواج|ترقية|ترقيه/;
const isEmpLine = id => { const l = D.ic_lines.find(x => x.id === id); if (!l) return false; return l.perEmp === 'yes' || (l.perEmp !== 'no' && EMP_LINE_RE.test(l.name || '')); };
const subList = v => (Array.isArray(v) ? v : String(v || '').split(/\n|،|,/)).map(s => String(s).trim()).filter(Boolean);
/* خيارات التفصيل: المحفوظة في البند + المستخدمة سابقًا في حركاته */
const lineSubs = id => { const l = D.ic_lines.find(x => x.id === id); return [...new Set([...subList(l && l.subItems), ...D.ic_requests.filter(r => r.lineId === id && r.subItem).map(r => r.subItem)])]; };
const empOpts = () => [['', '— اختيار الموظف —'], ...[...D.ic_employees].sort((a, b) => (a.status === 'left') - (b.status === 'left') || String(a.name).localeCompare(String(b.name), 'ar'))
  .map(e => [e.id, `${e.name}${e.empNo ? ' · ' + e.empNo : ''}${e.status === 'left' ? ' (غادر)' : ''}`])];
const empById = id => D.ic_employees.find(e => e.id === id) || null;
/* تطبيع النص العربي للمطابقة: الهمزات والتاء المربوطة والمسافات */
const normAr = s => String(s || '').replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim().toLowerCase();
/* حفظ خيار تفصيل جديد في البند (إذا كتبته المستخدمة لأول مرة) */
async function addSubToLine(lineId, sub) {
  const l = D.ic_lines.find(x => x.id === lineId); sub = String(sub || '').trim();
  if (!l || !sub || subList(l.subItems).includes(sub)) return;
  try { await S.db.collection('ic_lines').doc(l.id).update({ subItems: [...subList(l.subItems), sub] }); } catch (e) {}
}
/* ملخص الصرف حسب التفصيل لبند معيّن */
function subBreak(entries, lineId) {
  const g = {}; for (const e of entries) if (e.lineId === lineId && e.subItem) g[e.subItem] = (g[e.subItem] || 0) + e.amount;
  return Object.entries(g).sort((a, b) => b[1] - a[1]);
}

function icReqForm(rec) {
  const isNew = !rec.id, ap = currentApproved(S.year) || D.ic_budgets.find(b => Number(b.year) === S.year);
  const v = isNew ? { id: newId('r'), type: 'request', budgetId: ap ? ap.id : '', lineId: '', date: yOf(today()) === S.year ? today() : `${S.year}-01-01`, title: '', beneficiary: '', amount: '', vendor: '', status: 'approved', eventId: '', procId: '', number: '', invoiceNo: '', paidDate: '', note: '', ...rec } : rec;
  if (isNew && v.eventId && !v.title) v.title = evName(v.eventId);
  openForm({
    title: isNew ? 'حركة صرف جديدة' : 'حركة صرف' + (!isNew && spClosed('ic', v.id) ? ' (مقفلة)' : ''), value: { ...v, type: spType(v) }, readonly: !can('ic') || (!isNew && spClosed('ic', v.id)),
    note: (!isNew && spClosed('ic', v.id) ? '<b>هذه الحركة مقفلة ماليًا:</b> للعرض فقط، والتعديل بعد إعادة فتحها من صفحة المصروفات (لإدارة النظام مع ذكر السبب).<br>' : '') + 'الربط بالميزانية اختياري: اختيار «خارج الميزانية» وتنحفظ الحركة بدون بند وما تُخصم من أي ميزانية، وتظهر في «صرف بدون ميزانية معتمدة». إذا ارتبطت بطلب شراء، تُحتسب تكلفتها مرة واحدة من هنا.',
    fields: [
      { k: 'type', l: 'نوع الحركة', t: 'select', o: Object.entries(SP_TYPES), req: 1 },
      { k: 'title', l: 'البيان', req: 1, full: 1 },
      { k: 'budgetId', l: 'الميزانية', t: 'select', o: () => [['', '— خارج الميزانية / بدون ربط —'], ...yBudgetOpts(0, false)] },
      { k: 'lineId', l: 'البند', t: 'select', o: x => x.budgetId ? lineOpts(x.budgetId) : [['', 'خارج الميزانية']] },
      { k: 'subItem', l: 'تفصيل الصرف', t: 'list', o: x => lineSubs(x.lineId), show: x => !!x.lineId || !!x.subItem, hint: 'اختيار من القائمة أو إدخال تفصيل جديد (مثل: المكافأة، الدرع، الضيافة) ويُحفظ في البند.' },
      { k: 'empId', l: 'الموظف', t: 'select', o: () => empOpts(), show: x => isEmpLine(x.lineId) || !!x.empId, hint: x => { const e = empById(x.empId); return e ? [e.dept, e.empNo ? 'الرقم ' + e.empNo : ''].filter(Boolean).join(' · ') : 'يرتبط الصرف بالموظف ويظهر عنده «تم الصرف».'; } },
      { k: 'date', l: 'التاريخ', t: 'date' },
      { k: 'amount', l: 'المبلغ (ريال)', t: 'number', req: 1 },
      { k: 'status', l: 'الحالة', t: 'select', o: Object.entries(IC_ST) },
      { k: 'beneficiary', l: 'المستفيد' },
      { k: 'dept', l: 'الإدارة', t: 'list', o: () => [...new Set([...D.ic_employees.map(e => e.dept), ...D.ic_requests.map(r => r.dept)].filter(Boolean))].sort() },
      { k: 'vendor', l: 'المورد', t: 'list', o: () => D.vendors.map(x => x.name) },
      { k: 'eventId', l: 'الفعالية المرتبطة', t: 'select', o: () => eventOpts(0) },
      { k: 'procId', l: 'طلب الشراء المرتبط', t: 'select', o: () => prOpts(0), hint: x => x.procId ? 'يُحتسب مرة واحدة: طلب الشراء المرتبط لن يُضاف مرة أخرى للإنفاق.' : '' },
      { k: 'poId', l: 'أمر الشراء الرسمي المرتبط', t: 'select', o: () => [['', '— غير مرتبط —'], ...(DASH() ? DASH().D.pos.filter(o => o.cat === 'التواصل الداخلي' && o.status !== 'cancelled').map(o => [o.id, `${PROC.displayNo(o)} · ${o.vendorName || ''} (${fmt(o.total)})`]) : [])], hint: x => x.poId ? 'أمر الشراء المرتبط لن يُحتسب مرة ثانية.' : 'أوامر الشراء المصنفة «التواصل الداخلي» تُحتسب تلقائيًا؛ الربط هنا فقط عند تسجيل نفس المبلغ في هذا الطلب.' },
      { k: 'custId', l: 'حركة العهدة المرتبطة', t: 'select', o: () => [['', '— غير مرتبط —'], ...(DASH() ? (DASH().D.ctx || []).filter(t => t.cat === 'التواصل الداخلي' && t.icLink && (t.type === 'exp' || t.type === 'fin')).map(t => [t.id, `${t.date || ''} · ${t.desc || 'مصروف عهدة'} (${fmt(num(t.amount))})`]) : [])], hint: x => x.custId ? 'حركة العهدة المرتبطة لن تُحتسب مرة ثانية.' : 'حركات العهدة بتصنيف «التواصل الداخلي» تُحتسب تلقائيًا؛ الربط هنا فقط عند تسجيل نفس المبلغ في هذا الطلب.' },
      { k: 'number', l: 'رقم الطلب' }, { k: 'invoiceNo', l: 'رقم الفاتورة' }, { k: 'paidDate', l: 'تاريخ السداد', t: 'date' }, { k: 'dueDate', l: 'موعد استحقاق السداد', t: 'date', hint: 'اختياري: للتنبيه قبل موعد السداد' },
      { k: 'payMethod', l: 'طريقة الدفع', t: 'select', o: [['', '—'], ...Object.entries(PAY_M)] },
      { k: 'links', l: 'روابط المرفقات (اختياري)', t: 'textarea', full: 1, rows: 2, hint: 'رابط في كل سطر: الفاتورة أو عرض السعر في OneDrive أو SharePoint. الروابط تبقى خاصة بحساب الشركة.' },
      { k: 'note', l: 'ملاحظات', t: 'textarea', full: 1 }],
    onChange: (x, k) => {
      if (k === 'procId' && x.procId) { const p = D.pr_requests.find(q => q.id === x.procId); if (p) return { amount: x.amount || prCost(p), title: x.title || p.title, vendor: x.vendor || p.vendor || '', eventId: x.eventId || p.eventId || '' }; }
      if (k === 'empId' && x.empId) { const e = empById(x.empId); if (e) return { beneficiary: e.name, dept: e.dept || x.dept || '', title: x.title || [lineName(x.lineId), e.name].filter(Boolean).join(' — ') }; }
    },
    onSave: async x => {
      /* تنبيه ازدواج مع العهدة/أمر الشراء قبل الحفظ، دون منع صارم */
      if (IC_COUNT.has(x.status) && !x.custId && !x.poId && !x.procId) {
        const sim = icSimilar({ amount: x.amount, date: x.date, invoice: x.invoiceNo, srcs: ['cust', 'po'], excludeSrc: 'ic', excludeId: x.id });
        if (sim.length) {
          const s0 = sim[0];
          if (confirm(`تنبيه ازدواج محتمل: يوجد ${simLabel(s0)}${sim.length > 1 ? ` و${sim.length - 1} سجل مشابه آخر` : ''}.\n\nهل هذا هو نفس المصروف؟\nموافق = نعم، يُربط به ولا يُحتسب مرتين.\nإلغاء = خيارات أخرى.`)) {
            if (s0.src === 'cust') x.custId = s0.id; else x.poId = s0.id;
          } else if (!confirm('حفظه كمصروف مستقل رغم التشابه؟ سيُحتسب مبلغه إضافة إلى السجل المشابه.')) throw new Error('dup-cancel');
        }
      }
      const lineId = x.budgetId ? x.lineId : '', empId = isEmpLine(lineId) || x.empId ? x.empId || '' : '';
      await save('ic_requests', { ...x, type: spType(x), lineId, empId, subItem: lineId ? x.subItem || '' : '', amount: num(x.amount) }, x.title);
      if (lineId && x.subItem) await addSubToLine(lineId, x.subItem);
    },
    onDelete: isNew ? null : x => remove('ic_requests', x, x.title).then(closeModal)
  });
}
function evForm(rec) {
  if (window.ICE && ICE.form) return ICE.form(rec);   // نموذج الفعالية الموسّع (ic-events.js)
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
  if (window.ICE && ICE.profile) return ICE.profile(id);   // ملف الفعالية (ic-events.js)
  const e = D.ic_events.find(x => x.id === id); if (!e) return;
  const ent = eventCost(id), sum = ent.filter(x => x.paid).reduce((a, x) => a + x.amount, 0), com = ent.filter(x => !x.paid).reduce((a, x) => a + x.amount, 0);
  const hist = (e.costItems || []).length ? `<h4 style="margin:16px 0 6px">تفصيل التكاليف المسجّلة من الإكسل</h4>${table([{ h: 'البند', v: c => esc(c.item) }, { h: 'المبلغ', n: 1, v: c => fmt(c.amount) }], e.costItems, { total: ['الإجمالي', fmt(e.costItems.reduce((a, c) => a + num(c.amount), 0))] })}` : '';
  openModal(e.name, `<dl class="kv"><dt>التاريخ</dt><dd>${esc(dateAr(e.date))}${e.hijri ? ' · ' + esc(e.hijri) : ''}</dd><dt>النوع</dt><dd><span class="chip ${evKind(e)}">${esc(e.type || e.dept || '—')}</span> ${stChip(EV_ST, e.status, ['done', 'closed'])}</dd>
      <dt>الفكرة</dt><dd>${esc(e.idea || '—')}</dd>${e.execution ? `<dt>المنفّذ</dt><dd>${esc(e.execution)}</dd>` : ''}<dt>التقديري</dt><dd class="num">${fmt(e.estCost)} ريال${e.planBudget ? ` · مقترح الخطة ${fmt(e.planBudget)}` : ''}</dd>
      <dt>المصروف الفعلي</dt><dd><b class="num">${fmt(sum)} ريال</b></dd><dt>الملتزم به</dt><dd><b class="num">${fmt(com)} ريال</b></dd>${e.note ? `<dt>ملاحظات</dt><dd>${esc(e.note)}</dd>` : ''}</dl>
      <h4 style="margin:16px 0 6px">الطلبات المرتبطة</h4>${table([{ h: 'النوع', v: x => x.src === 'ic' ? typeChip(spType(D.ic_requests.find(r => r.id === x.id))) : x.src === 'cust' ? '<span class="chip mut">عهدة</span>' : typeChip('po') }, { h: 'البيان', v: x => esc(x.title) }, { h: 'التاريخ', v: x => esc(x.date || '—'), nw: 1 }, { h: 'المبلغ', n: 1, v: x => fmt(x.amount) }], ent, { empty: 'لا توجد طلبات مرتبطة بعد' })}${hist}`,
    `<span class="actions"><a class="btn pri" href="index.html?event=${encodeURIComponent(e.id)}&title=${encodeURIComponent(e.name)}&budget=${encodeURIComponent(e.budgetId || '')}&line=${encodeURIComponent(e.lineId || '')}#new">${ico('cart')}طلب شراء رسمي</a><button class="btn" id="dIC">${ico('wallet')}إضافة صرف لها</button></span><span class="actions"><button class="btn" data-close>إغلاق</button><button class="btn pri" id="dEd">تعديل</button></span>`,
    m => { $('#dEd', m).onclick = () => evForm(e);
      $('#dIC', m).onclick = () => icReqForm({ eventId: id, title: e.name, budgetId: e.budgetId || undefined, lineId: e.lineId || undefined }); });
}
function empForm(rec) {
  if (window.ICJ && ICJ.wrapForm && ICJ.wrapForm(rec)) return;   // ملف الموظف ورحلته (ic-journey.js)
  const isNew = !rec.id;
  const v = isNew ? { id: newId('emp'), empNo: '', name: '', dept: '', title: '', email: '', joinDate: '', birthDate: '', status: 'active', note: '', ...rec } : rec;
  openForm({
    title: isNew ? 'موظف جديد' : 'بيانات الموظف', value: v, readonly: !can('ic'), note: isNew ? '' : empEntNote(v),
    fields: [{ k: 'name', l: 'الاسم', req: 1, full: 1 }, { k: 'empNo', l: 'الرقم الوظيفي' }, { k: 'dept', l: 'الإدارة', t: 'list', o: () => [...new Set(D.ic_employees.map(e => e.dept).filter(Boolean))] },
      { k: 'title', l: 'المسمى الوظيفي' }, { k: 'email', l: 'البريد' }, { k: 'joinDate', l: 'تاريخ الانضمام', t: 'date' }, { k: 'birthDate', l: 'تاريخ الميلاد', t: 'date' },
      { k: 'status', l: 'الحالة', t: 'select', o: [['active', 'على رأس العمل'], ['left', 'غادر']] },
      { k: 'leaveDate', l: 'تاريخ انتهاء العلاقة الوظيفية', t: 'date', show: x => x.status === 'left', hint: 'توقف الاستحقاقات بعده ويبقى سجله السابق' }, { k: 'note', l: 'ملاحظات', t: 'textarea', full: 1 }],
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
    onDelete: isNew ? null : async x => { if (D.ic_lines.some(l => l.budgetId === x.id)) { toast('حذف بنود الميزانية أولًا.', 'bad'); return; } await remove('ic_budgets', x, x.label); closeModal(); }
  });
}
function lineForm(rec) {
  const isNew = !rec.id;
  const v0 = isNew ? { id: newId('l'), budgetId: rec.budgetId, name: '', qty: '', unit: '', amount: '', perEmp: '', subItems: '', order: D.ic_lines.filter(l => l.budgetId === rec.budgetId).length + 1, ...rec } : rec;
  const v = { perEmp: '', ...v0, subItems: subList(v0.subItems).join('\n') };
  openForm({
    title: isNew ? 'بند جديد' : 'تعديل البند', value: v, readonly: !can('ic'),
    fields: [{ k: 'name', l: 'اسم البند', req: 1, full: 1 }, { k: 'qty', l: 'العدد (نص حر)', hint: 'مثال: 12 جلسة' }, { k: 'unit', l: 'تكلفة الوحدة (نص حر)' },
      { k: 'amount', l: 'المبلغ (ريال)', t: 'number', req: 1 }, { k: 'order', l: 'الترتيب', t: 'number' }, { k: 'budgetId', l: 'الميزانية', t: 'select', o: () => yBudgetOpts(0, false) },
      { k: 'perEmp', l: 'مرتبط بالموظفين؟', t: 'select', o: [['', 'تلقائي حسب اسم البند'], ['yes', 'نعم: اختيار الموظف في كل صرف'], ['no', 'لا']] },
      { k: 'subItems', l: 'خيارات تفصيل الصرف', t: 'textarea', full: 1, rows: 3, hint: 'كل خيار في سطر، مثل: المكافأة النقدية، الدرع، الاحتفال والضيافة. تظهر كخيارات عند تسجيل الصرف على هذا البند.' }],
    onSave: async x => { await save('ic_lines', { ...x, amount: num(x.amount), order: num(x.order), subItems: subList(x.subItems) }, x.name); await syncBudget(x.budgetId); },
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
/* أرقام اللوحة بدون كسور (أقرب ريال)، والمبالغ الدقيقة في نافذة الحركة وفي Excel */
const fmt0 = n => fmt(Math.round(num(n)) || 0, 0);
/* حالة البند: ضمن الميزانية / قارب ينتهي (80% فأكثر) / متجاوز */
function lineState(amount, used) {
  const a = num(amount);
  if (!a) return used > 0.005 ? 'over' : '';
  const p = used / a * 100;
  return p > 100.0001 ? 'over' : p >= 80 ? 'near' : 'ok';
}
const LINE_ST = { ok: ['good', 'ضمن الميزانية'], near: ['warn', 'قارب ينتهي'], over: ['bad', 'متجاوز'] };
const lineStChip = k => k ? `<span class="chip ${LINE_ST[k][0]}">${LINE_ST[k][1]}</span>` : '<span class="hint">—</span>';
/* مؤشر الوقت مقابل الميزانية: باقي من الفترة والمتاح، وتوقع المدة اللي تكفيها الميزانية بنفس المعدل */
function icPace(appr, used, A) {
  if (!appr.length || !A) return '';
  const t = today(), start = appr.map(b => b.start || `${b.year}-01-01`).sort()[0], end = appr.map(b => b.end || `${b.year}-12-31`).sort().slice(-1)[0];
  const avail = A - used, total = Math.max(1, daysBetween(start, end) + 1);
  if (t < start) return `<div class="card pace mt"><div><b>لم تبدأ فترة الميزانية بعد</b><div class="hint">تبدأ ${esc(dateAr(start))} · متاح <span class="num">${fmt0(avail)}</span> ريال</div></div></div>`;
  const left = Math.max(0, daysBetween(t, end)), gone = Math.min(total, daysBetween(start, t) + 1);
  let proj;
  if (t > end) proj = 'انتهت فترة الميزانية';
  else if (avail <= 0) proj = avail < 0 ? `تجاوز الصرف المعتمد بـ <span class="num">${fmt0(-avail)}</span> ريال` : 'استُخدمت الميزانية بالكامل';
  else if (used <= 0) proj = 'لا يوجد صرف حتى الآن';
  else { const d = Math.floor(avail / (used / gone)), at = new Date(t + 'T00:00:00'); at.setDate(at.getDate() + d);
    const iso = `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`;
    proj = iso >= end ? 'بهذا المعدل تكفي الميزانية حتى نهاية الفترة' : `بهذا المعدل تكفي الميزانية حتى <b>${esc(dateAr(iso))}</b>`; }
  const tp = Math.min(100, gone / total * 100), up = pct(used, A);
  return `<div class="card pace mt"><div class="pace-main"><b>${t > end ? 'انتهت الفترة' : `باقي <span class="num">${left}</span> يوم`} · ${avail < 0 ? 'تجاوز' : 'متاح'} <span class="num">${fmt0(Math.abs(avail))}</span> ريال</b><div class="hint">${proj}</div></div>
    <div class="pace-bars"><div><span class="hint">مضى من الفترة</span>${pbar(tp, 100)}</div><div><span class="hint">استُخدم من الميزانية</span>${pbar(up, 100)}</div></div></div>`;
}
PAGES['ic-dashboard'] = {
  html(parts) {
    const y = S.year, ic = icYear(y);
    const appr = ic.budgets.filter(b => b.status === 'approved' || b.status === 'closed'), unk = ic.budgets.filter(b => b.status === 'unknown'), prop = ic.budgets.filter(b => b.status === 'proposed');
    const A = appr.reduce((a, b) => a + num(b.amount), 0), sp = appr.reduce((a, b) => a + ic.byB[b.id].spent, 0), cm = appr.reduce((a, b) => a + ic.byB[b.id].committed, 0);
    const nob = M().entries.filter(e => e.src === 'ic' && !e.budgetId && e.year === y);   // حركات «خارج الميزانية»: ما تُخصم من أي ميزانية
    const unkSum = unk.reduce((a, b) => a + ic.byB[b.id].spent + ic.byB[b.id].committed, 0), nobSum = nob.reduce((a, e) => a + e.amount, 0), histSum = ic.histAppr.reduce((a, e) => a + e.amount, 0), outside = unkSum + nobSum + histSum;
    const iss = D.ic_issues.filter(i => !i.year || Number(i.year) === y).sort((a, b) => (a.status === 'resolved') - (b.status === 'resolved'));
    const sevC = { high: 'bad', medium: 'warn', low: 'mut' }, sevL = { high: 'عالية', medium: 'متوسطة', low: 'منخفضة' };
    const evs = D.ic_events.filter(e => yOf(e.date) === y), done = evs.filter(evIsDone);
    const used = sp + cm, avail = A - used;
    const usedL = l => ic.byL[l.id].spent + ic.byL[l.id].committed;
    const rank = { over: 0, near: 1, ok: 2, '': 3 };
    const lineTable = (b, ls) => table([
      { h: 'البند', v: l => { const sb = subBreak(ic.ent, l.id); return `<b>${esc(l.name)}</b>${sb.length ? `<div class="hint">${sb.map(([k, a]) => `${esc(k)} <span class="num">${fmt0(a)}</span>`).join(' · ')}</div>` : ''}`; } },
      { h: 'المعتمد', n: 1, v: l => fmt0(l.amount) },
      { h: 'الفعلي', n: 1, v: l => fmt0(ic.byL[l.id].spent) },
      { h: 'الملتزم به', n: 1, v: l => fmt0(ic.byL[l.id].committed) },
      { h: 'المتبقي', n: 1, v: l => { const r = num(l.amount) - usedL(l); return `<span dir="ltr" style="color:${r < 0 ? 'var(--bad)' : 'inherit'}">${fmt0(r)}</span>`; } },
      { h: 'الاستهلاك', v: l => pbar(usedL(l), num(l.amount)) }, { h: 'الحالة', v: l => lineStChip(lineState(l.amount, usedL(l))) }],
      [...ls].sort((a, c) => rank[lineState(a.amount, usedL(a))] - rank[lineState(c.amount, usedL(c))] || (a.order ?? 99) - (c.order ?? 99)),
      { empty: 'لا توجد بنود لهذه الميزانية', click: l => 'ln:' + l.id, total: ['الإجمالي', fmt0(ls.reduce((a, l) => a + num(l.amount), 0)), fmt0(ic.byB[b.id].spent), fmt0(ic.byB[b.id].committed), fmt0(num(b.amount) - ic.byB[b.id].spent - ic.byB[b.id].committed), '', ''] });
    const budSec = b => { const u = ic.byB[b.id], ls = ic.lines.filter(l => l.budgetId === b.id), ub = u.spent + u.committed;
      const un = ic.ent.filter(e => e.budgetId === b.id && !ic.byL[e.lineId] && !e.hist);
      return `<section class="card mt"><div class="card-h"><h3>${esc(b.label)} ${stChip(B_ST, b.status, ['approved'], ['closed'])}<small>${esc(dateAr(b.start))} – ${esc(dateAr(b.end))}${b.approvedOn ? ' · اعتماد ' + esc(dateAr(b.approvedOn)) : ''} · النقر على البند لعرض حركاته</small></h3>
        <div style="min-width:220px">${pbar(ub, num(b.amount))}<div class="hint num">${fmt0(ub)} من ${fmt0(b.amount)} ريال</div></div></div>
        ${lineTable(b, ls)}
        ${un.length ? `<div class="pad hint">صرف غير مربوط ببند: <b class="num">${fmt0(un.reduce((a, e) => a + e.amount, 0))} ريال</b> (${un.map(e => esc(e.title)).slice(0, 4).join('، ')}) · <a href="#ic-spend" data-act="needLink">ربطها ‹</a></div>` : ''}</section>`; };
    /* صرف قبل الاعتماد: مختصر (الإجمالي وأعلى 3 بنود) داخل قسم قابل للطي */
    const unkSec = unk.length ? (() => { const ls = ic.lines.filter(l => unk.some(b => b.id === l.budgetId)).map(l => [l, usedL(l)]).filter(x => x[1] > 0).sort((a, c) => c[1] - a[1]);
      return `<details class="card mt fold"><summary><b>صرف قبل الاعتماد</b><span class="chip bad">${unk.map(b => esc(b.label)).join('، ')}</span><b class="num">${fmt0(unkSum)} <small class="hint">ريال</small></b></summary>
        <div class="pad">${ls.length ? `<p class="hint" style="margin:0 0 8px">أعلى البنود صرفًا:</p>${hbars(ls.slice(0, 3).map(([l, v]) => [l.name, Math.round(v)]))}` : '<div class="empty">لا يوجد صرف</div>'}
        ${ls.length > 3 ? `<p class="hint">و${ls.length - 3} بنود أخرى.</p>` : ''}<p style="margin:10px 0 0"><a href="#ic-spend" data-act="spB" data-id="${esc(unk[0].id)}">عرض كل الحركات ‹</a></p></div></details>`; })() : '';
    const propSec = prop.length ? `<details class="card mt fold"><summary><b>ميزانيات مقترحة</b><span class="chip warn">${prop.length}</span><b class="num">${fmt0(prop.reduce((a, b) => a + num(b.amount), 0))} <small class="hint">ريال</small></b></summary>
        ${prop.map(b => { const ls = ic.lines.filter(l => l.budgetId === b.id); return `<div class="pad"><b>${esc(b.label)}</b> <a href="#ic-request" data-act="req" data-id="${esc(b.id)}">خطاب طلب الاعتماد ‹</a></div>${table([{ h: 'البند', v: l => esc(l.name) }, { h: 'المبلغ', n: 1, v: l => fmt0(l.amount) }], ls, { empty: 'لا توجد بنود', total: ['الإجمالي', fmt0(ls.reduce((a, l) => a + num(l.amount), 0))] })}`; }).join('')}</details>` : '';
    const hd = head(`لوحة قيادة التواصل الداخلي ${y}`, 'الميزانية المعتمدة والمستخدم منها والمتاح، وحالة كل بند. المبالغ مقرّبة لأقرب ريال.', `<button class="btn" data-act="xl">${ico('download')}تصدير Excel كامل</button>` + addBtn('ic', 'newReq', 'حركة صرف')) +
      '', st = `<div class="grid g4f">${stat({ icon: 'wallet', val: fmt0(A), unit: 'ريال', lbl: 'المعتمد', delta: appr.length ? appr.map(b => esc(b.label)).join('، ') : 'لا توجد ميزانية معتمدة' })}
        ${stat({ icon: 'coin', val: fmt0(sp), unit: 'ريال', lbl: 'المصروف الفعلي', delta: A ? `${pct(sp, A).toFixed(0)}% من المعتمد` : '' })}
        ${stat({ icon: 'clock', val: fmt0(cm), unit: 'ريال', lbl: 'الملتزم به', delta: outside ? (histSum ? `خارج المعتمد ${fmt0(outside)} ريال (منها تاريخية ${fmt0(histSum)})` : `بدون ميزانية ${fmt0(outside)} ريال`) : 'ينقص المتاح' })}
        ${stat({ icon: 'chart', val: fmt0(avail), unit: 'ريال', lbl: 'المتاح', tone: avail < 0 ? 'bad' : '', delta: avail < 0 ? 'تجاوز للميزانية' : A ? `${pct(avail, A).toFixed(0)}% من المعتمد` : '' })}</div>`, body = `
      ${icPace(appr, used, A)}
      ${appr.map(budSec).join('') || (ic.budgets.length ? `<div class="card mt empty">لا توجد ميزانية معتمدة لسنة ${y}.</div>` : `<div class="card mt empty">لا توجد ميزانيات لسنة ${y}. <a href="#ic-setup">إضافة ميزانية</a></div>`)}
      ${unkSec}${propSec}
      <div class="grid g21 mt"><section class="card"><div class="card-h"><h3>الإنفاق الشهري ${y}</h3></div><div class="pad"><div class="fig" id="icChart"></div></div></section>
        <section class="card"><div class="card-h"><h3>الفعاليات المنفذة<small>${done.length} من ${evs.length} فعالية</small></h3><a class="more" href="#ic-events" style="text-decoration:none">كل الفعاليات ‹</a></div>${table([{ h: 'التاريخ', v: e => esc(e.date), nw: 1 }, { h: 'الفعالية', v: e => esc(e.name) }, { h: 'التكلفة', n: 1, v: e => fmt0(eventCost(e.id).filter(x => x.paid).reduce((a, x) => a + x.amount, 0) || e.costSpent) }], done, { empty: 'لا توجد فعاليات منفذة' })}</section></div>
      <details class="card mt fold" ${iss.some(i => i.status !== 'resolved') ? 'open' : ''}><summary><b>ملاحظات المطابقة</b><span class="chip ${iss.some(i => i.status !== 'resolved') ? 'warn' : 'mut'}">${iss.filter(i => i.status !== 'resolved').length} مفتوحة</span><button class="btn sm" data-act="newIss">${ico('plus')}ملاحظة</button></summary>
          <div class="pad" style="display:flex;flex-direction:column;gap:8px;max-height:420px;overflow:auto">${iss.length ? iss.map(i => `<div class="card" style="padding:10px 12px;box-shadow:none;${i.status === 'resolved' ? 'opacity:.6' : ''}">
            <div style="display:flex;gap:6px;justify-content:space-between"><span class="chip ${sevC[i.severity] || 'mut'}">${sevL[i.severity] || '—'}</span><button class="btn sm" data-act="togIss" data-id="${esc(i.id)}">${i.status === 'resolved' ? 'إعادة فتح' : 'تمت المعالجة'}</button></div>
            <div style="margin-top:6px;font-size:14px">${esc(i.text)}</div><div class="hint">${esc(i.source || '')}</div></div>`).join('') : '<div class="empty">لا توجد ملاحظات</div>'}</div></details>`;
    /* parts: لوحة القيادة الموسّعة (ic-dash.js) تعيد استخدام الأقسام التفصيلية تحت مؤشراتها */
    return parts ? { hd, st, body } : hd + st + body;
  },
  mount(root) {
    const ic = icYear(S.year), el = $('#icChart', root);
    if (el) lineChart(el, [{ v: monthly(ic.ent, S.year), c: '#6A55B5' }]);
    onAct(root, { xl: () => {
      const y = S.year, ic = icYear(y), bIds = new Set(ic.budgets.map(b => b.id));
      exportXlsx(`تقرير-التواصل-الداخلي-${y}.xlsx`, [
        ['الميزانيات', ic.budgets.map(b => ({ 'الميزانية': b.label, 'الحالة': B_ST[b.status] || b.status, 'من': b.start, 'إلى': b.end, 'المبلغ': num(b.amount), 'المصروف الفعلي': ic.byB[b.id].spent, 'الملتزم به': ic.byB[b.id].committed, 'المتاح': num(b.amount) - ic.byB[b.id].spent - ic.byB[b.id].committed }))],
        ['البنود', ic.lines.map(l => ({ 'الميزانية': budName(l.budgetId), 'البند': l.name, 'العدد': l.qty, 'الوحدة': l.unit, 'المعتمد': num(l.amount), 'المصروف الفعلي': ic.byL[l.id].spent, 'الملتزم به': ic.byL[l.id].committed, 'المتبقي': num(l.amount) - ic.byL[l.id].spent - ic.byL[l.id].committed }))],
        ['المصروفات', D.ic_requests.filter(r => bIds.has(r.budgetId) || (!r.budgetId && yOf(r.date) === y)).map(r => ({ 'التاريخ': r.date, 'النوع': SP_TYPES[spType(r)], 'البيان': r.title, 'المستفيد': r.beneficiary, 'البند': r.budgetId ? lineName(r.lineId) : 'خارج الميزانية', 'تفصيل الصرف': r.subItem || '', 'الموظف': (empById(r.empId) || {}).name || '', 'الإدارة': r.dept || '', 'الفعالية': evName(r.eventId), 'المبلغ': num(r.amount), 'الحالة': IC_ST[r.status] || r.status, 'الفاتورة': r.invoiceNo || '', 'السداد': r.paidDate || '' }))],
        ['الفعاليات', D.ic_events.filter(e => yOf(e.date) === y).map(e => ({ 'التاريخ': e.date, 'الفعالية': e.name, 'النوع': e.type || e.dept, 'الحالة': EV_ST[e.status] || e.status, 'التقديري': num(e.estCost), 'الفعلي': eventCost(e.id).filter(x => x.paid).reduce((a, x) => a + x.amount, 0) || num(e.costSpent), 'الملتزم به': eventCost(e.id).filter(x => !x.paid).reduce((a, x) => a + x.amount, 0), 'الفكرة': e.idea, 'المنفذ': e.execution }))],
        ['الموظفون', D.ic_employees.map(e => ({ 'الرقم': e.empNo, 'الاسم': e.name, 'الإدارة': e.dept, 'الانضمام': e.joinDate, 'الميلاد (يوم/شهر)': (e.birthDate ? e.birthDate.slice(5) : e.birthday || '').split('-').reverse().join('/'), 'الحالة': e.status === 'left' ? 'غادر' : 'على رأس العمل' }))],
        ['الاستحقاقات', annivs(y).filter(a => ENT_K[a.kind]).map(a => ({ 'النوع': ENT_K[a.kind], 'التاريخ': a.date, 'الموظف': a.emp.name, 'المبلغ الفعلي': entPaid(a, y) ? entActual(a, y) : '', 'الصرف': entStText(a, y) }))],
        ['ملاحظات المطابقة', D.ic_issues.filter(i => !i.year || Number(i.year) === y).map(i => ({ 'الأهمية': i.severity, 'الملاحظة': i.text, 'المصدر': i.source, 'الحالة': i.status === 'resolved' ? 'تمت' : 'مفتوحة' }))]
      ]);
    }, newReq: () => icReqForm({}), newIss: () => issueForm({}),
      /* البند ← صفحة المصروفات مفلترة على البند ومفتوحة عليه */
      open: k => { if (k.startsWith('ln:')) spendGo({ ln: k.slice(3) }); },
      needLink: () => spendGo({ ln: '_need' }), spB: id => spendGo({ b: id }), req: id => { setF('ic-request', 'b', id); location.hash = 'ic-request'; },
      togIss: id => { const i = D.ic_issues.find(x => x.id === id); if (i) save('ic_issues', { ...i, status: i.status === 'resolved' ? 'open' : 'resolved' }, i.text.slice(0, 60)); } });
  }
};

/* المصروفات: كل حركات صرف السنة في مكان واحد. طلبات الصرف (ic_requests) قابلة للتعديل،
   وطلبات الشراء القديمة وأوامر الشراء الرسمية تُقرأ من M().entries (نفس الحساب، كل مبلغ مرة واحدة) وتنفتح للقراءة فقط */
function spendRows(y) {
  const bIds = new Set(icYear(y).budgets.map(b => b.id)), E = M(), rows = [];
  const prEv = id => (E.prById[id] || {}).eventId || '';
  const empByName = Object.fromEntries(D.ic_employees.map(e => [String(e.name || '').trim(), e.id]));
  for (const r of D.ic_requests) {
    if (!(bIds.has(r.budgetId) || (!r.budgetId && yOf(r.date) === y))) continue;
    const custTx = r.custId && DASH() ? (DASH().D.ctx || []).find(t => t.id === r.custId) : null;
    const emp = empById(r.empId) || empMatchName(r.beneficiary) || (custTx ? empMatchName(custTx.empName) || empMatchName(empFromDesc(custTx.desc)) : null);
    rows.push({ key: 'ic:' + r.id, src: 'ic', date: r.date || '', title: r.title, who: r.beneficiary || r.vendor || '', type: spType(r), budgetId: r.budgetId || '', lineId: r.lineId || '',
      eventId: (() => { const ev = D.ic_events.find(e => e.id === (r.eventId || (r.procId ? prEv(r.procId) : ''))); return ev && ev.status !== 'cancelled' ? ev.id : ''; })(), amount: num(r.amount), counted: IC_COUNT.has(r.status), st: r.status, chip: stChip(IC_ST, r.status),
      sub: r.subItem || '', emp: emp ? emp.name : (r.beneficiary || (custTx ? empFromDesc(custTx.desc) : '')), empKey: emp ? emp.id : (empByName[String(r.beneficiary || '').trim()] || ''),
      /* تحتاج ربط: حركة بدون تاريخ، أو على ميزانية بدون بند (خارج الميزانية اختيار مقصود فما تنحسب منها) */
      need: !r.date || (!!r.budgetId && !r.lineId),
      inv: r.invoiceNo || (r.paidDate ? 'سُدد ' + r.paidDate : ''), vendor: r.vendor || '', link: r.procId || r.poId || r.custId ? `<span class="chip co" title="محتسب مرة واحدة">${ico('link')} ${r.custId ? 'عهدة' : r.poId ? 'أمر شراء' : 'طلب شراء'}</span>` : '' });
  }
  for (const e of E.entries) {
    if (e.src === 'ic' || e.year !== y) continue;
    const p = e.src === 'pr' ? E.prById[e.id] : null;
    rows.push({ key: e.src + ':' + e.id, src: e.src, date: e.date, title: e.title, who: p ? p.vendor || '' : (String(e.title).split(' · ')[1] || ''), type: 'po', budgetId: e.budgetId, lineId: e.lineId, eventId: e.eventId,
      amount: e.amount, counted: true, st: e.paid ? 'paid' : 'approved', chip: p ? stChip(PR_ST, p.status) : e.src === 'po' ? (e.paid ? '<span class="chip good">مقفل · فعلي</span>' : '<span class="chip warn">ملتزم به</span>') : '<span class="chip good">فعلي</span>',
      sub: '', emp: '', empKey: '', need: false, inv: p ? p.invoiceNo || '' : '', vendor: p ? p.vendor || '' : '',
      link: `<span class="chip mut">${e.src === 'po' ? 'من مكتب المشتريات' : e.src === 'cust' ? 'من العهدة' : 'طلب شراء تواصل'}</span>` });
    Object.assign(rows[rows.length - 1], { sub: e.subItem || '', emp: (empById(e.empId) || {}).name || e.empName || '', empKey: e.empId || '',
      link: rows[rows.length - 1].link + (e.linked ? ` <span class="chip co" title="مربوط من التواصل الداخلي">${ico('link')} مربوط</span>` : '') });
  }
  /* حركات عهدة قديمة بتصنيف التواصل الداخلي دون ربط (icLink غير موجود): تظهر في مركز الصرف بدعوة ربط، حتى لو العهدة مقفلة، دون احتسابها قبل الربط */
  const X0 = DASH();
  if (X0) for (const t of (X0.D.ctx || [])) {
    if (t.cat !== 'التواصل الداخلي' || t.icLink !== undefined || !(t.type === 'exp' || t.type === 'fin') || yOf(t.date) !== y) continue;
    const en = t.empName || empFromDesc(t.desc), em = empMatchName(en);
    rows.push({ key: 'cust:' + t.id, src: 'cust', date: t.date || '', title: t.desc || 'مصروف عهدة', who: '', type: 'po', budgetId: '', lineId: '', eventId: '',
      amount: num(t.amount), counted: false, st: 'draft', chip: '<span class="chip warn">تحتاج ربط</span>', sub: '', emp: em ? em.name : en, empKey: em ? em.id : '', need: true,
      inv: t.invoice || '', vendor: '', link: '<span class="chip mut">من العهدة · غير مربوطة</span>' });
  }
  /* طلبات الشراء المعتمدة من مكتب المشتريات للتواصل الداخلي (من فعالية أو بتصنيف التواصل) وما صدر لها أمر شراء:
     تطلع هنا مباشرة مربوطة بميزانيتها وبندها وفعاليتها بدون أي ربط يدوي. ما تنحسب لأن الطلب ما فيه أسعار؛ المبلغ ينحسب من أمر الشراء لما يصدر */
  if (X0 && X0.D.prs) {
    const from = set().poFrom || '', hasPO = new Set((X0.D.pos || []).filter(o => o.status !== 'cancelled' && o.prId).map(o => o.prId));
    for (const p of X0.D.prs) {
      if (p.status !== 'approved' || hasPO.has(p.id) || !(prEventOf(p) || p.cat === 'التواصل الداخلي')) continue;
      const d = String(p.date || '').slice(0, 10) || (p.createdAt ? new Date(p.createdAt).toISOString().slice(0, 10) : '');
      if (from && d && d < from) continue;
      const pev = prEventOf(p), ev = pev ? D.ic_events.find(e => e.id === pev) : null;
      const b = (p.icBudgetId && D.ic_budgets.find(x => x.id === p.icBudgetId)) || D.ic_budgets.filter(x => (x.start || '') <= d && (x.end || '9999') >= d).sort((a, c) => (c.status === 'approved') - (a.status === 'approved'))[0];
      if ((b && bIds.has(b.id) ? y : yOf(d)) !== y) continue;
      rows.push({ key: 'ppr:' + p.id, src: 'ppr', date: d, title: `${PROC.displayNo(p)} · ${p.purpose || 'طلب شراء'}`, who: p.requester || '', type: 'po', budgetId: b ? b.id : '', lineId: p.icLineId || (ev && ev.lineId) || '',
        eventId: ev && ev.status !== 'cancelled' ? ev.id : '', amount: 0, noAmt: true, counted: false, st: 'approved', chip: '<span class="chip warn">معتمد · بانتظار أمر الشراء</span>', sub: '', emp: '', empKey: '', need: false,
        inv: '', vendor: '', link: `<span class="chip mut">من مكتب المشتريات</span> <span class="chip co" title="مربوط تلقائيًا">${ico('link')} مربوط</span>` });
    }
  }
  /* طلبات شراء التواصل غير المحتسبة (مسودة أو بانتظار الاعتماد): تظهر للمتابعة وما تدخل في المجموع */
  for (const p of D.pr_requests) {
    if (PR_COUNT.has(p.status) || E.refBy[p.id]) continue;
    if ((p.icBudgetId && bIds.has(p.icBudgetId) ? y : yOf(p.date)) !== y) continue;
    rows.push({ key: 'pr:' + p.id, src: 'pr', date: p.date || '', title: p.title, who: p.vendor || '', type: 'po', budgetId: p.icBudgetId || '', lineId: p.icLineId || '', eventId: p.eventId || '',
      amount: prCost(p), counted: false, st: ['rejected', 'cancelled'].includes(p.status) ? 'rejected' : 'draft', chip: stChip(PR_ST, p.status), sub: '', emp: '', empKey: '', need: false,
      inv: p.invoiceNo || '', vendor: p.vendor || '', link: '<span class="chip mut">طلب شراء تواصل</span>' });
  }
  return rows.sort((a, b) => String(b.date).localeCompare(String(a.date)));
}
const spLine = r => {
  if (r.need) return `<span class="chip warn">تحتاج ربط</span>${r.lineId ? ` <span class="hint">${esc(lineName(r.lineId))}</span>` : ''} <button class="btn sm" type="button" data-act="link" data-id="${esc(r.key)}">ربط</button>`;
  if (!r.budgetId) return '<span class="chip mut">خارج الميزانية</span>';
  return `${esc(lineName(r.lineId) || '— غير مربوط ببند')}${r.sub ? ` <span class="hint">› ${esc(r.sub)}</span>` : ''}`;
};
const spCols = (withEv) => [{ h: 'التاريخ', v: r => r.date ? esc(r.date) : '<span class="chip warn">بدون تاريخ</span>', nw: 1 },
  { h: 'البيان', v: r => `<b>${esc(r.title)}</b>${withEv && r.eventId ? ` <span class="chip occ">${esc(evName(r.eventId) || 'فعالية')}</span>` : ''} ${r.link}` },
  { h: 'الموظف', v: r => r.emp ? esc(r.emp) : '<span class="hint">—</span>' }, { h: 'البند › التفصيل', v: spLine },
  { h: 'المبلغ', n: 1, v: r => r.noAmt ? '<span class="hint" title="الطلب ما فيه أسعار">يتحدد بأمر الشراء</span>' : r.counted ? fmt(r.amount) : `<span class="hint" title="غير محتسب">${fmt(r.amount)}</span>` }, { h: 'الحالة', v: r => r.chip }];
const spSum = rs => rs.filter(r => r.counted).reduce((a, r) => a + r.amount, 0);
/* فتح صفحة المصروفات بفلتر معيّن (من لوحة القيادة) */
function spendGo(f) {
  S.f['ic-spend'] = { ...f }; setTab('ic-spend', 'line');
  const o = S.spOpen || (S.spOpen = new Set()); if (f.ln) o.add('line:' + f.ln);
  if (location.hash === '#ic-spend') render(); else location.hash = 'ic-spend';
}
const SP_VIEWS = [['line', 'حسب البند'], ['ev', 'حسب الفعالية'], ['month', 'حسب الشهر'], ['list', 'القائمة']];
PAGES['ic-spend'] = {
  html() {
    const y = S.year, ic = icYear(y), pg = 'ic-spend', q = F(pg, 'q'), st = F(pg, 'st'), ln = F(pg, 'ln'), ty = F(pg, 'ty'), bf = F(pg, 'b'), em = F(pg, 'emp'), mo = F(pg, 'm');
    const tv = tabOf('ic-spend', 'line'), view = SP_VIEWS.some(v => v[0] === tv) ? tv : tv === 'grp' ? 'ev' : 'line';
    const all = spendRows(y);
    const rows = all.filter(r => (!st || r.st === st) && (!ty || r.type === ty) && (!bf || (bf === '_out' ? !r.budgetId : r.budgetId === bf))
      && (!ln || (ln === '_out' ? !r.budgetId : ln === '_need' ? r.need : r.lineId === ln)) && (!em || r.empKey === em) && (!mo || (mo === '_nd' ? !r.date : String(r.date).slice(0, 7) === mo))
      && match(q, r.title, r.who, r.inv, r.emp, r.sub, r.vendor, evName(r.eventId)));
    const cnt = rows.filter(r => r.counted), paid = cnt.filter(r => r.st === 'paid'), noLine = cnt.filter(r => !r.lineId), needN = rows.filter(r => r.need).length;
    const open = S.spOpen || (S.spOpen = new Set());
    const grpHtml = (key, title, sub, rs, extra = '') => `<details class="card mt" data-g="${esc(view + ':' + key)}" ${open.has(view + ':' + key) ? 'open' : ''}><summary class="sp-sum">
        <b style="flex:1;min-width:160px">${title}${sub ? ` <span class="hint">${sub}</span>` : ''}</b><span class="chip mut">${rs.length} حركة</span>${rs.some(r => r.need) ? '<span class="chip warn">تحتاج ربط</span>' : ''}<b class="num">${fmt(spSum(rs))} <small class="hint">ريال</small></b></summary>
        ${extra}${table(spCols(view !== 'ev'), rs, { click: r => r.key })}</details>`;
    let body;
    if (view === 'list') body = `<section class="card">${table(spCols(true), rows, { empty: 'لا توجد حركات صرف', click: r => r.key, total: ['الإجمالي المحتسب', '', '', '', fmt(spSum(rows)), ''] })}</section>`;
    else if (view === 'line') {
      const g = {}; rows.forEach(r => { (g[r.lineId && ic.byL[r.lineId] ? r.lineId : r.budgetId ? '_nl' : '_out'] ||= []).push(r); });
      const keys = [...ic.lines.map(l => l.id).filter(k => g[k]), ...Object.keys(g).filter(k => !ic.byL[k] && k !== '_nl' && k !== '_out'), ...['_nl', '_out'].filter(k => g[k])];
      body = keys.map(k => { const l = D.ic_lines.find(x => x.id === k), rs = g[k];
        const sb = {}; rs.filter(r => r.counted && r.sub).forEach(r => { sb[r.sub] = (sb[r.sub] || 0) + r.amount; });
        const sbs = Object.entries(sb).sort((a, b) => b[1] - a[1]);
        const extra = sbs.length ? `<div class="pad" style="padding-block:10px 0"><span class="hint">تفصيل الصرف:</span> ${sbs.map(([s, a]) => `<span class="chip mut">${esc(s)} · <span class="num">${fmt(a)}</span></span>`).join(' ')}</div>` : '';
        const title = k === '_nl' ? 'غير مربوط ببند' : k === '_out' ? 'خارج الميزانية' : esc(l ? l.name : 'بند محذوف');
        const sub = l ? [ic.budgets.length > 1 ? esc(budName(l.budgetId)) : '', num(l.amount) ? `من <span class="num">${fmt(l.amount)}</span>` : ''].filter(Boolean).join(' · ') : '';
        return grpHtml(k, title, sub, rs, extra); }).join('') || '<div class="card mt empty">لا توجد حركات صرف</div>';
    } else if (view === 'month') {
      const g = {}; rows.forEach(r => { (g[String(r.date).slice(0, 7) || '_nd'] ||= []).push(r); });
      const keys = Object.keys(g).filter(k => k !== '_nd').sort().reverse(); if (g._nd) keys.push('_nd');
      body = keys.map(k => grpHtml(k, k === '_nd' ? 'بدون تاريخ' : `${MONTHS[Number(k.slice(5, 7)) - 1]} ${k.slice(0, 4)}`, '', g[k])).join('') || '<div class="card mt empty">لا توجد حركات صرف</div>';
    } else {
      const g = {}; rows.forEach(r => { (g[r.eventId || ''] ||= []).push(r); });
      const keys = Object.keys(g).filter(Boolean).sort((a, b) => String((D.ic_events.find(e => e.id === b) || {}).date).localeCompare(String((D.ic_events.find(e => e.id === a) || {}).date)));
      if (g['']) keys.push('');
      body = keys.map(k => { const ev = D.ic_events.find(e => e.id === k);
        const add = k && can('ic') ? `<div class="pad" style="padding-block:10px 0"><button class="btn sm" data-act="newFor" data-id="${esc(k)}">${ico('plus')}إضافة صرف لهذه الفعالية</button></div>` : '';
        return grpHtml(k || '_none', k ? esc(ev ? ev.name : 'فعالية محذوفة') : 'بدون فعالية', ev && ev.date ? `<span class="num">${esc(ev.date)}</span>` : '', g[k], add); }).join('') || '<div class="card mt empty">لا توجد حركات صرف</div>';
    }
    const empOptsSp = [...new Map(all.filter(r => r.empKey).map(r => [r.empKey, (empById(r.empKey) || {}).name || r.emp])).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1]), 'ar'));
    const months = [...new Set(all.map(r => String(r.date).slice(0, 7)).filter(Boolean))].sort().map(m => [m, `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`]);
    const outSum = rows.filter(r => r.counted && !r.budgetId).reduce((a, r) => a + r.amount, 0);
    return head(`المصروفات ${y}`, `${rows.length} حركة · داخل الميزانية ${fmt(spSum(rows) - outSum)} · خارجها ${fmt(outSum)} ريال · كل مبلغ يُحتسب مرة واحدة${needN ? ` · <a href="#ic-spend" data-act="fNeed">${needN} تحتاج ربط</a>` : ''}`, addBtn('ic', 'new', 'حركة صرف')) +
      `<div class="grid g4f" style="margin-bottom:14px">${stat({ icon: 'wallet', val: fmt(spSum(rows)), unit: 'ريال', lbl: 'الفعلي والملتزم به', delta: `${cnt.length} حركة محتسبة` })}
        ${stat({ icon: 'coin', val: fmt(spSum(paid)), unit: 'ريال', lbl: 'المصروف الفعلي', delta: `${paid.length} حركة` })}
        ${stat({ icon: 'clock', val: fmt(spSum(cnt) - spSum(paid)), unit: 'ريال', lbl: 'الملتزم به', delta: 'غير مقفل أو بانتظار السداد' })}
        ${stat({ icon: 'alert', val: fmt(spSum(noLine)), unit: 'ريال', lbl: 'الصرف بدون بند', tone: noLine.length ? 'bad' : '', delta: noLine.length ? `${noLine.filter(r => r.budgetId).length} غير مربوط · ${noLine.filter(r => !r.budgetId).length} خارج الميزانية` : 'لا يوجد' })}</div>
      <div class="filters"><div class="seg" role="tablist" aria-label="طريقة العرض">${SP_VIEWS.map(([k, l]) => `<button role="tab" type="button" aria-selected="${k === view}" class="${k === view ? 'on' : ''}" data-act="pgTab" data-id="${k}">${l}</button>`).join('')}</div>
        ${search(pg, 'بحث بالبيان أو الموظف أو المورد أو الفاتورة')}${sel(pg, 'b', [...ic.budgets.map(b => [b.id, b.label]), ['_out', 'خارج الميزانية']], 'كل الميزانيات')}
        ${sel(pg, 'ln', [['_need', 'تحتاج ربط'], ['_out', 'خارج الميزانية'], ...ic.lines.filter(l => !bf || l.budgetId === bf).map(l => [l.id, l.name + (ic.budgets.length > 1 && !bf ? ' — ' + budName(l.budgetId) : '')])], 'كل البنود')}
        ${sel(pg, 'emp', empOptsSp, 'كل الموظفين')}${sel(pg, 'm', [...months, ['_nd', 'بدون تاريخ']], 'كل الشهور')}${sel(pg, 'st', Object.entries(IC_ST), 'كل الحالات')}${sel(pg, 'ty', Object.entries(SP_TYPES), 'كل الأنواع')}
        ${[q, st, ln, ty, bf, em, mo].some(Boolean) ? '<button class="btn sm" type="button" data-act="clr">مسح الفلاتر</button>' : ''}</div>` + body;
  },
  mount(root) {
    bindFilters(root, 'ic-spend');
    $$('details[data-g]', root).forEach(d => d.addEventListener('toggle', () => { const o = S.spOpen || (S.spOpen = new Set()); if (d.open) o.add(d.dataset.g); else o.delete(d.dataset.g); }));
    const openKey = id => { const i = id.indexOf(':'), k = id.slice(0, i), x = id.slice(i + 1); if (k === 'ic') icReqForm(D.ic_requests.find(r => r.id === x)); else if (k === 'pr') prView(x); else if (k === 'po') poView(x); else if (k === 'cust') custView(x); else if (k === 'ppr') { const X = DASH(), p = X && X.D.prs.find(q => q.id === x); if (p) location.href = PROC.prLink(p.id); } };
    onAct(root, {
      pgTab: id => { setTab('ic-spend', id); render(); },
      new: () => icReqForm({}),
      newFor: id => { const e = D.ic_events.find(x => x.id === id) || {}; icReqForm({ eventId: id, title: e.name || '', ...(e.budgetId ? { budgetId: e.budgetId, lineId: e.lineId || '' } : {}) }); },
      link: openKey, open: openKey,
      fNeed: () => { setF('ic-spend', 'ln', '_need'); setTab('ic-spend', 'list'); render(); },
      clr: () => { S.f['ic-spend'] = {}; render(); }
    });
  }
};
/* عرض للقراءة فقط: حركة عهدة مربوطة بالتواصل الداخلي (تتعدل من صفحة العهدة) */
function custView(id) {
  const X = DASH(), t = X && (X.D.ctx || []).find(x => x.id === id); if (!t) return;
  const c = (X.D.cus || []).find(x => x.id === t.custodyId) || {};
  const unlinked = t.icLink === undefined;
  openModal(t.desc || 'مصروف عهدة', `<div class="banner info">${ico('link')}<span>${unlinked ? 'حركة عهدة قديمة بتصنيف التواصل الداخلي وغير مربوطة بعد، فلا تُحتسب في الميزانية. الربط يجعلها تظهر محتسبة مرة واحدة.' : 'مصروف من العهدة، مربوط بالتواصل الداخلي ومحتسب في الميزانية مرة واحدة. التعديل يكون من صفحة العهدة.'}</span></div>
    <dl class="kv"><dt>التاريخ</dt><dd>${esc(dateAr(t.date))}</dd><dt>المبلغ</dt><dd class="num"><b>${fmt(num(t.amount))} ريال</b></dd><dt>العهدة</dt><dd>${esc(c.name || '—')}</dd>
      <dt>الفاتورة</dt><dd>${esc(t.invoice || '—')}</dd><dt>الربط</dt><dd>${t.icEventId ? `<span class="chip occ">${esc(evName(t.icEventId))}</span> ` : ''}${t.icLineId ? `<span class="chip co">${esc(lineName(t.icLineId))}</span>` : '<span class="hint">البند حسب تاريخ الحركة</span>'}</dd></dl>`,
    `<span class="actions"><a class="btn" href="#cust">${ico('wallet')}صفحة العهدة</a>${unlinked ? '<button class="btn pri" type="button" data-iclink>' + ico('link') + 'ربط بالتواصل الداخلي</button>' : lnkBtn()}</span><span class="actions"><button class="btn" data-close>إغلاق</button></span>`, m => { bindLnk(m, 'cust', id); const b = $('[data-iclink]', m); if (b) b.onclick = async () => { try { await S.db.collection('custodyTx').doc(id).update({ icLink: true, icLineId: '', icBudgetId: '', icEventId: '' }); closeModal(); toast('انربطت بالتواصل الداخلي'); } catch (e) { toast(dbErr(e), 'bad'); } }; });
}
/* ربط حركة من العهدة أو المشتريات بالموظف والبند (يُحفظ في ic_archive بنوع link؛ المبلغ يبقى من المصدر ويُحتسب مرة واحدة) */
const lnkBtn = () => can('ic') ? `<button class="btn pri" type="button" data-lnk>${ico('link')}ربط بالموظف والبند</button>` : '';
const bindLnk = (m, src, id) => { const b = $('[data-lnk]', m); if (b) b.onclick = () => { closeModal(); linkForm(src, id); }; };
const LNK_SRC = { cust: 'العهدة', po: 'مكتب المشتريات', pr: 'طلبات شراء التواصل' };
function linkForm(src, id) {
  const e = M().entries.find(x => x.src === src && x.id === id); if (!e) { toast('هذه الحركة غير محتسبة، ما يمكن ربطها.', 'bad'); return; }
  const lid = fbId(`lnk-${src}-${id}`), ex = D.ic_archive.find(a => a.id === lid);
  const v = { id: lid, kind: 'link', src, srcId: id, budgetId: e.budgetId || '', lineId: e.lineId || '', subItem: e.subItem || '', empId: e.empId || '', empName: e.empName || (empById(e.empId) || {}).name || '', dept: e.dept || '', eventId: e.eventId || '', note: (ex && ex.note) || '' };
  openForm({
    title: 'ربط الصرف بالتواصل الداخلي', value: v, readonly: !can('ic') || spClosed(src, id),
    note: `<span><b>${esc(e.title)}</b> · <span class="num">${fmt(e.amount)}</span> ريال${e.date ? ' · <span class="num">' + esc(e.date) + '</span>' : ''}<br>من ${LNK_SRC[src]}: المبلغ والفاتورة يتعدلون من هناك. هنا يتم تحديد الموظف والبند والتفصيل، والمبلغ يُحتسب مرة واحدة.${ex ? ' زر «حذف» يلغي الربط فقط.' : ''}</span>`,
    fields: [
      { k: 'budgetId', l: 'الميزانية', t: 'select', o: () => [['', '— حسب تاريخ الحركة —'], ...yBudgetOpts(0, false)] },
      { k: 'lineId', l: 'البند', t: 'select', o: x => x.budgetId ? lineOpts(x.budgetId) : [['', '— اختيار الميزانية أولًا —']] },
      { k: 'subItem', l: 'تفصيل الصرف', t: 'list', o: x => lineSubs(x.lineId), show: x => !!x.lineId || !!x.subItem },
      src === 'cust'
        ? { k: 'empName', l: 'اسم الموظف (اختياري)', t: 'text' }
        : { k: 'empId', l: 'الموظف', t: 'select', o: () => empOpts(), hint: x => { const m = empById(x.empId); return m ? [m.dept, m.empNo ? 'الرقم ' + m.empNo : ''].filter(Boolean).join(' · ') : 'اختياري: يظهر الصرف عند الموظف وفي استحقاقاته.'; } },
      { k: 'dept', l: 'الإدارة', t: 'list', o: () => [...new Set(D.ic_employees.map(m => m.dept).filter(Boolean))].sort() },
      { k: 'eventId', l: 'الفعالية', t: 'select', o: () => eventOpts(0) },
      { k: 'note', l: 'ملاحظات', t: 'textarea', full: 1 }],
    onChange: (x, k) => { if (k === 'empId' && x.empId) { const m = empById(x.empId); if (m && m.dept) return { dept: m.dept }; } },
    onSave: async x => {
      const lineId = x.budgetId ? x.lineId || '' : '';
      const empName = src === 'cust' ? String(x.empName || '').trim() : '';
      const empMatch = empName ? empMatchName(empName) : null;
      await save('ic_archive', { ...x, kind: 'link', src, srcId: id, budgetId: x.budgetId || '', lineId, subItem: lineId ? x.subItem || '' : '', empId: src === 'cust' ? (empMatch ? empMatch.id : '') : x.empId || '', empName, at: nowISO() }, 'ربط: ' + e.title);
      if (lineId && x.subItem) await addSubToLine(lineId, x.subItem);
    },
    onDelete: ex ? x => remove('ic_archive', x, 'إلغاء ربط: ' + e.title).then(closeModal) : null
  });
}
/* عرض للقراءة فقط: طلب شراء تواصل قديم */
function prView(id) {
  const p = D.pr_requests.find(x => x.id === id); if (!p) return;
  const refIC = M().refBy[p.id] ? D.ic_requests.find(r => r.id === M().refBy[p.id]) : null;
  openModal(p.title, `<div class="banner info">${ico('link')}<span>سجل من «طلبات شراء التواصل» السابقة، للقراءة فقط. ${PR_COUNT.has(p.status) && !refIC ? 'مبلغه محتسب مرة واحدة في المصروفات.' : refIC ? `محتسب عبر حركة الصرف «${esc(refIC.title)}».` : 'غير محتسب لأنه لم يُعتمد.'}</span></div>
    <dl class="kv"><dt>الحالة</dt><dd>${stChip(PR_ST, p.status)}</dd><dt>التصنيف</dt><dd>${esc(p.category || '—')}</dd><dt>التاريخ</dt><dd>${esc(dateAr(p.date))}</dd>
      <dt>الجهة</dt><dd>${esc([p.dept, p.requester].filter(Boolean).join(' · ') || '—')}</dd><dt>المبلغ</dt><dd class="num"><b>${fmt(prCost(p))} ريال</b></dd><dt>المورد</dt><dd>${esc(p.vendor || '—')}</dd>
      <dt>الأرقام</dt><dd>${esc([p.number && 'PR ' + p.number, p.poNumber && 'PO ' + p.poNumber, p.invoiceNo && 'فاتورة ' + p.invoiceNo].filter(Boolean).join(' · ') || '—')}</dd>
      <dt>الربط</dt><dd>${p.eventId ? `<span class="chip occ">${esc(evName(p.eventId))}</span> ` : ''}${p.icBudgetId ? `<span class="chip co">${esc(budName(p.icBudgetId))}${p.icLineId ? ' · ' + esc(lineName(p.icLineId)) : ''}</span>` : ''}${!p.eventId && !p.icBudgetId ? '—' : ''}</dd>
      ${p.description ? `<dt>التفاصيل</dt><dd>${esc(p.description)}</dd>` : ''}${(p.quotes || []).length ? `<dt>عروض الأسعار</dt><dd>${p.quotes.map(q => `${esc(q.vendor)}: <span class="num">${fmt(q.price)}</span>`).join(' · ')}</dd>` : ''}</dl>`,
    `<span class="actions"><a class="btn" href="index.html#requests">${ico('cart')}مكتب المشتريات</a>${PR_COUNT.has(p.status) && !refIC ? lnkBtn() : ''}</span><span class="actions"><button class="btn" data-close>إغلاق</button></span>`, m => bindLnk(m, 'pr', id));
}
/* عرض للقراءة فقط: أمر شراء رسمي من مكتب المشتريات، مع رابط لمصدره */
function poView(id) {
  const X = DASH(), o = X ? X.D.pos.find(x => x.id === id) : null, e = M().entries.find(x => x.src === 'po' && x.id === id); if (!o || !e) return;
  openModal(`أمر شراء ${PROC.displayNo(o)}`, `<div class="banner info">${ico('link')}<span>من مكتب المشتريات، مصنف «التواصل الداخلي». ${e.paid ? 'مقفل ومحتسب مصروفًا فعليًا مرة واحدة.' : 'ملتزم به وينقص المتاح، ويُحتسب فعليًا عند الإقفال.'} للتعديل فتحه من مصدره.</span></div>
    <dl class="kv"><dt>المورد</dt><dd>${esc(o.vendorName || '—')}</dd><dt>التاريخ</dt><dd>${esc(dateAr(e.date))}</dd><dt>المبلغ</dt><dd class="num"><b>${fmt(e.amount)} ريال</b></dd>
      <dt>الحالة</dt><dd>${esc((X.PO_ST || {})[o.status] || o.status || '—')}</dd><dt>الفعالية</dt><dd>${e.eventId ? `<span class="chip occ">${esc(evName(e.eventId))}</span>` : '—'}</dd>
      <dt>الميزانية</dt><dd>${e.budgetId ? esc(budName(e.budgetId)) + (e.lineId ? ' · ' + esc(lineName(e.lineId)) : '') : 'خارج الميزانية'}</dd></dl>`,
    `<span class="actions"><a class="btn pri" href="index.html?po=${encodeURIComponent(o.id)}#orders">${ico('cart')}فتح أمر الشراء في مكتب المشتريات</a>${lnkBtn()}</span><span class="actions"><button class="btn" data-close>إغلاق</button></span>`, m => bindLnk(m, 'po', id));
}

/* الفعاليات والتقويم: تبويبان «القائمة» و«التقويم» */
function evListHtml() {
    const y = S.year, pg = 'ic-events', q = F(pg, 'q'), st = F(pg, 'st'), ty = F(pg, 'ty');
    const rows = D.ic_events.filter(e => yOf(e.date) === y && (!st || e.status === st) && (!ty || (e.type || e.dept) === ty) && match(q, e.name, e.idea, e.nameEn)).sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const types = [...new Set(D.ic_events.map(e => e.type || e.dept).filter(Boolean))];
    const costs = rows.map(e => eventCost(e.id).filter(x => x.paid).reduce((a, x) => a + x.amount, 0) || num(e.costSpent));
    return `<p class="hint" style="margin:0 0 10px">${rows.length} فعالية · ${rows.filter(evIsDone).length} منفذة · التكلفة الفعلية ${fmt(costs.reduce((a, b) => a + b, 0))} ريال</p>
      <div class="filters">${search(pg, 'بحث بالاسم أو الفكرة')}${sel(pg, 'st', Object.entries(EV_ST), 'كل الحالات')}${sel(pg, 'ty', types.map(t => [t, t]), 'كل الأنواع')}</div>
      <section class="card">${table([{ h: 'التاريخ', v: e => `${esc(e.date)}<div class="hint">${esc(e.hijri || '')}</div>`, nw: 1 }, { h: 'الفعالية', v: e => `<b>${esc(e.name)}</b><div class="hint">${esc(e.idea || '')}</div>` },
        { h: 'النوع', v: e => `<span class="chip ${evKind(e)}">${esc(e.type || e.dept || '—')}</span>` }, { h: 'الأولوية', v: e => esc(e.priority || '—') }, { h: 'الحالة', v: e => stChip(EV_ST, e.status, ['done', 'closed']) },
        { h: 'التقديري', n: 1, v: e => fmt(e.estCost || e.planBudget) }, { h: 'الفعلي', n: 1, v: e => { const c = eventCost(e.id); const s = c.filter(x => x.paid).reduce((a, x) => a + x.amount, 0); return s ? `<b>${fmt(s)}</b>` : e.costSpent ? `${fmt(e.costSpent)}<div class="hint">مسجّل</div>` : '—'; } }, { h: 'الملتزم به', n: 1, v: e => fmt(eventCost(e.id).filter(x => !x.paid).reduce((a, x) => a + x.amount, 0)) }],
        rows, { empty: 'لا توجد فعاليات لهذه السنة', click: e => e.id })}</section>`;
}
function evCalHtml() {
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
    return '<p class="hint" style="margin:0 0 10px">لا تفوّتي أي مناسبة: خطّطي للأعياد الوطنية واحتفالات الشركة ومناسبات الموظفين.</p>' +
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
}
PAGES['ic-events'] = {
  html() {
    const tab = tabOf('ic-events', 'list') === 'cal' ? 'cal' : 'list';
    return head(`الفعاليات والتقويم ${S.year}`, 'المناسبات وتكاليفها، والتقويم السنوي.', addBtn('ic', 'newCo', 'إضافة مناسبة للشركة') + addBtn('ic', 'newEv', 'فعالية')) +
      pageTabs('ic-events', [['list', 'القائمة'], ['cal', 'التقويم']], tab) + (tab === 'cal' ? evCalHtml() : evListHtml());
  },
  mount(root) {
    bindFilters(root, 'ic-events');
    const mv = n => { const [a, b] = S.calMonth.split('-').map(Number); const d = new Date(a, b - 1 + n, 1); if (d.getFullYear() !== S.year) { S.year = d.getFullYear(); lsSet('vc-hr-year', S.year); } S.calMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; render(); };
    onAct(root, {
      pgTab: id => { setTab('ic-events', id); render(); },
      newEv: () => evForm({}), newCo: () => evForm({ type: 'مناسبة مؤسسية' }), open: id => evDetail(id),
      prev: () => mv(-1), next: () => mv(1),
      addOn: id => evForm({ date: id, type: 'مناسبة مؤسسية' }), upT: id => { S.upTab = id; render(); },
      openI: id => id.startsWith('emp:') ? empForm(D.ic_employees.find(e => e.id === id.slice(4))) : evDetail(id),
      tEmp: (_, b) => { setF('cal', 'emp', b.checked ? '1' : '0'); render(); },
      qaIC: id => icReqForm({ eventId: id }), qaEv: id => evDetail(id)
    });
  }
};

const ENT_K = { birthday: 'أعياد الميلاد', y1: 'مكافأة الاستقرار (سنة)', y5: 'تكريم 5 سنوات', y10: 'تكريم 10 سنوات' };
const ENT_LINE = { birthday: /ميلاد/, y1: /استقرار|سنة/, y5: /5 سنوات/, y10: /10 سنوات/ };
/* حركات الصرف المحتسبة للاستحقاق: نفس السنة، ومرتبطة بالموظف (empId، وإذا ما فيه فبالاسم)، وعلى البند المطابق للاستحقاق.
   تشمل كل تفاصيل الصرف (مثل المكافأة والدرع والاحتفال في تكريم 5 سنوات) */
function entReqs(a, y) {
  const n = String(a.emp.name || '').trim(), re = ENT_LINE[a.kind];
  if (!re) return [];
  /* أمر الصرف المباشر يحمل نوع الاستحقاق (entKind) فيُطابق به؛ غيره يُطابق بالبند أو البيان */
  return [...D.ic_requests.filter(r => IC_COUNT.has(r.status) && yOf(r.date || `${y}`) === y && (r.empId ? r.empId === a.emp.id : String(r.beneficiary || '').trim() === n || (empMatchName(r.beneficiary) || {}).id === a.emp.id) && (r.entKind && ENT_LINE[r.entKind] ? r.entKind === a.kind : re.test(lineName(r.lineId) + ' ' + r.title))),
    /* حركات العهدة والمشتريات المربوطة بالموظف من التواصل الداخلي */
    ...M().entries.filter(e => e.src !== 'ic' && (e.empId === a.emp.id || (e.empName && (empMatchName(e.empName) || {}).id === a.emp.id)) && (e.date ? yOf(e.date) : e.year) === y && re.test(lineName(e.lineId) + ' ' + (e.subItem || '') + ' ' + e.title))];
}
/* المسدد فقط يُعد صرفًا للاستحقاق؛ المعتمد غير المسدد «بانتظار السداد» */
const entIsPaid = r => r.src ? !!r.paid : r.status === 'paid';
const entPaidReqs = (a, y) => entReqs(a, y).filter(entIsPaid);
const entPaid = (a, y) => entPaidReqs(a, y).length > 0;
const entPending = (a, y) => !entPaid(a, y) && entReqs(a, y).length > 0;
/* المبلغ الفعلي = مجموع الصرف المسدد (المبالغ الثابتة في الإعدادات تقدير للتخطيط فقط) */
const entActual = (a, y) => entPaidReqs(a, y).reduce((s, r) => s + num(r.amount), 0);
const entStChip = (a, y) => entPaid(a, y) ? '<span class="chip good">تم الصرف</span>' : entPending(a, y) ? '<span class="chip warn">بانتظار السداد</span>' : a.date < today() ? '<span class="chip warn">لم يُسجّل صرف</span>' : '<span class="chip mut">قادم</span>';
const entStText = (a, y) => entPaid(a, y) ? 'تم الصرف' : entPending(a, y) ? 'بانتظار السداد' : a.date < today() ? 'لم يُسجّل صرف' : 'قادم';
const entAmtHtml = (a, y) => entPaid(a, y) ? fmt(entActual(a, y)) : '<span class="hint">—</span>';
/* استحقاقات الموظف لهذه السنة وحالة صرفها (تظهر عند فتح الموظف) */
function empEntNote(e) {
  const y = S.year, list = annivs(y).filter(a => ENT_K[a.kind] && a.emp.id === e.id);
  /* كل ما صُرف للموظف هذه السنة (الحركات المرتبطة به بالاختيار) */
  const sp = [...D.ic_requests.filter(r => (r.empId === e.id || (!r.empId && (empMatchName(r.beneficiary) || {}).id === e.id)) && IC_COUNT.has(r.status) && yOf(r.date || `${y}`) === y),
    ...M().entries.filter(x => x.src !== 'ic' && (x.empId === e.id || (x.empName && (empMatchName(x.empName) || {}).id === e.id)) && (x.date ? yOf(x.date) : x.year) === y)].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const spHtml = sp.length ? `<div style="margin-top:8px"><b>المصروف للموظف ${y}</b> · <span class="num">${fmt(sp.reduce((a, r) => a + num(r.amount), 0))}</span> ريال<ul style="margin:6px 0 0;padding-inline-start:18px">${sp.map(r => `<li>${esc(lineName(r.lineId) || r.title)}${r.subItem ? ' · ' + esc(r.subItem) : ''} · <span class="num">${esc(r.date || '—')}</span> · <span class="num">${fmt(r.amount)}</span> ريال</li>`).join('')}</ul></div>` : '';
  if (!list.length) return `استحقاقات ${y}: لا توجد استحقاقات لهذا الموظف هذه السنة.${spHtml}`;
  return `<b>استحقاقات ${y}</b><ul style="margin:6px 0 0;padding-inline-start:18px">${list.map(a => `<li>${esc(ENT_K[a.kind])} · <span class="num">${esc(a.date)}</span> · ${entPaid(a, y) ? `<span class="num">${fmt(entActual(a, y))}</span> ريال` : '—'} · ${entStChip(a, y)}</li>`).join('')}</ul>${spHtml}`;
}
function empListHtml() {
    const pg = 'ic-employees', q = F(pg, 'q'), dp = F(pg, 'dp'), st = F(pg, 'st', 'active'), t = today();
    const rows = D.ic_employees.filter(e => (!dp || e.dept === dp) && (!st || (e.status || 'active') === st) && match(q, e.name, e.empNo, e.dept, e.title)).sort((a, b) => num(a.empNo) - num(b.empNo));
    const depts = [...new Set(D.ic_employees.map(e => e.dept).filter(Boolean))].sort();
    const nextBd = e => { const bd = e.birthDate ? e.birthDate.slice(5) : e.birthday; if (!bd) return ''; let d = `${yOf(t)}-${bd}`; if (d < t) d = `${yOf(t) + 1}-${bd}`; return daysBetween(t, d); };
    return `<p class="hint" style="margin:0 0 10px">${rows.length} موظف · الميلاد والانضمام ومناسبات الخدمة. النقر على الموظف لعرض بياناته واستحقاقاته.</p>
      <div class="filters">${search(pg, 'بحث بالاسم أو الرقم')}${sel(pg, 'dp', depts.map(d => [d, d]), 'كل الإدارات')}${sel(pg, 'st', [['active', 'على رأس العمل'], ['left', 'غادر']], 'كل الحالات')}</div>
      <section class="card">${table([{ h: '#', v: e => esc(e.empNo ?? ''), n: 1 }, { h: 'الاسم', v: e => `<b>${esc(e.name)}</b>${e.needsReview ? ' <span class="chip warn">للمراجعة</span>' : ''}<div class="hint">${esc(e.title || '')}</div>` },
        { h: 'الإدارة', v: e => esc(e.dept || '—') }, { h: 'الانضمام', v: e => e.joinDate ? `${esc(e.joinDate)}<div class="hint">${Math.max(0, Math.floor(daysBetween(e.joinDate, t) / 365.25))} سنة خدمة</div>` : '—', nw: 1 },
        { h: 'الميلاد (يوم/شهر)', v: e => { const n = nextBd(e), bd = e.birthDate ? e.birthDate.slice(5) : (e.birthday || ''); return bd ? `${esc(bd.split('-').reverse().join('/'))}${n !== '' ? `<div class="hint">${n === 0 ? 'اليوم' : `بعد ${n} يوم`}</div>` : ''}` : '<span class="chip warn">غير متوفر</span>'; }, nw: 1 },
        { h: 'الحالة', v: e => e.status === 'left' ? '<span class="chip mut">غادر</span>' : '<span class="chip good">على رأس العمل</span>' }], rows, { empty: 'لا يوجد موظفون', click: e => e.id })}</section>`;
}
function entListHtml(k) {
    const y = S.year, rows = annivs(y).filter(a => a.kind === k).sort((a, b) => a.date.localeCompare(b.date));
    const tot = rows.reduce((s, a) => s + entActual(a, y), 0), paidN = rows.filter(a => entPaid(a, y)).length;
    return `<p class="hint" style="margin:0 0 10px">${esc(ENT_K[k])} · المستحقون محسوبون من تاريخ الميلاد وتاريخ الانضمام. المبلغ هو المصروف الفعلي المسجّل للموظف على البند المطابق، والمبالغ التقديرية في «تخطيط الميزانية».</p>
      <section class="card">${table([{ h: 'التاريخ', v: a => esc(a.date), nw: 1 }, { h: 'الموظف', v: a => `<b>${esc(a.emp.name)}</b>` }, { h: 'الإدارة', v: a => esc(a.emp.dept || '') },
        { h: 'المبلغ الفعلي', n: 1, v: a => entAmtHtml(a, y) }, { h: 'الصرف', v: a => entStChip(a, y) }],
        rows, { empty: 'لا يوجد مستحقون', click: a => a.emp.id, total: ['الإجمالي', `${rows.length} مستحق · صُرف لـ ${paidN}`, '', fmt(tot), ''] })}</section>`;
}
/* الموظفون والاستحقاقات: بطاقات الاستحقاقات أعلى الصفحة، وتبويبان «الموظفون» و«الاستحقاقات» */
PAGES['ic-employees'] = {
  html() {
    const y = S.year, tab = tabOf('ic-employees', 'emp') === 'ent' ? 'ent' : 'emp', k = F('ic-ent', 'k', 'birthday');
    const all = annivs(y).filter(a => ENT_K[a.kind]);
    const sums = Object.keys(ENT_K).map(kk => { const r = all.filter(a => a.kind === kk); return [kk, r.length, r.filter(a => entPaid(a, y)).length, r.reduce((s, a) => s + entActual(a, y), 0)]; });
    return head(`الموظفون والاستحقاقات ${y}`, 'سجل الموظفين، واستحقاقات السنة محسوبة من الميلاد والانضمام.', `<button class="btn" data-act="xl">${ico('download')}Excel</button>${addBtn('ic', 'new', 'موظف')}`) +
      `<div class="grid g4" style="margin-bottom:16px">${sums.map(([kk, n, pd, sm]) => `<button class="card stat" style="text-align:start;cursor:pointer;${tab === 'ent' && kk === k ? 'outline:2px solid var(--brand)' : ''}" data-act="k" data-id="${kk}" aria-pressed="${tab === 'ent' && kk === k}"><div class="row1"><span class="ico">${ico(kk === 'birthday' ? 'gift' : 'coin')}</span></div><div class="val">${n}<small>مستحق</small></div><div class="lbl">${ENT_K[kk]}</div><div class="delta">صُرف لـ <span class="num">${pd}</span> · <span class="num">${fmt(sm)}</span> ريال</div></button>`).join('')}</div>` +
      pageTabs('ic-employees', [['emp', 'الموظفون'], ['ent', 'الاستحقاقات']], tab) + (tab === 'ent' ? entListHtml(k) : empListHtml());
  },
  mount(root) {
    bindFilters(root, 'ic-employees');
    onAct(root, {
      pgTab: id => { setTab('ic-employees', id); render(); },
      k: id => { setF('ic-ent', 'k', id); setTab('ic-employees', 'ent'); render(); },
      new: () => empForm({}), open: id => empForm(D.ic_employees.find(e => e.id === id)),
      xl: () => exportXlsx(`استحقاقات-${S.year}.xlsx`, Object.keys(ENT_K).map(kk => [ENT_K[kk], annivs(S.year).filter(a => a.kind === kk).map(a => ({ 'التاريخ': a.date, 'الموظف': a.emp.name, 'الإدارة': a.emp.dept || '', 'المبلغ الفعلي': entPaid(a, S.year) ? entActual(a, S.year) : '', 'الصرف': entStText(a, S.year) }))]))
    });
  }
};


/* =====================================================================
   الالتزامات والتراخيص الحكومية للموارد البشرية (مستوى الشركة فقط)
   سجل مستقل تمامًا عن عقود واشتراكات المشتريات واتفاقيات التوريد
   ===================================================================== */
const GOV_CAT = { gov_contract: 'عقد حكومي / تجديد', license: 'رخصة أو ترخيص', record_cert: 'سجل أو شهادة', gov_platform: 'اشتراك منصة حكومية', periodic: 'التزام دوري', other: 'أخرى' };
const GOV_ST = { active: 'ساري', renewing: 'قيد التجديد', renewed: 'مجدّد', expired: 'منتهي', cancelled: 'ملغى / غير مطلوب' };
const govInactive = r => ['renewed', 'cancelled'].includes(r.status);
const govDays = r => /^\d{4}-\d{2}-\d{2}$/.test(String(r.expiryDate || '')) ? daysBetween(today(), r.expiryDate) : null;
function govAlertLevel(r) {
  if (!r || govInactive(r)) return '';
  const d = govDays(r); if (d == null) return '';
  if (r.status === 'expired' || d <= 30) return 'urgent';
  if (d <= 60) return 'warn';
  if (d <= Math.max(90, num(r.alertDays) || 90)) return 'info';
  return '';
}
const govSort = rows => [...rows].sort((a, b) => (govInactive(a) - govInactive(b)) || String(a.expiryDate || '9999').localeCompare(String(b.expiryDate || '9999')) || String(a.title || '').localeCompare(String(b.title || ''), 'ar'));
function govDueText(r) {
  const d = govDays(r); if (d == null) return 'بدون تاريخ انتهاء';
  if (govInactive(r)) return GOV_ST[r.status] || '';
  if (d < 0) return `منتهي قبل ${-d} يوم`;
  if (d === 0) return 'ينتهي اليوم';
  return `بعد ${d} يوم`;
}
function govStatusChip(r) {
  const d = govDays(r), lvl = govAlertLevel(r);
  if (govInactive(r)) return `<span class="chip mut">${esc(GOV_ST[r.status] || r.status)}</span>`;
  if (d != null && d < 0) return '<span class="chip bad">منتهي</span>';
  const tone = lvl === 'urgent' ? 'bad' : lvl === 'warn' ? 'warn' : r.status === 'renewing' ? 'warn' : 'good';
  return `<span class="chip ${tone}">${esc(GOV_ST[r.status] || 'ساري')}</span>`;
}
function govHomeAlerts() {
  const rows = govSort((D.hr_gov_expiry || []).filter(r => govAlertLevel(r)));
  const groups = [['urgent', 'bad', 'انتهاء حكومي عاجل'], ['warn', 'warn', 'انتهاء حكومي خلال 60 يومًا'], ['info', 'info', 'انتهاء حكومي خلال 90 يومًا']];
  return groups.flatMap(([lvl, tone, label]) => {
    const g = rows.filter(r => govAlertLevel(r) === lvl); if (!g.length) return [];
    const shown = g.slice(0, 3).map(r => `${r.title || 'بند حكومي'} (${r.expiryDate || ''})`).join('، ');
    return [[tone, `${label}: ${shown}${g.length > 3 ? ` و${g.length - 3} غيرها` : ''}`, 'hr-gov']];
  });
}
function govForm(rec) {
  const isNew = !rec.id;
  const v = isNew ? { id: newId('gov'), category: 'license', title: '', agency: '', referenceNo: '', startDate: '', expiryDate: '', renewalDate: '', alertDays: '', ownerText: '', status: 'active', value: '', link: '', note: '', ...rec } : rec;
  openForm({
    title: isNew ? 'بند حكومي جديد' : 'تعديل البند الحكومي', value: v, readonly: !can('sys'),
    note: 'سجل على مستوى الشركة فقط، ومنفصل عن عقود واشتراكات المشتريات. لا تُدخلي بيانات أو مستندات موظفين.',
    fields: [
      { k: 'category', l: 'النوع', t: 'select', o: Object.entries(GOV_CAT), req: 1 },
      { k: 'title', l: 'اسم البند', req: 1, full: 1 },
      { k: 'agency', l: 'الجهة الحكومية', req: 1 },
      { k: 'referenceNo', l: 'الرقم المرجعي (اختياري)' },
      { k: 'startDate', l: 'تاريخ الإصدار / البداية', t: 'date' },
      { k: 'expiryDate', l: 'تاريخ الانتهاء', t: 'date', req: 1 },
      { k: 'renewalDate', l: 'تاريخ التجديد المستهدف', t: 'date' },
      { k: 'alertDays', l: 'مهلة تنبيه أبكر (أيام، اختياري)', t: 'number', hint: 'التنبيه الأساسي قبل 90 و60 و30 يومًا. إدخال رقم أكبر من 90 لتنبيه أبكر.' },
      { k: 'ownerText', l: 'المسؤول (نص اختياري)' },
      { k: 'status', l: 'الحالة', t: 'select', o: Object.entries(GOV_ST) },
      { k: 'value', l: 'القيمة / الرسوم (ريال، اختياري)', t: 'number' },
      { k: 'link', l: 'رابط الملف (اختياري)', full: 1, hint: 'رابط خارجي يبدأ بـ http:// أو https:// فقط، بدون رفع مرفقات.' },
      { k: 'note', l: 'ملاحظات', t: 'textarea', full: 1 }
    ],
    onSave: async x => {
      const link = String(x.link || '').trim();
      if (link && !/^https?:\/\/[^\s]+$/i.test(link)) { toast('رابط الملف غير صالح؛ لازم يبدأ بـ http:// أو https://', 'bad'); throw new Error('bad-link'); }
      if (x.startDate && x.expiryDate && x.expiryDate < x.startDate) { toast('تاريخ الانتهاء قبل تاريخ البداية.', 'bad'); throw new Error('bad-dates'); }
      if (x.value !== '' && num(x.value) < 0) { toast('القيمة لا تكون سالبة.', 'bad'); throw new Error('bad-value'); }
      await save('hr_gov_expiry', { ...x, category: GOV_CAT[x.category] ? x.category : 'other', status: GOV_ST[x.status] ? x.status : 'active',
        alertDays: x.alertDays === '' ? '' : Math.max(0, Math.round(num(x.alertDays))), value: x.value === '' ? '' : num(x.value), link }, x.title);
    },
    onDelete: isNew ? null : x => remove('hr_gov_expiry', x, x.title).then(closeModal)
  });
}
PAGES['hr-gov'] = {
  html() {
    const pg = 'hr-gov', q = F(pg, 'q'), cat = F(pg, 'cat'), st = F(pg, 'st'), due = F(pg, 'due');
    const all = govSort(D.hr_gov_expiry || []);
    const rows = all.filter(r => (!cat || r.category === cat) && (!st || (r.status || 'active') === st) &&
      (!due || (due === 'expired' ? govDays(r) != null && govDays(r) < 0 && !govInactive(r) : govAlertLevel(r) === due)) &&
      match(q, r.title, r.agency, r.referenceNo, GOV_CAT[r.category], r.ownerText));
    const urgent = all.filter(r => govAlertLevel(r) === 'urgent').length;
    const warn = all.filter(r => govAlertLevel(r) === 'warn').length;
    const info = all.filter(r => govAlertLevel(r) === 'info').length;
    const alerts = govHomeAlerts();
    return head('الالتزامات والتراخيص الحكومية', 'انتهاءات الموارد البشرية الحكومية على مستوى الشركة فقط، منفصلة عن عقود واشتراكات المشتريات.', addBtn('sys', 'new', 'بند حكومي')) +
      (alerts.length ? `<div style="margin-bottom:14px">${alerts.map(([tone, text]) => `<div class="banner ${tone}">${ico(tone === 'info' ? 'bell' : 'alert')}<span>${esc(text)}</span></div>`).join('')}</div>` : '') +
      `<div class="grid g4" style="margin-bottom:16px">
        ${stat({ icon: 'shield', val: fmt(all.length, 0), lbl: 'إجمالي البنود الحكومية', delta: 'على مستوى الشركة فقط' })}
        ${stat({ icon: 'alert', val: fmt(urgent, 0), lbl: 'عاجل: منتهٍ أو خلال 30 يومًا', tone: urgent ? 'bad' : '' })}
        ${stat({ icon: 'clock', val: fmt(warn, 0), lbl: 'ينتهي خلال 60 يومًا', tone: warn ? 'bad' : '' })}
        ${stat({ icon: 'bell', val: fmt(info, 0), lbl: 'ينتهي خلال 90 يومًا' })}
      </div>
      <div class="filters">${search(pg, 'بحث بالبند أو الجهة أو الرقم المرجعي')}
        ${sel(pg, 'cat', Object.entries(GOV_CAT), 'كل الأنواع')}
        ${sel(pg, 'st', Object.entries(GOV_ST), 'كل الحالات')}
        ${sel(pg, 'due', [['urgent', 'عاجل: خلال 30 يومًا'], ['warn', 'خلال 60 يومًا'], ['info', 'خلال 90 يومًا'], ['expired', 'منتهي']], 'كل مواعيد الانتهاء')}
      </div>
      <section class="card">${table([
        { h: 'البند', v: r => `<b>${esc(r.title || '—')}</b><div class="hint">${esc(GOV_CAT[r.category] || 'أخرى')}</div>` },
        { h: 'الجهة الحكومية', v: r => esc(r.agency || '—') },
        { h: 'الرقم المرجعي', v: r => esc(r.referenceNo || '—'), nw: 1 },
        { h: 'الانتهاء', v: r => r.expiryDate ? `${esc(dateAr(r.expiryDate))}<div class="hint">${esc(govDueText(r))}</div>` : '—', nw: 1 },
        { h: 'التجديد المستهدف', v: r => r.renewalDate ? esc(dateAr(r.renewalDate)) : '—', nw: 1 },
        { h: 'المسؤول', v: r => esc(r.ownerText || '—') },
        { h: 'القيمة', n: 1, v: r => r.value === '' || r.value == null ? '—' : fmt(r.value) },
        { h: 'الحالة', v: r => govStatusChip(r), nw: 1 },
        { h: 'الملف', v: r => r.link ? `<button class="btn sm" data-act="govLink" data-id="${esc(r.id)}">${ico('link')}فتح</button>` : '—', nw: 1 }
      ], rows, { empty: 'لا توجد بنود حكومية مطابقة', click: r => r.id })}</section>
      <p class="hint">التنبيهات قبل 90 و60 و30 يومًا وبعد الانتهاء. البنود المجدّدة أو الملغاة لا تظهر في التنبيهات.</p>`;
  },
  mount(root) {
    bindFilters(root, 'hr-gov');
    onAct(root, {
      new: () => govForm({}),
      open: id => govForm((D.hr_gov_expiry || []).find(r => r.id === id) || {}),
      govLink: id => { const r = (D.hr_gov_expiry || []).find(x => x.id === id); if (r && /^https?:\/\//i.test(r.link || '')) window.open(r.link, '_blank', 'noopener,noreferrer'); }
    });
  }
};

/* رقم من نص حر (مثل «12 جلسة» أو «1,000»): للحساب التلقائي المبلغ = العدد × تكلفة الوحدة */
const leadNum = s => { const m = String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/,/g, '').match(/^\s*(\d+(?:\.\d+)?)/); return m ? Number(m[1]) : NaN; };
/* هل البنود الحالية تختلف عن نسخة الاعتماد الموقّعة؟ */
function apDiff(b) {
  const sn = b.approval && b.approval.snapshot; if (!sn) return '';
  const ls = D.ic_lines.filter(l => l.budgetId === b.id), tot = ls.reduce((s, l) => s + num(l.amount), 0);
  const same = ls.length === (sn.lines || []).length && Math.abs(tot - num(sn.total)) < .005 && (sn.lines || []).every(x => ls.some(l => l.id === x.id && l.name === x.name && Math.abs(num(l.amount) - num(x.amount)) < .005));
  return same ? '' : `البنود الحالية (الإجمالي ${fmt(tot)} ريال) تختلف عن المعتمد (${fmt(sn.total)} ريال).`;
}
const apWarn = b => (b.status === 'approved' || b.approval) ? `<div class="banner warn" style="margin:12px 18px 0">${ico('alert')}<span>هذه الميزانية معتمدة؛ التعديل يحتاج اعتماداً جديداً. ${esc(apDiff(b))}</span></div>` : '';
PAGES['ic-plan'] = {
  html() {
    const y = S.year, ic = icYear(y), all = annivs(y), ed = can('ic');
    const elig = l => { for (const [k, re] of Object.entries(ENT_LINE)) if (re.test(l.name)) { const r = all.filter(a => a.kind === k); return { k, n: r.length, exp: r.reduce((s, a) => s + a.amount, 0) }; } return null; };
    const inp = (l, k, w, n) => ed ? `<input class="inp pl-inp${n ? ' num' : ''}" id="pl_${esc(k)}_${esc(l.id)}" data-pl="${k}" data-id="${esc(l.id)}" value="${esc(l[k] ?? '')}" aria-label="${esc({ name: 'اسم البند', qty: 'العدد', unit: 'تكلفة الوحدة', amount: 'المبلغ' }[k])} — ${esc(l.name)}" style="min-width:${w}px" ${n ? 'inputmode="decimal"' : ''}>` : esc(k === 'amount' ? fmt(l[k]) : l[k] || '');
    return head(`تخطيط الميزانية ${y}`, ed ? 'تعديل العدد والوحدة والمبلغ مباشرة في الجدول، ويُحفظ عند الخروج من الخانة. إذا كان العدد والوحدة أرقامًا يُحسب المبلغ تلقائيًا، وخطاب طلب الاعتماد يتحدث فورًا.' : 'مقارنة مبالغ البنود بعدد المستحقين الفعلي من سجل الموظفين.', `<a class="btn" href="#ic-request">${ico('file')}خطاب طلب الاعتماد</a>`) +
      (ic.budgets.map(b => { const ls = ic.lines.filter(l => l.budgetId === b.id);
        return `<section class="card mt"><div class="card-h"><h3>${esc(b.label)} ${stChip(B_ST, b.status, ['approved'], ['closed'])}</h3><span class="num">${fmt(b.amount)} ريال</span></div>${apWarn(b)}
        ${table([{ h: 'البند', v: l => ed ? inp(l, 'name', 170) : `<b>${esc(l.name)}</b>` }, { h: 'العدد', v: l => inp(l, 'qty', 80) }, { h: 'تكلفة الوحدة', v: l => inp(l, 'unit', 90) }, { h: 'المبلغ', n: 1, v: l => inp(l, 'amount', 100, 1) },
          { h: 'المستحقون', n: 1, v: l => { const e = elig(l); return e ? `${e.n}` : '—'; } }, { h: 'المتوقع من السجل', n: 1, v: l => { const e = elig(l); return e ? fmt(e.exp) : '—'; } },
          { h: 'الفرق', n: 1, v: l => { const e = elig(l); if (!e) return ''; const d = num(l.amount) - e.exp; return `<span style="color:${Math.abs(d) < 1 ? 'var(--good)' : 'var(--warn)'}">${d > 0 ? '+' : ''}${fmt(d)}</span>`; } },
          { h: '', v: l => { const e = elig(l); return `<span class="actions" style="flex-wrap:nowrap">${ed && e && Math.abs(num(l.amount) - e.exp) >= 1 ? `<button class="btn sm" data-act="fix" data-id="${esc(l.id)}">مطابقة</button>` : ''}${ed ? `<button class="btn sm danger" data-act="del" data-id="${esc(l.id)}" aria-label="حذف البند ${esc(l.name)}" title="حذف البند">${ico('trash')}</button>` : ''}</span>`; } }],
          ls, { empty: 'لا توجد بنود', total: ['الإجمالي', '', '', fmt(ls.reduce((s, l) => s + num(l.amount), 0)), '', '', '', ''] })}
        ${ed ? `<div class="pad" style="padding-top:10px"><button class="btn sm" data-act="add" data-id="${esc(b.id)}">${ico('plus')}إضافة بند</button></div>` : ''}</section>`; }).join('') || `<div class="card empty">لا توجد ميزانيات لسنة ${y}</div>`);
  },
  mount(root) {
    /* بعد الحفظ تنعاد الصفحة و render() يرجّع التركيز للخانة نفسها (بالـ id). البند الجديد: التركيز على اسمه */
    if (S.plFocus) { const el = document.getElementById(`pl_${S.plFocus.k}_${S.plFocus.id}`); if (el) { el.focus(); if (S.plFocus.sel) el.select(); } S.plFocus = null; }
    $$('[data-pl]', root).forEach(el => el.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); el.blur(); } }));
    $$('[data-pl]', root).forEach(el => el.addEventListener('change', async () => {
      const l = D.ic_lines.find(x => x.id === el.dataset.id); if (!l) return;
      const k = el.dataset.pl, v = el.value.trim(), rec = { ...l };
      if (k === 'name') { if (!v) { el.value = l.name; toast('اسم البند مطلوب.', 'bad'); return; } rec.name = v; }
      else if (k === 'amount') rec.amount = num(v);
      else { rec[k] = v; const q = leadNum(k === 'qty' ? v : l.qty), u = leadNum(k === 'unit' ? v : l.unit); if (isFinite(q) && isFinite(u)) rec.amount = Math.round(q * u * 100) / 100; }
      if (JSON.stringify(rec) === JSON.stringify(l)) return;
      try { await save('ic_lines', rec, rec.name); await syncBudget(rec.budgetId); } catch (e) { el.value = l[k] ?? ''; }
    }));
    onAct(root, {
      fix: async id => {
        const l = D.ic_lines.find(x => x.id === id); const all = annivs(S.year);
        for (const [k, re] of Object.entries(ENT_LINE)) if (re.test(l.name)) { const r = all.filter(a => a.kind === k); const unit = r.length ? r[0].amount : num(l.unit);
          if (await confirmBox(`تحديث «${l.name}» إلى ${r.length} × ${fmt(unit)} = ${fmt(r.length * unit)} ريال؟`, 'تحديث')) { await save('ic_lines', { ...l, qty: String(r.length), unit: String(unit), amount: r.length * unit }, l.name); await syncBudget(l.budgetId); } return; }
      },
      add: async bid => {
        const ls = D.ic_lines.filter(l => l.budgetId === bid), rec = { id: newId('l'), budgetId: bid, name: 'بند جديد', qty: '', unit: '', amount: 0, perEmp: '', subItems: [], order: Math.max(0, ...ls.map(l => num(l.order))) + 1 };
        S.plFocus = { k: 'name', id: rec.id, sel: 1 };
        try { await save('ic_lines', rec, rec.name); await syncBudget(bid); } catch (e) { S.plFocus = null; }
      },
      del: async id => {
        const l = D.ic_lines.find(x => x.id === id); if (!l) return;
        const n = D.ic_requests.filter(r => r.lineId === id).length + D.pr_requests.filter(p => p.icLineId === id).length;
        if (n) { toast(`ما يمكن حذف «${l.name}»: عليه ${n} حركة صرف. نقلها لبند آخر أولًا من صفحة المصروفات.`, 'bad'); return; }
        if (await confirmBox(`حذف البند «${l.name}» (${fmt(l.amount)} ريال) من الميزانية؟`, 'حذف')) { await remove('ic_lines', l, l.name); await syncBudget(l.budgetId); }
      }
    });
  }
};

function letterData(b) {
  /* بعد الاعتماد بالتوقيع: الخطاب يُعرض من النسخة المحفوظة وقت التوقيع (ما يتغير لو تغيرت البنود) */
  const ap = b.approval, sn = ap && ap.snapshot;
  if (sn) return { st: { letterTo: sn.letterTo || '', letterFrom: sn.letterFrom || '' }, ls: sn.lines || [], total: num(sn.total), intro: sn.intro || '', ap };
  const st = set(), ls = D.ic_lines.filter(l => l.budgetId === b.id).sort((a, c) => (a.order ?? 99) - (c.order ?? 99));
  const total = ls.reduce((s, l) => s + num(l.amount), 0);
  const intro = b.letterIntro || `تحية طيبة وبعد،\n\nنرفع لسعادتكم مقترح ميزانية التواصل الداخلي لعام ${b.year}، والتي تهدف إلى تعزيز انتماء الموظفين وتقديرهم، والاحتفاء بالمناسبات الوطنية والمؤسسية والشخصية وفق تقويم سنوي واضح. ويبلغ إجمالي المبلغ المطلوب ${fmt(total)} ريال، موزعًا على البنود الموضحة أدناه.\n\nآملين التكرم بالاطلاع والاعتماد.`;
  return { st, ls, total, intro, ap: null };
}
/* مقدمة مخصصة فيها مبلغ ما يطابق الإجمالي الحالي: تنبيه للمراجعة (ما يتغير النص تلقائيًا) */
function introNote(b, total) {
  if (!b.letterIntro || b.approval) return '';
  const nums = (String(b.letterIntro).match(/\d[\d,]*(?:\.\d+)?/g) || []).map(x => num(x)).filter(n => n >= 1000);
  return nums.length && !nums.some(n => Math.abs(n - total) < .005) ? `<div class="banner warn" style="margin-bottom:12px">${ico('alert')}<span>المقدمة المخصصة فيها مبلغ (${nums.map(n => fmt(n)).join('، ')}) يختلف عن الإجمالي الحالي ${fmt(total)} ريال. مراجعتها من «تعديل المقدمة».</span></div>` : '';
}
PAGES['ic-request'] = {
  html() {
    const y = S.year, bs = D.ic_budgets.filter(b => Number(b.year) === y);
    const bid = F('ic-request', 'b') || (bs.find(b => b.status === 'proposed') || bs.find(b => b.status === 'approved') || bs[0] || {}).id;
    const b = bs.find(x => x.id === bid);
    if (!b) return head('طلب اعتماد الميزانية') + `<div class="card empty">لا توجد ميزانية لسنة ${y}. <a href="#ic-setup">إضافة ميزانية مقترحة</a></div>`;
    const { st, ls, total, intro, ap } = letterData(b), ed = can('ic');
    const signBtn = ed && !ap && b.status !== 'closed' ? `<button class="btn pri" data-act="sign">${ico('edit')}اعتماد وتوقيع</button>` : '';
    const unBtn = ap && S.isOwner && ed ? `<button class="btn danger" data-act="unsign">إلغاء الاعتماد</button>` : '';
    return head('طلب اعتماد الميزانية', ap ? 'الخطاب المعتمد كما وُقّع، جاهز للطباعة أو التنزيل PDF.' : 'الخطاب كاملًا ويتحدث مع البنود، جاهز للنسخ أو التنزيل PDF أو الاعتماد بالتوقيع.', `<select class="inp" style="width:auto" data-f="b" id="f_req_b" aria-label="الميزانية">${bs.map(x => `<option value="${esc(x.id)}" ${x.id === b.id ? 'selected' : ''}>${esc(x.label)}</option>`).join('')}</select>
      ${ap ? '' : `<button class="btn" data-act="edit">${ico('edit')}تعديل المقدمة</button>`}<button class="btn" data-act="copy">نسخ النص</button><button class="btn" data-act="print">${ico('file')}طباعة</button><button class="btn${signBtn ? '' : ' pri'}" data-act="pdf">${ico('download')}تنزيل PDF</button>${signBtn}${unBtn}`) +
      (ap ? `<div class="banner good" style="margin-bottom:12px">${ico('check')}<span>معتمد وموقّع من ${esc(ap.name)}${ap.title ? ' (' + esc(ap.title) + ')' : ''} بتاريخ ${esc(dateAr(String(ap.at).slice(0, 10)))}. ${esc(apDiff(b))}</span></div>` : introNote(b, total)) +
      `<div class="letter" id="letter">${letterHtml(b, st, ls, total, intro, ap)}</div>`;
  },
  mount(root) {
    bindFilters(root, 'ic-request');
    const b = () => D.ic_budgets.find(x => x.id === (F('ic-request', 'b') || $('#f_req_b').value));
    onAct(root, {
      edit: () => budgetForm(b()),
      copy: () => { const x = b(), { st, ls, total, intro, ap } = letterData(x); copyText(`${st.letterTo}\n\n${intro}\n\n${ls.map(l => `- ${l.name}: ${fmt(l.amount)} ريال`).join('\n')}\n\nالإجمالي: ${fmt(total)} ريال\n\n${st.letterFrom}${ap ? `\n\nمعتمد: ${ap.name}${ap.title ? ' — ' + ap.title : ''} · ${String(ap.at).slice(0, 10)}` : ''}`); },
      pdf: (_, btn) => letterPdf(b(), btn),
      print: () => letterPrint(b()),
      sign: () => signDlg(b()),
      unsign: () => unsignBudget(b())
    });
  }
};
/* الاعتماد بالتوقيع (الخيار أ): الرئيس التنفيذي يوقّع على جهاز المستخدمة. تنحفظ نسخة ثابتة من الخطاب داخل الميزانية
   ic_budgets.approval = { name, title, sig, at, by, snapshot: { lines, total, intro, letterTo, letterFrom } } — ما يحتاج تعديل قواعد Firestore */
function signDlg(b) {
  if (!b || !can('ic')) return;
  const BC = window.BC;
  if (!BC || !BC.sigPad) { toast('تعذّر تحميل أداة التوقيع. تحديث الصفحة وإعادة المحاولة.', 'bad'); return; }
  const { total } = letterData(b);
  openModal('اعتماد وتوقيع الميزانية', `<p style="margin:0 0 10px">اعتماد «${esc(b.label)}» بإجمالي <b class="num">${fmt(total)}</b> ريال. يُحفظ الخطاب كما هو الآن مع التوقيع، وتصير حالة الميزانية «معتمدة».</p>
    <form class="form" id="sgF" novalidate><label class="f" for="sgN"><span>اسم المعتمد *</span><input class="inp" id="sgN" value="${esc(b.signName || '')}" autocomplete="off"></label>
      <label class="f" for="sgT"><span>المسمى</span><input class="inp" id="sgT" value="الرئيس التنفيذي"></label>
      <div class="f full"><span>التوقيع *</span><canvas id="sgC" class="sig-pad" aria-label="مساحة التوقيع"></canvas><span class="hint">وقّع بالإصبع أو الفأرة داخل المربع. <button type="button" class="btn sm" id="sgX">مسح التوقيع</button></span></div></form>`,
    `<span></span><span class="actions"><button class="btn" data-close type="button">إلغاء</button><button class="btn pri" id="sgOk" type="button">اعتماد</button></span>`, m => {
      const cv = $('#sgC', m); let pad;
      requestAnimationFrame(() => { pad = BC.sigPad(cv); });
      $('#sgX', m).onclick = () => pad && pad.clear();
      $('#sgOk', m).onclick = async () => {
        const name = $('#sgN', m).value.trim(), title = $('#sgT', m).value.trim();
        if (!name) { toast('إدخال اسم المعتمد.', 'bad'); return; }
        if (!pad || pad.isEmpty()) { toast('التوقيع مطلوب.', 'bad'); return; }
        const btn = $('#sgOk', m); btn.disabled = true;
        const cur = D.ic_budgets.find(x => x.id === b.id) || b, d = letterData({ ...cur, approval: null }), at = nowISO();
        const approval = { name, title, sig: pad.data(), at, by: S.uid || '',
          snapshot: { lines: d.ls.map(l => ({ id: l.id, name: l.name || '', qty: l.qty ?? '', unit: l.unit ?? '', amount: num(l.amount) })), total: d.total, intro: d.intro, letterTo: d.st.letterTo || '', letterFrom: d.st.letterFrom || '' } };
        try {
          await save('ic_budgets', { ...cur, status: 'approved', approvedOn: today(), amount: d.total, approval }, cur.label);
          audit('ic', 'ميزانية', 'اعتماد وتوقيع', cur.label, `المعتمد: ${name}${title ? ' — ' + title : ''} · الإجمالي ${fmt(d.total)} ريال`);
          if (pad.stop) pad.stop(); closeModal(); toast('تم اعتماد الميزانية وحفظ الخطاب الموقّع');
        } catch (e) { btn.disabled = false; }
      };
    });
}
/* إلغاء الاعتماد: لإدارة النظام فقط. الاعتماد القديم ينحفظ في approvalHistory والحالة ترجع «مقترحة» */
async function unsignBudget(b) {
  if (!b || !b.approval || !S.isOwner) return;
  if (!await confirmBox(`إلغاء اعتماد «${b.label}»؟ يرجع الخطاب قابلًا للتعديل وتصير الحالة «مقترحة»، ويبقى الاعتماد السابق محفوظًا في السجل.`, 'إلغاء الاعتماد')) return;
  const { approval, ...rest } = b;
  const hist = [...(Array.isArray(b.approvalHistory) ? b.approvalHistory : []), { ...approval, cancelledAt: nowISO(), cancelledBy: S.uid || '' }];
  try {
    await save('ic_budgets', { ...rest, status: 'proposed', approvedOn: '', approvalHistory: hist }, b.label);
    await syncBudget(b.id);   // المبلغ يرجع مجموع البنود الحالية مثل أي ميزانية مقترحة
    audit('ic', 'ميزانية', 'إلغاء الاعتماد', b.label, `الاعتماد الملغى: ${approval.name} · ${String(approval.at).slice(0, 10)} · ${fmt(approval.snapshot ? approval.snapshot.total : b.amount)} ريال`);
  } catch (e) {}
}
/* أنماط الخطاب للـ PDF والطباعة (مستقلة عن صفحة اللوحة) */
const LETTER_CSS = `.pdfl p{margin:0 0 10px}.pdfl table{width:100%;border-collapse:collapse;margin:12px 0}.pdfl th,.pdfl td{border:1px solid #D9D3EA;padding:6px 10px;text-align:right;color:#1D1733}.pdfl th{background:#F1EDF8}.pdfl td.n{direction:ltr;text-align:left}.pdfl tr.tot td{background:#F1EDF8}`;
function letterPrint(b) {
  if (!b) return;
  const { st, ls, total, intro, ap } = letterData(b), w = window.open('', '_blank');
  if (!w) { toast('المتصفح منع نافذة الطباعة. السماح بالنوافذ المنبثقة أو استخدام «تنزيل PDF».', 'bad'); return; }
  w.document.open();
  w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc('طلب اعتماد ' + (b.label || ''))}</title>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap">
    <style>@page{size:A4;margin:14mm}body{margin:0;background:#fff;color:#1D1733;font-family:'IBM Plex Sans Arabic',Tahoma,sans-serif;font-size:15px;line-height:1.9;-webkit-print-color-adjust:exact;print-color-adjust:exact}${LETTER_CSS}.pdfl tr,.pdfl p{break-inside:avoid}</style></head>
    <body><div class="pdfl">${letterHtml(b, st, ls, total, intro, ap)}</div></body></html>`);
  w.document.close();
  const go = () => { try { w.focus(); w.print(); } catch (e) {} };
  const imgs = [...w.document.images].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; }));
  Promise.all([...imgs, w.document.fonts ? w.document.fonts.ready : 0]).then(() => setTimeout(go, 150));
}
/* تنزيل خطاب طلب الاعتماد PDF — نفس طريقة مكتب المشتريات (html2canvas + jsPDF من cdnjs) عشان يطلع النص العربي صحيح.
   A4 عمودي، والصفحات تنقسم عند حدود الفقرات وصفوف الجدول فما ينقطع صف بين صفحتين */
const PDF_LIBS = ['https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'];
const loadScript = src => new Promise((ok, no) => { if ([...document.scripts].some(x => x.src === src)) return ok(); const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = no; document.head.appendChild(el); });
async function letterPdf(b, btn) {
  if (!b) return;
  const old = btn ? btn.innerHTML : ''; if (btn) { btn.disabled = true; btn.textContent = 'جارٍ التجهيز…'; }
  const host = document.createElement('div');
  try {
    if (typeof html2canvas === 'undefined' || !(window.jspdf && window.jspdf.jsPDF)) { for (const u of PDF_LIBS) await loadScript(u); }
    if (typeof html2canvas === 'undefined' || !(window.jspdf && window.jspdf.jsPDF)) throw new Error('libs');
    const { st, ls, total, intro, ap } = letterData(b), W = 760, M2 = 14, CW = 210 - 2 * M2, pageH = (297 - 2 * M2) * W / CW;
    host.dir = 'rtl';
    host.style.cssText = `position:fixed;top:0;left:-12000px;width:${W}px;background:#fff;color:#1D1733;font-family:'IBM Plex Sans Arabic',Tahoma,sans-serif;font-size:15px;line-height:1.9`;
    host.innerHTML = `<style>${LETTER_CSS}</style><div class="pdfl">${letterHtml(b, st, ls, total, intro, ap)}</div>`;
    document.body.appendChild(host);
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    await Promise.all([...host.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
    /* حدود القطع المسموحة: كل فقرة أو صف جدول وحدة واحدة */
    const top0 = host.getBoundingClientRect().top, blocks = [];
    for (const el of host.querySelector('.pdfl').children) (el.tagName === 'TABLE' ? [...el.rows] : el.tagName === 'STYLE' ? [] : [el]).forEach(x => { const r = x.getBoundingClientRect(); blocks.push([r.top - top0, r.bottom - top0]); });
    const H = host.scrollHeight, pages = []; let start = 0;
    for (const [t, bt] of blocks) if (bt - start > pageH && t > start) { pages.push([start, t]); start = t; }
    pages.push([start, H]);
    const sc = 2, cv = await html2canvas(host, { scale: sc, backgroundColor: '#ffffff', useCORS: true, logging: false, windowWidth: 1000 });
    const pdf = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
    pages.forEach(([a, z], i) => {
      const c = document.createElement('canvas'), hpx = Math.ceil((z - a) * sc); c.width = cv.width; c.height = hpx;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(cv, 0, Math.floor(a * sc), cv.width, hpx, 0, 0, cv.width, hpx);
      if (i) pdf.addPage();
      pdf.addImage(c.toDataURL('image/jpeg', 0.95), 'JPEG', M2, M2, CW, (z - a) * CW / W);
    });
    const name = `طلب-اعتماد-${String(b.label || b.year || '').replace(/[\\/:*?"<>|]+/g, '-').trim()}`;
    pdf.setProperties({ title: name }); pdf.save(name + '.pdf'); toast('تم تجهيز ملف PDF');
  } catch (e) { console.error(e); toast('تعذّر إنشاء ملف PDF. الالتحقق من الاتصال وإعادة المحاولة.', 'bad'); }
  finally { host.remove(); if (btn) { btn.disabled = false; btn.innerHTML = old; } }
}
/* ختم «معتمد» بالبنفسجي مع التاريخ والاسم (أنماط مضمّنة عشان يطلع في PDF والطباعة) */
const approvalStamp = ap => `<div style="display:inline-block;border:2.5px solid #442182;color:#442182;border-radius:10px;padding:4px 14px;transform:rotate(-4deg);line-height:1.5;background:#fff"><div style="font-weight:800;font-size:20px">معتمد</div><div style="font-size:12px">${esc(dateAr(String(ap.at || '').slice(0, 10)))}</div><div style="font-size:12px;font-weight:700">${esc(ap.name || '')}</div></div>`;
function letterHtml(b, st, ls, total, intro, ap) {
  const dt = ap ? String(ap.at || '').slice(0, 10) : today();
  const signCell = ap ? `<div>اعتماد ${esc(ap.title || 'الرئيس التنفيذي')}<br>${ap.sig && /^data:image\/png;base64,/.test(ap.sig) ? `<img src="${esc(ap.sig)}" alt="التوقيع" style="height:64px;max-width:100%;display:block;margin:6px auto 2px">` : '<br>'}<b>${esc(ap.name || '')}</b><div style="margin-top:8px">${approvalStamp(ap)}</div></div>` : '<div>اعتماد الرئيس التنفيذي<br><br>.................</div>';
  return `<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #3E2C82;padding-bottom:12px;margin-bottom:18px"><img src="${LOGO}" alt="قيمة المالية" style="height:56px"><span>التاريخ: ${esc(dateAr(dt))}</span></div>
    <p><b>${esc(st.letterTo)}</b></p><p><b>الموضوع: طلب اعتماد ${esc(b.label)}</b></p>${esc(intro).split('\n').map(p => p ? `<p>${p}</p>` : '').join('')}
    <table><thead><tr><th>#</th><th>البند</th><th>العدد</th><th>تكلفة الوحدة</th><th>المبلغ (ريال)</th></tr></thead><tbody>${ls.map((l, i) => `<tr><td>${i + 1}</td><td>${esc(l.name)}</td><td>${esc(l.qty || '')}</td><td>${esc(l.unit || '')}</td><td class="n">${fmt(l.amount)}</td></tr>`).join('')}
    <tr class="tot"><td colspan="4"><b>الإجمالي</b></td><td class="n"><b>${fmt(total)}</b></td></tr></tbody></table>
    <p style="margin-top:28px">وتفضلوا بقبول فائق الاحترام والتقدير،</p><p><b>${esc(st.letterFrom)}</b></p>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:36px;text-align:center;font-size:14px;align-items:start"><div>إعداد<br><br>.................</div><div>مراجعة الإدارة المالية<br><br>.................</div>${signCell}</div>`;
}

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
        ${table([{ h: '#', v: l => esc(l.order ?? '') }, { h: 'البند', v: l => `<b>${esc(l.name)}</b>${subList(l.subItems).length ? `<div class="hint">التفصيل: ${subList(l.subItems).map(esc).join('، ')}</div>` : ''}${isEmpLine(l.id) ? ' <span class="chip co">بالموظف</span>' : ''}` }, { h: 'العدد', v: l => esc(l.qty || '') }, { h: 'الوحدة', v: l => esc(l.unit || '') }, { h: 'المبلغ', n: 1, v: l => fmt(l.amount) }], ls,
          { empty: 'لا توجد بنود', click: l => 'l:' + l.id, total: ['', 'الإجمالي', '', '', fmt(ls.reduce((s, l) => s + num(l.amount), 0))] })}` : '<div class="empty">اختيار ميزانية</div>'}</section></div>`;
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
    for (const r of rows) { const clean = fixDept(JSON.parse(JSON.stringify(r))); delete clean.media; ops.push({ col: c, data: { ...clean, id: fbId(r.id), importedAt: nowISO() } }); }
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
/* ---------- المصروفات من Excel ----------
   أعمدة القالب: التاريخ، الميزانية، البند، تفصيل الصرف، البيان، الرقم الوظيفي، الموظف، الإدارة، المبلغ، الحالة، الفعالية، رقم الفاتورة، ملاحظات.
   المطابقة: الميزانية بالاسم (أو حسب التاريخ)، البند بالاسم داخل الميزانية، الموظف بالرقم الوظيفي ثم بالاسم.
   الاستبدال يحذف «طلبات الصرف» (ic_requests) فقط، وينزّل نسخة احتياطية منها قبل الحذف. المشتريات والعهدة ما تتأثر. */
const SPEND_COLS = ['التاريخ', 'الميزانية', 'البند', 'تفصيل الصرف', 'البيان', 'الرقم الوظيفي', 'الموظف', 'الإدارة', 'المبلغ', 'الحالة', 'الفعالية', 'رقم الفاتورة', 'ملاحظات'];
const ST_AR = { 'مسدد': 'paid', 'مدفوع': 'paid', 'تم الصرف': 'paid', 'معتمد': 'approved', 'التزام': 'approved', 'بانتظار السداد': 'awaiting_payment', 'مسوده': 'draft', 'مسودة': 'draft', 'غير محتسب': 'draft', 'مرفوض': 'rejected' };
function spendTemplate() { exportXlsx('قالب-مصروفات-التواصل-الداخلي.xlsx', [['المصروفات', [Object.fromEntries(SPEND_COLS.map(c => [c, '']))]]]); }
async function importSpendXlsx(file, replace) {
  const X = window.XLSX; const wb = X.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
  const raw = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
  if (!raw.length) { toast('الملف فارغ', 'bad'); return; }
  const keys = Object.keys(raw[0]), col = name => keys.find(k => normAr(k) === normAr(name));
  const K = Object.fromEntries(SPEND_COLS.map(c => [c, col(c)]));
  if (!K['المبلغ'] || !K['البند'] && !K['البيان']) { toast('لازم يكون في الملف عمود «المبلغ» وعمود «البند» أو «البيان». تنزيل القالب من نفس الصفحة.', 'bad'); return; }
  const g = (r, c) => K[c] ? r[K[c]] : '';
  const dt = v => v instanceof Date ? `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}` : /^\d{4}-\d\d-\d\d/.test(String(v)) ? String(v).slice(0, 10) : /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(String(v).trim()) ? String(v).trim().split('/').reverse().map(x => x.padStart(2, '0')).join('-') : '';
  const budFor = (label, d) => { const n = normAr(label); if (n) { const b = D.ic_budgets.find(x => normAr(x.label) === n); if (b) return b; }
    return d ? D.ic_budgets.filter(x => (x.start || '') <= d && (x.end || '9999') >= d).sort((a, c) => (c.status === 'approved') - (a.status === 'approved'))[0] || null : null; };
  const empFor = (no, name) => { if (String(no).trim()) { const e = D.ic_employees.find(x => String(x.empNo) === String(no).trim()); if (e) return e; }
    const n = normAr(name); if (!n) return null; const ex = D.ic_employees.filter(x => normAr(x.name) === n); if (ex.length === 1) return ex[0];
    const tk = n.split(' '), sub = D.ic_employees.filter(x => { const xs = normAr(x.name).split(' '); return tk.every(t => xs.includes(t)); }); return sub.length === 1 ? sub[0] : null; };
  const newLines = {}, warn = { noBudget: 0, noLine: new Set(), noEmp: new Set(), noDate: 0 }, rows = [];
  raw.forEach((r, i) => {
    const amount = num(g(r, 'المبلغ')), date = dt(g(r, 'التاريخ')), lineNm = String(g(r, 'البند')).trim(), title = String(g(r, 'البيان')).trim() || lineNm;
    if (!title && !amount) return;
    if (!date) warn.noDate++;
    const b = budFor(g(r, 'الميزانية'), date); if (!b) warn.noBudget++;
    let lineId = '';
    if (b && lineNm) {
      const l = D.ic_lines.find(x => x.budgetId === b.id && normAr(x.name) === normAr(lineNm)) || Object.values(newLines).find(x => x.budgetId === b.id && normAr(x.name) === normAr(lineNm));
      if (l) lineId = l.id;
      else if (b.status !== 'approved') { const nl = { id: newId('l'), budgetId: b.id, name: lineNm, qty: '', unit: '', amount: 0, order: D.ic_lines.filter(x => x.budgetId === b.id).length + Object.keys(newLines).length + 1, subItems: [] }; newLines[nl.id] = nl; lineId = nl.id; }
      else warn.noLine.add(lineNm);
    }
    const empNm = String(g(r, 'الموظف')).trim(), e = (String(g(r, 'الرقم الوظيفي')).trim() || empNm) ? empFor(g(r, 'الرقم الوظيفي'), empNm) : null;
    if ((empNm || String(g(r, 'الرقم الوظيفي')).trim()) && !e) warn.noEmp.add(empNm || String(g(r, 'الرقم الوظيفي')));
    const evN = normAr(g(r, 'الفعالية')), ev = evN ? D.ic_events.find(x => normAr(x.name) === evN && (!date || yOf(x.date) === yOf(date))) : null;
    const stRaw = String(g(r, 'الحالة')).trim(), status = ST_AR[normAr(stRaw)] || ST_AR[stRaw] || (IC_ST[stRaw] ? stRaw : amount ? 'paid' : 'draft');
    rows.push({ id: newId('r'), type: 'request', budgetId: b ? b.id : '', lineId, subItem: lineId ? String(g(r, 'تفصيل الصرف')).trim() : '', date, title, beneficiary: e ? e.name : empNm,
      empId: e ? e.id : '', dept: normDeptHR(String(g(r, 'الإدارة')).trim() || (e && e.dept) || ''), amount, vendor: '', status, eventId: ev ? ev.id : '', procId: '', number: '', invoiceNo: String(g(r, 'رقم الفاتورة')).trim(), paidDate: '', note: String(g(r, 'ملاحظات')).trim(), src: 'Excel', row: i + 2 });
  });
  if (!rows.length) { toast('ما لقيت حركات في الملف', 'bad'); return; }
  /* خيارات التفصيل الجديدة تنضاف لبنودها */
  const subAdd = {};
  for (const r of rows) if (r.lineId && r.subItem) (subAdd[r.lineId] ||= new Set()).add(r.subItem);
  const counted = rows.filter(r => IC_COUNT.has(r.status)), tot = counted.reduce((a, r) => a + r.amount, 0);
  /* مطابقة تشابه مع العهدة وأوامر الشراء المحتسبة أصلًا، لمنع الازدواج عند الاستيراد */
  const dupMap = {};
  for (const r of counted) { const sim = icSimilar({ amount: r.amount, date: r.date, invoice: r.invoiceNo, srcs: ['cust', 'po'] }); if (sim.length) dupMap[r.id] = sim[0]; }
  const dupRows = counted.filter(r => dupMap[r.id]);
  const byB = {}; counted.forEach(r => { const k = budName(r.budgetId) || 'بدون ميزانية'; byB[k] = (byB[k] || 0) + r.amount; });
  const y = yOf(rows.find(r => r.date)?.date || today()), other = M().entries.filter(x => x.src !== 'ic' && x.year === y);
  const old = D.ic_requests.length;
  const li = t => `<li>${t}</li>`;
  const html = `<div class="banner ${replace ? 'warn' : 'info'}">${replace ? `سيتم <b>حذف ${old} حركة صرف</b> مسجلة حاليًا واستبدالها بحركات الملف. تنزل نسخة احتياطية منها تلقائيًا قبل الحذف.` : 'دمج: تنضاف حركات الملف بدون حذف الموجود.'}</div>
    <ul style="margin:10px 0;padding-inline-start:18px;font-size:14px">${li(`حركات الملف: <b class="num">${rows.length}</b> · المحتسب <b class="num">${fmt(tot)}</b> ريال${rows.length - counted.length ? ` · غير محتسب (مسودة) ${rows.length - counted.length}` : ''}`)}
      ${Object.entries(byB).map(([k, a]) => li(`${esc(k)}: <span class="num">${fmt(a)}</span> ريال`)).join('')}
      ${li(`مرتبطة بموظف: <span class="num">${rows.filter(r => r.empId).length}</span> · بتفصيل صرف: <span class="num">${rows.filter(r => r.subItem).length}</span>`)}
      ${Object.keys(newLines).length ? li(`بنود جديدة تنضاف للميزانيات غير المعتمدة (بدون مبلغ): ${Object.values(newLines).map(l => esc(l.name)).join('، ')}`) : ''}
      ${warn.noLine.size ? li(`<span style="color:var(--warn)">بنود غير موجودة في الميزانية المعتمدة (تنحفظ بدون بند): ${[...warn.noLine].map(esc).join('، ')}</span>`) : ''}
      ${warn.noEmp.size ? li(`<span style="color:var(--warn)">موظفون ما لقيتهم في السجل (ينحفظ الاسم كمستفيد فقط): ${[...warn.noEmp].map(esc).join('، ')}</span>`) : ''}
      ${warn.noDate ? li(`<span style="color:var(--warn)">حركات بدون تاريخ: ${warn.noDate}</span>`) : ''}${warn.noBudget ? li(`<span style="color:var(--warn)">حركات بدون ميزانية: ${warn.noBudget}</span>`) : ''}
      ${other.length ? li(`تبقى محتسبة من المشتريات والعهدة لسنة ${y}: <span class="num">${other.length}</span> حركة بمبلغ <span class="num">${fmt(other.reduce((a, x) => a + x.amount, 0))}</span> ريال. التأكد إنها مو مكررة مع الملف.`) : ''}
      ${dupRows.length ? li(`<span style="color:var(--warn)">تشابه قوي مع سجلات محتسبة من العهدة/المشتريات: <b class="num">${dupRows.length}</b> حركة بمبلغ <b class="num">${fmt(dupRows.reduce((a, r) => a + r.amount, 0))}</b> ريال (${dupRows.slice(0, 3).map(r => `صف ${r.row}: ${esc(simLabel(dupMap[r.id]))}`).join('؛ ')}${dupRows.length > 3 ? '…' : ''}).</span>`) : ''}</ul>
    ${dupRows.length ? '<label style="display:flex;gap:8px;align-items:center;margin-top:10px;font-size:14px"><input type="checkbox" id="spDup" checked> ربط الحركات المتشابهة بسجلات العهدة/أوامر الشراء كنسخة منها، فلا تُحتسب مرتين</label>' : ''}`;
  openModal('استيراد المصروفات من Excel', html, `<span></span><span class="actions"><button class="btn" data-close type="button">إلغاء</button><button class="btn ${replace ? 'danger' : 'pri'}" id="spGo" type="button">${replace ? 'حذف واستيراد' : 'استيراد'}</button></span>`, m => {
    $('#spGo', m).onclick = async () => {
      if (replace) saveFile(`نسخة-مصروفات-التواصل-قبل-الاستبدال-${today()}.json`, JSON.stringify({ format: 'vc-hr-backup', version: 1, exportedAt: nowISO(), collections: { ic_requests: D.ic_requests } }, null, 1));
      closeModal();
      const ops = [];
      for (const l of Object.values(newLines)) ops.push({ col: 'ic_lines', data: { ...l, subItems: [...(subAdd[l.id] || [])] } });
      for (const [lid, set_] of Object.entries(subAdd)) { const l = D.ic_lines.find(x => x.id === lid); if (l) { const merged = [...new Set([...subList(l.subItems), ...set_])]; if (merged.length !== subList(l.subItems).length) ops.push({ col: 'ic_lines', data: { ...JSON.parse(JSON.stringify(l)), subItems: merged } }); } }
      const linkDup = !dupRows.length || ($('#spDup') && $('#spDup').checked);
      for (const r of rows) { const { row, ...rec } = r; const dm = linkDup ? dupMap[r.id] : null;
        if (dm) { if (dm.src === 'cust') rec.custId = dm.id; else rec.poId = dm.id; }
        ops.push({ col: 'ic_requests', data: { ...rec, importedAt: nowISO() } }); }
      if (replace) for (const ex of D.ic_requests) ops.push({ col: 'ic_requests', id: ex.id, del: 1 });
      const n = ops.length, res = await writeMany(ops, 'جارٍ استيراد المصروفات');
      await audit('ic', 'استيراد', replace ? 'استبدال المصروفات' : 'دمج المصروفات', 'مصروفات من Excel: ' + file.name, `${rows.length} حركة · ${n} عملية · فشل ${res.failed}`);
      toast(res.failed ? `اكتمل الاستيراد مع ${res.failed} أخطاء` : `تم استيراد ${rows.length} حركة صرف`, res.failed ? 'bad' : '');
    };
  });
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
    return head('الاستيراد', 'نقل بيانات نظام التواصل الداخلي، أو تحديث الموظفين من Excel.') +
      `<div class="grid g2"><section class="card pad"><h3 style="margin-top:0">من نسخة احتياطية</h3>
        <ol style="margin:0 0 12px;padding-inline-start:20px;color:var(--muted);font-size:14px"><li>فتح النظام السابق ← «النسخ الاحتياطي» ← تنزيل JSON.</li><li>اختيار الملف هنا. تُنقل الميزانيات والبنود والفعاليات وطلبات الصرف والموظفون والقوالب والملاحظات وطلبات الشراء والموردون.</li></ol>
        <button class="btn pri" data-act="oldFile">${ico('upload')}اختيار ملف النسخة</button>
        <label style="display:flex;gap:8px;align-items:center;margin-top:12px;font-size:14px"><input type="checkbox" id="impRep"> استبدال بيانات التواصل الحالية بالكامل (بدل الدمج)</label>
        <p class="hint">الدمج يحدّث السجلات بنفس المعرّف ويضيف الجديد دون حذف شيء.</p></section>
      <section class="card pad"><h3 style="margin-top:0">الموظفون من Excel</h3><p class="hint">ملف فيه أعمدة: الاسم، الرقم الوظيفي، الإدارة، تاريخ الانضمام، تاريخ الميلاد (والمسمى والبريد اختياريًا). يُطابق الموظف بالرقم أو الاسم ويُحدّث.</p>
        <button class="btn pri" data-act="empX">${ico('upload')}اختيار ملف Excel</button></section>
      <section class="card pad full"><h3 style="margin-top:0">المصروفات من Excel</h3><p class="hint">ملف بأعمدة: التاريخ، الميزانية، البند، تفصيل الصرف، البيان، الرقم الوظيفي، الموظف، الإدارة، المبلغ، الحالة، الفعالية. يُربط كل صرف بالبند والموظف تلقائيًا، وتظهر لك مراجعة قبل الحفظ.</p>
        <span class="actions"><button class="btn pri" data-act="spX">${ico('upload')}اختيار ملف المصروفات</button><button class="btn" data-act="spT">${ico('download')}تنزيل القالب</button></span>
        <label style="display:flex;gap:8px;align-items:center;margin-top:12px;font-size:14px"><input type="checkbox" id="spRep"> حذف كل حركات الصرف الحالية واستبدالها بالملف</label>
        <p class="hint">الحذف يشمل «حركات الصرف» المسجلة هنا فقط، وتنزل نسخة احتياطية منها قبل الحذف. أوامر الشراء والعهدة ما تتأثر.</p></section></div>`;
  },
  mount(root) {
    onAct(root, {
      oldFile: () => importFile($('#impRep').checked ? 'replace' : 'merge'),
      empX: async () => { const f = await pickFile('.xlsx,.xls,.csv'); if (f) { try { await importEmployeesXlsx(f); } catch (e) { toast('تعذّر قراءة الملف', 'bad'); } } },
      spX: async () => { const f = await pickFile('.xlsx,.xls,.csv'); if (f) { try { await importSpendXlsx(f, $('#spRep').checked); } catch (e) { console.error(e); toast('تعذّر قراءة الملف', 'bad'); } } },
      spT: () => spendTemplate()
    });
  }
};

/* =====================================================================
   الموردون: نموذج المورد (يفتح من البحث العلوي)
   ===================================================================== */
function vendorForm(rec) {
  const isNew = !rec.id, v = isNew ? { id: newId('v'), name: '', category: '', contact: '', phone: '', email: '', cr: '', note: '' } : rec;
  openForm({ title: isNew ? 'مورد جديد' : 'بيانات المورد', value: v, readonly: !can('pr'),
    fields: [{ k: 'name', l: 'اسم المورد', req: 1 }, { k: 'category', l: 'التصنيف', t: 'list', o: () => set().prCategories }, { k: 'contact', l: 'جهة الاتصال' }, { k: 'phone', l: 'الجوال' }, { k: 'email', l: 'البريد' }, { k: 'cr', l: 'السجل التجاري / الرقم الضريبي' }, { k: 'note', l: 'ملاحظات', t: 'textarea', full: 1 }],
    onSave: x => save('vendors', x, x.name), onDelete: isNew ? null : x => remove('vendors', x, x.name).then(closeModal) });
}
/* =====================================================================
   النظام: المستخدمون، الإعدادات، السجل، النسخ الاحتياطي
   ===================================================================== */
PAGES['sys-users'] = {
  html() {
    const areas = ['proc', 'cust', 'ic', 'ben'];
    const mark = (e, a) => ACC.can(e, a) ? '<span class="chip good">يعدّل</span>' : '<span class="chip mut">عرض</span>';
    return head('المستخدمون والصلاحيات', 'كل الفريق يشوف كل الأقسام، والتعديل حسب القسم. القائمة في access.js ونفسها في firestore.rules.') +
      `<div class="grid g2"><section class="card"><div class="card-h"><h3>الفريق</h3></div>${table([{ h: 'البريد', v: e => `<span class="ltr">${esc(e)}</span>${OWNERS.includes(e) ? ' <span class="chip co">مالك</span>' : ''}` },
        ...areas.map(a => ({ h: (ACC.names[a] || a) + (ACC.isHidden(a) ? ' (مخفي)' : ''), v: e => mark(e, a) }))], TEAM)}</section>
      <section class="card pad"><h3 style="margin-top:0">كيف تعمل الصلاحيات</h3><ul style="margin:0;padding-inline-start:18px;font-size:14px;color:var(--muted);line-height:2">
        <li>كل الفريق يدخل ويشوف كل الأقسام. القسم اللي ما يعدّل فيه يطلع له «عرض فقط».</li>
        <li>المالك: الإعدادات والاستيراد وإدارة النظام، وحذف حركات العهدة وإقفالها.</li>
        <li>قواعد Firebase هي اللي تمنع التعديل فعليًا، حتى لو أحد حاول من خارج الموقع.</li>
        <li>عضو جديد: يتسوى حسابه في Firebase Authentication، وينضاف بريده في access.js وفي firestore.rules، وبعدها تُنشر القواعد.</li>
        <li>كل تعديل في التواصل الداخلي يُسجّل باسم صاحبه في «سجل التغييرات».</li></ul></section></div>`;
  }
};
PAGES['sys-config'] = {
  html() {
    const s = set(), ok = can('sys'), dis = ok ? '' : 'disabled';
    const f = (k, l, t = 'text', v = s[k]) => `<label class="f">${esc(l)}<input class="inp" data-c="${k}" type="${t === 'number' ? 'text' : t}" ${t === 'number' ? 'inputmode="decimal"' : ''} value="${esc(v)}" ${dis}></label>`;
    return head('الإعدادات', ok ? 'تنطبق على كل المستخدمين.' : 'الإعدادات لإدارة النظام فقط.', ok ? `<button class="btn pri" data-act="save">حفظ الإعدادات</button>` : '') +
      `<div class="grid g2"><section class="card pad"><h3 style="margin-top:0">مبالغ الاستحقاقات (التواصل الداخلي)</h3><div class="form">${f('amtBirthday', 'هدية عيد الميلاد', 'number')}${f('amtYear1', 'مكافأة الاستقرار (سنة)', 'number')}${f('amtYear5', 'تكريم 5 سنوات', 'number')}${f('amtYear10', 'تكريم 10 سنوات', 'number')}</div>
        <h3>خطاب طلب الاعتماد</h3><div class="form">${f('letterTo', 'المرسل إليه')}${f('letterFrom', 'الجهة المرسلة')}</div>
        <h3>أوامر الشراء الرسمية</h3><div class="form">${f('poFrom', 'تُحتسب أوامر «التواصل الداخلي» على الميزانية من تاريخ', 'date')}</div><p class="hint">الأوامر الأقدم من هذا التاريخ مسجلة أصلًا كطلبات صرف، فلا تُحتسب مرتين.</p></section>
      <section class="card pad"><h3 style="margin-top:0">عروض الأسعار</h3><div class="form">${f('minQuotes', 'أقل عدد عروض فوق حد المستوى الأول', 'number')}${f('wPrice', 'وزن السعر %', 'number')}${f('wQuality', 'وزن الجودة %', 'number')}${f('wDelivery', 'وزن التوريد %', 'number')}</div>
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
/* نسخة كاملة للمنصة: كل مجموعات Firebase (المشتريات والعهدة والتواصل والتقييمات والإعدادات…).
   للمالكة فقط، وتنقرا وقت الضغط. المجموعة اللي ما تسمح القواعد بقراءتها تنذكر في الملف وتنتخطى. */
const FULL_COLS = {
  pr: 'طلبات الشراء', po: 'أوامر الشراء', docs: 'مستندات المشتريات', agreements: 'الاتفاقيات', vendors: 'الموردون',
  proc_eval: 'تقييمات المشتريات', proc_eval_link: 'روابط التقييم', custody: 'العهد', custodyTx: 'حركات العهدة',
  ic_budgets: 'ميزانيات التواصل', ic_lines: 'بنود الميزانية', ic_events: 'الفعاليات', ic_requests: 'مصروفات التواصل',
  ic_employees: 'الموظفون', ic_templates: 'قوالب الرسائل', ic_issues: 'ملاحظات التواصل', ic_archive: 'أرشيف التواصل', pr_requests: 'طلبات شراء التواصل',
  hr_gov_expiry: 'الالتزامات الحكومية', tr_programs: 'برامج التدريب', tr_public: 'روابط التدريب', tr_responses: 'تقييمات التدريب',
  onb_hires: 'المنضمون الجدد', onb_public: 'روابط Onboarding', onb_responses: 'استبيانات Onboarding', hr_requests: 'طلبات الموظفين (قديمة)',
  config: 'الإعدادات', hrConfig: 'إعدادات التواصل', audit: 'سجل التغييرات'
};
async function fullDump(withFiles) {
  const out = {}, skipped = [];
  for (const c of Object.keys(FULL_COLS)) {
    try { const q = await S.db.collection(c).get(); out[c] = q.docs.map(d => ({ ...d.data(), id: d.id })); }
    catch (e) { skipped.push(c); }
  }
  // عدّادات الترقيم: تنقرا بالاسم (pr-2026، po-2026…)
  const y = Number(today().slice(0, 4)); out.counters = [];
  for (const t of ['pr', 'po']) for (const yy of [y - 1, y, y + 1]) {
    try { const d = await S.db.doc(`counters/${t}-${yy}`).get(); if (d.exists) out.counters.push({ ...d.data(), id: d.id }); } catch (e) {}
  }
  // ملفات المستندات (أجزاء الملف داخل كل مستند): في JSON بس
  if (withFiles) for (const d of (out.docs || [])) {
    try { const q = await S.db.collection('docs').doc(d.id).collection('parts').get(); if (!q.empty) d.__parts = q.docs.map(x => ({ ...x.data(), id: x.id })); } catch (e) {}
  }
  return { out, skipped };
}
const plainVal = v => v && typeof v.toDate === 'function' ? v.toDate().toISOString() : v;
const cellVal = v => { v = plainVal(v); if (v && typeof v === 'object') v = JSON.stringify(v, (k, x) => plainVal(x)); return typeof v === 'string' && v.length > 32000 ? v.slice(0, 200) + '… (مقطوع: موجود كامل في نسخة JSON)' : v; };
let fullBusy = false;
async function fullBackup(kind) {
  if (fullBusy) return; fullBusy = true; toast('جاري تجهيز النسخة الكاملة…');
  try {
    const { out, skipped } = await fullDump(kind === 'json');
    const n = Object.values(out).reduce((a, r) => a + r.length, 0);
    if (kind === 'json') saveFile(`نسخة-مدار-قيمة-كاملة-${today()}.json`, JSON.stringify({ format: 'vc-full-backup', version: 1, exportedAt: nowISO(), by: S.uid, skipped, collections: out }, (k, x) => plainVal(x), 1));
    else await exportXlsx(`نسخة-مدار-قيمة-كاملة-${today()}.xlsx`, [['ملخص', [...Object.keys(out).map(c => ({ 'المجموعة': FULL_COLS[c] || 'عدادات الترقيم', 'الاسم في Firebase': c, 'عدد السجلات': out[c].length })), ...skipped.map(c => ({ 'المجموعة': FULL_COLS[c], 'الاسم في Firebase': c, 'عدد السجلات': 'ما انقرت (صلاحيات)' }))]],
      ...Object.keys(out).filter(c => out[c].length).map(c => [c, out[c].map(r => Object.fromEntries(Object.entries(r).filter(([k]) => k !== '__parts').map(([k, v]) => [k, cellVal(v)])))])]);
    toast(`انحفظت النسخة: ${fmt(n)} سجل${skipped.length ? ` · ما انقرت: ${skipped.length} مجموعة` : ''}`);
  } catch (e) { console.warn(e); toast('تعذّر تجهيز النسخة الكاملة. إعادة المحاولة.', 'bad'); }
  fullBusy = false;
}

PAGES['sys-backup'] = {
  html() {
    const n = Object.keys(COLS).reduce((a, c) => a + D[c].length, 0);
    return head('النسخ الاحتياطي', 'Firebase المجاني ما يسوي نسخ احتياطية تلقائية. تنزيل نسخة كاملة مرة بالشهر وحفظها في مكان آمن.') +
      (can('sys') ? `<section class="card pad" id="full-backup"><h3 style="margin-top:0">نسخة كاملة للمنصة</h3><p class="hint keep">كل البيانات: المشتريات ومستنداتها والاتفاقيات والتقييمات، والعهدة وحركاتها، والتواصل الداخلي، والالتزامات الحكومية، والإعدادات. ملف JSON فيه كل شي حتى ملفات المستندات، وExcel للقراءة.</p>
        <div class="actions"><button class="btn pri keep" data-act="fullJson">${ico('download')}نسخة كاملة JSON</button><button class="btn keep" data-act="fullXl">${ico('download')}نسخة كاملة Excel</button></div></section><div class="gap"></div>` : '') +
      `<div class="grid g2"><section class="card pad"><h3 style="margin-top:0">نسخة التواصل الداخلي</h3><p class="hint">${n} سجل في ${Object.keys(COLS).length} مجموعة، مع الإعدادات. ملف JSON يمكن استعادته هنا.</p>
        <div class="actions"><button class="btn pri" data-act="json">${ico('download')}تنزيل JSON</button><button class="btn" data-act="xl">${ico('download')}Excel لكل البيانات</button></div></section>
      <section class="card pad"><h3 style="margin-top:0">نقل من النظام السابق أو استعادة نسخة</h3><p class="hint">اختيار ملف النسخة المنزّل من «النسخ الاحتياطي» في نظام الموارد البشرية السابق. تُدمج البيانات مع الموجود. لإدارة النظام فقط.</p>
        <button class="btn pri" data-act="restore" ${can('sys') ? '' : 'disabled'}>${ico('upload')}اختيار ملف النسخة</button></section></div>`;
  },
  mount(root) {
    onAct(root, {
      json: () => saveFile(`نسخة-مدار-قيمة-التواصل-${today()}.json`, JSON.stringify({ format: 'vc-hr-backup', version: 1, exportedAt: nowISO(), collections: Object.fromEntries(Object.keys(COLS).map(c => [c, D[c]])), config: { settings: S.settings } }, null, 1)),
      xl: () => exportXlsx(`بيانات-التواصل-الداخلي-${today()}.xlsx`, Object.keys(COLS).map(c => [COLS[c].label, D[c].map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === 'object' && v ? JSON.stringify(v) : v])))])),
      restore: () => importFile('merge'),
      fullJson: () => fullBackup('json'),
      fullXl: () => fullBackup('xl')
    });
  }
};

/* =====================================================================
   البحث الشامل وتقرير الشهر
   ===================================================================== */
function globalSearch(q) {
  if (!q) return;
  const X = DASH();
  // تطبيع البحث: الأرقام العربية، الهمزات، والفواصل في أرقام الطلبات والفواتير ما تمنع الوصول للنتيجة
  const norm = v => String(v ?? '')
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const Q = norm(q); if (!Q) return;
  const hit = (...v) => v.flat(Infinity).some(x => x != null && norm(x).includes(Q));
  const R = [], seen = new Set();
  const add = (k, t, s, go) => { const key = k + '|' + go; if (!seen.has(key)) { seen.add(key); R.push([k, t, s, go]); } };
  if (X) {
    X.D.prs.filter(p => hit(p.no, p.number, p.prNo, p.id, p.purpose, p.title, p.requester, p.dept, p.eventName, p.vendor, p.vendorName, (p.items || []).map(i => i.desc))).slice(0, 8)
      .forEach(p => add('طلب شراء', `${PROC.displayNo(p)} · ${p.purpose || p.title || ''}`, X.PR_ST[p.status] || p.status, 'opr:' + p.id));
    X.D.pos.filter(o => hit(o.no, o.number, o.poNumber, o.id, o.vendorName, o.vendor, o.prNo, o.prNumber, o.dept, o.quote, (o.inv || []).map(x => x.no), (o.items || []).map(i => i.desc))).slice(0, 8)
      .forEach(o => add('أمر شراء', `${PROC.displayNo(o)} · ${o.vendorName || o.vendor || ''}`, fmt(o.total) + ' ريال', 'opo:' + o.id));
    // فواتير أوامر الشراء تظهر كنتيجة مستقلة وتفتح الأمر المرتبط بها
    X.D.pos.forEach(o => (o.inv || []).filter(x => hit(x.no)).slice(0, 4)
      .forEach(x => add('فاتورة', `${x.no} · ${o.vendorName || o.vendor || ''}`, `أمر شراء ${PROC.displayNo(o)} · ${fmt(x.amount)} ريال`, 'opo:' + o.id)));
    X.D.ctx.filter(t => hit(t.desc, t.invoice, t.cat)).slice(0, 6)
      .forEach(t => add('حركة عهدة', t.desc, `${String(t.date || '').slice(0, 10)} · ${fmt(t.amount)} ريال${t.invoice ? ' · فاتورة ' + t.invoice : ''}`, 'cus:' + t.custodyId));
    (X.D.ags || []).filter(a => hit(a.vendor, a.subject)).slice(0, 4)
      .forEach(a => add('اتفاقية توريد', a.vendor, a.subject || '', 'h:kpi'));
    // موردون ظهروا في الأوامر أو الاتفاقيات حتى لو ما لهم سجل مستقل في قائمة الموردين
    const vendNames = new Map();
    X.D.pos.forEach(o => { const n = String(o.vendorName || o.vendor || '').trim(); if (n && hit(n)) vendNames.set(norm(n), n); });
    (X.D.ags || []).forEach(a => { const n = String(a.vendor || '').trim(); if (n && hit(n)) vendNames.set(norm(n), n); });
    [...vendNames.values()].slice(0, 6).forEach(n => add('مورد', n, 'من أوامر الشراء والاتفاقيات', 'h:vend'));
  }
  D.ic_events.filter(e => hit(e.name, e.nameEn, e.idea)).slice(0, 6).forEach(e => add('فعالية', e.name, e.date || '', 'ev:' + e.id));
  D.ic_employees.filter(e => hit(e.name, e.empNo, e.dept, e.email)).slice(0, 6).forEach(e => add('موظف', e.name, e.dept || '', 'emp:' + e.id));
  D.ic_requests.filter(r => hit(r.title, r.beneficiary, r.number, r.invoiceNo, r.vendor)).slice(0, 6)
    .forEach(r => add(SP_TYPES[spType(r)], r.title, fmt(r.amount) + ' ريال' + (r.invoiceNo ? ' · فاتورة ' + r.invoiceNo : ''), 'icr:' + r.id));
  D.pr_requests.filter(p => hit(p.title, p.vendor, p.number, p.invoiceNo, p.poNumber)).slice(0, 6)
    .forEach(p => add('طلب شراء تواصل', `${p.number ? p.number + ' · ' : ''}${p.title}`, fmt(prCost(p)) + ' ريال', 'pr:' + p.id));
  D.vendors.filter(v => hit(v.name, v.contact, v.category)).slice(0, 6).forEach(v => add('مورد', v.name, v.category || '', 'v:' + v.id));
  (D.hr_gov_expiry || []).filter(r => hit(r.title, r.agency, r.referenceNo, GOV_CAT[r.category])).slice(0, 6)
    .forEach(r => add('التزام حكومي', r.title || 'بند حكومي', `${r.agency || ''}${r.expiryDate ? ' · ينتهي ' + r.expiryDate : ''}`, 'gov:' + r.id));
  openModal(`نتائج البحث: ${q}`, R.length ? `<p class="hint" style="margin-top:0">${R.length} نتيجة. النقر على النتيجة لفتحها.</p><div class="tw"><table><tbody>${R.map(([k, t, s, go]) => `<tr class="click" data-go="${esc(go)}" tabindex="0"><td class="nw"><span class="chip co">${esc(k)}</span></td><td><b>${esc(t)}</b></td><td class="hint">${esc(s)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">لا توجد نتائج</div>', '', m => {
    m.addEventListener('click', e => {
      const r = e.target.closest('[data-go]'); if (!r) return;
      const g = r.dataset.go, k = g.slice(0, g.indexOf(':')), id = g.slice(g.indexOf(':') + 1); closeModal();
      if (k === 'opr') location.href = PROC.prLink(id);
      else if (k === 'opo') location.href = PROC.poLink(id);
      else if (k === 'cus') { if (X) X.D.sel = id; if (location.hash === '#cust') render(); else location.hash = 'cust'; }
      else if (k === 'h') location.hash = id;
      else if (k === 'ev') evDetail(id);
      else if (k === 'emp') empForm(D.ic_employees.find(x => x.id === id));
      else if (k === 'icr') icReqForm(D.ic_requests.find(x => x.id === id));
      else if (k === 'pr') prView(id);
      else if (k === 'v') vendorForm(D.vendors.find(x => x.id === id));
      else if (k === 'gov') { if (location.hash !== '#hr-gov') location.hash = 'hr-gov'; setTimeout(() => govForm((D.hr_gov_expiry || []).find(x => x.id === id) || {}), 0); }
    });
  });
}
function reportDlg() { location.hash = 'management-report'; }
/* التقارير الشهرية من لوحة المشتريات والعهدة: تنفتح في تبويب جديد للطباعة أو الحفظ PDF */
function monthRepDlg(kind) {
  const d = new Date(), m0 = (d.getDate() <= 7 ? new Date(d.getFullYear(), d.getMonth() - 1, 1) : d), mv = `${m0.getFullYear()}-${String(m0.getMonth() + 1).padStart(2, '0')}`;
  openModal('إعداد التقرير الشهري', `<fieldset class="report-choice"><legend>نوع التقرير</legend>

      <label><input type="radio" name="mrk" value="proc" ${kind !== 'cust' ? 'checked' : ''}> تقرير المشتريات</label>
      <label><input type="radio" name="mrk" value="cust" ${kind === 'cust' ? 'checked' : ''}> تقرير العهدة</label></fieldset>
    <div class="report-controls"><label class="f"><span>الشهر والسنة</span><input class="inp" type="month" required dir="ltr" id="mrM" value="${mv}"></label></div>
    <p class="hint">تفتح المعاينة في تبويب جديد للطباعة أو الحفظ بصيغة PDF.</p>`,
    `<span></span><span class="actions"><button class="btn" data-close>إلغاء</button><button class="btn pri keep" id="mrGo">${ico('file')}معاينة التقرير</button></span>`,
    m => { $('#mrGo', m).onclick = () => {
      const X = DASH(), input = $('#mrM', m);
      if (!input.reportValidity()) return;
      if (!X || !X.ready()) { toast('انتظر اكتمال تحميل بيانات التقرير', 'warn'); return; }
      const v = input.value, kk = $('input[name=mrk]:checked', m).value;
      const html = X.report(kk, v), name = `${kk === 'cust' ? 'تقرير-العهدة' : 'تقرير-المشتريات'}-${v}.html`, url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
      const w = window.open(url, '_blank'); if (!w) saveFile(name, html); setTimeout(() => URL.revokeObjectURL(url), 60000); closeModal(); }; });
}
function monthReport(mm) {
  const X = DASH(), y = Number(mm.slice(0, 4)), mi = Number(mm.slice(5, 7)) - 1, inM = d => String(d || '').slice(0, 7) === mm, label = `${MONTHS[mi]} ${y}`;
  const T = (cols, rows) => rows.length ? `<table><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>` : '<p class="mut">لا توجد بيانات.</p>';
  const box = (l, v, s = '') => `<div class="box"><div class="l">${esc(l)}</div><div class="v">${v}</div>${s ? `<div class="s">${s}</div>` : ''}</div>`;
  let body = '';
  if (X) {
    const D2 = X.D, pos = D2.pos.filter(o => o.status !== 'cancelled' && !o.isGroup && inM(o.date)), tot = pos.reduce((a, o) => a + num(o.total), 0);
    const prM = D2.prs.filter(p => inM(p.date)), rowsM = X.poRows(y).filter(r => inM(r.date)), totM = rowsM.reduce((a, r) => a + r.total, 0), byDept = {}; rowsM.forEach(r => { const k = normDeptHR(r.dept) || '—'; byDept[k] = (byDept[k] || 0) + r.total; });
    const kM = X.kpi(mm), kY = X.kpi(String(y));
    body += `<h2>مؤشرات الأداء</h2><table><tr><th>المؤشر</th><th>المستهدف</th><th>${esc(label)}</th><th>تراكمي ${y}</th></tr>${X.K_DEF.map((d, i) => `<tr><td>${esc(d.name)}</td><td>${esc(d.tgt)}</td><td class="${X.kCellState ? X.kCellState(mm, i, kM.vals[i]) : X.kState(i, kM.vals[i])}">${esc(X.kCell ? X.kCell(mm, i, kM.vals[i]) : X.kFmt(i, kM.vals[i]))}</td><td class="${X.kState(i, kY.vals[i])}">${esc(X.kFmt(i, kY.vals[i]))}</td></tr>`).join('')}</table>`;
    body += `<h2>المشتريات</h2><div class="boxes">${box('طلبات الشراء', prM.length, `${prM.filter(p => p.status === 'new').length} بانتظار الاعتماد`)}${box('المشتريات المنفذة', rowsM.length, 'ملف المتابعة + أوامر الموقع')}${box('قيمة المشتريات', fmt(totM), 'ريال')}</div>
      ${T(['الإدارة', 'القيمة'], Object.entries(byDept).sort((a, b) => b[1] - a[1]).map(([k, v]) => [esc(k), fmt(v)]))}
      ${T(['رقم الأمر', 'التاريخ', 'المورد', 'الإدارة', 'التصنيف', 'القيمة', 'الحالة'], pos.map(o => [esc(PROC.displayNo(o)), esc(String(o.date).slice(0, 10)), esc(o.vendorName || ''), esc(o.dept || ''), esc(o.cat || '—'), fmt(o.total), esc(X.PO_ST[o.status] || o.status)]))}`;
    const c = X.openCus(), tx = D2.ctx.filter(t => (t.type === 'exp' || t.type === 'fin') && inM(t.date)), byCat = {};
    tx.forEach(t => { byCat[t.cat || 'متنوعات'] = (byCat[t.cat || 'متنوعات'] || 0) + num(t.amount); });
    const k = c ? X.cusCalc(c) : null;
    body += `<h2>العهدة</h2><div class="boxes">${box('مصروف الشهر', fmt(tx.reduce((a, t) => a + num(t.amount), 0)), 'ريال')}${k ? box('رصيد ' + c.name, fmt(k.closing), `من سقف ${fmt(k.ceiling)} · المطلوب تعويضه ${fmt(k.need)}`) : ''}</div>${T(['التصنيف', 'المبلغ'], Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([k2, v]) => [esc(k2), fmt(v)]))}`;
    const bt = X.budgetTotals();
    if (BUDGET_2027_APPROVED && bt && y >= 2027) { const act = X.actuals(2027);
      body += `<h2>ميزانية 2027 (تراكمي)</h2>${T(['التصنيف', 'الميزانية', 'المصروف', 'النسبة'], X.BUD_CATS.map(k2 => { const a = act[k2] || { po: 0, cus: 0 }, u = a.po + a.cus, b = bt.rec[k2] || 0; return [esc(k2), fmt(b), fmt(u), b ? (u / b * 100).toFixed(0) + '%' : '—']; }))}`; }
  }
  const ent = M().entries.filter(e => inM(e.date)), evs = D.ic_events.filter(e => inM(e.date)).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  body += `<h2>التواصل الداخلي</h2><div class="boxes">${box('المصروف الفعلي', fmt(ent.filter(e => e.paid).reduce((a, e) => a + e.amount, 0)), 'ريال')}${box('الملتزم به', fmt(ent.filter(e => !e.paid).reduce((a, e) => a + e.amount, 0)), 'ريال')}${box('الفعاليات', `${evs.filter(e => e.status === 'done').length} / ${evs.length}`, 'منفذة من المخطط')}</div>
    ${T(['التاريخ', 'الفعالية', 'الحالة', 'المصروف الفعلي', 'الملتزم به'], evs.map(e => [esc(e.date), esc(e.name), esc(EV_ST[e.status] || e.status), fmt(eventCost(e.id).filter(x => x.paid).reduce((a, x) => a + x.amount, 0)), fmt(eventCost(e.id).filter(x => !x.paid).reduce((a, x) => a + x.amount, 0))]))}`;
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>تقرير مدار قيمة — ${esc(label)}</title><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap" rel="stylesheet"><style>
body{font-family:'IBM Plex Sans Arabic',Tahoma,Arial,sans-serif;max-width:900px;margin:30px auto;color:#1D1733;line-height:1.7;padding:0 16px}
.hd{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #3E2C82;padding-bottom:12px}.hd img{height:54px}
h1{margin:0;color:#3E2C82;font-size:22px}h2{color:#3E2C82;font-size:17px;margin:26px 0 8px;border-bottom:1px solid #ECE9F3;padding-bottom:4px}
table{width:100%;border-collapse:collapse;font-size:13px;margin:8px 0}th,td{border:1px solid #E2DDEE;padding:6px 9px;text-align:right}th{background:#F3F1F9}
.boxes{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.box{border:1px solid #E2DDEE;border-radius:10px;padding:10px 12px}.box .l{font-size:12px;color:#6E6787}.box .v{font-size:22px;font-weight:700}.box .s{font-size:11.5px;color:#6E6787}
td.ok{color:#1B6E45;font-weight:700}td.bad{color:#C8327A;font-weight:700}.mut{color:#6E6787}
@media print{body{margin:0}h2{break-after:avoid}table,.boxes{break-inside:avoid}.noprint{display:none}}</style></head><body>
<div class="hd"><div><h1>تقرير مدار قيمة — ${esc(label)}</h1><div class="mut">قيمة المالية · المشتريات والعهدة والتواصل الداخلي · أُعدّ ${esc(dateAr(today()))}</div></div><img src="${LOGO}" alt="قيمة المالية"></div>
${body}<p class="mut noprint" style="margin-top:30px">للحفظ PDF: طباعة الصفحة (Ctrl+P) واختيار «حفظ كـ PDF».</p></body></html>`;
}

/* =====================================================================
   التشغيل — يستدعيه dashboard.html بعد تسجيل الدخول
   ===================================================================== */
window.HR = {
  start(db, user) {
    this.stop();
    S.db = db; S.uid = (user.email || '').toLowerCase(); S.isOwner = OWNERS.includes(S.uid);
    shell(); S.route = routeOf(location.hash); fixHash();
    $('#main').innerHTML = '<div class="empty">جارٍ التحميل…</div>';
    const need = [...Object.keys(COLS), 'cfg:s'];
    const done = () => need.every(n => S.loaded.has(n));
    const timer = setTimeout(() => { if (!S.ready) { S.slow = true; S.ready = true; render(); } }, 10000);
    const mark = k => { S.loaded.add(k); if (!S.ready && done()) { clearTimeout(timer); S.ready = true; S.ver++; render(); return; } schedule(); };
    const fail = k => e => { console.warn('hr', k, e && e.code); S.slow = true; mark(k); };
    for (const c of Object.keys(COLS)) S.unsub.push(db.collection(c).onSnapshot(s => { D[c] = s.docs.map(d => fixDept({ ...d.data(), id: d.id })); mark(c); }, fail(c)));
    if (!ACC.canSeePage || ACC.canSeePage(S.uid, 'sys-audit')) S.unsub.push(db.collection('audit').orderBy('at', 'desc').limit(500).onSnapshot(s => { D.audit = s.docs.map(d => ({ ...d.data(), id: d.id })); schedule(); }, () => {}));
    S.unsub.push(db.doc('hrConfig/settings').onSnapshot(s => { S.settings = s.exists ? { ...DEF_SETTINGS, ...s.data() } : { ...DEF_SETTINGS }; mark('cfg:s'); }, fail('cfg:s')));
    if (window.BEN) try { window.BEN.start(db); } catch (e) { console.warn('ben', e); }   // مزايا الموظفين: اشتراكاتها مستقلة عشان ما تأخر تحميل اللوحة
  },
  stop() { if (window.BEN) try { window.BEN.stop(); } catch (e) {}
    S.unsub.forEach(f => { try { f(); } catch (e) {} }); S.unsub = []; S.ready = false; S.slow = false; S.loaded = new Set(); Object.keys(COLS).forEach(k => { D[k] = []; }); D.audit = []; },
  render() { if (S.ready) schedule(); }
};
/* أدوات اللوحة للصفحات الإضافية (benefits.js) */
window.HRX = { S, D, PAGES, $, $$, esc, num, fmt, pct, today, nowISO, newId, dateAr, yOf, head, stat, table, hbars, ico, chip: stChip, openModal, closeModal, confirmBox, toast,
  onAct, bindFilters, F, setF, search, sel, match, schedule, icSimilar, simLabel, render: () => render(), lsGet, lsSet, who: u => who(u), can: s => can(s), morningItems, platformNewToday, evDetail };
/* أدوات التواصل الداخلي للوحدة الإضافية ic-pro.js (نفس الحسابات، بدون تكرار) */
window.HRX.ic = { M, icYear, spendRows, icReqForm, linkForm, prView, poView, custView, spMeta, spMetaMap, spClosed, IC_ST, PR_ST, IC_COUNT, PR_COUNT, SP_TYPES, PAY_M, B_ST, EV_ST, MONTHS,
  lineName, budName, evName, empById, isEmpLine, exportXlsx, writeMany, save, remove, audit, set, setTab, tabOf, stChip, daysBetween, invKey, fbId, saveFile, LOGO, addBtn, spType,
  eventOpts, lineOpts, yBudgetOpts, openForm, linkDoc, prEventOf, evLink, prHasPO, eventHasRealRequest, pbar, fmt0, spendGo, currentApproved, eventCost, annivs, ENT_K, entPaid, entActual, monthly, lineChart, copyText, empNorm, prCost, DASH: () => DASH(),
  entReqs, NAV, upcoming, calendarItems, fmtK, niceStep, evIsDone, evKind, evListHtml, evCalHtml, empForm: r => empForm(r), PAGES, entStChip, firstName, followItems, FOLLOW_PRI, cfg: () => set() };
/* إضافات الاستحقاقات على أدوات التواصل (سطر مستقل حتى يندمج نظيفًا مع main) */
Object.assign(window.HRX.ic, { entPending, entPaidReqs, entIsPaid, entStText, ENT_LINE, empMatchName, empFromDesc, empListHtml: () => empListHtml(), navSync: window.__icNavSync, budgetForm: r => budgetForm(r), lineForm: r => lineForm(r), syncBudget: id => syncBudget(id), unsignBudget: b => unsignBudget(b), letterData: b => letterData(b), letterPdf: (b, btn) => letterPdf(b, btn), letterPrint: b => letterPrint(b), apDiff: b => apDiff(b) });
})();
