function studioView({i,colour}) {
  const p=collection[i]
  const instruction=word('اسحب الموديل لتدويره','Drag the model to rotate')
  const zoomButton=(step,ic,title)=>`<button data-zoom="${step}" aria-label="${title}" title="${title}">${icon(ic)}</button>`
  return `<div class="fitting-room">
    ${closeControl()}
    <div class="studio-stage" aria-busy="true">
      <img class="studio-mark" src="assets/zouq.svg" width="102" height="32" alt="ZOUQ">
      <div class="studio-floor"></div>
      <canvas aria-label="${escapeHTML(p[lang][0])} · 360°" role="img"></canvas>
      <div class="studio-loading" role="status">${word('نجهّز الموديل…','Loading model…')}</div>
      <div class="studio-zoom">
        ${zoomButton(1,'plus',word('تكبير الطبعة','Zoom in'))}
        ${zoomButton(-1,'minus',word('تصغير وعرض الموديل','Zoom out'))}
      </div>
      <span class="studio-hint">${icon('drag')}${instruction}</span>
    </div>
    <div class="studio-panel">
      <div class="studio-summary">
        <div class="studio-title">
          <span>${icon('orbit-view')} ${word('على الموديل','On the model')} <bdi dir="ltr">360°</bdi></span>
          <h2 id="quick-title">${escapeHTML(p[lang][0])}</h2>
          ${price(p.price)}
        </div>
        <div class="studio-shades">
          <span>${word('اللون','Colour')} · <strong>${text(colour)}</strong></span>
          <div class="swatches" role="group" aria-label="${word('اللون','Colour')}">
            ${Object.keys(p.photos).map(c=>`<button class="swatch ${c}" data-shade="${c}" aria-label="${text(c)}" title="${text(c)}" aria-pressed="${colour===c}"></button>`).join('')}
          </div>
        </div>
      </div>
      <div class="studio-fit">
        <div class="fit-heading">
          <span>${word('المقاس','Size')}</span>
          <span class="fit-measures" role="status"></span>
        </div>
        <div class="sizes" dir="ltr" role="group" aria-label="${word('المقاس على الموديل','Size on model')}">
          ${sizes.map(size=>`<button data-fit="${size}">${size}</button>`).join('')}
        </div>
      </div>
      <div class="studio-turn">
        <div class="angle-control" dir="ltr">
          <input type="range" min="0" max="360" step="1" aria-label="${word('زاوية الدوران','Rotation angle')}">
          <output aria-live="off"></output>
        </div>
        <div class="spin-options">
          <button data-angle="0">${text('front')}</button>
          <button data-angle="180">${text('back')}</button>
          <button class="auto-spin" aria-pressed="false"></button>
        </div>
      </div>
      <button class="primary studio-buy"><span></span>${icon('arrow')}</button>
      <p class="studio-note">${word('القياسات للتيشيرت المفرود. القَصّة على الموديل تقريبية.','Measured flat. Fit is approximate on this model.')}</p>
    </div>
  </div>`
}

function openStudio() {
  const state=page()
  quick.className='studio'
  quick.innerHTML=studioView(state)
  quick.showModal()
  const root=quick.firstElementChild
  const find=selector=>root.querySelector(selector)
  const stage=find('.studio-stage')
  const slider=find('input')
  const spin=find('.auto-spin')
  const hint=find('.studio-hint')
  const message=find('.studio-loading')
  let canvas=find('canvas')
  let angle=state.back?180:0,zoom=1,playing=false,drag=null
  let renderer,tile,frame=0,previousTime=0,loadId=0,disposed=false
  let shownSize,fit,transition
  const normalize=n=>(n%360+360)%360
  const alive=()=>!disposed && quick.open && root.isConnected

  function showFit() {
    // Show M by default without selecting a size in the order until the
    // shopper chooses a button or explicitly continues with that size.
    const stocked=size=>optionAvailable(state.i,state.colour,size)
    const size=[state.size,'M','L','S','XL','XS','XXL'].find(s=>s && stocked(s))
    const next=size || 'M'
    canvas.setAttribute('aria-label',collection[state.i][lang][0]+' · '+text(state.colour)+' · '+next+' · 360°')
    const {width,length}=sizeChart[next]
    root.querySelectorAll('[data-fit]').forEach(el=>{
      el.disabled=!stocked(el.dataset.fit)
      el.setAttribute('aria-pressed',el.dataset.fit===size)
    })
    find('.fit-measures').textContent=size
      ? word(`العرض ${width} سم · الطول ${length} سم`,`Width ${width} cm · Length ${length} cm`)
      : word('نفد هذا اللون','This colour is sold out')
    find('.studio-buy span').textContent=size
      ? word(`تابع بمقاس ${size}`,`Continue with ${size}`)
      : word('تفاصيل القطعة','Product details')
    if(shownSize===next) return
    shownSize=next
    if(tile && fit && !reduceMotion.matches) {
      transition={from:fit,start:performance.now()}
    } else {
      transition=null
      fit=sizeChart[next]
    }
    schedule()
  }
  function draw(time) {
    frame=0
    if(!alive() || !renderer || !tile) return
    if(transition) {
      const {from,start}=transition
      const to=sizeChart[shownSize]
      const t=Math.max(0,(time-start)/260)
      if(t<1 && !reduceMotion.matches) {
        const ease=t*t*(3-2*t)
        fit={width:from.width+(to.width-from.width)*ease,length:from.length+(to.length-from.length)*ease}
        schedule()
      } else {
        fit=to
        transition=null
      }
    }
    if(playing) {
      if(previousTime) angle=normalize(angle+Math.min(100,time-previousTime)*.035)
      previousTime=time
      position()
      schedule()
    }
    const {clientWidth:w,clientHeight:h}=stage
    if(!w || !h) return
    const fast=renderer.software && (playing || drag || transition)
    const max=renderer.software?(fast?505:1000):1750
    const ratio=Math.min(max/Math.max(w,h),Math.max(devicePixelRatio,fast?1:1.5))
    const width=Math.round(w*ratio),height=Math.round(h*ratio)
    if(canvas.width!==width || canvas.height!==height) {
      canvas.width=width
      canvas.height=height
    }
    renderer.draw(angle*Math.PI/180,zoom,fit.width/sizeChart.M.width-1,fit.length/sizeChart.M.length-1)
    stage.dataset.wearing=transition?'':shownSize
    stage.dataset.ready='true'
    stage.setAttribute('aria-busy','false')
    message.hidden=true
  }
  function schedule() {
    if (!frame && alive()) frame=requestAnimationFrame(draw)
  }
  function position() {
    const value=Math.round(angle)
    slider.value=value
    slider.setAttribute('aria-valuetext',value+'°')
    find('output').textContent=value+'°'
    slider.style.setProperty('--progress',value/3.6+'%')
    root.querySelectorAll('[data-angle]').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.angle)===value%360))
  }
  function autoplay(on) {
    previousTime=0
    playing=on
    spin.setAttribute('aria-pressed',on)
    spin.innerHTML=on ? icon('pause-spin')+word('إيقاف','Pause') : icon('play-spin')+word('تدوير','Spin')
    schedule()
  }
  function turn(degrees) {
    if(playing) autoplay(false)
    angle=degrees
    position()
    schedule()
  }
  function changeZoom(change) {
    zoom=Math.max(0,Math.min(2,zoom+change))
    stage.dataset.camera=zoom
    find('[data-zoom="1"]').disabled=zoom===2
    find('[data-zoom="-1"]').disabled=zoom===0
    schedule()
  }
  function useCanvas(mesh) {
    // A canvas which created a WebGL context cannot be reused for Canvas 2D.
    const replacement=canvas.cloneNode(false)
    canvas.replaceWith(replacement)
    canvas=replacement
    renderer=canvasModel(canvas,mesh)
  }
  function prepare(mesh) {
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true})
    if(!gl) return useCanvas(mesh)
    try { renderer=webglModel(gl,mesh) }
    catch { return useCanvas(mesh) }
    canvas.addEventListener('webglcontextlost',event=>{
      if(!alive()) return
      event.preventDefault()
      useCanvas(mesh)
      if(tile) renderer.dress(tile,state.colour==='white')
      schedule()
    },{once:true})
  }
  async function dress() {
    const id=++loadId
    const {i,colour}=state
    stage.dataset.ready='false'
    stage.setAttribute('aria-busy','true')
    message.hidden=false
    message.textContent=word('نجهّز الموديل…','Loading model…')
    tile=null
    try {
      const [mesh,print]=await Promise.all([studioModel(),printMap(collection[i].photos[colour],colour)])
      if(!alive() || id!==loadId) return
      if(!renderer) prepare(mesh)
      tile=print
      renderer.dress(tile,colour==='white')
      schedule()
    } catch {
      if(!alive() || id!==loadId) return
      autoplay(false)
      stage.setAttribute('aria-busy','false')
      message.innerHTML=`<span>${location.protocol==='file:'?
        word('افتح المتجر عبر خادم محلي أو على الموقع لتفعيل العرض ثلاثي الأبعاد.','Open the live shop or a local server to view the 3D model.'):
        word('تعذّر تحميل الموديل أو صورة البلوزة.','Could not load the model or T-shirt photo.')}</span>
        <button class="text-link" data-retry>${word('جرّب مرة ثانية','Try again')}</button>`
    }
  }
  const observer=new ResizeObserver(schedule)
  observer.observe(stage)
  function refreshStock(event) {
    if(event.key==='zouq.ledger' && alive()) showFit()
  }
  window.addEventListener('storage',refreshStock)
  function cleanup() {
    disposed=true
    cancelAnimationFrame(frame)
    observer.disconnect()
    window.removeEventListener('storage',refreshStock)
    renderer?.destroy()
    canvas.width=canvas.height=1
    tile=renderer=null
    root.remove()
  }
  quick.addEventListener('close',cleanup,{once:true})
  slider.addEventListener('input',()=>turn(slider.valueAsNumber))
  stage.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0 || e.target.closest('button') || !tile) return
    drag={x:e.clientX,angle,id:e.pointerId}
    stage.setPointerCapture(e.pointerId)
    stage.classList.add('turning')
    if(playing) autoplay(false)
  })
  stage.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id) return
    const distance=e.clientX-drag.x
    if(Math.abs(distance)>4) hint.hidden=true
    turn(normalize(drag.angle+distance*270/stage.clientWidth))
  })
  function release(e) {
    if(e.pointerId!==drag?.id) return
    drag=null
    stage.classList.remove('turning')
    schedule()
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture']) stage.addEventListener(event,release)
  root.addEventListener('keydown',e=>{
    if(e.target===slider || e.altKey || e.metaKey || e.ctrlKey) return
    if(['ArrowRight','ArrowLeft'].includes(e.key)) {
      e.preventDefault()
      turn(normalize(angle+(e.key==='ArrowRight'?15:-15)))
    }
  })
  root.addEventListener('click',e=>{
    const button=e.target.closest('button')
    if(!button) return
    const d=button.dataset
    if(button===spin) {hint.hidden=true;autoplay(!playing)}
    if(d.angle!==undefined) turn(Number(d.angle))
    if(d.zoom) {hint.hidden=true;changeZoom(Number(d.zoom))}
    if(d.fit) {
      hint.hidden=true
      chooseSize(d.fit)
      showFit()
    }
    if(d.retry!==undefined) dress()
    if(d.shade && state.colour!==d.shade) {
      chooseColour(d.shade)
      if($('#issue')) $('#issue').textContent=''
      find('.studio-shades strong').textContent=text(d.shade)
      root.querySelectorAll('[data-shade]').forEach(el=>el.setAttribute('aria-pressed',el===button))
      showFit()
      dress()
    }
    if(button.classList.contains('studio-buy')) {
      chooseSize(shownSize)
      quick.close()
      if(state.type==='preview') openProduct(state)
      const options=sheet.querySelector('.sizes')
      options.scrollIntoView({block:'center',behavior:reduceMotion.matches?'instant':'smooth'})
      const selected=options.querySelector('[aria-pressed=true]:enabled') || sheet.querySelector('.palette [aria-pressed=true]')
      selected?.focus({preventScroll:true})
    }
  })
  position()
  showFit()
  autoplay(false)
  changeZoom(0)
  dress()
}
