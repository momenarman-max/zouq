function themeName(key) {
  return {
    all:word('كل المجموعات','All collections'),art:word('لوحات','Art prints'),
    words:word('كلمات','Typography'),studio:word('توقيع ذوق','ZOUQ Studio')
  }[key]
}
function linkButton(key,title,extra='') {
  return `<button class="text-link" data-do="${key}" ${extra}>${title}${icon('arrow')}</button>`
}
function productCard(i,colour,kind='gallery-card') {
  const item=collection[i]
  const hasStock=Object.keys(item.photos).some(c=>optionAvailable(i,c))
  return `<article class="${kind}">
      <button class="item-link" data-do="item" data-index="${i}" data-colour="${colour}">
        <span class="tile-photo">${shirt(item.photos[colour],item.back)}</span>
        <span class="caption"><strong>${escapeHTML(item[lang][0])}</strong>${price(item.price)}</span>
        <span class="colour-list">${hasStock ? Object.keys(item.photos).map(text).join(' / ') : word('نفد المخزون','Sold out')}</span>
      </button>${heart(i)}
    </article>`
}
function selection(ids) {
  return `<div class="picks">${ids.map(i=>productCard(i,Object.keys(collection[i].photos)[0],'pick')).join('')}</div>`
}
function storefront() {
  const campaigns = [
    ['art',2,word('فنّ على قماش','Art you can wear'),word('من موجة هوكوساي إلى سماء فان غوخ.','From Hokusai’s wave to Van Gogh’s sky.')],
    ['words',3,word('كلمات على الظهر','In your own words'),word('اختر الجملة اللي تشبهك.','Find the line that sounds like you.')]
  ]
  $('#boutique').innerHTML=`<section class="collections container" aria-label="${themeName('all')}">
    ${campaigns.map(([key,i,name,copy])=>`<button class="campaign ${key}" data-do="collection" data-theme="${key}">
      <span class="campaign-tee" aria-hidden="true">${shirt(Object.values(collection[i].photos)[0],collection[i].back)}</span>
      <span class="campaign-text"><strong>${name}</strong><span>${copy}</span>
      <span class="browse-link">${word('تسوّق المجموعة','Shop the collection')}${icon('arrow')}</span></span>
    </button>`).join('')}
    </section>
    <section class="container featured">
      <div class="section-heading"><h2>${word('مختارات ذوق','ZOUQ picks')}</h2>${linkButton('all',text('all'))}</div>
      ${selection([4,8,10,6])}
    </section>
    <section id="feedback" aria-labelledby="feedback-title">${feedbackSection()}</section>
    <aside class="offer"><div class="container">
      <span>${word('خصم ١٠٪ في الحقيبة مع الرمز','Get 10% off in your bag with')} <bdi class="coupon-code">ZOUQ10</bdi></span>
      <span>${word('توصيل عادي مجاني للطلبات من','Free standard delivery from')} ${price(freeDelivery)}</span>
      ${linkButton('help',word('الشحن والاستبدال','Delivery and exchanges'))}
    </div></aside>`
  $('#site-footer').innerHTML=`<div class="container footer-links">
    <div class="signature"><img src="assets/zouq.svg" alt="ZOUQ"><p>${word('لكل طبعة حكاية، من آخر ضوء على الشاطئ إلى أوّل نجمة في السماء.','A story in every print, from the last light on the shore to the first star in the sky.')}</p></div>
    <div><h3>${word('تسوّق','Shop')}</h3>
      ${linkButton('all',text('all'))}${linkButton('saved',text('saved'))}${linkButton('recent',text('recent'))}
    </div>
    <div><h3>${word('خدمة العملاء','Customer care')}</h3>
      ${linkButton('feedback',text('feedback'))}
      ${linkButton('orders',text('orders'))}${linkButton('guide',word('دليل المقاسات','Size guide'))}${linkButton('help',text('help'))}
    </div>
    <div><h3>${word('عن ذوق','About ZOUQ')}</h3>
      ${linkButton('about',word('قصتنا','Our story'))}${linkButton('admin',text('admin'))}${linkButton('top',word('العودة للخزانة','Back to the rail'))}
    </div></div>
    <div class="container footnote"><bdi>© ZOUQ</bdi><span>${word('متجر تجريبي. كل الطلبات محفوظة في متصفّحك فقط.','Demo shop. Orders stay in this browser.')}</span></div>`
}
function menuPage() {
  return `${topLine(text('menu'))}
   <nav class="menu-list">
    ${linkButton('all',text('all'))}
    ${Object.keys(themes).map(key=>linkButton('collection',themeName(key),`data-theme="${key}"`)).join('')}
    <hr>
    ${['orders','saved','recent','feedback','help','admin'].map(key=>linkButton(key,text(key))).join('')}
   </nav>
   <p class="demo-note">${word('وفّر ١٠٪ برمز','Save 10% with')} <bdi>ZOUQ10</bdi></p>`
}
function helpPage() {
  const topics=[
    [word('كيف أختار مقاسي؟','Which size should I choose?'),
     word('قارن عرض وطول بلوزة تلبسها مع القياسات في الجدول. القياسات المعروضة تجريبية.','Measure a tee you already wear and compare it with our sample measurements.'),
     linkButton('guide',word('دليل المقاسات','Size guide'))],
    [word('متى يصل طلبي؟','When will my order arrive?'),
     word('الاستلام من المتجر مجاني. التوصيل العادي خلال ٣ إلى ٥ أيام مقابل ٥ دولارات، ومجانًا من ٧٥ دولارًا قبل الخصم. التوصيل السريع خلال يوم إلى يومين مقابل ٩ دولارات. كل المواعيد والأسعار للعرض فقط.','Pickup is free. Standard delivery takes 3–5 days and costs $5, or is free from $75 before discounts. Express delivery takes 1–2 days and costs $9. These are illustrative times and prices.')],
    [word('كيف ألغي الطلب أو أستبدل قطعة؟','How do cancellations and exchanges work?'),
     word('يمكنك إلغاء الطلب من «طلباتي» قبل خروجه للتوصيل أو تجهيزه للاستلام. لتغيير المقاس، ألغِ الطلب ثم أعد القطع للحقيبة وعدّل المقاس. لا يجري شحن أو استبدال فعلي.','Cancel in My orders before dispatch or before an order is ready for pickup. To switch sizes, cancel, reorder and edit the size in your bag. No real shipments or exchanges take place.'),
     linkButton('orders',text('orders'))],
    [word('كيف أعتني بالطباعة؟','How do I care for the print?'),
     word('اتبع تعليمات الملصق. اقلب البلوزة قبل غسلها بماء بارد، وجفّفها في الظل وتجنّب الكيّ فوق الطباعة.','Follow the care label. Wash inside out in cold water, dry in the shade and keep the iron off the print.')],
    [word('أين تُحفظ بياناتي؟','Where is my information stored?'),
     word('تُحفظ اللغة والمفضّلة وآخر المشاهدات والحقيبة والطلبات والمخزون والآراء في هذا المتصفّح. لا نحفظ بيانات التواصل أو العنوان من الطلب، ولا نطلب بطاقة دفع. مسح بيانات الموقع يزيل بيانات التجربة.','Your language, favourites, recently viewed items, bag, orders, stock and reviews stay in this browser. Checkout does not save contact or address details or request payment credentials. Clearing site data removes the demo history.')]
  ]
  if (page().type==='about') return `${topLine(word('قصتنا','Our story'))}
    <div class="about-print">${shirt(6)}</div>
    <p class="story">${word('بدأت فكرة ذوق من سؤال بسيط. أيّ مشهد تحب أن تأخذه معك؟ في الخزانة غروب على شاطئ، ولوحة عتيقة، وجملة قد تحتاج لقراءتها اليوم. لكل تصميم وجهان، اقلبه واكتشف التفاصيل الصغيرة.','ZOUQ started with a question. Which scene would you take with you? A sunset by the shore, an old painting, a line you might need today. Turn each design over for the small details on the other side.')}</p>
    ${linkButton('all',text('all'))}`
  return `${topLine(text('help'))}<p class="story">${word('هذه نسخة تجريبية من ذوق. يمكنك تجربة الشراء والتتبّع من دون دفع أو شحن حقيقي.','This is a ZOUQ demo. Try checkout and order tracking without real payments or shipments.')}</p>
    ${topics.map(([title,answer,link])=>`<details class="question"><summary>${title}</summary><p>${answer}</p>${link||''}</details>`).join('')}`
}
function catalogControls() {
  const {theme,fit,sort}=page()
  const selector=(key,label,options,value)=>`<select data-choice="${key}" aria-label="${label}">${options.map(([id,title])=>`<option value="${id}" ${id===value?'selected':''}>${title}</option>`).join('')}</select>`
  return `<div class="collection-tools">
    ${selector('theme',word('المجموعة','Collection'),['all',...Object.keys(themes)].map(key=>[key,themeName(key)]),theme)}
    ${selector('fit',word('المقاس','Size'),[['all',word('كل المقاسات','All sizes')],...sizes.map(s=>[s,s])],fit)}
    ${selector('sort',word('الترتيب','Sort'),[['featured',word('ترتيب ذوق','Featured')],['low',word('السعر تصاعديًا','Price low to high')],['high',word('السعر تنازليًا','Price high to low')]],sort)}
    <span id="matches" aria-live="polite"></span><button class="text-link" data-do="reset">${word('إعادة ضبط','Reset')}</button>
  </div>`
}
function matchingCards() {
  const {type,query='',filter='all',theme='all',fit='all',sort}=page()
  const normal = str=>str.toLowerCase().normalize('NFD').replace(/[\u0640\u064B-\u065F]/g,'').replace(/[أإآ]/g,'ا')
  const terms=normal(query).trim().split(/\s+/)
  const ids=type==='recent' ? recent : productIndices()
  const matches=[]
  for(const i of ids) {
    const item=collection[i]
    if(type==='saved' && !favourites.includes(i)) continue
    if(theme!=='all' && theme!==designTheme(item)) continue
    const colours=Object.keys(item.photos).filter(c=>(filter==='all'||filter===c) && (fit==='all'||optionAvailable(i,c,fit)))
    if(!colours.length) continue
    const haystack=normal([item.ar[0],item.en[0],item.id,...colours.flatMap(c=>copy[c])].join(' '))
    if(!terms.every(w=>haystack.includes(w))) continue
    const shade=colours.find(c=>terms.some(w=>w && copy[c].some(label=>normal(label)===w))) ||
      colours.find(c=>optionAvailable(i,c)) || colours[0]
    matches.push({i,shade,price:item.price})
  }
  if(sort==='low'||sort==='high') matches.sort((a,b)=>(a.price-b.price)*(sort==='low'?1:-1))
  if($('#matches')) $('#matches').textContent=word(`النتائج (${matches.length})`,`${matches.length} results`)
  return matches.map(({i,shade})=>productCard(i,shade)).join('')
}
