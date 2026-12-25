function word(ar, en) { return inArabic() ? ar : en }
function action(key, symbol, title, extra = '') {
  return `<button type="button" class="icon-button" data-do="${key}" aria-label="${title}" title="${title}" ${extra}>${icon(symbol)}</button>`
}
function closeControl() {
  return action('close','close',word('إغلاق','Close'))
}
function topLine(title, full = false) {
  const back = stack.length > 1
    ? action('return','arrow',word('رجوع','Back')) : ''
  return `<div class="top-line ${full ? 'wide' : ''}">${back}
    <h2 id="sheet-title">${title}</h2>${closeControl()}</div>`
}
function heart(i) {
  const saved = favourites.includes(i)
  const title = saved ? word('إزالة من المفضلة','Remove from favourites') : word('إضافة إلى المفضلة','Add to favourites')
  return action('like','heart',title,`aria-pressed="${saved}" data-index="${i}"`)
}
function emptyState(symbol, title, body) {
  return `<div class="empty-state">${icon(symbol)}<h3>${title}</h3><p>${body}</p>
    <button class="primary" data-do="all">${word('تصفّح المجموعة','Browse collection')}</button></div>`
}
function galleryPage() {
  const saved = page().type!=='all'
  const heading = text(page().type)
  return `<div class="gallery container">
    ${topLine(heading,true)}
    ${saved ? '' : `<div class="filter-bar">
      <div class="filter-buttons" role="group" aria-label="${word('اللون','Colour')}">
        ${['all','black','white'].map(key=>`<button data-do="filter" data-key="${key}" aria-pressed="${page().filter===key}">${key==='all'?word('الكل','All'):text(key)}</button>`).join('')}
      </div>
      <label class="search-field">${icon('search')}<input dir="auto" type="search" maxlength="64" aria-label="${text('search')}" placeholder="${word('ابحث عن تصميم','Search designs')}"></label>
    </div>${catalogControls()}`}
    <div id="results"></div></div>`
}
function renderResults() {
  const cards = matchingCards()
  let content
  if (cards) content = `<div class="grid">${cards}</div>`
  else if (page().type==='recent') content=emptyState('grid',text('recent'),word('القطع التي تشاهدها ستظهر هنا.','Your recently viewed designs will appear here.'))
  else if (page().type==='saved') content = emptyState('heart',word('المفضلة فارغة','No favourites yet'),word('اضغط على القلب بجانب أي تصميم لحفظه هنا.','Tap the heart on a design to save it here.'))
  else content = `<div class="empty-state" role="status"><h3>${word('ما لقينا قطع مطابقة','No matching designs')}</h3><button class="primary" data-do="reset">${word('إظهار كل القطع','Show all designs')}</button></div>`
  $('#results').innerHTML=content
}
function hangingShirt() {
  const {i,colour,back,type} = page()
  const photo = collection[i].photos[colour]
  return `<button class="solo" data-do="enlarge" aria-label="${word('تكبير الصورة','Zoom image')} ${escapeHTML(label(i,colour,back))}">
    <svg class="wood" aria-hidden="true" viewBox="0 0 760 190"><use href="#wood" width="760" height="190"/></svg>
    <svg class="hook" aria-hidden="true" viewBox="0 0 760 190"><use href="#metal" width="760" height="190" overflow="visible"/></svg>
    <span id="picture" class="fabric ${back?'show-back':''}">${bothSides(photo)}</span>
    ${type==='preview' ? '' : `<span class="swing-tag" aria-hidden="true"><svg viewBox="0 0 160 48" preserveAspectRatio="none"><path d="M158 46 Q130 10 7 5 Q-2 4 4 1 Q126 4 158 46Z"/></svg><img src="assets/zouq.svg" alt=""><span class="barcode"></span></span>
    ${icon('zoom')}`}
  </button>`
}
function faceControl() {
  return `<div class="photo-actions">
    <div class="face-control" role="group" aria-label="${word('جهة العرض','View side')}">
      ${['front','back'].map((side,n)=>`<button data-do="side" data-side="${side}" aria-pressed="${!!n===page().back}">${text(side)}</button>`).join('')}
    </div>
    <button class="on-model" data-do="studio" aria-haspopup="dialog">${icon('orbit-view')}
      <span>${word('على موديل','On model')} <bdi dir="ltr">360°</bdi></span>
    </button>
  </div>`
}
function previewPage() {
  const {i,colour} = page()
  const product = collection[i]
  const tags = Object.keys(product.photos).map(c=>`<button class="colour-tag ${c}" data-do="colour" data-colour="${c}"
    aria-label="${text(c)}" title="${text(c)}" aria-pressed="${c===colour}">
    <img src="assets/zouq.svg" alt="">${icon('check')}
  </button>`).join('')
  return `<div class="preview-tools">
      ${action('return','arrow',word('العودة للخزانة','Back to rail'))}
      ${heart(i)}
    </div>
    <div class="preview-centre">
      ${hangingShirt()}
      <div class="colour-tags" role="group" aria-label="${word('اللون','Colour')}">${tags}</div>
      <div class="preview-caption">
        <h2 id="sheet-title">${escapeHTML(product[lang][0])}</h2>
        ${faceControl()}
        <button class="text-link preview-details" data-do="product">${word('المقاسات والتفاصيل','Sizes and details')} ${icon('arrow')}</button>
      </div>
    </div>`
}
function productPage() {
  const {i,colour,size,edit} = page()
  const product = collection[i]
  const [title,,detail] = product[lang]
  const backLabel = stack.length>1 ? word('رجوع','Back') : word('العودة للخزانة','Back to rail')
  return `<div class="product-header container">
    <button class="text-link" data-do="return" aria-label="${backLabel}">${icon('arrow')}<span>${backLabel}</span></button>
    <img class="product-brand" src="assets/zouq.svg" alt="ZOUQ">
    ${action('bag','bag',text('bag'))}</div>
    <div class="product">
      <div class="photo-zone">
        ${hangingShirt()}
        ${faceControl()}
      </div>
      <div class="info">
        <div class="product-title"><h2 id="sheet-title">${escapeHTML(title)}</h2>${price(product.price)}</div>
        <div class="product-feedback">${productFeedback(product.id)}</div>
        <p class="story">${escapeHTML(detail)}</p>
        <div class="palette"><span>${word('اللون','Colour')}</span><span id="shade-name">${text(colour)}</span>
          <div class="swatches">${Object.keys(product.photos).map(c=>`<button class="swatch ${c}" data-do="colour" aria-label="${text(c)}" aria-pressed="${c===colour}" data-colour="${c}"></button>`).join('')}</div>
        </div>
        <div class="size-row"><span>${word('المقاس','Size')}</span>
          <button class="size-guide fit-link" data-do="measure" aria-haspopup="dialog">${icon('account')}${word('اعرف مقاسك','Find my size')}</button>
          <button class="size-guide" data-do="guide">${icon('ruler')}${word('دليل المقاسات','Size guide')}</button>
        </div>
        <div class="sizes" dir="ltr" role="group" aria-label="${word('المقاس','Size')}">
          ${sizeButtons(i,colour,size)}
        </div>
        <p id="availability" aria-live="polite">${stockMessage(i,colour,size)}</p>
        <p class="error" id="issue" role="alert"></p>
        <div class="buy">${heart(i)}<button class="primary" data-do="add">${icon('bag')}${edit===undefined?word('أضف للحقيبة','Add to bag'):word('حفظ التعديل','Update bag')}</button></div>
        <div class="product-links">
          ${originals[i]?`<button class="text-link" data-do="copy-link">${icon('link')}${word('نسخ رابط القطعة','Copy product link')}</button>`:
            `<span class="demo-note">${word('بلوزة محفوظة في هذا المتصفّح فقط','Local design in this browser only')}</span>`}
          <button class="text-link" data-do="help">${word('العناية والتوصيل','Care and delivery')}</button>
        </div>
        <p id="copy-status" role="status"></p>
        <p class="demo-note">${word('متجر تجريبي. الأسعار والمقاسات للعرض فقط.','Demo store. Prices and sizes are illustrative.')}</p>
      </div>
    </div>`
}
function sizeGuide() {
  return `<div class="top-line"><h2 id="quick-title">${word('دليل المقاسات','Size guide')}</h2>${closeControl()}</div>
    <p>${word('قارن بتيشيرت مفرود أمامك. قِس العرض من إبط إلى إبط، والطول من أعلى الكتف إلى الحافة السفلية.','Lay a tee flat. Measure the width from pit to pit and the length from the top of the shoulder to the hem.')}</p>
    <table><thead><tr><th>${word('المقاس','Size')}</th><th>${word('العرض (سم)','Width (cm)')}</th><th>${word('الطول (سم)','Length (cm)')}</th></tr></thead>
      <tbody>${sizes.map(s=>`<tr><th>${s}</th><td>${sizeChart[s].width}</td><td>${sizeChart[s].length}</td></tr>`).join('')}</tbody>
    </table>
    <p class="demo-note">${word('قياسات افتراضية لتجربة المتجر.','Sample measurements for this demo.')}</p>`
}
function closeUp(original) {
  const {i,colour,back} = page()
  const product = collection[i]
  const number = product.photos[colour]
  const alternate=originals[i]?.photos[colour]===number ? originals[i].alternate?.[colour] : null
  const title=escapeHTML(product[lang][0])
  const pair=typeof number==='object' ? `<div class="photo-pair">${shirt(number)}${shirt(number,true)}</div>` :
    `<img src="${photoURL(alternate || number)}" alt="${title}">`
  return `<div class="top-line"><h2 id="quick-title">${title}</h2>${closeControl()}</div>
    <div class="big-photo">
      ${original ? pair : shirt(number,back)}
    </div><button class="text-link" data-do="original" aria-pressed="${original}">${original ? word('عرض جهة واحدة','Single view') : word('الأمام والخلف معًا','View both sides')}</button>`
}
function sizeButtons(i,colour,selected) {
  return sizes.map(s=>`<button data-do="size" data-size="${s}" aria-pressed="${s===selected}" ${available({i,colour,size:s})?'':'disabled'}>${s}</button>`).join('')
}
function stockMessage(i,colour,size) {
  if(!optionAvailable(i,colour,size)) return word('نفد هذا الخيار. جرّب لونًا أو مقاسًا آخر.','Sold out. Try a different colour or size.')
  if (!size) return word('اختر مقاسك لمعرفة الكمية المتوفرة.','Select a size to check stock.')
  const n=available({i,colour,size})
  return word(`الكمية المتوفرة من هذا المقاس (${n})`,`${n} in stock in this size`)
}
