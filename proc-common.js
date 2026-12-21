/* تعريفات مشتركة لمسار المشتريات في مدار قيمة ومكتب المشتريات.
   السجلات القديمة تبقى بأرقامها الأصلية؛ الترقيم المتسلسل للجديدة فقط. */
(function (global) {
  'use strict';

  const PR_ST = Object.freeze({ new: 'جديد', approved: 'معتمد', rejected: 'مرفوض', ordered: 'صدر أمر شراء' });
  const PO_ST = Object.freeze({ issued: 'قيد الانتظار', received: 'تم الاستلام', closed: 'مغلق', cancelled: 'ملغى' });

  function displayNo(record) {
    if (!record) return '';
    const fields = ['no', 'number', 'prNo', 'poNumber', 'prNumber', 'id'];
    for (const field of fields) {
      const value = record[field];
      if (value != null && String(value).trim()) return String(value).trim();
    }
    return '';
  }

  function link(kind, id) {
    const hash = kind === 'po' ? 'orders' : 'requests';
    return 'index.html?' + kind + '=' + encodeURIComponent(id || '') + '#' + hash;
  }

  function formatNumber(kind, year, seq) {
    const prefix = kind === 'po' ? 'PO' : 'PR';
    return prefix + '-' + year + '-' + String(seq).padStart(4, '0');
  }

  function counterId(kind, year) {
    return (kind === 'po' ? 'po' : 'pr') + '-' + year;
  }

  function numberingError(message) {
    const error = new Error(message);
    error.code = 'proc-numbering';
    return error;
  }

  /*
   * يخصّص الرقم وينشئ السجل في Transaction واحدة.
   * build(no, prepared) يرجع بيانات السجل، وprepare(tx, no) للقراءات والتحقق
   * قبل أي كتابة، وcommit(tx, no, prepared) لأي تحديث مرتبط في نفس العملية.
   */
  async function createNumbered(db, kind, build, options) {
    const opts = options || {};
    const year = Number(opts.year || new Date().getFullYear());
    if (!db || typeof db.runTransaction !== 'function') throw numberingError('قاعدة البيانات غير متصلة');
    if (!Number.isInteger(year) || year < 2000 || year > 9999) throw numberingError('سنة الترقيم غير صحيحة');

    return db.runTransaction(async tx => {
      const counterRef = db.doc('counters/' + counterId(kind, year));
      const counterSnap = await tx.get(counterRef);
      const current = counterSnap.exists ? counterSnap.data().seq : 0;
      if (!Number.isInteger(current) || current < 0) throw numberingError('عدّاد الترقيم يحتاج مراجعة قبل إنشاء سجل جديد');

      const seq = current + 1;
      const no = formatNumber(kind, year, seq);
      const recordRef = db.doc(kind + '/' + no);
      const existing = await tx.get(recordRef);
      if (existing.exists) throw numberingError('رقم ' + no + ' موجود أصلًا؛ لم يُكتب فوقه. يحتاج عدّاد الترقيم مراجعة.');

      const prepared = opts.prepare ? await opts.prepare(tx, no) : null;
      const doc = build(no, prepared);
      tx.set(counterRef, { seq });
      tx.set(recordRef, Object.assign({}, doc, { no }));
      if (opts.commit) opts.commit(tx, no, prepared);
      return no;
    });
  }

  /*
   * مدد المراحل بأيام العمل السعودية فقط: الجمعة والسبت خارج الحساب،
   * ولا يوجد تقويم إجازات رسمية في المنصة فلا يُستبعد أي يوم آخر.
   * تعريف العمر: يوم بدء المرحلة نفسه لا يُحسب؛ العمر هو عدد أيام العمل
   * بعد تاريخ البدء حتى اليوم الحالي شاملًا. مثال: بدء الخميس = 0،
   * الأحد التالي 1، الاثنين 2، الثلاثاء 3، الأربعاء 4.
   * الهدف 3 يعني أن المرحلة في حدّها عند عمر 3، وتصبح متأخرة عند عمر 4.
   * تاريخ الاستلام المطلوب استثناء بموعد محدد: لا تأخير في يومه، وبعده
   * يُحسب التأخير بأيام العمل التالية له (موعد الجمعة يصبح متأخرًا الأحد).
   * التواريخ النصية YYYY-MM-DD تؤخذ كما هي، والطوابع الزمنية تُحوّل
   * إلى تاريخ الرياض حتى لا يتغير اليوم بسبب توقيت جهاز المستخدم.
   */
  const STAGE_TARGETS = Object.freeze({ approval: 3, order: 3, signature: 2, invoice: 7 });
  const TRACK_FROM = '2026-12-08'; // بدء تتبع التوقيع والفوترة والسداد في النظام
  const DAY_MS = 864e5;
  const pad2 = n => String(n).padStart(2, '0');

  function dateKey(value) {
    if (value == null || value === '') return '';
    if (typeof value === 'string') {
      const s = value.trim();
      const m = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T ])/.exec(s);
      if (m) {
        const y = +m[1], mo = +m[2], d = +m[3];
        const dt = new Date(Date.UTC(y, mo - 1, d));
        return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d ? s.slice(0, 10) : '';
      }
    }
    const t = value instanceof Date ? value.getTime() : (typeof value === 'number' ? value : Date.parse(value));
    if (!isFinite(t) || !t) return '';
    try {
      const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(t));
      const get = type => (parts.find(p => p.type === type) || {}).value || '';
      const key = get('year') + '-' + get('month') + '-' + get('day');
      return /^\d{4}-\d{2}-\d{2}$/.test(key) ? key : '';
    } catch (e) {
      const d = new Date(t);
      return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    }
  }
  /*
   * «طلب جديد اليوم»: وصل اليوم بتوقيت الرياض، ما زال بانتظار الاعتماد،
   * ولم يفتحه الفريق بعد. seenAt اختياري ويُكتب مرة واحدة عند أول فتح
   * من محرر مشتريات، دون اسم من فتحه. السجلات القديمة بلا createdAt
   * لا تظهر فجأة كجديدة.
   */
  function isNewToday(pr, now) {
    if (!pr || pr.status !== 'new' || pr.seenAt) return false;
    const arrived = dateKey(pr.createdAt);
    return !!arrived && arrived === dateKey(now == null ? Date.now() : now);
  }
  function newToday(list, now) {
    return (list || []).filter(p => isNewToday(p, now))
      .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
  }
  const keyTime = key => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
  const addDays = (key, n) => { const t = keyTime(key); if (!isFinite(t)) return ''; const d = new Date(t + n * DAY_MS); return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()); };
  const isBusinessDay = value => { const t = keyTime(dateKey(value)); if (!isFinite(t)) return false; const d = new Date(t).getUTCDay(); return d !== 5 && d !== 6; };
  function businessDaysBetween(start, end) {
    const a = dateKey(start), b = dateKey(end == null ? Date.now() : end);
    if (!a || !b) return null;
    if (b <= a) return 0;
    let n = 0;
    for (let k = addDays(a, 1); k && k <= b; k = addDays(k, 1)) if (isBusinessDay(k)) n++;
    return n;
  }
  function businessDaysUntil(due, from) {
    const a = dateKey(from == null ? Date.now() : from), b = dateKey(due);
    if (!a || !b) return null;
    if (b <= a) return 0;
    return businessDaysBetween(a, b);
  }
  const firstDate = (...vals) => { for (const v of vals) { const k = dateKey(v); if (k) return k; } return ''; };
  const logDate = (record, re) => { const l = ((record && record.log) || []).find(x => re.test(String((x && x.a) || ''))); return l ? dateKey(l.t) : ''; };
  const validAge = v => Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.floor(Number(v)) : null;

  function stageResult(key, label, started, target, now, extra) {
    const age = started ? businessDaysBetween(started, now == null ? Date.now() : now) : null;
    const late = target != null && age != null && age > target;
    const near = target != null && age != null && !late && age >= Math.max(0, target - 1);
    return Object.assign({ key, label, started: started || '', age, target: target == null ? null : target, late, near, priority: late ? 'urgent' : near ? 'warn' : 'normal' }, extra || {});
  }

  /*
   * الإيقاف يجمّد عمر المرحلة. عند الإيقاف يُحفظ holdAgeDays وholdStage،
   * وبعد الاستئناف يكمل العد من العمر المحفوظ لا من الصفر.
   * الإيقافات القديمة بلا holdAgeDays تُحسب من بداية المرحلة حتى holdAt،
   * ثم يكمل العد بعد resumedAt؛ مدة الإيقاف نفسها لا تدخل في العمر.
   */
  function prStage(pr, now) {
    if (!pr || !['new', 'approved'].includes(pr.status)) return null;
    const key = pr.status === 'new' ? 'approval' : 'order';
    const rec = isRecurring(pr) && pr.status === 'approved';
    const label = key === 'approval' ? 'بانتظار الاعتماد' : rec ? 'طلب متكرر مفتوح' : 'معتمد وبانتظار أمر شراء';
    const baseStart = key === 'approval'
      ? firstDate(pr.createdAt, pr.date)
      : firstDate(pr.decidedAt, logDate(pr, /اعتمد الطلب/));
    const sameHold = !pr.holdStage || pr.holdStage === key;
    const saved = sameHold ? validAge(pr.holdAgeDays) : null;
    let started = baseStart, baseAge = 0, age = null;
    if (pr.onHold) {
      age = saved != null ? saved : (baseStart && pr.holdAt ? businessDaysBetween(baseStart, pr.holdAt) : null);
      started = baseStart;
    } else if (saved != null && pr.resumedAt) {
      baseAge = saved;
      started = dateKey(pr.resumedAt);
      age = started ? baseAge + businessDaysBetween(started, now == null ? Date.now() : now) : null;
    } else if (pr.resumedAt && pr.holdAt && baseStart) {
      baseAge = businessDaysBetween(baseStart, pr.holdAt) || 0;
      started = dateKey(pr.resumedAt);
      age = started ? baseAge + businessDaysBetween(started, now == null ? Date.now() : now) : null;
    } else if (baseStart) {
      age = businessDaysBetween(baseStart, now == null ? Date.now() : now);
    }
    const target = rec ? null : STAGE_TARGETS[key];
    const late = !pr.onHold && target != null && age != null && age > target;
    const near = !pr.onHold && target != null && age != null && !late && age >= Math.max(0, target - 1);
    return {
      key, label, started: started || '', baseStarted: baseStart || '', baseAge, age, target,
      late, near, onHold: !!pr.onHold,
      holdUntil: dateKey(pr.holdUntil),
      priority: pr.onHold ? 'info' : late ? 'urgent' : near ? 'warn' : 'normal'
    };
  }

  const sigAt = (po, i) => (po && Array.isArray(po.sigs) && po.sigs[i]) || {};
  /* توقيع مسؤول المشتريات إلزامي قبل توقيع الاعتماد: الاسم وصورة التوقيع معًا.
     الأوامر القديمة الموقعة اعتمادًا قبل هذا الشرط تبقى كما هي ولا تُكسر. */
  const poProcSigned = po => !!(sigAt(po, 0).img && String(sigAt(po, 0).name || '').trim());
  const poSigned = po => !!(po && (po.signedAt || sigAt(po, 1).img));
  const poFresh = po => { const k = firstDate(po && po.createdAt, po && po.date); return !!k && k >= TRACK_FROM; };
  const invoiceList = po => Array.isArray(po && po.inv) ? po.inv.filter(Boolean) : [];
  /* تجميع أوامر الشراء الشهري: الأمر المجمّع مستند إرسال وسداد للمورد،
     والقيمة تُحتسب مرة واحدة من الأوامر الأصلية حتى يبقى توزيع الإدارات
     كما هو؛ لذلك يُستبعد المجمّع نفسه من كل تجميع مالي (countablePOs). */
  const isGroupPO = po => !!(po && po.isGroup);
  const countablePOs = pos => (pos || []).filter(o => o && !o.isGroup);
  const vendorKey = v => String(v || '').trim().toLowerCase().replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\p{L}\p{N}]+/gu, '');
  /* أهلية التجميع: نفس المورد، غير ملغى، غير مسدد بالكامل، غير مجمّع
     سابقًا، وبلا دفعة جزئية في النسخة الأولى. يرجع سبب الاستبعاد أو ''. */
  function groupBlockReason(po, vendor) {
    if (!po) return 'غير موجود';
    if (po.isGroup) return 'أمر مجمّع أصلًا';
    if (po.groupedInto) return 'ضمن التجميع الشهري ' + po.groupedInto;
    if (po.status === 'cancelled') return 'ملغى';
    if (vendor && vendorKey(po.vendorName) !== vendorKey(vendor)) return 'مورد مختلف';
    const total = Number(po.total) || 0, paid = paidTotal(po);
    if (total > 0 && paid >= total - 0.5) return 'مسدد بالكامل';
    if (paid > 0.5) return 'عليه دفعة جزئية';
    if (!(total > 0)) return 'بلا قيمة';
    return '';
  }
  const groupEligible = (po, vendor) => !groupBlockReason(po, vendor);
  /* بنود الأمر المجمّع تحمل مرجع كل أمر أصلي، والمبالغ تجمع الأصلية كما هي
     شاملة الضريبة دون إعادة حساب قد يغيّر التقريب. */
  function groupTotals(list) {
    const sum = k => (list || []).reduce((a, o) => a + (Number(o[k]) || 0), 0);
    return { sub: sum('sub'), discAmt: sum('discAmt'), afterDisc: sum('afterDisc'),
      vat: sum('vat'), total: sum('total'), count: (list || []).length };
  }
  function groupItems(list) {
    const out = [];
    (list || []).forEach(o => (o.items || []).forEach(i => out.push({
      desc: '[' + displayNo(o) + '] ' + String(i.desc || ''), qty: Number(i.qty) || 0,
      unit: String(i.unit || ''), price: Number(i.price) || 0, srcPoId: o.id, srcPoNo: displayNo(o) })));
    return out;
  }
  const invoiceTotal = po => invoiceList(po).reduce((a, x) => a + (Number(x.amount) || 0), 0);
  const paidTotal = po => invoiceList(po).filter(x => x.paid).reduce((a, x) => a + (Number(x.amount) || 0), 0);

  /* أجل الدفع: من شروط الدفع المسجلة على الأمر (30/45/60 يومًا، وفوري = صفر)،
     وبدون شروط مسجلة شهر من تاريخ الفاتورة أو الاستلام، لأن الدفع للمورد
     المعتمد غالبًا بعد شهر؛ فتأخر الإقفال إلى شهر طبيعي ولا يُحسب تأخيرًا
     إلا بعد تجاوز أجل الدفع نفسه. */
  function paymentTermDays(po) {
    const t = String((po && po.terms) || '');
    const m = /(\d+)\s*(?:يوم|days?)/i.exec(t);
    if (m) return Number(m[1]);
    if (/فوري|immediate/i.test(t)) return 0;
    return 30;
  }
  /* استحقاق الفاتورة: التاريخ المسجل صراحة أولًا، ثم شروط دفع المورد
     الصريحة على الأمر، وبدون شرط واضح لا موعد محدد. الفاتورة المسددة
     بالكامل لا تدخل، والجزئية تدخل برصيدها فقط. */
  const explicitTermDays = po => {
    const t = String((po && po.terms) || '');
    const m = /(\d+)\s*(?:يوم|days?)/i.exec(t);
    if (m) return Number(m[1]);
    if (/فوري|immediate/i.test(t)) return 0;
    return null;
  };
  const invoiceRemaining = x => Math.max(0, (Number(x && x.amount) || 0) - (x && x.paid ? (Number(x.amount) || 0) : (Number(x && x.paidAmount) || 0)));
  function invoiceDue(po, x) {
    const explicit = firstDate(x && x.dueDate, x && x.due, x && x.due_date);
    if (explicit) return explicit;
    const days = explicitTermDays(po), base = firstDate(x && x.date, x && x.at);
    return days != null && base ? addDays(base, days) : '';
  }
  const poRemaining = po => Math.max(0, (Number(po && po.total) || 0) - paidTotal(po));
  /* قائمة المتبقي للسداد: المجمّع يظهر مرة واحدة بدل أصليته، والأصلية
     المجمّعة لا تتكرر رصيدًا ولا موعدًا. الموعد أقرب استحقاق فاتورة
     عليها رصيد، أو شروط المورد، أو غير محدد. */
  function payableList(pos) {
    return (pos || []).filter(o => o && o.status !== 'cancelled' && !o.groupedInto)
      .map(o => {
        const remaining = poRemaining(o);
        const dues = invoiceList(o).filter(x => invoiceRemaining(x) > 0.5).map(x => invoiceDue(o, x)).filter(Boolean).sort();
        let due = dues[0] || '';
        if (!due && remaining > 0.5) {
          const days = explicitTermDays(o);
          const base = firstDate(o.date, o.createdAt, o.receipt && o.receipt.date);
          if (days != null && base) due = addDays(base, days);
        }
        return { po: o, id: o.id, no: displayNo(o), vendorName: o.vendorName || '', dept: o.dept || '',
          total: Number(o.total) || 0, paid: paidTotal(o), remaining, due, dueLabel: due || 'موعد السداد غير محدد', isGroup: !!o.isGroup };
      })
      .filter(r => r.remaining > 0.5)
      .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || b.remaining - a.remaining);
  }
  /* استخراج رقم الفاتورة من نصها: يبحث بجانب «رقم الفاتورة» أو
     Invoice No. وصيغهما، ويتجاهل الرقم الضريبي ورقم أمر الشراء،
     ويحتفظ بالرقم نصًا كما هو بحروفه وأصفاره الأولى. تعدد أرقام
     محتملة مختلفة أو غياب الرقم يعيد فارغًا للإدخال اليدوي. */
  function extractInvoiceNo(text) {
    const src = String(text || '').replace(/[\u0660-\u0669]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    const label = /(?:رقم\s*(?:ال)?فاتورة(?:\s*الضريبية)?|فاتورة\s*رقم|tax\s*invoice\s*(?:no\.?|number|#)|invoice\s*(?:no\.?|number|#)|inv\.?\s*(?:no\.?|#))/gi;
    const found = [];
    let m;
    while ((m = label.exec(src))) {
      const rest = src.slice(m.index + m[0].length, m.index + m[0].length + 60);
      const vm = /^\s*[:#\-–]?\s*([A-Za-z0-9][A-Za-z0-9\-_/]*)/.exec(rest)
        || /^[^A-Za-z0-9\n]{0,12}\n\s*([A-Za-z0-9][A-Za-z0-9\-_/]*)/.exec(rest);
      if (vm && /\d/.test(vm[1]) && !found.includes(vm[1])) found.push(vm[1]);
    }
    if (found.length === 1) return { no: found[0], candidates: found, ambiguous: false };
    return { no: '', candidates: found, ambiguous: found.length > 1 };
  }
  function paymentDue(po) {
    const inv = invoiceList(po);
    const base = inv.map(x => firstDate(x.date, x.at)).filter(Boolean).sort()[0]
      || (po && po.receipt ? firstDate(po.receipt.date, po.receipt.at) : '');
    return base ? addDays(base, paymentTermDays(po)) : '';
  }
  const normVendor = v => String(v || '').toLowerCase().replace(/\([^)]*\)/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
  /* مورد معتمد: عنده اتفاقية توريد سارية بتاريخ الأمر، أو علامة اعتماد على الأمر نفسه */
  function approvedVendor(po, agreements) {
    if (!po) return false;
    if (po.vendorApproved || po.approvedVendor || po.agreement) return true;
    const v = normVendor(po.vendorName), d = dateKey(po.date || po.createdAt);
    if (v.length < 3 || !Array.isArray(agreements)) return false;
    return agreements.some(a => {
      const av = normVendor(a && a.vendor);
      if (av.length < 3 || !(av.includes(v) || v.includes(av))) return false;
      const st = dateKey(a.signDate), en = dateKey(a.endDate);
      if (st && d && d < st) return false;
      return !en || en <= st || !d || d <= en;
    });
  }

  /* كل مراحل أمر الشراء القابلة للمتابعة؛ قد يجتمع التوقيع والاستلام معًا حتى لا يخفي أحدهما الآخر. */
  function poStages(po, now) {
    if (!po || po.status === 'cancelled') return [];
    if (po.groupedInto) return [{ key: 'grouped', label: 'ضمن التجميع الشهري ' + po.groupedInto, started: dateKey(po.groupedAt), age: null, target: null, late: false, near: false, priority: 'info' }];
    const at = now == null ? Date.now() : now;
    const out = [];
    const issued = firstDate(po.createdAt, po.date);
    const fresh = poFresh(po);
    if (!poSigned(po) && fresh) {
      if (!poProcSigned(po)) out.push(stageResult('signature', 'بانتظار توقيع مسؤول المشتريات', issued, STAGE_TARGETS.signature, at, { signer: 'proc' }));
      else out.push(stageResult('signature', 'بانتظار توقيع الاعتماد', firstDate(po.procSignedAt, sigAt(po, 0).at, sigAt(po, 0).date, issued), STAGE_TARGETS.signature, at, { signer: 'approver' }));
    }
    if (po.status === 'issued' && !po.receipt) {
      const due = dateKey(po.delivery);
      const overdue = due ? businessDaysBetween(due, at) : null;
      const until = due ? businessDaysUntil(due, at) : null;
      const late = !!due && dateKey(at) > due && overdue > 0;
      const near = !!due && !late && until != null && until <= 2;
      out.push({ key: 'receipt', label: 'بانتظار الاستلام', started: issued, age: issued ? businessDaysBetween(issued, at) : null,
        target: null, due, overdue, until, late, near, priority: late ? 'urgent' : near ? 'warn' : 'normal' });
    }
    const inv = invoiceList(po);
    if (['received', 'closed'].includes(po.status) && !inv.length && fresh) {
      const received = po.receipt ? firstDate(po.receipt.at, po.receipt.date) : logDate(po, /الاستلام/);
      out.push(stageResult('invoice', 'مستلم وبانتظار فاتورة', received, STAGE_TARGETS.invoice, at));
    }
    if (inv.length) {
      const total = Number(po.total) || invoiceTotal(po);
      const paid = paidTotal(po);
      if (paid < total - 0.5) {
        const started = inv.map(x => firstDate(x.date, x.at)).filter(Boolean).sort()[0] || '';
        const due = paymentDue(po);
        const late = !!due && dateKey(at) > due;
        const st = stageResult('payment', 'بانتظار السداد', started, null, at,
          { amountDue: Math.max(0, total - paid), due, infoOnly: !late, overdue: late ? businessDaysBetween(due, at) : 0 });
        st.late = late; st.near = false; st.priority = late ? 'urgent' : 'info';
        out.push(st);
      }
    }
    return out;
  }
  const poStage = (po, now) => poStages(po, now)[0] || null;

  /* الإجراء المطلوب الآن واحد فقط: التوقيع ثم الاستلام ثم الفاتورة ثم السداد،
     وموعد التوريد حقل مستقل دائمًا، وأي تأخير آخر تنبيه صغير لا مرحلة ثانية. */
  const ACTION_ORDER = Object.freeze({ grouped: -1, signature: 0, receipt: 1, invoice: 2, payment: 3 });
  function poAction(po, now) {
    const stages = poStages(po, now);
    if (!stages.length) return null;
    const sorted = stages.slice().sort((a, b) => (ACTION_ORDER[a.key] ?? 9) - (ACTION_ORDER[b.key] ?? 9));
    const primary = sorted[0];
    const lateAlerts = sorted.slice(1).filter(st => st.late);
    return { primary, stages: sorted, lateAlerts, delivery: dateKey(po && po.delivery),
      priority: lateAlerts.length || primary.late ? 'urgent' : primary.priority };
  }
  function actionText(po, now) {
    const a = poAction(po, now);
    if (!a) return '';
    const parts = [stageText(a.primary)];
    if (a.primary.key !== 'receipt') parts.push(a.delivery ? 'موعد التوريد: ' + a.delivery : 'موعد التوريد: غير مسجل');
    a.lateAlerts.forEach(st => parts.push('تنبيه: ' + st.label + ' متأخر'));
    return parts.join(' · ');
  }

  /* بطاقة المشتريات المفتوحة: إجمالي قيمة الأوامر المفتوحة رقم،
     والمتبقي للسداد رقم مستقل بعد خصم الدفعات المسجلة، وأقرب موعد سداد. */
  function openTotals(pos, now) {
    const open = countablePOs(pos).filter(o => !['closed', 'cancelled'].includes(o.status));
    let total = 0, paid = 0, remaining = 0, oldestAge = null;
    open.forEach(o => {
      const t = Number(o.total) || 0, pd = paidTotal(o), rem = Math.max(0, t - pd);
      total += t; paid += pd; remaining += rem;
      if (rem > 0.5) {
        const started = invoiceList(o).map(x => firstDate(x.date, x.at)).filter(Boolean).sort()[0];
        if (started) { const age = businessDaysBetween(started, now == null ? Date.now() : now);
          if (age != null && (oldestAge == null || age > oldestAge)) oldestAge = age; }
      }
    });
    /* أقرب موعد من فواتير عليها رصيد فقط، والمجمّع مرة واحدة */
    const payables = payableList(pos);
    const nearestDue = (payables.find(r => r.due) || {}).due || '';
    return { count: open.length, total, paid, remaining, nearestDue, oldestAge, payables };
  }

  /* خانة تقييم الموظف المستقلة: نجوم ونتيجة وتاريخ وصول، أو انتظار واضح */
  const evalStars = v => { const n = Math.max(0, Math.min(5, Math.round(Number(v) || 0)));
    return '★'.repeat(n) + '☆'.repeat(5 - n); };
  function evalSummary(ev) {
    if (!ev) return 'بانتظار التقييم';
    const at = dateKey(ev.at || ev.updatedAt);
    return evalStars(ev.overall) + ' ' + (Number(ev.overall) || 0) + '/5'
      + ' · سرعة ' + (Number(ev.speed) || 0) + '/5 · جودة ' + (Number(ev.quality) || 0) + '/5'
      + (at ? ' · وصل ' + at : '') + (ev.note ? ' · ' + String(ev.note) : '');
  }

  /*
   * المطابقة الثلاثية على مستوى المستند (أمر الشراء والاستلام والفاتورة،
   * ويرتبط بها السداد): البيانات الحالية لا تحمل كميات استلام لكل بند،
   * فلا ندّعي مطابقة بنود تفصيلية. الاستلام من receipt.qtyOk/specOk،
   * والفواتير من inv[] (no/amount/paid).
   * هامش التقريب ريال واحد: فرق إجمالي الفواتير عن الأمر، أو متبقٍّ
   * للسداد، أو سداد زائد، بمقدار ريال أو أقل لا يُحذَّر منه.
   * البيانات التاريخية: أمر قبل TRACK_FROM (بدء تتبع الاستلام والفوترة
   * والسداد) تنقصه بيانات الاستلام أو الفاتورة يظهر بهدوء كـ«بيانات
   * تاريخية غير مكتملة» دون تحذير قاسٍ؛ أما الفرق أو التكرار أو عيوب
   * الاستلام المسجلة فعلًا فتُحذَّر مهما كان تاريخ الأمر، والأوامر
   * الحديثة الناقصة تُحذَّر كاملة.
   * رقم الفاتورة الفارغ أو «-» لا يدخل في كشف التكرار، والتكرار يُقارن
   * بعد توحيد الأرقام العربية والفواصل وحالة الأحرف واسم المورد.
   */
  const MATCH_MARGIN = 1;
  const normKey = v => String(v == null ? '' : v).trim().toLowerCase()
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}]+/gu, '');
  const moneyTxt = n => (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ريال';

  function poMatch(po, allPos) {
    const empty = { status: 'cancelled', label: 'ملغى', issues: [], complete: false, historical: false, fresh: false,
      orderTotal: 0, vat: 0, receipt: { state: 'none', label: 'غير مسجل' },
      invoice: { count: 0, total: 0, diff: 0, numbers: [], duplicates: [] },
      payment: { paid: 0, remaining: 0, state: 'none', label: 'غير مسدد' } };
    if (!po || po.status === 'cancelled') return empty;
    if (po.groupedInto) return Object.assign({}, empty, { status: 'grouped', label: 'ضمن التجميع الشهري ' + po.groupedInto, orderTotal: Number(po.total) || 0, vat: Number(po.vat) || 0 });
    const fresh = poFresh(po);
    const total = Number(po.total) || 0;
    const inv = invoiceList(po);
    const invTotal = invoiceTotal(po);
    const paid = paidTotal(po);
    const diff = invTotal - total;
    const remaining = Math.max(0, invTotal - paid);
    const issues = [];
    const add = (key, severity, text) => issues.push({ key, severity, text });

    /* الاستلام */
    const r = po.receipt || null;
    let receipt;
    if (r) {
      const defects = [];
      if (!r.qtyOk) defects.push('الكمية غير مطابقة');
      if (!r.specOk) defects.push('المواصفات غير مطابقة أو يوجد تلف');
      receipt = { state: defects.length ? 'defect' : 'ok', label: defects.length ? 'استلام بملاحظات' : 'استلام كامل مطابق',
        date: dateKey(r.date) || String(r.date || ''), qtyOk: !!r.qtyOk, specOk: !!r.specOk, note: String(r.note || '') };
      if (defects.length) add('receipt-defect', 'warn', 'ملاحظات استلام لم تُغلق: ' + defects.join('، ') + (r.note ? ' — ' + r.note : '') + '.');
    } else if (['received', 'closed'].includes(po.status)) {
      receipt = { state: 'missing', label: 'لا توجد بيانات استلام مسجلة' };
      if (fresh) add('no-receipt', 'warn', 'الأمر بحالة مستلم لكن لا توجد بيانات استلام مسجلة (الكمية والمواصفات).');
    } else {
      receipt = { state: 'none', label: 'لم يُستلم بعد' };
    }

    /* الفاتورة والتكرار */
    const numbers = inv.map(x => String(x.no || '').trim()).filter(Boolean);
    const duplicates = [];
    const vendorKey = normKey(po.vendorName);
    inv.forEach(x => {
      const no = String(x.no || '').trim(), nk = normKey(no);
      if (!nk) return; // فارغ أو «-» لا يُعد تكرارًا
      const inSame = inv.filter(y => normKey(y.no) === nk).length > 1;
      const other = (allPos || []).find(p => p && p.id !== po.id && p.status !== 'cancelled' &&
        normKey(p.vendorName) === vendorKey && invoiceList(p).some(y => normKey(y.no) === nk));
      if ((inSame || other) && !duplicates.includes(no)) {
        duplicates.push(no);
        add('duplicate-invoice', 'bad', 'رقم الفاتورة ' + no + ' مكرر' +
          (other ? ' على الأمر ' + displayNo(other) + ' لنفس المورد' : ' أكثر من مرة على هذا الأمر') + '. التأكد من أنها ليست فاتورة مكررة.');
      }
    });
    if (!inv.length && ['received', 'closed'].includes(po.status) && fresh) {
      add('no-invoice', 'warn', 'لا توجد فاتورة مسجلة على هذا الأمر.');
    }
    if (inv.length && Math.abs(diff) > MATCH_MARGIN && (diff > 0 || ['received', 'closed'].includes(po.status))) {
      add('invoice-diff', 'warn', 'إجمالي الفواتير ' + moneyTxt(invTotal) + (diff > 0 ? ' أكبر' : ' أقل') +
        ' من إجمالي الأمر ' + moneyTxt(total) + ' بفرق ' + moneyTxt(Math.abs(diff)) + '.');
    }

    /* السداد */
    let payment;
    if (!inv.length) payment = { paid, remaining: 0, state: 'none', label: 'لا فاتورة بعد' };
    else if (paid > invTotal + MATCH_MARGIN) {
      payment = { paid, remaining: 0, state: 'over', label: 'سداد زائد' };
      add('overpaid', 'bad', 'المدفوع ' + moneyTxt(paid) + ' يتجاوز إجمالي الفواتير ' + moneyTxt(invTotal) + '.');
    } else if (remaining > MATCH_MARGIN) {
      payment = { paid, remaining, state: paid > 0 ? 'partial' : 'unpaid', label: paid > 0 ? 'سداد جزئي' : 'غير مسدد' };
      add('unpaid', 'warn', 'يوجد مبلغ متبقٍ غير مسدد: ' + moneyTxt(remaining) + ' من إجمالي الفواتير ' + moneyTxt(invTotal) + '.');
    } else {
      payment = { paid, remaining, state: 'paid', label: 'مسدد كاملًا' };
    }

    /* النتيجة الإجمالية */
    const historical = !fresh && ['received', 'closed'].includes(po.status) && (!r || !inv.length);
    if (historical && !issues.some(i => i.severity !== 'info')) {
      add('historical', 'info', 'بيانات تاريخية غير مكتملة: الأمر قبل بدء تتبع الاستلام والفوترة في النظام (' + TRACK_FROM + ')، فلا تُحسب عليه تنبيهات النقص.');
    }
    const review = issues.some(i => ['duplicate-invoice', 'invoice-diff', 'receipt-defect', 'overpaid'].includes(i.key));
    const missing = issues.some(i => ['no-receipt', 'no-invoice', 'unpaid'].includes(i.key));
    const complete = receipt.state === 'ok' && inv.length > 0 && Math.abs(diff) <= MATCH_MARGIN &&
      !duplicates.length && payment.state === 'paid';
    let status, label;
    if (complete) { status = 'complete'; label = 'مطابقة مكتملة'; }
    else if (review) { status = 'review'; label = 'فيها فرق يحتاج مراجعة'; }
    else if (historical && !missing) { status = 'historical'; label = 'بيانات تاريخية غير مكتملة'; }
    else if (po.status === 'issued' && !missing) { status = 'pending'; label = 'بانتظار الاستلام والفوترة'; }
    else { status = 'incomplete'; label = 'مطابقة ناقصة'; }

    return { status, label, issues, complete, historical, fresh,
      orderTotal: total, vat: Number(po.vat) || 0, receipt,
      invoice: { count: inv.length, total: invTotal, diff, numbers, duplicates },
      payment };
  }
  /* مشكلات تستحق الظهور في «يحتاج متابعة»: الفرق والتكرار وعيوب الاستلام
     والسداد الزائد وغياب بيانات الاستلام. غياب الفاتورة والسداد لهما
     مرحلتهما أصلًا في المتابعة فلا يتكرر التنبيه. */
  const MATCH_FOLLOW_KEYS = Object.freeze(['duplicate-invoice', 'invoice-diff', 'receipt-defect', 'overpaid', 'no-receipt']);
  const matchFollowIssues = (po, allPos) =>
    (!po || ['cancelled', 'closed'].includes(po.status)) ? [] :
      poMatch(po, allPos).issues.filter(i => MATCH_FOLLOW_KEYS.includes(i.key));

  function stageText(stage) {
    if (!stage) return '';
    if (stage.onHold) return stage.label + ' · موقوف' + (stage.age == null ? '' : ' · العمر ' + stage.age + ' يوم عمل') + (stage.holdUntil ? ' · متابعة ' + stage.holdUntil : '');
    if (stage.key === 'receipt') {
      if (!stage.due) return stage.label + ' · بدون تاريخ تسليم مطلوب';
      if (stage.late) return stage.label + ' · متأخر ' + stage.overdue + ' يوم عمل عن ' + stage.due;
      if (stage.until === 0) return stage.label + ' · التسليم اليوم ' + stage.due;
      return stage.label + ' · التسليم ' + stage.due + ' (بعد ' + stage.until + ' يوم عمل)';
    }
    if (stage.key === 'payment') {
      if (stage.late) return stage.label + ' · تجاوز أجل الدفع ' + (stage.due || '') + ' بـ' + (stage.overdue || 0) + ' يوم عمل';
      return stage.label + (stage.due ? ' · أجل الدفع ' + stage.due : '');
    }
    if (stage.age == null) return stage.label + ' · تاريخ بداية المرحلة غير مسجل';
    const target = stage.target == null ? '' : ' من هدف ' + stage.target;
    return stage.label + ' · ' + stage.age + ' يوم عمل' + target + (stage.late ? ' · متأخر' : stage.near ? ' · قريب من الهدف' : '');
  }

  /* التقييم النهائي صار داخل المنصة برابط خاص بكل طلب مقفل،
     ولا يُستخدم رابط Microsoft Forms الخارجي السابق في الإيميل. */

  const cleanText = value => String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  const validEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanText(value).toLowerCase());
  const companyEmail = value => {
    const email = cleanText(value).toLowerCase();
    return validEmail(email) && email.endsWith('@valuecapital.sa') ? email : '';
  };

  /* مطابقة دليل الموظفين بالاسم الدقيق فقط، وبريد شركة واحد غير مكرر؛
     لا نخمن بريدًا من الاسم ولا نختار بين موظفين بنفس الاسم. */
  function employeeEmailByName(name, employees) {
    const wanted = cleanText(name);
    if (!wanted || !Array.isArray(employees)) return '';
    const emails = [...new Set(employees
      .filter(employee => employee && cleanText(employee.name) === wanted)
      .map(employee => companyEmail(employee.email))
      .filter(Boolean))];
    return emails.length === 1 ? emails[0] : '';
  }

  /* إيميل جاهز mailto يفتحه برنامج البريد عند المستخدم؛ لا إرسال تلقائي
     ولا تأكيد أن الرسالة أُرسلت فعلًا. */
  function surveyEmail(input) {
    const opts = input || {};
    const to = cleanText(opts.to).toLowerCase();
    const name = cleanText(opts.name);
    const prNo = cleanText(opts.prNo);
    const poNo = cleanText(opts.poNo);
    const evalUrl = cleanText(opts.evalUrl);
    const item = cleanText(opts.item);
    if (!/^https?:\/\//.test(evalUrl)) return null;
    const subject = 'تقييم تجربة الشراء';
    const details = [];
    if (prNo) details.push('•\tرقم طلب الشراء  ' + prNo);
    if (poNo) details.push('•\tرقم أمر الشراء  ' + poNo);
    if (item) details.push('•\tالصنف: ' + item);
    const body = [
      'الأستاذ/ ' + name + ' المحترم،',
      '',
      'تحية طيبة وبعد،',
      '',
      'نود إفادتكم بأنه تم إقفال طلب الشراء بعد استلام الصنف المطلوب، وفقًا للتفاصيل التالية:',
      ...details,
      'وحرصًا منا على تطوير خدمات المشتريات وتحسين تجربتكم، نأمل التكرم بمشاركتنا تقييمكم من خلال الرابط أدناه:',
      'تقييم تجربة الشراء',
      evalUrl,
      'نقدّر وقتكم وملاحظاتكم، ونسعى دائمًا إلى تقديم تجربة أفضل.',
      'مع أطيب التحيات،',
      'إدارة الموارد البشرية'
    ].join('\n');
    const href = 'mailto:' + encodeURIComponent(to) +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body);
    return { to, subject, body, href };
  }


  /* إدارات الشركة التسع (نفس إدارات تقرير «تكاليف الإدارات»). أمر الشراء ينحسب على الإدارة اللي طلبت.
     deptKey يرجّع المفتاح الإنجليزي للإدارة من أي اسم: الجديد، أو القديم في قائمة أوامر الشراء، أو المكتوب يدويًا. */
  const DEPT_LIST = [
    ['Executive Management', 'الإدارة التنفيذية'], ['Investment Banking', 'المصرفية الاستثمارية'], ['Assets', 'إدارة الأصول'],
    ['Operations & IT', 'العمليات وتقنية المعلومات'], ['HR & Administration', 'الموارد البشرية'],
    ['Business Development & CRM', 'تطوير الأعمال وعلاقات العملاء'], ['Compliance & AML', 'الالتزام ومكافحة غسل الأموال'],
    ['Finance', 'المالية'], ['Custody', 'الحفظ']];
  const DEPTS = DEPT_LIST.map(d => d[1]);
  // One directory for forms, filters, imports and reports. Only match complete department names.
  const aliases = {
    'Executive Management': ['الرئيس التنفيذي','نائب الرئيس التنفيذي','مكتب الرئيس التنفيذي','مكتب نائب الرئيس التنفيذي','التنفيذية','الإدارة العليا','إدارة تنفيذية','CEO','Deputy CEO','CEO Office','Executive Office','Executive'],
    'Investment Banking': ['الاستثمارات المصرفية','الاستثمار البنكي','الاستثمار المصرفي','المصرفية الاستثمارية','مصرفية الاستثمار','الخدمات المصرفية الاستثمارية','المصرفية','IB','IBD','Investment Banking Services','Investment Banking Division'],
    'Assets': ['Asset','الأصول','إدارة الاصول','الأصول والصناديق','Asset Management','Assets Management','AM','AMD'],
    'Operations & IT': ['تقنية المعلومات','تقنية المعلومات والعمليات','العمليات','عمليات','العمليات والتقنية','التقنية','نظم المعلومات','IT','Information Technology','Operations','Ops','Ops & IT','العمليات و تقنية المعلومات','العمليات وتكنولوجيا المعلومات','IT & Operations','Operations & Information Technology'],
    'HR & Administration': ['المشتريات','الموارد البشرية والإدارية','الموارد البشرية والشؤون الادارية والمشتريات','الموارد البشرية والخدمات الإدارية','المشتريات والموارد البشرية','الموارد البشرية والشؤون الإدارية','الموارد البشرية والمشتريات','الشؤون الإدارية','الخدمات الإدارية','رأس المال البشري','شؤون الموظفين','الموارد البشرية والشئون الإدارية','HR','HR & Admin','HR & Procurement','Human Resources','Human Capital','Human Resources & Administration','Human Resources & Admin','Procurement','Purchasing','Administration','Admin'],
    'Business Development & CRM': ['تطوير الأعمال','تطوير الاعمال وادارة علاقات العملاء','تطوير الأعمال وخدمة العملاء','التسويق','خدمة العملاء','علاقات العملاء','BD','BDM','BD & CRM','Business Development','Business Development Manager','Business Dev','Business Development & Client Relations','Business Development & Customer Relations','CRM','Marketing'],
    'Compliance & AML': ['الالتزام','المطابقة والالتزام','المطابقة والالتزام ومكافحة غسل الاموال وتمويل الارهاب','الالتزام والمطابقة','الالتزام والمخاطر','المطابقة والالتزام ومكافحة غسل الأموال','الالتزام ومكافحة غسيل الأموال','المطابقة والالتزام ومكافحة غسيل الأموال','الامتثال','مكافحة غسل الأموال','Compliance','AML','Compliance & Anti Money Laundering'],
    'Finance': ['الإدارة المالية','الماليه','المحاسبة','الحسابات','الشؤون المالية','المالية والمحاسبة','Accounting','Accounts','Financial','Finance & Accounting'],
    'Custody': ['خدمات الحفظ','حفظ','Custodian','Custody Services']
  };
  const dnorm = value => String(value ?? '').normalize('NFKC').toLowerCase()
    .replace(/[\u0640\u064b-\u065f\u0670\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,'')
    .replace(/[إأآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي')
    .replace(/\b(?:department|dept|and)\b/g,' ').replace(/[.\s&/,_،()\-]+/g,'')
    .replace(/^(اداره|قسم)/,'');
  const departmentIndex = new Map();
  for (const [key, label] of DEPT_LIST) {
    for (const alias of [key, label, ...aliases[key]]) departmentIndex.set(dnorm(alias),key);
  }
  function deptKey(value) {
    const name = String(value ?? '').trim();
    const exact = departmentIndex.get(dnorm(name));
    if (exact) return exact;
    // Accept bilingual labels only when both parts refer to the same department.
    const parts = name.split(/[()\/|–—-]/).map(s=>s.trim()).filter(Boolean);
    const keys = parts.map(part=>departmentIndex.get(dnorm(part)));
    return keys.length > 1 && keys[0] && keys.every(k=>k===keys[0]) ? keys[0] : '';
  }
  const deptAr = key => (DEPT_LIST.find(d => d[0] === key) || [, key])[1];
  /* الاسم الموحد للعرض والتجميع: أي صيغة معروفة ترجع لاسم الإدارة العربي، وغير المعروف يبقى كما كُتب */
  const deptName = name => { const k = deptKey(name); return k ? deptAr(k) : String(name ?? '').trim(); };
  const deptOptions = (extra = []) => [...new Set([...DEPTS, ...extra.map(deptName).filter(Boolean)])];

  function hasQuoteExemption(order) {
    const exemption = order?.quoteExemption;
    return exemption?.type === 'direct'
      && typeof exemption.reason === 'string' && exemption.reason.trim().length > 0
      && typeof exemption.by === 'string' && exemption.by.trim().length > 0
      && Number.isFinite(exemption.at) && exemption.at > 0;
  }

  function directPurchaseExemption(email, at) {
    return { type: 'direct', reason: 'شراء مباشر معفى من عرض السعر حسب سياسة المشتريات', by: email, at };
  }

  async function toggleQuoteExemption(db, order, email) {
    if (!email || !global.VC_ACCESS?.can(email, 'proc')) throw new Error('access-denied');
    const ref = db.doc('po/' + order.id);
    const revoke = hasQuoteExemption(order);
    await db.runTransaction(async tx => {
      const current = (await tx.get(ref)).data();
      if (!current || current.status === 'cancelled' || current.isGroup ||
          current.quoteExemption?.at !== order.quoteExemption?.at ||
          hasQuoteExemption(current) !== revoke ||
          (!revoke && String(current.quote || '').trim())) {
        throw new Error('order-changed');
      }
      const now = Date.now();
      const exemption = revoke ? null : directPurchaseExemption(email, now);
      const action = revoke ? 'ألغى إعفاء الشراء المباشر · ' + current.quoteExemption.reason : exemption.reason;
      tx.update(ref, {
        quoteExemption: exemption,
        log: [...(current.log || []), { t: now, by: email, a: action }]
      });
    });
  }

  async function applyQuoteAction(button, db, order, email, notify) {
    button.disabled = true;
    try {
      await toggleQuoteExemption(db, order, email);
      notify(hasQuoteExemption(order) ? 'أُلغي الإعفاء' : 'تم تسجيل الشراء المباشر المعفى');
    } catch (error) {
      notify(error.message === 'order-changed' ? 'تغيّرت بيانات الأمر. حدّث الصفحة' : 'تعذر الحفظ. تحقق من الصلاحية والاتصال');
    } finally {
      button.disabled = false;
    }
  }


  /* ===== الطلب المتكرر طول السنة بسقف =====
     حقول داخل طلب الشراء نفسه (pr.recurring)، دون مجموعة جديدة.
     كل مرة أمر شراء مستقل مرتبط بالطلب، والقيمة تُحتسب من الأوامر
     نفسها مرة واحدة في اللوحة والتقارير وتكاليف الإدارات. */
  const isRecurring = pr => !!(pr && pr.recurring && pr.recurring.enabled);
  const recOf = pr => (isRecurring(pr) ? pr.recurring : null);
  const RECUR_FREQ = Object.freeze({ monthly: 'شهري', quarterly: 'ربع سنوي', ondemand: 'حسب الحاجة' });
  function recurringOrders(pr, pos) {
    if (!pr) return [];
    return countablePOs(pos).filter(o => o.prId === pr.id && o.status !== 'cancelled')
      .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  }
  function addMonthsKey(key, n) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key || ''); if (!m) return '';
    const d = new Date(Date.UTC(+m[1], +m[2] - 1 + n, 1));
    const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(Math.min(+m[3], last));
  }
  function recurringNextDate(pr, pos) {
    const r = recOf(pr); if (!r || r.freq === 'ondemand' || !RECUR_FREQ[r.freq]) return '';
    const step = r.freq === 'quarterly' ? 3 : 1;
    const orders = recurringOrders(pr, pos);
    const last = orders.length ? dateKey(orders[orders.length - 1].date) : '';
    const base = last || dateKey(r.nextDate) || dateKey(r.startDate) || dateKey(pr.date);
    if (!base) return '';
    return last ? addMonthsKey(base, step) : base;
  }
  function recurringSummary(pr, pos, now) {
    const r = recOf(pr); if (!r) return null;
    const orders = recurringOrders(pr, pos);
    const spent = orders.reduce((a, o) => a + (Number(o.total) || 0), 0);
    const cap = Number(r.cap) || 0;
    const byDept = {};
    orders.forEach(o => { const d = deptName(o.dept) || 'غير محددة'; byDept[d] = (byDept[d] || 0) + (Number(o.total) || 0); });
    const todayK = dateKey(now == null ? Date.now() : now);
    const endDate = dateKey(r.endDate);
    return { orders, spent, cap, remaining: cap - spent, pct: cap > 0 ? spent / cap * 100 : 0,
      byDept, endDate, expired: !!(endDate && todayK && todayK > endDate),
      nextDate: recurringNextDate(pr, pos), count: orders.length };
  }
  const MONTHS_AR = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  function recurringForecast(pr, pos, now) {
    const r = recOf(pr), sum = recurringSummary(pr, pos, now);
    if (!r || !sum || !(sum.cap > 0) || !(sum.spent > 0)) return null;
    const start = dateKey(r.startDate) || dateKey(pr.date), todayK = dateKey(now == null ? Date.now() : now);
    if (!start || !todayK || todayK <= start) return null;
    const months = Math.max((keyTime(todayK) - keyTime(start)) / (30.44 * DAY_MS), 0);
    if (months < 1) return null;
    const monthly = sum.spent / months;
    if (!(monthly > 0)) return null;
    if (sum.remaining <= 0) return { monthly, exhausted: true, label: 'السقف مستنفد' };
    const eta = addMonthsKey(todayK, Math.ceil(sum.remaining / monthly));
    const m = /^(\d{4})-(\d{2})/.exec(eta);
    return { monthly, eta, label: m ? 'السقف بيخلص تقريبًا في ' + MONTHS_AR[+m[2] - 1] + ' ' + m[1] : '' };
  }
  function recurringAlerts(pr, pos, now) {
    const r = recOf(pr), sum = recurringSummary(pr, pos, now);
    if (!r || !sum || pr.status !== 'approved') return [];
    const out = [], todayK = dateKey(now == null ? Date.now() : now);
    if (sum.cap > 0 && sum.pct >= 100) out.push({ key: 'cap-full', label: 'وصل الصرف للسقف السنوي' });
    else if (sum.cap > 0 && sum.pct >= 80) out.push({ key: 'cap-80', label: 'الصرف وصل ' + Math.round(sum.pct) + '% من السقف' });
    if (sum.expired) out.push({ key: 'ended', label: 'انتهت مدة الطلب المتكرر' });
    else if (sum.endDate && todayK && sum.endDate <= addDays(todayK, 30)) out.push({ key: 'ending', label: 'تنتهي مدة الطلب أو العقد في ' + sum.endDate });
    if (sum.nextDate && todayK && sum.nextDate <= addDays(todayK, 7)) out.push({ key: 'next', label: 'قرب موعد المرة الجاية: ' + sum.nextDate });
    return out;
  }
  /* اعتماد استثنائي لهذه المرة فقط: تجاوز حد المبلغ، أو صنف خارج
     قائمة الأسعار المعتمدة، أو سعر أعلى من المعتمد. */
  function recurringExceptionReasons(pr, items, total) {
    const r = recOf(pr); if (!r) return [];
    const reasons = [], limit = Number(r.exceptionLimit) || 0;
    if (limit > 0 && Number(total) > limit) reasons.push('تجاوز حد الاعتماد الاستثنائي');
    const list = Array.isArray(r.priceList) ? r.priceList : [];
    if (list.length) {
      const norm = v => String(v || '').trim().toLowerCase().replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\p{L}\p{N}]+/gu, '');
      (items || []).filter(i => String(i.desc || i.name || '').trim()).forEach(i => {
        const hit = list.find(x => norm(x.name) === norm(i.desc || i.name));
        if (!hit) reasons.push('صنف خارج قائمة الأسعار: ' + String(i.desc || i.name).trim());
        else if (Number(i.price) > Number(hit.price) + 0.005) reasons.push('سعر أعلى من المعتمد: ' + hit.name);
      });
    }
    return [...new Set(reasons)];
  }
  function recurringRenewal(pr, pos, now) {
    const r = recOf(pr); if (!r) return null;
    const sum = recurringSummary(pr, pos, now);
    const end = dateKey(r.endDate), startBase = end ? addDays(end, 1) : dateKey(now == null ? Date.now() : now);
    const yearEnd = startBase ? startBase.slice(0, 4) + '-12-31' : '';
    return { service: r.service || pr.purpose || '', vendorName: r.vendorName || '', freq: r.freq || 'ondemand',
      estCost: Number(r.estCost) || 0, cap: sum && sum.spent > 0 ? Math.round(sum.spent) : Number(r.cap) || 0,
      exceptionLimit: Number(r.exceptionLimit) || 0, startDate: startBase, endDate: yearEnd,
      nextDate: '', priceList: (r.priceList || []).map(x => ({ name: x.name, unit: x.unit || '', price: Number(x.price) || 0 })),
      renewedFrom: pr.id };
  }

  const api = Object.freeze({
    directPurchaseExemption,
    applyQuoteAction,
    hasQuoteExemption,
    PR_ST,
    PO_ST,
    displayNo,
    prLink: id => link('pr', id),
    poLink: id => link('po', id),
    formatNumber,
    counterId,
    createNumbered,
    STAGE_TARGETS,
    TRACK_FROM,
    dateKey,
    isNewToday,
    newToday,
    isBusinessDay,
    businessDaysBetween,
    businessDaysUntil,
    prStage,
    poStages,
    poStage,
    poAction,
    actionText,
    openTotals,
    isGroupPO,
    countablePOs,
    vendorKey,
    groupBlockReason,
    groupEligible,
    groupTotals,
    groupItems,
    paymentDue,
    paymentTermDays,
    invoiceDue,
    invoiceRemaining,
    poRemaining,
    payableList,
    extractInvoiceNo,
    approvedVendor,
    evalStars,
    evalSummary,
    poSigned,
    poProcSigned,
    poFresh,
    stageText,
    MATCH_MARGIN,
    poMatch,
    matchFollowIssues,
    validEmail,
    companyEmail,
    employeeEmailByName,
    surveyEmail,
    DEPTS,
    DEPT_LIST,
    deptKey,
    deptAr,
    deptName,
    recordDeptName: deptName,
    deptOptions,
    isRecurring,
    RECUR_FREQ,
    recurringOrders,
    recurringSummary,
    recurringForecast,
    recurringAlerts,
    recurringNextDate,
    recurringExceptionReasons,
    recurringRenewal
  });

  global.PROC = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
