// The sample stories are bilingual. A visitor's own words stay as written.
const reviewSamples=[
  ['palm',5,'L','ليان','Layan',
    'لبستها عالبحر وقت الغروب. طلع لون السما نفس لون الطبعة، وصار عندي صورة بغروبين.',
    'I wore it to the beach at dusk. The sky matched the print, so I got two sunsets in one photo.'],
  ['orbit',5,'M','آدم','Adam',
    'من قدّام خوذة صغيرة، ومن ورا رحلة كاملة للقمر. هاي أول بلوزة بحب أتصوّر فيها من ظهري.',
    'A tiny helmet on the front and a whole trip to the moon on the back. My first tee that looks best in a photo from behind.'],
  ['wave',4,'XL','نور','Noor',
    'حبيت كيف الموجة مكمّلة بين الصور الثلاث. اخترت مقاس أكبر عشان ألبسها واسعة مع الجينز.',
    'I love how the wave carries on across all three panels. I went up a size for a looser fit with jeans.'],
  ['shop',5,'','كريم','Karim',
    'كنت محتار بين مقاسين. لفّيت الموديل عالجنب وشفت وين بيوصل الكمّ بكل مقاس. هون حسمتها.',
    'I was between sizes. Turning the model sideways to see where each sleeve ended made the decision easy.'],
  ['peace',4,'S','سلمى','Salma',
    'الجملة عالظهر كانت سبب اختياري. تمنّيت لو في منها أسود كمان.',
    'The line across the back sold me on this one. I wish it came in black too.'],
  ['starry',5,'M','عمر','Omar',
    'الصبح بلبسها تحت قميص مفتوح، وبالليل لحالها. الأزرق بالطبعة حلو مع الاثنين.',
    'Under an open shirt in the morning, on its own at night. The blue in the print works both ways.']
]
let reviewCursor=0

function localReviews() {
  return list('reviews').filter(r=>r && typeof r.id==='string' && /^[a-z0-9-]{1,48}$/.test(r.id) &&
    Number.isInteger(r.stars) && r.stars>=1 && r.stars<=5 &&
    (r.topic==='shop' || collection.some(p=>p.id===r.topic)) &&
    (r.size==='' || sizes.includes(r.size)) &&
    typeof r.name==='string' && r.name.length<=36 &&
    typeof r.comment==='string' && r.comment.trim() && r.comment.length<=280)
}
function allReviews() {
  return [...localReviews(),...reviewSamples.map(([topic,stars,size,ar,en,quote,translation])=>({
    topic,stars,size,name:word(ar,en),comment:word(quote,translation)
  }))]
}
function reviewTopic(id) {
  const item=collection.find(p=>p.id===id)
  return item?escapeHTML(item[lang][0]):word('تجربة المتجر','Shopping experience')
}
function reviewOptions(selected) {
  return ['shop',...productIndices().map(i=>collection[i].id)].map(key=>
    `<option value="${key}" ${key===selected?'selected':''}>${reviewTopic(key)}</option>`).join('')
}
function reviewFilterOptions(topic) {
  return `<option value="all">${word('كل الآراء','All reviews')}</option>${reviewOptions(topic)}`
}
function starRow(n) {
  return `<span class="review-stars" role="img" aria-label="${word(`${n} من 5 نجوم`,`${n} out of 5 stars`)}">
    ${[1,2,3,4,5].map(i=>`<span class="${i<=n?'lit':''}">${icon('review-star')}</span>`).join('')}
  </span>`
}
function reviewAverage(rows) {
  return (rows.reduce((sum,r)=>sum+r.stars,0)/rows.length).toFixed(1)
}
function productFeedback(id) {
  const rows=allReviews().filter(r=>r.topic===id)
  if(!rows.length) return `<button data-do="write-review" data-topic="${id}">${icon('review-star')} ${word('كن أول من يقيّم القطعة','Be the first to review')}</button>`
  const average=reviewAverage(rows)
  const title=rows.some(r=>!r.id)?word('الآراء التجريبية','Demo reviews'):word('الآراء','Reviews')
  return `<button data-do="reviews" data-topic="${id}">${starRow(Math.round(Number(average)))}
    <bdi>${average}</bdi> <span>${title} (${rows.length})</span></button>`
}
function reviewByline(row) {
  const author=escapeHTML(row.name || word('زائر','Guest'))
  return `<div class="review-byline"><strong dir="auto">${author}</strong>
    ${row.size?`<span>${word('المقاس','Size')} <bdi>${row.size}</bdi></span>`:''}
    <span>${row.id?word('رأيك','Your review'):word('رأي تجريبي','Sample review')}</span></div>`
}

// Pair each story with the real print. A general shop review links to the collection.
function reviewPhoto(topic,backdrop=false) {
  const i=collection.findIndex(item=>item.id===topic)
  const item=collection[i<0?2:i]
  const colour=Object.keys(item.photos)[0]
  const tee=shirt(item.photos[colour],item.back)
  if(backdrop) return `<span class="print-card behind" aria-hidden="true"><span>${tee}</span></span>`
  const destination=i<0?'data-do="all"':`data-do="item" data-index="${i}" data-colour="${colour}"`
  return `<button class="print-card" ${destination} aria-label="${i<0?text('all'):text('inspect')+' · '+reviewTopic(topic)}">
    <span class="print-frame ${colour}">${tee}</span>
    <span class="print-caption"><span>${i<0?text('all'):reviewTopic(topic)}</span>${icon('arrow')}</span>
  </button>`
}
function featuredReview(rows) {
  const row=rows[reviewCursor]
  return `<div class="review-art">
      ${reviewPhoto(rows[(reviewCursor+1)%rows.length].topic,true)}
      ${reviewPhoto(row.topic)}
    </div>
    <div class="review-quote" aria-live="polite" aria-atomic="true">
      ${starRow(row.stars)}
      <blockquote dir="auto" class="${row.comment.length>128?'long':''}">${escapeHTML(row.comment)}</blockquote>
      ${reviewByline(row)}
    </div>`
}
function feedbackSection() {
  const rows=allReviews()
  if(reviewCursor>=rows.length) reviewCursor=0
  return `<div class="container review-wrap">
    <div class="section-heading">
      <h2 id="feedback-title" tabindex="-1">${word('ذوق بعيونكم','ZOUQ in your words')}</h2>
      <button class="primary review-write" data-do="write-review">${icon('pencil')}${word('شاركنا رأيك','Write a review')}</button>
    </div>
    <div class="review-show" role="group" aria-label="${text('feedback')}">
      <div class="review-story">${featuredReview(rows)}</div>
      <div class="review-nav">
        ${action('review-prev','arrow',word('الرأي السابق','Previous review'))}
        <bdi class="review-position" dir="ltr">${String(reviewCursor+1).padStart(2,'0')}</bdi>
        <span class="review-track"><span style="width:${100*(reviewCursor+1)/rows.length}%"></span></span>
        <bdi dir="ltr">${String(rows.length).padStart(2,'0')}</bdi>
        ${action('review-next','arrow',word('الرأي التالي','Next review'))}
      </div>
    </div>
    <div class="review-footer">
      <span>${icon('review-star')} <bdi dir="ltr">${reviewAverage(rows)} / 5</bdi> · ${word('متوسط تجريبي','Demo average')}</span>
      ${linkButton('reviews',word('كل الآراء','All reviews')+` (${rows.length})`)}
    </div>
  </div>`
}
function turnReview(step) {
  const rows=allReviews()
  reviewCursor=(reviewCursor+step+rows.length)%rows.length
  $('#feedback .review-story').innerHTML=featuredReview(rows)
  $('#feedback .review-position').textContent=String(reviewCursor+1).padStart(2,'0')
  $('#feedback .review-track span').style.width=(100*(reviewCursor+1)/rows.length)+'%'
}
const boutique=document.querySelector('#boutique')
boutique.addEventListener('keydown',event=>{
  if(event.altKey || event.ctrlKey || event.metaKey || !event.target.closest('.review-show') || !['ArrowLeft','ArrowRight'].includes(event.key)) return
  event.preventDefault()
  event.stopPropagation()
  const onPhoto=event.target.closest('.print-card')
  turnReview((event.key==='ArrowRight')===inArabic()?-1:1)
  if(onPhoto) $('#feedback button.print-card').focus({preventScroll:true})
})
let swipeOrigin
boutique.addEventListener('touchstart',event=>{
  swipeOrigin=event.target.closest('.review-story') && event.touches.length===1?event.touches[0]:null
},{passive:true})
boutique.addEventListener('touchend',event=>{
  if(!swipeOrigin) return
  const dx=event.changedTouches[0].clientX-swipeOrigin.clientX
  const dy=event.changedTouches[0].clientY-swipeOrigin.clientY
  swipeOrigin=null
  if(Math.abs(dx)>42 && Math.abs(dx)>Math.abs(dy)*1.4) {
    if(event.cancelable) event.preventDefault()
    turnReview((dx>0)===inArabic()?1:-1)
  }
},{passive:false})

function reviewsPage() {
  return `${topLine(text('feedback'))}${reviewDirectory(false)}`
}
function reviewDirectory(admin) {
  const {topic,rating}=page()
  return `<div class="review-directory">
    <p class="review-disclaimer">${word('آراء تجريبية مع ما تكتبه في هذا المتصفّح فقط.','Sample reviews and your feedback from this browser only.')}</p>
    <div class="review-filters">
      <select data-review-filter="topic" aria-label="${word('موضوع الرأي','Review topic')}">
        ${reviewFilterOptions(topic)}
      </select>
      <select data-review-filter="rating" aria-label="${word('عدد النجوم','Star rating')}">
        <option value="">${word('كل التقييمات','All ratings')}</option>
        ${[5,4,3,2,1].map(n=>`<option value="${n}" ${Number(rating)===n?'selected':''}>${n} ★</option>`).join('')}
      </select>
    </div>
    ${admin?'':`<button class="primary review-write" data-do="write-review" data-topic="${topic==='all'?'shop':topic}">${icon('pencil')}${word('شاركنا رأيك','Write a review')}</button>`}
    <div id="${admin?'manager-results':'review-results'}">${reviewResults()}</div>
  </div>`
}
function reviewResults() {
  const {topic,rating}=page()
  const rows=allReviews().filter(r=>(!topic || topic==='all' || r.topic===topic) && (!rating || r.stars===Number(rating)))
  if(!rows.length) return `<p class="review-empty" role="status">${word('ما في آراء تطابق اختيارك. جرّب تقييمًا آخر.','No reviews match these filters.')}</p>`
  return `<p class="review-count" role="status">${word('الآراء','Reviews')} (${rows.length}) · <bdi dir="ltr">${reviewAverage(rows)} / 5</bdi></p>
    ${rows.map(r=>`<article class="review-entry">
      <div class="review-meta">${starRow(r.stars)}<strong>${reviewTopic(r.topic)}</strong></div>
      <p dir="auto">${escapeHTML(r.comment)}</p>
      ${reviewByline(r)}
      ${r.id?`<div class="review-tools">
        <button data-do="write-review" data-id="${r.id}">${icon('pencil')}${word('تعديل','Edit')}</button>
        <button data-do="delete-review" data-id="${r.id}">${icon('bin')}${word('حذف','Delete')}</button></div>`:''}
    </article>`).join('')}`
}
function refreshReviewList() {
  if(!sheet.open) return
  const results=sheet.querySelector('.review-directory > [id]')
  if(!results) return
  results.innerHTML=reviewResults()
  const write=$('#sheet .review-write')
  if(write) write.dataset.topic=page().topic==='all'?'shop':page().topic
}
document.querySelector('#sheet').addEventListener('change',e=>{
  const key=e.target.dataset.reviewFilter
  if(!key) return
  page()[key]=e.target.value
  refreshReviewList()
})
function refreshReviews() {
  reviewCursor=0
  $('#feedback').innerHTML=feedbackSection()
  if(page()?.type==='product') $('.product-feedback').innerHTML=productFeedback(collection[page().i].id)
  refreshReviewList()
}

function writeReviews(rows) {
  try { localStorage.setItem('zouq.reviews',JSON.stringify(rows)) }
  catch {
    $('#review-error').textContent=word('تعذّر الحفظ. تأكّد من مساحة المتصفّح وإعدادات التخزين.','Could not save. Check your browser storage settings and space.')
    return false
  }
  refreshReviews()
  return true
}
function reviewDialog(title,content) {
  quick.className='review-dialog'
  quick.innerHTML=`<div class="top-line"><h2 id="quick-title">${title}</h2>${closeControl()}</div>${content}`
  if(!quick.open) {
    quick.showModal()
    // Saving or deleting can replace the button that originally opened the dialog.
    quick.addEventListener('close',()=>{
      if(document.activeElement!==document.body) return
      const target=sheet.open?'.product-feedback button, .review-directory .review-write, [data-review-filter="topic"]':'#feedback .review-write'
      $(target)?.focus({preventScroll:true})
    },{once:true})
  }
  quick.scrollTop=0
}
function confirmReviewRemoval(id) {
  reviewDialog(word('حذف رأيك؟','Delete your review?'),`
    <p>${word('سيُحذف هذا الرأي من المتصفّح ويُحدّث متوسط التقييم.','This removes the review from this browser and updates the average.')}</p>
    <p class="error" id="review-error" role="alert"></p>
    <div class="review-confirm"><button data-do="close">${word('تراجع','Cancel')}</button>
      <button class="primary" data-remove-review>${word('حذف الرأي','Delete review')}</button></div>`)
  quick.querySelector('[data-remove-review]').onclick=()=>{
    if(writeReviews(localReviews().filter(r=>r.id!==id))) quick.close()
  }
}
function openReviewForm(topic='shop',id) {
  const row=localReviews().find(r=>r.id===id)
  const labels=[word('سيئة','Poor'),word('دون المتوقع','Fair'),word('جيدة','Good'),word('جيدة جدًا','Very good'),word('ممتازة','Excellent')]
  const product=page()?.type==='reviews'?stack.at(-2):page()
  const size=row?.size ?? (product?.type==='product' && collection[product.i].id===topic?product.size:'')
  reviewDialog(row?word('تعديل رأيك','Edit your review'):word('شاركنا رأيك','Write a review'),`
    <form id="review-form" novalidate>
      <fieldset><legend>${word('كيف كانت تجربتك؟','How was your experience?')}</legend>
        <div class="rate-row">
          <div class="rate-stars">${labels.map((label,i)=>`
            <label><input type="radio" name="stars" value="${i+1}" aria-label="${i+1} / 5 · ${label}" ${row?.stars===i+1?'checked':''} required>
            ${icon('review-star')}</label>`).join('')}</div>
          <output aria-live="polite"></output>
        </div>
      </fieldset>
      <div class="review-subject">
        <label>${word('عن شو حاب تحكي؟','What are you reviewing?')}
          <select name="topic">${reviewOptions(row?.topic || topic)}</select>
        </label>
        <label class="review-size">${word('المقاس','Size')}
          <select name="size"><option value="">${word('اختياري','Optional')}</option>
            ${sizes.map(s=>`<option ${s===size?'selected':''}>${s}</option>`).join('')}</select>
        </label>
      </div>
      <label>${word('اسمك الأول (اختياري)','First name (optional)')}
        <input name="author" dir="auto" autocomplete="off" maxlength="36" value="${escapeHTML(row?.name || '')}">
      </label>
      <label>${word('رأيك','Your review')}
        <textarea name="comment" rows="4" required minlength="3" maxlength="280" dir="auto" placeholder="${word('شو حبيت؟ وشو ممكن نحسّن؟','What did you like? What could we improve?')}">${escapeHTML(row?.comment || '')}</textarea>
        <bdi class="review-length" dir="ltr"></bdi>
      </label>
      <p class="error" id="review-error" role="alert"></p>
      <button class="primary" type="submit">${row?word('حفظ التعديل','Save changes'):word('إضافة رأيي','Add my review')}</button>
      <p class="demo-note">${word('تجربة محلية. رأيك يظهر في هذا المتصفّح فقط.','Demo only. Your review is visible in this browser only.')}</p>
    </form>`)
  const form=$('#review-form')
  const fields=form.elements
  const error=$('#review-error')
  const rating=form.querySelector('output')
  function update() {
    error.textContent=''
    form.querySelector('.review-size').hidden=fields.topic.value==='shop'
    form.querySelector('.review-length').textContent=fields.comment.value.length+' / 280'
    rating.textContent=labels[Number(fields.stars.value)-1] || ''
  }
  if(matchMedia('(hover:hover)').matches) {
    for(const radio of fields.stars) {
      radio.addEventListener('pointerenter',()=>{rating.textContent=labels[Number(radio.value)-1]})
    }
    form.querySelector('.rate-stars').addEventListener('pointerleave',()=>{
      rating.textContent=labels[Number(fields.stars.value)-1] || ''
    })
  }
  form.addEventListener('input',update)
  update()
  form.addEventListener('submit',event=>{
    event.preventDefault()
    const stars=Number(fields.stars.value)
    const comment=fields.comment.value.trim().replace(/\n{3,}/g,'\n\n')
    if(!stars || comment.length<3) {
      error.textContent=!stars?word('اختر عدد النجوم.','Choose a star rating.'):word('اكتب ٣ أحرف على الأقل.','Write at least 3 characters.')
      const invalid=!stars?fields.stars[0]:fields.comment
      invalid.focus()
      return
    }
    const existing=localReviews()
    if(row && !existing.some(r=>r.id===row.id)) {
      error.textContent=word('حُذف هذا الرأي في تبويب آخر.','This review was deleted in another tab.')
      return
    }
    const topic=fields.topic.value
    const review={id:row?.id || crypto.randomUUID(),stars,comment,topic,
      name:fields.author.value.trim(),size:topic==='shop'?'':fields.size.value}
    if(!writeReviews([review,...existing.filter(r=>r.id!==review.id)])) return
    if(page()?.type==='reviews') {
      Object.assign(page(),{topic,rating:''})
      render()
    }
    reviewDialog(word('شكرًا لمشاركتك','Thank you'),`
      <div class="review-saved" role="status">${starRow(stars)}
        <p>${word('حُفظ رأيك على هذا المتصفّح فقط. يمكنك تعديله أو حذفه من «كل الآراء».','Saved in this browser only. You can edit or delete it under All reviews.')}</p>
        <button class="primary" data-do="close">${word('تم','Done')}</button></div>`)
    quick.querySelector('.primary').focus()
  })
}
