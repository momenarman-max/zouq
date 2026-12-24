// Fractional positions let dragging run the same movement as the arrow buttons.
function createRail({ name, onChange, onOpen, isRTL }) {
  const stage = document.querySelector('.stage')
  const track = document.querySelector('#hangs')
  const progress = document.querySelector('.steps')
  const prefersStill = matchMedia('(prefers-reduced-motion: reduce)')
  const count = collection.length
  let active = 0, position = 0, target = 0, moving = 0
  let width, size, sides, gap, half, drag = null
  const mod = n => (n % count + count) % count
  const wrapped = n => mod(n + count / 2) - count / 2
  const face = collection.map(p => !!p.back)
  const colours = collection.map(p => Object.keys(p.photos)[0])
  const nodes = collection.map((product,index) => {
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
    return {button,step,fabric:button.querySelector('.fabric')}
  })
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
    sides = Number(getComputedStyle(stage).getPropertyValue('--neighbours')) || 3
    const mobile = width <= 600
    half = size * (mobile ? .48 : .505)
    gap = (width * (mobile ? .474 : .407) - half) / sides
    draw()
  }
  function draw(swing = 0) {
    const dir = isRTL() ? -1 : 1
    for (let i=0; i<count; i++) {
      const {button} = nodes[i]
      const delta = dir * wrapped(i-position), distance = Math.abs(delta)
      const hide = distance >= sides + .79
      button.hidden = hide
      if (hide) continue
      dress(i)
      const t = Math.min(distance,1)
      const rot = t * (2 - t)
      const sign = Math.sign(delta)
      const x = delta * gap + sign * (half-gap/2) * t
      const scale = 1 - .075*rot - .014*Math.max(0,distance-1)
      const angle = Math.acos(Math.min(.52,gap*.90/size)) * 180/Math.PI
      button.style.setProperty('--offset', x.toFixed(2)+'px')
      button.style.setProperty('--swing', (dir*swing * (1-.1*distance)).toFixed(2)+'deg')
      button.style.setProperty('--scale', scale.toFixed(3))
      button.style.setProperty('--yaw', (-sign * rot * (angle + Math.max(0,distance-1)*1.5)).toFixed(2)+'deg')
      button.style.setProperty('--hit', (size*(width <= 600 ? .97 : 1.055)*(1-t) + gap*.95*t).toFixed(2)+'px')
      button.style.setProperty('--hook', (1-.52*rot).toFixed(3))
      button.style.setProperty('--shade', (.62*rot).toFixed(2))
      button.style.setProperty('--toward', sign * 6+'deg')
      button.style.setProperty('--seam', (-sign * rot * (face[i] ? -1 : 1) * size*.02).toFixed(2)+'px')
      button.style.zIndex = String(Math.round(10-distance*2))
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
  function go(next) {
    cancelAnimationFrame(moving)
    const focused = track.contains(document.activeElement)
    active = mod(next)
    const start = position
    target = start + wrapped(active-start)
    const distance = target-start
    const duration = prefersStill.matches ? 0 : Math.min(840,430 + Math.abs(distance)*110)
    const time = performance.now()
    refresh()
    track.classList.add('travelling')
    function animate(now) {
      const t = duration ? Math.max(0, Math.min(1,(now-time)/duration)) : 1
      position = start + distance*(1-(1-t)**3)
      if (t < 1) {
        draw(Math.sign(distance)*Math.sin(t*2*Math.PI)*(1-t)*3.8)
        moving = requestAnimationFrame(animate)
      } else {
        position = target = active
        moving = 0
        track.classList.remove('travelling')
        draw()
        if (focused && (track.contains(document.activeElement) || document.activeElement === document.body)) nodes[active].button.focus({preventScroll:true})
      }
    }
    animate(duration && Math.abs(distance)>.001 ? time : time+1000)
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
    go(i)
  }
  track.addEventListener('pointerdown', e => {
    if (e.button!==0 || !e.isPrimary) return
    drag = {x:e.clientX,y:e.clientY,origin:position,id:e.pointerId,stamp:e.timeStamp}
  })
  track.addEventListener('pointermove', e => {
    if (!drag || drag.id!==e.pointerId) return
    const dx = e.clientX-drag.x
    if (!drag.started) {
      if (Math.abs(dx)<7 || Math.abs(dx)<Math.abs(e.clientY-drag.y)) return
      drag.started = true
      cancelAnimationFrame(moving)
      track.setPointerCapture(e.pointerId)
      track.classList.add('dragging')
    }
    const amount = dx * (isRTL()?1:-1) / Math.max(size*.66,145)
    drag.change = Math.max(-3,Math.min(3,amount))
    if (!prefersStill.matches) {
      position = drag.origin + drag.change
      draw(Math.max(-2,Math.min(2,amount*3)))
    }
  })
  function release(e) {
    if (!drag || drag.id!==e.pointerId) return
    track.classList.remove('dragging')
    if (drag.started) {
      const {origin,change} = drag
      const threshold = e.timeStamp-drag.stamp<350 ? .12 : .27
      const advance = Math.sign(change) * Math.max(1,Math.round(Math.abs(change)))
      go(e.type==='pointercancel' || Math.abs(change)<threshold ? active : Math.round(origin)+advance)
    }
    drag = null
  }
  window.addEventListener('pointerup',release)
  window.addEventListener('pointercancel',release)
  track.addEventListener('click',e=>{
    const node = e.target.closest('.hanger')
    if (!node) return
    const i = Number(node.dataset.index)
    if (i===active) onOpen()
    else go(i)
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
  return { move:by=>go(active+by), flip, select, update(){refresh();draw()} }
}
