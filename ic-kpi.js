/* مؤشرات أداء التواصل الداخلي: محرك الحساب المشترك (لوحة القيادة وصفحة المؤشرات والتقارير).
   كل مؤشر يُحسب من بيانات النظام الفعلية فقط؛ البيانات المفقودة «غير متاح» وما تُحسب صفرًا.
   المستهدفات والأوزان لكل سنة في hrConfig/icKpi (قابلة للتعديل من صفحة المؤشرات). */
(function () {
'use strict';
const X = window.HRX, I = X && X.ic, P = window.ICP;
if (!X || !I || !P) return;
const { S, D, esc, num, fmt, today, yOf, openModal, table } = X;

/* المؤشرات السبعة بالترتيب المعتمد: [المفتاح، الاسم، المستهدف الافتراضي، الوزن الافتراضي، الوحدة] */
const DEF = [
  ['sat', 'رضا الموظفين عن التواصل الداخلي', 90, 25],
  ['part', 'المشاركة بالفعاليات', 85, 15],
  ['plan', 'تنفيذ الخطة السنوية', 95, 20],
  ['budget', 'الالتزام بالميزانية', 100, 15],
  ['ent', 'تنفيذ الاستحقاقات في موعدها', 100, 10],
  ['resp', 'الاستجابة للاستبيانات', 80, 5],
  ['save', 'التوفير في تكاليف الفعاليات', 10, 10]
];
const NAME = Object.fromEntries(DEF.map(d => [d[0], d[1]]));
/* مهلة اعتبار الاستحقاق «في موعده»: يُصرف خلال 7 أيام من تاريخه */
const ENT_GRACE = 7;

/* حالات الفعاليات: المنفذة والملغاة (تشمل الحالات الموسعة لاحقًا) */
const EV_DONE = new Set(['done', 'closed']), EV_OFF = new Set(['cancelled']);
const evDone = e => EV_DONE.has(e.status), evOff = e => EV_OFF.has(e.status);

/* المستهدفات والأوزان لسنة معيّنة: المحفوظ لها وإلا الافتراضي */
function cfg(y) {
  const c = (S.icKpiCfg && S.icKpiCfg[y]) || {};
  return DEF.map(([k, n, t, w]) => ({ k, n, t: c[k] && c[k].t !== undefined && c[k].t !== '' ? num(c[k].t) : t, w: c[k] && c[k].w !== undefined && c[k].w !== '' ? num(c[k].w) : w }));
}

/* التقييم حسب نسبة تحقيق المستهدف */
function rate(ach) {
  if (ach === null || ach === undefined || !isFinite(ach)) return { k: 'na', l: 'غير متاح', c: 'mut' };
  if (ach >= 100) return { k: 'ok', l: 'محقق للمستهدف', c: 'good' };
  if (ach >= 90) return { k: 'vg', l: 'جيد جدًا', c: 'co' };
  if (ach >= 80) return { k: 'imp', l: 'يحتاج تحسين', c: 'warn' };
  return { k: 'low', l: 'دون المستهدف', c: 'bad' };
}

const clampDate = (a, b) => (a < b ? a : b);
const addDays = (d, n) => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const pct1 = v => v === null ? '—' : (Math.round(v * 10) / 10).toLocaleString('en-US') + '%';

/* بيانات الاستبيانات تأتي من وحدة الاستبيانات (ICS) عند توفرها؛ بدونها «غير متاح» */
const surveys = (y, a, b) => (window.ICS && typeof window.ICS.kpi === 'function' ? window.ICS.kpi(y, a, b) : null) || null;

/* حساب كل المؤشرات لفترة: y السنة، per الفترة ('' = السنة) */
function compute(y, per) {
  const [a, b] = P.perRange(y, per), t = today(), upto = clampDate(b, t);
  const evs = D.ic_events.filter(e => e.date && yOf(e.date) === y && e.date >= a && e.date <= b && !evOff(e));
  const out = {};

  /* 1) رضا الموظفين، 6) الاستجابة: من الاستبيانات المستوردة */
  const sv = surveys(y, a, b);
  out.sat = sv && sv.sat ? { v: sv.sat.v, detail: sv.sat } : { v: null, why: 'لا توجد نتائج استبيانات مستوردة لهذه الفترة.' };
  out.resp = sv && sv.resp ? { v: sv.resp.v, detail: sv.resp } : { v: null, why: 'لا توجد نتائج استبيانات مستوردة لهذه الفترة.' };

  /* 2) المشاركة = الحضور ÷ المستهدفين، للفعاليات المنفذة المسجّل لها العددين */
  const pe = evs.filter(e => evDone(e) && num(e.targetCount) > 0 && e.attendees !== undefined && e.attendees !== '' && e.attendees !== null);
  const tg = pe.reduce((s, e) => s + num(e.targetCount), 0), at = pe.reduce((s, e) => s + num(e.attendees), 0);
  out.part = tg ? { v: at / tg * 100, rows: pe, num: at, den: tg } : { v: null, why: 'ما فيه فعاليات منفذة مسجّل لها عدد المستهدفين والحضور.' };

  /* 3) تنفيذ الخطة = المنفذ من المستحق حتى تاريخ القياس ÷ المخطط حتى التاريخ نفسه */
  const due = evs.filter(e => e.date <= upto), dn = due.filter(evDone);
  out.plan = due.length ? { v: dn.length / due.length * 100, rows: due, num: dn.length, den: due.length, late: due.filter(e => !evDone(e)) } : { v: null, why: 'لا توجد فعاليات مستحقة حتى تاريخ القياس.' };

  /* 4) الالتزام بالميزانية = 100% بدون تجاوز، وينقص بنسبة التجاوز (حد أدنى صفر). على مستوى السنة */
  const ic = I.icYear(y), appr = ic.budgets.filter(x => x.status === 'approved' || x.status === 'closed');
  const A = appr.reduce((s, x) => s + num(x.amount), 0), used = appr.reduce((s, x) => s + ic.byB[x.id].spent + ic.byB[x.id].committed, 0);
  if (A > 0) { const over = Math.max(0, used - A) / A * 100; out.budget = { v: Math.max(0, 100 - over), A, used, over, cons: used / A * 100 }; }
  else out.budget = { v: null, why: `لا توجد ميزانية معتمدة لسنة ${y}.` };

  /* 5) الاستحقاقات في موعدها = المصروفة خلال المهلة ÷ المستحقة حتى تاريخ القياس */
  const en = I.annivs(y).filter(x => I.ENT_K[x.kind] && x.date >= a && x.date <= upto);
  const onT = en.filter(x => I.entReqs(x, y).some(r => !r.date || r.date <= addDays(x.date, ENT_GRACE)));
  out.ent = en.length ? { v: onT.length / en.length * 100, rows: en, num: onT.length, den: en.length, onT: new Set(onT) } : { v: null, why: 'لا توجد استحقاقات مستحقة حتى تاريخ القياس.' };

  /* 7) التوفير = (التكلفة المرجعية − الفعلية) ÷ المرجعية، للفعاليات المنفذة اللي لها مرجع وتكلفة فعلية مسجلة */
  const sr = evs.filter(evDone).map(e => ({ e, ref: num(e.planBudget) || num(e.estCost), act: evActual(e) })).filter(x => x.ref > 0 && x.act > 0);
  const R = sr.reduce((s, x) => s + x.ref, 0), Ac = sr.reduce((s, x) => s + x.act, 0);
  out.save = R ? { v: (R - Ac) / R * 100, rows: sr, ref: R, act: Ac, amt: R - Ac } : { v: null, why: 'ما فيه فعاليات منفذة لها تكلفة مرجعية وتكلفة فعلية مسجلة.' };

  /* التجميع: نسبة التحقيق، والمساهمة بسقف 100% من الوزن، والتغطية */
  const C = cfg(y);
  const list = C.map(c => {
    const o = out[c.k], v = o.v === null || o.v === undefined ? null : o.v;
    const ach = v === null ? null : c.t > 0 ? v / c.t * 100 : (v >= 0 ? 100 : 0);
    const contrib = ach === null ? 0 : Math.min(100, Math.max(0, ach)) / 100 * c.w;
    return { ...c, ...o, v, ach, contrib, r: rate(ach) };
  });
  const wAll = list.reduce((s, x) => s + x.w, 0), wHave = list.filter(x => x.v !== null).reduce((s, x) => s + x.w, 0);
  const score = wHave ? list.reduce((s, x) => s + x.contrib, 0) / wHave * 100 : null;
  const coverage = wAll ? wHave / wAll * 100 : 0;
  /* ما تُعرض نتيجة عامة إذا التغطية أقل من النصف: تكون مضللة */
  const overall = { v: coverage >= 50 ? score : null, raw: score, coverage, wAll, wHave, r: rate(coverage >= 50 ? score : null) };
  return { y, per, a, b, upto, list, by: Object.fromEntries(list.map(x => [x.k, x])), overall };
}
/* التكلفة الفعلية للفعالية: المسدد المربوط بها، وإلا المسجّل يدويًا */
const evActual = e => I.eventCost(e.id).filter(x => x.paid).reduce((s, x) => s + x.amount, 0) || num(e.costSpent);

/* الفترة السابقة للمقارنة: الشهر/الربع/النصف السابق، أو السنة السابقة */
function prevPer(y, per) {
  if (!per) return [y - 1, ''];
  const k = per[0], n = Number(per.slice(1)), max = { M: 12, Q: 4, H: 2 }[k];
  return n > 1 ? [y, k + (k === 'M' ? String(n - 1).padStart(2, '0') : n - 1)] : [y - 1, k + (k === 'M' ? String(max).padStart(2, '0') : max)];
}

/* سهم المقارنة مع الفترة السابقة. good: هل الارتفاع جيد؟ */
function trend(cur, prev, { good = true, unit = '%' } = {}) {
  if (cur === null || prev === null || cur === undefined || prev === undefined || !isFinite(cur) || !isFinite(prev)) return '';
  const d = cur - prev; if (Math.abs(d) < 0.05) return `<span class="ik-tr eq" title="بدون تغيير عن الفترة السابقة">= بدون تغيير</span>`;
  const up = d > 0, ok = good === null ? null : up === good;
  return `<span class="ik-tr ${ok === null ? 'neu' : ok ? 'up' : 'down'}" title="مقارنة بالفترة السابقة"><span aria-hidden="true">${up ? '▲' : '▼'}</span> <span class="num" dir="ltr">${(Math.round(Math.abs(d) * 10) / 10).toLocaleString('en-US')}${unit === '%' ? ' نقطة' : ' ' + unit}</span></span>`;
}

/* حلقة دائرية (SVG) */
function ring(v, { size = 120, stroke = 12, color = 'var(--brand)', track = 'var(--soft)', label = '', sub = '' } = {}) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, p = v === null ? 0 : Math.max(0, Math.min(100, v));
  return `<svg class="ik-ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(label || (v === null ? 'غير متاح' : pct1(v)))}">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${(c * p / 100).toFixed(2)} ${c.toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})" class="ik-arc"/>
    <text x="50%" y="${sub ? '47%' : '53%'}" text-anchor="middle" dominant-baseline="middle" class="ik-rv">${v === null ? '—' : Math.round(v) + '%'}</text>
    ${sub ? `<text x="50%" y="66%" text-anchor="middle" class="ik-rs">${esc(sub)}</text>` : ''}</svg>`;
}
const RC = { ok: 'var(--good)', vg: 'var(--brand)', imp: 'var(--warn)', low: 'var(--bad)', na: 'var(--muted)' };

/* تفاصيل المؤشر: المصدر وطريقة الحساب والسجلات */
const HOW = {
  sat: 'مجموع درجات الرضا ÷ إجمالي الدرجات الممكنة × 100، من نتائج الاستبيانات المستوردة في الفترة.',
  part: 'إجمالي الحضور ÷ إجمالي المستهدفين × 100، للفعاليات المنفذة في الفترة المسجّل لها العددين.',
  plan: 'الفعاليات المنفذة المستحقة حتى تاريخ القياس ÷ الفعاليات المخطط تنفيذها حتى التاريخ نفسه × 100 (الملغاة مستبعدة).',
  budget: '100% إذا ما تجاوز المستخدم (الفعلي + الملتزم به) الميزانية المعتمدة للسنة، وتنقص الدرجة بمقدار نسبة التجاوز بحد أدنى صفر. الميزانية غير المستخدمة ما تُعتبر توفيرًا.',
  ent: `الاستحقاقات المصروفة خلال ${ENT_GRACE} أيام من تاريخها ÷ الاستحقاقات المستحقة حتى تاريخ القياس × 100.`,
  resp: 'عدد الردود الصحيحة ÷ عدد المستهدفين × 100، من الاستبيانات المستوردة في الفترة.',
  save: '(التكلفة المرجعية − التكلفة الفعلية) ÷ التكلفة المرجعية × 100، للفعاليات المنفذة. المرجع: الميزانية المقترحة في الخطة، وإلا التكلفة التقديرية.'
};
const SRC = { sat: 'الاستبيانات', part: 'الفعاليات (المستهدفون والحضور)', plan: 'الفعاليات والتقويم', budget: 'الميزانيات والمصروفات', ent: 'تجربة الموظف والاستحقاقات + المصروفات', resp: 'الاستبيانات', save: 'الفعاليات + المصروفات المربوطة بها' };
const GO = { part: 'ic-events', plan: 'ic-events', budget: 'ic-dashboard', ent: 'ic-employees', save: 'ic-events', sat: '', resp: '' };

function detail(k, K) {
  const x = K.by[k]; if (!x) return;
  let rows = '';
  if (k === 'plan' && x.rows) rows = table([{ h: 'التاريخ', v: e => esc(e.date), nw: 1 }, { h: 'الفعالية', v: e => esc(e.name) }, { h: 'الحالة', v: e => evDone(e) ? '<span class="chip good">منفذة</span>' : '<span class="chip warn">لم تُنفذ</span>' }], x.rows);
  else if (k === 'part' && x.rows) rows = table([{ h: 'الفعالية', v: e => esc(e.name) }, { h: 'المستهدفون', n: 1, v: e => fmt(e.targetCount) }, { h: 'الحضور', n: 1, v: e => fmt(e.attendees) }, { h: 'النسبة', n: 1, v: e => pct1(num(e.attendees) / num(e.targetCount) * 100) }], x.rows);
  else if (k === 'ent' && x.rows) rows = table([{ h: 'التاريخ', v: e => esc(e.date), nw: 1 }, { h: 'الاستحقاق', v: e => esc(I.ENT_K[e.kind]) }, { h: 'الموظف', v: e => esc(e.emp.name) }, { h: 'الحالة', v: e => x.onT.has(e) ? '<span class="chip good">في موعده</span>' : I.entPaid(e, K.y) ? '<span class="chip warn">متأخر</span>' : '<span class="chip bad">لم يُصرف</span>' }], x.rows);
  else if (k === 'save' && x.rows) rows = table([{ h: 'الفعالية', v: r => esc(r.e.name) }, { h: 'المرجعية', n: 1, v: r => fmt(r.ref) }, { h: 'الفعلية', n: 1, v: r => fmt(r.act) }, { h: 'التوفير', n: 1, v: r => `<span dir="ltr">${fmt(r.ref - r.act)}</span>` }], x.rows, { total: ['الإجمالي', fmt(x.ref), fmt(x.act), fmt(x.amt)] });
  else if (k === 'budget' && x.A) rows = `<dl class="kv"><dt>المعتمد</dt><dd class="num">${fmt(x.A)} ريال</dd><dt>المستخدم (فعلي + ملتزم)</dt><dd class="num">${fmt(x.used)} ريال</dd><dt>الاستهلاك</dt><dd class="num">${pct1(x.cons)}</dd><dt>التجاوز</dt><dd class="num">${pct1(x.over)}</dd></dl>`;
  else if (x.detail && x.detail.html) rows = x.detail.html;
  const go = GO[k] ? `<a class="btn" href="#${GO[k]}">${'فتح القسم المرتبط ‹'}</a>` : '';
  openModal(x.n, `<div class="ik-det">
      <div class="ik-det-top">${ring(x.v === null ? null : Math.min(100, x.ach), { size: 104, stroke: 10, color: RC[x.r.k] })}
        <dl class="kv"><dt>الفعلي</dt><dd class="num"><b>${pct1(x.v)}</b></dd><dt>المستهدف</dt><dd class="num">${pct1(x.t)}</dd><dt>نسبة التحقيق</dt><dd class="num">${pct1(x.ach)}</dd>
        <dt>الفجوة</dt><dd class="num" dir="ltr">${x.v === null ? '—' : (Math.round((x.v - x.t) * 10) / 10).toLocaleString('en-US') + '%'}</dd><dt>الوزن والمساهمة</dt><dd class="num">${x.w}% · ${(Math.round(x.contrib * 10) / 10).toLocaleString('en-US')}</dd>
        <dt>التقييم</dt><dd><span class="chip ${x.r.c}">${x.r.l}</span></dd></dl></div>
      <h4>طريقة الحساب</h4><p>${esc(HOW[k])}</p><h4>مصدر البيانات</h4><p>${esc(SRC[k])} · الفترة ${esc(P.perLabel(K.y, K.per))}${K.upto < K.b ? ` · حتى ${esc(K.upto)}` : ''}</p>
      ${x.v === null ? `<div class="banner info">${esc(x.why || 'غير متاح')}</div>` : ''}${rows ? `<h4>السجلات المحتسبة</h4>${rows}` : ''}</div>`, go);
}

/* تحميل إعداد المستهدفات من hrConfig/icKpi (مرة واحدة) */
function load() {
  if (S._icKpiSub || !S.db) return;
  S._icKpiSub = true;
  try { S.unsub && S.unsub.push(S.db.doc('hrConfig/icKpi').onSnapshot(s => { S.icKpiCfg = s.exists ? (s.data().years || {}) : {}; X.schedule && X.schedule(); }, () => {})); } catch (e) {}
}

window.ICK = { DEF, NAME, cfg, rate, compute, prevPer, trend, ring, RC, detail, HOW, SRC, evDone, evOff, evActual, pct1, load, ENT_GRACE };
})();
