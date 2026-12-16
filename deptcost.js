/* =====================================================================
   مركز الموارد البشرية — التقارير ‹تكاليف الإدارات›
   يعرض تقرير «Department Cost Report» (ملف Excel) بنفس تفاصيله: تكلفة كل إدارة حسب 7 تصنيفات و19 بند،
   في ثلاث جداول: (أ) المرتبطة بالموظفين، (ب) المصروفات العامة، (ج) الإجمالي، مع دليل التصنيفات.
   البيانات: config/deptCost (Firebase فقط، ما تنحفظ في المستودع لأنها فيها رواتب). الرفع للمالك.
   ===================================================================== */
(function () {
'use strict';
const X = window.HRX;
if (!X) return;
const { S, PAGES, $, $$, esc, head, ico, openModal, closeModal, toast, onAct } = X;

/* تعريب الأسماء (والإنجليزي يبقى تحت كمرجع للملف) */
const AR = {
  'Executive Management': 'الإدارة التنفيذية', 'Investment Banking': 'المصرفية الاستثمارية', 'Assets': 'إدارة الأصول',
  'Operations & IT': 'العمليات وتقنية المعلومات', 'HR & Administration': 'الموارد البشرية والإدارية', 'Business Development & CRM': 'تطوير الأعمال وعلاقات العملاء',
  'Compliance & AML': 'الالتزام ومكافحة غسل الأموال', 'Finance': 'المالية', 'Custody': 'الحفظ',
  'BD': 'تطوير الأعمال وعلاقات العملاء', 'BDM': 'تطوير الأعمال وعلاقات العملاء', 'Business Development': 'تطوير الأعمال وعلاقات العملاء', 'Business Development Manager': 'تطوير الأعمال وعلاقات العملاء', 'BD & CRM': 'تطوير الأعمال وعلاقات العملاء',
  'Compensation & Payroll': 'التعويضات والرواتب', 'Government Expenses': 'المصروفات الحكومية', 'Employee Benefits': 'مزايا الموظفين',
  'Systems & Technology': 'الأنظمة والتقنية', 'Internal Communication': 'التواصل الداخلي', 'Electricity & Phone Bills': 'الكهرباء والاتصالات',
  'Petty Cash & Miscellaneous': 'العهدة والمتنوعات', 'End of Service': 'مكافأة نهاية الخدمة', 'Salaries & Bonus': 'الرواتب والمكافآت',
  'Business Travel': 'سفر العمل', 'HRDF Support': 'دعم صندوق الموارد البشرية (هدف)', 'GOSI': 'التأمينات الاجتماعية', 'Iqama': 'الإقامة',
  'MOL Expenses': 'رسوم وزارة الموارد البشرية', 'Other Government Fees': 'رسوم حكومية أخرى', 'Medical Insurance': 'التأمين الطبي', 'Tickets': 'التذاكر',
  'Exit Re-entry Visa': 'تأشيرة الخروج والعودة', 'Portfolio': 'المحفظة', 'Training': 'التدريب', 'Electricity': 'الكهرباء', 'Phone Bills': 'فواتير الاتصالات',
  'Petty Cash': 'العهدة النثرية', 'Miscellaneous': 'متنوعات'
};
const ar = t => AR[String(t || '').trim()] || String(t || '');
const CC = ['#442182', '#6A46B8', '#9277D6', '#B9A6EE', '#C8327A', '#7D7891', '#D2C8E6'];   // ألوان التصنيفات السبعة (من الهوية)
const n0 = v => Number(v) || 0;
const fm = v => { const x = Math.round(n0(v)); return (x < 0 ? '−' : '') + Math.abs(x).toLocaleString('en-US'); };
const pc = (a, b) => b ? (Math.round(a / b * 1000) / 10).toFixed(1) + '%' : '—';
const st = { data: null, loaded: false, busy: false, err: '', year: '', view: 'C', open: '' };

async function load() {
  if (st.busy) return; st.busy = true;
  try { const d = await S.db.collection('config').doc('deptCost').get(); st.data = d.exists ? d.data() : null; st.err = ''; }
  catch (e) { st.err = (e && e.code) || 'error'; }
  st.loaded = true; st.busy = false; X.schedule();
}

/* ===== قراءة ملف Excel =====
   الشكل الأصلي: قسما A وB، رؤوس تصنيفات في صف وبنود في الصف التالي وإدارات تحتها.
   القراءة موسّعة للأشكال الواقعية دون كسر الأصلي: أي ورقة، عناوين وصفوف فارغة قبل الجدول،
   علامة القسم في عمود غير الأول، خلايا مدمجة، أرقام نصية، جدول واحد بلا قسمين،
   جدول معكوس (الإدارات أعمدة)، وجدول طويل (إدارة/تصنيف/بند/مبلغ). */
function parseWB(wb) {
  const XL = window.XLSX;
  const txt = v => v == null ? '' : String(v).replace(/\s+/g, ' ').trim();
  const num = v => {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    const s = txt(v).replace(/[,\u066C]/g, '').replace(/[\u0660-\u0669]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/[()]/g, m => m === '(' ? '-' : '').replace(/[^0-9.\-]/g, '');
    const n = parseFloat(s); return isFinite(n) ? n : 0;
  };
  const isNum = v => typeof v === 'number' ? isFinite(v) : /^-?\(?[\d\u0660-\u0669][\d\u0660-\u0669,.\u066C]*\)?$/.test(txt(v));
  const norm = v => txt(v).toLowerCase().replace(/[ً-ٰٟ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  const isTotal = v => /^(grand\s*)?total$/.test(norm(v)) || /^(الاجمالي|المجموع|اجمالي|مجموع)(\s.*)?$/.test(norm(v));
  const sheets = wb.SheetNames.map(name => ({ name, rows: XL.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: true, defval: null }) }));
  const allText = sheets.map(s => s.rows.slice(0, 6).flat().map(txt).join(' ')).join(' ');
  const titleRow = sheets.flatMap(s => s.rows.slice(0, 6)).find(r => /department cost|تكاليف الادارات|تصنيف الميزانيه|budget/i.test(norm((r || []).join(' '))));
  const title = txt((titleRow || sheets[0].rows[0] || []).find(v => txt(v))) || 'Department Cost Report';
  const year = ((title + ' ' + allText).match(/20\d\d/) || [String(new Date().getFullYear())])[0];
  const DEPTS = ['Executive Management','Investment Banking','Assets','Operations & IT','HR & Administration','Business Development & CRM','BD','BDM','B.D.M.','Business Development','Business Development Manager','Compliance & AML','Finance','Custody',
    'الإدارة التنفيذية','المصرفية الاستثمارية','إدارة الأصول','العمليات وتقنية المعلومات','الموارد البشرية والإدارية','تطوير الأعمال وعلاقات العملاء','الالتزام ومكافحة غسل الأموال','المالية','الحفظ'];
  const isDept = v => DEPTS.some(d => norm(d) === norm(v));

  /* بناء التصنيفات والبنود من صف رؤوس التصنيفات وصف البنود (قد يكونا صفًا واحدًا) */
  function buildCats(catRow, itemRow, firstCol, lastCol) {
    const cats = [], items = []; let cur = null;
    for (let c = firstCol; c <= lastCol; c++) {
      const cat = txt((catRow || [])[c]), item = txt((itemRow || [])[c]);
      if (cat && (!cur || norm(cur.name) !== norm(cat))) { cur = { name: cat, items: [] }; cats.push(cur); }
      const name = item && norm(item) !== norm(cat) ? item : (itemRow === catRow ? '' : item);
      if (name && cur && !isTotal(name)) { cur.items.push(items.length); items.push({ name, col: c }); }
      else if (!itemRow || itemRow === catRow) { /* صف واحد: كل رأس بند تحت تصنيف عام إن لم يتكرر */ }
    }
    return { cats, items };
  }
  /* جدول عادي: عمود إدارات + أعمدة بنود رقمية، مع صف تصنيفات اختياري فوق صف البنود */
  function readTable(rows, startRow) {
    for (let h = startRow; h < Math.min(rows.length, startRow + 6); h++) {
      const head = rows[h] || [];
      for (let dc = 0; dc <= 3; dc++) {
        const below = [];
        for (let k = h + 1; k < Math.min(rows.length, h + 40); k++) {
          const nm = txt((rows[k] || [])[dc]);
          if (!nm) { if (below.length) break; continue; }
          if (isTotal(nm) || /^[ABأب]\s*[.)\-:]/.test(nm) || /^notes?:?$/i.test(nm) || /^ملاحظات:?$/.test(nm)) break;
          below.push(rows[k]);
        }
        const numericCols = [];
        for (let c = dc + 1; c < head.length; c++) {
          if (!txt(head[c]) || isTotal(head[c])) continue;
          if (below.filter(r => isNum((r || [])[c])).length >= Math.max(1, Math.ceil(below.length / 2))) numericCols.push(c);
        }
        if (below.length < 1 || numericCols.length < 2) continue;
        /* صف تصنيفات فوق صف بنود: الصف التالي رؤوس نصية والصف الذي بعده إدارات بأرقام، فيُتخطى صف التصنيفات */
        const nxt = rows[h + 1] || [], after = rows[h + 2] || [];
        if (!txt(nxt[dc]) && numericCols.some(c => txt(nxt[c]) && !isNum(nxt[c])) && txt(after[dc]) && numericCols.some(c => isNum(after[c]))) continue;
        if (!below.some(r => isDept((r || [])[dc])) && !/department|الاداره|الادارة|القسم/i.test(norm(head[dc]))) continue;
        const lastCol = numericCols[numericCols.length - 1];
        const catRow = h > startRow ? rows[h - 1] : null;
        let built = catRow && numericCols.some(c => txt(catRow[c])) ? buildCats(catRow, head, dc + 1, lastCol) : null;
        if (!built || built.items.length < 2) { /* صف رؤوس واحد: كل عمود بند، والتصنيف من الصف الأعلى إن وجد وإلا عام */
          built = { cats: [{ name: 'التكاليف', items: [] }], items: [] };
          numericCols.forEach(c => { built.cats[0].items.push(built.items.length); built.items.push({ name: txt(head[c]), col: c }); });
        }
        const depts = {};
        for (let k = h + 1; k < rows.length; k++) {
          const name = txt((rows[k] || [])[dc]); if (!name) continue; if (isTotal(name)) break;
          if (/^[AB][.)\-:]/i.test(name) || /^[أب][.)\-:]/.test(name)) break;
          depts[name] = built.items.map(i => num((rows[k] || [])[i.col]));
        }
        if (Object.keys(depts).length) return { cats: built.cats, items: built.items, depts };
      }
    }
    return null;
  }

  /* 1) الشكل الأصلي بقسمي A/B، في أي ورقة وبأي عمود قريب من البداية */
  const sec = {}; let cats = null, items = null, usedSheet = null;
  for (const sh of sheets) {
    const rows = sh.rows;
    for (let r = 0; r < rows.length; r++) {
      let m = null, mc = -1;
      for (let c = 0; c <= 3 && !m; c++) {
        const t = txt((rows[r] || [])[c]);
        m = t.match(/^([AB])\s*[.)\-:]\s*(.*)/i) || t.match(/^([أب])\s*[.)\-:]\s*(.*)/);
        if (m) mc = c;
      }
      if (!m) continue;
      const key = /[Aaأ]/.test(m[1]) ? 'A' : 'B';
      if (sec[key]) continue;
      const tbl = readTable(rows, r + 1);
      if (!tbl) continue;
      if (!cats) { cats = tbl.cats; items = tbl.items; usedSheet = sh; }
      /* بنود القسم الثاني قد تختلف: تُدمج اتحادًا حتى لا تضيع قيمها، وتُمدّد صفوف القسم الأول بأصفار */
      tbl.items.forEach((it, j) => {
        if (items.some(x => norm(x.name) === norm(it.name))) return;
        const owner = tbl.cats.find(c => c.items.includes(j));
        let cat = owner && cats.find(c => norm(c.name) === norm(owner.name));
        if (!cat) { cat = { name: owner ? owner.name : 'التكاليف', items: [] }; cats.push(cat); }
        cat.items.push(items.length); items.push({ name: it.name, col: it.col });
        Object.values(sec).forEach(o => Object.values(o.depts).forEach(v => v.push(0)));
      });
      const depts = {};
      Object.entries(tbl.depts).forEach(([d, v]) => {
        depts[d] = items.map(it => { const j = tbl.items.findIndex(x => norm(x.name) === norm(it.name)); return j >= 0 ? v[j] : 0; });
      });
      sec[key] = { label: m[2] || '', depts };
    }
    if (sec.A && sec.B) break;
  }

  /* 2) جدول طويل (سطر لكل مصروف): الشهر / مركز التكلفة / الإدارة / التصنيف / البند / النوع / المبلغ…
     اختيار الأعمدة بالأولوية: «المبلغ» قبل أي عمود فيه كلمة «التكلفة» (مثل «مركز التكلفة»)، و«حسب الدليل» قبل التصنيف والبند العاديين،
     والإدارة من العمود اللي قيمه أسماء إدارات أكثر (مركز التكلفة أو الإدارة الطالبة). لو الخلية فاضية نرجع للعمود البديل في نفس السطر */
  const B_CATS = ['systems & technology', 'internal communication', 'electricity & phone bills', 'petty cash & miscellaneous',
    'الانظمه والتقنيه', 'التواصل الداخلي', 'الكهرباء والاتصالات', 'العهده والمتنوعات', 'المصروفات العامه'];
  let longYear = '', longUsed = false;
  function readLong(rows) {
    for (let h = 0; h < Math.min(rows.length, 20); h++) {
      const head = (rows[h] || []).map(norm), used = new Set();
      /* كل مجموعة أنماط بالترتيب: أول نمط يطابق عمود (غير مستخدم) يفوز */
      const pick = (...pats) => { for (const p of pats) { const i = head.findIndex((x, c) => !used.has(c) && x && p.test(x)); if (i >= 0) { used.add(i); return i; } } return -1; };
      const ac = pick(/^(المبلغ|amount)$/, /المبلغ|amount/, /^(القيمه|value)$/, /القيمه|value/, /^(?!.*مركز)(?!.*center).*(التكلفه|cost)/);
      const cg = pick(/التصنيف.*دليل|category.*guide|classification.*guide/), c0 = pick(/^(التصنيف|category|classification)$/, /^(?!.*ملاحظ)(التصنيف|category)/);
      const ig = pick(/البند.*دليل|item.*guide|account.*guide/), i0 = pick(/^(البند|item|account)$/, /^(?!.*ملاحظ)(البند|item|account|الحساب)/);
      const mc = pick(/^(الشهر|month|التاريخ|date)$/, /الشهر|month|تاريخ|date/);
      const sc = pick(/^(النوع|section|type)$/, /القسم الفرعي|section/);
      const dCands = []; let dc;
      while ((dc = pick(/مركز التكلفه|cost cent/, /الاداره الطالبه|requesting dep/, /^(الاداره|department|dept)$/, /الاداره|department|القسم/)) >= 0) dCands.push(dc);
      const ic = ig >= 0 ? ig : i0, cc = cg >= 0 ? cg : c0;
      if (!dCands.length || ic < 0 || ac < 0) continue;
      const body = rows.slice(h + 1);
      const hits = c => body.filter(r => isDept((r || [])[c])).length;
      const dOrder = dCands.slice().sort((x, y) => hits(y) - hits(x));
      const catMap = new Map(), itemMap = new Map(), A = {}, B = {}, yrs = {};
      const secOf = (r, cat) => { const t = sc >= 0 ? norm(r[sc]) : '';
        if (/^(b|ب)\b|^(b|ب)$|عام|general/.test(t)) return B; if (/^(a|أ|ا)\b|^(a|أ|ا)$|موظف|employee/.test(t)) return A;
        return B_CATS.includes(norm(cat)) || B_CATS.includes(norm(ar(cat))) ? B : A; };
      for (const r0 of body) {
        const r = r0 || [], pickV = (a, b) => txt(r[a]) || (b >= 0 ? txt(r[b]) : '');
        const dept = dOrder.map(c => txt(r[c])).find(Boolean) || '';
        const item = pickV(ic, ic === ig ? i0 : -1);
        if (!dept || !item || isTotal(dept) || isTotal(item) || !isNum(r[ac])) continue;
        const cat = (cc >= 0 ? pickV(cc, cc === cg ? c0 : -1) : '') || 'التكاليف';
        if (mc >= 0) { const m = r[mc], yv = typeof m === 'number' && m > 20000 ? String(new Date(Math.round((m - 25569) * 864e5)).getUTCFullYear()) : (txt(m).match(/20\d\d/) || [''])[0]; if (yv) yrs[yv] = (yrs[yv] || 0) + 1; }
        if (!catMap.has(norm(cat))) catMap.set(norm(cat), { name: cat, items: [] });
        const ik = norm(cat) + '|' + norm(item);
        if (!itemMap.has(ik)) { itemMap.set(ik, { i: itemMap.size, name: item }); catMap.get(norm(cat)).items.push(itemMap.size - 1); }
        const target = secOf(r, cat), j = itemMap.get(ik).i;
        if (!target[dept]) target[dept] = [];
        target[dept][j] = num(target[dept][j]) + num(r[ac]);
      }
      if (Object.keys(A).length || Object.keys(B).length) {
        const names = []; itemMap.forEach(v => { names[v.i] = v.name; });
        [A, B].forEach(o => Object.keys(o).forEach(d => { o[d] = names.map((_, i) => num(o[d][i])); }));
        longUsed = true; longYear = (Object.entries(yrs).sort((x, y) => y[1] - x[1])[0] || [''])[0];
        return { cats: [...catMap.values()], items: names.map(name => ({ name })), A, B };
      }
    }
    return null;
  }

  /* 3) جدول معكوس: الإدارات أعمدة والبنود صفوف، وصفوف التصنيف بلا أرقام */
  function readTransposed(rows) {
    for (let h = 0; h < Math.min(rows.length, 12); h++) {
      const head = rows[h] || [], deptCols = [];
      head.forEach((v, c) => { if (c > 0 && isDept(v) && !isTotal(v)) deptCols.push({ name: txt(v), col: c }); });
      if (deptCols.length < 2) continue;
      const catsT = [], itemsT = [], depts = {}; let cur = null;
      deptCols.forEach(d => { depts[d.name] = []; });
      for (let k = h + 1; k < rows.length; k++) {
        const r = rows[k] || [], label = txt(r[0]) || txt(r[1]);
        if (!label || isTotal(label)) continue;
        const vals = deptCols.map(d => r[d.col]);
        if (!vals.some(isNum)) { cur = { name: label, items: [] }; catsT.push(cur); continue; }
        if (!cur) { cur = { name: 'التكاليف', items: [] }; catsT.push(cur); }
        cur.items.push(itemsT.length); itemsT.push({ name: label });
        deptCols.forEach((d, i) => { depts[d.name].push(num(vals[i])); });
      }
      if (itemsT.length >= 2) return { cats: catsT, items: itemsT, depts };
    }
    return null;
  }

  if (!sec.A || !Object.keys(sec.A.depts).length) {
    let done = false;
    for (const sh of sheets) {
      const lng = readLong(sh.rows);
      if (lng) { cats = lng.cats; items = lng.items; sec.A = { label: '', depts: lng.A }; if (Object.keys(lng.B).length) sec.B = { label: '', depts: lng.B }; usedSheet = sh; done = true; break; }
      const tr = readTransposed(sh.rows);
      if (tr) { cats = tr.cats; items = tr.items; sec.A = { label: '', depts: tr.depts }; usedSheet = sh; done = true; break; }
      const tbl = readTable(sh.rows, 0);
      if (tbl) { cats = tbl.cats; items = tbl.items; sec.A = { label: '', depts: tbl.depts }; usedSheet = sh; done = true; break; }
    }
    if (!done) throw new Error('لم يُعثر على جدول تكاليف الإدارات في هذا الملف. الأوراق الموجودة: ' +
      sheets.map(s => '«' + s.name + '»').join('، ') +
      '. المطلوب جدول فيه أسماء الإدارات وبنود التكلفة ومبالغها، أو قسما (أ) و(ب) برؤوس تصنيفات وبنود. يُرجى التأكد أن الملف هو Department Cost Report أو ملف تصنيف الميزانية بصيغة Excel.');
  }
  const rows = (usedSheet || sheets[0]).rows;
  const notes = []; let inN = false;
  rows.forEach(r => { const t = txt((r || []).find(v => txt(v))); if (/^notes?:?$/i.test(t) || /^ملاحظات:?$/.test(t)) inN = true; else if (inN && t) notes.push(t.replace(/^[•·\-]\s*/, '')); });
  const guide = [], rules = [];
  const gSheet = sheets.find(s => s !== usedSheet && /guide|allocation|دليل|توزيع/i.test(s.name)) || sheets.find(s => s !== usedSheet);
  const g = gSheet && gSheet.rows;
  if (g) { let cur = '', inR = false;
    g.forEach(r => { const a = txt(r[0]), b = txt(r[1]), c = txt(r[2]), d = txt(r[3]);
      if (/allocation rules|قواعد التوزيع/i.test(a + ' ' + b)) { inR = true; return; }
      if (inR) { if (a) rules.push(a.replace(/^[•·\-]\s*/, '')); return; }
      if (a === '#' || !c) { if (b && !c && a !== '#') cur = b; return; }
      if (b) cur = b; guide.push({ cat: cur, item: c, desc: d }); }); }
  return { year: longYear || year, title: longUsed && !titleRow ? 'تكاليف الإدارات' : title, cats: cats.map(c => ({ name: c.name, items: c.items })), items: items.map(i => i.name),
    A: sec.A.depts, B: (sec.B && sec.B.depts) || {}, labelA: sec.A.label, labelB: (sec.B && sec.B.label) || '', notes, guide, rules };
}

/* ===== الحساب: (أ)، (ب)، (ج = أ + ب) ===== */
function calc(y, view) {
  const depts = [...new Set([...Object.keys(y.A || {}), ...Object.keys(y.B || {})])];
  const vec = d => { const a = (y.A || {})[d] || [], b = (y.B || {})[d] || []; return y.items.map((_, i) => view === 'A' ? n0(a[i]) : view === 'B' ? n0(b[i]) : n0(a[i]) + n0(b[i])); };
  /* «BD» و«BDM» و«تطوير الأعمال وعلاقات العملاء» صف واحد: تُجمع الصيغ المختلفة لنفس الإدارة قبل العرض */
  const merged = {};
  depts.forEach(d => {
    const k = (window.PROC && PROC.deptKey && PROC.deptKey(d)) || d;
    const name = (window.PROC && PROC.deptName) ? PROC.deptName(d) : ar(d);
    const cur = merged[k] || (merged[k] = { d: name, v: y.items.map(() => 0) });
    vec(d).forEach((v, i) => { cur.v[i] += v; });
  });
  const rows = Object.values(merged).map(r => { const cat = y.cats.map(c => c.items.reduce((s, i) => s + r.v[i], 0)); return { d: r.d, v: r.v, cat, total: r.v.reduce((s, x) => s + x, 0) }; })
    .sort((a, b) => b.total - a.total);
  const total = rows.reduce((s, r) => s + r.total, 0);
  const catTot = y.cats.map((_, k) => rows.reduce((s, r) => s + r.cat[k], 0));
  const itemTot = y.items.map((_, i) => rows.reduce((s, r) => s + r.v[i], 0));
  return { rows, total, catTot, itemTot };
}


/* ===== أوامر الشراء على الإدارات: كل أمر (ملف المتابعة + أوامر الموقع، بدون الملغاة) ينحسب على الإدارة اللي طلبته،
   أول ما يصدر وبنفس مبلغه. عمود مستقل جنب أرقام الملف عشان ما يتكرر الحساب لو الملف فيه المشتريات.
   ربط الأسماء في PROC.deptKey (proc-common.js)، واللي ما له مقابل يطلع «غير مربوطة» باسمه. ===== */
function poBy(year) {
  const DA = window.DASH; if (!DA || !DA.ready || !DA.ready() || !DA.poRows) return null;
  const P = window.PROC, by = {}, un = {}; let total = 0, n = 0;
  DA.poRows(Number(year)).forEach(r => {
    const v = n0(r.total), key = P && P.deptKey ? P.deptKey(r.dept) : '';
    const o = key ? (by[key] = by[key] || { total: 0, n: 0 }) : (un[r.dept || '—'] = un[r.dept || '—'] || { total: 0, n: 0 });
    o.total += v; o.n++; total += v; n++;
  });
  return { by, un, total, n };
}
const keyOf = d => (window.PROC && PROC.deptKey ? PROC.deptKey(d) : '') || d;
function poTable(c, po, year) {
  if (!po) return `<section class="card mt pad"><div class="empty">جاري تحميل أوامر الشراء…</div></section>`;
  const fileBy = {}; (c ? c.rows : []).forEach(r => { const k = keyOf(r.d); fileBy[k] = (fileBy[k] || 0) + r.total; });
  const keys = [...new Set([...Object.keys(fileBy), ...Object.keys(po.by)])];
  const rows = keys.map(k => ({ k, name: window.PROC ? PROC.deptAr(k) : ar(k), f: fileBy[k] || 0, p: (po.by[k] || {}).total || 0, n: (po.by[k] || {}).n || 0 }))
    .sort((a, b) => (b.f + b.p) - (a.f + a.p));
  const un = Object.entries(po.un).sort((a, b) => b[1].total - a[1].total);
  const fTot = rows.reduce((a, r) => a + r.f, 0);
  return `<section class="card mt"><div class="card-h"><h3>أوامر الشراء على الإدارات · ${esc(year)}</h3><small>كل أمر شراء ينحسب على الإدارة اللي طلبته أول ما يصدر، وبدون الملغاة</small></div>
    <div class="tw"><table><thead><tr><th>الإدارة</th>${c ? '<th class="n">من ملف التكاليف</th>' : ''}<th class="n">أوامر الشراء</th><th class="n">عدد الأوامر</th>${c ? '<th class="n">الإجمالي مع الأوامر</th>' : ''}</tr></thead>
    ${rows.map(r => `<tr><td><b>${esc(r.name)}</b></td>${c ? `<td class="n">${fm(r.f)}</td>` : ''}<td class="n"><b>${r.p ? fm(r.p) : '–'}</b></td><td class="n">${r.n || '–'}</td>${c ? `<td class="n">${fm(r.f + r.p)}</td>` : ''}</tr>`).join('')}
    ${un.map(([d, o]) => `<tr><td>${esc(d)}<div class="hint">غير مربوطة بإدارة من التسع، تحتاج تعديل إدارة الطلب</div></td>${c ? '<td class="n">–</td>' : ''}<td class="n"><b>${fm(o.total)}</b></td><td class="n">${o.n}</td>${c ? `<td class="n">${fm(o.total)}</td>` : ''}</tr>`).join('')}
    <tr class="dc-tot"><td>الإجمالي</td>${c ? `<td class="n">${fm(fTot)}</td>` : ''}<td class="n">${fm(po.total)}</td><td class="n">${po.n}</td>${c ? `<td class="n">${fm(fTot + po.total)}</td>` : ''}</tr></table></div>
    <p class="hint" style="padding:0 18px 14px;margin:0">أوامر الشراء عمود مستقل عن أرقام الملف، عشان لو ملف التكاليف فيه المشتريات أصلًا ما تنحسب مرتين.</p></section>`;
}


/* التقرير التنفيذي لتكاليف الإدارات: أول صفحة عند الطباعة، بنفس تصميم تقرير المشتريات */
function execDept(y, c, cA, cB, po, year) {
  if (!window.EXEC_REPORT || !EXEC_REPORT.deptPage || !c.total) return '';
  const share = v => c.total ? v / c.total * 100 : null;
  const depts = c.rows.slice(0, 3).map(r => ({ name: ar(r.d), value: r.total, share: share(r.total) }));
  const cats = y.cats.map((k, i) => ({ name: ar(k.name), value: c.catTot[i], share: share(c.catTot[i]) }))
    .sort((x, z) => z.value - x.value).slice(0, 3);
  const topItem = y.items.map((name, i) => ({ name: ar(name), value: c.itemTot[i] })).sort((x, z) => z.value - x.value)[0];
  const follow = [];
  if (topItem && topItem.value) follow.push({ n: '١', text: `أكبر بند تكلفة <b>${esc(topItem.name)}</b> بقيمة <b>${fm(topItem.value)} ريال</b>`, tag: 'أكبر بند' });
  if (po && po.total) follow.push({ n: '٢', text: `أوامر الشراء على الإدارات الطالبة <b>${fm(po.total)} ريال</b> في <b>${po.n}</b> أمر، منفصلة عن أرقام الملف`, tag: 'أوامر الشراء' });
  return `<div class="dc-exec-print">${EXEC_REPORT.deptPage({
    year, label: 'سنة ' + year, logo: 'logo.png', total: c.total, a: cA.total, b: cB.total,
    deptCount: c.rows.length, itemCount: y.items.length, depts, cats, follow })}</div>`;
}

const VIEWS = [['C', 'الإجمالي (أ + ب)'], ['A', 'تكاليف الموظفين (أ)'], ['B', 'المصروفات العامة (ب)'], ['G', 'دليل التصنيفات']];
const bar = (cat, max) => { const pos = cat.map(v => Math.max(0, v)), sum = pos.reduce((a, b) => a + b, 0);
  return `<div class="dc-bar" style="width:${max ? Math.max(1, sum / max * 100).toFixed(2) : 0}%">${pos.map((v, k) => v ? `<i style="width:${(v / sum * 100).toFixed(3)}%;background:${CC[k % CC.length]}"></i>` : '').join('')}</div>`; };

PAGES['dept-cost'] = {
  html() {
    if (!st.loaded) { load(); return head('تكاليف الإدارات', '') + '<div class="empty">جاري التحميل…</div>'; }
    const fileYears = st.data && st.data.years ? Object.keys(st.data.years) : [];
    const years = [...new Set([...fileYears, String(new Date().getFullYear())])].sort().reverse();
    if (!st.year || !years.includes(st.year)) st.year = fileYears.slice().sort().reverse()[0] || years[0] || '';
    const imp = S.isOwner ? `<button class="btn" data-act="imp">${ico('upload')}${years.length ? 'تحديث الملف' : 'رفع الملف'}</button>` : '';
    const ysel = years.length > 1 ? `<select class="inp" id="dcY" aria-label="السنة">${years.map(y => `<option ${y === st.year ? 'selected' : ''}>${y}</option>`).join('')}</select>` : '';
    if (st.err) return head('تكاليف الإدارات', '') + `<div class="banner warn">${ico('alert')}<span>تعذّر قراءة التقرير (${esc(st.err)}).</span></div>`;
    if (!fileYears.includes(st.year)) { const po0 = poBy(st.year);
      return head('تكاليف الإدارات · ' + esc(st.year), 'تكلفة كل إدارة حسب التصنيف، من تقرير Department Cost Report، وأوامر الشراء على الإدارة الطالبة.', `${ysel}${imp}`) +
      `<section class="card pad"><div class="empty">${S.isOwner ? 'ما انرفع ملف التكاليف لهالسنة. يُرفع ملف Excel «Department Cost Report» من زر «رفع الملف»، والتقرير يطلع هنا بنفس تفاصيله.' : 'ما انرفع ملف التكاليف لهالسنة بعد.'}</div></section>` +
      (po0 ? `<div class="bn-strip mt"><div><b class="num">${fm(po0.total)}</b><span>أوامر الشراء ${esc(st.year)}</span><small>${po0.n} أمر على الإدارات الطالبة</small></div></div>` : '') + poTable(null, po0, st.year); }
    const y = st.data.years[st.year], v = st.view;
    const tabs = `<div class="seg" role="tablist" style="margin-bottom:14px">${VIEWS.map(([k, l]) => `<button role="tab" type="button" aria-selected="${k === v}" class="${k === v ? 'on' : ''}" data-act="view" data-id="${k}">${l}</button>`).join('')}</div>`;
    const sub = `من ملف ${esc(y.file || 'Department Cost Report')}${y.importedAt ? ' · رُفع ' + esc(String(y.importedAt).slice(0, 10)) : ''} · المبالغ بالريال`;
    const top = head('تكاليف الإدارات · ' + esc(st.year), sub, `${ysel}${imp}${v!=='G'&&window.EXEC_REPORT?'<select class="inp" aria-label="نطاق الطباعة" id="dcScope"><option value="all">التقرير الكامل</option><option value="summary">الملخص التنفيذي فقط</option><option value="detail">التفاصيل فقط</option></select>':''}<button class="btn pri keep" data-act="print">${ico('file')}طباعة أو حفظ PDF</button>`) + tabs;
    if (v === 'G') return top + guideHtml(y);
    const c = calc(y, v), cA = calc(y, 'A'), cB = calc(y, 'B'), max = Math.max(...c.rows.map(r => r.cat.reduce((a, b) => a + Math.max(0, b), 0)), 1);
    const lead = c.rows[0], po = poBy(st.year), poOf = d => po ? (po.by[keyOf(d)] || { total: 0, n: 0 }) : { total: 0, n: 0 };
    const strip = `<div class="bn-strip">
      <div><b class="num">${fm(c.total)}</b><span>${v === 'A' ? 'تكاليف الموظفين' : v === 'B' ? 'المصروفات العامة' : 'إجمالي تكلفة الإدارات'}</span><small>${c.rows.length} إدارات · ${y.items.length} بند</small></div>
      ${v === 'C' ? `<div><b class="num">${fm(cA.total)}</b><span>مرتبطة بالموظفين (أ)</span><small>${pc(cA.total, c.total)} من الإجمالي</small></div>
      <div><b class="num">${fm(cB.total)}</b><span>مصروفات عامة (ب)</span><small>${pc(cB.total, c.total)} من الإجمالي</small></div>` : ''}
      <div><b class="num">${lead ? pc(lead.total, c.total) : '—'}</b><span>أعلى إدارة تكلفة</span><small>${lead ? esc(ar(lead.d)) + ' · ' + fm(lead.total) : ''}</small></div>
      ${po ? `<div><b class="num">${fm(po.total)}</b><span>أوامر الشراء ${esc(st.year)}</span><small>${po.n} أمر · على الإدارة الطالبة</small></div>` : ''}</div>`;
    const legend = `<div class="dc-leg">${y.cats.map((k, i) => `<span><i style="background:${CC[i % CC.length]}"></i>${esc(ar(k.name))}</span>`).join('')}</div>`;
    const detail = r => `<div class="dc-det"><table><thead><tr><th>التصنيف</th><th>البند</th><th class="n">المبلغ</th><th class="n">من الإدارة</th></tr></thead>
      ${y.cats.map((k, i) => { const its = k.items.filter(j => r.v[j]); if (!its.length && !r.cat[i]) return '';
        return its.map((j, x) => `<tr>${x === 0 ? `<td rowspan="${its.length}"><i class="dc-dot" style="background:${CC[i % CC.length]}"></i><b>${esc(ar(k.name))}</b><div class="hint">${fm(r.cat[i])} · ${pc(r.cat[i], r.total)}</div></td>` : ''}
          <td>${esc(ar(y.items[j]))}<div class="hint" dir="ltr">${esc(y.items[j])}</div></td><td class="n">${fm(r.v[j])}</td><td class="n">${pc(r.v[j], r.total)}</td></tr>`).join(''); }).join('')}
      <tr class="dc-tot"><td colspan="2">إجمالي ${esc(ar(r.d))}</td><td class="n">${fm(r.total)}</td><td class="n">100%</td></tr>
      ${poOf(r.d).total ? `<tr><td colspan="2"><b>أوامر الشراء (من المنصة)</b><div class="hint">${poOf(r.d).n} أمر · منفصلة عن أرقام الملف</div></td><td class="n">${fm(poOf(r.d).total)}</td><td class="n">—</td></tr>` : ''}</table></div>`;
    const depts = `<section class="card mt"><div class="card-h"><h3>الإدارات من الأعلى تكلفة</h3><small>الضغط على الإدارة يعرض تفاصيل بنودها</small></div><div class="pad">${legend}
      ${c.rows.map(r => `<div class="dc-row ${st.open === r.d ? 'on' : ''}" data-act="dept" data-id="${esc(r.d)}" role="button" tabindex="0" aria-expanded="${st.open === r.d}">
        <span class="dc-n"><b>${esc(ar(r.d))}</b><small dir="ltr">${esc(r.d)}</small></span>${bar(r.cat, max).replace('class="dc-bar"', 'class="dc-bar" aria-hidden="true"')}<span class="dc-v"><b class="num">${fm(r.total)}</b><small>${pc(r.total, c.total)}${poOf(r.d).total ? ' · + ' + fm(poOf(r.d).total) + ' أوامر' : ''}</small></span></div>
        ${st.open === r.d ? detail(r) : '<div class="dc-print-items">'+detail(r)+'</div>'}`).join('')}</div></section>`;
    const cmax = Math.max(...c.catTot.map(x => Math.abs(x)), 1);
    const cats = `<section class="card mt"><div class="card-h"><h3>حسب التصنيف</h3><small>لكل الإدارات</small></div><div class="pad">
      ${y.cats.map((k, i) => `<details class="dc-cat"><summary><span class="dc-n"><i class="dc-dot" style="background:${CC[i % CC.length]}"></i><b>${esc(ar(k.name))}</b><small dir="ltr">${esc(k.name)}</small></span>
          <span class="dc-bar" style="width:${(Math.max(0, c.catTot[i]) / cmax * 100).toFixed(2)}%"><i style="width:100%;background:${CC[i % CC.length]}"></i></span><span class="dc-v"><b class="num">${fm(c.catTot[i])}</b><small>${pc(c.catTot[i], c.total)}</small></span></summary>
        <table class="dc-mini">${k.items.map(j => `<tr><td>${esc(ar(y.items[j]))}</td><td class="n">${fm(c.itemTot[j])}</td><td class="n">${pc(c.itemTot[j], c.total)}</td></tr>`).join('')}</table></details>`).join('')}</div></section>`;
    const full = `<section class="card mt dc-wide"><details class="dc-full"><summary class="card-h"><h3>الجدول الكامل ${v === 'A' ? '(أ)' : v === 'B' ? '(ب)' : '(ج = أ + ب)'}</h3><small>نفس أعمدة الملف</small></summary>
      <div class="tw dc-tw"><table class="dc-tab"><thead><tr><th rowspan="2" class="dc-sticky">الإدارة</th>${y.cats.map((k, i) => `<th colspan="${k.items.length}" class="dc-g" style="border-top:3px solid ${CC[i % CC.length]}">${esc(ar(k.name))}</th>`).join('')}<th rowspan="2" class="n">الإجمالي</th><th rowspan="2" class="n">النسبة</th></tr>
      <tr>${y.cats.map(k => k.items.map(j => `<th class="n dc-it" title="${esc(y.items[j])}">${esc(ar(y.items[j]))}</th>`).join('')).join('')}</tr></thead><tbody>
      ${c.rows.map(r => `<tr><td class="dc-sticky"><b>${esc(ar(r.d))}</b></td>${y.cats.map(k => k.items.map(j => `<td class="n ${r.v[j] ? '' : 'dc-z'}">${r.v[j] ? fm(r.v[j]) : '–'}</td>`).join('')).join('')}<td class="n"><b>${fm(r.total)}</b></td><td class="n">${pc(r.total, c.total)}</td></tr>`).join('')}
      <tr class="dc-tot"><td class="dc-sticky">الإجمالي</td>${y.cats.map(k => k.items.map(j => `<td class="n">${fm(c.itemTot[j])}</td>`).join('')).join('')}<td class="n">${fm(c.total)}</td><td class="n">100%</td></tr></tbody></table></div></details></section>`;
    const notes = y.notes && y.notes.length ? `<section class="card mt pad"><h3 style="margin-top:0">ملاحظات التقرير</h3><ul class="dc-notes" dir="ltr">${y.notes.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>` : '';
    const summary = execDept(y, c, cA, cB, po, st.year);
    const heading = `<h2 class="dc-print-title">تكاليف الإدارات · ${esc(st.year)} · ${esc(VIEWS.find(([key])=>key===v)[1])}</h2>`;
    return summary + top + heading + strip + poTable(c, po, st.year) + depts + cats + full + notes;
  },
  mount(root) {
    onAct(root, {
      view: id => { st.view = id; st.open = ''; X.render ? X.render() : location.reload(); },
      dept: id => { st.open = st.open === id ? '' : id; X.render ? X.render() : null; },
      imp: () => importDlg(),
      print: () => {
        const scope = $('#dcScope', root)?.value || 'all';
        const summary = $('.dc-exec-print', root);
        if (scope === 'summary' && !summary) {
          toast('لا توجد بيانات كافية للملخص التنفيذي', 'warn');
          return;
        }
        const closed = $$('details.dc-cat:not([open])', root);
        closed.forEach(item => { item.open = true; });
        root.dataset.costPrint = scope;
        const restore = () => {
          delete root.dataset.costPrint;
          closed.forEach(item => { item.open = false; });
        };
        window.addEventListener('afterprint', restore, { once: true });
        try { window.print(); } catch (error) {
          window.removeEventListener('afterprint', restore);
          restore();
          toast('تعذّرت الطباعة', 'bad');
        }
      }
    });
    $$('.dc-row', root).forEach(r => r.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); r.click(); } }));
    const ys = $('#dcY', root); if (ys) ys.onchange = () => { st.year = ys.value; X.render(); };
  }
};

function guideHtml(y) {
  return `<section class="card"><div class="card-h"><h3>دليل التصنيفات</h3><small>وش يدخل تحت كل بند</small></div>
    <div class="tw"><table><tr><th>التصنيف</th><th>البند</th><th>وش يدخل هنا</th></tr>
    ${(y.guide || []).map(g => `<tr><td><b>${esc(ar(g.cat))}</b><div class="hint" dir="ltr">${esc(g.cat)}</div></td><td>${esc(ar(g.item))}<div class="hint" dir="ltr">${esc(g.item)}</div></td><td dir="ltr" style="text-align:left">${esc(g.desc)}</td></tr>`).join('')}</table></div></section>
    ${(y.rules || []).length ? `<section class="card mt pad"><h3 style="margin-top:0">قواعد التوزيع</h3><ul class="dc-notes" dir="ltr">${y.rules.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>` : ''}`;
}

/* ===== الرفع: يقرأ الملف ويعرض ملخص قبل الحفظ ===== */
function importDlg() {
  openModal('رفع تقرير تكاليف الإدارات', `<p style="margin-top:0">اختيار ملف Excel «Department Cost Report». ينحفظ في Firebase، وعند رفع السنة نفسها مرة أخرى يتحدّث التقرير.</p>
    <input class="inp" type="file" id="dcF" accept=".xlsx,.xls"><div id="dcS" class="hint" style="margin-top:10px"></div>`,
    '<button class="btn" data-close>إلغاء</button><button class="btn pri" id="dcGo" disabled>حفظ التقرير</button>', m => {
      let parsed = null;
      $('#dcF', m).onchange = async e => {
        const f = e.target.files[0]; parsed = null; $('#dcGo', m).disabled = true;
        try {
          if (!window.XLSX) throw new Error('مكتبة Excel لم تُحمّل بعد. يُرجى تحديث الصفحة وإعادة المحاولة.');
          const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' }); parsed = parseWB(wb); parsed.file = f.name;
          const tA = Object.values(parsed.A).flat().reduce((a, b) => a + b, 0), tB = Object.values(parsed.B).flat().reduce((a, b) => a + b, 0);
          $('#dcS', m).innerHTML = `<b>${esc(parsed.title)}</b><br>سنة ${esc(parsed.year)} · ${new Set([...Object.keys(parsed.A), ...Object.keys(parsed.B || {})]).size} إدارات · ${parsed.cats.length} تصنيفات · ${parsed.items.length} بند<br>
            الإجمالي: <b class="num">${fm(tA + tB)}</b> ريال (الموظفين ${fm(tA)} + العامة ${fm(tB)})${parsed.guide.length ? ` · دليل التصنيفات ${parsed.guide.length} بند` : ''}`;
          $('#dcGo', m).disabled = false;
        } catch (x) { $('#dcS', m).textContent = 'تعذّرت قراءة الملف: ' + (x.message || x); }
      };
      $('#dcGo', m).onclick = async () => {
        if (!parsed) return; $('#dcGo', m).disabled = true;
        try {
          const rec = { ...parsed, importedAt: new Date().toISOString(), importedBy: S.uid };
          await S.db.collection('config').doc('deptCost').set({ years: { [parsed.year]: rec } }, { merge: true });
          st.year = parsed.year; toast('انحفظ تقرير ' + parsed.year); closeModal(); st.loaded = false; load();
        } catch (x) { toast('ما انحفظ: ' + ((x && x.code) || 'خطأ'), 'bad'); $('#dcGo', m).disabled = false; }
      };
    });
}

const css = document.createElement('style');
css.textContent = `.dc-leg{display:flex;flex-wrap:wrap;gap:6px 14px;margin:0 0 12px;font-size:12.5px;color:var(--muted)}.dc-leg span{display:inline-flex;align-items:center;gap:6px}.dc-leg i,.dc-dot{display:inline-block;width:10px;height:10px;border-radius:3px;flex:none}
.dc-row,.dc-cat summary{display:grid;grid-template-columns:minmax(150px,230px) 1fr minmax(110px,auto);gap:14px;align-items:center;padding:9px 8px;border-radius:10px;cursor:pointer}
.dc-row:hover,.dc-row.on,.dc-cat summary:hover{background:var(--soft,#F6F3FC)}.dc-row:focus-visible{outline:2px solid var(--brand,#442182);outline-offset:1px}
.dc-n{display:flex;flex-direction:column;min-width:0}.dc-n small{color:var(--muted);font-size:11.5px}.dc-cat .dc-n{flex-direction:row;align-items:center;gap:8px;flex-wrap:wrap}
.dc-bar{display:flex;height:14px;border-radius:5px;overflow:hidden;background:transparent;min-width:2px}.dc-bar i{display:block;height:100%}
.dc-v{text-align:left;display:flex;flex-direction:column}.dc-v small{color:var(--muted);font-size:12px}
.dc-det{margin:4px 8px 12px;border:1px solid var(--line);border-radius:12px;overflow:auto}.dc-det table,.dc-mini{width:100%;border-collapse:collapse;font-size:13px}
.dc-det th,.dc-det td,.dc-mini td{padding:7px 10px;border-bottom:1px solid var(--line2,#F0EDF5);text-align:right;vertical-align:top}.dc-det th{background:var(--soft,#FAF9FC);color:var(--muted);font-weight:600}
.dc-det .n,.dc-mini .n,.dc-tab .n{text-align:left;font-variant-numeric:tabular-nums;white-space:nowrap}.dc-tot td{font-weight:700;border-top:1.5px solid var(--brand,#442182)}
.dc-cat{border-bottom:1px solid var(--line2,#F0EDF5)}.dc-cat summary{list-style:none}.dc-cat summary::-webkit-details-marker{display:none}.dc-mini{margin:0 0 10px;padding-inline-start:30px}
.dc-full>summary{cursor:pointer;list-style:none}.dc-tw{max-height:70vh}.dc-tab{border-collapse:separate;border-spacing:0;font-size:12.5px}.dc-tab th,.dc-tab td{padding:7px 9px;border-bottom:1px solid var(--line2,#F0EDF5);white-space:nowrap}
.dc-tab thead th{position:sticky;top:0;background:var(--card,#fff);z-index:2}.dc-tab thead tr:nth-child(2) th{top:34px}.dc-g{text-align:center}.dc-it{font-weight:500;color:var(--muted);font-size:11.5px}
.dc-sticky{position:sticky;right:0;background:var(--card,#fff);z-index:1;box-shadow:-1px 0 0 var(--line)}.dc-tab thead .dc-sticky{z-index:3}.dc-z{color:var(--muted)}
.dc-notes{margin:0;padding-inline-start:18px;color:var(--muted);font-size:13.5px;line-height:1.8;text-align:left}
@media(max-width:700px){.dc-row,.dc-cat summary{grid-template-columns:1fr auto}.dc-row .dc-bar,.dc-cat summary .dc-bar{grid-column:1/-1;order:3}}
.dc-exec-print,.dc-print-items,.dc-print-title{display:none}
@media print{
  @page departmentCosts{size:A4;margin:12mm}
  #main[data-cost-print]{page:departmentCosts}
  #main[data-cost-print] .tw{overflow:visible}
  #main[data-cost-print] table{min-width:0;width:100%}
  #main[data-cost-print] .page-head,#main[data-cost-print]>.seg,.dc-wide{display:none!important}
  .dc-exec-print,.dc-print-items,.dc-print-title{display:block}
  #main[data-cost-print="detail"] .dc-exec-print,
  #main[data-cost-print="summary"]>:not(.dc-exec-print){display:none!important}
  #main[data-cost-print="summary"] .exec-page{break-after:auto;page-break-after:auto}
  .dc-print-title{color:#442182;border-bottom:2px solid #442182;padding-bottom:10px}
  .dc-row,.dc-cat summary{break-inside:avoid;break-after:avoid}
  .dc-det,.dc-tw{max-height:none;overflow:visible}
  .dc-det td,.dc-det th{font-size:10.5px;padding:5px;overflow-wrap:anywhere}
  #main[data-cost-print] .card{break-inside:auto;overflow:visible}
  #main[data-cost-print] tr{break-inside:avoid}
}`;
document.head.appendChild(css);
})();
