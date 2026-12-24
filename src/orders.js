function bagPage() {
  const content = !bag.length
    ? emptyState('bag',word('حقيبتك فارغة','Your bag is empty'),word('اختر تصميمًا ومقاسًا لإضافته هنا.','Choose a design and a size to add it here.'))
    : `<div class="lines">${bag.map(({i,colour,size,qty},j)=>{
      const product=collection[i]
      return `<article class="bag-line">
        <button class="thumb" data-do="reopen" data-index="${j}" aria-label="${product[lang][0]}">${shirt(product.photos[colour],product.back)}</button>
        <div class="line-body">
          <div class="line-heading"><h3>${product[lang][0]}</h3>${price(product.price*qty)}</div>
          <div class="line-options"><p>${text(colour)} / <bdi dir="ltr">${size}</bdi></p>
            <button class="text-link" data-do="reopen" data-index="${j}">${word('تعديل','Edit')}</button></div>
          ${qty>available(bag[j])?`<p class="low-stock">${word('الكمية المتوفرة','Available')} ${available(bag[j])}</p>`:''}
          <div class="line-tools">
            <div class="quantities" dir="ltr">
              ${action('less','minus',word('تقليل الكمية','Reduce quantity'),`data-index="${j}" ${qty<=1?'disabled':''}`)}
              <bdi>${qty}</bdi>
              ${action('more','plus',word('زيادة الكمية','Increase quantity'),`data-index="${j}" ${qty>=Math.min(10,available(bag[j]))?'disabled':''}`)}
            </div>
            ${action('remove','bin',word('حذف القطعة','Remove item'),`data-index="${j}"`)}
          </div>
        </div>
      </article>`
    }).join('')}</div>
    <div class="bill">
      ${couponForm()}${totals(billFor(bag,0,coupon),false)}
      <button class="primary" data-do="checkout" ${canOrder(bag)?'':'disabled'}>${word('متابعة الطلب التجريبي','Demo checkout')}</button>
      <button class="text-link" data-do="close">${word('متابعة التسوّق','Continue shopping')}</button>
    </div>`
  return `${topLine(text('bag'))}${content}`
}

function couponForm() {
  const remaining = freeDelivery-billFor(bag).subtotal
  return `<div class="shipping-note">${icon('box')}<span>${remaining<=0 ? word('طلبك مؤهّل للتوصيل العادي المجاني.','You qualify for free standard delivery.') :
    word(`أضف قطعًا بقيمة ${price(remaining)} للتوصيل العادي المجاني.`,`You’re ${price(remaining)} away from free standard delivery.`)}</span></div>
    <form id="coupon-form">
      ${coupon ? `<span>${word('تم تطبيق خصم ١٠٪','10% off')} <bdi>ZOUQ10</bdi></span><button type="button" class="text-link" data-do="uncoupon">${word('إزالة','Remove')}</button>` :
        `<input id="coupon-input" aria-label="${word('رمز الخصم','Discount code')}" placeholder="${word('رمز الخصم','Discount code')} · ZOUQ10" autocomplete="off" maxlength="24">
         <button class="text-link" type="submit">${word('تطبيق','Apply')}</button>`}
    </form><p class="error" role="alert" id="promo-error"></p>`
}
function totals(bill,shipping=true) {
  const {subtotal,discount,total}=bill
  const detail = shipping || discount
  return `<div class="totals">
    ${detail ? `<div><span>${word('قيمة القطع','Subtotal')}</span>${price(subtotal)}</div>`:''}
    ${discount ? `<div class="discount"><span>${word('خصم','Discount')} <bdi>ZOUQ10</bdi></span><bdi>−${price(discount)}</bdi></div>`:''}
    ${shipping ? `<div><span>${word('التوصيل','Shipping')}</span>${bill.shipping ? price(bill.shipping) : word('مجانًا','Free')}</div>`:''}
    <div class="bill-total"><strong>${word('الإجمالي','Total')}</strong>${price(total)}</div>
  </div>`
}
function deliveryName(value) {
  return value===0 ? word('استلام من المتجر','Store pickup') : value===5 ? word('توصيل عادي','Standard delivery') : word('توصيل سريع','Express delivery')
}
function deliveryTime(value) {
  return value===0 ? word('خلال يوم','Within one day') : value===5 ? word('٣ إلى ٥ أيام','3–5 days') : word('يوم إلى يومين','1–2 days')
}
function payName(value) {
  return value==='cash' ? word('الدفع عند الاستلام','Pay on receipt') : word('بطاقة تجريبية •••• 4242','Demo card •••• 4242')
}
function summaryLines(lines) {
  return lines.map(({i,qty,colour,size,unit=collection[i].price})=>`<div class="summary-row">
    <span class="miniature">${shirt(collection[i].photos[colour],collection[i].back)}</span>
    <div>${collection[i][lang][0]}<p>${text(colour)} / <bdi dir="ltr">${size} × ${qty}</bdi></p></div>${price(unit*qty)}
  </div>`).join('')
}
function checkoutPage() {
  const field=(id,title,example,type='text')=>`<label class="address-field">${title}
    <input data-field="${id}" type="${type}" value="${example}" maxlength="90" autocomplete="off" required></label>`
  return `<div class="container checkout-wrap">
    ${topLine(word('إتمام الطلب','Checkout'),true)}
    <p class="checkout-note">${word('تجربة فقط. استخدم بيانات المثال، لن نخصم مبلغًا أو نرسل شحنة أو نحفظ عنوانك.','Demo only. Use the sample details. We won’t charge you, ship items or save your address.')}</p>
    <form id="order-form" autocomplete="off" novalidate>
    <div class="checkout-fields">
      <fieldset><legend>${word('بيانات المستلم','Recipient')}</legend>
        <div class="field-pair">${field('name',word('الاسم','Name'),word('نور مثال','Noor Sample'))}${field('phone',word('الهاتف','Phone'),'0000000000','tel')}</div>
      </fieldset>
      <fieldset><legend>${word('طريقة الاستلام','Delivery')}</legend>
        ${[0,5,9].map(method=>{
          const fee=billFor(bag,method).shipping
          return `<label class="option-row"><input type="radio" name="delivery" value="${method}" ${!method?'checked':''}>
          <span>${deliveryName(method)}<small>${deliveryTime(method)}</small></span>
          <span>${fee ? price(fee) : word('مجانًا','Free')}</span></label>`
        }).join('')}
        <div id="address" class="field-pair" hidden>
          ${field('city',word('المدينة','City'),word('عمّان','Amman'))}
          ${field('street',word('الشارع والمبنى','Street and building'),word('شارع المثال، مبنى ١','1 Sample Street'))}
        </div>
      </fieldset>
      <fieldset><legend>${word('طريقة الدفع','Payment')}</legend>
        ${['cash','card'].map(v=>`<label class="option-row"><input type="radio" name="payment" value="${v}" ${v==='cash'?'checked':''}>${payName(v)}</label>`).join('')}
      </fieldset>
    </div>
    <aside class="order-summary">
      <h3>${word('ملخّص الطلب','Order summary')}</h3>
      ${summaryLines(bag)}
      <div id="checkout-totals" aria-live="polite">${totals(billFor(bag,0,coupon))}</div>
      <p id="checkout-error" class="error" role="alert"></p>
      <button class="primary" data-do="confirm" type="submit">${word('تأكيد الطلب التجريبي','Confirm demo order')}</button>
      <button type="button" data-do="return" class="text-link">${word('تعديل الحقيبة','Edit bag')}</button>
    </aside></form></div>`
}
function reference(order) {
  return `<bdi dir="ltr">ZQ-${order.id}</bdi>`
}
function orderDate(order) {
  return new Intl.DateTimeFormat(inArabic()?'ar-JO':'en-GB',{dateStyle:'medium'}).format(order.time)
}
function statusName(order,key=order.status) {
  return {
    placed:word('تم استلام الطلب','Order placed'),
    packed:word('قيد التجهيز','Preparing'),
    sent:order.delivery ? word('خرج للتوصيل','Out for delivery') : word('جاهز للاستلام','Ready for pickup'),
    complete:word('تم التسليم','Delivered'),cancelled:word('ملغى','Cancelled')
  }[key]
}
function donePage() {
  const {order}=page()
  return `<div class="top-line">${closeControl()}</div>
    <div class="empty-state confirmation">
      ${icon('check')}
      <h2 id="sheet-title">${word('اكتمل الطلب التجريبي','Demo order complete')}</h2>
      <p>${word('حفظنا الطلب في هذا المتصفّح. لم نخصم أي مبلغ أو نرسل طلبًا للمتجر.','Saved in this browser. No charge was made and no order was sent to the store.')}</p>
      <strong>${reference(order)} · ${price(billFor(order.lines,order.delivery,order.promo).total)}</strong>
      <button class="primary" data-do="order" data-id="${order.id}">${word('متابعة الطلب','Track order')}${icon('box')}</button>
      <button class="text-link" data-do="close">${word('العودة للخزانة','Back to the rail')}</button>
    </div>`
}
function orderRows(manage=false) {
  if(!ledger.orders.length) return emptyState('box',word('لا توجد طلبات بعد','No orders yet'),word('تظهر طلباتك التجريبية هنا بعد التأكيد.','Your demo orders appear here after checkout.'))
  return `<div class="order-rows">${ledger.orders.map(o=>{
    const {i,colour}=o.lines[0]
    return `<button data-do="order" data-id="${o.id}" class="order-row" ${manage?'data-manage="1"':''}>
      <span class="miniature">${shirt(collection[i].photos[colour],collection[i].back)}</span>
      <span>${reference(o)}<small>${orderDate(o)}</small></span>
      <span>${price(billFor(o.lines,o.delivery,o.promo).total)}<small>${statusName(o)}</small></span>
      ${icon('arrow')}</button>`
  }).join('')}</div>`
}
function ordersPage() {
  return `${topLine(text('orders'))}
    <p class="story">${word('طلبات تجريبية على هذا الجهاز. افتح أي طلب لمتابعته أو طلب القطع مرة ثانية.','Demo orders on this device. Open one to track it or buy the items again.')}</p>
    ${orderRows()}
    <div class="account-links">${linkButton('saved',text('saved'))}${linkButton('recent',text('recent'))}${linkButton('help',text('help'))}</div>`
}
function orderPage() {
  const {order:o,manage}=page()
  const step=statuses.indexOf(o.status)
  const cancelled=step===-1
  return `${topLine(reference(o))}
    <div class="print-brand"><img src="assets/zouq.svg" alt="ZOUQ"><span>${word('إيصال تجريبي','Demo receipt')} · ${statusName(o)}</span></div>
    <p class="demo-note">${word('طلب تجريبي','Demo order')} · ${orderDate(o)}</p>
    ${cancelled ? `<p class="cancelled">${statusName(o)}</p>` :
      `<ol class="timeline">${statuses.map((s,k)=>`<li class="${k<=step?'reached':''}" ${k===step?'aria-current="step"':''}>${statusName(o,s)}</li>`).join('')}</ol>`}
    <div class="order-meta"><span>${deliveryName(o.delivery)} · ${deliveryTime(o.delivery)}</span><span>${payName(o.payment)}</span></div>
    ${summaryLines(o.lines)}${totals(billFor(o.lines,o.delivery,o.promo))}
    <div class="order-actions">
      ${manage ? (!cancelled && step<3 ? `<button class="primary" data-do="advance">${word('تحديث الحالة إلى','Mark as')} «${statusName(o,statuses[step+1])}»</button>` : '') :
      `<button class="primary" data-do="repeat">${word('إعادة الطلب','Order again')}</button>`}
      <p class="error" id="repeat-error" role="alert"></p>
      <button class="text-link" data-do="print">${word('طباعة الإيصال','Print receipt')}</button>
      ${!cancelled && step<2 ? `<button class="text-link" data-do="cancel">${word('إلغاء الطلب','Cancel order')}</button>`:''}
    </div>`
}
function stockPage() {
  const {i,colour}=page()
  const item=collection[i]
  return `<div class="stock-product"><span class="miniature">${shirt(item.photos[colour],item.back)}</span>
    <div><select aria-label="${word('التصميم','Design')}" data-choice="stock-product">
      ${collection.map((p,k)=>`<option value="${k}" ${k===i?'selected':''}>${p[lang][0]}</option>`).join('')}</select>
      <div class="swatches">${Object.keys(item.photos).map(c=>`<button class="swatch ${c}" data-do="stock-colour" aria-pressed="${c===colour}" data-colour="${c}" aria-label="${text(c)}"></button>`).join('')}</div>
    </div></div>
    <form id="stock-form">
      ${sizes.map(size=>`<label><bdi>${size}</bdi><input type="number" inputmode="numeric" min="0" max="9999" required value="${available({i,colour,size})}" data-stock="${size}"></label>`).join('')}
      <button class="primary" type="submit">${word('حفظ الكميات','Save stock')}</button>
      <p id="stock-message" role="status"></p>
    </form>`
}
function adminPage() {
  const activeOrders=ledger.orders.filter(o=>o.status!=='cancelled')
  const total=activeOrders.reduce((s,o)=>s+billFor(o.lines,o.delivery,o.promo).total,0)
  const stock=page().tab==='stock'
  return `${topLine(text('admin'))}
    <p class="story">${word('هذه مساحة تجريبية تخصّ متصفّحك فقط. افتح طلبًا لتحديث حالته أو غيّر الكميات بحسب اللون والمقاس.','This demo workspace is local to this browser. Open an order to update its status or adjust inventory by colour and size.')}</p>
    <div class="report"><span>${word('الطلبات غير الملغاة','Orders excluding cancellations')} <strong>${activeOrders.length}</strong></span>
    <span>${word('قيمة الطلبات','Order value')} <strong>${price(total)}</strong></span></div>
    <div class="filter-buttons admin-tabs"><button data-do="admin-tab" data-tab="orders" aria-pressed="${!stock}">${word('الطلبات','Orders')}</button>
    <button data-do="admin-tab" data-tab="stock" aria-pressed="${stock}">${word('المخزون','Inventory')}</button></div>
    ${stock ? stockPage() : orderRows(true)}`
}
