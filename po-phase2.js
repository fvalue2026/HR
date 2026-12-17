/* =====================================================================
   مكتب المشتريات — المرحلة الثانية من التطوير (development/procurement-phase2)
   1) تعبئة بيانات المورد في أمر الشراء: من قائمة الموردين (vendors) والأوامر السابقة،
      مع حفظ المورد الجديد أو تحديث بياناته في القائمة بضغطة زر (ما يحفظ شي من نفسه)
   2) مسار زمني موحد لكل طلب: شريط المراحل + سجل واحد مرتب يحل محل «سجل الطلب»
      + أهداف المراحل بأيام العمل (بدون الجمعة والسبت)، وإيقاف مؤقت يجمّد عمر المرحلة لين يُستأنف
   3) فلاتر متقدمة للطلبات وأوامر الشراء، والتصدير يطلع النتائج المفلترة
   لا يحتاج تعديل قواعد Firebase: مجموعة الموردين مفتوحة للفريق أصلًا، والإيقاف حقول إضافية على الطلب.
   ===================================================================== */
const P2_LATE_DAYS = 3;                       // هدف الاعتماد بأيام العمل (التعريف الموحد في proc-common.js)
const P2_FROM = Date.parse('2026-12-08');     // بدء المستندات والسداد في النظام (نفس حد لوحة القسم)
const P2_DAY = 864e5;
S.vendors = [];

/* ---------- أدوات ---------- */
const p2dig = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const p2n = s => p2dig(s).toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
const p2vat = s => p2dig(s).replace(/[\s-]/g, '');
const p2isVAT = s => /^3\d{13}3$/.test(p2vat(s));
const p2ts = v => typeof v === 'number' ? v : (v ? Date.parse(String(v).length === 10 ? v + 'T12:00:00' : v) : NaN);
const p2ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const p2day0 = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const p2days = (a, b) => Math.round((p2day0(b) - p2day0(a)) / P2_DAY);
const p2dayTxt = n => n <= 0 ? 'اليوم' : n === 1 ? 'يوم' : n === 2 ? 'يومين' : n <= 10 ? n + ' أيام' : n + ' يوم';
const p2fmtD = t => { try { return new Date(t).toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { day: 'numeric', month: 'short' }); } catch (e) { return ''; } };
const p2fmtDay = t => { try { return new Date(t).toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } };
const p2fmtT = t => { try { return new Date(t).toLocaleTimeString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };
const p2cnt = (n, one, two, many) => n === 1 ? one : n === 2 ? two : (n >= 3 && n <= 10) ? n + ' ' + many : n + ' ' + one;   // ١ طلب، طلبان، ٣ طلبات، ١١ طلب
const p2uid = () => 'v-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* عمر المرحلة وتأخيرها بأيام العمل من التعريف الموحد في proc-common.js */
const p2stage = p => PROC.prStage(p);
const p2lateDays = p => { const st = p2stage(p); return st && st.age != null ? st.age : 0; };
const p2isLate = p => { const st = p2stage(p); return !!(st && st.late); };
const p2holdText = p => [p.holdReasonCategory, p.holdReason].filter(Boolean).join(' — ');
const p2fresh = o => (o.createdAt || 0) >= P2_FROM;
const p2paid = o => (typeof invSum === 'function' ? invSum(o, true) : 0);
const p2hasQuote = o => (typeof docsOf === 'function') && docsOf('po', o).some(d => d.type === 'عرض سعر');

function subscribeP2() {
  if (!S.admin || !S.db) return;
  unsubs.push(S.db.collection('vendors').onSnapshot(s => {
    S.vendors = s.docs.map(d => ({ ...d.data(), id: d.id }));
    const bar = document.getElementById('p2-vbar'); if (bar && S.poDraft) p2VendorBar();
  }, () => {}));
}

/* =====================================================================
   1) تعبئة بيانات المورد
   ===================================================================== */
const P2_FILL = [['vendorVAT', 'vat', 'الرقم الضريبي'], ['vendorContact', 'contact', 'جهة التواصل'], ['vendorPhone', 'phone', 'الجوال'], ['vendorEmail', 'email', 'البريد'], ['address', 'address', 'العنوان']];
const p2recVat = v => v.vat || (p2isVAT(v.cr) ? p2vat(v.cr) : '');

/* دليل الموردين: قائمة الموردين أولًا، والفراغات تتعبى من أحدث أمر شراء لنفس المورد */
function p2VendorDir() {
  const m = new Map();
  S.vendors.forEach(v => { const nm = String(v.name || '').trim(); if (!nm) return;
    m.set(p2n(nm), { name: nm, src: 'list', id: v.id, category: v.category || '', vat: p2recVat(v), contact: v.contact || '', phone: v.phone || '', email: v.email || '', address: v.address || '', count: 0, lastPO: '' }); });
  [...S.pos].sort((a, b) => (b.createdAt || p2ts(b.date) || 0) - (a.createdAt || p2ts(a.date) || 0)).forEach(o => {
    const nm = String(o.vendorName || '').trim(); if (!nm) return;
    const k = p2n(nm); let e = m.get(k);
    if (!e) { e = { name: nm, src: 'po', vat: '', contact: '', phone: '', email: '', address: '', count: 0, lastPO: '' }; m.set(k, e); }
    e.count++; if (!e.lastPO) e.lastPO = PROC.displayNo(o);
    P2_FILL.forEach(([pk, f]) => { if (!e[f] && o[pk]) { e[f] = String(o[pk]).trim(); e.fromPO = e.fromPO || PROC.displayNo(o); } });
  });
  return [...m.values()];
}
function p2VendorFind(q) {
  const k = p2n(q); if (!k) return [];
  const kd = p2vat(q);
  return p2VendorDir().map(e => { const n = p2n(e.name); const s = n.startsWith(k) ? 3 : n.includes(k) ? 2 : (kd.length >= 4 && (p2vat(e.vat).includes(kd) || p2vat(e.phone).includes(kd))) ? 1 : 0; return { e, s }; })
    .filter(x => x.s).sort((a, b) => b.s - a.s || (a.e.src === 'list' ? -1 : 1) - (b.e.src === 'list' ? -1 : 1) || b.e.count - a.e.count).slice(0, 8).map(x => x.e);
}
/* حالة المورد مقارنة بالقائمة: جديد، أو بياناته هنا تختلف عن المحفوظ */
function p2VendorState(d) {
  const nm = String(d.vendorName || '').trim(); if (!nm) return null;
  const rec = S.vendors.find(v => p2n(v.name) === p2n(nm));
  const cur = {}; P2_FILL.forEach(([pk, f]) => { cur[f] = f === 'vat' ? p2vat(d[pk]) : String(d[pk] || '').trim(); });
  if (!rec) return { nm, rec: null, cur, isNew: true, diffs: [] };
  const was = { vat: p2recVat(rec), contact: rec.contact || '', phone: rec.phone || '', email: rec.email || '', address: rec.address || '' };
  const diffs = P2_FILL.filter(([, f]) => cur[f] && cur[f] !== String(was[f] || '').trim()).map(([, f, l]) => ({ f, l, from: was[f] || '—', to: cur[f] }));
  return { nm, rec, cur, isNew: false, diffs };
}
function p2VendorBar() {
  const bar = document.getElementById('p2-vbar'), d = S.poDraft; if (!bar || !d) return;
  const st = p2VendorState(d), out = [];
  if (d._vsrc) out.push(`<span class="p2ok">✓ ${d._vsrc === 'list' ? 'تعبّت البيانات من قائمة الموردين' : 'تعبّت البيانات من آخر أمر شراء لهذا المورد' + (d._vfrom ? ' (' + esc(d._vfrom) + ')' : '')}</span>`);
  if (d._vsaved) out.push('<span class="p2ok">✓ انحفظ في قائمة الموردين</span>');
  else if (st && st.isNew) out.push(`<span>«${esc(st.nm)}» مو موجود في قائمة الموردين.</span><button type="button" class="sbtn sbtn-outline sm" data-p2="vsave">حفظ في قائمة الموردين</button>`);
  else if (st && st.diffs.length) out.push(`<span>بيانات المورد هنا تختلف عن قائمة الموردين: ${st.diffs.map(x => esc(x.l)).join('، ')}.</span><button type="button" class="sbtn sbtn-outline sm" data-p2="vsave">تحديث بياناته في القائمة</button>`);
  bar.innerHTML = out.join(' ');
  bar.hidden = !out.length;
  const vh = document.getElementById('p2-vath'), v = p2vat(d.vendorVAT);
  if (vh) { vh.textContent = v && !p2isVAT(v) ? 'التأكد من الرقم: الرقم الضريبي السعودي 15 خانة ويبدأ وينتهي بـ 3. إذا كان المورد من خارج المملكة يتم تجاهل التنبيه.' : ''; vh.hidden = !vh.textContent; }
}
/* يُستدعى من bindPoForm بعد كل رسم للنموذج */
function p2VendorBind(box, d, reopen) {
  const inp = box.querySelector('input[data-k="vendorName"]'); if (!inp || !S.admin) return;
  inp.setAttribute('autocomplete', 'off'); inp.placeholder = 'إدخال اسم المورد أو رقمه الضريبي';
  const field = inp.closest('.field'); field.classList.add('p2vf');
  const sug = document.createElement('div'); sug.className = 'p2sug'; sug.hidden = true; sug.setAttribute('role', 'listbox'); field.appendChild(sug);
  const vatIn = box.querySelector('input[data-k="vendorVAT"]');
  if (vatIn) { vatIn.setAttribute('inputmode', 'numeric'); const h = document.createElement('div'); h.id = 'p2-vath'; h.className = 'p2hint'; h.hidden = true; vatIn.closest('.field').appendChild(h); }
  const body = inp.closest('.section-body'); const bar = document.createElement('div'); bar.id = 'p2-vbar'; bar.className = 'p2vbar'; bar.hidden = true; body.appendChild(bar);
  let list = [], act = -1;
  const show = () => {
    list = p2VendorFind(inp.value); act = -1;
    if (!list.length) { sug.hidden = true; return; }
    sug.innerHTML = list.map((e, i) => `<button type="button" class="p2opt" data-i="${i}" role="option"><b>${esc(e.name)}</b>
      <span>${[e.src === 'list' ? 'من قائمة الموردين' : 'من أوامر سابقة', e.count ? e.count + ' أمر' : '', e.vat ? 'ض: ' + e.vat : '', e.phone].filter(Boolean).map(esc).join(' · ')}</span></button>`).join('');
    sug.hidden = false;
  };
  const pick = e => {
    // نثبّت الاسم في الخانة ونخرج منها قبل إعادة الرسم، وإلا حدث change المتأخر يرجّع الاسم المكتوب جزئيًا
    inp.value = e.name; d.vendorName = e.name; inp.blur(); d.vendorName = e.name; P2_FILL.forEach(([pk, f]) => { d[pk] = e[f] || ''; });
    d._vsrc = e.src; d._vfrom = e.src === 'po' ? (e.fromPO || e.lastPO) : ''; d._vsaved = false;
    sug.hidden = true; reopen();
  };
  inp.addEventListener('input', () => { d._vsrc = ''; d._vsaved = false; show(); p2VendorBar(); });
  inp.addEventListener('focus', () => { if (inp.value.trim()) show(); });
  inp.addEventListener('keydown', e => {
    if (sug.hidden || !list.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); act = (act + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length; sug.querySelectorAll('.p2opt').forEach((b, i) => b.classList.toggle('on', i === act)); }
    else if (e.key === 'Enter' && act >= 0) { e.preventDefault(); pick(list[act]); }
    else if (e.key === 'Escape') { e.stopPropagation(); sug.hidden = true; }
  });
  inp.addEventListener('blur', () => setTimeout(() => { sug.hidden = true; }, 150));
  sug.addEventListener('mousedown', e => e.preventDefault());
  sug.addEventListener('click', e => { const b = e.target.closest('.p2opt'); if (b) pick(list[+b.dataset.i]); });
  box.addEventListener('input', e => { const k = e.target.dataset.k; if (k && k !== 'vendorName' && P2_FILL.some(([pk]) => pk === k)) { d._vsaved = false; p2VendorBar(); } });
  p2VendorBar();
}
async function p2VendorSave() {
  const d = S.poDraft, st = d && p2VendorState(d); if (!st) return;
  const now = new Date().toISOString(), uid = S.uid || '';
  try {
    if (st.rec) {
      if (!st.diffs.length) return;
      const patch = { updatedAt: now, updatedBy: uid }; st.diffs.forEach(x => { patch[x.f] = x.to; });
      await S.db.collection('vendors').doc(st.rec.id).update(patch);
      await p2Audit('تعديل', st.nm, st.diffs.map(x => `${x.l}: ${x.from} ← ${x.to}`).join('، '));
    } else {
      const c = st.cur;
      const rec = { id: p2uid(), name: st.nm, category: '', contact: c.contact, phone: c.phone, email: c.email, cr: c.vat, note: '', vat: c.vat, address: c.address, createdAt: now, createdBy: uid, updatedAt: now, updatedBy: uid };
      await S.db.collection('vendors').doc(rec.id).set(rec);
      await p2Audit('إضافة', st.nm, 'أُضيف من أمر الشراء ' + (d.no || ''));
    }
    d._vsaved = true; p2VendorBar(); toast(st.rec ? 'تحدّثت بيانات المورد' : 'انضاف المورد لقائمة الموردين');
  } catch (e) { toast('تعذّر الحفظ: ' + (e && e.code || 'خطأ')); }
}
async function p2Audit(action, label, changes) {
  try { await S.db.collection('audit').doc('a-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)).set({ at: new Date().toISOString(), by: S.uid || '', sec: 'pr', entity: 'مورد', action, label: String(label).slice(0, 160), changes: String(changes || '').slice(0, 600) }); } catch (e) {}
}

/* =====================================================================
   2) المسار الزمني الموحد
   ===================================================================== */
/* الطلب وكل أوامره، ومعها الأوامر المرتبطة بالاستبدال */
function p2Chain(kind, x) {
  let pr = null, pos = [];
  if (kind === 'pr') { pr = x; pos = S.pos.filter(o => o.prId === x.id); }
  else { pr = x.prId ? (S.prs.find(p => p.id === x.prId) || null) : null; pos = pr ? S.pos.filter(o => o.prId === pr.id) : []; if (!pos.some(o => o.id === x.id)) pos.push(x); }
  for (let grew = true, n = 0; grew && n < 20; n++) {
    grew = false;
    S.pos.forEach(o => { if (pos.includes(o)) return;
      if (pos.some(p => p.replacedBy && p.replacedBy === o.no) || (o.replacedBy && pos.some(p => p.no === o.replacedBy))) { pos.push(o); grew = true; } });
  }
  return { pr, pos };
}
const P2_KINDS = [[/قدّم|قدم الطلب/, 'req'], [/رفض|ألغى|استُبدل بالأمر|حذف/, 'bad'], [/أوقف|استأنف/, 'hold'], [/وقّع|وقع /, 'sign'], [/اعتمد الطلب/, 'ok'],
  [/أصدر أمر/, 'po'], [/أرفق|المستند/, 'doc'], [/الاستلام/, 'rcv'], [/سداد|مدفوع/, 'pay'], [/سجّل .* بمبلغ|الفوترة/, 'inv']];
const p2kind = a => (P2_KINDS.find(([r]) => r.test(a)) || [0, 'info'])[1];
function p2Events(pr, pos) {
  const ev = [], posNos = new Set(pos.map(o => o.no));
  const add = (t, a, by, src, derived) => { if (!isFinite(t) || !t) return; ev.push({ t, a: String(a || ''), by: by || '', src, derived }); };
  const addD = (t, d, a, by, src) => { add(t || p2ts(d), a, by, src, t ? 1 : 2); };   // 2 = تاريخ بدون وقت
  if (pr) {
    const L = pr.log || [];
    L.forEach(l => { const m = /^أصدر أمر الشراء (\S+)/.exec(l.a || ''); if (m && posNos.has(m[1])) return; add(l.t, l.a, l.by, 'pr'); });
    if (!L.some(l => /قدّم|قدم الطلب/.test(l.a))) addD(pr.createdAt, pr.date, 'قدّم الطلب', pr.requester, 'pr');
    if (pr.decidedAt && !L.some(l => /اعتمد الطلب|رفض الطلب/.test(l.a))) add(pr.decidedAt, pr.status === 'rejected' ? 'رفض الطلب' : 'اعتمد الطلب', '', 'pr', 1);
  }
  pos.forEach(o => {
    const L = o.log || [];
    L.forEach(l => add(l.t, l.a, l.by, o.no));
    if (!L.some(l => /أصدر أمر الشراء/.test(l.a))) addD(o.createdAt, o.date, 'أصدر أمر الشراء', o.buyer, o.no);
    if (o.signedAt && !L.some(l => /وقّع/.test(l.a))) add(o.signedAt, 'اعتمد ووقّع أمر الشراء', o.signedBy, o.no, 1);
    if (o.receipt && !L.some(l => /الاستلام/.test(l.a))) addD(o.receipt.at, o.receipt.date, 'سجّل الاستلام', o.receipt.by, o.no);
  });
  return ev.sort((a, b) => a.t - b.t);
}
function p2Stages(pr, pos, focus) {
  const live = pos.filter(o => o.status !== 'cancelled').sort((a, b) => (b.createdAt || p2ts(b.date) || 0) - (a.createdAt || p2ts(a.date) || 0));
  const o = focus && focus.status !== 'cancelled' ? focus : (live[0] || (focus || null));
  const logT = (x, re) => { const l = (x && x.log || []).find(l => re.test(l.a || '')); return l ? l.t : NaN; };
  const S7 = [];
  const push = (l, st, t, note) => S7.push({ l, st, t: isFinite(t) && t ? t : NaN, note: note || '' });
  // st: done | cur | wait | bad | skip | na | part
  if (pr) push('الطلب', 'done', pr.createdAt || p2ts(pr.date)); else push('الطلب', 'skip', NaN, 'بدون طلب');
  if (!pr) push('الاعتماد', 'skip', NaN, '—');
  else if (pr.status === 'rejected') push('الاعتماد', 'bad', pr.decidedAt || logT(pr, /رفض/), 'مرفوض');
  else if (['approved', 'ordered'].includes(pr.status)) push('الاعتماد', 'done', pr.decidedAt || logT(pr, /اعتمد الطلب/));
  else push('الاعتماد', 'wait');
  const stop = pr && pr.status === 'rejected';
  if (o && !stop) {
    const cancelled = o.status === 'cancelled';
    push('أمر الشراء', cancelled ? 'bad' : 'done', o.createdAt || p2ts(o.date), cancelled ? (o.replacedBy ? 'مستبدل' : 'ملغى') : '');
    const legacySig = !o.signedAt && o.sigs && o.sigs[1] && o.sigs[1].img;
    const procSig = (o.sigs || [])[0] || {};
    push('توقيع المشتريات', PROC.poProcSigned(o) || o.signedAt || legacySig ? 'done' : 'wait', o.procSignedAt || procSig.at || p2ts(procSig.date));
    push('توقيع الاعتماد', o.signedAt || legacySig ? 'done' : 'wait', o.signedAt || (legacySig ? p2ts(o.sigs[1].date) : NaN));
    if (o.receipt) push('الاستلام', 'done', o.receipt.at || p2ts(o.receipt.date));
    else if (['received', 'closed'].includes(o.status)) push('الاستلام', 'done', NaN);
    else push('الاستلام', 'wait', NaN, o.delivery ? 'المطلوب ' + fmtDate(o.delivery) : '');
    const inv = o.inv || [], track = p2fresh(o) || inv.length;
    if (inv.length) push('الفوترة', 'done', Math.min(...inv.map(x => p2ts(x.date) || x.at || Infinity)));
    else push('الفوترة', track ? 'wait' : 'na', NaN, track ? '' : 'قبل بدء التتبع');
    const tot = Number(o.total) || 0, pd = p2paid(o);
    if (inv.length && pd >= tot - 0.5) push('السداد', 'done', Math.max(...inv.filter(x => x.paid).map(x => p2ts(x.paidDate) || x.at || 0)));
    else if (pd > 0) push('السداد', 'part', NaN, 'مدفوع ' + money(pd));
    else push('السداد', track ? 'wait' : 'na', NaN, track ? '' : 'قبل بدء التتبع');
  } else ['أمر الشراء', 'توقيع المشتريات', 'توقيع الاعتماد', 'الاستلام', 'الفوترة', 'السداد'].forEach(l => push(l, stop ? 'skip' : 'wait'));
  // المرحلة الحالية: أول مرحلة منتظرة بعد آخر مرحلة منجزة، ومدة كل مرحلة من اللي قبلها
  let prevT = NaN, curSet = false;
  const stageKey = { 'الاعتماد': 'approval', 'أمر الشراء': 'order', 'توقيع المشتريات': 'signature', 'توقيع الاعتماد': 'signature', 'الاستلام': 'receipt', 'الفوترة': 'invoice', 'السداد': 'payment' };
  S7.forEach(s => {
    if ((s.st === 'done' || s.st === 'bad') && isFinite(s.t)) { if (isFinite(prevT)) s.after = PROC.businessDaysBetween(prevT, s.t); prevT = s.t; }
    else if ((s.st === 'wait' || s.st === 'part') && !curSet && !stop && !(o && o.status === 'cancelled')) {
      curSet = true; s.cur = true;
      const pst = pr ? PROC.prStage(pr) : null;
      const ost = o ? PROC.poStages(o).find(x => x.key === stageKey[s.l]) : null;
      const cur = (pst && pst.key === stageKey[s.l]) ? pst : ost;
      if (cur) { s.since = cur.age; s.late = !!cur.late; s.hold = !!cur.onHold; s.target = cur.target; s.due = cur.due || ''; }
      else if (isFinite(prevT)) s.since = PROC.businessDaysBetween(prevT, Date.now());
    }
  });
  return S7;
}
function p2StageBar(st) {
  return `<ol class="p2st">${st.map(s => {
    const cls = s.st + (s.cur ? ' cur' : '') + (s.late ? ' late' : '') + (s.hold ? ' hold' : '');
    let sub = '';
    if ((s.st === 'done' || s.st === 'bad') && isFinite(s.t)) sub = p2fmtD(s.t) + (s.after != null ? `<i>${s.after <= 0 ? 'نفس اليوم' : 'بعد ' + p2dayTxt(s.after) + ' عمل'}</i>` : '');
    else if (s.st === 'done') sub = 'تم';
    if (s.cur) sub = s.hold ? '⏸ موقوف · العمر مجمّد' : (s.since != null ? (s.since <= 0 ? 'بدأ اليوم' : `العمر ${p2dayTxt(s.since)} عمل`) + (s.target != null ? ` من هدف ${s.target}` : s.due ? ` · الموعد ${s.due}` : '') : 'التالية') + (s.late ? ' · متأخر' : '');
    if (s.note && !s.cur) sub = (sub ? sub + '<i>' : '') + esc(s.note) + (sub ? '</i>' : '');
    else if (s.note && s.cur && !s.hold) sub += `<i>${esc(s.note)}</i>`;
    return `<li class="${cls}"><span class="p2dot"></span><b>${esc(s.l)}</b><small>${sub || '&nbsp;'}</small></li>`; }).join('')}</ol>`;
}
function tlSection(kind, x) {
  if (!S.admin) return typeof logHtml === 'function' ? logHtml(x.log) : '';
  const { pr, pos } = p2Chain(kind, x);
  const ev = p2Events(pr, pos), multi = new Set(ev.map(e => e.src)).size > 1;
  const srcName = s => s === 'pr' ? (pr ? pr.no : 'الطلب') : s;
  let lastDay = '';
  const rows = ev.map(e => {
    const day = p2ymd(new Date(e.t)), head = day !== lastDay ? `<div class="p2day">${esc(p2fmtDay(e.t))}</div>` : ''; lastDay = day;
    return head + `<div class="p2ev k-${p2kind(e.a)}"><span class="p2dot"></span><div><div class="p2a">${esc(e.a)}${multi ? ` <span class="p2src">${esc(srcName(e.src))}</span>` : ''}</div>
      <div class="p2by">${[e.derived === 2 ? '' : p2fmtT(e.t), e.by, e.derived ? 'من تواريخ السجل' : ''].filter(Boolean).map(esc).join(' · ')}</div></div></div>`; }).join('');
  const hold = pr && pr.onHold ? `<div class="p2holdn">⏸ الطلب موقوف مؤقتًا من ${esc(p2fmtD(pr.holdAt))}${p2holdText(pr) ? ' — ' + esc(p2holdText(pr)) : ''}${pr.holdUntil ? ' · تاريخ المتابعة ' + esc(pr.holdUntil) : ''}. عمر المرحلة مجمّد وما يظهر في تنبيهات التأخير لين تستأنفينه، وبعد الاستئناف يكمل العد من عمره قبل الإيقاف.</div>` : '';
  const pst = pr ? PROC.prStage(pr) : null;
  const late = pst && pst.late ? `<div class="dxwarn">${esc(PROC.stageText(pst))}. إكمال الخطوة التالية، أو إيقاف الطلب مؤقتًا عند انتظار شيء.</div>` : '';
  const title = pr ? 'مسار الطلب ' + pr.no : 'مسار أمر الشراء ' + x.no;
  return `<div class="dxbox p2tl nopr"><div class="dxhead"><div><b>${esc(title)}</b><div class="dxsub">${pos.length ? (pos.length === 1 ? 'أمر شراء مرتبط' : pos.length === 2 ? 'أمرا شراء مرتبطان' : pos.length + ' أوامر شراء مرتبطة') + ' · ' : ''}${ev.length <= 10 && ev.length > 2 ? ev.length + ' أحداث' : ev.length === 2 ? 'حدثان' : ev.length + ' حدث'}، من الأقدم للأحدث</div></div></div>
    ${hold}${late}${p2StageBar(p2Stages(pr, pos, kind === 'po' ? x : null))}
    <div class="p2evs">${rows || '<div class="dxsub">ما فيه أحداث مسجلة.</div>'}</div></div>`;
}

/* ---------- الإيقاف المؤقت ---------- */
function p2HoldBtns(p) {
  if (!S.admin || !['new', 'approved'].includes(p.status)) return '';
  return p.onHold ? `<button class="sbtn sbtn-outline" data-p2="resume" data-id="${esc(p.id)}">▶ استئناف الطلب</button>`
    : `<button class="sbtn sbtn-outline" data-p2="hold" data-id="${esc(p.id)}">⏸ إيقاف مؤقت</button>`;
}
function p2HoldDlg(p) {
  closeSign();
  const w = document.createElement('div'); w.id = 'signov'; w.className = 'signov';
  w.innerHTML = `<div class="signcard"><h2>إيقاف الطلب مؤقتًا</h2>
   <div class="signsum"><div><span>الطلب</span><b>${esc(PROC.displayNo(p))}</b></div><div><span>مقدّم الطلب</span><b>${esc(p.requester || '—')}</b></div></div>
   <label class="signlbl">سبب الإيقاف</label><select id="hd-c" class="signname">
     <option value="">— بدون تحديد —</option><option>بانتظار عرض سعر</option><option>بانتظار اعتماد</option>
     <option>بانتظار ميزانية</option><option>بانتظار مواصفات</option><option>بانتظار مورد</option><option>أخرى</option></select>
   <label class="signlbl">تفاصيل إضافية (اختياري)</label><textarea id="hd-r" class="signname" style="min-height:60px;font-size:15px" placeholder="مثال: عرض السعر الثاني من المورد"></textarea>
   <label class="signlbl">تاريخ متابعة اختياري</label><input id="hd-u" type="date" class="signname">
   <p class="signnote">الطلب يبقى بحالته، ويطلع من تنبيهات التأخير لين تستأنفينه. عمر المرحلة بأيام العمل يتجمّد عند الإيقاف، وبعد الاستئناف يكمل من العمر نفسه لا من الصفر. والإيقاف والاستئناف ينسجلون في مسار الطلب.</p>
   <div class="signact"><button class="sbtn sbtn-purple" id="hd-ok">إيقاف</button><button class="sbtn sbtn-outline" id="hd-x">إلغاء</button></div></div>`;
  document.body.appendChild(w);
  document.getElementById('hd-x').onclick = closeSign;
  document.getElementById('hd-ok').onclick = async () => {
    const c = document.getElementById('hd-c').value, r = document.getElementById('hd-r').value.trim(),
      u = document.getElementById('hd-u').value, btn = document.getElementById('hd-ok'); btn.disabled = true;
    const st = PROC.prStage(p);
    await prAct(p, { onHold: true, holdAt: Date.now(), holdBy: actor(), holdReasonCategory: c, holdReason: r, holdUntil: u,
      holdStage: st ? st.key : '', holdAgeDays: st && st.age != null ? st.age : 0 },
      'أوقف الطلب مؤقتًا' + ([c, r].filter(Boolean).length ? ' — ' + [c, r].filter(Boolean).join(' — ') : '') + (u ? ' · متابعة ' + u : ''));
    closeSign(); toast('انوقف الطلب مؤقتًا');
  };
  setTimeout(() => { const t = document.getElementById('hd-c'); if (t) t.focus(); }, 50);
}

/* =====================================================================
   3) الفلاتر المتقدمة
   ===================================================================== */
const P2F_KEY = 'vc_p2_filters';
S.f2 = (() => { try { const v = JSON.parse(localStorage.getItem(P2F_KEY) || 'null'); if (v && typeof v === 'object') return { pr: v.pr || {}, po: v.po || {} }; } catch (e) {} return { pr: {}, po: {} }; })();
const p2fSave = () => { try { localStorage.setItem(P2F_KEY, JSON.stringify(S.f2)); } catch (e) {} };
const P2_PER = [['', 'كل الفترات'], ['m', 'هذا الشهر'], ['pm', 'الشهر الماضي'], ['q', 'هذا الربع'], ['y', 'هذه السنة'], ['c', 'فترة محددة…']];
const P2_FLAGS = {
  pr: [['today', 'الجديدة اليوم', p => PROC.isNewToday(p)], ['late', 'تجاوز هدف المرحلة (أيام عمل)', p => p2isLate(p)], ['hold', 'موقوف مؤقتًا', p => !!p.onHold], ['nopo', 'معتمد بدون أمر شراء', p => p.status === 'approved']],
  po: [['noq', 'بدون عرض سعر', o => o.status !== 'cancelled' && p2fresh(o) && !PROC.hasQuoteExemption(o) && !p2hasQuote(o)],
    ['nosig', 'بدون توقيع', o => PROC.poStages(o).some(x => x.key === 'signature')],
    ['noinv', 'مستلم بدون فاتورة', o => PROC.poStages(o).some(x => x.key === 'invoice')],
    ['due', 'عليه متبقٍ للسداد', o => o.status !== 'cancelled' && p2fresh(o) && (Number(o.total) || 0) - p2paid(o) > 0.5],
    ['match', 'مطابقة تحتاج مراجعة', o => PROC.matchFollowIssues(o, S.pos).length > 0],
    ['late', 'استلام متأخر', o => PROC.poStages(o).some(x => x.key === 'receipt' && x.late)]]
};
function p2Range(f) {
  const n = new Date(), y = n.getFullYear(), m = n.getMonth();
  const r = (a, b) => [p2ymd(a), p2ymd(b)];
  switch (f.per) {
    case 'm': return r(new Date(y, m, 1), new Date(y, m + 1, 0));
    case 'pm': return r(new Date(y, m - 1, 1), new Date(y, m, 0));
    case 'q': { const q = Math.floor(m / 3) * 3; return r(new Date(y, q, 1), new Date(y, q + 3, 0)); }
    case 'y': return r(new Date(y, 0, 1), new Date(y, 11, 31));
    case 'c': return [f.from || '', f.to || ''];
    default: return ['', ''];
  }
}
const p2num = v => { const x = Number(p2dig(v).replace(/[,،\s]/g, '')); return v === '' || v == null || !isFinite(x) ? null : x; };
function p2Match(kind, x, f, skipFlags) {
  if (f.st && x.status !== f.st) return false;
  if (f.dept && ((window.PROC && PROC.deptName) ? PROC.deptName(x.dept) : (x.dept || '')) !== ((window.PROC && PROC.deptName) ? PROC.deptName(f.dept) : f.dept)) return false; // BD وتطوير الأعمال إدارة واحدة في الفلتر
  const [a, b] = p2Range(f), d = fmtDate(x.date);
  if (a && !(d >= a)) return false;
  if (b && !(d <= b)) return false;
  if (kind === 'po') {
    if (f.ven && p2n(x.vendorName) !== p2n(f.ven) && !p2n(x.vendorName).includes(p2n(f.ven))) return false;
    const mn = p2num(f.min), mx = p2num(f.max), t = Number(x.total) || 0;
    if (mn != null && t < mn) return false;
    if (mx != null && t > mx) return false;
  }
  if (f.q) {
    const q = p2n(f.q);
    const hay = kind === 'pr' ? [PROC.displayNo(x), x.no, x.number, x.prNo, x.requester, x.dept, x.purpose, x.poNo, ...(x.items || []).map(i => i.name + ' ' + (i.note || ''))]
      : [PROC.displayNo(x), x.no, x.number, x.poNumber, x.vendorName, x.vendorVAT, x.prNo, x.dept, x.quote, x.buyer, ...(x.items || []).map(i => i.desc), ...(x.inv || []).map(i => i.no)];
    if (!q.split(' ').every(w => hay.some(h => p2n(h).includes(w)))) return false;
  }
  if (!skipFlags && f.fl && f.fl.length) { const fs = P2_FLAGS[kind].filter(([k]) => f.fl.includes(k)); if (fs.length && !fs.some(([, , fn]) => fn(x))) return false; }
  return true;
}
function p2List(kind) { const f = S.f2[kind] || {}; return (kind === 'pr' ? S.prs : S.pos).filter(x => p2Match(kind, x, f)); }
const p2Active = f => !!(f.q || f.st || f.dept || f.per || f.ven || f.min || f.max || (f.fl && f.fl.length));

function p2PrTable(list) {
  if (window.POUI && POUI.prTable) return POUI.prTable(list, p => { const ev = typeof evalOf === 'function' ? evalOf(p.id) : null; return ev ? `<b title="${esc(PROC.evalSummary(ev))}" class="po2-ev">${esc(PROC.evalStars(ev.overall))} <span class="num">${ev.overall}/5</span></b>` : p.evalReady ? '<span class="po2-unset">بانتظار التقييم</span>' : '—'; });   // القائمة الموحدة (po-ui.js): النجوم بس، والتفاصيل عند التمرير وداخل الطلب
  if (!list.length) return '<div class="empty">ما فيه طلبات تطابق الفلاتر.</div>';
  return `<div class="tw vc-wide-table" tabindex="0" aria-label="جدول قابل للتمرير أفقيًا"><table><tr><th>رقم الطلب</th><th>التاريخ</th><th>مقدّم الطلب</th><th>القسم</th><th>الغرض</th><th>الأصناف</th><th>الحالة</th><th>تقييم الموظف</th></tr>` +
    list.map(p => `<tr class="click" data-pr="${esc(p.id)}"><td><b>${esc(PROC.displayNo(p))}</b></td><td>${fmtDate(p.date)}</td><td>${esc(p.requester)}</td><td>${esc(p.dept)}</td><td>${esc((p.purpose || '').slice(0, 60))}</td><td>${(p.items || []).length}</td>
      <td class="nw">${stBadge(PR_ST, p.status)}${(() => { const st = PROC.prStage(p); return st ? ` <span class="p2tag ${st.onHold ? 'hold' : st.late ? 'late' : ''}">${esc(PROC.stageText(st))}</span>` : ''; })()}</td><td class="nw">${(() => { const ev = typeof evalOf === 'function' ? evalOf(p.id) : null; return ev ? `<b>${esc(PROC.evalSummary(ev))}</b>` : p.evalReady ? 'بانتظار التقييم' : '—'; })()}</td></tr>`).join('') + '</table></div>';
}
function p2Results(kind) {
  const list = p2List(kind), f = S.f2[kind] || {};
  let sum = '';
  if (kind === 'pr') sum = `${p2cnt(list.length, 'طلب', 'طلبان', 'طلبات').replace(/^طلب$/, '1 طلب')}${p2Active(f) ? ' من ' + S.prs.length : ''}`;
  else { const live = list.filter(o => o.status !== 'cancelled' && !o.isGroup); sum = `${p2cnt(list.length, 'أمر', 'أمران', 'أوامر').replace(/^أمر$/, '1 أمر')}${p2Active(f) ? ' من ' + S.pos.length : ''} · المجموع ${money(live.reduce((a, o) => a + (Number(o.total) || 0), 0))} ر.س شامل الضريبة${live.length < list.length ? ' (بدون الملغاة)' : ''}`; }
  return `<div class="p2sum">${sum}</div>` + (kind === 'pr' ? p2PrTable(list) : poTable(list));
}
function p2Flags(kind) {
  const f = S.f2[kind] || {}, base = (kind === 'pr' ? S.prs : S.pos).filter(x => p2Match(kind, x, f, true));
  return `<span class="p2fl">يحتاج إجراء</span>` + P2_FLAGS[kind].map(([k, l, fn]) => `<button type="button" class="chip ${(f.fl || []).includes(k) ? 'on' : ''}" data-p2fl="${k}">${esc(l)} <span class="p2cn">${base.filter(fn).length}</span></button>`).join('')
    + `<span class="sp"></span>${p2Active(f) ? '<button type="button" class="sbtn sbtn-outline sm" data-p2="fclear">مسح الفلاتر</button>' : ''}`
    + (kind === 'po' ? '<span class="p2hint2">عرض السعر والتوقيع والفوترة والسداد تُحسب للأوامر من 8 ديسمبر 2026، تاريخ بدء تسجيلها في النظام</span>' : '');
}
function p2View(kind) {
  const ratings = S.admin && !S.ro ? '<button type="button" class="sbtn sbtn-outline" id="x-evals">تقرير التقييمات · كل الفترات (Excel)</button>' : '';
  const f = S.f2[kind] || (S.f2[kind] = {});
  const data = kind === 'pr' ? S.prs : S.pos;
  const depts = [...new Set([...DEPTS_PO, ...data.map(x => (window.PROC && PROC.deptName) ? PROC.deptName(x.dept) : x.dept).filter(Boolean)])];
  const sel = (k, first, opts) => `<select data-f="${k}" aria-label="${esc(first)}"><option value="">${esc(first)}</option>${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(f[k] || '') === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const vendors = kind === 'po' ? [...new Set(S.pos.map(o => String(o.vendorName || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar')) : [];
  const bar = `<div class="p2f" id="f2-bar" data-kind="${kind}">
    <div class="p2frow"><input type="search" class="p2q" data-f="q" value="${esc(f.q || '')}" placeholder="${kind === 'pr' ? 'بحث برقم الطلب أو مقدّم الطلب أو الصنف' : 'بحث برقم الأمر أو المورد أو الصنف أو رقم الفاتورة'}" aria-label="بحث">
      ${sel('st', 'كل الحالات', Object.entries(kind === 'pr' ? PR_ST : PO_ST))}${sel('dept', 'كل الأقسام', depts.map(d => [d, d]))}
      ${kind === 'po' ? `<input data-f="ven" list="p2-vl" value="${esc(f.ven || '')}" placeholder="كل الموردين" aria-label="المورد"><datalist id="p2-vl">${vendors.map(v => `<option value="${esc(v)}">`).join('')}</datalist>` : ''}
      <select data-f="per" aria-label="الفترة">${P2_PER.map(([v, l]) => `<option value="${v}" ${(f.per || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      ${f.per === 'c' ? `<span class="p2rng"><input type="date" data-f="from" value="${esc(f.from || '')}" aria-label="من"><span>إلى</span><input type="date" data-f="to" value="${esc(f.to || '')}" aria-label="إلى"></span>` : ''}
      ${kind === 'po' ? `<span class="p2rng"><input data-f="min" inputmode="decimal" value="${esc(f.min || '')}" placeholder="المبلغ من" aria-label="المبلغ من"><span>–</span><input data-f="max" inputmode="decimal" value="${esc(f.max || '')}" placeholder="إلى" aria-label="المبلغ إلى"></span>` : ''}</div>
    <div class="p2frow" id="f2-flags">${p2Flags(kind)}</div></div>`;
  const head = kind === 'pr' ? (window.POUI ? POUI.head('طلبات الشراء', '<a class="sbtn sbtn-purple" href="#new">＋ طلب شراء جديد</a>', ['<button type="button" id="x-pr">تصدير Excel</button>', ratings])
      : `<div class="row"><h2 style="margin:0">جميع طلبات الشراء</h2><span class="sp"></span><button class="sbtn sbtn-outline" id="x-pr">⬇ تصدير Excel</button>${ratings}</div>`)
    : window.POUI ? POUI.head('أوامر الشراء', '<button class="sbtn sbtn-purple" id="po-blank">＋ أمر شراء جديد</button>',
        ['<button type="button" id="x-po">تصدير Excel</button>', ratings, ...(S.ro ? [] : ['<button type="button" data-p2="group">تجميع في أمر واحد</button>'])])   // رأس موحد: إجراء رئيسي واحد والباقي في «المزيد» (po-ui.js)
    : `<div class="row"><h2 style="margin:0">أوامر الشراء</h2><span class="sp"></span><button class="sbtn sbtn-outline" id="x-po">⬇ تصدير Excel</button>${ratings}${S.ro ? '' : '<button class="sbtn sbtn-outline" data-p2="group">تجميع في أمر واحد</button>'}<button class="sbtn sbtn-purple" id="po-blank">＋ أمر شراء جديد</button></div>`;
  const fresh = kind === 'pr' ? PROC.newToday(S.prs) : [];
  const freshCard = fresh.length ? `<div class="panel vc-new-card"><div class="row"><span class="vc-orbit-alert" aria-hidden="true"><span class="vc-orbit"><span class="vc-dot"></span><span class="vc-sat"></span></span><span class="vc-orbit-label">طلبات جديدة اليوم</span><span class="vc-count">${fresh.length}</span></span><span class="sp"></span><span class="p2hint2">وصلت اليوم ولم تُفتح بعد؛ فتح الطلب ينقص العداد</span></div><div class="vc-new-list">${fresh.map(p => `<button type="button" class="vc-new-row" data-pr="${esc(p.id)}"><b>${esc(PROC.displayNo(p))}</b><span>${esc(p.dept || '—')}</span><span class="vc-new-meta">وصل ${esc(fmtDT(p.createdAt))}</span><span class="vc-new-open">فتح الطلب</span></button>`).join('')}</div></div>` : '';
  return freshCard + `<div class="panel">${head}${bar}<div id="f2-res">${p2Results(kind)}</div></div>`;
}
/* تحديث النتائج فقط (بدون إعادة رسم شريط الفلاتر عشان ما تنقطع الكتابة) */
function p2Refresh() {
  const bar = document.getElementById('f2-bar'), res = document.getElementById('f2-res'); if (!bar || !res) return;
  const kind = bar.dataset.kind;
  res.innerHTML = p2Results(kind);
  const fl = document.getElementById('f2-flags'), fh = p2Flags(kind); if (fl && fl.innerHTML !== fh) fl.innerHTML = fh;   // ما نعيد رسم الأزرار إذا ما تغيرت عشان ما تضيع الضغطة
  res.querySelectorAll('[data-pr]').forEach(r => r.onclick = () => openPR(r.dataset.pr));
  res.querySelectorAll('[data-po]').forEach(r => r.onclick = () => openPO(r.dataset.po));
}
let p2T = null;
const p2Full = () => { const ae = document.activeElement; if (ae && ae.blur) ae.blur(); render(); };   // إعادة رسم الصفحة كاملة (شريط الفلاتر معها)
document.addEventListener('input', e => {
  const el = e.target, bar = el.closest && el.closest('#f2-bar'); if (!bar || !el.dataset.f) return;
  const f = S.f2[bar.dataset.kind]; f[el.dataset.f] = el.value; p2fSave();
  clearTimeout(p2T); p2T = setTimeout(p2Refresh, 120);
});
document.addEventListener('change', e => {
  const el = e.target, bar = el.closest && el.closest('#f2-bar'); if (!bar || !el.dataset.f) return;
  const f = S.f2[bar.dataset.kind]; f[el.dataset.f] = el.value; p2fSave();
  if (el.tagName === 'SELECT') p2Full();   // الفترة المحددة تحتاج تظهر خانتي التاريخ. الخانات النصية تتحدث مع الكتابة (input)
});

/* ---------- الأزرار (تفويض واحد) ---------- */
document.addEventListener('click', e => {
  const fl = e.target.closest('[data-p2fl]');
  if (fl) { const bar = fl.closest('#f2-bar'); if (!bar) return; const f = S.f2[bar.dataset.kind], k = fl.dataset.p2fl;
    f.fl = (f.fl || []).includes(k) ? f.fl.filter(x => x !== k) : [...(f.fl || []), k]; p2fSave(); p2Full(); return; }
  const b = e.target.closest('[data-p2]'); if (!b) return;
  const a = b.dataset.p2;
  if (a === 'group') openGroupPO();
  else if (a === 'vsave') p2VendorSave();
  else if (a === 'fclear') { const bar = b.closest('#f2-bar'); if (bar) { S.f2[bar.dataset.kind] = {}; p2fSave(); p2Full(); } }
  else if (a === 'hold') { const p = S.prs.find(x => x.id === b.dataset.id); if (p) p2HoldDlg(p); }
  else if (a === 'resume') { const p = S.prs.find(x => x.id === b.dataset.id); if (p) prAct(p, { onHold: false, resumedAt: Date.now(), holdUntil: '' }, 'استأنف الطلب بعد الإيقاف المؤقت').then(() => toast('استُؤنف الطلب')); }
});


/* =====================================================================
   4) تجميع أوامر الشراء الشهري: أوامر حالية مسجلة أصلًا تُفلتر بالمورد
   والشهر وتُحدد مباشرة، ومعاينة قبل الحفظ، ثم أمر مجمّع برقم مستقل
   من قالب أمر الشراء الحالي. الأصلية تبقى بأرقامها ومرفقاتها واستلامها،
   والقيمة تُحتسب مرة واحدة من الأصلية في اللوحة والتقارير.
   ===================================================================== */
let GRP = null;
function grpVendors() {
  return [...new Set(S.pos.filter(o => !o.isGroup).map(o => String(o.vendorName || '').trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'ar'));
}
function grpCandidates() {
  if (!GRP) return [];
  return S.pos.filter(o => PROC.vendorKey(o.vendorName) === PROC.vendorKey(GRP.vendor)
    && String(o.date || '').slice(0, 7) === GRP.month)
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
}
function grpSelected() {
  const ids = new Set(GRP ? GRP.sel : []);
  return grpCandidates().filter(o => ids.has(o.id) && PROC.groupEligible(o, GRP.vendor));
}
function grpRender() {
  const w = document.getElementById('grpov'); if (!w || !GRP) return;
  const cands = grpCandidates(), sel = grpSelected(), t = PROC.groupTotals(sel);
  const rows = cands.map(o => {
    const reason = PROC.groupBlockReason(o, GRP.vendor);
    const items = (o.items || []).map(i => `${esc(i.desc)} × ${esc(i.qty)}`).join('، ') || '—';
    return `<tr><td><input type="checkbox" data-grp="${esc(o.id)}" ${GRP.sel.includes(o.id) ? 'checked' : ''} ${reason ? 'disabled' : ''} aria-label="تحديد ${esc(PROC.displayNo(o))}"></td>
      <td><b>${esc(PROC.displayNo(o))}</b><div class="dxsub">${esc(fmtDate(o.date))} · ${esc(o.dept || '—')}</div></td>
      <td>${items}</td><td class="nw">${money(o.total)} ر.س</td>
      <td class="nw">${reason ? `<span class="p2tag late">${esc(reason)}</span>` : '<span class="p2tag">مؤهل</span>'}</td></tr>`;
  }).join('');
  const preview = sel.length ? `<div class="dxbox" style="margin-top:12px"><div class="dxhead"><b>معاينة الأمر المجمّع قبل الحفظ</b><span class="dxsub">${sel.length} أوامر أصلية · ${esc(GRP.vendor)} · ${esc(GRP.month)}</span></div>
    <div class="tbl-wrap"><table class="dxt"><thead><tr><th>الأمر الأصلي</th><th>البنود</th><th>المبلغ شامل الضريبة</th></tr></thead><tbody>
    ${sel.map(o => `<tr><td><b>${esc(PROC.displayNo(o))}</b></td><td>${(o.items || []).map(i => `${esc(i.desc)} × ${esc(i.qty)} ${esc(i.unit || '')} @ ${money(i.price)}`).join('<br>') || '—'}</td><td class="nw">${money(o.total)} ر.س</td></tr>`).join('')}
    <tr><td colspan="2"><b>الإجمالي شامل الضريبة</b><div class="dxsub">قبل الضريبة ${money(t.afterDisc)} · الضريبة ${money(t.vat)}</div></td><td class="nw"><b>${money(t.total)} ر.س</b></td></tr>
    </tbody></table></div></div>` : '<p class="signnote">تحديد أمرين مؤهلين على الأقل لعرض المعاينة.</p>';
  w.innerHTML = `<div class="signcard wide"><h2>تجميع أوامر الشراء في أمر واحد</h2>
    <p class="signnote">الأوامر الحالية المسجلة أصلًا، دون إعادة إدخال أو تغيير أرقامها أو مرفقاتها أو بيانات استلامها. الملغاة والمسددة والمجمّعة سابقًا وذات الدفعة الجزئية مستبعدة.</p>
    <div class="g2"><div class="field"><label>المورد</label><select id="grp-ven" class="signname">${grpVendors().map(v => `<option ${v === GRP.vendor ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></div>
    <div class="field"><label>الشهر</label><input id="grp-mon" type="month" class="signname" value="${esc(GRP.month)}"></div></div>
    <div class="tbl-wrap" style="margin-top:12px"><table class="dxt"><thead><tr><th></th><th>الأمر</th><th>البنود</th><th>المبلغ</th><th>الأهلية</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="5">لا توجد أوامر لهذا المورد في هذا الشهر.</td></tr>'}</tbody></table></div>
    ${preview}
    <div class="signact"><button class="sbtn sbtn-purple" id="grp-ok" ${sel.length < 2 || GRP.busy ? 'disabled' : ''}>${GRP.busy ? 'جارٍ الإنشاء…' : 'تأكيد وإنشاء الأمر المجمّع'}</button>
    <button class="sbtn sbtn-outline" id="grp-x">إلغاء</button></div></div>`;
  document.getElementById('grp-ven').onchange = e => { GRP.vendor = e.target.value; GRP.sel = []; grpRender(); };
  document.getElementById('grp-mon').onchange = e => { GRP.month = e.target.value; GRP.sel = []; grpRender(); };
  w.querySelectorAll('[data-grp]').forEach(c => c.onchange = () => {
    GRP.sel = c.checked ? [...GRP.sel, c.dataset.grp] : GRP.sel.filter(id => id !== c.dataset.grp); grpRender();
  });
  document.getElementById('grp-x').onclick = () => { GRP = null; w.remove(); };
  const ok = document.getElementById('grp-ok'); if (ok) ok.onclick = grpCreate;
}
function openGroupPO() {
  if (!S.admin || S.ro) { toast('التجميع لمحرري المشتريات'); return; }
  const vendors = grpVendors();
  GRP = { vendor: vendors.find(v => /ايزي|إيزي|easy/i.test(v)) || vendors[0] || '', month: today().slice(0, 7), sel: [], busy: false };
  let w = document.getElementById('grpov');
  if (!w) { w = document.createElement('div'); w.id = 'grpov'; w.className = 'signov'; document.body.appendChild(w); }
  grpRender();
}
async function grpCreate() {
  const sel = grpSelected();
  if (sel.length < 2 || GRP.busy) return;
  GRP.busy = true; grpRender();
  const first = sel[0], t = PROC.groupTotals(sel), now = Date.now();
  const depts = [...new Set(sel.map(o => o.dept).filter(Boolean))];
  const cats = [...new Set(sel.map(o => o.cat).filter(Boolean))];
  const breakdown = {};
  sel.forEach(o => { const k = PROC.deptName(o.dept) || 'غير محدد'; breakdown[k] = (breakdown[k] || 0) + (Number(o.total) || 0); });
  const doc = {
    prId: '', prNo: sel.map(o => o.prNo).filter(Boolean).join('، '), date: today(), company: 'شركة قيمة المالية',
    buyer: actor(), delivery: sel.map(o => o.delivery).filter(Boolean).sort().slice(-1)[0] || '',
    dept: depts.length === 1 ? depts[0] : 'إدارات متعددة', cat: cats.length === 1 ? cats[0] : '',
    terms: first.terms || '', method: first.method || '',
    vendorName: GRP.vendor, vendorVAT: first.vendorVAT || '', vendorContact: first.vendorContact || '',
    vendorPhone: first.vendorPhone || '', vendorEmail: first.vendorEmail || '', quote: '', address: first.address || '',
    items: PROC.groupItems(sel), discountPct: 0, sub: t.sub, discAmt: t.discAmt, afterDisc: t.afterDisc, vat: t.vat, total: t.total,
    notes: 'أمر مجمّع شهري ' + GRP.month + ' عن الأوامر: ' + sel.map(o => PROC.displayNo(o)).join('، '),
    sigs: [{ name: '', date: '', img: '' }, { name: '', date: '', img: '' }],
    isGroup: true, groupMonth: GRP.month, groupedPoIds: sel.map(o => o.id),
    groupedPoNos: sel.map(o => PROC.displayNo(o)), deptBreakdown: breakdown,
    status: 'issued', createdAt: now,
    log: [{ t: now, by: actor(), a: 'أُنشئ تجميعًا شهريًا عن ' + sel.length + ' أوامر: ' + sel.map(o => PROC.displayNo(o)).join('، ') }]
  };
  try {
    /* التحقق داخل المعاملة نفسها: أمر سبق تجميعه أو تغيّرت حالته يوقف الإنشاء كاملًا */
    const no = await PROC.createNumbered(S.db, 'po', () => doc, {
      prepare: async tx => {
        const snaps = [];
        for (const o of sel) {
          const snap = await tx.get(S.db.doc('po/' + o.id));
          if (!snap.exists) throw new Error('الأمر ' + PROC.displayNo(o) + ' غير موجود؛ لم يُنشأ التجميع.');
          const cur = { id: o.id, ...snap.data() };
          const reason = PROC.groupBlockReason(cur, GRP.vendor);
          if (reason) throw new Error('الأمر ' + PROC.displayNo(cur) + ' لم يعد مؤهلًا (' + reason + ')؛ لم يُنشأ التجميع.');
          snaps.push(cur);
        }
        return snaps;
      },
      commit: (tx, no, snaps) => {
        snaps.forEach(cur => tx.update(S.db.doc('po/' + cur.id), {
          groupedInto: no, groupedAt: now,
          log: [...(cur.log || []), { t: now, by: actor(), a: 'ضمن التجميع الشهري ' + no }]
        }));
      }
    });
    GRP = null;
    const w = document.getElementById('grpov'); if (w) w.remove();
    toast('صدر الأمر المجمّع ' + no);
    S.ov = { type: 'po', id: no }; go('orders'); updateOverlay();
  } catch (err) {
    GRP.busy = false; grpRender();
    toast('تعذّر التجميع: ' + ((err && err.message) || (err && err.code) || 'خطأ'));
  }
}

/* ---------- التنسيق ---------- */
(function () {
  const css = `
.p2vf{position:relative}
.p2sug{position:absolute;inset-inline:0;top:100%;z-index:30;background:#fff;border:1px solid #E2DDEE;border-radius:12px;box-shadow:0 12px 28px rgba(40,20,90,.16);margin-top:4px;max-height:300px;overflow:auto;padding:4px}
.p2opt{display:block;width:100%;text-align:right;background:none;border:0;border-radius:8px;padding:8px 10px;cursor:pointer;font:inherit}
.p2opt b{display:block;font-size:13px;color:#1c1630}.p2opt span{display:block;font-size:11.5px;color:#6E6787}
.p2opt:hover,.p2opt.on{background:#F3F1F9}
.p2hint{color:#9A6410;font-size:11.5px;margin-top:3px}
.p2vbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px;background:#F7F6FB;border-radius:10px;padding:8px 12px;font-size:12.5px;color:#4a4361}
.p2ok{color:#1B6E45;font-weight:700}
.capturing .p2vbar,.capturing .p2hint,.capturing .p2sug{display:none!important}
.p2st{list-style:none;margin:6px 0 14px;padding:0;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;counter-reset:s}
.p2st li{position:relative;padding-top:20px;text-align:center;font-size:12px;min-width:0}
.p2st li::before{content:"";position:absolute;top:7px;inset-inline-start:-50%;width:100%;height:3px;background:#E6E2F0}
.p2st li:first-child::before{display:none}
.p2st li.done::before,.p2st li.bad::before{background:#6B4FC8}
.p2st .p2dot{position:absolute;top:1px;inset-inline-start:calc(50% - 8px);width:16px;height:16px;border-radius:50%;background:#fff;border:3px solid #D6D0E6;z-index:1}
.p2st li.done .p2dot{background:#6B4FC8;border-color:#6B4FC8}
.p2st li.bad .p2dot{background:#C2352B;border-color:#C2352B}
.p2st li.part .p2dot{background:linear-gradient(90deg,#6B4FC8 50%,#fff 50%);border-color:#6B4FC8}
.p2st li.cur .p2dot{border-color:#6B4FC8;box-shadow:0 0 0 4px rgba(107,79,200,.18)}
.p2st li.cur.late .p2dot{border-color:#C2352B;box-shadow:0 0 0 4px rgba(194,53,43,.18)}
.p2st li.cur.hold .p2dot{border-color:#B07A12;box-shadow:0 0 0 4px rgba(176,122,18,.2)}
.p2st b{display:block;font-size:12.5px;color:#1c1630}
.p2st li.skip b,.p2st li.na b,.p2st li.wait:not(.cur) b{color:#9a93b0}
.p2st small{display:block;color:#6E6787;font-size:11px;line-height:1.5}
.p2st small i{display:block;font-style:normal;color:#8a83a3}
.p2st li.late small{color:#C2352B;font-weight:700}.p2st li.hold small{color:#9A6410;font-weight:700}.p2st li.bad small{color:#C2352B}
.p2evs{border-top:1px solid #ECE9F3;padding-top:6px}
.p2day{font-size:12px;font-weight:700;color:#6E6787;margin:12px 0 4px}
.p2ev{display:flex;gap:10px;align-items:flex-start;padding:5px 0;position:relative}
.p2ev .p2dot{flex:none;width:10px;height:10px;border-radius:50%;margin-top:6px;background:#B9B2CF}
.p2ev.k-req .p2dot,.p2ev.k-po .p2dot{background:#6B4FC8}.p2ev.k-ok .p2dot,.p2ev.k-rcv .p2dot,.p2ev.k-pay .p2dot{background:#1B6E45}
.p2ev.k-sign .p2dot{background:#3E2C82}.p2ev.k-bad .p2dot{background:#C2352B}.p2ev.k-hold .p2dot{background:#B07A12}.p2ev.k-doc .p2dot,.p2ev.k-inv .p2dot{background:#5B8DB8}
.p2a{font-size:13px}.p2by{font-size:11.5px;color:#6E6787}
.p2src{display:inline-block;background:#EFEBFB;color:#4B33A8;border-radius:99px;padding:0 8px;font-size:11px;font-weight:700;margin-inline-start:4px}
.p2holdn{background:#FFF6E0;color:#7A4E07;border-radius:10px;padding:8px 12px;font-size:13px;margin:6px 0 10px}
.p2tag{display:inline-block;border-radius:99px;padding:1px 8px;font-size:11px;font-weight:700;margin-inline-start:4px}
.p2tag.hold{background:#FFF1D6;color:#8A5A0B}.p2tag.late{background:#FDECEA;color:#B42318}
.p2f{background:#F7F6FB;border-radius:12px;padding:10px 12px;margin:12px 0}
.p2frow{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.p2frow+.p2frow{margin-top:8px}.p2frow.in{margin:0}
.p2f input,.p2f select{border:1px solid #E2DDEE;border-radius:10px;padding:7px 10px;font:inherit;font-size:13px;background:#fff;min-width:0}
.p2f .p2q{flex:1 1 240px}
.p2f input[data-f=ven]{width:160px}.p2f input[data-f=min],.p2f input[data-f=max]{width:96px}
.p2rng{display:inline-flex;gap:6px;align-items:center;font-size:12px;color:#6E6787}
.p2fl{font-size:12px;font-weight:700;color:#6E6787}
.p2f .chip{font-size:12.5px;padding:3px 12px}
.p2cn{display:inline-block;min-width:18px;border-radius:99px;background:#EFEBFB;color:#4B33A8;font-size:11px;padding:0 5px;text-align:center}
.p2f .chip.on .p2cn{background:rgba(255,255,255,.25);color:#fff}
.p2hint2{flex-basis:100%;font-size:11px;color:#8a83a3}
.p2sum{font-size:12.5px;color:#6E6787;margin:4px 0 8px}
@media(max-width:760px){.p2st{grid-template-columns:repeat(4,minmax(0,1fr));row-gap:14px}.p2st li:nth-child(5)::before{display:none}}
@media print{.p2tl,.p2f{display:none!important}}`;
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
})();
