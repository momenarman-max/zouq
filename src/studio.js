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
      <button class="primary studio-buy">${word('المقاسات والتفاصيل','Sizes and details')}${icon('arrow')}</button>
      <p class="studio-note">${word('عرض تقريبي للطبعة، والمقاس على الموديل للتوضيح.','An illustration of the print and fit. Use the size guide for measurements.')}</p>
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
  const normalize=n=>(n%360+360)%360
  const alive=()=>!disposed && quick.open && root.isConnected

  function draw(time) {
    frame=0
    if(!alive() || !renderer || !tile) return
    if(playing) {
      if(previousTime) angle=normalize(angle+Math.min(100,time-previousTime)*.035)
      previousTime=time
      position()
      schedule()
    }
    const {clientWidth:w,clientHeight:h}=stage
    if(!w || !h) return
    const fast=renderer.software && (playing || drag)
    const max=renderer.software?(fast?505:1000):1750
    const ratio=Math.min(max/Math.max(w,h),Math.max(devicePixelRatio,fast?1:1.5))
    const width=Math.round(w*ratio),height=Math.round(h*ratio)
    if(canvas.width!==width || canvas.height!==height) {
      canvas.width=width
      canvas.height=height
    }
    renderer.draw(angle*Math.PI/180,zoom)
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
  function cleanup() {
    disposed=true
    cancelAnimationFrame(frame)
    observer.disconnect()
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
    if(d.retry!==undefined) dress()
    if(d.shade && state.colour!==d.shade) {
      chooseColour(d.shade)
      if($('#issue')) $('#issue').textContent=''
      find('.studio-shades strong').textContent=text(d.shade)
      root.querySelectorAll('[data-shade]').forEach(el=>el.setAttribute('aria-pressed',el===button))
      dress()
    }
    if(button.classList.contains('studio-buy')) {
      quick.close()
      if(state.type==='preview') openProduct(current)
      const sizes=sheet.querySelector('.sizes')
      sizes.scrollIntoView({block:'center',behavior:reduceMotion.matches?'instant':'smooth'})
      sizes.querySelector('button:enabled')?.focus({preventScroll:true})
    }
  })
  position()
  autoplay(false)
  changeZoom(0)
  dress()
}
