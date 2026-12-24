function editProduct(i) {
  const item=collection[i]
  const photos={...item?.photos}
  for (const c of shades) photos[c]??=originals[0].photos[c]
  show('editor',{i,photos,uploads:new Map(),pending:0,initial:productRevision(i)})
}
function productRevision(i) {
  if(!validDesign(i)) return ''
  const item=collection[i]
  const counts=Object.keys(item.photos).flatMap(colour=>sizes.map(size=>available({i,colour,size})))
  return JSON.stringify([item,counts])
}
function editorPage() {
  const item=collection[page().i]
  const title=item?word('تعديل البلوزة','Edit T-shirt'):word('إضافة بلوزة','Add T-shirt')
  const theme=item?designTheme(item):'art'
  const languages=inArabic()?['ar','en']:['en','ar']
  function field(k,n) {
    const labels=k==='ar'?['الاسم بالعربي','عبارة الخزانة','وصف البلوزة']:['English name','Short caption','Product description']
    const attr=`name="${k}${n}" lang="${k}" dir="${k==='ar'?'rtl':'ltr'}" maxlength="${[48,98,400][n]}"`
    const v=escapeHTML(item?.[k][n] || '')
    return `<label class="editor-field">${labels[n]}${n===2?`<textarea rows="3" ${attr}>${v}</textarea>`:`<input ${attr} value="${v}">`}</label>`
  }
  return `<div class="manager-wrap">
    ${managerHeader(title,true)}
    <form id="product-form" autocomplete="off" novalidate>
      <div class="editor-grid">
        <section class="editor-info">
          <h3>${word('تفاصيل البلوزة','T-shirt details')}</h3>
          <p class="editor-hint">${word('يكفي اسم بلغة واحدة. سنعرضه باللغتين إذا تركت الترجمة فارغة.','One name is enough. We’ll use it in both languages if the translation is blank.')}</p>
          ${languages.map(k=>field(k,0)).join('')}
          <div class="price-theme">
            <label class="editor-field">${word('السعر بالدولار','Price in USD')}
              <input name="price" type="number" dir="ltr" min="0.01" max="99999" step="0.01" required inputmode="decimal" value="${item?.price??''}" placeholder="28.00">
            </label>
            <label class="editor-field">${word('المجموعة','Collection')}
              <select name="theme">${Object.keys(themes).map(t=>`<option value="${t}" ${t===theme?'selected':''}>${themeName(t)}</option>`).join('')}</select>
            </label>
          </div>
          <details class="editor-copy">
            <summary>${word('العبارة والوصف','Captions and descriptions')}<span>${word('اختياري','Optional')}</span></summary>
            ${languages.map(k=>field(k,1)+field(k,2)).join('')}
          </details>
          <fieldset class="editor-options"><legend>${word('الجهة الظاهرة على العلّاقة','Side facing forward')}</legend>
            ${['front','back'].map((side,j)=>`<label><input type="radio" name="side" value="${side}" ${!!item?.back===!!j?'checked':''}>${text(side)}</label>`).join('')}
          </fieldset>
          <fieldset class="editor-options"><legend>${word('الألوان','Colours')}</legend>
            ${shades.map(c=>`<label><input type="checkbox" name="colours" value="${c}" ${item?.photos[c]?'checked disabled':!item && c==='black'?'checked':''}>
              <span class="ink-sample ${c}"></span>${text(c)}</label>`).join('')}
          </fieldset>
          ${item?`<p class="editor-hint">${word('لإيقاف بيع لون، اجعل كل كميّاته صفرًا.','Set every size to zero to stop selling a colour.')}</p>`:''}
        </section>
        <section class="editor-variants">
          <h3>${word('الصور والمقاسات','Photos and sizes')}</h3>
          <p class="editor-hint">${word('اختر من صور ذوق أو ارفع صورة لكل جهة. جرّب صورة بخلفية شفافة لتظهر على العلّاقة.','Pick a ZOUQ photo set or upload each side. A transparent background works best on the hanger.')} <bdi>JPG, PNG, WebP · 12 MB</bdi></p>
          ${[...new Set([...Object.keys(item?.photos || {}),...shades])].map(c=>colourEditor(c,item ? !!item.photos[c] : c==='black')).join('')}
        </section>
      </div>
      <div class="editor-bar">
        <p id="edit-issue" role="alert" class="error"></p>
        <button type="button" class="text-link" data-do="return">${word('إلغاء','Cancel')}</button>
        <button type="submit" class="primary">${icon('check')}${word('حفظ البلوزة','Save T-shirt')}</button>
      </div>
    </form>
  </div>`
}
function colourEditor(colour,enabled) {
  const {photos,i}=page()
  const shot=photos[colour]
  const existing=collection[i]?.photos[colour]
  return `<fieldset class="variant-editor" data-variant="${colour}" ${enabled?'':'hidden disabled'}>
    <legend class="visually-hidden">${text(colour)}</legend>
    <div class="variant-title"><strong><span class="ink-sample ${colour}"></span>${text(colour)}</strong>
      <select data-choice="library" aria-label="${word('صور ذوق','ZOUQ photo set')} · ${text(colour)}">
        <option value="" disabled ${typeof shot==='object'?'selected':''}>${word('صور مخصّصة','Custom photos')}</option>
        ${originals.filter(p=>p.photos[colour]).map(p=>`<option value="${p.photos[colour]}" ${shot===p.photos[colour]?'selected':''}>${p[lang][0]}</option>`).join('')}
      </select>
    </div>
    <div class="photo-inputs">
      ${['front','back'].map(side=>`<div>
        <span class="photo-preview" data-preview="${side}">${shirt(shot,side==='back')}</span>
        <label class="file-action">${icon('picture-icon')}${side==='front'?word('رفع الأمام','Upload front'):word('رفع الخلف','Upload back')}
          <input type="file" class="visually-hidden" data-photo="${side}" accept="image/jpeg,image/png,image/webp" aria-label="${text(side)} · ${text(colour)}">
        </label>
      </div>`).join('')}
    </div>
    <div class="photo-foot"><small class="photo-note" role="status">${photoHint(shot)}</small>
      <button type="button" class="text-link" data-do="restore-photos">${word('استرجاع الصور','Reset photos')}</button></div>
    <div class="stock-title">${word('الكمية لكل مقاس','Quantity by size')}
      <button type="button" class="text-link" data-do="clear-quantities">${word('تصفير الكميات','Set all to zero')}</button>
    </div>
    <div class="edit-sizes" dir="ltr">
      ${sizes.map(size=>{
        const qty=existing?available({i,colour,size}):10
        return `<div class="size-entry">
          <label><input type="checkbox" data-size-toggle="${size}" aria-label="${text(colour)} ${size}" ${qty?'checked':''}>${size}</label>
          <input type="number" data-qty="${size}" data-previous="${qty||1}" aria-label="${word('الكمية','Quantity')} ${text(colour)} ${size}" min="0" max="9999" required inputmode="numeric" value="${qty}">
        </div>`
      }).join('')}
    </div>
  </fieldset>`
}
function photoHint(photo) {
  if(!photo.base && photo.front && !photo.back) return word('نستخدم صورة الأمام للجهتين حتى ترفع الخلف.','Front shown on both sides until you add a back.')
  return typeof photo==='object' ? word('من هذا الجهاز','Local upload') : word('من مكتبة ذوق','ZOUQ library')
}
function showPhotos(group,photo) {
  const state=page()
  state.photos[group.dataset.variant]=photo
  group.querySelector('select').value=typeof photo==='number'?String(photo):''
  for (const el of group.querySelectorAll('[data-preview]')) {
    el.innerHTML=shirt(photo,el.dataset.preview==='back')
  }
  group.querySelector('.photo-note').textContent=photoHint(photo)
  $('#edit-issue').textContent=''
}
function editorError(message,field) {
  $('#edit-issue').textContent=message
  if (field) {
    field.setAttribute('aria-invalid','true')
    field.focus()
  }
}
async function choosePhoto(input,group) {
  const file=input.files[0]
  if(!file) return
  const state=page()
  const c=group.dataset.variant
  const button=$('#product-form button[type=submit]')
  const side=input.dataset.photo
  const status=group.querySelector('.photo-note')
  state.pending++
  input.disabled=button.disabled=true
  status.textContent=word('تحضير الصورة…','Preparing photo…')
  try {
    const blob=await preparePhoto(file)
    if(page()!==state) return
    const id='img-'+crypto.randomUUID()
    imageURLs.set(id,URL.createObjectURL(blob))
    state.uploads.set(id,blob)
    const current=state.photos[c]
    const photo=libraryShot(current) ? {base:current} : {...current}
    if (!collection[state.i]?.photos[c] && side==='front') photo.base=0
    photo[side]=id
    showPhotos(group,photo)
  } catch {
    if(page()===state) {
      status.textContent=photoHint(state.photos[c])
      editorError(word('تعذّر فتح الصورة. اختر JPG أو PNG أو WebP حتى ١٢ ميغابايت.','Choose a valid JPG, PNG or WebP photo up to 12 MB.'),input)
    }
  } finally {
    state.pending--
    button.disabled=!!state.pending
    // Keep the file selected until WebKit has finished decoding its contents.
    input.value=''
    input.disabled=false
  }
}
function changeEditor(input) {
  const group=input.closest('[data-variant]')
  if(input.name==='colours') {
    const zone=sheet.querySelector('[data-variant="'+input.value+'"]')
    zone.disabled=zone.hidden=!input.checked
  }
  if (input.dataset.choice==='library') showPhotos(group,Number(input.value))
  if (input.dataset.photo) choosePhoto(input,group)
  if (input.dataset.sizeToggle) {
    const count=input.closest('.size-entry').querySelector('[data-qty]')
    count.value=input.checked?count.dataset.previous||'1':'0'
    count.removeAttribute('aria-invalid')
  }
}
function discardDraft(state) {
  if(state?.uploads) for(const key of state.uploads.keys()) forgetPhoto(key)
}
function resetStock(group) {
  for(const input of group.querySelectorAll('[data-qty]')) {
    if(input.valueAsNumber>0) input.dataset.previous=input.value
    input.value=0
    input.removeAttribute('aria-invalid')
    input.closest('.size-entry').querySelector('input[type=checkbox]').checked=false
  }
}
function stockInput(input) {
  if(input.valueAsNumber>0) input.dataset.previous=input.value
  input.closest('.size-entry').querySelector('input[type=checkbox]').checked=input.valueAsNumber>0
}
function draftProduct(form,state) {
  const field=name=>form.elements.namedItem(name)
  const get=name=>field(name).value.trim()
  if (!get('ar0') && !get('en0')) return editorError(word('اكتب اسم البلوزة بالعربي أو الإنجليزي.','Enter a name in Arabic or English.'),field(lang+'0'))
  if (!field('price').validity.valid) return editorError(word('أدخل سعرًا من 0.01 إلى 99999 بمنزلتين عشريتين كحد أقصى.','Use a price from 0.01 to 99999 with up to two decimal places.'),field('price'))
  const both=k=>get(lang+k)||get(inArabic()?'en'+k:'ar'+k)
  const copyFor=k=>[get(k+'0')||both(0),get(k+'1')||both(1),get(k+'2')||get(k+'1')||both(2)||both(1)]
  const id=collection[state.i]?.id || 'tee-'+crypto.randomUUID()
  const product={id,price:field('price').valueAsNumber,ar:copyFor('ar'),en:copyFor('en'),
    theme:get('theme'),back:get('side')==='back',photos:{}}
  const stock={}
  for (const group of form.querySelectorAll('[data-variant]:not([disabled])')) {
    const colour=group.dataset.variant
    product.photos[colour]=state.photos[colour]
    for (const input of group.querySelectorAll('[data-qty]')) {
      if(!input.validity.valid) return editorError(word('الكمية عدد صحيح من 0 إلى 9999.','Enter a whole quantity from 0 to 9999.'),input)
      stock[[id,colour,input.dataset.qty].join('-')]=input.valueAsNumber
    }
  }
  if (!Object.keys(product.photos).length) return editorError(word('اختر لونًا واحدًا على الأقل.','Choose at least one colour.'),form.querySelector('[name=colours]'))
  return {product,stock}
}
async function saveProduct(form) {
  const state=page()
  if(state.pending || state.saving) return
  const draft=draftProduct(form,state)
  if(!draft) return
  const {product,stock}=draft
  const keys=imageKeys(product.photos)
  const files=new Map([...state.uploads].filter(([key])=>keys.includes(key)))
  const oldKeys=imageKeys(collection[state.i]?.photos || {})
  state.saving=true
  form.inert=true
  try {
    await writePhotos(files)
    if(page()!==state) {
      await writePhotos(new Map(),[...files.keys()])
      return
    }
    if(state.initial!==productRevision(state.i)) {
      await writePhotos(new Map(),[...files.keys()])
      if(page()===state) editorError(word('تغيّر المنتج أو المخزون في تبويب آخر. أعد فتح البلوزة لمراجعة التحديث.','This product or its stock changed in another tab. Reopen it to review the changes.'))
      return
    }
    const products=ledger.products.slice()
    const index=products.findIndex(p=>p.id===product.id)
    if(index===-1) products.push(product)
    else products[index]=product
    const next={...ledger,products,stock:{...ledger.stock,...stock}}
    localStorage.setItem('zouq.ledger',JSON.stringify(next))
    Object.assign(ledger,readLedger(next))
    for(const key of keys) state.uploads.delete(key)
  } catch {
    if(files.size) writePhotos(new Map(),[...files.keys()]).catch(()=>{})
    if(page()===state) editorError(word('تعذّر الحفظ في هذا المتصفّح. تحقّق من مساحة التخزين وأذونات بيانات الموقع.','Could not save. Check browser storage space and site data permissions.'))
    return
  } finally {
    state.saving=false
    form.inert=false
  }
  const unused=oldKeys.filter(key=>!keys.includes(key) && !ledger.orders.some(o=>o.lines.some(l=>imageKeys([l.design.photo]).includes(key))))
  if(unused.length) {
    unused.forEach(forgetPhoto)
    writePhotos(new Map(),unused).catch(()=>{})
  }
  const i=collection.findIndex(p=>p.id===product.id)
  const colour=Object.keys(product.photos)[0]
  rail.sync()
  rail.select(i,colour,product.back)
  storefront()
  const admin=stack.at(-2)
  Object.assign(admin,{i,colour,tab:'products',query:'',scope:'all',selected:i,scroll:0,opener:null,
    notice:word(`تم حفظ «${product.ar[0]}» في المتجر.`,`Saved “${product.en[0]}” to your store.`)})
  backPage()
  $('.saved-product button').focus({preventScroll:true})
}
