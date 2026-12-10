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

  const api = Object.freeze({
    PR_ST,
    PO_ST,
    displayNo,
    prLink: id => link('pr', id),
    poLink: id => link('po', id),
    formatNumber,
    counterId,
    createNumbered
  });

  global.PROC = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
