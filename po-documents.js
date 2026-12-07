/* Procurement V2: private immutable object storage + transactional approval manifest. */
const POFiles=(()=>{
  'use strict';
  const MAX=10*1024*1024,COUNT=12;
  const TYPES=['application/pdf','image/jpeg','image/png'];
  const LABEL={quote:'عرض سعر',invoice:'فاتورة',proforma:'فاتورة أولية',comparison:'مقارنة عروض',other:'مستند داعم'};
  const manifest=o=>o.attachments&&!Array.isArray(o.attachments)?o.attachments:{};
  const entries=o=>Object.entries(manifest(o)).sort((a,b)=>(a[1].at||0)-(b[1].at||0));
  const locked=o=>Object.prototype.hasOwnProperty.call(o,'signedAt')||!!((o.sigs||[])[1]||{}).img;
  const editable=o=>!!(o&&S.admin&&!locked(o)&&['issued','received','closed'].includes(o.status));
  const canonical=x=>x===undefined?'null':x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
  const reviewKey=o=>canonical(Object.fromEntries(['attachments','no','vendorName','vendorVAT','vendorContact','vendorPhone','vendorEmail','address','quote','items','total','date','delivery','dept','discountPct','sub','vat','afterDisc','discAmt','terms','method','notes','buyer','company','status','sigs','prId','prNo'].map(k=>[k,k==='attachments'?manifest(o):o[k]])));
  const error=e=>e&&(e.code||e.message)||'خطأ غير معروف';
  function storageRef(po,id){if(!/^[A-Za-z0-9_-]{1,120}$/.test(po)||!/^[a-f0-9-]{36}$/.test(id))throw Error('معرف المستند غير صالح');return firebase.storage().ref('po-documents/'+po+'/'+id);}
  function user(){const u=S.auth.currentUser;if(!u||u.isAnonymous)throw Error('يلزم تسجيل الدخول');return u;}
  const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
  const validBytes=(b,t)=>t==='application/pdf'?b[0]===37&&b[1]===80&&b[2]===68&&b[3]===70&&b[4]===45:t==='image/jpeg'?b[0]===255&&b[1]===216&&b[2]===255:t==='image/png'?[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v):false;
  const log=(o,a)=>[...(o.log||[]),{t:Date.now(),by:user().email||user().uid,a}];
  function row(id,d,remove,review){
    return '<div class="po-file-row"><div class="po-file-info"><strong>'+esc(d.name)+'</strong><small>'+esc(LABEL[d.kind]||'مستند')+' · '+Math.max(1,Math.round(d.size/1024))+' KB</small></div><button type="button" class="sbtn sbtn-outline" data-po-view="'+esc(id)+'">معاينة</button>'+(remove?'<button type="button" class="sbtn sbtn-outline" data-po-remove="'+esc(id)+'">إزالة</button>':'')+(review?'<span class="po-file-state" data-po-reviewed="'+esc(id)+'">لم يُفتح</span>':'')+'</div>';
  }
  function section(o){
    const can=editable(o),list=entries(o);
    return '<section id="po-docs" class="po-docs nopr"><div class="po-docs-head"><h2>المستندات الداعمة <span>'+list.length+'</span></h2><small>'+(locked(o)?'🔒 مجموعة مقفلة بعد التوقيع':can?'يمكن إضافة وإزالة المستندات قبل الاعتماد':'للقراءة فقط')+'</small></div>'+
      (list.map(([id,d])=>row(id,d,can,false)).join('')||'<p class="po-doc-empty">لا توجد مستندات مرفقة.</p>')+
      (can?'<div class="po-doc-tools"><select id="po-doc-kind" aria-label="نوع المستند">'+Object.entries(LABEL).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select><label class="sbtn sbtn-purple po-doc-upload">＋ إرفاق مستند<input id="po-doc-upload" type="file" accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png" multiple></label></div><small>PDF / JPG / PNG · 10 MB لكل ملف · حتى 12 مستندًا. المرفقات منفصلة عن نسخة PO المطبوعة.</small>':'')+'</section>';
  }
  async function upload(o,files,kind){
    if(!editable(o)||!LABEL[kind])throw Error('الأمر غير قابل للتعديل');
    const u=user(),ref=S.db.doc('po/'+o.id);
    for(const file of files){
      const live=await ref.get({source:'server'});
      if(!live.exists||!editable(live.data())||entries(live.data()).length>=COUNT)throw Error('الأمر مقفل أو بلغ الحد الأقصى');
      if(!TYPES.includes(file.type)||file.size<1||file.size>MAX)throw Error('الملف غير مدعوم أو يتجاوز 10 MB');
      const bytes=await file.arrayBuffer();if(!validBytes(new Uint8Array(bytes),file.type))throw Error('محتوى الملف لا يطابق نوعه');
      const id=crypto.randomUUID(),hash=await sha(bytes);
      const d={name:file.name.slice(0,180),kind,type:file.type,size:file.size,sha256:hash,at:Date.now(),by:u.uid};
      await storageRef(o.id,id).put(file,{contentType:file.type,customMetadata:{sha256:hash}});
      await S.db.runTransaction(async tx=>{
        const snap=await tx.get(ref),cur=snap.data();
        if(!snap.exists||!editable(cur)||entries(cur).length>=COUNT)throw Error('تغيرت حالة الأمر أثناء الرفع');
        tx.update(ref,{approvalVersion:2,attachments:{...manifest(cur),[id]:d},log:log(cur,'أرفق مستندًا: '+d.name)});
      });
      toast('تم إرفاق '+d.name);
    }
  }
  async function remove(o,id){
    if(!confirm('إزالة المستند من قائمة الاعتماد؟'))return;
    const ref=S.db.doc('po/'+o.id);
    await S.db.runTransaction(async tx=>{
      const snap=await tx.get(ref),cur=snap.data();
      if(!snap.exists||!editable(cur))throw Error('الأمر مقفل');
      const files={...manifest(cur)};if(!files[id])return;
      const name=files[id].name;delete files[id];
      tx.update(ref,{approvalVersion:2,attachments:files,log:log(cur,'أزال مستندًا: '+name)});
    });toast('تمت الإزالة من القائمة');
  }
  async function download(o,id,d){
    user();
    const mod=await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js');
    const ref=storageRef(o.id,id);
    const blob=await mod.getBlob(ref._delegate||ref,MAX);
    const bytes=await blob.arrayBuffer();
    if(bytes.byteLength!==d.size||!TYPES.includes(d.type)||!validBytes(new Uint8Array(bytes),d.type)||await sha(bytes)!==d.sha256)throw Error('المستند غير مطابق للبصمة المحفوظة');
    return new Blob([bytes],{type:d.type});
  }
  async function preview(o,id,d,onOpen){
    const old=document.getElementById('po-preview');if(old)old.querySelector('button').click();
    const ov=document.createElement('div');ov.id='po-preview';ov.className='po-preview';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
    ov.innerHTML='<div class="po-preview-card"><div class="po-docs-head"><strong></strong><button type="button" class="sbtn sbtn-outline">إغلاق</button></div><div class="po-preview-body">جارٍ تحميل المستند والتحقق من سلامته…</div><div class="po-preview-links"></div></div>';
    ov.querySelector('strong').textContent=d.name;document.body.appendChild(ov);let url=null;
    const close=()=>{if(url)URL.revokeObjectURL(url);ov.remove();};
    ov.querySelector('button').onclick=close;ov.addEventListener('click',e=>{if(e.target===ov)close();});
    try{
      const blob=await download(o,id,d);if(!ov.isConnected)return;
      url=URL.createObjectURL(blob);const body=ov.querySelector('.po-preview-body');body.textContent='';
      const el=document.createElement(d.type==='application/pdf'?'iframe':'img');el.src=url;el.title=d.name;el.alt=d.name;body.appendChild(el);
      const a=document.createElement('a');a.href=url;a.download=d.name;a.textContent='تنزيل المستند';a.className='sbtn sbtn-outline';
      const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='فتح في نافذة منفصلة';link.className='sbtn sbtn-outline';
      ov.querySelector('.po-preview-links').append(a,link);if(onOpen)onOpen(id);
    }catch(e){if(ov.isConnected)ov.querySelector('.po-preview-body').textContent='تعذّرت المعاينة: '+error(e);}
  }
  function bind(o){
    const root=document.getElementById('po-docs');if(!root)return;
    root.querySelectorAll('[data-po-view]').forEach(b=>b.onclick=()=>{const d=manifest(o)[b.dataset.poView];if(d)preview(o,b.dataset.poView,d);});
    root.querySelectorAll('[data-po-remove]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await remove(o,b.dataset.poRemove);}catch(e){toast('تعذّرت الإزالة: '+error(e));}finally{b.disabled=false;}});
    const input=root.querySelector('#po-doc-upload');
    if(input)input.onchange=async()=>{const files=Array.from(input.files||[]),kind=root.querySelector('#po-doc-kind').value;if(!files.length)return;input.disabled=true;toast('جارٍ رفع المستندات…');try{await upload(o,files,kind);}catch(e){toast('تعذّر رفع مستند: '+error(e));}finally{input.disabled=false;input.value='';}};
  }
  function reviewHtml(o){
    return '<div class="po-review"><h3>الأصناف والمستندات المطلوب مراجعتها</h3><ul>'+(o.items||[]).map(i=>'<li>'+esc(i.desc)+' · '+esc(i.qty)+' × '+money(i.price)+' ر.س</li>').join('')+'</ul>'+
      (entries(o).map(([id,d])=>row(id,d,false,true)).join('')||'<p class="po-doc-empty">تنبيه: لا توجد مستندات داعمة. يمكن الاعتماد بعد الإقرار أدناه.</p>')+'<small>افتحي كل مستند قبل التوقيع.</small></div>';
  }
  function bindReview(root,o){
    const seen=new Set(),key=reviewKey(o);
    root.querySelectorAll('[data-po-view]').forEach(b=>b.onclick=()=>{const id=b.dataset.poView,d=manifest(o)[id];if(d)preview(o,id,d,()=>{seen.add(id);const s=root.querySelector('[data-po-reviewed="'+id+'"]');if(s){s.textContent='تم فتحه';s.classList.add('done');}});});
    return {key,complete:()=>entries(o).every(([id])=>seen.has(id))};
  }
  async function sign(o,patch,review){
    if(!review.complete())throw Error('المراجعة غير مكتملة');
    const u=user(),ref=S.db.doc('po/'+o.id);
    await S.db.runTransaction(async tx=>{
      const snap=await tx.get(ref),cur=snap.data();
      if(!snap.exists||!editable(cur)||review.key!==reviewKey(cur))throw Error('تغيّر الأمر أو مرفقاته؛ أعيدي فتح شاشة التوقيع');
      tx.update(ref,{...patch,approvalVersion:2,attachments:manifest(cur),approvedAttachments:manifest(cur),reviewConfirmed:true,signedByUid:u.uid,log:log(cur,'اعتمد ووقّع أمر الشراء مع تثبيت المستندات: '+patch.signedBy)});
    });
  }
  return {editable,section,bind,reviewHtml,bindReview,sign};
})();