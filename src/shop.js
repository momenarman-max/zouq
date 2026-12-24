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
  drag: ['مرّر المؤشّر أو اسحب','Hover or drag to browse'],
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
const price = n => `<bdi dir="ltr" class="price">$${n}</bdi>`
const label = (i,colour,back) => [collection[i][lang][0],text(colour),text(back?'back':'front')].join(' / ')
function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem('zouq.'+key)) ?? fallback }
  catch { return fallback }
}
function save(key, value) {
  try { localStorage.setItem('zouq.'+key,JSON.stringify(value)) } catch { /* Private windows can keep shopping in memory. */ }
}
let lang = load('language','ar') === 'en' ? 'en' : 'ar'
let current
const rail = createRail({
  isRTL:inArabic, name:label,
  onOpen:()=>openProduct(current),
  onChange:(i,back,colour)=>{
    const item=collection[i]
    const [title,story]=item[lang]
    const changed = current?.i!==i
    current = {i,colour,back}
    $('#blurb h1').textContent = title
    $('#blurb p').textContent = story
    $('.product-open .price').textContent = '$'+item.price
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
}
const sheet = $('#sheet')
const quick = $('#quick')
const page = () => stack.at(-1)
const stack = []
const validDesign = i=> Number.isInteger(i) && !!collection[i]
const list = key=>{ const raw=load(key,[]); return Array.isArray(raw)?raw:[] }
let favourites = [...new Set(list('saved').filter(validDesign))]
let bag = list('bag').filter(x => x && validDesign(x.i) && Object.hasOwn(collection[x.i].photos,x.colour)
    && sizes.includes(x.size) && Number.isInteger(x.qty) && x.qty>0 && x.qty<=10)
const subtotal = () => bag.reduce((sum,line)=>sum+collection[line.i].price*line.qty,0)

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
  const views={all:galleryPage,saved:galleryPage,product:productPage,bag:bagPage,checkout:checkoutPage,done:donePage}
  const state=page()
  sheet.className = 'view-'+state.type
  sheet.innerHTML = views[state.type]()
  if (state.type==='all' || state.type==='saved') {
    if (state.type==='all') $('.search-field input').value=state.query
    renderResults()
  }
  if(!sheet.open) sheet.showModal()
  sheet.scrollTop=state.scroll||0
  const [key,index] = state.opener || []
  const prev = [...sheet.querySelectorAll('[data-do]')].find(el=>el.dataset.do===key && el.dataset.index===index)
  const first = prev || sheet.querySelector('[data-do="return"], [data-do="close"]')
  first?.focus({preventScroll:true})
}
function backPage() {
  if(stack.length<2) sheet.close()
  else { stack.pop(); render() }
}
sheet.addEventListener('cancel',e=>{e.preventDefault();backPage()})
sheet.addEventListener('close',()=>{ stack.length=0 })
for (const dialog of [quick,sheet]) {
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog) return
    const r=dialog.getBoundingClientRect()
    if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close()
  })
}
function openProduct({i,colour,back,size}) {
  const fromRail = !sheet.open && !matchMedia('(prefers-reduced-motion: reduce)').matches
  const start = fromRail && $('.hanger.current').getBoundingClientRect()
  show('product',{i,colour,back,size})
  if (start && start.height) {
    const solo = $('.solo')
    const end = solo.getBoundingClientRect()
    const x = start.left + start.width/2 - end.left - end.width/2
    const y = start.top + start.height/2 - end.top - end.height/2
    solo.animate([
      { transform: `translate(${x}px,${y}px) scale(${start.height/end.height})` },
      { transform: 'none' }
    ], {duration:500,easing:'cubic-bezier(.22,.8,.22,1)'})
  }
}
function chooseColour(colour) {
  const state = page()
  if(state.colour===colour) return
  state.colour=colour
  const number=collection[state.i].photos[colour]
  $('#picture').innerHTML=bothSides(number)
  $('#shade-name').textContent=text(colour)
  updatePressed('colour',colour)
  updatePhoto()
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
  if(page().type==='saved') {
    renderResults()
    const next = sheet.querySelector('[data-do="like"]') || sheet.querySelector('[data-do="close"]')
    next.focus({preventScroll:true})
  } else {
    const parent=button.parentElement
    button.outerHTML=heart(i)
    parent.querySelector('[data-do="like"]').focus({preventScroll:true})
  }
}
function persistBag() {
  save('bag',bag)
  counters()
}
function add() {
  const {i,colour,size}=page()
  if(!size) {
    $('#issue').textContent=word('اختر مقاسك أولًا.','Select your size first.')
    $('.sizes button').focus()
    return
  }
  const same=bag.find(line=>line.i===i && line.colour===colour && line.size===size)
  if(same?.qty>=10) {
    $('#issue').textContent=word('الحد الأقصى 10 قطع من المقاس واللون نفسيهما.','Your bag already has 10 of this size and colour.')
    return
  }
  if(same) same.qty++
  else bag.push({i,colour,size,qty:1})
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
  else line.qty=Math.min(10,Math.max(1,line.qty+(key==='more'?1:-1)))
  persistBag()
  const scroll=sheet.scrollTop
  sheet.innerHTML=bagPage()
  sheet.scrollTop=scroll
  const buttons=[...sheet.querySelectorAll('[data-index="'+Math.min(index,bag.length-1)+'"]:enabled')]
  const focus=buttons.find(el=>el.dataset.do===key) || buttons[0] || sheet.querySelector('[data-do="close"]')
  focus.focus({preventScroll:true})
}
function confirmDemo() {
  const total=subtotal()+Number($('input[name=delivery]:checked').value)
  bag=[]
  persistBag()
  stack.length=0
  show('done',{total})
}
sheet.addEventListener('input',event=>{
  if(event.target.type==='search') { page().query=event.target.value; renderResults() }
  if(event.target.name==='delivery') $('.bill-total .price').textContent='$'+(subtotal()+Number(event.target.value))
})
translate()
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-do]')
  if(!button) return
  switch(button.dataset.do) {
    case 'lang': lang=inArabic()?'en':'ar'; save('language',lang); translate(); break
    case 'prev': rail.move(-1); break
    case 'next': rail.move(1); break
    case 'flip': rail.flip(); break
    case 'product': openProduct(current); break
    case 'close': (quick.open?quick:sheet).close(); break
    case 'return': backPage(); break
    case 'all':
    case 'search':
    case 'saved': {
      const {do:key}=button.dataset
      if(key==='all' && sheet.open) stack.length=0
      show(key==='saved'?'saved':'all',{filter:'all',query:''})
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
      $('.search-field input').value=page().query=''
      page().filter='all'
      updatePressed('filter','all')
      renderResults()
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
    case 'colour': chooseColour(button.dataset.colour); $('#issue').textContent=''; break
    case 'size':
      page().size=button.dataset.size
      updatePressed('size',page().size)
      $('#issue').textContent=''
      break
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
      openProduct({...row,back})
      break
    }
    case 'more':
    case 'less':
    case 'remove': changeLine(Number(button.dataset.index),button.dataset.do); break
    case 'checkout': show('checkout'); break
    case 'confirm': confirmDemo(); break
  }
})
