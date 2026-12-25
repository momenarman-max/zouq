// Verify rendered body proportions, stock-aware advice and data lifetime.
const assert=require('node:assert/strict')
const engine=process.env.ENGINE || 'chromium'
const url=process.argv[2] || 'http://127.0.0.1:4173/'

async function silhouette(p) {
  return p.locator('.studio-stage canvas').evaluate(async src=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const box=document.createElement('canvas')
    const h=box.height=480,w=box.width=Math.round(h*src.width/src.height)
    const ctx=box.getContext('2d')
    ctx.drawImage(src,0,0,w,h)
    const data=ctx.getImageData(0,0,w,h).data
    let top=h,bottom=0,left=w,right=0
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
      if(data[(y*w+x)*4+3]<128) continue
      top=Math.min(y,top)
      bottom=Math.max(y,bottom)
      left=Math.min(x,left)
      right=Math.max(x,right)
    }
    return {height:bottom-top,bottom,width:right-left}
  })
}

async function exercise(browser) {
  const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(15000)
  const field=s=>p.locator(s)
  const click=s=>field(s).first().click()
  const height=field('#measure-height'),weight=field('#measure-weight')
  const enter=async(h,w)=>{
    await height.fill(String(h))
    await weight.fill(String(w))
  }
  const wearing=s=>p.waitForSelector('.studio-stage[data-ready=true][data-wearing='+s+']')
  const fitURL=url+'?design=palm&colour=black&view=fit'
  await p.goto(fitURL)
  await wearing('M')
  await p.evaluate(()=>document.fonts.ready)
  const stored=()=>p.evaluate(()=>JSON.stringify([localStorage,sessionStorage]))
  const before=await stored()
  const requests=[]
  p.on('request',r=>requests.push(r.url()))
  await enter(0,'1e2')
  await click('.measure-apply')
  assert.equal(await height.getAttribute('aria-invalid'),'true')
  await enter(180,201)
  await click('.measure-apply')
  assert.equal(await weight.getAttribute('aria-invalid'),'true')
  await enter('١٦٢','٥٢٫٠')
  await wearing('XS')
  assert.match(await field('#measure-message').textContent(),/XS/)
  const short=await silhouette(p)
  await enter(190,52)
  const tall=await silhouette(p)
  assert.ok(tall.height>short.height+40 && Math.abs(tall.bottom-short.bottom)<2,JSON.stringify({short,tall}))
  await enter(190,115)
  const broad=await silhouette(p)
  assert.ok(broad.width>tall.width+10 && Math.abs(broad.height-tall.height)<2,JSON.stringify({tall,broad}))
  await enter('١٨٥','٩٢')
  await wearing('XL')
  assert.match(await field('.height-marker').innerText(),/185/)
  await click('.measure-apply')
  assert.match(await field('[data-suggestion]').textContent(),/XL/)
  assert.equal(await field('.studio-stage').getAttribute('data-camera'),'1')
  await click('[data-fit=S]')
  await wearing('S')
  await click('[data-suggestion]')
  await wearing('XL')
  await click('[data-measure]')
  await enter(155,51)
  await p.keyboard.press('Escape')
  await wearing('XL')
  assert.ok(await field('.measure-form').isHidden())
  assert.equal(await stored(),before)
  assert.equal(p.url(),fitURL)
  assert.deepEqual(requests,[])
  await p.keyboard.press('Escape')
  assert.ok(await field('#sheet[open]').isVisible())
  assert.equal(await field('[data-size=XL]').getAttribute('aria-pressed'),'true')
  await click('.fit-link')
  assert.equal(await weight.inputValue(),'92')
  await click('[data-measure-clear]')
  assert.ok(await field('[data-suggestion]').isHidden())
  await click('[data-measure]')
  assert.equal(await height.inputValue(),'')
  assert.equal(await weight.inputValue(),'')
  await enter(175,74)
  await click('.measure-apply')
  await wearing('M')
  await click('.studio-buy')
  await click('#sheet [data-do=add]')
  const line=await p.evaluate(()=>JSON.parse(localStorage.getItem('zouq.bag'))[0])
  assert.deepEqual(line,{i:0,colour:'black',size:'M',qty:1})

  await click('#sheet [data-do=close]')
  await click('.step:nth-child(3)')
  await click('.hanger.current')
  await click('.on-model')
  await wearing('M')
  assert.match(await field('[data-suggestion]').textContent(),/M/)
  await click('[data-measure]')
  assert.equal(await height.inputValue(),'175')

  // A fresh page forgets the profile. Unavailable sizes must stay disabled
  // even when they would have been the best match.
  await p.evaluate(()=>{
    localStorage.setItem('zouq.language',JSON.stringify('en'))
    localStorage.setItem('zouq.ledger',JSON.stringify({stock:{'palm-black-M':0}}))
  })
  await p.reload()
  await field('.studio-stage[data-ready=true]').waitFor()
  assert.equal(await height.inputValue(),'')
  await enter('175,0',74)
  assert.match(await field('#measure-message').textContent(),/M.*Sold out/)
  await click('.measure-apply')
  assert.ok(await field('[data-fit=M]').isDisabled())
  assert.ok(await field('[data-suggestion]').isDisabled())
  assert.notEqual(await field('[data-fit][aria-pressed=true]').getAttribute('data-fit'),'M')
  await click('[data-shade=white]')
  await click('[data-suggestion]')
  await wearing('M')
  await click('[data-measure]')
  await enter(215,165)
  assert.match(await field('#measure-message').textContent(),/Closest size XXL/)
  assert.deepEqual(errors,[])
  console.log(engine,'passed. Body proportions, Arabic digits, validation, size estimates, stock, bag and measurement privacy.')
}

;(async()=>{
  const browser=await require('playwright')[engine].launch()
  try {await exercise(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
