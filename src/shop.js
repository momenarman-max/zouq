const $ = selector => document.querySelector(selector)
const inArabic = () => lang === 'ar'
const copy = {
  browse: ['تصفّح','Browse'],
  closet: ['خزانة ذوق','ZOUQ Closet'],
  all: ['كل القطع','Collection'],
  search: ['بحث','Search'],
  saved: ['المفضلة','Favourites'],
  bag: ['حقيبة التسوّق','Shopping bag'],
  prev: ['القطعة السابقة','Previous design'],
  next: ['القطعة التالية','Next design'],
  menu: ['القائمة','Menu'],
  recent: ['شاهدتها مؤخرًا','Recently viewed'],
  orders: ['طلباتي','My orders'],
  feedback: ['آراء الزبائن','Customer reviews'],
  admin: ['إدارة المتجر التجريبي','Demo store manager'],
  help: ['الأسئلة والمساعدة','Help and FAQs'],
  discover: ['اكتشف المجموعة','Explore the collection'],
  inspect: ['عرض القطعة','View details'],
  flipBack: ['عرض الخلف','View back'],
  flipFront: ['عرض الأمام','View front'],
  front: ['الأمام','Front'],
  back: ['الخلف','Back'],
  black: ['أسود','Black'],
  white: ['أبيض','White'],
}
const text = key => copy[key][inArabic()?0:1]
const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`
const price = n => `<bdi dir="ltr" class="price">$${Number.isInteger(n)?n:n.toFixed(2)}</bdi>`
const label = (i,colour,back) => [collection[i][lang][0],text(colour),text(back?'back':'front')].join(' / ')
function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem('zouq.'+key)) ?? fallback }
  catch { return fallback }
}
function save(key, value) {
  try { localStorage.setItem('zouq.'+key,JSON.stringify(value)) } catch { /* Private windows can keep shopping in memory. */ }
}
let lang = load('language','ar') === 'en' ? 'en' : 'ar'
const ledger = readLedger(load('ledger',{}))
let current
const rail = createRail({
  isRTL:inArabic, name:label,
  onOpen:openPreview,
  onChange:(i,back,colour)=>{
    const item=collection[i]
    const [title,story]=item[lang]
    const changed = current?.i!==i
    current = {i,colour,back}
    $('#blurb h1').textContent = title
    $('#blurb p').textContent = story
    $('.product-open .price').textContent = '$'+(Number.isInteger(item.price)?item.price:item.price.toFixed(2))
    $('.flip span').textContent = text(back?'flipFront':'flipBack')
    if(changed && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      $('#blurb').animate([{transform:'translateY(6px)',opacity:.4},{transform:'none',opacity:1}],{duration:340,easing:'ease-out'})
  }
})
function translate() {
  document.documentElement.dir = inArabic()?'rtl':'ltr'
  document.documentElement.lang = lang
  document.title = 'ZOUQ | '+ text('closet')
  document.querySelectorAll('[data-t]').forEach(el=>el.textContent=text(el.dataset.t))
  document.querySelectorAll('[data-label]').forEach(el=>el.setAttribute('aria-label',text(el.dataset.label)))
  $('#language span').textContent = inArabic()?'EN':'عربي'
  $('#language').setAttribute('aria-label',inArabic()?'English':'العربية')
  rail.update()
  counters()
  storefront()
}
const sheet = $('#sheet')
const quick = $('#quick')
const page = () => stack.at(-1)
const stack = []
const list = key=>{ const raw=load(key,[]); return Array.isArray(raw)?raw:[] }
let favourites = [...new Set(list('saved').filter(validDesign))]
let bag = list('bag').filter(validLine)
let recent = [...new Set(list('recent').filter(validDesign))]
let coupon = load('coupon',false)===true && bag.length>0
const persistLedger = ()=>save('ledger',ledger)
function remember(i) {
  recent=[i,...recent.filter(n=>n!==i)]
  save('recent',recent)
}

function counters() {
  const count = bag.reduce((n,line)=>n+line.qty,0)
  $('#count').textContent = count
  $('.bag').setAttribute('aria-label',text('bag')+' ('+count+')')
  $('.saved').classList.toggle('filled',!!favourites.length)
  $('.saved').setAttribute('aria-label',text('saved')+' ('+favourites.length+')')
}
function show(type,properties={}) {
  if (page()) {
    page().scroll = sheet.scrollTop
    const focused = document.activeElement.closest('[data-do]')
    page().opener = focused && [focused.dataset.do,focused.dataset.index]
  }
  stack.push({type,...properties})
  render()
}
function render() {
  const views={
    all:galleryPage,saved:galleryPage,recent:galleryPage,preview:previewPage,product:productPage,
    bag:bagPage,checkout:checkoutPage,done:donePage,orders:ordersPage,order:orderPage,
    menu:menuPage,help:helpPage,about:helpPage,admin:adminPage,editor:editorPage,reviews:reviewsPage
  }
  const state=page()
  sheet.className = 'view-'+state.type
  sheet.innerHTML = views[state.type]()
  if (views[state.type]===galleryPage) {
    if (state.type==='all') $('.search-field input').value=state.query
    renderResults()
  }
  if(!sheet.open) sheet.showModal()
  sheet.scrollTop=state.scroll||0
  if (state.type==='preview') rail.framePreview()
  const [key,index] = state.opener || []
  const prev = [...sheet.querySelectorAll('[data-do]')].find(el=>el.dataset.do===key && el.dataset.index===index)
  const first = prev || sheet.querySelector('[data-do="return"], [data-do="close"]')
  first?.focus({preventScroll:true})
}
function closeDialog(dialog) {
  if(dialog===sheet) {
    // The native close event runs later. A reload immediately after dismissal
    // must already have the storefront URL, even on a direct manager link.
    const url=new URL(location.href)
    if(url.searchParams.has('admin')) {
      url.searchParams.delete('admin')
      history.replaceState(null,'',url.href)
    }
    discardDraft(page())
    stack.length=0
  }
  dialog.close()
}
function backPage() {
  if (page()?.type==='preview') return closePreview()
  if (stack.length<2) return closeDialog(sheet)
  const previous = stack.pop()
  discardDraft(previous)
  if (page().type==='preview') {
    const {i,colour,back,size} = previous
    Object.assign(page(),{colour,back,size})
    rail.select(i,colour,back)
  }
  render()
}
sheet.addEventListener('cancel',e=>{e.preventDefault();backPage()})
for (const dialog of [quick,sheet]) {
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog) return
    if (dialog===sheet && page()?.type==='preview') return closePreview()
    const r=dialog.getBoundingClientRect()
    if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) closeDialog(dialog)
  })
}
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
function shirtPose(element) {
  const box = element.getBoundingClientRect()
  const scale = Number(element.style.getPropertyValue('--scale')) || 1
  const yaw = element.style.getPropertyValue('--yaw') || '0deg'
  return {x:box.left+box.width/2,y:box.top+box.height/2,height:box.height*scale,yaw}
}
function moveShirt(from, returning=false) {
  const solo = $('.solo')
  const to = shirtPose(solo)
  const pose = `translate(${from.x-to.x}px,${from.y-to.y}px) scale(${from.height/to.height}) perspective(2600px) rotateY(${from.yaw})`
  return solo.animate([{transform:pose},{transform:'none'}], {
    id:'shirt-flight',
    duration:returning ? 360 : 560,
    direction:returning ? 'reverse' : 'normal',
    easing:returning ? 'cubic-bezier(.65,0,.72,.35)' : 'cubic-bezier(.22,.78,.22,1)'
  })
}
function openPreview() {
  const start = shirtPose($('.hanger.current'))
  remember(current.i)
  show('preview',current)
  if (!reduceMotion.matches) moveShirt(start)
}
function closePreview() {
  if (reduceMotion.matches) return closeDialog(sheet)
  if (sheet.classList.contains('leaving')) return
  const flight = $('.solo').getAnimations().find(animation=>animation.id==='shirt-flight')
  sheet.classList.add('leaving')
  if (flight) flight.reverse()
  const motion = flight || moveShirt(shirtPose($('.hanger.current')),true)
  motion.onfinish = ()=>closeDialog(sheet)
}
function openProduct({i,colour,back,size,edit}) {
  remember(i)
  const source = sheet.open ? sheet.querySelector('.solo') : document.activeElement?.closest('.pick,.print-card') ? null : $('.hanger.current')
  const start = source && shirtPose(source)
  show('product',{i,colour,back,size,edit})
  if (start?.height && !reduceMotion.matches) moveShirt(start)
}
function chooseColour(colour) {
  const state = page()
  if(state.colour===colour) return
  state.colour=colour
  const number=collection[state.i].photos[colour]
  $('#picture').innerHTML=bothSides(number)
  if (!optionAvailable(state.i,colour,state.size)) state.size=undefined
  if (state.type==='product') {
    $('#shade-name').textContent=text(colour)
    $('.sizes').innerHTML=sizeButtons(state.i,colour,state.size)
    $('#availability').textContent=stockMessage(state.i,colour,state.size)
  }
  updatePressed('colour',colour)
  updatePhoto()
}
function chooseSize(size) {
  const state=page()
  if(!optionAvailable(state.i,state.colour,size)) return
  state.size=size
  if(state.type==='product') {
    updatePressed('size',size)
    $('#availability').textContent=stockMessage(state.i,state.colour,size)
    $('#issue').textContent=''
  }
}
function updatePhoto() {
  const {i,colour,back}=page()
  $('.solo').setAttribute('aria-label',word('تكبير الصورة','Zoom image')+' '+label(i,colour,back))
  rail.select(i,colour,back)
}
function updatePressed(group,value) {
  sheet.querySelectorAll('[data-do="'+group+'"]').forEach(btn=>{
    const selected=group==='filter'?btn.dataset.key===value:btn.dataset[group]===value
    btn.setAttribute('aria-pressed',selected)
  })
}
function toggleSaved(i,button) {
  favourites=favourites.includes(i)?favourites.filter(id=>id!==i):[...favourites,i]
  save('saved',favourites)
  counters()
  if(page()?.type==='saved') {
    renderResults()
    const next = sheet.querySelector('[data-do="like"]') || sheet.querySelector('[data-do="close"]')
    next.focus({preventScroll:true})
  } else {
    button.setAttribute('aria-pressed',String(favourites.includes(i)))
  }
  document.querySelectorAll('[data-do="like"][data-index="'+i+'"]').forEach(el=>{
    const saved=favourites.includes(i)
    el.setAttribute('aria-pressed',String(saved))
    el.title=saved?word('إزالة من المفضلة','Remove from favourites'):word('إضافة إلى المفضلة','Add to favourites')
    el.setAttribute('aria-label',el.title)
  })
}
function persistBag() {
  if (!bag.length) coupon=false
  save('coupon',coupon)
  save('bag',bag)
  counters()
}
function add() {
  const {i,colour,size,edit}=page()
  if(!size) {
    $('#issue').textContent=word('اختر مقاسك أولًا.','Select your size first.')
    $('.sizes button').focus()
    return
  }
  const qty=bag[edit]?.qty || 1
  const next=combineLines(bag.filter((_,j)=>j!==edit),[{i,colour,size,qty}])
  if(!next) {
    $('#issue').textContent=word('الكمية تتجاوز المتوفر أو الحد الأقصى ١٠ قطع. جرّب مقاسًا آخر.','This exceeds stock or the 10-item limit. Try a different size.')
    return
  }
  bag=next
  persistBag()
  showBag()
}
function showBag() {
  const prior=stack.findIndex(s=>s.type==='bag')
  if(prior!==-1) { stack.splice(prior+1);render() }
  else show('bag')
}
function changeLine(index,key) {
  const line=bag[index]
  if(key==='remove') bag.splice(index,1)
  else if(key==='more') line.qty=Math.min(10,available(line),line.qty+1)
  else line.qty=Math.max(1,line.qty-1)
  persistBag()
  const scroll=sheet.scrollTop
  sheet.innerHTML=bagPage()
  sheet.scrollTop=scroll
  const buttons=[...sheet.querySelectorAll('[data-index="'+Math.min(index,bag.length-1)+'"]:enabled')]
  const focus=buttons.find(el=>el.dataset.do===key) || buttons[0] || sheet.querySelector('[data-do="close"]')
  focus.focus({preventScroll:true})
}
function confirmDemo() {
  const error=$('#checkout-error')
  sheet.querySelectorAll('.field-error').forEach(el=>el.remove())
  const delivery=Number($('input[name=delivery]:checked').value)
  const payment=$('input[name=payment]:checked').value
  for(const field of sheet.querySelectorAll('[data-field]')) {
    if(field.closest('[hidden]')) continue
    const value=field.value.trim()
    const phone=field.type==='tel'
    const ok=phone ? /^[+\d٠-٩\s()-]+$/.test(value) && /^[\d٠-٩]{7,15}$/.test(value.replace(/[^\d٠-٩]/g,'')) : value.length>=2
    field.setAttribute('aria-invalid',String(!ok))
    if(!ok) {
      error.textContent=phone ? word('أدخل رقمًا تجريبيًا من ٧ إلى ١٥ خانة.','Use 7 to 15 digits for the sample phone number.') :
        word('أكمل بيانات المستلم والاستلام.','Complete the recipient and delivery details.')
      const warning = document.createElement('small')
      warning.className='error field-error'
      warning.textContent=error.textContent
      field.after(warning)
      field.focus()
      return
    }
  }
  const order=recordOrder(bag,delivery,payment,coupon)
  if(!order) {
    error.textContent=word('راجع الكميات في الحقيبة.','Please check the quantities in your bag.')
    return
  }
  persistLedger()
  bag=[]
  persistBag()
  stack.length=0
  show('done',{order})
}
function openGallery(type='all',theme='all') {
  show(type,{filter:'all',theme,fit:'all',sort:'featured',query:''})
}
function selectStock(i) {
  Object.assign(page(),{i,colour:Object.keys(collection[i].photos)[0]})
  render()
}
function repeatOrder() {
  const next=combineLines(bag,page().order.lines)
  if(!next) {
    $('#repeat-error').textContent=word('لا تكفي الكميات المتوفرة أو تجاوزت حدّ الحقيبة. لم نغيّر حقيبتك.','Insufficient stock or bag limit reached. Your bag is unchanged.')
    return
  }
  bag=next
  persistBag()
  showBag()
}
function updateOrder(cancel=false) {
  changeStatus(page().order,cancel)
  persistLedger()
  render()
}
// Let a shopper watch fulfilment from another tab on this device.
window.addEventListener('storage',event=>{
  if(event.key==='zouq.reviews') refreshReviews()
  if (event.key==='zouq.ledger') {
    const incoming=load('ledger',{})
    const changed=JSON.stringify(ledger.products)!==JSON.stringify(incoming.products||[])
    Object.assign(ledger,readLedger(incoming))
    if(changed) rail.sync()
    for (const entry of stack) {
      if(entry.order) entry.order=ledger.orders.find(o=>o.id===entry.order.id) || entry.order
      if(entry.size && !optionAvailable(entry.i,entry.colour,entry.size)) entry.size=undefined
    }
    storefront()
    if (!page()) return
    if (['all','recent','saved'].includes(page().type)) renderResults()
    if (page().type==='editor') {
      if(page().initial!==productRevision(page().i)) editorError(word('تغيّر المنتج أو مخزونه في تبويب آخر. أعد فتحه قبل التعديل.','Stock or details changed in another tab. Reopen this product before editing.'))
      return
    }
    if (page().type==='checkout' && changed) {
      showBag()
      return
    }
    if (page().type==='admin' && page().tab!=='stock') {
      $('#manager-overview').innerHTML=managerMetrics()
      if(changed && page().tab==='reviews') {
        $('[data-review-filter="topic"]').innerHTML=reviewFilterOptions(page().topic)
      }
      $('#manager-results').innerHTML=managerResults()
      return
    }
    if (['orders','order','bag','admin','product','preview','reviews'].includes(page().type)) {
      if(quick.open && changed) quick.close()
      page().scroll=sheet.scrollTop
      render()
    }
  }
  if (event.key==='zouq.bag' || event.key==='zouq.coupon') {
    bag=list('bag').filter(validLine)
    coupon=bag.length>0 && load('coupon',false)===true
    counters()
    if (page()?.type==='bag') render()
    if (page()?.type==='checkout' || page()?.edit!==undefined) {
      if(quick.open) quick.close()
      showBag()
    }
  }
})
async function shareProduct() {
  const {i,colour}=page()
  const url=new URL(location.protocol==='file:'?'https://zouq-gamma.vercel.app/':location.href)
  url.search=new URLSearchParams({design:collection[i].id,colour})
  url.hash=''
  const status=$('#copy-status')
  try {
    await navigator.clipboard.writeText(url.href)
    status.textContent=word('تم نسخ الرابط','Link copied')
  } catch {
    const field=document.createElement('input')
    field.value=url.href
    field.readOnly=true
    field.setAttribute('aria-label',word('رابط القطعة','Product link'))
    status.replaceChildren(field)
    field.select()
  }
}
sheet.addEventListener('submit',event=>{
  event.preventDefault()
  if(event.target.id==='product-form') saveProduct(event.target)
  if(event.target.id==='order-form') confirmDemo()
  if(event.target.id==='coupon-form'){
    if($('#coupon-input').value.trim().toUpperCase()!==couponCode) {
      $('#promo-error').textContent=word('الرمز غير صحيح. جرّب ZOUQ10.','Invalid code. Try ZOUQ10.')
      return
    }
    coupon=true
    persistBag()
    render()
    $('#coupon-form button').focus()
  }
  if(event.target.id==='stock-form') {
    const {i,colour}=page()
    for(const input of sheet.querySelectorAll('[data-stock]')) {
      ledger.stock[stockKey({i,colour,size:input.dataset.stock})]=input.valueAsNumber
    }
    persistLedger()
    $('#stock-message').textContent=word('تم حفظ المخزون على هذا الجهاز.','Stock saved on this device.')
    $('#manager-overview').innerHTML=managerMetrics()
    storefront()
  }
})
sheet.addEventListener('input',event=>{
  const input=event.target
  if(input.type==='search') {
    page().query=input.value
    if(input.id==='manage-query') $('#manager-results').innerHTML=managerResults()
    else renderResults()
  }
  if(page()?.type==='editor') {
    input.removeAttribute('aria-invalid')
    $('#edit-issue').textContent=''
    if(input.dataset.qty) stockInput(input)
  }
  if(input.dataset.field) {
    input.removeAttribute('aria-invalid')
    input.parentElement.querySelector('.field-error')?.remove()
    $('#checkout-error').textContent=''
  }
  if(input.name==='delivery') {
    $('#address').hidden=input.value==='0'
    $('#checkout-totals').innerHTML=totals(billFor(bag,Number(input.value),coupon))
  }
})
sheet.addEventListener('change',event=>{
  const field=event.target
  const key=field.dataset.choice
  if(page().type==='editor') changeEditor(field)
  if(key==='manager-scope') {
    page().scope=field.value
    $('#manager-results').innerHTML=managerResults()
  }
  if(key==='stock-product') selectStock(Number(field.value))
  if(['theme','fit','sort'].includes(key)) {
    page()[key]=field.value
    renderResults()
  }
})
translate()
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-do]')
  if(!button) return
  switch(button.dataset.do) {
    case 'feedback':
      if(sheet.open) closeDialog(sheet)
      $('#feedback').scrollIntoView({block:'center',behavior:reduceMotion.matches?'instant':'smooth'})
      $('#feedback-title').focus({preventScroll:true})
      break
    case 'review-prev': turnReview(-1);break
    case 'review-next': turnReview(1);break
    case 'reviews': show('reviews',{topic:button.dataset.topic || 'all'});break
    case 'write-review': openReviewForm(button.dataset.topic,button.dataset.id);break
    case 'delete-review': confirmReviewRemoval(button.dataset.id);break
    case 'lang': lang=inArabic()?'en':'ar'; save('language',lang); translate(); break
    case 'top':
    case 'discover': {
      const destination=button.dataset.do==='top' ? $('.store') : $('#boutique')
      destination.scrollIntoView({behavior:reduceMotion.matches?'instant':'smooth'})
      destination.querySelector('button')?.focus({preventScroll:true})
      break
    }
    case 'menu':
    case 'orders':
    case 'help':
    case 'about': show(button.dataset.do); break
    case 'admin': openManager();break
    case 'admin-tab':changeManagerTab(button.dataset.tab);break
    case 'manager-reset':changeManagerTab(page().tab);break
    case 'manager-language':lang=inArabic()?'en':'ar';save('language',lang);translate();render();break
    case 'sample-order':sampleOrder();break
    case 'new-product':editProduct();break
    case 'edit-product':editProduct(Number(button.dataset.index));break
    case 'clear-quantities':resetStock(button.closest('[data-variant]'));break
    case 'restore-photos':{
      const group=button.closest('[data-variant]')
      const colour=group.dataset.variant
      showPhotos(group,originals[page().i]?.photos[colour] || collection[page().i]?.photos[colour] || originals[0].photos[colour])
      break
    }
    case 'stock-colour':page().colour=button.dataset.colour;render();break
    case 'order': {
      const order=ledger.orders.find(o=>o.id===Number(button.dataset.id))
      if(order) show('order',{order,manage:!!button.dataset.manage})
      break
    }
    case 'repeat':repeatOrder();break
    case 'advance':updateOrder();break
    case 'cancel':
      quick.className='guide'
      quick.innerHTML=`<div class="top-line"><h2 id="quick-title">${word('إلغاء الطلب؟','Cancel order?')}</h2>${closeControl()}</div>
        <p class="story">${word('سنلغي هذا الطلب التجريبي ونعيد القطع للمخزون.','This cancels the demo order and returns the pieces to stock.')}</p>
        <button data-do="confirm-cancel" class="primary">${word('تأكيد الإلغاء','Confirm cancellation')}</button>`
      quick.showModal()
      break
    case 'confirm-cancel':quick.close();updateOrder(true);break
    case 'print':window.print();break
    case 'copy-link':shareProduct();break
    case 'studio':openStudio();break
    case 'measure':openStudio(true);break
    case 'prev': rail.move(-1); break
    case 'next': rail.move(1); break
    case 'flip': rail.flip(); break
    case 'product': openProduct(page()?.type==='preview'?page():current); break
    case 'close': closeDialog(quick.open?quick:sheet); break
    case 'return': backPage(); break
    case 'collection': openGallery('all',button.dataset.theme);break
    case 'recent':
    case 'all':
    case 'search':
    case 'saved': {
      const {do:key}=button.dataset
      openGallery(key==='search'?'all':key)
      if(key==='search') sheet.querySelector('input').focus()
      break
    }
    case 'item': {
      const i=Number(button.dataset.index)
      const colour=button.dataset.colour
      const back=!!collection[i].back
      rail.select(i,colour,back)
      openProduct({i,colour,back})
      break
    }
    case 'reset':
      Object.assign(page(),{query:'',filter:'all',theme:'all',fit:'all',sort:'featured'})
      render()
      $('.search-field input').focus()
      break
    case 'filter':
      page().filter=button.dataset.key
      updatePressed('filter',page().filter)
      renderResults()
      break
    case 'like': toggleSaved(Number(button.dataset.index),button); break
    case 'side':
      page().back=button.dataset.side==='back'
      $('#picture').classList.toggle('show-back',page().back)
      updatePressed('side',button.dataset.side)
      updatePhoto()
      break
    case 'colour':
      chooseColour(button.dataset.colour)
      if ($('#issue')) $('#issue').textContent=''
      break
    case 'size': chooseSize(button.dataset.size); break
    case 'guide':
    case 'enlarge':
      quick.className=button.dataset.do
      quick.innerHTML=quick.className==='guide'?sizeGuide():closeUp(false)
      quick.showModal()
      break
    case 'original':
      quick.innerHTML=closeUp(button.getAttribute('aria-pressed')!=='true')
      quick.querySelector('[data-do="original"]').focus({preventScroll:true})
      break
    case 'bag': showBag(); break
    case 'add': add(); break
    case 'reopen': {
      const row=bag[Number(button.dataset.index)]
      const back=!!collection[row.i].back
      rail.select(row.i,row.colour,back)
      openProduct({...row,back,edit:Number(button.dataset.index)})
      break
    }
    case 'more':
    case 'less':
    case 'remove': changeLine(Number(button.dataset.index),button.dataset.do); break
    case 'checkout': show('checkout'); break
    case 'uncoupon':coupon=false;persistBag();render();$('#coupon-input').focus();break
  }
})

function openSharedDesign() {
  const params=new URLSearchParams(location.search)
  if(params.has('admin')) return openManager(params.get('admin'))
  const i=collection.findIndex(item=>item.id===params.get('design'))
  if(i<0) return
  const {photos,back}=collection[i]
  const selected=params.get('colour')
  const colour=Object.hasOwn(photos,selected)?selected:Object.keys(photos)[0]
  rail.select(i,colour,!!back)
  openProduct({i,colour,back:!!back})
  const view=params.get('view')
  if(view==='360' || view==='fit') {
    const size=params.get('size')
    if(sizes.includes(size)) chooseSize(size)
    openStudio(view==='fit')
  }
}
openSharedDesign()
