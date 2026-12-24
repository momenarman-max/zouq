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
  const saved = page().type==='saved'
  const heading = saved ? text('saved') : text('all')
  return `<div class="gallery container">
    ${topLine(heading,true)}
    ${saved ? '' : `<div class="filter-bar">
      <div class="filter-buttons" role="group" aria-label="${word('اللون','Colour')}">
        ${['all','black','white'].map(key=>`<button data-do="filter" data-key="${key}" aria-pressed="${page().filter===key}">${key==='all'?word('الكل','All'):text(key)}</button>`).join('')}
      </div>
      <label class="search-field">${icon('search')}<input dir="auto" type="search" maxlength="64" aria-label="${text('search')}" placeholder="${word('ابحث عن تصميم','Search designs')}"></label>
    </div>`}
    <div id="results"></div></div>`
}
function renderResults() {
  const {type,filter,query} = page()
  const saved = type==='saved'
  const normal = str => str.toLowerCase().normalize('NFD').replace(/[\u0640\u064B-\u065F]/g,'').replace(/[أإآ]/g,'ا').trim()
  const cards = collection.map((item,i)=>{
    if(saved && !favourites.includes(i)) return ''
    if(filter!=='all' && !item.photos[filter]) return ''
    const haystack = normal([item.ar[0],item.en[0],item.id,...Object.keys(item.photos).flatMap(color=>copy[color])].join(' '))
    if(!normal(query).split(/\s+/).every(w=>haystack.includes(w))) return ''
    const shade = filter==='all' ? Object.keys(item.photos)[0] : filter
    return `<article class="gallery-card">
      <button class="item-link" data-do="item" data-index="${i}" data-colour="${shade}">
        <span class="tile-photo">${shirt(item.photos[shade],item.back)}</span>
        <span class="caption"><strong>${item[lang][0]}</strong>${price(item.price)}</span>
        <span class="colour-list">${Object.keys(item.photos).map(text).join(' / ')}</span>
      </button>${heart(i)}
    </article>`
  }).join('')
  let content
  if (cards) content = `<div class="grid">${cards}</div>`
  else if (saved) content = emptyState('heart',word('المفضلة فارغة','No favourites yet'),word('اضغط على القلب بجانب أي تصميم لحفظه هنا.','Tap the heart on a design to save it here.'))
  else content = `<div class="empty-state" role="status"><h3>${word('ما لقينا قطع مطابقة','No matching designs')}</h3><button class="primary" data-do="reset">${word('إظهار كل القطع','Show all designs')}</button></div>`
  $('#results').innerHTML=content
}
function hangingShirt() {
  const {i,colour,back,type} = page()
  const photo = collection[i].photos[colour]
  return `<button class="solo" data-do="enlarge" aria-label="${word('تكبير الصورة','Zoom image')} ${label(i,colour,back)}">
    <svg class="wood" aria-hidden="true" viewBox="0 0 760 190"><use href="#wood" width="760" height="190"/></svg>
    <svg class="hook" aria-hidden="true" viewBox="0 0 760 190"><use href="#metal" width="760" height="190" overflow="visible"/></svg>
    <span id="picture" class="fabric ${back?'show-back':''}">${bothSides(photo)}</span>
    ${type==='preview' ? '' : `<span class="swing-tag" aria-hidden="true"><svg viewBox="0 0 160 48" preserveAspectRatio="none"><path d="M158 46 Q130 10 7 5 Q-2 4 4 1 Q126 4 158 46Z"/></svg><img src="assets/zouq.svg" alt=""><span class="barcode"></span></span>
    ${icon('zoom')}`}
  </button>`
}
function faceControl() {
  return `<div class="face-control" role="group" aria-label="${word('جهة العرض','View side')}">
    ${['front','back'].map((side,n)=>`<button data-do="side" data-side="${side}" aria-pressed="${!!n===page().back}">${text(side)}</button>`).join('')}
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
        <h2 id="sheet-title">${product[lang][0]}</h2>
        ${faceControl()}
        <button class="text-link preview-details" data-do="product">${word('المقاسات والتفاصيل','Sizes and details')} ${icon('arrow')}</button>
      </div>
    </div>`
}
function productPage() {
  const {i,colour,size} = page()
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
        <div class="product-title"><h2 id="sheet-title">${title}</h2>${price(product.price)}</div>
        <p class="story">${detail}</p>
        <div class="palette"><span>${word('اللون','Colour')}</span><span id="shade-name">${text(colour)}</span>
          <div class="swatches">${Object.keys(product.photos).map(c=>`<button class="swatch ${c}" data-do="colour" aria-label="${text(c)}" aria-pressed="${c===colour}" data-colour="${c}"></button>`).join('')}</div>
        </div>
        <div class="size-row"><span>${word('المقاس','Size')}</span><button class="size-guide" data-do="guide">${icon('ruler')}${word('دليل المقاسات','Size guide')}</button></div>
        <div class="sizes" dir="ltr" role="group" aria-label="${word('المقاس','Size')}">
          ${sizes.map(s=>`<button data-do="size" data-size="${s}" aria-pressed="${s===size}">${s}</button>`).join('')}
        </div>
        <p class="error" id="issue" role="alert"></p>
        <div class="buy">${heart(i)}<button class="primary" data-do="add">${icon('bag')}${word('أضف للحقيبة','Add to bag')}</button></div>
        <p class="demo-note">${word('متجر تجريبي. الأسعار والمقاسات للعرض فقط.','Demo store. Prices and sizes are illustrative.')}</p>
      </div>
    </div>`
}
function sizeGuide() {
  return `<div class="top-line"><h2 id="quick-title">${word('دليل المقاسات','Size guide')}</h2>${closeControl()}</div>
    <p>${word('قارن بتيشيرت مفرود أمامك. قِس العرض من إبط إلى إبط، والطول من أعلى الكتف إلى الحافة السفلية.','Lay a tee flat. Measure the width from pit to pit and the length from the top of the shoulder to the hem.')}</p>
    <table><thead><tr><th>${word('المقاس','Size')}</th><th>${word('العرض (سم)','Width (cm)')}</th><th>${word('الطول (سم)','Length (cm)')}</th></tr></thead>
      <tbody>${sizes.map((s,j)=>`<tr><th>${s}</th><td>${48+j*3}</td><td>${66+j*2}</td></tr>`).join('')}</tbody>
    </table>
    <p class="demo-note">${word('قياسات افتراضية لتجربة المتجر.','Sample measurements for this demo.')}</p>`
}
function closeUp(original) {
  const {i,colour,back} = page()
  const product = collection[i]
  const number = (original && product.alternate || product.photos)[colour]
  return `<div class="top-line"><h2 id="quick-title">${product[lang][0]}</h2>${closeControl()}</div>
    <div class="big-photo">
      ${original ? `<img src="${photoURL(number)}" alt="${product[lang][0]}">` : shirt(number,back)}
    </div><button class="text-link" data-do="original" aria-pressed="${original}">${original ? word('عرض جهة واحدة','Single view') : word('الأمام والخلف معًا','View both sides')}</button>`
}
function bagPage() {
  const content = !bag.length
    ? emptyState('bag',word('حقيبتك فارغة','Your bag is empty'),word('اختر تصميمًا ومقاسًا لإضافته هنا.','Choose a design and a size to add it here.'))
    : `<div class="lines">${bag.map(({i,colour,size,qty},j)=>{
      const product=collection[i]
      return `<article class="bag-line">
        <button class="thumb" data-do="reopen" data-index="${j}" aria-label="${product[lang][0]}">${shirt(product.photos[colour],product.back)}</button>
        <div class="line-body">
          <div class="line-heading"><h3>${product[lang][0]}</h3>${price(product.price*qty)}</div>
          <p>${text(colour)} / <bdi dir="ltr">${size}</bdi></p>
          <div class="line-tools">
            <div class="quantities" dir="ltr">
              ${action('less','minus',word('تقليل الكمية','Reduce quantity'),`data-index="${j}" ${qty<=1?'disabled':''}`)}
              <bdi>${qty}</bdi>
              ${action('more','plus',word('زيادة الكمية','Increase quantity'),`data-index="${j}" ${qty>=10?'disabled':''}`)}
            </div>
            ${action('remove','bin',word('حذف القطعة','Remove item'),`data-index="${j}"`)}
          </div>
        </div>
      </article>`
    }).join('')}</div>
    <div class="bill">
      <div class="bill-total"><strong>${word('المجموع','Subtotal')}</strong>${price(subtotal())}</div>
      <button class="primary" data-do="checkout">${word('متابعة الطلب التجريبي','Demo checkout')}</button>
      <button class="text-link" data-do="close">${word('متابعة التسوّق','Continue shopping')}</button>
    </div>`
  return `${topLine(text('bag'))}${content}`
}
function checkoutPage() {
  return `${topLine(word('مراجعة الطلب','Review order'))}
    <div class="checkout">
      <p>${word('هذا طلب تجريبي. لن تدفع أي مبلغ ولن تُشحن القطع.','This is a demo. No payment will be taken and no items will ship.')}</p>
      ${bag.map(({i,qty,colour,size})=>`<div class="summary-row"><div>${collection[i][lang][0]}<p>${text(colour)} / <bdi dir="ltr">${size} × ${qty}</bdi></p></div>${price(collection[i].price*qty)}</div>`).join('')}
      <fieldset><legend>${word('طريقة الاستلام','Delivery')}</legend>
        <label><input type="radio" name="delivery" value="0" checked>${word('استلام من المتجر','Store pickup')}<span>${word('مجانًا','Free')}</span></label>
        <label><input type="radio" name="delivery" value="5">${word('توصيل للمنزل','Home delivery')}<span>${price(5)}</span></label>
      </fieldset>
      <div class="pay">${word('الدفع عند الاستلام','Payment on delivery')}</div>
    </div>
    <div class="bill">
      <div class="bill-total"><strong>${word('الإجمالي','Total')}</strong>${price(subtotal())}</div>
      <button class="primary" data-do="confirm">${word('تأكيد الطلب التجريبي','Confirm demo order')}</button>
    </div>`
}
function donePage() {
  return `<div class="top-line">${closeControl()}</div>
    <div class="empty-state confirmation">
      ${icon('check')}
      <h2 id="sheet-title">${word('اكتمل الطلب التجريبي','Demo order complete')}</h2>
      <p>${word('تمت المحاكاة فقط. لم نخصم أي مبلغ أو نرسل طلبًا للمتجر.','That was a simulation. There was no charge and no order was sent to the store.')}</p>
      <strong>${word('المجموع','Total')} ${price(page().total)}</strong>
      <button class="primary" data-do="close">${word('العودة للخزانة','Back to the rail')}</button>
    </div>`
}
