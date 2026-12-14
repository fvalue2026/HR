/* مؤشرات أداء التواصل الداخلي: محرك الحساب المشترك (لوحة القيادة وصفحة المؤشرات والتقارير).
   كل مؤشر يُحسب من بيانات النظام الفعلية فقط؛ البيانات المفقودة «غير متاح» وما تُحسب صفرًا.
   المستهدفات والأوزان لكل سنة في hrConfig/icKpi (قابلة للتعديل من صفحة المؤشرات). */
(function () {
'use strict';
const X = window.HRX, I = X && X.ic, P = window.ICP;
if (!X || !I || !P) return;
const { S, D, esc, num, fmt, today, yOf, openModal, table } = X;

/* المؤشرات السبعة بالترتيب المعتمد: [المفتاح، الاسم، المستهدف الافتراضي، الوزن الافتراضي، الوحدة] */
const DEF_ALL = [
  ['sat', 'رضا الموظفين عن التواصل الداخلي', 90, 25],
  ['part', 'المشاركة بالفعاليات', 85, 15],
  ['plan', 'تنفيذ الخطة السنوية', 95, 20],
  ['budget', 'الالتزام بالميزانية', 100, 15],
  ['ent', 'تنفيذ الاستحقاقات في موعدها', 100, 10],
  ['resp', 'الاستجابة للاستبيانات', 80, 5],
  ['save', 'الالتزام بتكلفة الفعاليات', 10, 10]
];
/* بعد تبسيط التواصل الداخلي: المعتمد أربعة مؤشرات فقط. المناسبات تذكير وما تدخل في المؤشرات (تنفيذ الخطة والمشاركة والتكلفة تبقى محسوبة للاطلاع فقط).
   الأوزان المحفوظة سابقًا ما تتغير، والنتيجة تتوزع نسبيًا على الأربعة */
const ACTIVE = new Set(['budget', 'ent', 'sat', 'resp']);
const DEF = DEF_ALL.filter(d => ACTIVE.has(d[0]));
const NAME = Object.fromEntries(DEF_ALL.map(d => [d[0], d[1]]));
/* مهلة اعتبار الاستحقاق «في موعده»: يُصرف خلال 7 أيام من تاريخه */
const ENT_GRACE = 7;
/* الفعالية اللي تكلفتها الفعلية أكثر من ضعف مرجعها: غالبًا مرجع ناقص أو مصروف مربوط غلط، فتطلع «تحتاج مراجعة» وما تنحسب لين تتصحح */
const SAVE_MAX = 2;
/* حالة موثوقية التقييم العام حسب اكتمال البيانات (نسبة الأوزان المتوفرة) */
const covLevel = c => c >= 100 ? { k: 'full', l: 'تقييم مكتمل', c: 'good' } : c >= 80 ? { k: 'part', l: 'تقييم جزئي', c: 'co' } : c >= 60 ? { k: 'pre', l: 'تقييم مبدئي', c: 'warn' } : { k: 'low', l: 'بيانات غير كافية', c: 'bad' };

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
  const onT = en.filter(x => (I.entPaidReqs || I.entReqs)(x, y).some(r => !r.date || r.date <= addDays(x.date, ENT_GRACE)));
  out.ent = en.length ? { v: onT.length / en.length * 100, rows: en, num: onT.length, den: en.length, onT: new Set(onT) } : { v: null, why: 'لا توجد استحقاقات مستحقة حتى تاريخ القياس.' };

  /* 7) الالتزام بتكلفة الفعاليات (المتبقي من المخطط) = (المرجعية − الفعلية) ÷ المرجعية، للفعاليات المنفذة اللي لها مرجع قابل للمقارنة وتكلفة فعلية.
     مستقل عن «وفورات التفاوض» في المشتريات. الفعالية بتكلفة أكثر من ضعف مرجعها تطلع للمراجعة وما تنحسب، والتجاوز الحقيقي الأقل من ذلك يبقى ظاهر */
  const cand = evs.filter(evDone).map(e => ({ e, ref: num(e.planBudget) || num(e.estCost), refK: num(e.planBudget) ? 'الميزانية المخططة' : 'التكلفة التقديرية', act: evActual(e) })).filter(x => x.ref > 0 && x.act > 0);
  const sr = cand.filter(x => x.act <= x.ref * SAVE_MAX), rev = cand.filter(x => x.act > x.ref * SAVE_MAX);
  const R = sr.reduce((s, x) => s + x.ref, 0), Ac = sr.reduce((s, x) => s + x.act, 0);
  const revWhy = rev.length ? ` ${rev.length} فعالية تكلفتها أكثر من ضعف مرجعها، وتحتاج مراجعة المرجع أو المصروفات المربوطة قبل احتسابها.` : '';
  out.save = R ? { v: (R - Ac) / R * 100, rows: sr, rev, ref: R, act: Ac, amt: R - Ac, note: revWhy.trim() } : { v: null, rev, why: ('ما فيه فعاليات منفذة لها تكلفة مرجعية وتكلفة فعلية قابلة للمقارنة.' + revWhy).trim() };

  /* التجميع: نسبة التحقيق، والمساهمة بسقف 100% من الوزن، والتغطية */
  const C = cfg(y);
  const list = C.map(c => {
    const o = out[c.k], v = o.v === null || o.v === undefined ? null : o.v;
    /* نسبة التحقيق ما تنزل تحت صفر (السالب الكبير ما له معنى ويضلل)، والقيمة الفعلية تبقى ظاهرة كما هي */
    const ach = v === null ? null : c.t > 0 ? Math.max(0, v / c.t * 100) : (v >= 0 ? 100 : 0);
    const contrib = ach === null ? 0 : Math.min(100, Math.max(0, ach)) / 100 * c.w;
    return { ...c, ...o, v, ach, contrib, r: rate(ach) };
  });
  const wAll = list.reduce((s, x) => s + x.w, 0), wHave = list.filter(x => x.v !== null).reduce((s, x) => s + x.w, 0);
  const score = wHave ? list.reduce((s, x) => s + x.contrib, 0) / wHave * 100 : null;
  const coverage = wAll ? wHave / wAll * 100 : 0;
  /* ما تُعرض نتيجة عامة إذا التغطية أقل من النصف: تكون مضللة */
  /* النتيجة على المؤشرات المتوفرة (الأوزان المفقودة تتوزع عليها)، ومعها نسبة اكتمال البيانات وحالة الموثوقية. أقل من 60% ما تُعرض كنتيجة عامة */
  const overall = { v: coverage >= 60 ? score : null, raw: score, coverage, wAll, wHave, lvl: covLevel(coverage), r: rate(coverage >= 60 ? score : null) };
  const extra = Object.fromEntries(Object.entries(out).filter(([k]) => !ACTIVE.has(k)).map(([k, o]) => [k, { k, n: NAME[k], ...o, v: o.v === undefined ? null : o.v, ach: null, r: rate(null), off: true }]));
  return { y, per, a, b, upto, list, by: { ...extra, ...Object.fromEntries(list.map(x => [x.k, x])) }, overall };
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
    <text x="50%" y="${sub ? '47%' : '53%'}" text-anchor="middle" dominant-baseline="middle" class="ik-rv" style="font-size:${Math.round(size * .19)}px">${v === null ? '—' : Math.round(v) + '%'}</text>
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
  save: 'المتبقي من المخطط: (التكلفة المرجعية − التكلفة الفعلية) ÷ التكلفة المرجعية × 100، للفعاليات المنفذة. مستقل عن وفورات التفاوض في المشتريات. الفعالية اللي تكلفتها أكثر من ضعف مرجعها تطلع «تحتاج مراجعة» وما تنحسب. المرجع: الميزانية المقترحة في الخطة، وإلا التكلفة التقديرية.'
};
const SRC = { sat: 'الاستبيانات', part: 'الفعاليات (المستهدفون والحضور)', plan: 'الفعاليات والتقويم', budget: 'الميزانيات والمصروفات', ent: 'تجربة الموظف والاستحقاقات + المصروفات', resp: 'الاستبيانات', save: 'الفعاليات + المصروفات المربوطة بها' };
const GO = { part: 'ic-events', plan: 'ic-events', budget: 'ic-dashboard', ent: 'ic-employees', save: 'ic-events', sat: '', resp: '' };

function detail(k, K) {
  const x = K.by[k]; if (!x) return;
  let rows = '';
  if (k === 'plan' && x.rows) rows = table([{ h: 'التاريخ', v: e => esc(e.date), nw: 1 }, { h: 'الفعالية', v: e => esc(e.name) }, { h: 'الحالة', v: e => evDone(e) ? '<span class="chip good">منفذة</span>' : '<span class="chip warn">لم تُنفذ</span>' }], x.rows);
  else if (k === 'part' && x.rows) rows = table([{ h: 'الفعالية', v: e => esc(e.name) }, { h: 'المستهدفون', n: 1, v: e => fmt(e.targetCount) }, { h: 'الحضور', n: 1, v: e => fmt(e.attendees) }, { h: 'النسبة', n: 1, v: e => pct1(num(e.attendees) / num(e.targetCount) * 100) }], x.rows);
  else if (k === 'ent' && x.rows) rows = table([{ h: 'التاريخ', v: e => esc(e.date), nw: 1 }, { h: 'الاستحقاق', v: e => esc(I.ENT_K[e.kind]) }, { h: 'الموظف', v: e => esc(e.emp.name) }, { h: 'الحالة', v: e => x.onT.has(e) ? '<span class="chip good">في موعده</span>' : I.entPaid(e, K.y) ? '<span class="chip warn">متأخر</span>' : '<span class="chip bad">لم يُصرف</span>' }], x.rows);
  else if (k === 'save' && (x.rows || (x.rev && x.rev.length))) {
    const cols = [{ h: 'الفعالية', v: r => esc(r.e.name) }, { h: 'المرجع', v: r => `<span class="hint">${esc(r.refK)}</span>` }, { h: 'المرجعية', n: 1, v: r => fmt(r.ref) }, { h: 'الفعلية', n: 1, v: r => fmt(r.act) }, { h: 'الفرق', n: 1, v: r => `<span dir="ltr" style="color:${r.ref - r.act < 0 ? 'var(--bad)' : 'inherit'}">${fmt(r.ref - r.act)}</span>` }];
    rows = (x.rows ? table(cols, x.rows, { total: ['الإجمالي', '', fmt(x.ref), fmt(x.act), fmt(x.amt)] }) : '') +
      (x.rev && x.rev.length ? `<h4 style="margin:16px 0 6px;color:var(--bad)">تحتاج مراجعة (ما تنحسب)</h4><p class="hint">تكلفتها الفعلية أكثر من ضعف مرجعها. راجعي «الميزانية المخططة» للفعالية، أو المصروفات المربوطة فيها من ملف الفعالية.</p>` +
        table([...cols, { h: 'كم ضعف', n: 1, v: r => `<b class="num">${(r.act / r.ref).toFixed(1)}×</b>` }], x.rev) : '');
  }
  else if (k === 'budget' && x.A) rows = `<dl class="kv"><dt>المعتمد</dt><dd class="num">${fmt(x.A)} ريال</dd><dt>المستخدم (فعلي + ملتزم)</dt><dd class="num">${fmt(x.used)} ريال</dd><dt>الاستهلاك</dt><dd class="num">${pct1(x.cons)}</dd><dt>التجاوز</dt><dd class="num">${pct1(x.over)}</dd></dl>`;
  else if (x.detail && x.detail.html) rows = x.detail.html;
  const go = GO[k] ? `<a class="btn" href="#${GO[k]}">${'فتح القسم المرتبط ‹'}</a>` : '';
  openModal(x.n, `<div class="ik-det">
      <div class="ik-det-top">${ring(x.v === null ? null : Math.min(100, x.ach), { size: 104, stroke: 10, color: RC[x.r.k] })}
        <dl class="kv"><dt>الفعلي</dt><dd class="num"><b>${pct1(x.v)}</b></dd><dt>المستهدف</dt><dd class="num">${pct1(x.t)}</dd><dt>نسبة التحقيق</dt><dd class="num">${pct1(x.ach)}</dd>
        <dt>الفجوة</dt><dd class="num" dir="ltr">${x.v === null ? '—' : (Math.round((x.v - x.t) * 10) / 10).toLocaleString('en-US') + '%'}</dd><dt>الوزن والمساهمة</dt><dd class="num">${x.w}% · ${(Math.round(x.contrib * 10) / 10).toLocaleString('en-US')}</dd>
        <dt>التقييم</dt><dd><span class="chip ${x.r.c}">${x.r.l}</span></dd></dl></div>
      <h4>طريقة الحساب</h4><p>${esc(HOW[k])}</p><h4>مصدر البيانات</h4><p>${esc(SRC[k])} · الفترة ${esc(P.perLabel(K.y, K.per))}${K.upto < K.b ? ` · حتى ${esc(K.upto)}` : ''}</p>
      ${x.v === null ? `<div class="banner info">${esc(x.why || 'غير متاح')}</div>` : x.note ? `<div class="banner warn">${esc(x.note)}</div>` : ''}${rows ? `<h4>السجلات المحتسبة</h4>${rows}` : ''}</div>`, go);
}

/* تحميل إعداد المستهدفات من hrConfig/icKpi (مرة واحدة) */
function load() {
  if (S._icKpiSub || !S.db) return;
  S._icKpiSub = true;
  try { S.unsub && S.unsub.push(S.db.doc('hrConfig/icKpi').onSnapshot(s => { S.icKpiCfg = s.exists ? (s.data().years || {}) : {}; X.schedule && X.schedule(); }, () => {})); } catch (e) {}
}

/* ===================== صفحة مؤشرات الأداء KPI ===================== */
const { PAGES, $, $$, head, ico, onAct, toast, can, render } = X;
/* إضافة الصفحة للقائمة بعد الاستبيانات */
(() => { const g = (I.NAV || []).find(n => n.g === 'ic'); if (!g || g.items.some(i => i.k === 'ic-kpi')) return;
  const at = g.items.findIndex(i => i.k === 'ic-spend'); g.items.splice(at < 0 ? 4 : at, 0, { k: 'ic-kpi', l: 'مؤشرات الأداء KPI', i: 'target', d: 'المستهدف والفعلي والاتجاه' }); })();

/* أسباب الانخفاض من البيانات + إجراءات تصحيحية مقترحة */
function why(x, Kc) {
  const y = Kc.y, out = [];
  if (x.v === null) return { r: [x.why || 'لا توجد بيانات.'], a: x.k === 'sat' || x.k === 'resp' ? ['استوردي نتائج الاستبيان من Excel في صفحة الاستبيانات.'] : x.k === 'part' ? ['سجّلي عدد المستهدفين والحضور في ملف كل فعالية منفذة.'] : x.k === 'save' ? ['سجّلي الميزانية المقترحة للفعالية واربطي مصروفاتها بها.'] : [] };
  if (x.ach !== null && x.ach >= 100) return { r: ['المؤشر محقق للمستهدف.'], a: ['حافظي على نفس الآلية، ووثّقي الممارسات الناجحة في الدروس المستفادة.'] };
  const a = [];
  if (x.k === 'plan') { const l = x.late || []; out.push(`${l.length} فعالية مر تاريخها ولم تُسجّل منفذة${l.length ? ': ' + l.slice(0, 4).map(e => e.name).join('، ') : ''}.`); a.push('حدّثي حالة الفعاليات المنفذة، أو أعيدي جدولة المؤجلة بتاريخ جديد.'); }
  if (x.k === 'ent') { const miss = (x.rows || []).filter(e => !x.onT.has(e)); out.push(`${miss.length} استحقاق ما صُرف في موعده${miss.length ? ' (' + miss.slice(0, 4).map(e => e.emp.name).join('، ') + ')' : ''}.`); a.push('فعّلي تنبيه الاستحقاقات قبل موعدها، واربطي حركة الصرف بالموظف والبند.'); }
  if (x.k === 'budget') { const ic = I.icYear(y), over = ic.lines.filter(l => num(l.amount) && ic.byL[l.id].spent + ic.byL[l.id].committed > num(l.amount)); out.push(`تجاوز إجمالي بنسبة ${pct1(x.over)}.`); if (over.length) out.push('بنود متجاوزة: ' + over.map(l => I.lineName(l.id)).slice(0, 5).join('، ') + '.'); a.push('راجعي الالتزامات غير المسددة، وانقلي من بنود فيها وفر بعد الاعتماد.'); }
  if (x.k === 'part') { const low = (x.rows || []).filter(e => num(e.attendees) / num(e.targetCount) < .7); if (low.length) out.push('فعاليات بمشاركة أقل من 70%: ' + low.slice(0, 4).map(e => e.name).join('، ') + '.'); a.push('اختاري أوقاتًا مناسبة، وذكّري المدعوين قبل الفعالية بيومين.'); }
  if (x.k === 'save') { const ov = (x.rows || []).filter(r => r.act > r.ref); if (ov.length) out.push('فعاليات تجاوزت تكلفتها المرجعية: ' + ov.slice(0, 4).map(r => r.e.name).join('، ') + '.'); a.push('اطلبي أكثر من عرض سعر، وثبّتي النطاق قبل الاعتماد.'); }
  if (x.k === 'sat') a.push('راجعي أسئلة أقل رضا في الاستبيان، وضعي خطة تحسين لها.');
  if (x.k === 'resp') a.push('أرسلي تذكيرًا قبل إغلاق الاستبيان، واختصري عدد الأسئلة.');
  return { r: out.length ? out : ['أقل من المستهدف حسب البيانات المسجّلة.'], a };
}

/* قيم المؤشرات لكل شهر أو ربع حتى الآن (للاتجاه والمقارنة) */
function series(y, mode) {
  const t = today(), keys = mode === 'q' ? ['Q1', 'Q2', 'Q3', 'Q4'] : Array.from({ length: 12 }, (_, i) => 'M' + String(i + 1).padStart(2, '0'));
  return keys.filter(k => P.perRange(y, k)[0] <= t).map(k => ({ k, l: (P.PER.find(p => p[0] === k) || [, k])[1], K: compute(y, k) }));
}
function trendSvg(ser) {
  /* نقطة الفترة تظهر فقط إذا تغطية بياناتها 50% فأكثر (نفس قاعدة النتيجة العامة) */
  const pts = ser.map(s => s.K.overall.v).map(v => v === null ? null : Math.min(100, v));
  if (!pts.some(v => v !== null)) return '<div class="empty">ما فيه فترة تغطية بياناتها 50% فأكثر لرسم الاتجاه. أكملي بيانات المؤشرات الناقصة.</div>';
  const W = 640, H = 210, pl = 36, pr = 14, pt = 14, pb = 32, n = ser.length;
  const xx = i => n === 1 ? W / 2 : W - pr - (W - pl - pr) * i / (n - 1), yy = v => pt + (H - pt - pb) * (1 - v / 100);
  let g = [0, 25, 50, 75, 100].map(v => `<line x1="${pl}" x2="${W - pr}" y1="${yy(v)}" y2="${yy(v)}" stroke="var(--line)"/><text x="${pl - 6}" y="${yy(v) + 4}" text-anchor="end" class="ik-ax">${v}%</text>`).join('');
  let d = '', pen = false; pts.forEach((v, i) => { if (v === null) { pen = false; return; } d += `${pen ? 'L' : 'M'}${xx(i)},${yy(v)} `; pen = true; });
  g += `<path d="${d}" fill="none" stroke="#442182" stroke-width="2.6" stroke-linejoin="round"/>`;
  g += ser.map((s, i) => (pts[i] === null ? '' : `<circle cx="${xx(i)}" cy="${yy(pts[i])}" r="4" fill="#442182"><title>${esc(s.l)}: ${pct1(s.K.overall.v)} · تغطية ${Math.round(s.K.overall.coverage)}%</title></circle>`) + `<text x="${xx(i)}" y="${H - 10}" text-anchor="middle" class="ik-ax">${esc(n > 6 ? s.l.slice(0, 3) : s.l)}</text>`).join('');
  return `<svg class="ik-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="تطور الأداء العام" style="direction:ltr">${g}</svg><p class="hint">تظهر الفترات اللي تغطية بياناتها 50% فأكثر؛ مرري على النقطة لمعرفة التغطية.</p>`;
}

PAGES['ic-kpi'] = {
  html() {
    load();
    const y = S.year, per = P.getPer(), Kc = compute(y, per), [py, pp] = prevPer(y, per), Kp = compute(py, pp), o = Kc.overall;
    const mode = S.icKpiMode || 'q', ser = series(y, mode);
    const have = Kc.list.filter(x => x.v !== null), best = have.slice().sort((a, b) => b.ach - a.ach)[0], worst = have.slice().sort((a, b) => a.ach - b.ach)[0];
    const wSum = Kc.list.reduce((s, x) => s + x.w, 0);
    const card = x => { const p = Kp.by[x.k], w = why(x, Kc);
      return `<article class="kp-card r-${x.r.k}"><button type="button" class="kp-hd" data-act="det" data-id="${x.k}">
          ${ring(x.v === null ? null : Math.min(100, x.ach), { size: 84, stroke: 9, color: RC[x.r.k] })}
          <span class="kp-t"><b>${esc(x.n)}</b><span class="chip ${x.r.c}">${x.r.l}</span></span></button>
        <dl class="kp-kv"><div><dt>الفعلي</dt><dd class="num">${pct1(x.v)}</dd></div><div><dt>المستهدف</dt><dd class="num">${pct1(x.t)}</dd></div><div><dt>التحقيق</dt><dd class="num">${pct1(x.ach)}</dd></div>
          <div><dt>الفجوة</dt><dd class="num" dir="ltr">${x.v === null ? '—' : (Math.round((x.v - x.t) * 10) / 10).toLocaleString('en-US') + '%'}</dd></div><div><dt>السابق</dt><dd class="num">${pct1(p.v)}</dd></div><div><dt>الوزن</dt><dd class="num">${x.w}%</dd></div></dl>
        <div class="kp-tr">${trend(x.v, p.v) || '<span class="hint">لا توجد مقارنة</span>'}</div>
        ${x.r.k !== 'ok' ? `<details class="kp-why"><summary>${x.v === null ? 'كيف يتوفر؟' : 'أسباب وإجراءات مقترحة'}</summary><ul>${w.r.map(t => `<li>${esc(t)}</li>`).join('')}</ul>${w.a.length ? `<b>المقترح:</b><ul>${w.a.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</details>` : ''}</article>`; };
    const cmp = `<div class="tw kp-cmp"><table><thead><tr><th>المؤشر</th>${ser.map(s => `<th class="n">${esc(s.l)}</th>`).join('')}</tr></thead><tbody>
        ${Kc.list.map(x => `<tr><td>${esc(x.n)}</td>${ser.map(s => { const z = s.K.by[x.k]; return `<td class="n"><span class="kp-dot r-${z.r.k}"></span>${pct1(z.v)}</td>`; }).join('')}</tr>`).join('')}
        <tr class="tot"><td>الأداء العام (التغطية)</td>${ser.map(s => `<td class="n">${pct1(s.K.overall.v)} <small class="hint">(${Math.round(s.K.overall.coverage)}%)</small></td>`).join('')}</tr></tbody></table></div>`;
    return head(`مؤشرات أداء التواصل الداخلي ${y}`, `${esc(P.perLabel(y, per))} · مقارنة بـ${esc(P.perLabel(py, pp))} · المستهدفات والأوزان خاصة بسنة ${y}`,
        `${P.perSel(per, 'f_kpi_per')}${can('ic') ? `<button class="btn" data-act="cfg">${ico('gear')}المستهدفات والأوزان</button>` : ''}<button class="btn" data-act="xl">${ico('download')}Excel</button><button class="btn" data-act="pdf">${P.ic2('printer')}PDF</button>`) +
      `<section class="kp-top">
        <div class="kp-main">${ring(o.v, { size: 170, stroke: 16, color: RC[o.r.k], sub: o.r.l })}
          <div><span class="ik-hero-k" style="background:var(--soft);color:var(--brand)">مؤشر الأداء العام للتواصل الداخلي</span>
          <h3>${o.v === null ? 'البيانات غير كافية لنتيجة عامة' : pct1(o.v)}</h3>
          <p class="hint">${o.lvl.l} · اكتمال البيانات <b class="num">${Math.round(o.coverage)}%</b> من الأوزان${o.raw !== null && o.v === null ? ` · النتيجة على المتوفر ${pct1(o.raw)}` : ''}${wSum !== 100 ? ` · <span style="color:var(--bad)">مجموع الأوزان ${wSum}%</span>` : ''}</p>
          <p>${trend(o.v, Kp.overall.v)}</p><button type="button" class="btn sm" data-act="all">طريقة الحساب ‹</button></div></div>
        <div class="kp-bw">
          <div class="kp-b good"><span>أفضل مؤشر</span><b>${best ? esc(best.n) : '—'}</b><small>${best ? `تحقيق <span class="num">${pct1(best.ach)}</span>` : 'لا توجد بيانات'}</small></div>
          <div class="kp-b bad"><span>أقل مؤشر</span><b>${worst && worst !== best ? esc(worst.n) : '—'}</b><small>${worst && worst !== best ? `تحقيق <span class="num">${pct1(worst.ach)}</span>` : 'لا توجد بيانات كافية'}</small></div>
          <div class="kp-b"><span>مؤشرات بدون بيانات</span><b><span class="num">${Kc.list.length - have.length}</span> من <span class="num">${Kc.list.length}</span></b><small>${Kc.list.filter(x => x.v === null).map(x => esc(x.n)).join('، ') || 'كل المؤشرات متوفرة'}</small></div>
        </div></section>
      <div class="kp-grid">${Kc.list.map(card).join('')}</div>
      <div class="ik-charts" style="grid-template-columns:1fr">
        <section class="card ik-c"><div class="card-h"><h3>تطور الأداء العام ${y}</h3><div class="seg" role="tablist">${[['q', 'ربع سنوي'], ['m', 'شهري']].map(([k, l]) => `<button type="button" role="tab" aria-selected="${k === mode}" class="${k === mode ? 'on' : ''}" data-act="mode" data-id="${k}">${l}</button>`).join('')}</div></div><div class="pad">${trendSvg(ser)}</div></section>
        <section class="card ik-c"><div class="card-h"><h3>المقارنة ${mode === 'q' ? 'الربع سنوية' : 'الشهرية'}</h3></div>${ser.length ? cmp : '<div class="empty">لا توجد فترات منقضية بعد.</div>'}</section>
      </div>
      <p class="hint">التقييم حسب نسبة تحقيق المستهدف: 100% فأكثر محقق · 90–99% جيد جدًا · 80–89% يحتاج تحسين · أقل من 80% دون المستهدف · بدون بيانات غير متاح.</p>`;
  },
  mount(root) {
    const y = S.year;
    const ps = $('[data-per]', root); if (ps) ps.addEventListener('change', () => { P.setPer(ps.value); render(); });
    onAct(root, {
      det: k => detail(k, compute(y, P.getPer())),
      all: () => { const Kc = compute(y, P.getPer()); if (window.ICK.allDlg) window.ICK.allDlg(Kc); },
      mode: k => { S.icKpiMode = k; render(); },
      cfg: () => cfgDlg(y),
      xl: () => { const per = P.getPer(), Kc = compute(y, per);
        I.exportXlsx(`مؤشرات-التواصل-${y}.xlsx`, [['المؤشرات', Kc.list.map(x => ({ 'المؤشر': x.n, 'الفعلي %': x.v === null ? '' : +x.v.toFixed(1), 'المستهدف %': x.t, 'التحقيق %': x.ach === null ? '' : +x.ach.toFixed(1), 'الوزن %': x.w, 'المساهمة': +x.contrib.toFixed(2), 'التقييم': x.r.l, 'طريقة الحساب': HOW[x.k] }))
          .concat([{ 'المؤشر': 'الأداء العام', 'الفعلي %': Kc.overall.v === null ? '' : +Kc.overall.v.toFixed(1), 'التقييم': Kc.overall.r.l, 'طريقة الحساب': `تغطية البيانات ${Math.round(Kc.overall.coverage)}%` }])],
          ['الاتجاه الربع سنوي', series(y, 'q').map(s => ({ 'الفترة': s.l, ...Object.fromEntries(s.K.list.map(x => [x.n, x.v === null ? '' : +x.v.toFixed(1)])), 'الأداء العام': s.K.overall.v === null ? '' : +s.K.overall.v.toFixed(1), 'التغطية %': Math.round(s.K.overall.coverage) }))]]); },
      pdf: () => { const per = P.getPer(), Kc = compute(y, per), o = Kc.overall;
        P.printDoc({ title: `مؤشرات أداء التواصل الداخلي ${y}`, sub: P.perLabel(y, per), body: `<div class="kgrid"><div class="k"><span>الأداء العام</span><b>${pct1(o.v)}</b></div><div class="k"><span>التقييم</span><b>${esc(o.r.l)}</b></div><div class="k"><span>تغطية البيانات</span><b>${Math.round(o.coverage)}%</b></div><div class="k"><span>المؤشرات المتوفرة</span><b>${Kc.list.filter(x => x.v !== null).length} من 7</b></div></div>
          <table><thead><tr><th>المؤشر</th><th>الفعلي</th><th>المستهدف</th><th>التحقيق</th><th>الوزن</th><th>التقييم</th><th>طريقة الحساب</th></tr></thead><tbody>${Kc.list.map(x => `<tr><td>${esc(x.n)}</td><td class="n">${pct1(x.v)}</td><td class="n">${pct1(x.t)}</td><td class="n">${pct1(x.ach)}</td><td class="n">${x.w}%</td><td>${esc(x.r.l)}</td><td>${esc(HOW[x.k])}</td></tr>`).join('')}</tbody></table>
          <h3>ملاحظات وإجراءات مقترحة</h3><ul>${Kc.list.filter(x => x.r.k !== 'ok').map(x => { const w = why(x, Kc); return `<li><b>${esc(x.n)}:</b> ${esc(w.r.join(' '))} ${w.a.length ? '— ' + esc(w.a.join(' ')) : ''}</li>`; }).join('')}</ul>`, landscape: true }); }
    });
  }
};

/* تعديل المستهدفات والأوزان لسنة معيّنة (تُحفظ في hrConfig/icKpi) */
function cfgDlg(y) {
  if (!can('ic')) { toast('صلاحيتك عرض فقط.', 'bad'); return; }
  const C = cfg(y);
  openModal(`المستهدفات والأوزان — ${y}`, `<p class="hint">لكل سنة مستهدفاتها وأوزانها المستقلة. الأوزان تتوزع نسبيًا على المؤشرات.</p>
    <div class="tw"><table><thead><tr><th>المؤشر</th><th>المستهدف %</th><th>الوزن %</th></tr></thead><tbody>${C.map(c => `<tr><td>${esc(c.n)}</td><td><input class="inp num" type="number" min="0" max="1000" step="0.5" id="kt_${c.k}" value="${c.t}" aria-label="مستهدف ${esc(c.n)}"></td><td><input class="inp num" type="number" min="0" max="100" step="1" id="kw_${c.k}" value="${c.w}" aria-label="وزن ${esc(c.n)}"></td></tr>`).join('')}
    <tr class="tot"><td>مجموع الأوزان</td><td></td><td class="num" id="kwS"></td></tr></tbody></table></div>`,
    `<button class="btn" type="button" id="kD">الافتراضي</button><button class="btn pri" type="button" id="kS">حفظ</button>`, m => {
      const upd = () => { const s = DEF.reduce((a, d) => a + num($('#kw_' + d[0], m).value), 0); const e = $('#kwS', m); e.textContent = s + '%'; e.style.color = s > 0 ? 'var(--good)' : 'var(--bad)'; $('#kS', m).disabled = !(s > 0); };
      $$('input', m).forEach(i => i.addEventListener('input', upd)); upd();
      $('#kD', m).onclick = () => { DEF.forEach(([k, , t, w]) => { $('#kt_' + k, m).value = t; $('#kw_' + k, m).value = w; }); upd(); };
      $('#kS', m).onclick = async () => {
        const v = Object.fromEntries(DEF.map(([k]) => [k, { t: num($('#kt_' + k, m).value), w: num($('#kw_' + k, m).value) }]));
        try { await S.db.doc('hrConfig/icKpi').set(JSON.parse(JSON.stringify({ years: { ...(S.icKpiCfg || {}), [y]: { ...((S.icKpiCfg || {})[y] || {}), ...v } } }))); S.icKpiCfg = { ...(S.icKpiCfg || {}), [y]: { ...((S.icKpiCfg || {})[y] || {}), ...v } };
          I.audit('ic', 'مؤشرات الأداء', 'تعديل', `المستهدفات والأوزان ${y}`); toast('حُفظت المستهدفات'); X.closeModal(); render(); }
        catch (e) { toast('تعذّر الحفظ. تأكدي من الصلاحية والاتصال.', 'bad'); }
      };
    });
}

window.ICK = { SAVE_MAX, covLevel, DEF, DEF_ALL, ACTIVE, NAME, cfg, rate, compute, prevPer, trend, ring, RC, detail, HOW, SRC, evDone, evOff, evActual, pct1, load, ENT_GRACE, why, series };
})();
