function createRail({ name, onChange, onOpen, isRTL }) {
  const stage = document.querySelector('.stage')
  const track = document.querySelector('#hangs')
  const intro = document.querySelector('.intro')
  const progress = document.querySelector('.steps')
  const prefersStill = matchMedia('(prefers-reduced-motion: reduce)')
  let count = collection.length
  // The rail scrolls under a finger. A mouse can open a shirt away from centre.
  let active = 0, position = 0, openSlot = 0, moving = 0
  let width, size, sides, gap, half, drag = null
  const mod = n => (n % count + count) % count
  const wrapped = n => mod(n + count / 2) - count / 2
  const face = collection.map(p => !!p.back)
  const colours = collection.map(p => Object.keys(p.photos)[0])
  const nodes = collection.map(createHanger)
  function createHanger(product,index) {
    const button = document.createElement('button')
    button.className = 'hanger'
    button.dataset.index = index
    button.innerHTML = `<span class="pivot">
      <span class="wood"><svg aria-hidden="true" viewBox="0 0 760 190"><use href="#wood" width="760" height="190"/></svg></span>
      <span class="fabric"></span></span>
      <svg class="hook" aria-hidden="true" viewBox="0 0 760 190"><use href="#metal" width="760" height="190" overflow="visible"/></svg>
      <span class="hit"></span>`
    track.append(button)
    const step = document.createElement('button')
    step.className = 'step'
    step.addEventListener('click', () => go(index))
    progress.append(step)
    return {button,step,fabric:button.querySelector('.fabric'), spread:0, turn:0}
  }
  function sync() {
    while(nodes.length<collection.length) {
      const product=collection[nodes.length]
      face.push(!!product.back)
      colours.push(Object.keys(product.photos)[0])
      nodes.push(createHanger(product,nodes.length))
    }
    count=collection.length
    refresh()
    draw()
  }
  function dress(i) {
    const item = nodes[i]
    const number = collection[i].photos[colours[i]]
    if (item.photo === number) return
    item.fabric.innerHTML = bothSides(number)
    item.button.classList.toggle('light-cloth',colours[i]==='white')
    item.fabric.classList.toggle('show-back',face[i])
    item.photo = number
  }
  function measure() {
    width = stage.clientWidth
    size = stage.clientHeight / 1.145
    const neighbours = Number(getComputedStyle(stage).getPropertyValue('--neighbours')) || 3
    if (sides !== neighbours) {
      cancelAnimationFrame(moving)
      position = active
      openSlot = 0
      sides = neighbours
    }
    const mobile = width <= 600
    half = size * (mobile ? .48 : .505)
    gap = (width * (mobile ? .474 : .407) - half) / sides
    draw()
    if (document.querySelector('.view-preview[open]')) framePreview()
  }
  // Keep the other hangers in rail order, with space for the enlarged print.
  function framePreview() {
    const rect = stage.getBoundingClientRect()
    track.style.setProperty('--rail-centre', rect.top + rect.height/2 + 'px')
    const dir = isRTL() ? -1 : 1
    const centre = active-openSlot
    nodes.forEach(({button},i)=>{
      const slot = wrapped(i-centre)
      if (i===active || Math.abs(slot)>sides) return
      const lane = slot + (slot<openSlot ? .5 : -.5)
      const edge = sides===1 ? .44 : .42-(sides-.5-Math.abs(lane))*.09
      button.style.setProperty('--rear-x',dir*Math.sign(lane)*width*edge+'px')
    })
  }
  function draw(swing = 0, from = null, progress = 1) {
    const dir = isRTL() ? -1 : 1
    const angle = Math.acos(Math.min(.52,gap*.90/size)) * 180/Math.PI
    intro.style.setProperty('--open-x', dir*openSlot*gap+'px')
    for (let i=0; i<count; i++) {
      const node = nodes[i]
      const {button} = node
      const slot = wrapped(i-position), distance = Math.abs(slot)
      const hide = distance >= sides + .79
      button.hidden = hide
      if (hide) continue
      dress(i)
      // Make room on each side of the open hanger. Intervening shirts
      // slide across still angled when the pointer jumps several places.
      const spread = Math.max(-1,Math.min(1,slot-openSlot))
      const turn = (Math.sign(slot) || 1) * Math.abs(spread)
      const start = from?.[i]
      node.spread = start ? start.spread + (spread-start.spread)*progress : spread
      node.turn = start ? start.turn + (turn-start.turn)*progress : turn
      const rot = Math.abs(node.turn)
      const depth = Math.max(0,distance-1)
      const x = dir * (slot*gap + node.spread*(half-gap/2))
      const scale = 1 - (.09 + .014*depth)*rot*rot
      button.style.setProperty('--offset', x.toFixed(2)+'px')
      button.style.setProperty('--swing', (dir*swing * (1-rot)).toFixed(2)+'deg')
      button.style.setProperty('--scale', scale.toFixed(3))
      button.style.setProperty('--yaw', (-dir * node.turn * (angle + depth*1.5)).toFixed(2)+'deg')
      button.style.setProperty('--hit', (size*(width <= 600 ? .97 : 1.055)*(1-rot) + gap*.95*rot).toFixed(2)+'px')
      button.style.setProperty('--hook', (1-.52*rot).toFixed(3))
      button.style.setProperty('--shade', (.62*rot).toFixed(2))
      button.style.setProperty('--seam', (-dir * node.turn * (face[i] ? -1 : 1) * size*.02).toFixed(2)+'px')
      button.style.zIndex = String(i===active ? 12 : Math.round(10-rot*(4+distance)))
      button.style.opacity = Math.min(1, Math.max(0, (sides+.68-distance)*2.4)).toFixed(2)
    }
  }
  function refresh() {
    nodes.forEach(({button,step},i) => {
      const label = name(i, colours[i], face[i])
      button.setAttribute('aria-label',label)
      button.tabIndex = i===active ? 0 : -1
      button.classList.toggle('current',i===active)
      step.setAttribute('aria-label',label)
      if (i===active) step.setAttribute('aria-current','true')
      else step.removeAttribute('aria-current')
    })
    document.querySelector('#position').textContent = String(active+1).padStart(2,'0')
    document.querySelector('#total').textContent = count
    onChange(active,face[active],colours[active])
  }
  function go(next, hover = false) {
    cancelAnimationFrame(moving)
    const focused = track.contains(document.activeElement)
    // Resume from the visible angles even if another hover is still in flight.
    const from = hover || openSlot
      ? nodes.map(({button,spread,turn})=>button.hidden ? null : {spread,turn})
      : null
    const previous = active
    active = mod(next)
    const start = position
    const delta = wrapped(active-start)
    openSlot = hover ? Math.max(-sides,Math.min(sides,Math.round(delta))) : 0
    const distance = delta-openSlot
    const direction = Math.sign(wrapped(active-previous)) || Math.sign(distance)
    const duration = hover ? 480 : Math.min(840,430 + Math.abs(distance)*110)
    const time = performance.now()
    refresh()
    function finish() {
      position = mod(active-openSlot)
      moving = 0
      draw()
      if (focused && (track.contains(document.activeElement) || document.activeElement === document.body)) {
        nodes[active].button.focus({preventScroll:true})
      }
    }
    function animate(now) {
      const t = Math.max(0,(now-time)/duration)
      if (t>=1) return finish()
      const progress = 1-(1-t)**3 * (hover ? 1+2*t : 1)
      position = start + distance*progress
      draw(direction*Math.sin(t*2*Math.PI)*(1-t)*3.8,from,progress)
      moving = requestAnimationFrame(animate)
    }
    if (prefersStill.matches || (!from && Math.abs(distance)<.001)) finish()
    else animate(time)
  }
  function flip() {
    face[active] = !face[active]
    nodes[active].fabric.classList.toggle('show-back',face[active])
    refresh()
  }
  function select(i,colour,back) {
    colours[i] = colour
    face[i] = back
    dress(i)
    nodes[i].fabric.classList.toggle('show-back',back)
    if (i===active) { refresh(); draw() }
    else go(i)
  }
  track.addEventListener('pointerdown', e => {
    if (e.button!==0 || !e.isPrimary) return
    drag = {x:e.clientX,y:e.clientY,origin:position,id:e.pointerId,stamp:e.timeStamp}
  })
  track.addEventListener('pointermove', e => {
    if (!drag) {
      // React to actual mouse movement, not touch events or a moving
      // hanger passing under a stationary pointer.
      if (e.pointerType!=='mouse' || e.buttons) return
      const node = e.target.closest('.hanger')
      if (node && !node.classList.contains('current')) go(Number(node.dataset.index),true)
      return
    }
    if (drag.id!==e.pointerId) return
    const dx = e.clientX-drag.x
    if (!drag.started) {
      if (Math.abs(dx)<7 || Math.abs(dx)<Math.abs(e.clientY-drag.y)) return
      drag.started = true
      cancelAnimationFrame(moving)
      track.setPointerCapture(e.pointerId)
      track.classList.add('dragging')
    }
    const amount = dx * (isRTL()?1:-1) / Math.max(size*.66,145)
    const limit = e.pointerType==='touch' ? 1 : 3
    drag.change = Math.max(-limit,Math.min(limit,amount))
    if (!prefersStill.matches) {
      position = drag.origin + drag.change
      draw(Math.max(-2,Math.min(2,amount*3)))
    }
  })
  function release(e) {
    if (!drag || drag.id!==e.pointerId) return
    track.classList.remove('dragging')
    if (drag.started) {
      const {change} = drag
      const threshold = e.timeStamp-drag.stamp<350 ? .12 : .27
      const advance = Math.sign(change) * Math.max(1,Math.round(Math.abs(change)))
      go(e.type==='pointercancel' || Math.abs(change)<threshold ? active : active+advance)
    }
    drag = null
  }
  window.addEventListener('pointerup',release)
  window.addEventListener('pointercancel',release)
  track.addEventListener('click',e=>{
    const node = e.target.closest('.hanger')
    if (!node) return
    const i = Number(node.dataset.index)
    if (i!==active) go(i)
    onOpen()
  })
  document.addEventListener('keydown', e=>{
    if (document.querySelector('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
      e.preventDefault()
      go(active + ((e.key==='ArrowRight') !== isRTL() ? 1 : -1))
    }
  })
  new ResizeObserver(measure).observe(stage)
  measure()
  refresh()
  return { move:by=>go(active+by), flip, select, framePreview, sync, update(){refresh();draw()} }
}
