/* =====================================================================
   بطاقات «هيليو»: صف من بطاقات رسوم لافندر فاتحة شفافة لصفحتي المشتريات والعهدة في مدار قيمة.
   - الحركة مرة وحدة عند فتح الصفحة: الأعمدة تطلع، والحلقة ترسم نفسها، والأرقام تعدّ لين توصل.
   - كل بطاقة تنقلب بزر (ضغطة، تشتغل على الجوال) وورا تطلع التفاصيل. ما فيه شي يتبع الماوس.
   - هذا الملف أدوات عرض فقط (window.HELIO)؛ الأرقام تجي من حسابات dashboard.html نفسها بدون تغيير.
   - التنسيق في vc-helio.css، و«تقليل الحركة» يعرض الأرقام مباشرة بدون حركة.
   ===================================================================== */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (v, dec) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const flipped = new Set(), seen = new Set();
  let lastRoute = '';

  /* رقم يعدّ: النص النهائي مكتوب من البداية، والحركة تبدأ من صفر أول مرة بس */
  function num(v, dec = 0) {
    const d = dec === 'auto' ? (Number.isInteger(Math.round(Number(v || 0) * 100) / 100) ? 0 : 2) : dec;
    return `<span class="hc-n num" data-to="${Number(v || 0)}" data-dec="${d}">${fmt(v, d)}</span>`;
  }

  /* أعمدة عمودية (الأشهر): cur = رقم العمود المميز، وفوقه قيمته */
  function vbars(values, { labels = [], cur = -1, unit = '' } = {}) {
    const mx = Math.max(...values, 1);
    if (!values.some(Boolean)) return `<div class="hc-empty">ما فيه صرف في هالفترة</div>`;
    return `<div class="hc-vb" style="--n:${values.length}">${values.map((v, i) => `<div class="hc-vbc${i === cur ? ' cur' : ''}" style="--i:${i};--h:${Math.max(v ? 3 : 0, v / mx * 100)}%">
      ${i === cur && v ? `<b class="hc-tip num">${fmt(v, 0)}${unit}</b>` : ''}<i title="${esc(labels[i] || '')}: ${fmt(v, 0)}"></i><span>${esc(labels[i] || '')}</span></div>`).join('')}</div>`;
  }

  /* حلقة من 60 شرطة، المضيء منها بقدر النسبة */
  function ring(pct, { center = '', label = '' } = {}) {
    const p = Math.max(0, Math.min(1, Number(pct) || 0)), T = 60, lit = Math.round(p * T);
    let ticks = '';
    for (let i = 0; i < T; i++) {
      const a = (i / T) * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a), long = i % 5 === 0;
      const r1 = long ? 41 : 43, r2 = 53;
      ticks += `<line class="${i < lit ? 'on' : ''}${i === lit - 1 ? ' tip' : ''}" style="--i:${i}" x1="${(60 + c * r1).toFixed(2)}" y1="${(60 + s * r1).toFixed(2)}" x2="${(60 + c * r2).toFixed(2)}" y2="${(60 + s * r2).toFixed(2)}"/>`;
    }
    return `<div class="hc-ring"><svg viewBox="0 0 120 120" aria-hidden="true">${ticks}</svg><div class="hc-rc"><b>${center}</b><small>${esc(label)}</small></div></div>`;
  }

  /* أعمدة أفقية رفيعة (الإدارات، التصنيفات) */
  function hbars(items, { max = 5 } = {}) {
    const list = items.slice(0, max), mx = Math.max(...list.map(x => x.v), 1);
    if (!list.length) return `<div class="hc-empty">ما فيه بيانات في هالفترة</div>`;
    return `<div class="hc-hb">${list.map((x, i) => `<div class="hc-hr" style="--i:${i}"><span class="t" title="${esc(x.l)}">${esc(x.l)}</span><span class="tr"><i style="--w:${Math.max(2, x.v / mx * 100)}%"></i></span><span class="a num">${fmt(x.v, 0)}</span></div>`).join('')}</div>`;
  }

  /* مقياس أفقي بعلامة حد (مثل حد الـ 20% في العهدة) */
  function meter(pct, mark, { markLabel = '' } = {}) {
    const p = Math.max(0, Math.min(1, Number(pct) || 0)), m = Math.max(0, Math.min(1, Number(mark) || 0));
    return `<div class="hc-meter${p < m ? ' low' : ''}"><span class="tr"><i style="--w:${p * 100}%"></i><em style="--m:${m * 100}%"></em></span>${markLabel ? `<small style="--m:${m * 100}%">${esc(markLabel)}</small>` : ''}</div>`;
  }

  /* البطاقة: وجه أمامي (رسم + أرقام) ووجه خلفي (تفاصيل) */
  function card({ id, title, sub = '', badge = '', badgeTone = '', chart = '', foot = [], back = {} }) {
    const f = flipped.has(id);
    const btn = (lab, ico) => `<button type="button" class="hc-flip" data-hflip="${esc(id)}" aria-pressed="${f}" aria-label="${esc(lab)}" title="${esc(lab)}">${ico}</button>`;
    const turn = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.7M20 4v4.7h-4.7M20 12a8 8 0 0 1-13.7 5.6L4 15.3M4 20v-4.7h4.7"/></svg>';
    const rows = (back.rows || []).map(([l, v, s]) => `<div class="hc-br"><span>${esc(l)}${s ? `<small>${esc(s)}</small>` : ''}</span><b>${v}</b></div>`).join('');
    return `<section class="hc${f ? ' flip' : ''}" data-hc="${esc(id)}" aria-label="${esc(title)}"><div class="hc-in">
      <div class="hc-face hc-f"${f ? ' aria-hidden="true" inert' : ''}>
        <header><div><h3 class="hc-t">${esc(title)}</h3>${sub ? `<p class="hc-s">${esc(sub)}</p>` : ''}</div>${badge ? `<span class="hc-badge ${badgeTone}">${esc(badge)}</span>` : ''}${btn('عرض التفاصيل', turn)}</header>
        <div class="hc-chart">${chart}</div>
        ${foot.length ? `<div class="hc-foot">${foot.map(x => `<div><small>${esc(x.l)}</small><b>${x.v}${x.u ? `<em>${esc(x.u)}</em>` : ''}</b></div>`).join('')}</div>` : ''}
      </div>
      <div class="hc-face hc-b"${f ? '' : ' aria-hidden="true" inert'}>
        <header><div><h3 class="hc-t">${esc(back.title || title)}</h3>${back.sub ? `<p class="hc-s">${esc(back.sub)}</p>` : ''}</div>${btn('رجوع للرسم', turn)}</header>
        <div class="hc-rows">${rows || '<div class="hc-empty">ما فيه تفاصيل</div>'}</div>
        ${back.note ? `<p class="hc-note">${esc(back.note)}</p>` : ''}
      </div></div></section>`;
  }

  /* لوحة بسيطة بنفس الشكل بدون قلب (للوحة المشتريات الناعمة) */
  function panel({ id, title, sub = '', body = '' }) {
    return `<section class="hc hc-pn" data-hc="${esc(id)}" aria-label="${esc(title)}"><div class="hc-face hc-f">
      <header><div><h3 class="hc-t">${esc(title)}</h3>${sub ? `<p class="hc-s">${esc(sub)}</p>` : ''}</div></header>
      <div class="hc-body">${body}</div></div></section>`;
  }

  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function countUp(el) {
    const to = Number(el.dataset.to) || 0, dec = Number(el.dataset.dec) || 0, t0 = performance.now(), D = 900;
    if (!to) return;
    el.textContent = fmt(0, dec);
    const step = t => { const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(to * e, dec); if (k < 1 && el.isConnected) requestAnimationFrame(step); else el.textContent = fmt(to, dec); };
    requestAnimationFrame(step);
  }

  /* بعد كل رسم للصفحة: البطاقات الجديدة تتحرك مرة وحدة، واللي انرسمت قبل تطلع ثابتة (ما تعيد الحركة مع كل تحديث بيانات) */
  function mount(root = document) {
    const route = location.hash;
    if (route !== lastRoute) { seen.clear(); lastRoute = route; }
    root.querySelectorAll('.hc[data-hc]').forEach(c => {
      const id = c.dataset.hc;
      if (!seen.has(id)) { seen.add(id); if (!still()) { c.classList.add('hc-anim'); c.querySelectorAll('.hc-f .hc-n').forEach(countUp); } }
    });
    if (!document.documentElement.dataset.hcBound) {
      document.documentElement.dataset.hcBound = '1';
      document.addEventListener('click', e => {
        const b = e.target.closest('[data-hflip]'); if (!b) return;
        const id = b.dataset.hflip, c = b.closest('.hc'); if (!c) return;
        const on = !c.classList.contains('flip');
        on ? flipped.add(id) : flipped.delete(id);
        c.classList.toggle('flip', on);
        const f = c.querySelector('.hc-f'), bk = c.querySelector('.hc-b');
        [[f, on], [bk, !on]].forEach(([el, hide]) => { if (hide) { el.setAttribute('aria-hidden', 'true'); el.inert = true; } else { el.removeAttribute('aria-hidden'); el.inert = false; } });
        c.querySelectorAll('[data-hflip]').forEach(x => x.setAttribute('aria-pressed', String(on)));
        const target = (on ? bk : f).querySelector('[data-hflip]'); if (target) setTimeout(() => target.focus({ preventScroll: true }), still() ? 0 : 320);
      });
    }
  }

  window.HELIO = { card, panel, num, vbars, ring, hbars, meter, mount };
})();
