// The manager shares the shop's dialog, catalogue and demo order history.
function managerTabs() {
  return {products:word('المنتجات','Products'),orders:word('الطلبات','Orders'),stock:word('المخزون','Inventory'),reviews:word('الآراء','Reviews')}
}
function openManager(tab) {
  if (!Object.hasOwn(managerTabs(),tab)) tab=ledger.orders.length?'orders':'products'
  show('admin',{tab,i:0,colour:Object.keys(collection[0].photos)[0],query:'',scope:'all'})
}
function changeManagerTab(tab) {
  Object.assign(page(),{tab,query:'',scope:'all',topic:'all',rating:'',notice:'',selected:null,scroll:0})
  render()
  sheet.querySelector('[data-tab="'+tab+'"]').focus({preventScroll:true})
}
function managerHeader(title,editing=false) {
  return `<header class="manager-head">
    ${stack.length>1?action('return','arrow',word('رجوع','Back')):''}
    <img src="assets/zouq.svg" width="106" height="43" alt="ZOUQ">
    <h2 id="sheet-title">${title}</h2>
    <span class="local-note">${word('تجريبي · محفوظ في هذا المتصفّح فقط','Demo · Saved in this browser only')}</span>
    ${editing?'':`<button class="text-link" data-do="manager-language">${icon('globe')}${inArabic()?'EN':'عربي'}</button>`}
    ${closeControl()}
  </header>`
}
function managerMetrics() {
  const orders=ledger.orders.filter(o=>o.status!=='cancelled')
  const value=orders.reduce((sum,o)=>sum+billFor(o.lines,o.delivery,o.promo).total,0)
  const pending=orders.filter(o=>o.status!=='complete').length
  const units=Object.values(ledger.stock).reduce((sum,n)=>sum+n,0)
  const stats=[
    [word('البلوزات','Designs'),collection.length],
    [word('قطع متوفّرة','In stock'),units],
    [word('طلبات مفتوحة','Open orders'),pending],
    [word('قيمة الطلبات','Order value'),price(Math.round(value*100)/100)]
  ]
  return `<dl class="manager-metrics">${stats.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`
}
function adminPage() {
  const {tab,notice,selected}=page()
  const tabs=managerTabs()
  return `<div class="manager-wrap">
    ${managerHeader(word('إدارة المتجر','Store manager'))}
    <div id="manager-overview">${managerMetrics()}</div>
    <div class="manager-nav">
      <nav aria-label="${text('admin')}">${Object.entries(tabs).map(([key,label])=>
        `<button data-do="admin-tab" data-tab="${key}" aria-pressed="${key===tab}">${label}</button>`).join('')}</nav>
      <button class="primary" data-do="new-product">${icon('plus')}${word('إضافة بلوزة','Add T-shirt')}</button>
    </div>
    ${notice?`<div role="status" class="saved-product">${icon('check')}<span>${escapeHTML(notice)}</span>
      <button class="text-link" data-do="item" data-index="${selected}" data-colour="${page().colour}">${word('معاينة','Preview')}${icon('arrow')}</button>
    </div>`:''}
    ${tab==='stock' ? `<section class="stock-panel"><div><h3>${word('الكميات حسب المقاس','Stock by size')}</h3>
      <p>${word('اختر البلوزة واللون، ثم عدّل عدد القطع. أدخل صفرًا للمقاس غير المتوفّر.','Choose a design and colour, then enter the number of pieces. Set unavailable sizes to zero.')}</p></div>
      <div>${stockPage()}</div></section>` : managerTools()}
  </div>`
}
function managerTools() {
  const {tab,query,scope}=page()
  if(tab==='reviews') return reviewDirectory(true)
  const orders=tab==='orders'
  const filters=orders ? {
    all:word('كل الحالات','All statuses'),placed:word('مستلم','Placed'),packed:word('قيد التجهيز','Preparing'),
    sent:word('جاهز أو خرج للتوصيل','Ready or dispatched'),complete:word('تم التسليم','Delivered'),cancelled:word('ملغى','Cancelled')
  } : {all:word('كل المنتجات','All products'),active:word('متوفّر','In stock'),empty:word('نفد المخزون','Sold out'),custom:word('بلوزاتي المضافة','New designs')}
  const hint=orders ? word('رقم الطلب أو اسم البلوزة','Order number or T-shirt name') : word('ابحث عن بلوزة','Search T-shirts')
  return `<div class="manage-tools">
    <label>${icon('search')}<input id="manage-query" type="search" value="${escapeHTML(query)}" maxlength="80" placeholder="${hint}" aria-label="${hint}"></label>
    <select data-choice="manager-scope" aria-label="${word('تصفية','Filter')}">${Object.entries(filters).map(([key,title])=>
      `<option value="${key}" ${scope===key?'selected':''}>${title}</option>`).join('')}</select>
    ${orders?`<button class="text-link" data-do="sample-order">${icon('plus')}${word('إنشاء طلب تجريبي','Create sample order')}</button>`:''}
  </div>
  <div id="manager-results">${managerResults()}</div>`
}
function managerResults() {
  const {tab,scope,query}=page()
  if(tab==='reviews') return reviewResults()
  const normal=s=>s.toLowerCase().replace(/[\u0640\u064B-\u065F]/g,'').replace(/[أإآ]/g,'ا')
  const q=normal(query.trim()).replace(/[٠-٩]/g,ch=>ch.charCodeAt(0)-1632)
  if(tab==='orders') {
    const matches=ledger.orders.filter(o=>
      (scope==='all'||o.status===scope) && normal(['ZQ-'+o.id,...o.lines.flatMap(l=>[l.design.ar,l.design.en])].join(' ')).includes(q))
    if(!ledger.orders.length) return `<div class="manager-empty">${icon('box')}<h3>${word('لا توجد طلبات بعد','No orders yet')}</h3>
      <p>${word('جرّب إنشاء طلب من قطعة متوفّرة، أو أتمّ الشراء من الحقيبة لمتابعة الحالة هنا.','Create a sample order for an available item or check out from the bag to follow its progress here.')}</p></div>`
    if(matches.length) return `<div class="manage-table">
      <div class="manage-order table-labels"><span>${word('الطلب','Order')}</span><span>${word('الاستلام','Delivery')}</span>
        <span>${word('الإجمالي','Total')}</span><span>${word('الحالة','Status')}</span></div>
      ${matches.map(manageOrderRow).join('')}</div>`
  } else {
    const matches=productIndices().filter(i=>{
      const p=collection[i]
      const active=Object.keys(p.photos).some(c=>optionAvailable(i,c))
      return (scope==='all'||(scope==='custom' && !originals[i])||
        (scope==='active' && active)||(scope==='empty' && !active)) &&
        normal([p.ar[0],p.en[0],p.id].join(' ')).includes(q)
    })
    if(matches.length) return `<div class="manage-table">
      <div class="manage-product table-labels"><span>${word('البلوزة','Design')}</span><span>${word('السعر','Price')}</span>
        <span>${word('المقاسات المتوفّرة','Available sizes')}</span><span>${word('المخزون','Stock')}</span></div>
      ${matches.map(manageProductRow).join('')}</div>`
  }
  return `<div class="manager-empty" role="status"><p>${word('ما في نتائج مطابقة.','No matches found.')}</p>
    <button class="text-link" data-do="manager-reset">${word('إظهار الكل','Show all')}</button></div>`
}
function manageProductRow(i) {
  const p=collection[i]
  const colours=Object.keys(p.photos)
  const active=sizes.filter(size=>colours.some(c=>optionAvailable(i,c,size)))
  const stock=colours.reduce((sum,colour)=>sum+sizes.reduce((n,size)=>n+available({i,colour,size}),0),0)
  const name=escapeHTML(p[lang][0])
  const colour=page().selected===i?page().colour:colours[0]
  return `<article class="manage-product ${page().selected===i?'recent-edit':''}">
    <div class="manager-name"><span class="miniature">${shirt(p.photos[colour],p.back)}</span>
      <div><h3 dir="auto">${name}</h3><small>${themeName(designTheme(p))} · ${colours.map(text).join(' / ')}</small></div></div>
    ${price(p.price)}
    <bdi dir="ltr" class="manage-fits">${active.join('  ') || '—'}</bdi>
    <span class="manager-qty ${stock?'':'sold'}">${stock ? word(`${stock} قطعة`,`${stock} in stock`) : word('نفد المخزون','Sold out')}</span>
    <div class="manage-actions">
      ${action('item','eye',word('معاينة ','Preview ')+name,`data-index="${i}" data-colour="${colour}"`)}
      <button data-do="edit-product" class="edit-product" data-index="${i}" aria-label="${word('تعديل ','Edit ')+name}">${icon('pencil')}${word('تعديل','Edit')}</button>
    </div>
  </article>`
}
function manageOrderRow(o) {
  const design=o.lines[0].design
  return `<button class="manage-order" data-do="order" data-manage="1" data-id="${o.id}">
    <span class="manager-name"><span class="miniature">${shirt(design.photo,design.back)}</span>
      <span>${reference(o)}<small>${orderDate(o)}</small></span></span>
    <span class="manage-delivery">${deliveryName(o.delivery)}</span>
    ${price(billFor(o.lines,o.delivery,o.promo).total)}
    <span class="order-status ${o.status}">${statusName(o)}</span>${icon('arrow')}
  </button>`
}
function sampleOrder() {
  const i=productIndices().find(i=>Object.keys(collection[i].photos).some(c=>optionAvailable(i,c)))
  if(i===undefined) {
    if(!$('#manager-results [role=alert]')) $('#manager-results').insertAdjacentHTML('afterbegin',`<p role="alert" class="error">${word('أضف كمية إلى المخزون أولًا.','Add stock first.')}</p>`)
    return
  }
  const colour=Object.keys(collection[i].photos).find(c=>optionAvailable(i,c))
  const size=['M','L','S','XL','XS','XXL'].find(size=>available({i,colour,size}))
  const order=recordOrder([{i,colour,size,qty:1}],5,'cash',false)
  persistLedger()
  storefront()
  Object.assign(page(),{query:'',scope:'all'})
  show('order',{order,manage:true})
}
